"use strict";

/*
 * XANADU — RUNTIME STATE BLOB RECEPTACLE
 * One immutable Runtime persistence file per session.
 * Runtime_Talk, Runtime_Inspect, and Runtime_Notification_Party are
 * separately addressable segments inside that one file.
 */

const RECEPTACLE_ID = "RUNTIME_STATE_BLOB_RECEPTACLE";
const RECEPTACLE_VERSION = "0.1.0";
const DATABASE_NAME = "xanadu-runtime-state";
const DATABASE_VERSION = 1;
const SEGMENTS = Object.freeze([
    "Runtime_Talk",
    "Runtime_Inspect",
    "Runtime_Notification_Party"
]);

function clone(value) {
    if (value === undefined || value === null || typeof value === "string" || typeof value === "boolean") return value;
    if (typeof value === "number") {
        if (!Number.isFinite(value)) throw new TypeError("[XANADU] Runtime data contains a non-finite number.");
        return value;
    }
    if (Array.isArray(value)) return value.map(clone);
    if (!value || typeof value !== "object" || Object.getPrototypeOf(value) !== Object.prototype) {
        throw new TypeError("[XANADU] Runtime data must contain JSON-compatible plain objects.");
    }
    const result = {};
    for (const key of Object.keys(value)) result[key] = clone(value[key]);
    return result;
}

function canonicalize(value) {
    if (value === undefined) return '"undefined"';
    if (value === null || typeof value !== "object") return JSON.stringify(value);
    if (Array.isArray(value)) return "[" + value.map(canonicalize).join(",") + "]";
    return "{" + Object.keys(value).sort().map(key => JSON.stringify(key) + ":" + canonicalize(value[key])).join(",") + "}";
}

async function hash(value) {
    if (!globalThis.crypto?.subtle || typeof TextEncoder === "undefined") {
        throw new Error("[XANADU] Web Crypto is required for Runtime blob integrity.");
    }
    const bytes = new TextEncoder().encode(canonicalize(value));
    const digest = await globalThis.crypto.subtle.digest("SHA-256", bytes);
    return Array.from(new Uint8Array(digest)).map(byte => byte.toString(16).padStart(2, "0")).join("");
}

function makeId(prefix) {
    return prefix + "-" + (globalThis.crypto?.randomUUID
        ? globalThis.crypto.randomUUID()
        : Date.now().toString(36) + "-" + Math.random().toString(36).slice(2));
}

function emptyFile(sessionId) {
    return {
        schemaVersion: 1,
        receptacleId: RECEPTACLE_ID,
        sessionId,
        segments: {
            Runtime_Talk: [],
            Runtime_Inspect: [],
            Runtime_Notification_Party: []
        }
    };
}

function validateFile(file, sessionId) {
    if (!file || file.schemaVersion !== 1 || file.receptacleId !== RECEPTACLE_ID ||
        file.sessionId !== sessionId || !file.segments || typeof file.segments !== "object") {
        throw new TypeError("[XANADU] Runtime file identity or schema is invalid.");
    }
    for (const segment of SEGMENTS) {
        if (!Array.isArray(file.segments[segment])) {
            throw new TypeError("[XANADU] Runtime file segment is invalid: " + segment);
        }
    }
    return clone(file);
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
        transaction.onabort = () => reject(transaction.error || new Error("[XANADU] Runtime storage transaction aborted."));
    });
}

export function createIndexedDbRuntimeBlobStorage({
    databaseName = DATABASE_NAME,
    indexedDBFactory = globalThis.indexedDB
} = {}) {
    if (!indexedDBFactory) throw new Error("[XANADU] IndexedDB is unavailable; Runtime persistence cannot start.");
    let databasePromise;
    function openDatabase() {
        if (databasePromise) return databasePromise;
        databasePromise = new Promise((resolve, reject) => {
            const request = indexedDBFactory.open(databaseName, DATABASE_VERSION);
            request.onupgradeneeded = () => {
                const db = request.result;
                if (!db.objectStoreNames.contains("files")) db.createObjectStore("files", { keyPath: "sessionId" });
                if (!db.objectStoreNames.contains("blobs")) db.createObjectStore("blobs", { keyPath: "blobToken" });
                if (!db.objectStoreNames.contains("revisions")) db.createObjectStore("revisions", { keyPath: "revisionKey" });
                if (!db.objectStoreNames.contains("operations")) db.createObjectStore("operations", { keyPath: "operationId" });
            };
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
            request.onblocked = () => reject(new Error("[XANADU] Runtime database upgrade is blocked."));
        });
        return databasePromise;
    }

    return Object.freeze({
        async getFile(sessionId) {
            const db = await openDatabase();
            const row = await requestValue(db.transaction("files", "readonly").objectStore("files").get(sessionId));
            return row || null;
        },
        async getBlob(token) {
            const db = await openDatabase();
            return (await requestValue(db.transaction("blobs", "readonly").objectStore("blobs").get(token))) || null;
        },
        async getRevision(sessionId, revision) {
            const db = await openDatabase();
            return (await requestValue(db.transaction("revisions", "readonly").objectStore("revisions")
                .get(sessionId + "::" + String(revision).padStart(12, "0")))) || null;
        },
        async commit({ fileRow, blob, revisionRecord, operationRecord }) {
            const db = await openDatabase();
            const tx = db.transaction(["files", "blobs", "revisions", "operations"], "readwrite");
            const done = transactionDone(tx);
            tx.objectStore("files").put(fileRow);
            tx.objectStore("blobs").put(blob);
            tx.objectStore("revisions").add(revisionRecord);
            tx.objectStore("operations").add(operationRecord);
            await done;
            return true;
        }
    });
}

