
"use strict";

import DUNGEON_BUILDER from "./DUNGEON_BUILDER.js";
import ARCHITECTURE from "./ARCHITECTURE.js";
import MATERIAL_AUTHORITY from "./04_MATERIAL/MATERIAL_AUTHORITY.js";
import {
    createMaterialResources,
    getStatus as getMaterialResourceStatus
} from "./04_MATERIAL/MATERIAL_RESOURCES.js";

const AUTHORITY_ID = "GEOMETRY";
const AUTHORITY_VERSION = "1.6.11";

const state = {
    status: "uninitialized",
    spatial: null,
    world: null,
    builder: null,
    architecture: null,
    materialAuthority: null,
    materialBlobs: null,
    error: null
};

function initialize(context = {}) {
    if (
        state.status === "initialized" ||
        state.status === "started"
    ) {
        return getSystems();
    }

    if (state.status === "failed") {
        throw state.error;
    }

    try {
        if (typeof context.getAuthority !== "function") {
            throw new Error(
                "[XANADU] Geometry requires runtime authority access."
            );
        }

        const spatial = context.getAuthority("spatial");

        if (!spatial) {
            throw new Error(
                "[XANADU] Spatial Authority is unavailable."
            );
        }

        if (typeof spatial.getWorld !== "function") {
            throw new Error(
                "[XANADU] Spatial Authority does not expose its World."
            );
        }

        const world = spatial.getWorld();

        if (!world || !world.scene) {
            throw new Error(
                "[XANADU] Geometry could not access the world scene."
            );
        }

        state.spatial = spatial;
        state.world = world;

        // Initialize geometry systems.
        state.builder = DUNGEON_BUILDER.create();

        state.architecture = ARCHITECTURE.create(
            world.scene,
            {
                includeFloors: false
            }
        );

        // Create the session's material image resources.
        // Resource containers are populated before Material Authority
        // initializes and locks its inputs.
        state.materialBlobs = createMaterialResources();

        // Initialize Material Authority with the World and
        // the material image resource containers.
        state.materialAuthority = MATERIAL_AUTHORITY.create();

        state.materialAuthority.initialize({
            world: state.world,
            materialBlobs: state.materialBlobs
        });

        state.materialAuthority.start();

        state.status = "initialized";
        state.error = null;

        console.info(
            "[XANADU] Geometry Authority initialized.",
            {
                world: true,
                dungeonBuilder: true,
                architecture: true,
                materialAuthority: true,
                materialResources: getMaterialResourceStatus(
                    state.materialBlobs
                )
            }
        );

        return getSystems();

    } catch (error) {
        state.status = "failed";
        state.error = error;

        if (state.materialAuthority) {
            try {
                state.materialAuthority.shutdown();
            } catch (shutdownError) {
                console.error(
                    "[XANADU] Material Authority cleanup failed:",
                    shutdownError
                );
            }
        }

        if (state.architecture) {
            try {
                state.architecture.shutdown();
            } catch (shutdownError) {
                console.error(
                    "[XANADU] Architecture cleanup failed:",
                    shutdownError
                );
            }
        }

        if (state.builder) {
            try {
                state.builder.shutdown();
            } catch (shutdownError) {
                console.error(
                    "[XANADU] Dungeon Builder cleanup failed:",
                    shutdownError
                );
            }
        }

        state.spatial = null;
        state.world = null;
        state.builder = null;
        state.architecture = null;
        state.materialAuthority = null;
        state.materialBlobs = null;

        throw error;
    }
}

function start() {
    if (state.status !== "initialized") {
        throw new Error(
            "[XANADU] Geometry Authority must be initialized before starting."
        );
    }

    state.status = "started";

    console.info("[XANADU] Geometry Authority started.");

    return getSystems();
}

