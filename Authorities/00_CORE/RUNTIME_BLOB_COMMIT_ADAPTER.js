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
    let receptacle;
    try {
        receptacle = createRuntimeStateBlobReceptacle({
            sessionId,
            storage: storage || createIndexedDbRuntimeBlobStorage()
        });
    } catch (error) {
        try { onError(error, { phase: "initialization" }); } catch (callbackError) {
            console.error("[XANADU] Runtime initialization error callback failed:", callbackError);
        }
        const unavailable = async () => null;
        const headlessUnavailable = Object.freeze({
            Runtime_Talk: unavailable,
            Runtime_Inspect: unavailable,
            Runtime_Notification_Party: unavailable
        });
        return Object.freeze({
            enabled: false,
            error: String(error?.message || error),
            receptacle: null,
            headless: headlessUnavailable,
            recordTalk: unavailable,
            recordInspect: unavailable,
            recordNotificationParty: unavailable,
            async flush() { return Object.freeze({ active: false, disabled: true }); },
            async close() { return Object.freeze({ active: false, disabled: true }); },
            getStatus() { return Object.freeze({ enabled: false, error: String(error?.message || error) }); }
        });
    }
    let accepting = true;
    let lastInventory = gameplayAuthority?.getState?.()?.inventory || [];
    let unsubscribe = null;
    let queue = Promise.resolve();
    let lastError = null;
    const subscribers = new Set();

    function dispatch(method, event) {
        if (!accepting) return Promise.resolve(null);
        const task = queue.then(async () => {
            const result = await receptacle[method](event);
            const segment = method === "recordTalk" ? "Runtime_Talk" :
                method === "recordInspect" ? "Runtime_Inspect" : "Runtime_Notification_Party";
            for (const callback of [...subscribers]) {
                try {
                    callback(result, {
                        method: event?.eventType || "runtime-interaction",
                        segment,
                        source: event?.source || "CORE_ENTRY"
                    });
                } catch (error) {
                    console.error("[XANADU] Runtime persistence subscriber failed.", error);
                }
            }
            return result;
        });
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
        id: "RUNTIME",
        enabled: true,
        receptacle,
        subscribe(callback) {
            if (typeof callback !== "function") throw new TypeError("Runtime persistence subscriber must be a function.");
            subscribers.add(callback);
            return () => subscribers.delete(callback);
        },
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
                subscribers.clear();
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
