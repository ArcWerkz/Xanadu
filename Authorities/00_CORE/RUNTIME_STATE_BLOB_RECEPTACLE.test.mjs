"use strict";

import test from "node:test";
import assert from "node:assert/strict";
import { webcrypto } from "node:crypto";

globalThis.crypto ||= webcrypto;

import {
    createRuntimeStateBlobReceptacle,
    createMemoryRuntimeBlobStorage
} from "./RUNTIME_STATE_BLOB_RECEPTACLE.js";
import { createRuntimeBlobRuntime } from "./RUNTIME_BLOB_COMMIT_ADAPTER.js";

test("one Runtime file contains three independent, addressable segments", async () => {
    const storage = createMemoryRuntimeBlobStorage();
    const runtime = createRuntimeStateBlobReceptacle({ sessionId: "runtime-test-session", storage });

    const talk = await runtime.recordTalk({
        eventType: "talk.encounter.started",
        result: { talkerId: "yamauba", demand: { type: "gold" } }
    });
    const inspect = await runtime.recordInspect({
        eventType: "inspect.world.result",
        result: { success: true, target: { id: "chest-1", type: "loot_chest" } }
    });
    const party = await runtime.recordNotificationParty({
        eventType: "party.dog.feed",
        result: { revived: false, hpRestored: 2, gpAward: 3 }
    });

    const file = await runtime.getCurrentFile();
    assert.deepEqual(Object.keys(file.segments), [
        "Runtime_Talk", "Runtime_Inspect", "Runtime_Notification_Party"
    ]);
    assert.equal(file.segments.Runtime_Talk.length, 1);
    assert.equal(file.segments.Runtime_Inspect.length, 1);
    assert.equal(file.segments.Runtime_Notification_Party.length, 1);
    assert.equal(file.segments.Runtime_Talk[0].eventId, talk.event.eventId);
    assert.equal(file.segments.Runtime_Inspect[0].eventId, inspect.event.eventId);
    assert.equal(file.segments.Runtime_Notification_Party[0].eventId, party.event.eventId);
    assert.equal((await runtime.getStatus()).revision, 3);
    assert.equal((await runtime.readBlob(party.blobToken)).segments.Runtime_Talk.length, 1);
});

test("a matching event appends only to its segment and preserves the other segments", async () => {
    const runtime = createRuntimeStateBlobReceptacle({
        sessionId: "runtime-segment-routing",
        storage: createMemoryRuntimeBlobStorage()
    });
    await runtime.recordTalk({ eventType: "talk.started", result: { id: "npc-1" } });
    const before = await runtime.getCurrentFile();

    await runtime.recordInspect({ eventType: "inspect.result", result: { success: false } });
    const after = await runtime.getCurrentFile();

    assert.equal(after.segments.Runtime_Talk.length, 1);
    assert.deepEqual(after.segments.Runtime_Talk, before.segments.Runtime_Talk);
    assert.equal(after.segments.Runtime_Inspect.length, 1);
    assert.equal(after.segments.Runtime_Notification_Party.length, 0);
    await assert.rejects(runtime.getSegmentLog("Runtime_Unknown"), /Unknown Runtime segment/);
});

test("Runtime headless calls route contextually and inventory commits update Notification_Party", async () => {
    let state = { inventory: [{ id: "item-1", name: "Tarot", category: "TAROT", quantity: 2 }] };
    let revision = 0;
    const subscribers = new Set();
    const gameplayAuthority = {
        getState: () => structuredClone(state),
        subscribe(callback) {
            subscribers.add(callback);
            return () => subscribers.delete(callback);
        },
        commit(nextState, operation = {}) {
            state = structuredClone(nextState);
            revision += 1;
            for (const callback of subscribers) callback(structuredClone(state), revision, operation);
        }
    };
    const runtime = createRuntimeBlobRuntime({
        sessionId: "runtime-handler-session",
        gameplayAuthority,
        storage: createMemoryRuntimeBlobStorage()
    });

    const uiuxNotifications = [];
    const unsubscribeUiux = runtime.subscribe((event, operation) => uiuxNotifications.push({ event, operation }));

    await runtime.headless.Runtime_Talk({
        eventType: "talk.command",
        result: { command: "talk.refuse" }
    });
    await runtime.headless.Runtime_Inspect({
        eventType: "inspect.result",
        result: { success: true }
    });
    gameplayAuthority.commit({
        inventory: [{ id: "item-1", name: "Tarot", category: "TAROT", quantity: 1 }]
    }, { method: "consumeInventoryItem" });
    await runtime.flush();

    const file = await runtime.receptacle.getCurrentFile();
    assert.equal(file.segments.Runtime_Talk.length, 1);
    assert.equal(file.segments.Runtime_Inspect.length, 1);
    assert.equal(file.segments.Runtime_Notification_Party.length, 1);
    assert.equal(file.segments.Runtime_Notification_Party[0].eventType, "inventory.changed");
    assert.equal(file.segments.Runtime_Notification_Party[0].result.operation, "consumeInventoryItem");
    assert.equal(file.segments.Runtime_Notification_Party[0].result.inventoryDelta.changedItems[0].beforeQuantity, 2);
    assert.equal(file.segments.Runtime_Notification_Party[0].result.inventoryDelta.changedItems[0].afterQuantity, 1);
    assert.equal(uiuxNotifications.length, 3);
    assert.deepEqual(uiuxNotifications.map(item => item.operation.segment), [
        "Runtime_Talk", "Runtime_Inspect", "Runtime_Notification_Party"
    ]);
    unsubscribeUiux();

    await runtime.close();
    assert.equal(subscribers.size, 0);
});


test("Runtime exact restore commits a new revision pointing to the selected immutable file", async () => {
    const runtime = createRuntimeStateBlobReceptacle({
        sessionId: "runtime-exact-restore",
        storage: createMemoryRuntimeBlobStorage()
    });
    const baseline = await runtime.recordTalk({
        eventType: "talk.started", result: { talkerId: "old-hag" }
    });
    await runtime.recordInspect({
        eventType: "inspect.result", result: { targetId: "later-target" }
    });
    const restored = await runtime.restoreExact(baseline.blobToken);
    assert.equal(restored.segments.Runtime_Talk.length, 1);
    assert.equal(restored.segments.Runtime_Inspect.length, 0);
    assert.equal(restored.segments.Runtime_Notification_Party.length, 0);
    const latest = await runtime.readLatestRevisionRecord();
    assert.equal(latest.method, "restore-exact");
    assert.equal(latest.sourceBlobToken, baseline.blobToken);
    assert.equal(latest.revision, 3);
});

test("Runtime capture rejects malformed events without advancing the file", async () => {
    const runtime = createRuntimeStateBlobReceptacle({
        sessionId: "runtime-invalid-event",
        storage: createMemoryRuntimeBlobStorage()
    });
    await assert.rejects(runtime.recordTalk(null), /event must be an object/);
    assert.equal((await runtime.getStatus()).revision, 0);
});


test("Runtime preserves structured World object references in the owning segment", async () => {
    const runtime = createRuntimeStateBlobReceptacle({
        sessionId: "runtime-world-reference",
        storage: createMemoryRuntimeBlobStorage()
    });
    await runtime.recordTalk({
        eventType: "talk.encounter.started",
        result: {
            talkerInstanceId: "door-17",
            worldReferences: [{ id: "door-17", label: "False Door" }]
        }
    });
    const events = await runtime.getSegmentLog("Runtime_Talk");
    assert.deepEqual(events[0].result.worldReferences, [{ id: "door-17", label: "False Door" }]);
    assert.equal(events[0].result.talkerInstanceId, "door-17");
});
