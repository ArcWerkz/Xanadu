import test from "node:test";
import assert from "node:assert/strict";
import { webcrypto } from "node:crypto";
import { createHostileStateBlobReceptacle, createMemoryHostileBlobStorage } from "./HOSTILE_STATE_BLOB_RECEPTACLE.js";
import { createYomaEncounterAuthority } from "./COMBAT/Yoma/YOMA_ENCOUNTER_AUTHORITY.js";
import { createYomaManifestationAuthority } from "./COMBAT/Yoma/YOMA_MANIFESTATION_AUTHORITY.js";
import { createHostileBlobRuntime } from "./HOSTILE_BLOB_COMMIT_ADAPTER.js";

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
    const receptacle = createHostileStateBlobReceptacle({ storage: createMemoryHostileBlobStorage(), sessionId: "restore-session", idFactory: (() => { let id = 0; return () => "restore-event-" + (++id); })() });
    const source = { encounter: { movementSteps: 7 }, manifestations: [{ id: "m2", active: true, triggered: false }], stalkers: [] };
    const captured = await receptacle.captureCommitted(source, { reason: "checkpoint" });
    let live = { encounter: { movementSteps: 0 }, manifestations: [], stalkers: [] };
    const validate = async value => structuredClone(value);
    const apply = async value => { live = structuredClone(value); return true; };
    const read = async () => structuredClone(live);
    const restored = await receptacle.restoreExact(captured.blobToken, { validate, apply, read });
    assert.equal(restored.restored, true);
    assert.deepEqual(live, source);
    assert.equal(restored.sourceBlobToken, captured.blobToken);
    assert.notEqual(restored.restoreEventId, captured.event.eventId);
});

test("Hostile exact restore reports verified live restoration when its history write fails", async () => {
    const base = createMemoryHostileBlobStorage();
    let failWrites = false;
    const storage = {
        getBlob: token => base.getBlob(token),
        getLatest: sessionId => base.getLatest(sessionId),
        getEvent: eventId => base.getEvent(eventId),
        commit: input => failWrites
            ? Promise.reject(new Error("restore history unavailable"))
            : base.commit(input)
    };
    const receptacle = createHostileStateBlobReceptacle({ storage, sessionId: "restore-retention-session" });
    const source = { encounter: { movementSteps: 4 }, manifestations: [], stalkers: [] };
    const captured = await receptacle.captureCommitted(source);
    let live = { encounter: { movementSteps: 0 }, manifestations: [], stalkers: [] };
    failWrites = true;
    const result = await receptacle.restoreExact(captured.blobToken, {
        validate: async value => structuredClone(value),
        apply: async value => { live = structuredClone(value); return true; },
        read: async () => structuredClone(live)
    });
    assert.equal(result.restored, true);
    assert.equal(result.restoreEventRetained, false);
    assert.equal(result.restoreEventId, null);
    assert.match(result.persistenceError, /history unavailable/);
    assert.deepEqual(live, source);
});

test("Hostile restore rejects normalization before live state is touched", async () => {
    const receptacle = createHostileStateBlobReceptacle({ storage: createMemoryHostileBlobStorage(), sessionId: "invalid-restore-session" });
    const captured = await receptacle.captureCommitted({ state: { value: 3 } });
    let applied = false;
    await assert.rejects(receptacle.restoreExact(captured.blobToken, {
        validate: async value => ({ state: { value: 2 } }),
        apply: async () => { applied = true; return true; },
        read: async () => ({ state: { value: 3 } })
    }), /normalize/);
    assert.equal(applied, false);
});

test("Hostile canonical payload rejects cycles and non-finite values", async () => {
    const receptacle = createHostileStateBlobReceptacle({ storage: createMemoryHostileBlobStorage(), sessionId: "invalid-payload-session" });
    const circular = {}; circular.self = circular;
    await assert.rejects(receptacle.captureCommitted(circular), /circular/);
    await assert.rejects(receptacle.captureCommitted({ value: Infinity }), /non-finite/);
});


test("Yōma source owners validate and restore Hostile state without replacing ownership", async () => {
    const battle = { getStatus: () => ({ active: false }), beginBattle: () => ({ phase: "active" }) };
    const context = { getAuthority: id => id === "battle" ? battle : null };
    const encounter = createYomaEncounterAuthority({ random: () => 0.5 });
    await encounter.initialize(context);
    await encounter.start();
    const encounterSnapshot = encounter.getState();
    const encounterTarget = {
        ...encounterSnapshot,
        movementSteps: 3,
        encounterNumber: 4,
        lastEncounter: {
            encounterId: "yoma-random-4",
            yomaId: "oni",
            yomaName: "Oni",
            yomaIds: ["oni"],
            yomaNames: ["Oni"],
            formationPattern: 6,
            encounterNumber: 4,
            source: "random"
        }
    };
    const stagedEncounter = encounter.validateSnapshot(encounterTarget);
    assert.equal(encounter.getState().movementSteps, encounterSnapshot.movementSteps);
    encounter.restoreSnapshot(stagedEncounter);
    assert.equal(encounter.getState().movementSteps, 3);
    assert.equal(encounter.getState().encounterNumber, 4);

    const manifestation = createYomaManifestationAuthority();
    await manifestation.initialize(context);
    await manifestation.start();
    manifestation.registerManifestation({
        id: "map-test-manifestation-1",
        yomaId: "tengu",
        position: { x: 2, z: 3 },
        active: false,
        metadata: { source: "test" }
    });
    const generated = manifestation.registerManifestation({
        yomaId: "tengu",
        position: { x: 3, z: 4 }
    });
    assert.equal(generated.id, "yoma-manifestation-1");
    const manifestationSnapshot = manifestation.getState();
    const stagedManifestation = manifestation.validateSnapshot(manifestationSnapshot);
    manifestation.removeManifestation("map-test-manifestation-1");
    manifestation.removeManifestation(generated.id);
    manifestation.restoreSnapshot(stagedManifestation);
    assert.equal(manifestation.getManifestation("map-test-manifestation-1")?.active, false);
    assert.equal(manifestation.getManifestation("map-test-manifestation-1")?.metadata.source, "test");
    const afterRestore = manifestation.registerManifestation({
        yomaId: "tengu",
        position: { x: 4, z: 5 }
    });
    assert.equal(afterRestore.id, "yoma-manifestation-2");
});