function rebindWorld(world) {
    if (state.status !== "started") {
        throw new Error("[XANADU] Geometry world rebinding requires a started Geometry Authority.");
    }
    if (!world || !world.scene || typeof world.scene.add !== "function") {
        throw new TypeError("[XANADU] Geometry received an invalid replacement World Instance.");
    }

    let nextArchitecture = null;
    let nextMaterialAuthority = null;
    let nextMaterialBlobs = null;

    try {
        nextArchitecture = ARCHITECTURE.create(world.scene, {
            includeFloors: false
        });
        nextMaterialBlobs = createMaterialResources();
        nextMaterialAuthority = MATERIAL_AUTHORITY.create();
        nextMaterialAuthority.initialize({
            world,
            materialBlobs: nextMaterialBlobs
        });
        nextMaterialAuthority.start();
    } catch (error) {
        nextMaterialAuthority?.shutdown();
        nextArchitecture?.shutdown();
        throw error;
    }

    const previousArchitecture = state.architecture;
    const previousMaterialAuthority = state.materialAuthority;

    state.world = world;
    state.architecture = nextArchitecture;
    state.materialBlobs = nextMaterialBlobs;
    state.materialAuthority = nextMaterialAuthority;

    previousMaterialAuthority?.shutdown();
    previousArchitecture?.shutdown();

    console.info("[XANADU] Geometry systems rebound to replacement World Instance.");
    return getSystems();
}

function buildPlan(floorTiles, options = {}) {
    if (!state.builder) {
        throw new Error(
            "[XANADU] Geometry Builder is unavailable."
        );
    }

    return state.builder.buildPlan(
        floorTiles,
        options
    );
}

function build(floorTiles, options = {}) {
    if (!state.builder || !state.architecture) {
        throw new Error(
            "[XANADU] Geometry systems are unavailable."
        );
    }

    const plan = state.builder.buildPlan(
        floorTiles,
        options
    );

    const result = state.architecture.build(
        plan,
        options
    );

    return Object.freeze({
        plan,
        ...result
    });
}


async function loadMap(mapId, options = {}) {
    if (typeof mapId !== "string" || !/^[A-Za-z0-9_-]+$/.test(mapId)) {
        throw new TypeError("[XANADU] Map ID may contain only letters, numbers, underscores, and hyphens.");
    }
    if (!state.builder) {
        throw new Error("[XANADU] Geometry Builder is unavailable.");
    }

    const mapsBase = options.mapSourceBase
        ? new URL(options.mapSourceBase.endsWith("/") ? options.mapSourceBase : options.mapSourceBase + "/")
        : new URL("./MAPS/", import.meta.url);
    const mapUrl = new URL(`${mapId}.bmp`, mapsBase);
    const response = await fetch(mapUrl);
    if (!response.ok) {
        throw new Error(`[XANADU] Map "${mapId}" could not be loaded (HTTP ${response.status}).`);
    }

    const mapData = state.builder.parseMapBitmap(await response.arrayBuffer());
    const sidecarFormat = options.sidecarFormat || "auto";
    if (!["auto", "mapdata", "objects"].includes(sidecarFormat)) {
        throw new TypeError("[XANADU] Map sidecar format must be auto, mapdata, or objects.");
    }
    const mapdataUrl = new URL(`${mapId}.mapdata`, mapsBase);
    const mapdataResponse = sidecarFormat === "objects"
        ? { ok: false, status: 404 }
        : await fetch(mapdataUrl);
    const objectUrl = new URL(`${mapId}.objects.json`, mapsBase);
    const objectResponse = mapdataResponse.ok ? null : await fetch(objectUrl);
    if (sidecarFormat === "mapdata" && !mapdataResponse.ok) {
        throw new Error(`[XANADU] Manifest requires mapdata sidecar for "${mapId}", but it could not be loaded (HTTP ${mapdataResponse.status}).`);
    }
    if (sidecarFormat === "objects" && !objectResponse.ok) {
        throw new Error(`[XANADU] Manifest requires JSON sidecar for "${mapId}", but it could not be loaded (HTTP ${objectResponse.status}).`);
    }
    let placements = Object.freeze([]);
    let walls = Object.freeze([]);
    let startPosition = null;
    let transitions = Object.freeze([]);
    let voidSettings = Object.freeze({ voidDepth: 2, voidEdgeThickness: 0.04, voidMaterial: "black" });
    let wallHeight = 3;
    if (mapdataResponse.ok) {
        const parsed = state.builder.parseMapDataText(await mapdataResponse.text(), mapData.tiles);
        placements = parsed.placements;
        walls = parsed.walls || Object.freeze([]);
        startPosition = parsed.startPosition;
        transitions = parsed.transitions;
        voidSettings = parsed.voidSettings || voidSettings;
        wallHeight = parsed.wallHeight ?? wallHeight;
    } else if (mapdataResponse.status !== 404) {
        throw new Error(`[XANADU] Map data for "${mapId}" could not be loaded (HTTP ${mapdataResponse.status}).`);
    } else if (objectResponse?.ok) {
        const objectData = state.builder.parseMapObjectData(
            await objectResponse.json(),
            mapData.width,
            mapData.height,
            mapData.tiles
        );
        placements = objectData.placements;
        walls = objectData.walls || Object.freeze([]);
        startPosition = objectData.startPosition;
        transitions = objectData.transitions || Object.freeze([]);
        voidSettings = objectData.voidSettings || voidSettings;
        wallHeight = objectData.wallHeight ?? wallHeight;
    } else if (objectResponse && objectResponse.status !== 404) {
        throw new Error(`[XANADU] Map object data for "${mapId}" could not be loaded (HTTP ${objectResponse.status}).`);
    }
    return Object.freeze({
        ...mapData,
        placements,
        walls,
        startPosition,
        transitions,
        voidSettings,
        wallHeight,
        id: mapId,
        source: mapUrl.href,
        objectSource: objectResponse?.ok ? objectUrl.href : null,
        mapdataSource: mapdataResponse.ok ? mapdataUrl.href : null
    });
}

