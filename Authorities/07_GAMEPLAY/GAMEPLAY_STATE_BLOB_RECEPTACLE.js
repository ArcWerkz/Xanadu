"use strict";

/*
 * XANADU — GAMEPLAY STATE BLOB RECEPTACLE
 * Model 1: Gameplay exact-state retention and restoration.
 *
 * Gameplay remains the live state owner. This module stores immutable
 * committed payloads and operation records. It does not run during normal
 * gameplay until a caller explicitly connects the capture adapter.
 */

const RECEPTACLE_ID = "GAMEPLAY_STATE_BLOB_RECEPTACLE";
const RECEPTACLE_VERSION = "0.1.0";
const BLOB_TYPE = "XANADU_GAMEPLAY_STATE_BLOB";
const DATABASE_NAME = "xanadu-gameplay-state";
const DATABASE_VERSION = 4;

function cloneJson(value, label = "value", seen = new WeakSet()) {
    if (value === undefined) return undefined;
    if (value === null || typeof value === "string" || typeof value === "boolean") return value;
    if (typeof value === "number") {
        if (!Number.isFinite(value)) throw new TypeError("[XANADU] " + label + " contains a non-finite number.");
        return value;
    }
    if (!value || typeof value !== "object") throw new TypeError("[XANADU] " + label + " is not JSON-compatible.");
    if (seen.has(value)) throw new TypeError("[XANADU] " + label + " contains a circular reference.");
    seen.add(value);
    let result;
    if (Array.isArray(value)) {
        result = value.map((item, index) => cloneJson(item, label + "[" + index + "]", seen));
    } else {
        if (Object.getPrototypeOf(value) !== Object.prototype) {
            throw new TypeError("[XANADU] " + label + " must contain plain objects.");
        }
        result = {};
        for (const key of Object.keys(value)) result[key] = cloneJson(value[key], label + "." + key, seen);
    }
    seen.delete(value);
    return result;
}

function canonicalize(value, seen = new WeakSet()) {
    if (value === undefined) return '["undefined"]';
    if (value === null) return '["null"]';
    if (typeof value === "string") return '["string",' + JSON.stringify(value) + "]";
    if (typeof value === "boolean") return '["boolean",' + String(value) + "]";
    if (typeof value === "number") {
        if (!Number.isFinite(value)) throw new TypeError("[XANADU] Gameplay payload contains a non-finite number.");
        return '["number",' + (Object.is(value, -0) ? '"-0"' : JSON.stringify(value)) + "]";
    }
    if (typeof value !== "object") throw new TypeError("[XANADU] Gameplay payload contains an unsupported value.");
    if (seen.has(value)) throw new TypeError("[XANADU] Gameplay payload contains a circular reference.");
    seen.add(value);
    let encoded;
    if (Array.isArray(value)) {
        const entries = [];
        for (let index = 0; index < value.length; index += 1) {
            entries.push(Object.prototype.hasOwnProperty.call(value, index)
                ? canonicalize(value[index], seen)
                : '["array-hole"]');
        }
        encoded = '["array",[' + entries.join(",") + "]]";
    } else {
        if (Object.getPrototypeOf(value) !== Object.prototype) {
            throw new TypeError("[XANADU] Gameplay payload objects must be plain objects.");
        }
        encoded = '["object",[' + Object.keys(value).sort()
            .map(key => "[" + JSON.stringify(key) + "," + canonicalize(value[key], seen) + "]")
            .join(",") + "]]";
    }
    seen.delete(value);
    return encoded;
}

function canonicalizeLegacyV2(value) {
    if (value === undefined) return '["undefined"]';
    if (value === null) return '["null"]';
    if (typeof value === "string") return '["string",' + JSON.stringify(value) + "]";
    if (typeof value === "boolean") return '["boolean",' + String(value) + "]";
    if (typeof value === "number") return '["number",' + JSON.stringify(value) + "]";
    if (Array.isArray(value)) {
        return '["array",[' + value.map(canonicalizeLegacyV2).join(",") + "]]";
    }
    return '["object",[' + Object.keys(value).sort()
        .map(key => "[" + JSON.stringify(key) + "," + canonicalizeLegacyV2(value[key]) + "]")
        .join(",") + "]]";
}