export function createMemoryRuntimeBlobStorage() {
    const files = new Map();
    const blobs = new Map();
    const revisions = new Map();
    const operations = new Map();
    return Object.freeze({
        async getFile(sessionId) {
            const row = files.get(sessionId);
            return row ? clone(row) : null;
        },
        async getBlob(token) {
            const blob = blobs.get(token);
            return blob ? clone(blob) : null;
        },
        async getRevision(sessionId, revision) {
            const row = revisions.get(sessionId + "::" + String(revision).padStart(12, "0"));
            return row ? clone(row) : null;
        },
        async commit({ fileRow, blob, revisionRecord, operationRecord }) {
            if (operations.has(operationRecord.operationId) || revisions.has(revisionRecord.revisionKey)) {
                throw new Error("[XANADU] Duplicate Runtime persistence identity.");
            }
            files.set(fileRow.sessionId, clone(fileRow));
            if (!blobs.has(blob.blobToken)) blobs.set(blob.blobToken, clone(blob));
            revisions.set(revisionRecord.revisionKey, clone(revisionRecord));
            operations.set(operationRecord.operationId, clone(operationRecord));
            return true;
        }
    });
}

export function createRuntimeStateBlobReceptacle({
    sessionId,
    storage = createIndexedDbRuntimeBlobStorage()
} = {}) {
    if (typeof sessionId !== "string" || !sessionId.trim()) {
        throw new TypeError("[XANADU] Runtime persistence requires the canonical session ID.");
    }
    if (!storage || typeof storage.commit !== "function" || typeof storage.getFile !== "function") {
        throw new TypeError("[XANADU] Runtime storage adapter is incompatible.");
    }

    let currentFile = emptyFile(sessionId);
    let revision = 0;
    let initialized = false;
    let queue = Promise.resolve();

    async function initialize() {
        if (initialized) return;
        const row = await storage.getFile(sessionId);
        if (row) {
            const blob = await storage.getBlob(row.latestBlobToken);
            if (!blob || blob.blobToken !== row.latestBlobToken ||
                blob.blobToken !== "runtime://sha256/" + blob.payloadHash ||
                blob.payloadHash !== await hash(blob.payload)) {
                throw new Error("[XANADU] Latest Runtime file blob is missing or failed integrity verification.");
            }
            currentFile = validateFile(blob.payload, sessionId);
            revision = row.revision;
        }
        initialized = true;
    }

    async function appendEvent(segment, event) {
        if (!SEGMENTS.includes(segment)) throw new TypeError("[XANADU] Unknown Runtime segment: " + segment);
        if (!event || typeof event !== "object" || Array.isArray(event)) {
            throw new TypeError("[XANADU] Runtime event must be an object.");
        }
        const task = queue.then(async () => {
            await initialize();
            const nextFile = clone(currentFile);
            const nextRevision = revision + 1;
            const eventRecord = {
                eventId: makeId("RUNTIME-EVENT"),
                segment,
                eventType: String(event.eventType || "interaction"),
                source: String(event.source || "CORE_ENTRY"),
                result: clone(event.result === undefined ? {} : event.result),
                sourceRevision: Number.isInteger(event.sourceRevision) ? event.sourceRevision : null,
                timestamp: Number.isFinite(event.timestamp) ? event.timestamp : Date.now()
            };
            nextFile.segments[segment].push(eventRecord);
            const payloadHash = await hash(nextFile);
            const blobToken = "runtime://sha256/" + payloadHash;
            const blob = {
                blobToken,
                payloadHash,
                payload: nextFile,
                createdAt: Date.now(),
                sessionId,
                receptacleId: RECEPTACLE_ID,
                receptacleVersion: RECEPTACLE_VERSION
            };
            const revisionKey = sessionId + "::" + String(nextRevision).padStart(12, "0");
            const operationId = makeId("RUNTIME-OP");
            const revisionRecord = {
                revisionKey, sessionId, revision: nextRevision, segment,
                operationId, method: "append-event", eventId: eventRecord.eventId, blobToken, payloadHash,
                parentBlobToken: (await storage.getFile(sessionId))?.latestBlobToken || null,
                timestamp: eventRecord.timestamp
            };
            const operationRecord = {
                operationId, sessionId, revision: nextRevision, segment,
                method: "append-event",
                eventId: eventRecord.eventId, eventType: eventRecord.eventType,
                blobToken, timestamp: eventRecord.timestamp
            };
            const fileRow = { sessionId, revision: nextRevision, latestBlobToken: blobToken, updatedAt: Date.now() };
            await storage.commit({ fileRow, blob, revisionRecord, operationRecord });
            const storedBlob = await storage.getBlob(blobToken);
            if (!storedBlob || storedBlob.blobToken !== blobToken ||
                storedBlob.payloadHash !== await hash(storedBlob.payload)) {
                throw new Error("[XANADU] Runtime blob failed post-write read-back verification.");
            }
            currentFile = nextFile;
            revision = nextRevision;
            return Object.freeze({
                event: clone(eventRecord),
                revision: nextRevision,
                blobToken,
                payloadHash,
                segment
            });
        });
        queue = task.catch(() => undefined);
        return task;
    }

    return Object.freeze({
        id: RECEPTACLE_ID,
        version: RECEPTACLE_VERSION,
        sessionId,
        segments: SEGMENTS,
        async recordTalk(event) { return appendEvent("Runtime_Talk", event); },
        async recordInspect(event) { return appendEvent("Runtime_Inspect", event); },
        async recordNotificationParty(event) { return appendEvent("Runtime_Notification_Party", event); },
        async getCurrentFile() {
            await initialize();
            return clone(currentFile);
        },
        async getSegmentLog(segment) {
            if (!SEGMENTS.includes(segment)) throw new TypeError("[XANADU] Unknown Runtime segment: " + segment);
            await initialize();
            return clone(currentFile.segments[segment]);
        },
        async getStatus() {
            await initialize();
            return Object.freeze({ sessionId, revision, segments: SEGMENTS, eventCounts: Object.fromEntries(SEGMENTS.map(key => [key, currentFile.segments[key].length])) });
        },
        async readBlob(token) {
            const blob = await storage.getBlob(token);
            if (!blob || blob.blobToken !== token ||
                blob.blobToken !== "runtime://sha256/" + blob.payloadHash ||
                blob.payloadHash !== await hash(blob.payload)) {
                throw new Error("[XANADU] Runtime blob is missing or failed integrity verification.");
            }
            return validateFile(blob.payload, sessionId);
        },
        async readLatestRevisionRecord() {
            await initialize();
            const row = await storage.getFile(sessionId);
            return row ? storage.getRevision(sessionId, row.revision) : null;
        },
        async restoreExact(token) {
            const task = queue.then(async () => {
                await initialize();
                const blob = await storage.getBlob(token);
                if (!blob || blob.blobToken !== token ||
                    blob.blobToken !== "runtime://sha256/" + blob.payloadHash ||
                    blob.payloadHash !== await hash(blob.payload)) {
                    throw new Error("[XANADU] Runtime restore blob is missing or failed integrity verification.");
                }
                const restored = validateFile(blob.payload, sessionId);
                const nextRevision = revision + 1;
                const revisionKey = sessionId + "::" + String(nextRevision).padStart(12, "0");
                const operationId = makeId("RUNTIME-OP");
                const timestamp = Date.now();
                const parentBlobToken = (await storage.getFile(sessionId))?.latestBlobToken || null;
                const revisionRecord = {
                    revisionKey, sessionId, revision: nextRevision,
                    segment: "Runtime_FILE", operationId, method: "restore-exact", eventId: null,
                    blobToken: token, sourceBlobToken: token,
                    payloadHash: blob.payloadHash, parentBlobToken, timestamp
                };
                const operationRecord = {
                    operationId, sessionId, revision: nextRevision,
                    segment: "Runtime_FILE", method: "restore-exact",
                    eventId: null, blobToken: token, sourceBlobToken: token, timestamp
                };
                const fileRow = {
                    sessionId, revision: nextRevision,
                    latestBlobToken: token, updatedAt: timestamp
                };
                await storage.commit({ fileRow, blob, revisionRecord, operationRecord });
                const storedFileRow = await storage.getFile(sessionId);
                const storedBlob = await storage.getBlob(token);
                if (!storedFileRow || storedFileRow.revision !== nextRevision ||
                    storedFileRow.latestBlobToken !== token || !storedBlob ||
                    storedBlob.blobToken !== token ||
                    storedBlob.payloadHash !== await hash(storedBlob.payload)) {
                    throw new Error("[XANADU] Runtime exact restore failed post-write read-back verification.");
                }
                currentFile = restored;
                revision = nextRevision;
                return clone(currentFile);
            });
            queue = task.catch(() => undefined);
            return task;
        },
        async flush() { await queue; return this.getStatus(); }
    });
}
