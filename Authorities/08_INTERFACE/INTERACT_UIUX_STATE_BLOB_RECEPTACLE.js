"use strict";

/*
 * XANADU — INTERACT_UIUX STATE BLOB RECEPTACLE
 * Persistence category only. Interact UI/UX is not a gameplay Authority.
 * Live ownership remains with the existing source authorities.
 */
const RECEPTACLE_VERSION = "0.2.0";
const BLOB_TYPE = "XANADU_INTERACT_UIUX_STATE_BLOB";
const DATABASE_NAME = "xanadu-interact-uiux-state";
const DATABASE_VERSION = 1;

function clone(value) {
    if (typeof structuredClone === "function") return structuredClone(value);
    if (value === undefined || value === null || typeof value !== "object") return value;
    if (Array.isArray(value)) return value.map(clone);
    const result = {};
    for (const key of Object.keys(value)) result[key] = clone(value[key]);
    return result;
}

function canonical(value, seen = new WeakSet()) {
    if (value === undefined) return '["undefined"]';
    if (value === null) return '["null"]';
    if (typeof value === "string") return '["string",' + JSON.stringify(value) + "]";
    if (typeof value === "boolean") return '["boolean",' + value + "]";
    if (typeof value === "number") {
        if (!Number.isFinite(value)) throw new TypeError("Interact UI/UX payload contains a non-finite number.");
        return '["number",' + (Object.is(value, -0) ? '"-0"' : JSON.stringify(value)) + "]";
    }
    if (typeof value !== "object") throw new TypeError("Interact UI/UX payload contains an unsupported value.");
    if (seen.has(value)) throw new TypeError("Interact UI/UX payload contains a circular reference.");
    seen.add(value);
    let result;
    if (Array.isArray(value)) {
        const entries = [];
        for (let i = 0; i < value.length; i++) entries.push(Object.prototype.hasOwnProperty.call(value, i) ? canonical(value[i], seen) : '["array-hole"]');
        result = '["array",[' + entries.join(",") + "]]";
    } else {
        if (Object.getPrototypeOf(value) !== Object.prototype) throw new TypeError("Interact UI/UX payload objects must be plain objects.");
        result = '["object",[' + Object.keys(value).sort().map(key => "[" + JSON.stringify(key) + "," + canonical(value[key], seen) + "]").join(",") + "]]";
    }
    seen.delete(value);
    return result;
}

function decode(encoded) {
    function visit(node) {
        if (!Array.isArray(node) || typeof node[0] !== "string") throw new TypeError("Malformed Interact UI/UX payload encoding.");
        switch (node[0]) {
            case "undefined": return undefined;
            case "null": return null;
            case "string": return node[1];
            case "boolean": return node[1];
            case "number": return node[1] === "-0" ? -0 : node[1];
            case "array": {
                const array = new Array(node[1].length);
                node[1].forEach((item, index) => { if (!(Array.isArray(item) && item[0] === "array-hole")) array[index] = visit(item); });
                return array;
            }
            case "object": {
                const object = {};
                for (const [key, item] of node[1]) object[key] = visit(item);
                return object;
            }
            default: throw new TypeError("Unknown Interact UI/UX payload encoding tag.");
        }
    }
    return visit(JSON.parse(encoded));
}

async function digest(encoded) {
    if (!globalThis.crypto?.subtle || typeof TextEncoder === "undefined") throw new Error("Web Crypto is required for Interact UI/UX blob integrity.");
    const bytes = new TextEncoder().encode(encoded);
    const hash = await globalThis.crypto.subtle.digest("SHA-256", bytes);
    return Array.from(new Uint8Array(hash)).map(byte => byte.toString(16).padStart(2, "0")).join("");
}

