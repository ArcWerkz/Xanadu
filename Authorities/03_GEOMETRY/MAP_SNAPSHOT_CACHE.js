"use strict";

import { createWorldInstance } from "../01_WORLD/WORLD_INSTANCE.js";

export const MAP_SNAPSHOT_VERSION = "1.0.0";
const DATABASE_NAME = "xanadu-map-snapshots";
const DATABASE_VERSION = 1;
const STORE_NAME = "snapshots";
const WIDTH = 960;
const HEIGHT = 540;

let databasePromise = null;

function openDatabase() {
    if (databasePromise) return databasePromise;
    databasePromise = new Promise((resolve, reject) => {
        if (!globalThis.indexedDB) {
            reject(new Error("[XANADU] Persistent map snapshot storage is unavailable."));
            return;
        }
        const request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION);
        request.onupgradeneeded = () => {
            const database = request.result;
            if (!database.objectStoreNames.contains(STORE_NAME)) {
                const store = database.createObjectStore(STORE_NAME, { keyPath: "key" });
                store.createIndex("mapId", "mapId", { unique: false });
            }
        };
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error || new Error("[XANADU] Map snapshot database could not be opened."));
        request.onblocked = () => reject(new Error("[XANADU] Map snapshot database upgrade is blocked by another tab."));
    }).catch(error => {
        databasePromise = null;
        throw error;
    });
    return databasePromise;
}

function stableMapPayload(floor) {
    return JSON.stringify({
        snapshotVersion: MAP_SNAPSHOT_VERSION,
        id: floor.id,
        width: floor.width,
        height: floor.height,
        tiles: floor.tiles,
        edges: floor.edges,
        voids: floor.voids || [],
        placements: floor.placements || [],
        walls: floor.walls || [],
        startPosition: floor.startPosition || null,
        transitions: floor.transitions || [],
        wallHeight: floor.wallHeight ?? 3,
        voidSettings: floor.voidSettings || null,
        architecturalProfile: floor.architecturalProfile || null
    });
}

async function fingerprint(floor) {
    const payload = stableMapPayload(floor);
    const bytes = new TextEncoder().encode(payload);
    if (globalThis.crypto?.subtle) {
        const digest = await crypto.subtle.digest("SHA-256", bytes);
        return [...new Uint8Array(digest)].map(value => value.toString(16).padStart(2, "0")).join("");
    }
    let a = 0x811c9dc5, b = 0x9e3779b9;
    for (const value of bytes) {
        a = Math.imul(a ^ value, 0x01000193);
        b = Math.imul(b ^ value, 0x85ebca6b);
    }
    return "fallback-" + (a >>> 0).toString(16) + (b >>> 0).toString(16);
}

function selectRoomCamera(floor) {
    const roomTiles = (floor.tiles || []).filter(tile =>
        ["room", "startRoom", "safeRoom"].includes(tile.terrain)
    );
    const sourceTiles = roomTiles.length ? roomTiles : (floor.tiles || []);
    const byKey = new Map(sourceTiles.map(tile => [tile.x + "," + tile.z, tile]));
    const visited = new Set();
    const components = [];
    for (const tile of sourceTiles) {
        const key = tile.x + "," + tile.z;
        if (visited.has(key)) continue;
        const queue = [tile], component = [];
        visited.add(key);
        while (queue.length) {
            const current = queue.shift();
            component.push(current);
            for (const [dx, dz] of [[0,-1],[1,0],[0,1],[-1,0]]) {
                const nextKey = (current.x + dx) + "," + (current.z + dz);
                const next = byKey.get(nextKey);
                if (next && !visited.has(nextKey)) {
                    visited.add(nextKey);
                    queue.push(next);
                }
            }
        }
        components.push(component);
    }
    components.sort((a, b) => b.length - a.length);
    const room = components[0] || sourceTiles;
    if (!room.length) throw new Error("[XANADU] XMAP floor has no renderable room tiles.");
    const centerX = room.reduce((sum, tile) => sum + tile.x + 0.5, 0) / room.length;
    const centerZ = room.reduce((sum, tile) => sum + tile.z + 0.5, 0) / room.length;
    const south = Math.max(...room.map(tile => tile.z));
    const cameraTile = room
        .filter(tile => tile.z === south)
        .sort((a, b) => Math.abs(a.x + 0.5 - centerX) - Math.abs(b.x + 0.5 - centerX))[0];
    const position = { x: cameraTile.x + 0.5, y: 1.65, z: cameraTile.z + 0.5 };
    let target = { x: centerX, y: 1.55, z: centerZ };
    if (Math.hypot(target.x - position.x, target.z - position.z) < 0.75) {
        target = { x: position.x, y: 1.55, z: position.z - 2 };
    }
    return { position, target, roomTileCount: room.length };
}

async function readRecord(key) {
    const database = await openDatabase();
    return new Promise((resolve, reject) => {
        const request = database.transaction(STORE_NAME, "readonly").objectStore(STORE_NAME).get(key);
        request.onsuccess = () => resolve(request.result || null);
        request.onerror = () => reject(request.error || new Error("[XANADU] Cached map snapshot could not be read."));
    });
}

async function recordsForMap(mapId) {
    const database = await openDatabase();
    return new Promise((resolve, reject) => {
        const request = database.transaction(STORE_NAME, "readonly").objectStore(STORE_NAME).index("mapId").getAll(mapId);
        request.onsuccess = () => resolve(request.result || []);
        request.onerror = () => reject(request.error || new Error("[XANADU] Map snapshot index could not be read."));
    });
}

