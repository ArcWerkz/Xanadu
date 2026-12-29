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
        const { createRuntimeStateBlobReceptacle, createIndexedDbRuntimeBlobStorage } =
            await import("/Authorities/00_CORE/RUNTIME_STATE_BLOB_RECEPTACLE.js");
        const databaseName = "xanadu-runtime-browser-test-" + crypto.randomUUID();
        const storage = createIndexedDbRuntimeBlobStorage({ databaseName });
        const runtime = createRuntimeStateBlobReceptacle({
            sessionId: "runtime-browser-session",
            storage
        });
        const baseline = await runtime.recordTalk({ eventType: "talk.started", result: { talkerId: "nurikabe" } });
        await runtime.recordInspect({ eventType: "inspect.result", result: { success: true, targetId: "target-1" } });
        await runtime.recordNotificationParty({ eventType: "party.dog.feed", result: { gpAward: 3 } });
        const file = await runtime.getCurrentFile();
        const latest = await runtime.readLatestRevisionRecord();
        const latestBlob = await runtime.readBlob(latest.blobToken);
        const counts = Object.fromEntries(Object.entries(latestBlob.segments).map(([key, value]) => [key, value.length]));
        if (latest.revision !== 3 || counts.Runtime_Talk !== 1 ||
            counts.Runtime_Inspect !== 1 || counts.Runtime_Notification_Party !== 1 ||
            file.sessionId !== "runtime-browser-session") {
            throw new Error("Runtime IndexedDB did not retain all three segments in one file.");
        }
        await runtime.restoreExact(baseline.blobToken);
        const restoreRevision = await runtime.readLatestRevisionRecord();
        const restoredFile = await runtime.getCurrentFile();
        const restoredCounts = Object.fromEntries(Object.entries(restoredFile.segments).map(([key, value]) => [key, value.length]));
        if (restoreRevision.method !== "restore-exact" || restoreRevision.revision !== 4 ||
            restoredCounts.Runtime_Talk !== 1 || restoredCounts.Runtime_Inspect !== 0 ||
            restoredCounts.Runtime_Notification_Party !== 0) {
            throw new Error("Runtime IndexedDB exact restore did not persist the selected file snapshot.");
        }
        const db = await new Promise((resolve, reject) => {
            const request = indexedDB.open(databaseName);
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
        const stores = Array.from(db.objectStoreNames).sort();
        db.close();
        return { revision: latest.revision, restoreRevision: restoreRevision.revision, counts, restoredCounts, stores };
    });
    assert.equal(result.revision, 3);
    assert.equal(result.restoreRevision, 4);
    assert.deepEqual(result.restoredCounts, {
        Runtime_Talk: 1,
        Runtime_Inspect: 0,
        Runtime_Notification_Party: 0
    });
    assert.deepEqual(result.counts, {
        Runtime_Talk: 1,
        Runtime_Inspect: 1,
        Runtime_Notification_Party: 1
    });
    assert.ok(result.stores.includes("files"));
    console.log("Browser Runtime IndexedDB integration passed:", JSON.stringify(result));
} finally {
    if (browser) await browser.close();
    await new Promise(resolveClose => server.close(resolveClose));
}
