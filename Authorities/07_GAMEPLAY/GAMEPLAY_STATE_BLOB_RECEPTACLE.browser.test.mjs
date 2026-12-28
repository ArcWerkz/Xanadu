"use strict";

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
        const file = resolve(root, "." + pathname);
        if (file !== root && !file.startsWith(root + sep)) throw new Error("Invalid path");
        const body = await readFile(file);
        response.writeHead(200, { "content-type": mime[extname(file)] || "application/octet-stream" });
        response.end(body);
    } catch {
        response.writeHead(404);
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
        const {
            createGameplayStateBlobReceptacle,
            createIndexedDbGameplayBlobStorage
        } = await import("/Authorities/07_GAMEPLAY/GAMEPLAY_STATE_BLOB_RECEPTACLE.js");

        const databaseName = "xanadu-gameplay-blob-browser-test-" + crypto.randomUUID();
        const sessionId = "browser-integration-session";
        const authorityVersion = "browser-test-authority-1";
        const createReceptacle = () => createGameplayStateBlobReceptacle({
            storage: createIndexedDbGameplayBlobStorage({ databaseName }),
            sessionId,
            authorityVersion
        });
        const payloadA = { player: { hp: 9 }, inventory: ["key", "herb"] };
        const payloadB = { player: { hp: 8 }, inventory: ["key"] };
        const firstStore = createReceptacle();
        const first = await firstStore.captureCommittedState({
            revision: 0, payload: payloadA, operation: { method: "initialSnapshot" }
        });
        const second = await firstStore.captureCommittedState({
            revision: 1, payload: payloadB, operation: { method: "commit", arguments: { reason: "browser-test" } }
        });
        const duplicate = await firstStore.captureCommittedState({
            revision: 2, payload: payloadB, operation: { method: "commit" }
        });

        if (first.captureSequence !== 1 || second.captureSequence !== 2 || duplicate.captureSequence !== 3) {
            throw new Error("IndexedDB capture sequence did not advance atomically.");
        }
        if (duplicate.blobStored !== false || duplicate.blobToken !== second.blobToken) {
            throw new Error("IndexedDB content-addressed blob reuse failed.");
        }

        // A fresh storage/receptacle instance simulates a page reload and must
        // recover the committed records from the same durable IndexedDB database.
        const reopened = createReceptacle();
        const latest = await reopened.readLatestRevisionRecord();
        const recovered = await reopened.readBlob(second.blobToken);
        const operation = await reopened.readOperation(second.operationId);
        const parent = await reopened.readRevisionRecord(2);
        const firstRecovered = await reopened.readBlob(first.blobToken);

        if (latest.captureSequence !== 3 || latest.blobToken !== second.blobToken) {
            throw new Error("Latest revision was not durable across storage reinitialization.");
        }
        if (recovered.payload.player.hp !== payloadB.player.hp ||
            recovered.payload.inventory.length !== payloadB.inventory.length ||
            recovered.payload.inventory[0] !== payloadB.inventory[0]) {
            throw new Error("Stored payload did not survive storage reinitialization.");
        }
        if (operation.method !== "commit" || operation.arguments.reason !== "browser-test") {
            throw new Error("Operation record was not durably retained.");
        }
        if (parent.parentBlobToken !== first.blobToken) {
            throw new Error("Parent blob linkage was not durably retained.");
        }
        if (firstRecovered.payload.player.hp !== 9) {
            throw new Error("Earlier content-addressed blob was not retained.");
        }

        return {
            databaseName,
            captureSequences: [first.captureSequence, second.captureSequence, duplicate.captureSequence],
            deduplicated: !duplicate.blobStored,
            latestCaptureSequence: latest.captureSequence,
            payloadRecovered: true,
            operationRecovered: true,
            parentLinkRecovered: true,
            priorBlobRetained: true
        };
    });
    assert.deepEqual(result.captureSequences, [1, 2, 3]);
    assert.equal(result.deduplicated, true);
    assert.equal(result.latestCaptureSequence, 3);
    console.log("Browser IndexedDB integration passed:", JSON.stringify(result));
} finally {
    if (browser) await browser.close();
    await new Promise(resolveClose => server.close(resolveClose));
}