async function pruneMapRecords(mapId, keepKey) {
    const records = await recordsForMap(mapId);
    const staleKeys = records.filter(item => item.key !== keepKey).map(item => item.key);
    if (!staleKeys.length) return;
    const database = await openDatabase();
    await new Promise((resolve, reject) => {
        const transaction = database.transaction(STORE_NAME, "readwrite");
        const store = transaction.objectStore(STORE_NAME);
        staleKeys.forEach(key => store.delete(key));
        transaction.oncomplete = resolve;
        transaction.onerror = () => reject(transaction.error || new Error("[XANADU] Stale map snapshots could not be removed."));
    });
}

async function writeRecord(record) {
    const database = await openDatabase();
    await new Promise((resolve, reject) => {
        const transaction = database.transaction(STORE_NAME, "readwrite");
        transaction.objectStore(STORE_NAME).put(record);
        transaction.oncomplete = resolve;
        transaction.onerror = () => reject(transaction.error || new Error("[XANADU] Map snapshot could not be stored."));
        transaction.onabort = () => reject(transaction.error || new Error("[XANADU] Map snapshot storage was aborted."));
    });
    await pruneMapRecords(record.mapId, record.key);
}

export async function getCachedXmapSnapshot(mapId) {
    if (typeof mapId !== "string" || !mapId) return null;
    const database = await openDatabase();
    const records = await new Promise((resolve, reject) => {
        const request = database.transaction(STORE_NAME, "readonly").objectStore(STORE_NAME).index("mapId").getAll(mapId);
        request.onsuccess = () => resolve(request.result || []);
        request.onerror = () => reject(request.error);
    });
    records.sort((a, b) => (b.generatedAt || 0) - (a.generatedAt || 0));
    return records[0]?.blob || null;
}

async function applySnapshotMaterials(instance, materialAuthority) {
    if (!materialAuthority ||
        typeof materialAuthority.loadMaterial !== "function" ||
        typeof materialAuthority.applyMaterial !== "function") {
        throw new Error("[XANADU] Snapshot rendering requires the active Material Authority.");
    }
    const targets = instance.getMaterialTargets();
    for (const materialId of ["MAT-FLOOR-001", "MAT-FLOOR-START-001", "MAT-WALL-001", "MAT-PILLAR-001"]) {
        const meshes = targets?.[materialId];
        if (!Array.isArray(meshes)) throw new Error("[XANADU] Snapshot material targets are unavailable for " + materialId + ".");
        if (!meshes.length) continue;
        await materialAuthority.loadMaterial(materialId);
        for (const mesh of meshes) {
            if (mesh) await materialAuthority.applyMaterial(mesh, materialId);
        }
    }
}

export async function generateXmapSnapshots(archives, materialAuthority = null) {
    if (!(archives instanceof Map)) throw new TypeError("[XANADU] XMAP snapshot generation requires the decoded archive registry.");
    if (globalThis.navigator?.storage?.persist) {
        try {
            const persisted = await navigator.storage.persist();
            if (!persisted) console.warn("[XANADU] Browser storage is not marked persistent; snapshots remain in IndexedDB but may be cleared by browser storage management.");
        } catch (error) {
            console.warn("[XANADU] Persistent browser storage could not be requested:", error);
        }
    }
    const results = [];
    for (const [dungeonId, archive] of archives) {
        if (!archive || archive.id !== dungeonId || !Array.isArray(archive.floors)) continue;
        for (const floor of archive.floors) {
            let instance = null;
            try {
                const digest = await fingerprint(floor);
                const key = dungeonId + ":" + floor.id + ":" + MAP_SNAPSHOT_VERSION + ":" + digest;
                const cached = await readRecord(key);
                if (cached?.blob) {
                    results.push({ mapId: floor.id, status: "cached" });
                    continue;
                }
                // Remove obsolete captures before rendering so a failed refresh
                // can never make the selector display a snapshot of old map data.
                await pruneMapRecords(floor.id, key);
                const canvas = document.createElement("canvas");
                canvas.width = WIDTH;
                canvas.height = HEIGHT;
                instance = createWorldInstance({
                    canvas,
                    mapData: floor,
                    previewOnly: true,
                    previewWidth: WIDTH,
                    previewHeight: HEIGHT
                });
                await applySnapshotMaterials(instance, materialAuthority);
                const camera = selectRoomCamera(floor);
                const blob = await instance.renderSnapshot(camera);
                await writeRecord({
                    key,
                    mapId: floor.id,
                    dungeonId,
                    snapshotVersion: MAP_SNAPSHOT_VERSION,
                    fingerprint: digest,
                    width: WIDTH,
                    height: HEIGHT,
                    roomTileCount: camera.roomTileCount,
                    generatedAt: Date.now(),
                    blob
                });
                results.push({ mapId: floor.id, status: "generated" });
            } catch (error) {
                results.push({ mapId: floor.id, status: "failed", error: error?.message || String(error) });
                console.error("[XANADU] XMAP room snapshot generation failed:", dungeonId, floor.id, error);
            } finally {
                instance?.shutdown();
            }
        }
    }
    console.info("[XANADU] XMAP room snapshots processed.", results);
    return Object.freeze(results);
}

export default Object.freeze({ generateXmapSnapshots, getCachedXmapSnapshot });
