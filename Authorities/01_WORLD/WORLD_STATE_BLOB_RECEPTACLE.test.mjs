"use strict";

import test from "node:test";
import assert from "node:assert/strict";
import { webcrypto } from "node:crypto";

globalThis.crypto ||= webcrypto;

import {
    createWorldStateBlobReceptacle,
    createMemoryWorldBlobStorage
} from "./WORLD_STATE_BLOB_RECEPTACLE.js";
import { connectWorldBlobCapture } from "./WORLD_BLOB_COMMIT_ADAPTER.js";
const AUTHORITY_VERSION = "1.15.0";

function fakeAuthority(initialState, revision = 0) {
    let state = structuredClone(initialState);
    let currentRevision = revision;
    const subscribers = new Set();

    return {
        id: "WORLD",
        version: AUTHORITY_VERSION,
        getState: () => structuredClone(state),
        getRevision: () => currentRevision,
        validateSnapshot(snapshot) {
            if (!snapshot || typeof snapshot !== "object" || !snapshot.player) {
                throw new TypeError("Invalid World snapshot");
            }
            return structuredClone(snapshot);
        },
        restoreSnapshot(snapshot, options = {}) {
            state = structuredClone(snapshot);
            currentRevision += 1;
            for (const callback of subscribers) {
                callback(structuredClone(state), currentRevision, {
                    method: "restoreSnapshot",
                    operationId: options.operationId,
                    eventId: options.eventId,
                    arguments: { sourceBlobToken: options.sourceBlobToken }
                });
            }
            return structuredClone(state);
        },
        subscribe(callback) {
            subscribers.add(callback);
            return () => subscribers.delete(callback);
        },
        emit(nextState, operation = { method: "commit" }) {
            state = structuredClone(nextState);
            currentRevision += 1;
            for (const callback of subscribers) {
                callback(structuredClone(state), currentRevision, operation);
            }
        }
    };
}

function makeState(hp, extra = {}) {
    return {
        player: { hp, optional: undefined },
        dog: { hp: 8 },
        inventory: [],
        log: [],
        ...extra
    };
}

function makeReceptacle(storage = createMemoryWorldBlobStorage()) {
    return createWorldStateBlobReceptacle({
        storage,
        sessionId: "test-session",
        authorityId: "WORLD",
        authorityVersion: AUTHORITY_VERSION
    });
}

test("World snapshot validation is non-mutating", () => {
    const authority = fakeAuthority(makeState(11), 3);
    const before = authority.getState();
    const revision = authority.getRevision();
    const validated = authority.validateSnapshot(before);
    assert.deepEqual(validated, before);
    assert.deepEqual(authority.getState(), before);
    assert.equal(authority.getRevision(), revision);
    assert.throws(() => authority.validateSnapshot({ invalid: true }), /Invalid World snapshot/);
    assert.deepEqual(authority.getState(), before);
    assert.equal(authority.getRevision(), revision);
});

test("captures immutable content and distinct ordered revision records", async () => {
    const storage = createMemoryWorldBlobStorage();
    const receptacle = makeReceptacle(storage);

    const first = await receptacle.captureCommittedState({
        revision: 0,
        payload: makeState(11),
        operation: { method: "initialSnapshot" }
    });
    const second = await receptacle.captureCommittedState({
        revision: 1,
        payload: makeState(10),
        operation: { method: "commit", arguments: { source: "test" } }
    });

    assert.equal(first.captureSequence, 1);
    assert.equal(second.captureSequence, 2);
    assert.equal(second.revisionRecord.parentBlobToken, first.blobToken);
    assert.notEqual(first.blobToken, second.blobToken);
    assert.equal((await receptacle.readBlob(first.blobToken)).payload.player.hp, 11);
    assert.equal((await receptacle.readRevisionRecord(2)).blobToken, second.blobToken);
    assert.equal((await receptacle.readLatestRevisionRecord()).captureSequence, 2);
    assert.equal((await receptacle.readOperation(second.operationId)).method, "commit");
});

test("deduplicates identical payloads without merging commit occurrences", async () => {
    const receptacle = makeReceptacle();
    const first = await receptacle.captureCommittedState({
        revision: 1,
        payload: makeState(11),
        operation: { method: "commit" }
    });
    const second = await receptacle.captureCommittedState({
        revision: 2,
        payload: makeState(11),
        operation: { method: "commit" }
    });

    assert.equal(first.blobToken, second.blobToken);
    assert.equal(first.blobStored, true);
    assert.equal(second.blobStored, false);
    assert.equal(second.captureSequence, 2);
    assert.notEqual(first.operationId, second.operationId);
});

