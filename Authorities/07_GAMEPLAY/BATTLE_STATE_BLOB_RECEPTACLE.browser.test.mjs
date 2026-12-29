import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, resolve, sep } from "node:path";
import { chromium } from "playwright";

const root = resolve(process.cwd());
const mime = { ".js": "text/javascript", ".mjs": "text/javascript", ".html": "text/html" };
const server = createServer(async (request, response) => {
    try {
        const pathname = decodeURIComponent(new URL(request.url, "http://localhost").pathname);
        if (pathname === "/") {
            response.writeHead(200, { "content-type": "text/html" });
            response.end("<!doctype html><html><body></body></html>");
            return;
        }
        const file = resolve(root, "." + pathname);
        if (file !== root && !file.startsWith(root + sep)) throw new Error("Invalid path");
        const body = await readFile(file);
        response.writeHead(200, { "content-type": mime[extname(file)] || "application/octet-stream" });
        response.end(body);
    } catch {
        if (!response.headersSent) response.writeHead(404);
        response.end("Not found");
    }
});
await new Promise(resolveListen => server.listen(0, "127.0.0.1", resolveListen));
let browser;
try {
    browser = await chromium.launch({ headless: true });
    const page = await browser.newPage();
    await page.goto("http://127.0.0.1:" + server.address().port + "/");
    const result = await page.evaluate(async () => {
        const [{ createBattleBlobRuntime }, { createBattleAuthority }, { createTurnAuthority }] = await Promise.all([
            import("/Authorities/07_GAMEPLAY/BATTLE_BLOB_COMMIT_ADAPTER.js"),
            import("/Authorities/07_GAMEPLAY/COMBAT/BATTLE_AUTHORITY.js"),
            import("/Authorities/07_GAMEPLAY/COMBAT/TURN_AUTHORITY.js")
        ]);
        const coreResponse = await fetch("/Authorities/00_CORE/CORE_ENTRY.js");
        const battleResponse = await fetch("/Authorities/07_GAMEPLAY/COMBAT/BATTLE_AUTHORITY.js");
        const turnResponse = await fetch("/Authorities/07_GAMEPLAY/COMBAT/TURN_AUTHORITY.js");
        if (!coreResponse.ok || !battleResponse.ok || !turnResponse.ok) throw new Error("Battle persistence source could not be loaded.");
        const [coreSource, battleSource, turnSource] = await Promise.all([coreResponse.text(), battleResponse.text(), turnResponse.text()]);
        if (!coreSource.includes("startBattleBlobCapture") ||
            !coreSource.includes("XANADU_BATTLE_PERSISTENCE") ||
            !battleSource.includes("function getPersistenceSnapshot()") ||
            !battleSource.includes("function validateSnapshot(input)") ||
            !turnSource.includes("function restoreSnapshot(input)")) {
            throw new Error("Battle/Turn owner persistence wiring is incomplete.");
        }

        const battle = createBattleAuthority();
        await battle.initialize({});
        await battle.start();
        battle.beginBattle({
            encounterId: "browser-battle-1", source: "scripted",
            participants: [
                { id: "player", name: "Player", side: "party", vitals: { hp: 12, mp: 5 }, metadata: {} },
                { id: "enemy-1", name: "Test Yōma", side: "enemy", vitals: { hp: 6 }, metadata: {} }
            ]
        });
        const turn = createTurnAuthority({ battleAuthority: battle });
        turn.initialize({});
        turn.start();
        const databaseName = "xanadu-battle-browser-test-" + crypto.randomUUID();
        const runtime = createBattleBlobRuntime({
            battleAuthority: battle, turnAuthority: turn, sessionId: "battle-browser-session",
            storage: undefined, captureInitialState: true
        });
        if (!runtime.enabled) throw new Error("Battle persistence runtime did not initialize: " + runtime.error);
        await runtime.flush();
        const initial = await runtime.receptacle.readLatestRevisionRecord();
        if (!initial || initial.captureSequence !== 1) throw new Error("Battle baseline was not retained.");

        turn.consumePressTurnAction("party", "player");
        await turn.completeAction("player");
        await turn.completeEnemyTurn();
        await runtime.flush();
        const checkpoint = await runtime.receptacle.readLatestRevisionRecord();
        const operation = await runtime.receptacle.readOperation(checkpoint.operationId);
        if (operation.method !== "player-turn-checkpoint" || checkpoint.captureSequence <= initial.captureSequence) {
            throw new Error("Player-turn opening checkpoint was not retained as a distinct occurrence.");
        }

        const source = await runtime.receptacle.readBlob(checkpoint.blobToken);
        battle.updateParticipant("player", { vitals: { hp: 1, mp: 0 } });
        const restored = await runtime.restoreExact(checkpoint.blobToken);
        const player = battle.getParticipant("player");
        if (!restored.success || !restored.exactMatch ||
            player.vitals.hp !== source.payload.battle.participants.find(item => item.id === "player").vitals.hp ||
            turn.getPersistenceSnapshot().round !== source.payload.turn.round) {
            throw new Error("Battle exact restoration did not reproduce both owner snapshots.");
        }
        await runtime.close();
        return {
            baselineSequence: initial.captureSequence,
            checkpointSequence: checkpoint.captureSequence,
            checkpointMethod: operation.method,
            exactRestore: restored.exactMatch,
            participantLogCount: battle.getState().participantLog.length
        };
    });
    assert.equal(result.checkpointMethod, "player-turn-checkpoint");
    assert.equal(result.exactRestore, true);
    assert.ok(result.checkpointSequence > result.baselineSequence);
    console.log("Browser Battle IndexedDB integration passed:", JSON.stringify(result));
} finally {
    if (browser) await browser.close();
    await new Promise(resolveClose => server.close(resolveClose));
}
