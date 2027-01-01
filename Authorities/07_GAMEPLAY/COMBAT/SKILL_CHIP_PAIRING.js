"use strict";

/*
 * XANADU — SKILL CHIP PAIRING
 * Resolves immutable skill-chip definitions, creates distinct runtime instances,
 * caches resolved definitions, and persists content-addressed snapshots.
 *
 * Definitions are shared; instances are not. Recursive instance references are
 * bounded and cycle-checked. This module does not execute chip instructions.
 */

export const SKILL_CHIP_PAIRING_VERSION = "1.0.0";
const DB_NAME = "xanadu-skill-chip-pairing";
const DB_VERSION = 1;
const STORES = Object.freeze({ blobs: "blobs", heads: "heads", revisions: "revisions" });
const ACTIONS = new Set(["attack", "summon", "cast", "nullify", "reduce", "evade"]);

function clone(value) {
    if (value === null || typeof value !== "object") return value;
    if (Array.isArray(value)) return value.map(clone);
    const result = {};
    for (const [key, item] of Object.entries(value)) result[key] = clone(item);
    return result;
}
function canonical(value) {
    if (value === null || typeof value !== "object") return JSON.stringify(value);
    if (Array.isArray(value)) return "[" + value.map(canonical).join(",") + "]";
    return "{" + Object.keys(value).sort().map(k => JSON.stringify(k) + ":" + canonical(value[k])).join(",") + "}";
}
async function digest(value) {
    if (!globalThis.crypto?.subtle) throw new Error("[XANADU] Web Crypto is required for skill-chip snapshot integrity.");
    const bytes = new TextEncoder().encode(canonical(value));
    const hash = await crypto.subtle.digest("SHA-256", bytes);
    return [...new Uint8Array(hash)].map(x => x.toString(16).padStart(2, "0")).join("");
}
function assertChip(chip) {
    if (!chip || chip.schema !== "xanadu.skill-chip" || typeof chip.id !== "string" ||
        !/^[a-z0-9]+(?:_[a-z0-9]+)*$/.test(chip.id) ||
        typeof chip.identity?.name !== "string" || !chip.identity.name.trim() ||
        !ACTIONS.has(chip.action) || !chip.costs || !chip.duration || !Array.isArray(chip.effects)) {
        throw new TypeError("[XANADU] Invalid skill-chip definition.");
    }
    for (const key of ["hp", "mp"]) {
        if (!Number.isSafeInteger(chip.costs[key]) || chip.costs[key] < 0) {
            throw new TypeError("[XANADU] Skill-chip costs must be non-negative integers.");
        }
    }
    return clone(chip);
}
function openDatabase(factory = globalThis.indexedDB) {
    if (!factory) return Promise.reject(new Error("[XANADU] IndexedDB is unavailable for skill-chip persistence."));
    return new Promise((resolve, reject) => {
        const request = factory.open(DB_NAME, DB_VERSION);
        request.onupgradeneeded = () => {
            const db = request.result;
            if (!db.objectStoreNames.contains(STORES.blobs)) db.createObjectStore(STORES.blobs, { keyPath: "token" });
            if (!db.objectStoreNames.contains(STORES.heads)) db.createObjectStore(STORES.heads, { keyPath: "chipId" });
            if (!db.objectStoreNames.contains(STORES.revisions)) db.createObjectStore(STORES.revisions, { keyPath: "revisionKey" });
        };
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error || new Error("[XANADU] Skill-chip database could not be opened."));
        request.onblocked = () => reject(new Error("[XANADU] Skill-chip database upgrade is blocked."));
    });
}
function requestValue(request) {
    return new Promise((resolve, reject) => {
        request.onsuccess = () => resolve(request.result ?? null);
        request.onerror = () => reject(request.error);
    });
}
function transactionDone(tx) {
    return new Promise((resolve, reject) => {
        tx.oncomplete = resolve;
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error || new Error("[XANADU] Skill-chip transaction aborted."));
    });
}
function createDefinitionCache() {
    const entries = new Map();
    return Object.freeze({
        get: key => entries.get(key) || null,
        set(key, value) { entries.set(key, value); return value; },
        delete: key => entries.delete(key),
        clear: () => entries.clear(),
        get size() { return entries.size; }
    });
}
function makeInstanceId() {
    return "chip-instance-" + (globalThis.crypto?.randomUUID?.() || Date.now().toString(36) + Math.random().toString(36).slice(2));
}

