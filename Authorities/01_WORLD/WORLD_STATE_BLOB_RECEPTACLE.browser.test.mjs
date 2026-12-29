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
            createWorldStateBlobReceptacle,
            createIndexedDbWorldBlobStorage
        } = await import("/Authorities/01_WORLD/WORLD_STATE_BLOB_RECEPTACLE.js");

        const databaseName = "xanadu-world-blob-browser-test-" + crypto.randomUUID();
        const sessionId = "browser-integration-session";
        const authorityVersion = "browser-test-authority-1";
        const createReceptacle = () => createWorldStateBlobReceptacle({
            storage: createIndexedDbWorldBlobStorage({ databaseName }),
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


    // Exercise the commit adapter against real browser IndexedDB. The authority
    // below is a controlled World-shaped test double: its snapshot is the
    // only state owned by this model. World objects intentionally remain outside
    // the snapshot and must not be recreated or mutated by World restoration.
    const {
        connectWorldBlobCapture
    } = await import("/Authorities/01_WORLD/WORLD_BLOB_COMMIT_ADAPTER.js");
    const lifecycleDatabase = "xanadu-world-lifecycle-test-" + crypto.randomUUID();
    const lifecycleSession = "explicit-test-run-" + crypto.randomUUID();
    const makeLifecycleStore = (sessionId = lifecycleSession) => createWorldStateBlobReceptacle({
        storage: createIndexedDbWorldBlobStorage({ databaseName: lifecycleDatabase }),
        sessionId,
        authorityVersion
    });
    const clone = value => structuredClone(value);
    function makeTestAuthority(initialState) {
        let state = clone(initialState);
        let revision = 0;
        const subscribers = new Set();
        return {
            id: "WORLD",
            version: authorityVersion,
            getState: () => clone(state),
            getRevision: () => revision,
            subscribe(callback) {
                subscribers.add(callback);
                return () => subscribers.delete(callback);
            },
            commit(nextState, method, args = {}) {
                state = clone(nextState);
                revision += 1;
                for (const callback of subscribers) {
                    callback(clone(state), revision, { method, arguments: args });
                }
            },
            validateSnapshot(snapshot) {
                if (!snapshot || typeof snapshot !== "object" || !snapshot.player) {
                    throw new Error("Invalid test World snapshot.");
                }
                return clone(snapshot);
            },
            restoreSnapshot(snapshot, options = {}) {
                state = clone(snapshot);
                revision += 1;
                for (const callback of subscribers) {
                    callback(clone(state), revision, {
                        method: "restoreSnapshot",
                        operationId: options.operationId,
                        eventId: options.eventId,
                        arguments: { sourceBlobToken: options.sourceBlobToken }
                    });
                }
                return clone(state);
            }
        };
    }

    const worldObjects = {
        openedChest: { id: "chest-17", opened: true, contentsClaimed: true },
        falseDoor: { id: "false-door-4", discovered: true, state: "revealed" }
    };
    const worldObjectsBeforeRestore = clone(worldObjects);
    const lifecycleAuthority = makeTestAuthority({
        player: { hp: 11, gold: 0, reroll: { die: 3 } },
        inventory: ["starter-key"]
    });
    const lifecycleStore = makeLifecycleStore();
    const capture = connectWorldBlobCapture({
        authority: lifecycleAuthority,
        receptacle: lifecycleStore,
        captureInitialState: true,
        onError: error => { throw error; }
    });
    await capture.flush();
    const baseline = await lifecycleStore.readLatestRevisionRecord();

    lifecycleAuthority.commit({
        player: { hp: 8, gold: 25, reroll: { die: 5 } },
        inventory: ["starter-key", "herb"]
    }, "reroll", { target: "die", result: 5 });
    await capture.flush();
    const committed = await lifecycleStore.readLatestRevisionRecord();
    await capture.close();

    if (baseline.captureSequence !== 1 || committed.captureSequence !== 2 ||
        committed.revision !== 1) {
        throw new Error("World commit adapter did not retain baseline and committed state in order.");
    }
    const committedOperation = await lifecycleStore.readOperation(committed.operationId);
    if (committedOperation.method !== "reroll" ||
        committedOperation.arguments.target !== "die" ||
        committedOperation.arguments.result !== 5) {
        throw new Error("World reroll operation metadata was not retained.");
    }

    // Reopen the same database under the same explicitly supplied test run ID.
    // A different run ID must see no history from this run.
    const reopenedLifecycleStore = makeLifecycleStore();
    const reopenedLatest = await reopenedLifecycleStore.readLatestRevisionRecord();
    const isolatedStore = makeLifecycleStore("different-test-run");
    const isolatedLatest = await isolatedStore.readLatestRevisionRecord();
    if (reopenedLatest?.blobToken !== committed.blobToken || isolatedLatest !== null) {
        throw new Error("Run-scoped World history was not isolated across reload.");
    }

    // Exact World restoration is intentionally unable to mutate World-owned
    // objects: they are not part of the World snapshot or restore interface.
    const restoreTarget = makeTestAuthority({
        player: { hp: 2, gold: 0, reroll: { die: 1 } },
        inventory: []
    });
    const restoreResult = await reopenedLifecycleStore.restoreExact({
        blobToken: baseline.blobToken,
        authority: restoreTarget
    });
    if (!restoreResult.success ||
        restoreTarget.getState().player.hp !== 11 ||
        restoreTarget.getState().inventory[0] !== "starter-key") {
        throw new Error("Exact World snapshot restoration failed after reopening storage.");
    }
    if (JSON.stringify(worldObjects) !== JSON.stringify(worldObjectsBeforeRestore)) {
        throw new Error("World snapshot restoration mutated World-owned objects.");
    }

    const coreResponse = await fetch("/Authorities/00_CORE/CORE_ENTRY.js");
    if (!coreResponse.ok) throw new Error("CORE_ENTRY source could not be loaded for wiring verification.");
    const coreSource = await coreResponse.text();
    const connectionCalls = (coreSource.match(/startWorldBlobCapture\(\);/g) || []).length;
    const closeCalls = (coreSource.match(/worldBlobRuntime\.close\(\)/g) || []).length;
    if (!coreSource.includes("getSessionSeed()") ||
        !coreSource.includes("createWorldBlobRuntime({") ||
        connectionCalls !== 3 ||
        closeCalls !== 3 ||
        !/Version:\s*1\.9\.\d+/.test(coreSource) ||
        !coreSource.includes("createHostileBlobRuntime({") ||
        !coreSource.includes("createWorldBlobRuntime({") ||
        (coreSource.match(/startWorldBlobCapture\(\);/g) || []).length !== 3 ||
        (coreSource.match(/startHostileBlobCapture\(\);/g) || []).length !== 3 ||
        (coreSource.match(/Hostile capture close failed during fresh-session reset/g) || []).length !== 2 ||
        !coreSource.includes("createRuntimeBlobRuntime({") ||
        (coreSource.match(/startRuntimeBlobCapture\(\);/g) || []).length !== 3) {
        throw new Error("CORE_ENTRY does not connect and rotate World blob capture at the expected session lifecycle points.");
    }

    const interfaceResponse = await fetch("/Authorities/08_INTERFACE/INTERFACE_AUTHORITY.js");
    if (!interfaceResponse.ok) throw new Error("Interface Authority source could not be loaded.");
    const interfaceSource = await interfaceResponse.text();
    const worldAuthorityResponse = await fetch("/Authorities/01_WORLD/WORLD_AUTHORITY.js");
    if (!worldAuthorityResponse.ok) throw new Error("WORLD_AUTHORITY source could not be loaded.");
    const worldAuthoritySource = await worldAuthorityResponse.text();
    const worldInstanceResponse = await fetch("/Authorities/01_WORLD/WORLD_INSTANCE.js");
    if (!worldInstanceResponse.ok) throw new Error("WORLD_INSTANCE source could not be loaded.");
    const worldInstanceSource = await worldInstanceResponse.text();

    const footprintResponse = await fetch("/Authorities/09_ASSET/STALKER/FOOTPRINT_DECAL.svg");
    if (!footprintResponse.ok) throw new Error("Stalker footprint SVG asset could not be loaded.");
    const footprintSvg = await footprintResponse.text();
    const footprintUrl = URL.createObjectURL(new Blob([footprintSvg], { type: "image/svg+xml" }));
    const footprintImage = new Image();
    footprintImage.src = footprintUrl;
    await footprintImage.decode();
    URL.revokeObjectURL(footprintUrl);
    if (footprintImage.naturalWidth !== 512 || footprintImage.naturalHeight !== 512 ||
        !worldInstanceSource.includes("function createStalkerFootprintDecal") ||
        !worldInstanceSource.includes("function updateStalkerFootprintAnimations") ||
        !worldInstanceSource.includes("updateStalkerFootprintAnimations(frameTime)") ||
        !worldInstanceSource.includes("mesh.rotation.set(-Math.PI / 2, -direction * Math.PI / 2, 0)") ||
        !worldInstanceSource.includes("record.mesh.rotation.y = -direction * Math.PI / 2") ||
        worldInstanceSource.includes("record.mesh.rotation.z = -direction * Math.PI / 2") ||
        !worldInstanceSource.includes("FOOTPRINT_DECAL.svg")) {
        throw new Error("Stalker footprint asset or World decal rendering integration is incomplete.");
    }

    const { parseMapObjectData } = await import("/Authorities/03_GEOMETRY/DUNGEON_BUILDER.js");
    const testMapResponse = await fetch("/Authorities/03_GEOMETRY/MAPS/test-002.objects.json");
    if (!testMapResponse.ok) throw new Error("Stalker Footsteps test map sidecar could not be loaded.");
    const testMapSidecar = await testMapResponse.json();
    const testMapObjects = parseMapObjectData(
        testMapSidecar,
        testMapSidecar.width,
        testMapSidecar.height
    );
    if (testMapObjects.placements.filter(item => item.type === "stalkerSpawnMarker").length !== 1 ||
        testMapObjects.placements.some(item => item.type === "stalkerFootstepsMarker") ||
        !coreSource.includes("function updateStalkerFootsteps(") ||
        !coreSource.includes("footstepsPath") ||
        !coreSource.includes('footsteps: placement.type === "stalkerSpawnMarker"') ||
        coreSource.includes("stalkerFootstepsMarker")) {
        throw new Error("The existing Stalker marker is not wired to the footprint trail.");
    }

    if (!/const AUTHORITY_VERSION = "1\.16\.\d+"/.test(worldAuthoritySource) ||
        !/Version:\s*1\.7\.\d+/.test(worldInstanceSource) ||
        !worldAuthoritySource.includes("function validateSnapshot(snapshot)") ||
        !worldAuthoritySource.includes("function restoreSnapshot(snapshot") ||
        !worldAuthoritySource.includes("function registerFieldObject(record)") ||
        !/const AUTHORITY_VERSION = "1\.27\.\d+"/.test(interfaceSource) ||
        !interfaceSource.includes("data-logbook-toggle") ||
        !interfaceSource.includes('data-logbook-tab="Runtime"') ||
        !interfaceSource.includes('data-runtime-segment="Runtime_Talk"') ||
        !interfaceSource.includes("data-logbook-refresh") ||
        !interfaceSource.includes("function refreshFromAuthorities()") ||
        !interfaceSource.includes("data-message-speed") ||
        !coreSource.includes("function addWorldReferences(result = {})") ||
        !coreSource.includes("function connectLogBookModels()") ||
        !coreSource.slice(coreSource.indexOf("function startRuntimeBlobCapture()"), coreSource.indexOf("function registerInteractUiuxModelReader(")).includes("connectLogBookModels();") ||
        !worldAuthoritySource.includes("function getObjectReference(id)") ||
        !worldAuthoritySource.includes("function highlightObject(id)") ||
        !worldInstanceSource.includes("highlightObservationTarget(id)") ||
        !worldAuthoritySource.includes("function setWorldRuntimeRecord(key, value)") ||
        !worldAuthoritySource.includes("function subscribe(callback)") ||
        !worldAuthoritySource.includes('record.encounterStart !== "talk"') ||
        !worldInstanceSource.includes("restoreFalseWallTarget") ||
        !worldInstanceSource.includes("falseWallRemovedObstacles") ||
        !worldInstanceSource.includes("extinguishedCandles") ||
        !worldInstanceSource.includes("blockedYomaEdges") ||
        !worldInstanceSource.includes("destroyedFalseWalls") ||
        !coreSource.includes('kind: "talker"') ||
        !coreSource.includes('encounterStart: "talk"') ||
        !coreSource.includes("connectWorldRestoreProjection") ||
        !coreSource.includes("createYomaInstance(saved.talkerId") ||
        !coreSource.includes("restoredTalkers.values()")) {
        throw new Error("World owner snapshot, field-object boundary, or restore projection is incomplete.");
    }

    const {
        ensureSessionSeed,
        plantSessionSeed,
        getSessionSeed
    } = await import("/Authorities/00_CORE/SESSION_SEED.js");
    localStorage.removeItem("xanadu.session.seed.v1");
    const initialSeed = ensureSessionSeed();
    const reloadSeed = ensureSessionSeed();
    if (!initialSeed || reloadSeed !== initialSeed || getSessionSeed() !== initialSeed) {
        throw new Error("Canonical session seed was not stable across reload initialization.");
    }
    const {
        createWorldBlobRuntime
    } = await import("/Authorities/01_WORLD/WORLD_BLOB_COMMIT_ADAPTER.js");
    const runtimeDatabase = "xanadu-world-runtime-seed-test-" + crypto.randomUUID();
    const runtimeAuthority = makeTestAuthority({
        player: { hp: 7 },
        inventory: ["session-test-item"]
    });
    const runtimeSessionId = initialSeed;
    const connectedRuntime = createWorldBlobRuntime({
        authority: runtimeAuthority,
        sessionId: runtimeSessionId,
        storage: createIndexedDbWorldBlobStorage({ databaseName: runtimeDatabase }),
        captureInitialState: true,
        onError: error => { throw error; }
    });
    if (!connectedRuntime.enabled) {
        throw new Error("World blob runtime did not enable with the canonical session seed.");
    }
    await connectedRuntime.capture.flush();
    const runtimeBaseline = await connectedRuntime.receptacle.readLatestRevisionRecord();
    if (runtimeBaseline?.sessionId !== runtimeSessionId || runtimeBaseline.captureSequence !== 1) {
        throw new Error("World blob runtime did not capture its baseline under the canonical session ID.");
    }
    await connectedRuntime.close();

    const freshSeed = plantSessionSeed();
    if (!freshSeed || freshSeed === initialSeed || ensureSessionSeed() !== freshSeed) {
        throw new Error("Explicit fresh-session initialization did not plant a new stable seed.");
    }

    return {
        databaseName,
        captureSequences: [first.captureSequence, second.captureSequence, duplicate.captureSequence],
        deduplicated: !duplicate.blobStored,
        latestCaptureSequence: latest.captureSequence,
        payloadRecovered: true,
        operationRecovered: true,
        parentLinkRecovered: true,
        priorBlobRetained: true,
        lifecycle: {
            baselineAndCommitCaptured: true,
            rerollOperationMetadataRecovered: true,
            sameRunRecoveredAfterReopen: true,
            differentRunIsolated: true,
            exactWorldRestoreAfterReopen: true,
            worldObjectsUnchanged: true,
            canonicalSessionSeedStableAcrossReload: true,
            freshSessionPlantsNewSeed: true
        }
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