function request(request) {
    return new Promise((resolve, reject) => {
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}
function transactionDone(tx) {
    return new Promise((resolve, reject) => {
        tx.oncomplete = resolve;
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error || new Error("Interact UI/UX persistence transaction aborted."));
    });
}

export function createMemoryInteractUiuxBlobStorage() {
    const blobs = new Map(), events = new Map(), counters = new Map(), latestKeys = new Map();
    return Object.freeze({
        async getBlob(token) { return clone(blobs.get(token) || null); },
        async getLatest(sessionId) { return clone(events.get(latestKeys.get(sessionId)) || null); },
        async getEvent(eventId) { for (const record of events.values()) if (record.eventId === eventId) return clone(record); return null; },
        async getEvents(sessionId, limit = 100) { return [...events.values()].filter(record => record.sessionId === sessionId).sort((a,b) => a.sequence - b.sequence).slice(-Math.max(1,limit)).map(clone); },
        async commit({ blob, event }) {
            if (events.has(event.eventId)) throw new Error("Duplicate Interact UI/UX event identity.");
            const sequence = (counters.get(event.sessionId) || 0) + 1;
            const stored = { ...event, sequence, parentBlobToken: (await this.getLatest(event.sessionId))?.blobToken || null };
            const blobStored = !blobs.has(blob.blobToken);
            if (blobStored) blobs.set(blob.blobToken, clone(blob));
            const eventKey = event.sessionId + "::" + String(sequence).padStart(12, "0");
            events.set(eventKey, clone(stored));
            counters.set(event.sessionId, sequence);
            latestKeys.set(event.sessionId, eventKey);
            return { blobStored, event: clone(stored) };
        }
    });
}

export function createIndexedDbInteractUiuxBlobStorage({ databaseName = DATABASE_NAME, indexedDBFactory = globalThis.indexedDB } = {}) {
    if (!indexedDBFactory) throw new Error("IndexedDB is unavailable for Interact UI/UX persistence.");
    let dbPromise;
    function open() {
        if (!dbPromise) dbPromise = new Promise((resolve, reject) => {
            const openRequest = indexedDBFactory.open(databaseName, DATABASE_VERSION);
            openRequest.onupgradeneeded = () => {
                const db = openRequest.result;
                if (!db.objectStoreNames.contains("blobs")) db.createObjectStore("blobs", { keyPath: "blobToken" });
                if (!db.objectStoreNames.contains("events")) db.createObjectStore("events", { keyPath: "eventKey" });
                if (!db.objectStoreNames.contains("meta")) db.createObjectStore("meta", { keyPath: "sessionId" });
            };
            openRequest.onsuccess = () => resolve(openRequest.result);
            openRequest.onerror = () => reject(openRequest.error);
            openRequest.onblocked = () => reject(new Error("Interact UI/UX database upgrade is blocked."));
        });
        return dbPromise;
    }
    return Object.freeze({
        async getBlob(token) { const db = await open(); return request(db.transaction("blobs", "readonly").objectStore("blobs").get(token)); },
        async getLatest(sessionId) {
            const db = await open(), tx = db.transaction("meta", "readonly");
            const meta = await request(tx.objectStore("meta").get(sessionId));
            if (!meta?.latestEventKey) return null;
            const readTx = db.transaction("events", "readonly");
            return request(readTx.objectStore("events").get(meta.latestEventKey));
        },
        async getEvent(eventId) {
            const db = await open(), tx = db.transaction("events", "readonly");
            const all = await request(tx.objectStore("events").getAll());
            return all.find(record => record.eventId === eventId) || null;
        },
        async getEvents(sessionId, limit = 100) {
            const db = await open(), tx = db.transaction("events", "readonly");
            const all = await request(tx.objectStore("events").getAll());
            return all.filter(record => record.sessionId === sessionId).sort((a,b) => a.sequence - b.sequence).slice(-Math.max(1,limit));
        },
        async commit({ blob, event }) {
            const db = await open(), tx = db.transaction(["blobs", "events", "meta"], "readwrite");
            const done = transactionDone(tx), blobs = tx.objectStore("blobs"), events = tx.objectStore("events"), metaStore = tx.objectStore("meta");
            const metaRequest = metaStore.get(event.sessionId);
            let committed = null, blobStored = false;
            metaRequest.onsuccess = () => {
                const previous = metaRequest.result || { sessionId: event.sessionId, sequence: 0 };
                const sequence = previous.sequence + 1;
                const eventKey = event.sessionId + "::" + String(sequence).padStart(12, "0");
                committed = { ...event, sequence, eventKey, parentBlobToken: previous.latestBlobToken || null };
                events.add(committed);
                metaStore.put({ sessionId: event.sessionId, sequence, latestEventKey: eventKey, latestBlobToken: blob.blobToken });
                const existing = blobs.get(blob.blobToken);
                existing.onsuccess = () => { if (!existing.result) { blobs.add(blob); blobStored = true; } };
                existing.onerror = () => tx.abort();
            };
            metaRequest.onerror = () => tx.abort();
            await done;
            return { blobStored, event: committed };
        }
    });
}

export function createInteractUiuxStateBlobReceptacle({ storage = createIndexedDbInteractUiuxBlobStorage(), sessionId, clock = () => new Date().toISOString(), idFactory = () => "interact-uiux-" + globalThis.crypto.randomUUID() } = {}) {
    if (typeof sessionId !== "string" || !sessionId.trim()) throw new TypeError("Stable Interact UI/UX sessionId is required.");
    if (!storage || ["getBlob", "getLatest", "getEvent", "commit"].some(key => typeof storage[key] !== "function")) throw new TypeError("Compatible Interact UI/UX storage is required.");
    let queue = Promise.resolve();
    async function capture(payload, { reason = "committed-interact-uiux-state", source = [], forceEvent = false } = {}) {
        if (!payload || typeof payload !== "object" || Array.isArray(payload) || Object.getPrototypeOf(payload) !== Object.prototype) throw new TypeError("Interact UI/UX payload must be a plain object.");
        const encoded = canonical(payload), payloadHash = await digest(encoded);
        const blobToken = "interact-uiux:v" + RECEPTACLE_VERSION + ":sha256:" + payloadHash;
        const previous = await storage.getLatest(sessionId);
        if (previous?.blobToken === blobToken && forceEvent !== true) return Object.freeze({ duplicatePayload: true, blobStored: false, blobToken, event: clone(previous) });
        const event = { eventId: idFactory(), sessionId, category: "Interact UI/UX", reason, source: [...source], forceEvent: forceEvent === true, blobToken, payloadHash, createdAt: clock() };
        const blob = { type: BLOB_TYPE, schemaVersion: 1, category: "Interact UI/UX", receptacleVersion: RECEPTACLE_VERSION, blobToken, payloadEncoding: encoded, payloadHash, createdAt: event.createdAt, integrity: { algorithm: "SHA-256", verified: true } };
        const existing = await storage.getBlob(blobToken);
        if (existing && (existing.payloadHash !== payloadHash || await digest(existing.payloadEncoding) !== payloadHash)) throw new Error("Existing Interact UI/UX blob failed integrity verification.");
        const result = await storage.commit({ blob, event });
        return Object.freeze({ duplicatePayload: false, blobStored: result.blobStored, blobToken, event: clone(result.event) });
    }
    function captureCommitted(payload, metadata) {
        const operation = queue.then(() => capture(payload, metadata));
        queue = operation.catch(() => undefined);
        return operation;
    }
    async function readBlob(token) {
        const blob = await storage.getBlob(token);
        if (!blob || blob.type !== BLOB_TYPE || typeof blob.payloadEncoding !== "string") throw new Error("Interact UI/UX blob not found or incompatible.");
        const actual = await digest(blob.payloadEncoding);
        if (actual !== blob.payloadHash || actual !== token.split(":sha256:")[1]) throw new Error("Interact UI/UX blob integrity check failed.");
        return Object.freeze({ blob: clone(blob), payload: decode(blob.payloadEncoding) });
    }
    async function restoreExact(token, { validate, apply, read } = {}) {
        if (typeof validate !== "function" || typeof apply !== "function" || typeof read !== "function") throw new TypeError("Interact UI/UX restore requires owner validation, apply, and live-state read callbacks.");
        const source = await readBlob(token);
        const staged = await validate(clone(source.payload));
        if (staged === false || staged == null) throw new Error("Interact UI/UX payload was rejected by its owning authorities.");
        if (canonical(staged) !== canonical(source.payload)) throw new Error("Interact UI/UX validation would normalize the exact payload.");
        const result = await apply(clone(staged));
        if (result === false) throw new Error("Interact UI/UX owner authorities did not confirm restoration.");
        const verification = await read();
        if (canonical(verification) !== canonical(source.payload)) throw new Error("Interact UI/UX restored live state does not match the source payload.");
        let retained = null;
        let retentionError = null;
        try {
            retained = await captureCommitted(source.payload, {
                reason: "exact-restore",
                source: ["Interact UI/UX restore", token],
                forceEvent: true
            });
        } catch (error) {
            // The live owner state has already been restored and verified.
            // A failed history write must not misreport that restoration as failed.
            retentionError = String(error?.message || error);
        }
        return Object.freeze({
            restored: true,
            sourceBlobToken: token,
            restoreEventId: retained?.event?.eventId || null,
            restoreEventRetained: Boolean(retained),
            persistenceError: retentionError,
            payload: clone(source.payload)
        });
    }
    return Object.freeze({
        version: RECEPTACLE_VERSION,
        category: "Interact UI/UX",
        sessionId,
        captureCommitted,
        readBlob,
        restoreExact,
        async getLatestEvent() { return storage.getLatest(sessionId); },
        async getEvent(eventId) { return storage.getEvent(eventId); },
        async getEvents(limit = 100) { return storage.getEvents(sessionId, limit); },
        async flush() { await queue; }
    });
}
