import test from "node:test";
import assert from "node:assert/strict";
import { webcrypto } from "node:crypto";
import { createHostileStateBlobReceptacle, createMemoryHostileBlobStorage } from "./HOSTILE_STATE_BLOB_RECEPTACLE.js";

globalThis.crypto ||= webcrypto;

test("Hostile category writes immutable content and separate event identities", async () => {
    const storage = createMemoryHostileBlobStorage();
    const receptacle = createHostileStateBlobReceptacle({ storage, sessionId: "hostile-test-session", idFactory: (() => { let id = 0; return () => "event-" + (++id); })() });
    const payload = { encounter: { movementSteps: 4, encounterNumber: 2 }, manifestations: [{ id: "m1", active: false, triggered: true }], stalkers: [] };
    const first = await receptacle.captureCommitted(payload, { reason: "manifestation-triggered", source: ["YOMA_MANIFESTATION"] });
    const second = await receptacle.captureCommitted(payload, { reason: "stalker-state-committed", source: ["CORE_ENTRY"], forceEvent: true });
    assert.equal(first.blobStored, true);
    assert.equal(second.blobStored, false);
    assert.notEqual(first.event.eventId, second.event.eventId);
    assert.equal(first.blobToken, second.blobToken);
    const read = await receptacle.readBlob(first.blobToken);
    assert.deepEqual(read.payload, payload);
    assert.equal(read.blob.integrity.verified, true);
});

test("Hostile exact restore validates before applying and verifies the resulting owner state", async () => {
    const receptacle = createHostileStateBlobReceptacle({ storage: createMemoryHostileBlobStorage(), sessionId: "restore-session", idFactory: () => "restore-event" });
    const source = { encounter: { movementSteps: 7 }, manifestations: [{ id: "m2", active: true, triggered: false }], stalkers: [] };
    const captured = await receptacle.captureCommitted(source, { reason: "checkpoint" });
    let live = { encounter: { movementSteps: 0 }, manifestations: [], stalkers: [] };
    const validate = async value => structuredClone(value);
    const apply = async value => { live = structuredClone(value); return true; };\n    const read = async () => structuredClone(live);
    const restored = await receptacle.restoreExact(captured.blobToken, { validate, apply, read });
    assert.equal(restored.restored, true);
    assert.deepEqual(live, source);
    assert.equal(restored.sourceBlobToken, captured.blobToken);
});

test("Hostile restore rejects normalization before live state is touched", async () => {
    const receptacle = createHostileStateBlobReceptacle({ storage: createMemoryHostileBlobStorage(), sessionId: "invalid-restore-session" });
    const captured = await receptacle.captureCommitted({ state: { value: 3 } });
    let applied = false;
    await assert.rejects(receptacle.restoreExact(captured.blobToken, {
        validate: async value => ({ state: { value: 2 } }),
        apply: async () => { applied = true; return true; }
    }), /normalize/);
    assert.equal(applied, false);
});

test("Hostile canonical payload rejects cycles and non-finite values", async () => {
    const receptacle = createHostileStateBlobReceptacle({ storage: createMemoryHostileBlobStorage(), sessionId: "invalid-payload-session" });
    const circular = {}; circular.self = circular;
    await assert.rejects(receptacle.captureCommitted(circular), /circular/);
    await assert.rejects(receptacle.captureCommitted({ value: Infinity }), /non-finite/);
});
