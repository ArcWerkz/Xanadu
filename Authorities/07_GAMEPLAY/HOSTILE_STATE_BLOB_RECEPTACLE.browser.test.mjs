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
        const { createHostileStateBlobReceptacle, createIndexedDbHostileBlobStorage } =
            await import("/Authorities/07_GAMEPLAY/HOSTILE_STATE_BLOB_RECEPTACLE.js");
        const databaseName = "xanadu-hostile-browser-test-" + crypto.randomUUID();
        const sessionId = "hostile-browser-session";
        const makeStore = () => createHostileStateBlobReceptacle({
            storage: createIndexedDbHostileBlobStorage({ databaseName }),
            sessionId
        });
        const payload = {
            encounter: { movementSteps: 5, currentThreshold: 12, minimumSteps: 6, maximumSteps: 18, encounterNumber: 2, lastEncounter: null },
            manifestations: [{ id: "map-test-yoma-1", yomaId: "tengu", name: "Tengu", category: "Yōma", size: "Medium", position: { x: 2, z: 3 }, contactRadius: 0.75, active: false, triggered: true, metadata: {} }],
            lastTriggeredManifestation: null,
            stalkerMarkers: [{ id: "stalker-1", position: { x: 4, z: 5 }, active: false }],
            mapId: "map-test",
            stalkerEncounterNumber: 1
        };
        const stable = value => Array.isArray(value) ? "[" + value.map(stable).join(",") + "]" : value && typeof value === "object" ? "{" + Object.keys(value).sort().map(key => JSON.stringify(key) + ":" + stable(value[key])).join(",") + "}" : JSON.stringify(value);
        const coreResponse = await fetch("/Authorities/00_CORE/CORE_ENTRY.js");
        const encounterResponse = await fetch("/Authorities/07_GAMEPLAY/COMBAT/Yoma/YOMA_ENCOUNTER_AUTHORITY.js");
        const manifestationResponse = await fetch("/Authorities/07_GAMEPLAY/COMBAT/Yoma/YOMA_MANIFESTATION_AUTHORITY.js");
        if (!coreResponse.ok || !encounterResponse.ok || !manifestationResponse.ok) throw new Error("Hostile owner source could not be loaded for wiring verification.");
        const coreSource = await coreResponse.text();
        const encounterSource = await encounterResponse.text();
        const manifestationSource = await manifestationResponse.text();
        const mapCapture = coreSource.match(/function captureMapPersistence\(mapData\) \{[\s\S]*?\n\}/)?.[0] || "";
        if (!coreSource.includes("restoreHostileBlobExact") ||
            !coreSource.includes("YOMA_ENCOUNTER_AUTHORITY.validateSnapshot") ||
            !coreSource.includes("YOMA_MANIFESTATION_AUTHORITY.validateSnapshot") ||
            !coreSource.includes("restoreHostileMapPersistence") ||
            !coreSource.includes("nextManifestationNumber: manifestations.nextManifestationNumber") ||
            mapCapture.includes("manifestations:") || mapCapture.includes("stalkerMarkers:") ||
            !encounterSource.includes('const AUTHORITY_VERSION = "1.4.2"') ||
            !manifestationSource.includes('const AUTHORITY_VERSION = "1.3.1"')) {
            throw new Error("Hostile owner wiring or World/Hostile persistence separation is incomplete.");
        }
        const store = makeStore();
        const first = await store.captureCommitted(payload, { reason: "initial-baseline", source: ["YOMA_MANIFESTATION"] });
        const second = await store.captureCommitted(payload, { reason: "stalker-committed", source: ["CORE_ENTRY"], forceEvent: true });
        if (!first.blobStored || second.blobStored || first.blobToken !== second.blobToken ||
            first.event.eventId === second.event.eventId || second.event.sequence !== 2) {
            throw new Error("Hostile IndexedDB deduplication or distinct event sequence failed.");
        }
        const reopened = makeStore();
        const recovered = await reopened.readBlob(first.blobToken);
        const latest = await reopened.getLatestEvent();
        if (stable(recovered.payload) !== stable(payload) || latest.sequence !== 2 ||
            latest.parentBlobToken !== first.blobToken) {
            throw new Error("Hostile state or event history did not survive storage reinitialization.");
        }
        let live = { marker: "before" };
        const restored = await reopened.restoreExact(first.blobToken, {
            validate: async value => structuredClone(value),
            apply: async value => { live = structuredClone(value); return true; },
            read: async () => structuredClone(live)
        });
        if (!restored.restored || stable(live) !== stable(payload)) {
            throw new Error("Hostile exact restoration did not reproduce the source payload.");
        }
        return { captureSequences: [first.event.sequence, second.event.sequence], deduplicated: !second.blobStored, restored: true, latestReason: latest.reason };
    });
    assert.deepEqual(result.captureSequences, [1, 2]);
    assert.equal(result.deduplicated, true);
    assert.equal(result.restored, true);
    console.log("Browser Hostile IndexedDB integration passed:", JSON.stringify(result));
} finally {
    if (browser) await browser.close();
    await new Promise(resolveClose => server.close(resolveClose));
}
