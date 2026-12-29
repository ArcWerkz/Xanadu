"use strict";

/*
 * XANADU — RUNTIME PERSISTENCE HANDLER
 *
 * One handler and one Runtime file. Contextual headless calls append to
 * exactly one of the three segments inside that file.
 */

import {
    createRuntimeStateBlobReceptacle,
    createIndexedDbRuntimeBlobStorage
} from "./RUNTIME_STATE_BLOB_RECEPTACLE.js";

function summarizeInventory(before, after) {
    const keyFor = (item, index) => String(item?.id || [
        item?.category || item?.type || item?.itemType || "item",
        item?.name || "unnamed",
        index
    ].join(":"));
    const oldMap = new Map((Array.isArray(before) ? before : []).map((item, index) => [keyFor(item, index), item]));
    const newMap = new Map((Array.isArray(after) ? after : []).map((item, index) => [keyFor(item, index), item]));
    const keys = new Set([...oldMap.keys(), ...newMap.keys()]);
    const changedItems = [];
    for (const key of keys) {
        const oldItem = oldMap.get(key) || null;
        const newItem = newMap.get(key) || null;
        if (JSON.stringify(oldItem) === JSON.stringify(newItem)) continue;
        const item = newItem || oldItem;
        changedItems.push({
            id: item?.id || null,
            name: item?.name || null,
            category: item?.category || item?.type || item?.itemType || null,
            beforeQuantity: oldItem?.quantity ?? oldItem?.count ?? (oldItem ? 1 : 0),
            afterQuantity: newItem?.quantity ?? newItem?.count ?? (newItem ? 1 : 0),
            change: !oldItem ? "added" : !newItem ? "removed" : "changed"
        });
    }
    return {
        beforeCount: Array.isArray(before) ? before.length : 0,
        afterCount: Array.isArray(after) ? after.length : 0,
        changedItems
    };
}

export function createRuntimeBlobRuntime({
    sessionId,
    gameplayAuthority = null,
    storage = null,
    onError = error => console.error("[XANADU] Runtime persistence failed:", error)
} = {}) {
    const receptacle = createRuntimeStateBlobReceptacle({
        sessionId,
        storage: storage || createIndexedDbRuntimeBlobStorage()
    });
    let accepting = true;
    let lastInventory = gameplayAuthority?.getState?.()?.inventory || [];
    let unsubscribe = null;
    let queue = Promise.resolve();
    let lastError = null;

    function dispatch(method, event) {
        if (!accepting) return Promise.resolve(null);
        const task = queue.then(() => receptacle[method](event));
        queue = task.catch(error => {
            lastError = error;
            try { onError(error, { segment: method }); } catch (callbackError) {
                console.error("[XANADU] Runtime error callback failed:", callbackError);
            }
            return null;
        });
        return task;
    }

    const headless = Object.freeze({
        Runtime_Talk: event => dispatch("recordTalk", event),
        Runtime_Inspect: event => dispatch("recordInspect", event),
        Runtime_Notification_Party: event => dispatch("recordNotificationParty", event)
    });

    if (gameplayAuthority && typeof gameplayAuthority.subscribe === "function" &&
        typeof gameplayAuthority.getState === "function") {
        unsubscribe = gameplayAuthority.subscribe((snapshot, sourceRevision, operation = {}) => {
            const nextInventory = Array.isArray(snapshot?.inventory) ? snapshot.inventory : [];
            const delta = summarizeInventory(lastInventory, nextInventory);
            lastInventory = nextInventory;
            if (!delta.changedItems.length) return;
            headless.Runtime_Notification_Party({
                eventType: "inventory.changed",
                source: "GAME_STATE",
                sourceRevision,
                result: {
                    operation: operation.method || "commit",
                    inventoryDelta: delta
                }
            });
        });
    }

    return Object.freeze({
        enabled: true,
        receptacle,
        headless,
        recordTalk: headless.Runtime_Talk,
        recordInspect: headless.Runtime_Inspect,
        recordNotificationParty: headless.Runtime_Notification_Party,
        async flush() {
            await queue;
            await receptacle.flush();
            return Object.freeze({
                active: accepting,
                lastError: lastError ? String(lastError.message || lastError) : null,
                ...(await receptacle.getStatus())
            });
        },
        async close() {
            if (accepting) {
                accepting = false;
                if (unsubscribe) unsubscribe();
                unsubscribe = null;
            }
            await queue;
            await receptacle.flush();
            return Object.freeze({ active: false, lastError: lastError ? String(lastError.message || lastError) : null });
        },
        getStatus() {
            return Object.freeze({
                enabled: true,
                active: accepting,
                subscribedToGameplay: Boolean(unsubscribe),
                lastError: lastError ? String(lastError.message || lastError) : null
            });
        }
    });
}