async function loadDungeon(dungeonId, options = {}) {
    if (typeof dungeonId !== "string" || !/^[A-Za-z0-9_-]+$/.test(dungeonId)) {
        throw new TypeError("[XANADU] Dungeon ID may contain only letters, numbers, underscores, and hyphens.");
    }
    if (!state.builder) {
        throw new Error("[XANADU] Geometry Builder is unavailable.");
    }

    const mapsBase = options.mapSourceBase
        ? new URL(options.mapSourceBase.endsWith("/") ? options.mapSourceBase : options.mapSourceBase + "/")
        : new URL("./MAPS/", import.meta.url);
    let manifest, discoveredArchive = options.xmapArchive || null;
    let archiveUrl = new URL(`${dungeonId}.xmap`, mapsBase);
    if (discoveredArchive) {
        if (discoveredArchive.id !== dungeonId) throw new Error("[XANADU] Registered XMAP archive ID does not match the requested dungeon ID.");
        manifest = Object.freeze({ id: discoveredArchive.id, floorCount: discoveredArchive.floorCount, xmap: dungeonId + ".xmap" });
    } else {
        const directArchiveResponse = await fetch(archiveUrl);
        if (directArchiveResponse.ok) {
            discoveredArchive = await state.builder.parseXmapBuffer(await directArchiveResponse.arrayBuffer());
            if (discoveredArchive.id !== dungeonId) throw new Error("[XANADU] XMAP archive ID does not match its filename.");
            manifest = Object.freeze({ id: discoveredArchive.id, floorCount: discoveredArchive.floorCount, xmap: dungeonId + ".xmap" });
        } else if (directArchiveResponse.status === 404) {
            const manifestUrl = new URL(`${dungeonId}.dungeon`, mapsBase);
            const response = await fetch(manifestUrl);
            if (!response.ok) throw new Error(`[XANADU] Dungeon "${dungeonId}" could not be loaded from the configured map source (HTTP ${response.status}).`);
            manifest = state.builder.parseDungeonManifestText(await response.text());
            if (manifest.id !== dungeonId) throw new Error("[XANADU] Dungeon manifest ID does not match its filename.");
        } else {
            throw new Error(`[XANADU] XMAP archive "${dungeonId}" could not be loaded from the configured map source (HTTP ${directArchiveResponse.status}).`);
        }
    }
    const manifestUrl = new URL(`${dungeonId}.dungeon`, mapsBase);

    if (manifest.xmap) {
        archiveUrl = new URL(manifest.xmap, mapsBase);
        const archive = discoveredArchive || await (async () => {
            const archiveResponse = await fetch(archiveUrl);
            if (!archiveResponse.ok) throw new Error(`[XANADU] XMAP archive "${manifest.xmap}" could not be loaded (HTTP ${archiveResponse.status}).`);
            return state.builder.parseXmapBuffer(await archiveResponse.arrayBuffer());
        })();
        if (archive.id !== manifest.id || archive.floorCount !== manifest.floorCount) {
            throw new Error("[XANADU] XMAP archive identity or floor count does not match its manifest.");
        }
        const archiveFloors = archive.floors.map((floor, index) => Object.freeze({
            ...floor, dungeonId: manifest.id, floorIndex: index, floorCount: manifest.floorCount,
            source: archiveUrl.href, objectSource: null, mapdataSource: archiveUrl.href
        }));
        const validation = state.builder.validateDungeonFloorTransitions(
            archiveFloors.map((floor, index) => ({ index, transitions: floor.transitions }))
        );
        if (validation.generatedCounterparts.length) {
            const generatedByFloor = new Map();
            for (const counterpart of validation.generatedCounterparts) {
                if (!generatedByFloor.has(counterpart.floor)) generatedByFloor.set(counterpart.floor, []);
                const existingIds = new Set(archiveFloors[counterpart.floor].transitions.map(item => item.id));
                let id = "generated-" + counterpart.generatedFrom + "-" + counterpart.kind;
                let suffix = 1;
                while (existingIds.has(id)) id = "generated-" + counterpart.generatedFrom + "-" + counterpart.kind + "-" + suffix++;
                generatedByFloor.get(counterpart.floor).push(Object.freeze({
                    id, kind: counterpart.kind, x: counterpart.x, z: counterpart.z,
                    facing: counterpart.facing, x2: null, z2: null, destination: null,
                    generatedFrom: counterpart.generatedFrom
                }));
            }
            const completed = archiveFloors.map((floor, index) => {
                const generated = generatedByFloor.get(index) || [];
                return generated.length ? Object.freeze({ ...floor, transitions: Object.freeze([...floor.transitions, ...generated]) }) : floor;
            });
            return Object.freeze({
                manifest, architecturalProfile: archive.architecturalProfile, floors: Object.freeze(completed), source: discoveredArchive ? archiveUrl.href : manifestUrl.href,
                archiveSource: archiveUrl.href, generatedStairCounterparts: validation.generatedCounterparts.length
            });
        }
        return Object.freeze({
            manifest, architecturalProfile: archive.architecturalProfile, floors: Object.freeze(archiveFloors), source: discoveredArchive ? archiveUrl.href : manifestUrl.href,
            archiveSource: archiveUrl.href, generatedStairCounterparts: 0
        });
    }

    let floors = await Promise.all(manifest.floors.map(async floor => {
        const map = await loadMap(floor.mapId, {
            sidecarFormat: floor.sidecarFormat,
            mapSourceBase: mapsBase.href
        });
        return Object.freeze({
            ...map,
            dungeonId: manifest.id,
            floorIndex: floor.index,
            floorCount: manifest.floorCount
        });
    }));

    const architecturalProfile = Object.freeze({ wallHeight: floors[0]?.wallHeight ?? 3 });
    floors = floors.map(floor => Object.freeze({ ...floor, role: floor.role || "dungeon", instanceMode: floor.instanceMode || "shared", architecturalProfile }));
    const validation = state.builder.validateDungeonFloorTransitions(
        floors.map((floor, index) => ({
            index,
            transitions: floor.transitions
        }))
    );
    if (validation.generatedCounterparts.length) {
        const generatedByFloor = new Map();
        for (const counterpart of validation.generatedCounterparts) {
            if (!generatedByFloor.has(counterpart.floor)) {
                generatedByFloor.set(counterpart.floor, []);
            }
            const existingIds = new Set(floors[counterpart.floor].transitions.map(item => item.id));
            let id = "generated-" + counterpart.generatedFrom + "-" + counterpart.kind;
            let suffix = 1;
            while (existingIds.has(id)) {
                id = "generated-" + counterpart.generatedFrom + "-" + counterpart.kind + "-" + suffix++;
            }
            generatedByFloor.get(counterpart.floor).push(Object.freeze({
                id,
                kind: counterpart.kind,
                x: counterpart.x,
                z: counterpart.z,
                facing: counterpart.facing,
                x2: null,
                z2: null,
                destination: null,
                generatedFrom: counterpart.generatedFrom
            }));
        }
        floors = floors.map((floor, index) => {
            const generated = generatedByFloor.get(index) || [];
            return generated.length
                ? Object.freeze({
                    ...floor,
                    transitions: Object.freeze([...floor.transitions, ...generated])
                })
                : floor;
        });
    }

    return Object.freeze({
        manifest,
        architecturalProfile,
        floors: Object.freeze(floors),
        source: manifestUrl.href,
        generatedStairCounterparts: validation.generatedCounterparts.length
    });
}

