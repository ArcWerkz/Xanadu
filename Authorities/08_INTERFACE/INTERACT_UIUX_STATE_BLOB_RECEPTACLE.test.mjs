import test from "node:test";
import assert from "node:assert/strict";
import { webcrypto } from "node:crypto";
import {
    createInteractUiuxStateBlobReceptacle,
    createMemoryInteractUiuxBlobStorage
} from "./INTERACT_UIUX_STATE_BLOB_RECEPTACLE.js";
import { createInteractUiuxBlobRuntime } from "./INTERACT_UIUX_BLOB_COMMIT_ADAPTER.js";

globalThis.crypto ||= webcrypto;

function fakeInterface(initial = { schemaVersion: 1, activePanel: "ABILITIES" }) {
    let state = structuredClone(initial);
    const listeners = new Set();
    return {
        getPersistenceState: () => structuredClone(state),
        validatePersistenceState: value => {
            if (!value || value.schemaVersion !== 1 || typeof value.activePanel !== "string") {
                throw new TypeError("Invalid fake presentation state.");
            }
            return structuredClone(value);
        },
        restorePersistenceState: value => { state = structuredClone(value); return structuredClone(state); },
        subscribePersistence(callback) {
            listeners.add(callback);
            return () => listeners.delete(callback);
        },
        change(next, reason = "ui-change") {
            state = structuredClone(next);
            for (const listener of listeners) listener(structuredClone(state), 1, { reason });
        }
    };
}

test("Interact UI/UX stores presentation records separately from owner-model context", async () => {
    const storage = createMemoryInteractUiuxBlobStorage();
    const receptacle = createInteractUiuxStateBlobReceptacle({
        storage, sessionId: "uiux-test-session",
        idFactory: (() => { let id = 0; return () => "uiux-event-" + (++id); })()
    });
    const payload = {
        schemaVersion: 1,
        presentation: { schemaVersion: 1, activePanel: "ABILITIES" },
        modelContext: { Gameplay: { revision: 4 }, World: { mapId: "map-a" } }
    };
    const first = await receptacle.captureCommitted(payload, { reason: "initial", source: ["INTERFACE"] });
    const second = await receptacle.captureCommitted(payload, { reason: "same-state", source: ["INTERFACE"], forceEvent: true });
    assert.equal(first.blobStored, true);
    assert.equal(second.blobStored, false);
    assert.notEqual(first.event.eventId, second.event.eventId);
    assert.equal(first.blobToken, second.blobToken);
    assert.deepEqual((await receptacle.readBlob(first.blobToken)).payload, payload);
});

test("Interact UI/UX adapter reads every registered model on UI and owner commits", async () => {
    const ui = fakeInterface();
    let reads = 0;
    const sourceListeners = new Set();
    const owner = {
        id: "GAMEPLAY",
        subscribe(callback) { sourceListeners.add(callback); return () => sourceListeners.delete(callback); },
        commit() { for (const listener of sourceListeners) listener({}, { method: "gameplay-commit" }); }
    };
    const runtime = createInteractUiuxBlobRuntime({
        sessionId: "uiux-adapter-session",
        interfaceAuthority: ui,
        sources: [owner],
        storage: createMemoryInteractUiuxBlobStorage(),
        readModels: async () => {
            reads += 1;
            return { Gameplay: { revision: reads }, World: { mapId: "map-a" }, Runtime: { revision: 2 } };
        }
    });
    await runtime.flush();
    ui.change({ schemaVersion: 1, activePanel: "DOG" });
    await runtime.flush();
    owner.commit();
    await runtime.flush();
    assert.ok(reads >= 3);
    const latest = await runtime.receptacle.getLatestEvent();
    const stored = await runtime.receptacle.readBlob(latest.blobToken);
    assert.equal(stored.payload.presentation.activePanel, "DOG");
    assert.deepEqual(Object.keys(stored.payload.modelContext).sort(), ["Gameplay", "Runtime", "World"]);
    await runtime.close();
});

test("Interact UI/UX exact restore is owner-context checked and restores presentation only", async () => {
    const ui = fakeInterface();
    const storage = createMemoryInteractUiuxBlobStorage();
    let modelContext = { Gameplay: { revision: 1 }, World: { mapId: "map-a" } };
    const runtime = createInteractUiuxBlobRuntime({
        sessionId: "uiux-restore-session",
        interfaceAuthority: ui,
        storage,
        readModels: async () => structuredClone(modelContext)
    });
    await runtime.flush();
    ui.change({ schemaVersion: 1, activePanel: "DOG" });
    await runtime.flush();
    const latest = await runtime.receptacle.getLatestEvent();
    const snapshot = await runtime.receptacle.readBlob(latest.blobToken);
    ui.change({ schemaVersion: 1, activePanel: "ABILITIES" });
    await runtime.flush();
    const restored = await runtime.restoreExact(latest.blobToken);
    assert.equal(restored.restored, true);
    assert.deepEqual(ui.getPersistenceState(), snapshot.payload.presentation);
    modelContext = { Gameplay: { revision: 2 }, World: { mapId: "map-b" } };
    const second = await runtime.receptacle.captureCommitted({
        schemaVersion: 1,
        presentation: { schemaVersion: 1, activePanel: "DOG" },
        modelContext: { Gameplay: { revision: 1 }, World: { mapId: "map-a" } }
    });
    await assert.rejects(runtime.restoreExact(second.blobToken), /no longer matches/);
    await runtime.close();
});

