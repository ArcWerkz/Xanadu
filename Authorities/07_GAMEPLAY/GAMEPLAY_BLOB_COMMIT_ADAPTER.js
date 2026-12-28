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

    let active = true;
    let lastQueuedRevision = -1;
    let queue = Promise.resolve();
    let lastError = null;

    function enqueue(payload, revision, method) {
        if (!active || !Number.isInteger(revision) || revision <= lastQueuedRevision) return;
        lastQueuedRevision = revision;

        queue = queue.then(async () => {
            if (!active) return null;
            try {
                return await receptacle.captureCommittedState({
                    revision,
                    payload,
                    operation: {
                        method,
                        arguments: {
                            source: "Gameplay Authority subscription",
                            authorityRevision: revision
                        }
                    }
                });
            } catch (error) {
                lastError = error;
                try {
                    onError(error, { revision, method });
                } catch (callbackError) {
                    console.error("[XANADU] Gameplay blob error callback failed:", callbackError);
                }
                return null;
            }
        });

        return queue;
    }

    const unsubscribe = authority.subscribe((snapshot, revision) => {
        enqueue(snapshot, revision, "commit");
    });

    if (captureInitialState) {
        enqueue(authority.getState(), authority.getRevision(), "initialSnapshot");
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
            if (active) {
                active = false;
                unsubscribe();
            }
            await queue;
            return Object.freeze({ active: false, lastError: lastError ? String(lastError.message || lastError) : null });
        },

        getStatus() {
            return Object.freeze({
                active,
                lastQueuedRevision,
                pending: active && queue !== Promise.resolve(),
                lastError: lastError ? String(lastError.message || lastError) : null
            });
        }
    });
}

export function createGameplayBlobRuntime({
    authority,
    sessionId,
    storage = createIndexedDbGameplayBlobStorage(),
    captureInitialState = true,
    onError
} = {}) {
    if (!authority || typeof authority.id !== "string" || typeof authority.version !== "string") {
        throw new Error("[XANADU] A versioned Gameplay Authority is required.");
    }

    const receptacle = createGameplayStateBlobReceptacle({
        storage,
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
        receptacle,
        capture,
        async close() {
            return capture.close();
        }
    });
}