async function buildDungeonFloor(dungeonId, floorIndex, options = {}) {
    if (!Number.isInteger(floorIndex) || floorIndex < 0) {
        throw new RangeError("[XANADU] Dungeon floor index must be a non-negative integer.");
    }
    if (!state.builder || !state.architecture) {
        throw new Error("[XANADU] Geometry systems are unavailable.");
    }

    const dungeon = await loadDungeon(dungeonId);
    const floor = dungeon.floors[floorIndex];
    if (!floor) {
        throw new RangeError("[XANADU] Dungeon floor index is outside the loaded dungeon.");
    }

    const buildOptions = {
        ...floor.voidSettings,
        wallHeight: floor.wallHeight ?? floor.architecturalProfile?.wallHeight ?? dungeon.architecturalProfile?.wallHeight ?? 3,
        ...options
    };
    const plan = state.builder.buildMapPlan(floor, buildOptions);
    const result = state.architecture.build(plan, buildOptions);

    for (const warning of plan.warnings || []) {
        console.warn(
            `[XANADU] Dungeon "${dungeonId}" floor ${floorIndex + 1} soft warning: ${warning.message}`,
            warning
        );
    }

    return Object.freeze({
        dungeon,
        map: floor,
        instanceMode: floor.instanceMode || "shared",
        role: floor.role || "dungeon",
        architecturalProfile: dungeon.architecturalProfile || floor.architecturalProfile,
        plan,
        warnings: plan.warnings || Object.freeze([]),
        ...result
    });
}

