"use strict";

/*
 * Hostile is a persistence category spanning existing state owners.
 * This adapter observes owner commits; it does not own or mutate their state.
 */
import {
    createHostileStateBlobReceptacle,
    createIndexedDbHostileBlobStorage
} from "./HOSTILE_STATE_BLOB_RECEPTACLE.js";

export function createHostileBlobRuntime({
    sessionId,
    sources = [],
    getPayload,
    captureInitialState = true,
    storage = null,
    onError = (error, context) => console.error("[XANADU] Hostile persistence failed.", context, error)
} = {}) {
    if (typeof sessionId !== "string" || !sessionId.trim()) throw new TypeError("Canonical sessionId is required for Hostile persistence.");
    if (!Array.isArray(sources) || !sources.length || sources.some(source => !source || typeof source.id !== "string" || typeof source.subscribe !== "function" || typeof source.getState !== "function")) {
        throw new TypeError("Hostile persistence requires named, subscribable state owners.");
    }
    if (typeof getPayload !== "function") throw new TypeError("Hostile persistence requires a category payload selector.");

    let receptacle;
    try {
        receptacle = createHostileStateBlobReceptacle({
            sessionId,
            storage: storage || createIndexedDbHostileBlobStorage()
        });
    } catch (error) {
        try { onError(error, { phase: "initialize" }); } catch {}
        return Object.freeze({ enabled: false, error: String(error.message || error), async close() {} });
    }

    let accepting = true;
    let active = true;
    let pending = Promise.resolve();
    let pendingCount = 0;
    let lastError = null;
    const unsubscribers = [];
    const subscribers = new Set();

    function snapshotPayload() {
        const snapshots = {};
        for (const source of sources) snapshots[source.id] = source.getState();
        return getPayload(snapshots);
    }

    function enqueue(reason, sourceId) {
        if (!accepting) return Promise.resolve(null);
        let payload;
        try {
            // Snapshot synchronously at the owner commit boundary. Deferring this
            // read until the write queue runs could collapse multiple commits.
            payload = snapshotPayload();
        } catch (error) {
            lastError = error;
            try { onError(error, { reason, sourceId, phase: "snapshot" }); } catch {}
            return Promise.resolve(null);
        }
        pendingCount += 1;
        pending = pending.then(async () => {
            try {
                const result = await receptacle.captureCommitted(payload, {
                    reason: reason || "hostile-owner-commit",
                    source: sourceId ? [sourceId] : sources.map(source => source.id)
                });
                for (const callback of [...subscribers]) {
                    try {
                        callback(payload, {
                            method: reason || "hostile-owner-commit",
                            sourceId: sourceId || null,
                            blobToken: result?.blobToken || null,
                            eventId: result?.event?.eventId || null
                        });
                    } catch (error) {
                        console.error("[XANADU] Hostile persistence subscriber failed.", error);
                    }
                }
                return result;
            } catch (error) {
                lastError = error;
                try { onError(error, { reason, sourceId, phase: "write" }); } catch {}
                return null;
            } finally {
                pendingCount -= 1;
            }
        });
        return pending;
    }

    for (const source of sources) {
        const unsubscribe = source.subscribe((_snapshot, event) => {
            enqueue(typeof event === "string" ? event : "hostile-owner-commit", source.id);
        });
        if (typeof unsubscribe !== "function") throw new TypeError("Hostile source subscription did not return an unsubscribe function: " + source.id);
        unsubscribers.push(unsubscribe);
    }

    if (captureInitialState) enqueue("initial-baseline", "Hostile");

    return Object.freeze({
        id: "HOSTILE",
        enabled: true,
        receptacle,
        subscribe(callback) {
            if (typeof callback !== "function") throw new TypeError("Hostile persistence subscriber must be a function.");
            subscribers.add(callback);
            return () => subscribers.delete(callback);
        },
        captureNow(reason = "hostile-core-commit", sourceId = "CORE_ENTRY") { return enqueue(reason, sourceId); },
        async flush() {
            await pending;
            await receptacle.flush();
            return Object.freeze({ pending: pendingCount, lastError: lastError ? String(lastError.message || lastError) : null });
        },
        async close() {
            if (accepting) {
                accepting = false;
                for (const unsubscribe of unsubscribers) unsubscribe();
                subscribers.clear();
            }
            await pending;
            await receptacle.flush();
            active = false;
            return Object.freeze({ active, lastError: lastError ? String(lastError.message || lastError) : null });
        },
        getStatus() {
            return Object.freeze({ enabled: true, active, accepting, pending: pendingCount, lastError: lastError ? String(lastError.message || lastError) : null });
        }
    });
}
