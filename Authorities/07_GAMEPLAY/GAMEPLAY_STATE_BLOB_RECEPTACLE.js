"use strict";

/*
 * XANADU
 * GAMEPLAY STATE BLOB RECEPTACLE
 *
 * Model 1: Gameplay exact-state retention and restoration.
 *
 * This module is deliberately independent of GAME_STATE_AUTHORITY.
 * Gameplay remains the live state owner. The receptacle stores immutable
 * committed payloads and operation records; it never mutates live state
 * except through the Authority's restoreSnapshot interface.
 */

const RECEPTACLE_ID = "GAMEPLAY_STATE_BLOB_RECEPTACLE";
const RECEPTACLE_VERSION = "0.1.0";
const BLOB_TYPE = "XANADU_GAMEPLAY_STATE_BLOB";
const DATABASE_NAME = "xanadu-gameplay-state";
const DATABASE_VERSION = 1;

function assertPlainObject(value, label) {
    if (
        value === null ||
        typeof value !== "object" ||
        Array.isArray(value) ||
        Object.getPrototypeOf(value) !== Object.prototype
    ) {
        throw new TypeError("[XANADU] " + label + " must be a plain object.");
    }
}

function cloneJsonValue(value, path = "value", seen = new WeakSet()) {
    if (
        value === null ||
        typeof value === "string" ||
        typeof value === "boolean"
    ) {
        return value;
    }

    if (typeof value === "number") {
        if (!Number.isFinite(value)) {
            throw new TypeError("[XANADU] " + path + " contains a non-finite number.");
        }
        return value;
    }

    if (typeof value !== "object") {
        throw new TypeError("[XANADU] " + path + " is not JSON-compatible.");
    }

    if (seen.has(value)) {
        throw new TypeError("[XANADU] " + path + " contains a circular reference.");
    }

    seen.add(value);
    let result;

    if (Array.isArray(value)) {
        result = value.map((item, index) =>
            cloneJsonValue(item, path + "[" + index + "]", seen)
        );
    } else {
        if (Object.getPrototypeOf(value) !== Object.prototype) {
            throw new TypeError("[XANADU] " + path + " must contain plain objects.");
        }

        result = {};
        for (const key of Object.keys(value)) {
            result[key] = cloneJsonValue(value[key], path + "." + key, seen);
        }
    }

    seen.delete(value);
    return result;
}

function canonicalize(value) {
    if (Array.isArray(value)) {
        return "[" + value.map(canonicalize).join(",") + "]";
    }

    if (value && typeof value === "object") {
        return "{" + Object.keys(value)
            .sort()
            .map(key => JSON.stringify(key) + ":" + canonicalize(value[key]))
            .join(",") + "}";
    }

    return JSON.stringify(value);
}

async function sha256(value) {
    if (!globalThis.crypto?.subtle || typeof TextEncoder === "undefined") {
        throw new Error("[XANADU] Web Crypto is required for blob integrity.");
    }

    const bytes = new TextEncoder().encode(value);
    const digest = await globalThis.crypto.subtle.digest("SHA-256", bytes);

    return Array.from(new Uint8Array(digest))
        .map(byte => byte.toString(16).padStart(2, "0"))
        .join("");
}

function createId(prefix) {
    if (globalThis.crypto?.randomUUID) {
        return prefix + "-" + globalThis.crypto.randomUUID();
    }

    return prefix + "-" + Date.now().toString(36) + "-" +
        Math.random().toString(36).slice(2);
}

function revisionKey(sessionId, authorityId, revision) {
    return sessionId + "::" + authorityId + "::" + String(revision).padStart(12, "0");
}