async function buildMap(mapId, options = {}) {
    if (!state.builder || !state.architecture) {
        throw new Error("[XANADU] Geometry systems are unavailable.");
    }

    const mapData = await loadMap(mapId);
    const buildOptions = { ...mapData.voidSettings, wallHeight: mapData.wallHeight ?? 3, ...options };
    const plan = state.builder.buildMapPlan(mapData, buildOptions);
    const result = state.architecture.build(plan, buildOptions);

    for (const warning of plan.warnings || []) {
        console.warn(
            `[XANADU] Map "${mapId}" soft warning: ${warning.message}`,
            warning
        );
    }

    return Object.freeze({
        map: mapData,
        plan,
        warnings: plan.warnings || Object.freeze([]),
        ...result
    });
}

function getSystems() {
    return Object.freeze({
        spatial: state.spatial,
        world: state.world,
        builder: state.builder,
        architecture: state.architecture,
        materialAuthority: state.materialAuthority,
        materialBlobs: state.materialBlobs
    });
}

function getBuilder() {
    return state.builder;
}

function getArchitecture() {
    return state.architecture;
}

function getMaterialAuthority() {
    return state.materialAuthority;
}

function getMaterialResources() {
    return state.materialBlobs;
}

function getStatus() {
    return Object.freeze({
        id: AUTHORITY_ID,
        version: AUTHORITY_VERSION,
        status: state.status,
        ready:
            state.status === "initialized" ||
            state.status === "started",
        error: state.error
            ? state.error.message
            : null,
        builder: state.builder
            ? state.builder.getStatus()
            : null,
        architecture: state.architecture
            ? state.architecture.getStatus()
            : null,
        materialAuthority: state.materialAuthority
            ? state.materialAuthority.getStatus()
            : null,
        materialResources: state.materialBlobs
            ? getMaterialResourceStatus(state.materialBlobs)
            : null
    });
}

function shutdown() {
    if (state.materialAuthority) {
        state.materialAuthority.shutdown();
    }

    if (state.architecture) {
        state.architecture.shutdown();
    }

    if (state.builder) {
        state.builder.shutdown();
    }

    state.spatial = null;
    state.world = null;
    state.builder = null;
    state.architecture = null;
    state.materialAuthority = null;
    state.materialBlobs = null;
    state.error = null;
    state.status = "uninitialized";

    console.info("[XANADU] Geometry Authority shut down.");
}

const GEOMETRY_AUTHORITY = Object.freeze({
    id: AUTHORITY_ID,
    version: AUTHORITY_VERSION,
    initialize,
    start,
    rebindWorld,
    buildPlan,
    build,
    loadMap,
    loadDungeon,
    buildMap,
    buildDungeonFloor,
    getSystems,
    getBuilder,
    getArchitecture,
    getMaterialAuthority,
    getMaterialResources,
    getStatus,
    shutdown
});

export {
    AUTHORITY_ID,
    AUTHORITY_VERSION,
    initialize,
    start,
    rebindWorld,
    buildPlan,
    build,
    loadMap,
    loadDungeon,
    buildMap,
    buildDungeonFloor,
    getSystems,
    getBuilder,
    getArchitecture,
    getMaterialAuthority,
    getMaterialResources,
    getStatus,
    shutdown,
    GEOMETRY_AUTHORITY
};

export default GEOMETRY_AUTHORITY;