function decodeCanonical(encoded) {
    const root = JSON.parse(encoded);
    function decode(node) {
        if (!Array.isArray(node) || typeof node[0] !== "string") {
            throw new TypeError("[XANADU] Stored Gameplay canonical payload is malformed.");
        }
        switch (node[0]) {
            case "undefined": return undefined;
            case "null": return null;
            case "string": return node[1];
            case "boolean": return node[1];
            case "number": return node[1] === "-0" ? -0 : node[1];
            case "array": {
                const result = new Array(node[1].length);
                node[1].forEach((item, index) => {
                    if (!(Array.isArray(item) && item[0] === "array-hole")) {
                        result[index] = decode(item);
                    }
                });
                return result;
            }
            case "object": {
                const result = {};
                for (const [key, value] of node[1]) result[key] = decode(value);
                return result;
            }
            default:
                throw new TypeError("[XANADU] Stored Gameplay canonical payload has an unknown type tag.");
        }
    }
    return decode(root);
}

async function sha256(encoded) {
    if (!globalThis.crypto?.subtle || typeof TextEncoder === "undefined") {
        throw new Error("[XANADU] Web Crypto is required for Gameplay blob integrity.");
    }
    if (typeof encoded !== "string") {
        throw new TypeError("[XANADU] SHA-256 input must be a canonical string.");
    }
    const bytes = new TextEncoder().encode(encoded);
    const digest = await globalThis.crypto.subtle.digest("SHA-256", bytes);
    return Array.from(new Uint8Array(digest))
        .map(byte => byte.toString(16).padStart(2, "0")).join("");
}

async function hashPayload(payload) {
    return sha256(canonicalize(payload));
}

function makeId(prefix) {
    return prefix + "-" + (globalThis.crypto?.randomUUID
        ? globalThis.crypto.randomUUID()
        : Date.now().toString(36) + "-" + Math.random().toString(36).slice(2));
}

function makeRevisionKey(sessionId, authorityId, captureSequence) {
    return sessionId + "::" + authorityId + "::capture::" + String(captureSequence).padStart(12, "0");
}

function makeCounterKey(sessionId, authorityId) {
    return sessionId + "::" + authorityId;
}

