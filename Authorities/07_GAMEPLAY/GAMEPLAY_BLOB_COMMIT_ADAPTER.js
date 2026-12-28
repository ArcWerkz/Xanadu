"use strict";

/*
 * XANADU — GAMEPLAY BLOB COMMIT ADAPTER
 *
 * Bridges successful Gameplay Authority commits to the persistent blob
 * receptacle through the existing subscription interface.
 *
 * It does not alter Gameplay methods or become a state owner.
 */

import {
    createGameplayStateBlobReceptacle,
    createIndexedDbGameplayBlobStorage
} from "./GAMEPLAY_STATE_BLOB_RECEPTACLE.js";

export function connectGameplayBlobCapture({
    authority,
    receptacle,
    captureInitialState = true,
    onError = error => console.error("[XANADU] Gameplay blob capture failed:", error)
} = {}) {
    if (!authority ||
        authority.id !== receptacle?.authorityId ||
        authority.version !== receptacle?.authorityVersion ||
        typeof authority.subscribe !== "function" ||
        typeof authority.getState !== "function" ||
        typeof authority.getRevision !== "function") {
        throw new Error("[XANADU] Gameplay blob capture adapter received an incompatible Authority or receptacle.");
    }

    let accepting = true;
    let active = true;
    let pendingCount = 0;
    let lastQueuedRevision = -1;
    let queue = Promise.resolve();
    let lastError = null;

    function enqueue(payload, revision, operation = {}) {
        if (!accepting || !Number.isInteger(revision) || revision <= lastQueuedRevision) return;
        lastQueuedRevision = revision;
        pendingCount += 1;

        queue = queue.then(async () => {
            try {
                return await receptacle.captureCommittedState({
                    revision,
                    payload,
                    operation: {
                        method: operation.method || "commit",
                        operationId: operation.operationId || undefined,
                        eventId: operation.eventId || undefined,
                        arguments: {
                            ...(operation.arguments || {}),
                            source: "Gameplay Authority subscription",
                            authorityRevision: revision
                        }
                    }
                });
            } catch (error) {
                lastError = error;
                try {
                    onError(error, { revision, method: operation.method || "commit" });
                } catch (callbackError) {
                    console.error("[XANADU] Gameplay blob error callback failed:", callbackError);
                }
                return null;
            } finally {
                pendingCount -= 1;
            }
        });

        return queue;
    }

    const unsubscribe = authority.subscribe((snapshot, revision, operation) => {
        enqueue(snapshot, revision, operation || { method: "commit" });
    });

    if (captureInitialState) {
        enqueue(authority.getState(), authority.getRevision(), { method: "initialSnapshot" });
    }

    return Object.freeze({
        async flush() {
            await queue;
            return Object.freeze({
                active,
                lastQueuedRevision,
                lastError: lastError ? String(lastError.message || lastError) : null
            });
        },

        async close() {
            if (accepting) {
                accepting = false;
                unsubscribe();
            }
            await queue;
            active = false;
            return Object.freeze({ active: false, lastError: lastError ? String(lastError.message || lastError) : null });
        },

        getStatus() {
            return Object.freeze({
                active,
                accepting,
                lastQueuedRevision,
                pending: pendingCount,
                lastError: lastError ? String(lastError.message || lastError) : null
            });
        }
    });
}

export function createGameplayBlobRuntime({
    authority,
    sessionId,
    storage = null,
    captureInitialState = true,
    onError = error => console.error("[XANADU] Gameplay blob runtime unavailable:", error)
} = {}) {
    if (!authority || typeof authority.id !== "string" || typeof authority.version !== "string") {
        throw new Error("[XANADU] A versioned Gameplay Authority is required.");
    }

    try {
        const storageAdapter = storage || createIndexedDbGameplayBlobStorage();
        const receptacle = createGameplayStateBlobReceptacle({
            storage: storageAdapter,
            sessionId,
            authorityId: authority.id,
            authorityVersion: authority.version
        });

        const capture = connectGameplayBlobCapture({
            authority,
            receptacle,
            captureInitialState,
            onError
        });

        return Object.freeze({
            enabled: true,
            receptacle,
            capture,
            async close() {
                return capture.close();
            }
        });
    } catch (error) {
        try {
            onError(error, { phase: "initialization" });
        } catch (callbackError) {
            console.error("[XANADU] Gameplay blob initialization callback failed:", callbackError);
        }

        return Object.freeze({
            enabled: false,
            error: String(error?.message || error),
            receptacle: null,
            capture: null,
            async close() {
                return Object.freeze({ active: false, disabled: true });
            }
        });
    }
}
