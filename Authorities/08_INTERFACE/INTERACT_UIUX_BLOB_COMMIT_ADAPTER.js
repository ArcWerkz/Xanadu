"use strict";

/*
 * Interact UI/UX persistence handler.
 * It reads all registered owner-model context, but stores only its own
 * presentation state plus references to the owner context used to render it.
 */

import {
    createInteractUiuxStateBlobReceptacle,
    createIndexedDbInteractUiuxBlobStorage
} from "./INTERACT_UIUX_STATE_BLOB_RECEPTACLE.js";

function stable(value) {
    if (Array.isArray(value)) return "[" + value.map(stable).join(",") + "]";
    if (value && typeof value === "object") {
        return "{" + Object.keys(value).sort().map(key => JSON.stringify(key) + ":" + stable(value[key])).join(",") + "}";
    }
    return JSON.stringify(value);
}

export function createInteractUiuxBlobRuntime({
    sessionId,
    interfaceAuthority,
    readModels,
    sources = [],
    storage = null,
    onError = (error, context) => console.error("[XANADU] Interact UI/UX persistence failed.", context, error)
} = {}) {
    if (typeof sessionId !== "string" || !sessionId.trim()) {
        throw new TypeError("Canonical sessionId is required for Interact UI/UX persistence.");
    }
    if (!interfaceAuthority ||
        typeof interfaceAuthority.getPersistenceState !== "function" ||
        typeof interfaceAuthority.restorePersistenceState !== "function" ||
        typeof interfaceAuthority.subscribePersistence !== "function") {
        throw new TypeError("Interact UI/UX requires the Interface presentation persistence contract.");
    }
    if (typeof readModels !== "function") {
        throw new TypeError("Interact UI/UX requires a cross-model reader.");
    }
    if (!Array.isArray(sources) || sources.some(source =>
        !source || typeof source.subscribe !== "function")) {
        throw new TypeError("Interact UI/UX model sources must expose subscribe().");
    }

    let receptacle;
    try {
        receptacle = createInteractUiuxStateBlobReceptacle({
            sessionId,
            storage: storage || createIndexedDbInteractUiuxBlobStorage()
        });
    } catch (error) {
        try { onError(error, { phase: "initialize" }); } catch {}
        return Object.freeze({
            enabled: false,
            error: String(error?.message || error),
            async close() {},
            async flush() {},
            getStatus: () => ({ enabled: false, error: String(error?.message || error) })
        });
    }

    let accepting = true;
    let active = true;
    let pending = Promise.resolve();
    let pendingCount = 0;
    let lastError = null;
    const unsubscribers = [];
    const registeredSources = new WeakSet();

    function enqueue(reason = "presentation-context-change", source = "INTERFACE") {
        if (!accepting) return Promise.resolve(null);
        let presentation;
        try {
            // Capture UI state at the event boundary; do not defer the mutable UI read.
            presentation = interfaceAuthority.getPersistenceState();
        } catch (error) {
            lastError = error;
            try { onError(error, { phase: "presentation-snapshot", reason, source }); } catch {}
            return Promise.resolve(null);
        }

        pendingCount += 1;
        const task = pending.then(async () => {
            try {
                // Every registered persistence model is read for each retained
                // presentation record. Only context references/summaries are stored.
                const modelContext = await readModels();
                if (!modelContext || typeof modelContext !== "object" || Array.isArray(modelContext)) {
                    throw new TypeError("Cross-model reader returned an invalid context record.");
                }
                return await receptacle.captureCommitted({
                    schemaVersion: 1,
                    presentation,
                    modelContext
                }, {
                    reason,
                    source: [source],
                    forceEvent: false
                });
            } catch (error) {
                lastError = error;
                try { onError(error, { phase: "capture", reason, source }); } catch {}
                return null;
            } finally {
                pendingCount -= 1;
            }
        });
        pending = task.catch(() => undefined);
        return task;
    }

    const unsubscribeInterface = interfaceAuthority.subscribePersistence((snapshot, revision, operation = {}) => {
        enqueue(operation.reason || "interface-presentation-change", "INTERFACE:" + String(revision));
    });
    unsubscribers.push(unsubscribeInterface);

    function subscribeSource(source) {
        if (!source || typeof source.subscribe !== "function") {
            throw new TypeError("Interact UI/UX model source must expose subscribe().");
        }
        if (registeredSources.has(source)) return false;
        const unsubscribe = source.subscribe((_snapshot, operation) => {
            const reason = typeof operation === "string"
                ? operation
                : operation?.method || operation?.eventType || "owner-model-commit";
            enqueue("owner-context:" + reason, source.id || "OWNER_MODEL");
        });
        if (typeof unsubscribe !== "function") {
            throw new TypeError("Interact UI/UX owner subscription did not return an unsubscribe function.");
        }
        registeredSources.add(source);
        unsubscribers.push(unsubscribe);
        return true;
    }

    for (const source of sources) subscribeSource(source);

    enqueue("initial-presentation-baseline", "INTERFACE");

    async function restoreExact(blobToken) {
        if (!accepting) throw new Error("Interact UI/UX persistence is closed.");
        await pending;
        return receptacle.restoreExact(blobToken, {
            validate: async payload => {
                if (!payload || payload.schemaVersion !== 1 ||
                    !payload.presentation || typeof payload.presentation !== "object" ||
                    !payload.modelContext || typeof payload.modelContext !== "object") {
                    throw new TypeError("Interact UI/UX snapshot schema is invalid.");
                }
                if (typeof interfaceAuthority.validatePersistenceState === "function") {
                    interfaceAuthority.validatePersistenceState(payload.presentation);
                }
                const currentContext = await readModels();
                if (stable(currentContext) !== stable(payload.modelContext)) {
                    throw new Error("Interact UI/UX owner context no longer matches this presentation snapshot.");
                }
                return structuredClone(payload);
            },
            apply: async payload => {
                interfaceAuthority.restorePersistenceState(payload.presentation, {
                    modelContext: payload.modelContext,
                    source: "Interact UI/UX exact restore"
                });
                return true;
            },
            read: async () => ({
                schemaVersion: 1,
                presentation: interfaceAuthority.getPersistenceState(),
                modelContext: (await readModels())
            })
        });
    }

    async function restorePresentation(blobToken) {
        if (!accepting) throw new Error("Interact UI/UX persistence is closed.");
        await pending;
        const source = await receptacle.readBlob(blobToken);
        const payload = source.payload;
        if (!payload || payload.schemaVersion !== 1 ||
            !payload.presentation || typeof payload.presentation !== "object" ||
            !payload.modelContext || typeof payload.modelContext !== "object") {
            throw new TypeError("Interact UI/UX snapshot schema is invalid.");
        }
        const currentContext = await readModels();
        const presentation = structuredClone(payload.presentation);
        const savedClass = payload.modelContext.Gameplay?.playerClass;
        const currentClass = currentContext.Gameplay?.playerClass;
        if (savedClass && currentClass && savedClass !== currentClass &&
            typeof presentation.activePanel === "string" &&
            presentation.activePanel.startsWith("DISCIPLINE_")) {
            presentation.activePanel = "ABILITIES";
        }
        const validated = typeof interfaceAuthority.validatePersistenceState === "function"
            ? interfaceAuthority.validatePersistenceState(presentation)
            : presentation;
        interfaceAuthority.restorePersistenceState(validated, {
            savedModelContext: payload.modelContext,
            currentModelContext: currentContext,
            source: "Interact UI/UX transition restore"
        });
        const retained = await enqueue("presentation-restored-for-current-context", "Interact UI/UX");
        return Object.freeze({
            restored: true,
            sourceBlobToken: blobToken,
            modelContextReconciled: stable(payload.modelContext) !== stable(currentContext),
            capture: retained
        });
    }

    return Object.freeze({
        enabled: true,
        receptacle,
        captureNow(reason = "explicit-presentation-checkpoint", source = "CORE_ENTRY") {
            return enqueue(reason, source);
        },
        registerSource(source) {
            const registered = subscribeSource(source);
            if (registered) enqueue("owner-model-source-registered", source.id || "OWNER_MODEL");
            return registered;
        },
        async flush() {
            await pending;
            await receptacle.flush();
            return Object.freeze({
                pending: pendingCount,
                lastError: lastError ? String(lastError.message || lastError) : null
            });
        },
        async restoreExact(blobToken) {
            return restoreExact(blobToken);
        },
        async restorePresentation(blobToken) {
            return restorePresentation(blobToken);
        },
        async close() {
            if (accepting) {
                accepting = false;
                for (const unsubscribe of unsubscribers) unsubscribe();
            }
            await pending;
            await receptacle.flush();
            active = false;
            return Object.freeze({
                active,
                lastError: lastError ? String(lastError.message || lastError) : null
            });
        },
        getStatus() {
            return Object.freeze({
                enabled: true,
                active,
                accepting,
                pending: pendingCount,
                lastError: lastError ? String(lastError.message || lastError) : null
            });
        }
    });
}