test("typed canonical encoding distinguishes undefined from absent properties", async () => {
    const receptacle = makeReceptacle();
    const withUndefined = await receptacle.captureCommittedState({
        revision: 1,
        payload: makeState(11),
        operation: { method: "commit" }
    });
    const withoutProperty = makeState(11);
    delete withoutProperty.player.optional;
    const absent = await receptacle.captureCommittedState({
        revision: 2,
        payload: withoutProperty,
        operation: { method: "commit" }
    });

    assert.notEqual(withUndefined.blobToken, absent.blobToken);
});

test("canonical encoding preserves sparse array slots and negative zero", async () => {
    const receptacle = makeReceptacle();
    const payload = makeState(11);
    payload.values = new Array(2);
    payload.values[1] = -0;
    const captured = await receptacle.captureCommittedState({
        revision: 1,
        payload,
        operation: { method: "commit" }
    });
    const restored = (await receptacle.readBlob(captured.blobToken)).payload;

    assert.equal(Object.prototype.hasOwnProperty.call(restored.values, 0), false);
    assert.equal(Object.prototype.hasOwnProperty.call(restored.values, 1), true);
    assert.equal(Object.is(restored.values[1], -0), true);
});

test("rejects a corrupted stored payload during retrieval", async () => {
    const baseStorage = createMemoryWorldBlobStorage();
    const storage = {
        ...baseStorage,
        async getBlob(token) {
            const blob = await baseStorage.getBlob(token);
            if (blob) blob.payloadEncoding = "tampered";
            return blob;
        }
    };
    const receptacle = makeReceptacle(storage);
    const captured = await receptacle.captureCommittedState({
        revision: 1,
        payload: makeState(11),
        operation: { method: "commit" }
    });

    await assert.rejects(
        () => receptacle.readBlob(captured.blobToken),
        /integrity verification failed/
    );
});

test("exact restoration validates before changing live state and records the restore", async () => {
    const storage = createMemoryWorldBlobStorage();
    const receptacle = makeReceptacle(storage);
    const sourceState = makeState(7);
    const source = await receptacle.captureCommittedState({
        revision: 4,
        payload: sourceState,
        operation: { method: "commit" }
    });
    const authority = fakeAuthority(makeState(2), 12);
    const adapter = connectWorldBlobCapture({ authority, receptacle });
    await adapter.flush();

    const result = await receptacle.restoreExact({
        blobToken: source.blobToken,
        authority
    });

    assert.equal(result.success, true);
    assert.equal(result.exactMatch, true);
    assert.deepEqual(authority.getState(), sourceState);
    assert.equal(result.restoredRevision, 13);
    assert.equal(result.restoreOperationRetained, true);
    await adapter.flush();
    const operation = await receptacle.readOperation(result.restoreOperationId);
    assert.equal(operation.method, "restoreSnapshot");
    assert.equal(operation.arguments.sourceBlobToken, source.blobToken);
    await adapter.close();
});

test("rejects an invalid exact restore without changing the live Authority", async () => {
    const receptacle = makeReceptacle();
    const invalidState = makeState(-1);
    const source = await receptacle.captureCommittedState({
        revision: 1,
        payload: invalidState,
        operation: { method: "commit" }
    });
    const authority = fakeAuthority(makeState(5), 8);
    const before = authority.getState();

    authority.validateSnapshot = snapshot => {
        if (snapshot.player.hp < 0) throw new RangeError("Invalid player HP");
        return structuredClone(snapshot);
    };

    await assert.rejects(
        () => receptacle.restoreExact({ blobToken: source.blobToken, authority }),
        /Invalid player HP/
    );
    assert.deepEqual(authority.getState(), before);
    assert.equal(authority.getRevision(), 8);
});

test("blob runtime disables itself when durable browser storage is unavailable", async () => {
    const { createWorldBlobRuntime } = await import("./WORLD_BLOB_COMMIT_ADAPTER.js");
    const authority = fakeAuthority(makeState(11), 0);
    const runtime = createWorldBlobRuntime({
        authority,
        sessionId: "test-session-no-indexeddb",
        onError: () => {}
    });

    assert.equal(runtime.enabled, false);
    assert.match(runtime.error, /IndexedDB is unavailable/);
    assert.equal((await runtime.close()).disabled, true);
});

test("capture adapter serializes initial and subsequent committed snapshots", async () => {
    const receptacle = makeReceptacle();
    const authority = fakeAuthority(makeState(11), 0);
    const adapter = connectWorldBlobCapture({ authority, receptacle });

    authority.emit(makeState(10));
    authority.emit(makeState(9));
    const status = await adapter.flush();

    assert.equal(status.lastQueuedRevision, 2);
    assert.equal(status.lastError, null);
    const latest = await receptacle.readLatestRevisionRecord();
    assert.equal(latest.revision, 2);
    assert.equal((await receptacle.readBlob(latest.blobToken)).payload.player.hp, 9);

    await adapter.close();
    assert.equal(adapter.getStatus().active, false);
});
