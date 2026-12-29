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
        const { createInteractUiuxStateBlobReceptacle, createIndexedDbInteractUiuxBlobStorage } =
            await import("/Authorities/08_INTERFACE/INTERACT_UIUX_STATE_BLOB_RECEPTACLE.js");
        const databaseName = "xanadu-interact-uiux-browser-test-" + crypto.randomUUID();
        const sessionId = "interact-uiux-browser-session";
        const createStore = () => createInteractUiuxStateBlobReceptacle({
            storage: createIndexedDbInteractUiuxBlobStorage({ databaseName }),
            sessionId
        });
        const payload = {
            schemaVersion: 1,
            presentation: {
                schemaVersion: 1,
                activePanel: "DOG",
                menu: { active: false, screen: "MAIN", mapId: "map-a", selectedMapId: "map-b", confirmedMapId: "map-b" },
                help: { category: "GETTING_STARTED", topic: "WELCOME" },
                minimap: { opacity: 0.88 },
                inventory: { category: "CHARM", sort: "NAME" },
                merchant: { category: "ALL" }
            },
            modelContext: {
                Gameplay: { authorityVersion: "1.5.16", revision: 8, playerClass: "dosa" },
                World: { authorityVersion: "1.15.0", revision: 4, mapId: "map-a" },
                Hostile: { categoryVersion: "0.1.0", encounterNumber: 2 },
                Runtime: { receptacleVersion: "0.1.0", revision: 3 },
                Battle: { persistenceVersion: "0.1.0", phase: "idle", turnRound: 0 }
            }
        };
        const stable = value => Array.isArray(value) ? "[" + value.map(stable).join(",") + "]" : value && typeof value === "object" ? "{" + Object.keys(value).sort().map(key => JSON.stringify(key) + ":" + stable(value[key])).join(",") + "}" : JSON.stringify(value);
        const store = createStore();
        const first = await store.captureCommitted(payload, { reason: "presentation-baseline", source: ["INTERFACE"] });
        const second = await store.captureCommitted(payload, { reason: "same-presentation", source: ["INTERFACE"], forceEvent: true });
        if (!first.blobStored || second.blobStored || first.blobToken !== second.blobToken ||
            first.event.eventId === second.event.eventId || second.event.sequence !== 2) {
            throw new Error("Interact UI/UX immutable payload deduplication or event identity failed.");
        }
        const reopened = createStore();
        const recovered = await reopened.readBlob(first.blobToken);
        const latest = await reopened.getLatestEvent();
        if (stable(recovered.payload) !== stable(payload) ||
            latest.sequence !== 2 || latest.parentBlobToken !== first.blobToken) {
            throw new Error("Interact UI/UX model context or presentation did not survive IndexedDB reinitialization.");
        }
        let live = null;
        const restored = await reopened.restoreExact(first.blobToken, {
            validate: async value => structuredClone(value),
            apply: async value => { live = structuredClone(value); return true; },
            read: async () => structuredClone(live)
        });
        if (!restored.restored || stable(live) !== stable(payload)) {
            throw new Error("Interact UI/UX exact restoration did not reproduce the source presentation record.");
        }
        const history = await reopened.getEvents(10);
        if (history.length !== 3 || history[0].sequence !== 1 || history[2].reason !== "exact-restore") {
            throw new Error("Interact UI/UX ordered event history did not survive IndexedDB reinitialization.");
        }
        const db = await new Promise((resolve, reject) => {
            const request = indexedDB.open(databaseName);
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
        const stores = Array.from(db.objectStoreNames).sort();
        db.close();
        return { firstSequence: first.event.sequence, secondSequence: second.event.sequence, historyCount: history.length, deduplicated: !second.blobStored, restored: true, stores };
    });
    assert.equal(result.firstSequence, 1);
    assert.equal(result.secondSequence, 2);
    assert.equal(result.deduplicated, true);
    assert.equal(result.restored, true);
    assert.equal(result.historyCount, 3);
    assert.ok(result.stores.includes("events"));
    assert.ok(result.stores.includes("blobs"));
    console.log("Browser Interact UI/UX IndexedDB integration passed:", JSON.stringify(result));
} finally {
    if (browser) await browser.close();
    await new Promise(resolveClose => server.close(resolveClose));
}