test("Interact UI/UX rejects malformed payloads and corrupted blobs", async () => {
    const base = createMemoryInteractUiuxBlobStorage();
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
    const receptacle = createInteractUiuxStateBlobReceptacle({ storage, sessionId: "uiux-integrity-session" });
    await assert.rejects(receptacle.captureCommitted([]), /plain object/);
    const saved = await receptacle.captureCommitted({ schemaVersion: 1, presentation: {}, modelContext: {} });
    corrupt = true;
    await assert.rejects(receptacle.readBlob(saved.blobToken), /integrity/);
});

test("Interact UI/UX transition restore rebinds presentation to current model context", async () => {
    const ui = fakeInterface();
    let modelContext = { Gameplay: { playerClass: "dosa", revision: 1 }, World: { mapId: "map-a" } };
    const runtime = createInteractUiuxBlobRuntime({
        sessionId: "uiux-transition-session",
        interfaceAuthority: ui,
        storage: createMemoryInteractUiuxBlobStorage(),
        readModels: async () => structuredClone(modelContext)
    });
    await runtime.flush();
    ui.change({ schemaVersion: 1, activePanel: "DOG" });
    await runtime.flush();
    const sourceEvent = await runtime.receptacle.getLatestEvent();
    modelContext = { Gameplay: { playerClass: "dosa", revision: 2 }, World: { mapId: "map-b" } };
    ui.change({ schemaVersion: 1, activePanel: "ABILITIES" });
    await runtime.flush();
    const result = await runtime.restorePresentation(sourceEvent.blobToken);
    assert.equal(result.restored, true);
    assert.equal(result.modelContextReconciled, true);
    assert.equal(ui.getPersistenceState().activePanel, "DOG");
    await runtime.flush();
    const latest = await runtime.receptacle.getLatestEvent();
    const restoredRecord = await runtime.receptacle.readBlob(latest.blobToken);
    assert.deepEqual(restoredRecord.payload.modelContext, modelContext);
    assert.equal(restoredRecord.payload.presentation.activePanel, "DOG");
    await runtime.close();
});

test("future persistence models can register both a reader and a commit source", async () => {
    const ui = fakeInterface();
    const listeners = new Set();
    let futureRevision = 0;
    const futureSource = {
        id: "FUTURE_MODEL",
        subscribe(callback) { listeners.add(callback); return () => listeners.delete(callback); },
        commit() {
            futureRevision += 1;
            for (const listener of listeners) listener({}, { method: "future-model-commit" });
        }
    };
    const runtime = createInteractUiuxBlobRuntime({
        sessionId: "uiux-future-model-session",
        interfaceAuthority: ui,
        storage: createMemoryInteractUiuxBlobStorage(),
        readModels: async () => ({ Gameplay: { revision: 1 }, FutureModel: { revision: futureRevision } })
    });
    await runtime.flush();
    assert.equal(runtime.registerSource(futureSource), true);
    futureSource.commit();
    await runtime.flush();
    const latest = await runtime.receptacle.getLatestEvent();
    const record = await runtime.receptacle.readBlob(latest.blobToken);
    assert.equal(record.payload.modelContext.FutureModel.revision, 1);
    assert.equal(runtime.registerSource(futureSource), false);
    await runtime.close();
    assert.equal(listeners.size, 0);
});


test("UI/UX event history is returned in session order with a bounded tail", async () => {
    const storage = createMemoryInteractUiuxBlobStorage();
    const receptacle = createInteractUiuxStateBlobReceptacle({
        sessionId: "uiux-event-history",
        storage,
        idFactory: (() => { let id = 0; return () => "uiux-event-" + (++id); })(),
        clock: (() => { let time = 100; return () => ++time; })()
    });
    for (let index = 0; index < 4; index += 1) {
        await receptacle.captureCommitted({ schemaVersion: 1, index }, { reason: "test-" + index, source: ["test"] });
    }
    const events = await receptacle.getEvents(2);
    assert.equal(events.length, 2);
    assert.deepEqual(events.map(event => event.reason), ["test-2", "test-3"]);
    assert.deepEqual(events.map(event => event.sequence), [3, 4]);
});