export function createSkillChipPairing({
    indexedDBFactory = globalThis.indexedDB,
    cache = createDefinitionCache(),
    onError = error => console.error("[XANADU] Skill-chip pairing failed:", error)
} = {}) {
    let databasePromise = null;
    let active = true;
    let writeQueue = Promise.resolve();
    const instances = new Map();
    const open = () => databasePromise ||= openDatabase(indexedDBFactory).catch(error => { databasePromise = null; throw error; });

    async function persist(chip) {
        const definition = assertChip(chip);
        const hash = await digest(definition);
        const token = "skill-chip://sha256/" + hash;
        const record = { token, hash, chipId: definition.id, schemaVersion: definition.version || "1.0.0", payload: definition, storedAt: Date.now() };
        const task = writeQueue.then(async () => {
            const db = await open();
            const existing = await requestValue(db.transaction(STORES.blobs, "readonly").objectStore(STORES.blobs).get(token));
            if (existing && existing.hash !== hash) throw new Error("[XANADU] Skill-chip content-address collision.");
            const tx = db.transaction([STORES.blobs, STORES.heads, STORES.revisions], "readwrite");
            const done = transactionDone(tx);
            tx.objectStore(STORES.blobs).put(record);
            const head = { chipId: definition.id, latestToken: token, hash, updatedAt: Date.now() };
            tx.objectStore(STORES.heads).put(head);
            const revisionKey = definition.id + "::" + hash;
            tx.objectStore(STORES.revisions).put({ revisionKey, chipId: definition.id, token, hash, createdAt: Date.now() });
            await done;
            cache.set(token, definition);
            return Object.freeze({ chipId: definition.id, token, hash });
        });
        writeQueue = task.catch(error => { try { onError(error); } catch (_) {} });
        return task;
    }

    async function resolve(ref) {
        if (typeof ref !== "string" || !ref.trim()) throw new TypeError("[XANADU] A skill-chip reference is required.");
        const db = await open();
        let token = ref;
        if (!ref.startsWith("skill-chip://sha256/")) {
            const head = await requestValue(db.transaction(STORES.heads, "readonly").objectStore(STORES.heads).get(ref));
            if (!head) return null;
            token = head.latestToken;
        }
        const cached = cache.get(token);
        if (cached) return cached;
        const record = await requestValue(db.transaction(STORES.blobs, "readonly").objectStore(STORES.blobs).get(token));
        if (!record || token !== "skill-chip://sha256/" + record.hash ||
            await digest(record.payload) !== record.hash) {
            throw new Error("[XANADU] Skill-chip snapshot is missing or failed integrity verification.");
        }
        const chip = assertChip(record.payload);
        cache.set(token, chip);
        return chip;
    }

    async function instantiate(chipRef, { parentInstanceId = null, state = {}, maxDepth = 8, ancestry = [] } = {}) {
        if (!active) throw new Error("[XANADU] Skill-chip pairing is shut down.");
        if (!Number.isInteger(maxDepth) || maxDepth < 1 || maxDepth > 32) throw new RangeError("[XANADU] Recursive chip depth must be between 1 and 32.");
        const chip = await resolve(chipRef);
        if (!chip) throw new Error("[XANADU] Skill-chip reference could not be resolved: " + chipRef);
        const nextAncestry = [...ancestry, chip.id];
        if (nextAncestry.length > maxDepth) throw new Error("[XANADU] Skill-chip recursive instance depth exceeded.");
        if (ancestry.length && chip.instancePolicy?.allowRecursiveInstances === false) {
            throw new Error("[XANADU] This chip definition does not permit recursive instances.");
        }
        const instance = Object.freeze({
            instanceId: makeInstanceId(),
            chipId: chip.id,
            definitionRef: "skill-chip://" + "sha256/" + await digest(chip),
            parentInstanceId,
            depth: nextAncestry.length - 1,
            state: clone(state),
            createdAt: Date.now()
        });
        instances.set(instance.instanceId, { instance, chip, ancestry: nextAncestry });
        return instance;
    }

    async function instantiateChild(parentInstanceId, childChipRef, options = {}) {
        const parent = instances.get(parentInstanceId);
        if (!parent) throw new Error("[XANADU] Parent chip instance is not active.");
        return instantiate(childChipRef, {
            ...options,
            parentInstanceId,
            maxDepth: Math.min(options.maxDepth || parent.chip.instancePolicy?.maxDepth || 8, 32),
            ancestry: parent.ancestry
        });
    }

    function getInstance(instanceId) {
        const row = instances.get(instanceId);
        return row ? Object.freeze({ ...row.instance, chip: row.chip }) : null;
    }
    function releaseInstance(instanceId, { recursive = false } = {}) {
        const row = instances.get(instanceId);
        if (!row) return false;
        if (recursive) {
            for (const [id, child] of [...instances]) if (child.instance.parentInstanceId === instanceId) releaseInstance(id, { recursive: true });
        }
        instances.delete(instanceId);
        return true;
    }
    async function snapshot(instanceId) {
        const row = instances.get(instanceId);
        if (!row) throw new Error("[XANADU] Cannot snapshot an unknown chip instance.");
        const payload = { schema: "xanadu.skill-chip-instance", version: "1.0.0", instance: row.instance, ancestry: row.ancestry };
        const hash = await digest(payload);
        const token = "skill-chip-instance://sha256/" + hash;
        const db = await open();
        const tx = db.transaction(STORES.blobs, "readwrite");
        const done = transactionDone(tx);
        tx.objectStore(STORES.blobs).put({ token, hash, chipId: row.chip.id, payload, storedAt: Date.now() });
        await done;
        return Object.freeze({ token, hash, instanceId });
    }
    async function restoreInstance(token) {
        const db = await open();
        const record = await requestValue(db.transaction(STORES.blobs, "readonly").objectStore(STORES.blobs).get(token));
        if (!record || await digest(record.payload) !== record.hash) throw new Error("[XANADU] Chip-instance snapshot is missing or corrupt.");
        const data = record.payload;
        if (data?.schema !== "xanadu.skill-chip-instance" || !data.instance?.instanceId) throw new Error("[XANADU] Chip-instance snapshot schema is invalid.");
        const chip = await resolve(data.instance.definitionRef || data.instance.chipId);
        if (!chip) throw new Error("[XANADU] Chip definition required by instance snapshot is unavailable.");
        const ancestry = Array.isArray(data.ancestry) ? data.ancestry : [chip.id];
        if (ancestry.length > (chip.instancePolicy?.maxDepth || 8)) throw new Error("[XANADU] Restored chip instance exceeds its recursive depth policy.");
        instances.set(data.instance.instanceId, { instance: Object.freeze(data.instance), chip, ancestry });
        return data.instance;
    }
    async function flush() { await writeQueue; return getStatus(); }
    function getStatus() {
        return Object.freeze({ version: SKILL_CHIP_PAIRING_VERSION, active, cachedDefinitions: cache.size, liveInstances: instances.size });
    }
    function shutdown() { active = false; cache.clear(); instances.clear(); }
    return Object.freeze({ persist, resolve, instantiate, instantiateChild, getInstance, releaseInstance, snapshot, restoreInstance, flush, getStatus, shutdown });
}

export default createSkillChipPairing;
