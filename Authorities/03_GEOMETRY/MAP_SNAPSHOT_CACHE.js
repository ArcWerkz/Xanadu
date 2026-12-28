"use strict";

import { createWorldInstance } from "../01_WORLD/WORLD_INSTANCE.js";

export const MAP_SNAPSHOT_VERSION = "1.1.1";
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
        role: floor.role || "dungeon",
        previewPosition: floor.previewPosition || null,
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

function selectPreviewCamera(floor) {
    const preview = floor.previewPosition;
    if (floor.role !== "previewFloor" || !preview ||
        !Number.isInteger(preview.x) || !Number.isInteger(preview.z) ||
        !Number.isInteger(preview.direction) || preview.direction < 0 || preview.direction > 3) {
        throw new Error("[XANADU] Preview Floor requires a valid authored Preview Player.");
    }
    const tile = (floor.tiles || []).find(item => item.x === preview.x && item.z === preview.z);
    if (!tile) throw new Error("[XANADU] Preview Player must stand on a walkable Preview Floor tile.");
    const directions = [[0, -1], [1, 0], [0, 1], [-1, 0]];
    const [dx, dz] = directions[preview.direction];
    const position = { x: preview.x + 0.5, y: 1.65, z: preview.z + 0.5 };
    const target = { x: position.x + dx * 2, y: 1.55, z: position.z + dz * 2 };
    return { position, target };
}

export async function attachPreviewBossModels(instance, floor) {
    const bossMarkers = (floor?.placements || []).filter(item => item.type === "bossMarker" && item.slot === "center");
    if (!bossMarkers.length) return 0;
    const [{ getYomaModelTemplate }, { getYomaByCategory }] = await Promise.all([
        import("../07_GAMEPLAY/COMBAT/Yoma/YOMA_GENERATOR.js"),
        import("../07_GAMEPLAY/COMBAT/Yoma/YOMA_ROSTER.js")
    ]);
    const candidates = getYomaByCategory("Boss");
    let template = null;
    for (const candidate of candidates) {
        try {
            template = getYomaModelTemplate(candidate.id);
            if (template) break;
        } catch (_) {}
    }
    if (!template) throw new Error("[XANADU] No generated Boss Yōma model is available for the Preview Floor.");
    const root = instance.getWorldRoot();
    for (const marker of [...root.children]) {
        if (marker.name?.startsWith("AUTHORED_BOSSMARKER_")) root.remove(marker);
    }
    for (const placement of bossMarkers) {
        const model = template.clone(true);
        model.traverse(object => {
            if (!object.isMesh) return;
            if (object.geometry) object.geometry = object.geometry.clone();
            if (Array.isArray(object.material)) object.material = object.material.map(material => material.clone());
            else if (object.material) object.material = object.material.clone();
            object.userData.xanaduPreviewOwnedMaterial = true;
        });
        model.name = "PREVIEW_BOSS_" + placement.x + "_" + placement.z;
        model.position.set(placement.x + 0.5, 0, placement.z + 0.5);
        model.updateMatrixWorld(true);
        root.add(model);
    }
    return bossMarkers.length;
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
        const previewFloors = archive.floors.filter(floor => floor?.role === "previewFloor");
        if (previewFloors.length !== 1) {
            results.push({ mapId: dungeonId, status: "failed", error: "XMAP must contain exactly one Preview Floor." });
            continue;
        }
        const floor = previewFloors[0];
        let instance = null;
        try {
            const digest = await fingerprint(floor);
            const key = dungeonId + ":" + floor.id + ":" + MAP_SNAPSHOT_VERSION + ":" + digest;
            const cached = await readRecord(key);
            if (cached?.blob) {
                await pruneMapRecords(dungeonId, key);
                results.push({ mapId: dungeonId, status: "cached" });
                continue;
            }
            for (const previousFloor of archive.floors) {
                if (previousFloor?.id && previousFloor.id !== dungeonId) await pruneMapRecords(previousFloor.id, null);
            }
            await pruneMapRecords(dungeonId, key);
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
            await attachPreviewBossModels(instance, floor);
            const camera = selectPreviewCamera(floor);
            const blob = await instance.renderSnapshot(camera);
            await writeRecord({
                key,
                mapId: dungeonId,
                dungeonId,
                previewFloorId: floor.id,
                snapshotVersion: MAP_SNAPSHOT_VERSION,
                fingerprint: digest,
                width: WIDTH,
                height: HEIGHT,
                generatedAt: Date.now(),
                blob
            });
            results.push({ mapId: dungeonId, status: "generated" });
        } catch (error) {
            results.push({ mapId: dungeonId, status: "failed", error: error?.message || String(error) });
            console.error("[XANADU] XMAP Preview Floor snapshot generation failed:", dungeonId, floor.id, error);
        } finally {
            instance?.shutdown();
        }
    }
    console.info("[XANADU] XMAP Preview Floor snapshots processed.", results);
    return Object.freeze(results);
}

export default Object.freeze({ generateXmapSnapshots, getCachedXmapSnapshot });