function requestValue(request) {
    return new Promise((resolve, reject) => {
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}

function transactionDone(transaction) {
    return new Promise((resolve, reject) => {
        transaction.oncomplete = resolve;
        transaction.onerror = () => reject(transaction.error);
        transaction.onabort = () => reject(transaction.error || new Error("[XANADU] Blob transaction aborted."));
    });
}

export function createIndexedDbGameplayBlobStorage({
    databaseName = DATABASE_NAME,
    indexedDBFactory = globalThis.indexedDB
} = {}) {
    if (!indexedDBFactory) throw new Error("[XANADU] IndexedDB is unavailable; durable storage cannot start.");
    let databasePromise;

    function openDatabase() {
        if (databasePromise) return databasePromise;
        databasePromise = new Promise((resolve, reject) => {
            const request = indexedDBFactory.open(databaseName, DATABASE_VERSION);
            request.onupgradeneeded = () => {
                const db = request.result;
                let blobs;
                if (!db.objectStoreNames.contains("blobs")) {
                    blobs = db.createObjectStore("blobs", { keyPath: "blobToken" });
                } else {
                    blobs = request.transaction.objectStore("blobs");
                }
                if (blobs.indexNames.contains("payloadHash")) {
                    blobs.deleteIndex("payloadHash");
                }
                if (!db.objectStoreNames.contains("revisions")) {
                    db.createObjectStore("revisions", { keyPath: "revisionKey" });
                }
                if (!db.objectStoreNames.contains("operations")) {
                    db.createObjectStore("operations", { keyPath: "operationId" });
                }
                if (!db.objectStoreNames.contains("meta")) {
                    db.createObjectStore("meta", { keyPath: "counterKey" });
                }
            };
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
            request.onblocked = () => reject(new Error("[XANADU] Gameplay blob database upgrade is blocked."));
        });
        return databasePromise;
    }

    return Object.freeze({
        async getBlob(token) {
            const db = await openDatabase();
            return requestValue(db.transaction("blobs", "readonly").objectStore("blobs").get(token));
        },
        async getRevisionRecord(sessionId, authorityId, captureSequence) {
            const db = await openDatabase();
            const key = makeRevisionKey(sessionId, authorityId, captureSequence);
            return requestValue(db.transaction("revisions", "readonly").objectStore("revisions").get(key));
        },
        async getLatestRevisionRecord(sessionId, authorityId) {
            const db = await openDatabase();
            const metaTx = db.transaction("meta", "readonly");
            const meta = await requestValue(metaTx.objectStore("meta").get(makeCounterKey(sessionId, authorityId)));
            if (!meta?.latestRevisionKey) return null;
            const readTx = db.transaction("revisions", "readonly");
            return requestValue(readTx.objectStore("revisions").get(meta.latestRevisionKey));
        },
        async getOperation(operationId) {
            const db = await openDatabase();
            return requestValue(db.transaction("operations", "readonly").objectStore("operations").get(operationId));
        },
        async commitCapture({ blob, revisionRecord, operationRecord }) {
            const db = await openDatabase();
            const tx = db.transaction(["blobs", "revisions", "operations", "meta"], "readwrite");
            const blobs = tx.objectStore("blobs");
            const revisions = tx.objectStore("revisions");
            const operations = tx.objectStore("operations");
            const metaStore = tx.objectStore("meta");
            const done = transactionDone(tx);
            let blobStored = false;
            let committedRevisionRecord = null;
            const counterKey = makeCounterKey(revisionRecord.sessionId, revisionRecord.authorityId);

            const metaRequest = metaStore.get(counterKey);
            metaRequest.onsuccess = () => {
                const previous = metaRequest.result || { counterKey, captureSequence: 0 };
                const captureSequence = previous.captureSequence + 1;
                const key = makeRevisionKey(revisionRecord.sessionId, revisionRecord.authorityId, captureSequence);
                committedRevisionRecord = {
                    ...revisionRecord,
                    captureSequence,
                    revisionKey: key,
                    parentBlobToken: previous.latestBlobToken || null
                };
                const committedOperationRecord = {
                    ...operationRecord,
                    captureSequence,
                    revisionKey: key,
                    blobToken: blob.blobToken
                };
                revisions.add(committedRevisionRecord);
                operations.add(committedOperationRecord);
                metaStore.put({
                    counterKey,
                    captureSequence,
                    latestRevisionKey: key,
                    latestBlobToken: blob.blobToken
                });
                const existingRequest = blobs.get(blob.blobToken);
                existingRequest.onsuccess = () => {
                    if (!existingRequest.result) {
                        blobs.add(blob);
                        blobStored = true;
                    }
                };
                existingRequest.onerror = () => tx.abort();
            };
            metaRequest.onerror = () => tx.abort();

            await done;
            return { blobStored, revisionRecord: committedRevisionRecord };
        }
    });
}

export function createMemoryGameplayBlobStorage() {
    const blobs = new Map();
    const revisions = new Map();
    const operations = new Map();

    return Object.freeze({
        async getBlob(token) {
            const blob = blobs.get(token);
            return blob ? cloneJson(blob, "Memory Gameplay blob") : null;
        },
        async getRevisionRecord(sessionId, authorityId, captureSequence) {
            const record = revisions.get(makeRevisionKey(sessionId, authorityId, captureSequence));
            return record ? cloneJson(record, "Memory Gameplay revision record") : null;
        },
        async getLatestRevisionRecord(sessionId, authorityId) {
            let latest = null;
            for (const record of revisions.values()) {
                if (record.sessionId === sessionId && record.authorityId === authorityId &&
                    (!latest || record.captureSequence > latest.captureSequence)) latest = record;
            }
            return latest ? cloneJson(latest, "Latest memory Gameplay revision record") : null;
        },
        async getOperation(operationId) {
            const record = operations.get(operationId);
            return record ? cloneJson(record, "Memory Gameplay operation record") : null;
        },
        async commitCapture({ blob, revisionRecord, operationRecord }) {
            let previous = null;
            for (const record of revisions.values()) {
                if (record.sessionId === revisionRecord.sessionId &&
                    record.authorityId === revisionRecord.authorityId &&
                    (!previous || record.captureSequence > previous.captureSequence)) {
                    previous = record;
                }
            }
            const captureSequence = (previous?.captureSequence || 0) + 1;
            const key = makeRevisionKey(revisionRecord.sessionId, revisionRecord.authorityId, captureSequence);
            if (revisions.has(key) || operations.has(operationRecord.operationId)) {
                throw new Error("[XANADU] Duplicate Gameplay capture or operation identity.");
            }
            const committedRevisionRecord = {
                ...revisionRecord, captureSequence, revisionKey: key,
                parentBlobToken: previous?.blobToken || null
            };
            const committedOperationRecord = {
                ...operationRecord, captureSequence, revisionKey: key, blobToken: blob.blobToken
            };
            const blobStored = !blobs.has(blob.blobToken);
            if (blobStored) blobs.set(blob.blobToken, cloneJson(blob, "Stored memory Gameplay blob"));
            revisions.set(key, cloneJson(committedRevisionRecord, "Stored memory Gameplay revision record"));
            operations.set(operationRecord.operationId, cloneJson(committedOperationRecord, "Stored memory Gameplay operation record"));
            return { blobStored, revisionRecord: committedRevisionRecord };
        }
    });
}

export function createGameplayStateBlobReceptacle({
    storage = createIndexedDbGameplayBlobStorage(),
    sessionId,
    authorityId = "GAME_STATE",
    authorityVersion,
    clock = () => new Date().toISOString(),
    idFactory = makeId
} = {}) {
    if (!storage || ["commitCapture", "getBlob", "getRevisionRecord", "getLatestRevisionRecord", "getOperation"]
        .some(method => typeof storage[method] !== "function")) {
        throw new TypeError("[XANADU] A compatible Gameplay blob storage adapter is required.");
    }
    if (typeof sessionId !== "string" || !sessionId.trim()) throw new TypeError("[XANADU] sessionId is required.");
    if (typeof authorityVersion !== "string" || !authorityVersion.trim()) {
        throw new TypeError("[XANADU] authorityVersion is required.");
    }

    let captureQueue = Promise.resolve();

    async function captureCommittedStateInternal({ revision, payload, operation = {} }) {
        if (!Number.isInteger(revision) || revision < 0) {
            throw new TypeError("[XANADU] A non-negative committed revision is required.");
        }
        if (!payload || typeof payload !== "object" || Array.isArray(payload) ||
            Object.getPrototypeOf(payload) !== Object.prototype) {
            throw new TypeError("[XANADU] Gameplay payload must be a plain object.");
        }

        const payloadEncoding = canonicalize(payload);
        const payloadHash = await sha256(payloadEncoding);
        const blobToken = "gameplay:v" + authorityVersion + ":sha256:" + payloadHash;
        const latest = await storage.getLatestRevisionRecord(sessionId, authorityId);
        if (latest && latest.revision === revision && latest.blobToken === blobToken) {
            return Object.freeze({
                blobToken,
                payloadHash,
                revision,
                captureSequence: latest.captureSequence,
                operationId: latest.operationId,
                eventId: latest.eventId,
                blobStored: false,
                duplicateCapture: true,
                revisionRecord: cloneJson(latest, "Existing Gameplay revision record")
            });
        }
        const operationId = operation.operationId || idFactory("op");
        const eventId = operation.eventId || idFactory("event");
        const createdAt = clock();

        const blob = {
            type: BLOB_TYPE,
            schemaVersion: 3,
            owner: "Gameplay",
            authorityId,
            authorityVersion,
            blobToken,
            payloadEncoding,
            payloadHash,
            createdAt,
            integrity: { algorithm: "SHA-256", canonicalEncoding: "typed-json-v1", verified: true }
        };
        const revisionRecord = {
            sessionId, authorityId, authorityVersion, revision,
            blobToken, operationId, eventId, createdAt
        };
        const operationRecord = {
            operationId, eventId, sessionId, authorityId, authorityVersion,
            method: operation.method || "commit",
            arguments: cloneJson(operation.arguments || {}, "Operation arguments"),
            revision, resultType: "committed-state", createdAt
        };

        const existingBlob = await storage.getBlob(blobToken);
        if (existingBlob) {
            let existingEncoding = null;
            if (existingBlob.schemaVersion === 3 && typeof existingBlob.payloadEncoding === "string") {
                existingEncoding = existingBlob.payloadEncoding;
            } else if (existingBlob.schemaVersion === 2 && existingBlob.payload &&
                typeof existingBlob.payload === "object") {
                existingEncoding = canonicalizeLegacyV2(existingBlob.payload);
            }
            if (
                existingBlob.payloadHash !== payloadHash ||
                existingEncoding === null ||
                await sha256(existingEncoding) !== payloadHash ||
                existingBlob.authorityVersion !== authorityVersion
            ) {
                throw new Error("[XANADU] Existing content-addressed Gameplay blob failed reuse verification.");
            }
        }

        const result = await storage.commitCapture({ blob, revisionRecord, operationRecord });
        return Object.freeze({
            blobToken, payloadHash, revision, captureSequence: result.revisionRecord.captureSequence,
            operationId, eventId, blobStored: result.blobStored,
            revisionRecord: result.revisionRecord
        });
    }

    function captureCommittedState(args) {
        const next = captureQueue.then(() => captureCommittedStateInternal(args));
        captureQueue = next.catch(() => null);
        return next;
    }

    async function readBlob(blobToken) {
        const expectedPrefix = "gameplay:v" + authorityVersion + ":sha256:";
        if (typeof blobToken !== "string" || !blobToken.startsWith(expectedPrefix)) {
            throw new TypeError("[XANADU] Invalid or incompatible Gameplay blob token.");
        }
        const blob = await storage.getBlob(blobToken);
        if (!blob) return null;
        if (blob.integrity?.canonicalEncoding !== "typed-json-v1") {
            throw new Error("[XANADU] Gameplay blob canonical encoding is incompatible.");
        }

        let payload;
        let actualHash;
        if (blob.schemaVersion === 3 && typeof blob.payloadEncoding === "string") {
            actualHash = await sha256(blob.payloadEncoding);
        } else if (blob.schemaVersion === 2 && blob.payload && typeof blob.payload === "object") {
            payload = cloneJson(blob.payload, "Legacy Gameplay payload");
            actualHash = await sha256(canonicalizeLegacyV2(payload));
        } else {
            throw new Error("[XANADU] Gameplay blob schema is incompatible.");
        }

        if (actualHash !== blob.payloadHash || blobToken !== expectedPrefix + actualHash) {
            throw new Error("[XANADU] Gameplay blob integrity verification failed.");
        }

        if (blob.schemaVersion === 3) {
            payload = decodeCanonical(blob.payloadEncoding);
            if (canonicalize(payload) !== blob.payloadEncoding) {
                throw new Error("[XANADU] Gameplay blob canonical payload encoding is not stable.");
            }
        }
        const result = cloneJson(blob, "Gameplay blob");
        result.payload = payload;
        return result;
    }

    async function readRevisionRecord(captureSequence) {
        if (!Number.isInteger(captureSequence) || captureSequence < 1) {
            throw new TypeError("[XANADU] A positive Gameplay capture sequence is required.");
        }
        const record = await storage.getRevisionRecord(sessionId, authorityId, captureSequence);
        return record ? cloneJson(record, "Gameplay revision record") : null;
    }

    async function readLatestRevisionRecord() {
        const record = await storage.getLatestRevisionRecord(sessionId, authorityId);
        return record ? cloneJson(record, "Latest Gameplay revision record") : null;
    }

    async function readOperation(operationId) {
        if (typeof operationId !== "string" || !operationId.trim()) {
            throw new TypeError("[XANADU] An operation ID is required.");
        }
        const record = await storage.getOperation(operationId);
        return record ? cloneJson(record, "Gameplay operation record") : null;
    }

    async function restoreExact({ blobToken, authority }) {
        if (!authority || authority.id !== authorityId || authority.version !== authorityVersion ||
            typeof authority.validateSnapshot !== "function" ||
            typeof authority.restoreSnapshot !== "function" ||
            typeof authority.getState !== "function" ||
            typeof authority.getRevision !== "function") {
            throw new Error("[XANADU] Gameplay Authority identity, version, or exact-restore interface mismatch.");
        }

        const blob = await readBlob(blobToken);
        if (!blob) throw new Error("[XANADU] Requested Gameplay blob was not found.");
        if (blob.owner !== "Gameplay" || blob.authorityId !== authorityId ||
            blob.authorityVersion !== authorityVersion) {
            throw new Error("[XANADU] Stored Gameplay blob is incompatible with the active Authority.");
        }

        // validateSnapshot applies the Authority's real normalization and validation rules
        // to a detached copy without committing or changing the live state.
        const stagedPayload = cloneJson(
            authority.validateSnapshot(cloneJson(blob.payload, "Staged restore payload")),
            "Validated Gameplay restore payload"
        );
        if (await hashPayload(stagedPayload) !== blob.payloadHash) {
            throw new Error("[XANADU] Gameplay snapshot would be normalized or rejected; live state was untouched.");
        }

        const restoreOperationId = idFactory("op");
        const restoreEventId = idFactory("event");
        authority.restoreSnapshot(cloneJson(stagedPayload, "Live restore payload"), {
            preserveLog: false,
            sourceBlobToken: blobToken,
            operationId: restoreOperationId,
            eventId: restoreEventId
        });
        const livePayload = cloneJson(authority.getState(), "Restored Gameplay state");
        const liveHash = await hashPayload(livePayload);
        if (liveHash !== blob.payloadHash) {
            throw new Error("[XANADU] Live Gameplay restoration did not match the verified source blob.");
        }

        const restoredRevision = authority.getRevision();
        let retained = null;
        let retentionError = null;
        try {
            retained = await captureCommittedState({
                revision: restoredRevision,
                payload: livePayload,
                operation: {
                    method: "restoreSnapshot",
                    operationId: restoreOperationId,
                    eventId: restoreEventId,
                    arguments: { sourceBlobToken: blobToken, preserveLog: false }
                }
            });
        } catch (error) {
            retentionError = String(error?.message || error);
        }

        return Object.freeze({
            success: true,
            sourceBlobToken: blobToken,
            sourceRevision: blob.revision,
            restoredRevision,
            captureSequence: retained?.captureSequence ?? null,
            restoreOperationId,
            restoreEventId,
            payloadHash: liveHash,
            retainedBlobToken: retained?.blobToken ?? null,
            restoreOperationRetained: Boolean(retained),
            retentionError,
            exactMatch: true
        });
    }

    return Object.freeze({
        id: RECEPTACLE_ID,
        version: RECEPTACLE_VERSION,
        authorityId,
        authorityVersion,
        sessionId,
        captureCommittedState,
        readBlob,
        readRevisionRecord,
        readLatestRevisionRecord,
        readOperation,
        restoreExact
    });
}