test("Hostile adapter captures owner commits synchronously and suppresses unchanged state", async () => {
    function makeSource(id, initial) {
        let state = structuredClone(initial);
        const listeners = new Set();
        return {
            id,
            getState: () => structuredClone(state),
            subscribe(callback) { listeners.add(callback); return () => listeners.delete(callback); },
            commit(next, event) {
                state = structuredClone(next);
                for (const listener of listeners) listener(structuredClone(state), event);
            },
            mutateWithoutCommit(next) { state = structuredClone(next); }
        };
    }
    const encounter = makeSource("YOMA_ENCOUNTER", { steps: 0 });
    const manifestation = makeSource("YOMA_MANIFESTATION", { records: [] });
    const runtime = createHostileBlobRuntime({
        sessionId: "adapter-session",
        sources: [encounter, manifestation],
        storage: createMemoryHostileBlobStorage(),
        getPayload: snapshots => ({ encounter: snapshots.YOMA_ENCOUNTER, manifestations: snapshots.YOMA_MANIFESTATION.records })
    });
    await runtime.flush();
    encounter.commit({ steps: 1 }, "movement-step");
    // A later uncommitted mutation must not replace the state already queued.
    encounter.mutateWithoutCommit({ steps: 2 });
    await runtime.flush();
    const latest = await runtime.receptacle.getLatestEvent();
    const stored = await runtime.receptacle.readBlob(latest.blobToken);
    assert.equal(stored.payload.encounter.steps, 1);
    encounter.mutateWithoutCommit({ steps: 1 });
    await runtime.captureNow("no-op-core-checkpoint", "CORE_ENTRY");
    await runtime.flush();
    const unchanged = await runtime.receptacle.getLatestEvent();
    assert.equal(unchanged.sequence, latest.sequence);
    await runtime.close();
});


test("Hostile retrieval rejects a corrupted stored payload", async () => {
    const base = createMemoryHostileBlobStorage();
    let corrupt = false;
    const storage = {
        getBlob: async token => {
            const blob = await base.getBlob(token);
            if (corrupt && blob) blob.payloadEncoding += "corrupt";
            return blob;
        },
        getLatest: sessionId => base.getLatest(sessionId),
        getEvent: eventId => base.getEvent(eventId),
        commit: input => base.commit(input)
    };
    const receptacle = createHostileStateBlobReceptacle({ storage, sessionId: "integrity-session" });
    const captured = await receptacle.captureCommitted({ marker: { armed: true } });
    corrupt = true;
    await assert.rejects(receptacle.readBlob(captured.blobToken), /integrity/);
});

test("Hostile write failure does not publish an event reference", async () => {
    const storage = {
        async getBlob() { return null; },
        async getLatest() { return null; },
        async getEvent() { return null; },
        async commit() { throw new Error("simulated durable write failure"); }
    };
    const receptacle = createHostileStateBlobReceptacle({ storage, sessionId: "failed-write-session" });
    await assert.rejects(receptacle.captureCommitted({ encounter: { step: 2 } }), /simulated durable write failure/);
    assert.equal(await receptacle.getLatestEvent(), null);
});

test("Hostile adapter publishes every retained category commit to cross-model readers", async () => {
    let value = { movementSteps: 0 };
    const listeners = new Set();
    const source = {
        id: "YOMA_ENCOUNTER",
        getState: () => structuredClone(value),
        subscribe(callback) { listeners.add(callback); return () => listeners.delete(callback); },
        commit(next, event) {
            value = structuredClone(next);
            for (const callback of listeners) callback(structuredClone(value), event);
        }
    };
    const runtime = createHostileBlobRuntime({
        sessionId: "hostile-uiux-notification-session",
        sources: [source],
        storage: createMemoryHostileBlobStorage(),
        getPayload: snapshots => ({ encounter: snapshots.YOMA_ENCOUNTER })
    });
    const notifications = [];
    const unsubscribe = runtime.subscribe((payload, operation) => notifications.push({ payload, operation }));
    await runtime.flush();
    source.commit({ movementSteps: 3 }, "movement-step");
    await runtime.flush();
    assert.equal(runtime.id, "HOSTILE");
    assert.equal(notifications.length, 2);
    assert.equal(notifications[0].operation.method, "initial-baseline");
    assert.equal(notifications[1].operation.method, "movement-step");
    assert.equal(notifications[1].payload.encounter.movementSteps, 3);
    unsubscribe();
    await runtime.close();
    assert.equal(listeners.size, 0);
});