function requestResult(request) {
    return new Promise((resolve, reject) => {
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}

function transactionResult(transaction) {
    return new Promise((resolve, reject) => {
        transaction.oncomplete = () => resolve();
        transaction.onerror = () => reject(transaction.error);
        transaction.onabort = () => reject(
            transaction.error || new Error("[XANADU] Blob storage transaction aborted.")
        );
    });
}

export function createIndexedDbGameplayBlobStorage({
    databaseName = DATABASE_NAME,
    indexedDBFactory = globalThis.indexedDB
} = {}) {
    if (!indexedDBFactory) {
        throw new Error("[XANADU] IndexedDB is unavailable; durable Gameplay blob storage cannot start.");
    }

    let databasePromise = null;

    function openDatabase() {
        if (databasePromise) return databasePromise;

        databasePromise = new Promise((resolve, reject) => {
            const request = indexedDBFactory.open(databaseName, DATABASE_VERSION);

            request.onupgradeneeded = () => {
                const database = request.result;

                if (!database.objectStoreNames.contains("blobs")) {
                    const blobs = database.createObjectStore("blobs", {
                        keyPath: "blobToken"
                    });
                    blobs.createIndex("payloadHash", "payloadHash", { unique: true });
                }

                if (!database.objectStoreNames.contains("revisions")) {
                    const revisions = database.createObjectStore("revisions", {
                        keyPath: "revisionKey"
                    });
                    revisions.createIndex("blobToken", "blobToken", { unique: false });
                }

                if (!database.objectStoreNames.contains("operations")) {
                    const operations = database.createObjectStore("operations", {
                        keyPath: "operationId"
                    });
                    operations.createIndex("revisionKey", "revisionKey", { unique: false });
                }
            };

            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
            request.onblocked = () => reject(
                new Error("[XANADU] Gameplay blob database upgrade is blocked.")
            );
        });

        return databasePromise;
    }

    return Object.freeze({
        async getBlob(blobToken) {
            const database = await openDatabase();
            const transaction = database.transaction("blobs", "readonly");
            return requestResult(transaction.objectStore("blobs").get(blobToken));
        },

        async getRevisionRecord(sessionId, authorityId, revision) {
            const database = await openDatabase();
            const transaction = database.transaction("revisions", "readonly");
            return requestResult(
                transaction.objectStore("revisions").get(
                    revisionKey(sessionId, authorityId, revision)
                )
            );
        },

        async getOperation(operationId) {
            const database = await openDatabase();
            const transaction = database.transaction("operations", "readonly");
            return requestResult(transaction.objectStore("operations").get(operationId));
        },

        async commitCapture({ blob, revisionRecord, operationRecord }) {
            const database = await openDatabase();
            const transaction = database.transaction(
                ["blobs", "revisions", "operations"],
                "readwrite"
            );
            const blobs = transaction.objectStore("blobs");
            const revisions = transaction.objectStore("revisions");
            const operations = transaction.objectStore("operations");

            const existing = await requestResult(blobs.get(blob.blobToken));
            if (!existing) blobs.add(blob);

            revisions.add(revisionRecord);
            operations.add(operationRecord);

            await transactionResult(transaction);
            return { blobStored: !existing };
        }
    });
}

export function createMemoryGameplayBlobStorage() {
    const blobs = new Map();
    const revisions = new Map();
    const operations = new Map();

    return Object.freeze({
        async getBlob(token) {
            return blobs.get(token) || null;
        },

        async getRevisionRecord(sessionId, authorityId, revision) {
            return revisions.get(revisionKey(sessionId, authorityId, revision)) || null;
        },

        async getOperation(operationId) {
            return operations.get(operationId) || null;
        },

        async commitCapture({ blob, revisionRecord, operationRecord }) {
            const blobStored = !blobs.has(blob.blobToken);
            if (blobStored) blobs.set(blob.blobToken, blob);

            const key = revisionRecord.revisionKey;
            if (revisions.has(key) || operations.has(operationRecord.operationId)) {
                throw new Error("[XANADU] Duplicate Gameplay revision or operation identity.");
            }

            revisions.set(key, revisionRecord);
            operations.set(operationRecord.operationId, operationRecord);
            return { blobStored };
        }
    });
}

export function createGameplayStateBlobReceptacle({
    storage = createIndexedDbGameplayBlobStorage(),
    sessionId,
    authorityId = "GAME_STATE",
    authorityVersion,
    clock = () => new Date().toISOString(),
    idFactory = createId
} = {}) {
    if (!storage || typeof storage.commitCapture !== "function") {
        throw new TypeError("[XANADU] A compatible Gameplay blob storage adapter is required.");
    }
    if (typeof sessionId !== "string" || !sessionId.trim()) {
        throw new TypeError("[XANADU] A sessionId is required.");
    }
    if (typeof authorityVersion !== "string" || !authorityVersion.trim()) {
        throw new TypeError("[XANADU] An authorityVersion is required.");
    }

    async function captureCommittedState({
        revision,
        payload,
        operation = {}
    }) {
        if (!Number.isInteger(revision) || revision < 0) {
            throw new TypeError("[XANADU] A non-negative committed revision is required.");
        }
        assertPlainObject(payload, "Gameplay payload");

        const safePayload = cloneJsonValue(payload, "Gameplay payload");
        const canonicalPayload = canonicalize(safePayload);
        const payloadHash = await sha256(canonicalPayload);
        const blobToken = "gameplay:sha256:" + payloadHash;
        const previous = revision > 0
            ? await storage.getRevisionRecord(sessionId, authorityId, revision - 1)
            : null;

        const operationId = operation.operationId || idFactory("op");
        const eventId = operation.eventId || idFactory("event");
        const method = operation.method || "commit";
        const args = cloneJsonValue(operation.arguments || {}, "Operation arguments");
        const revisionRecord = {
            revisionKey: revisionKey(sessionId, authorityId, revision),
            sessionId,
            authorityId,
            authorityVersion,
            revision,
            blobToken,
            parentBlobToken: previous?.blobToken || null,
            operationId,
            eventId,
            createdAt: clock()
        };

        const operationRecord = {
            operationId,
            eventId,
            sessionId,
            authorityId,
            authorityVersion,
            method,
            arguments: args,
            revision,
            revisionKey: revisionRecord.revisionKey,
            blobToken,
            resultType: "committed-state",
            createdAt: revisionRecord.createdAt
        };

        const blob = {
            type: BLOB_TYPE,
            schemaVersion: 1,
            owner: "Gameplay",
            authorityId,
            authorityVersion,
            sessionId,
            revision,
            blobToken,
            parentBlobToken: revisionRecord.parentBlobToken,
            payload: safePayload,
            payloadHash,
            createdAt: revisionRecord.createdAt,
            integrity: {
                algorithm: "SHA-256",
                verified: true
            }
        };

        const stored = await storage.commitCapture({
            blob,
            revisionRecord,
            operationRecord
        });

        return Object.freeze({
            blobToken,
            payloadHash,
            revision,
            operationId,
            eventId,
            blobStored: stored.blobStored,
            revisionRecord
        });
    }

    async function readBlob(blobToken) {
        if (typeof blobToken !== "string" || !blobToken.startsWith("gameplay:sha256:")) {
            throw new TypeError("[XANADU] Invalid Gameplay blob token.");
        }

        const blob = await storage.getBlob(blobToken);
        if (!blob) return null;

        const safePayload = cloneJsonValue(blob.payload, "Stored Gameplay payload");
        const actualHash = await sha256(canonicalize(safePayload));

        if (
            actualHash !== blob.payloadHash ||
            blobToken !== "gameplay:sha256:" + actualHash
        ) {
            throw new Error("[XANADU] Gameplay blob integrity verification failed.");
        }

        return cloneJsonValue(blob, "Gameplay blob");
    }

    async function restoreExact({
        blobToken,
        authority
    }) {
        if (
            !authority ||
            authority.id !== authorityId ||
            authority.version !== authorityVersion ||
            typeof authority.restoreSnapshot !== "function" ||
            typeof authority.getState !== "function" ||
            typeof authority.getRevision !== "function"
        ) {
            throw new Error("[XANADU] Gameplay Authority identity, version, or restore interface mismatch.");
        }

        const blob = await readBlob(blobToken);
        if (!blob) {
            throw new Error("[XANADU] Requested Gameplay blob was not found.");
        }

        if (
            blob.authorityId !== authority.id ||
            blob.authorityVersion !== authority.version ||
            blob.owner !== "Gameplay"
        ) {
            throw new Error("[XANADU] Stored Gameplay blob is incompatible with the active Authority.");
        }

        authority.restoreSnapshot(cloneJsonValue(blob.payload, "Restore payload"), {
            preserveLog: false
        });

        const reconstructed = authority.getState();
        const reconstructedHash = await sha256(canonicalize(
            cloneJsonValue(reconstructed, "Reconstructed Gameplay state")
        ));

        if (reconstructedHash !== blob.payloadHash) {
            throw new Error(
                "[XANADU] Exact Gameplay restoration failed verification; live state was not certified."
            );
        }

        const restoredRevision = authority.getRevision();
        const retained = await captureCommittedState({
            revision: restoredRevision,
            payload: reconstructed,
            operation: {
                method: "restoreSnapshot",
                arguments: { sourceBlobToken: blobToken }
            }
        });

        return Object.freeze({
            success: true,
            sourceBlobToken: blobToken,
            sourceRevision: blob.revision,
            restoredRevision,
            payloadHash: reconstructedHash,
            retainedBlobToken: retained.blobToken,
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
        restoreExact
    });
}
