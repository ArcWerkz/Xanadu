
"use strict";

const DUNGEON_BUILDER_VERSION = "1.1.0";

const DIRECTIONS = Object.freeze([
    { name: "north", dx: 0, dz: -1 },
    { name: "east", dx: 1, dz: 0 },
    { name: "south", dx: 0, dz: 1 },
    { name: "west", dx: -1, dz: 0 }
]);

function normalizeTile(tile) {
    if (!tile || !Number.isInteger(tile.x) || !Number.isInteger(tile.z)) {
        throw new TypeError(
            "[XANADU] Dungeon Builder requires integer tile coordinates."
        );
    }

    const terrain = typeof tile.terrain === "string" ? tile.terrain : "floor";

    return { x: tile.x, z: tile.z, terrain };
}

function tileKey(x, z) {
    return `${x},${z}`;
}


const MAP_IMAGE_PALETTE = Object.freeze({
    "0,0,0": "black",
    "128,128,128": "corridor",
    "128,80,45": "room",
    "0,0,255": "water",
    "0,255,0": "unlocked",
    "255,0,0": "locked",
    "255,255,0": "yoma"
});

function parseMapImageData(imageData) {
    if (
        !imageData ||
        !Number.isInteger(imageData.width) ||
        !Number.isInteger(imageData.height) ||
        !imageData.data ||
        imageData.width < 9 ||
        imageData.height < 9 ||
        imageData.width % 2 !== 1 ||
        imageData.height % 2 !== 1
    ) {
        throw new TypeError(
            "[XANADU] Dungeon map image must use the v1 odd-dimension pixel format."
        );
    }

    const width = (imageData.width - 1) / 2;
    const height = (imageData.height - 1) / 2;
    const data = imageData.data;

    function colorAt(x, y) {
        const index = (y * imageData.width + x) * 4;
        if (data[index + 3] !== 255) {
            throw new Error(
                "[XANADU] Dungeon map image contains transparent pixels."
            );
        }
        return MAP_IMAGE_PALETTE[
            data[index] + "," + data[index + 1] + "," + data[index + 2]
        ] || null;
    }

    const tiles = [];
    for (let z = 0; z < height; z++) {
        for (let x = 0; x < width; x++) {
            const terrain = colorAt(2 * x + 1, 2 * z + 1);
            if (!terrain) {
                throw new Error(
                    `[XANADU] Unknown terrain color at map cell ${x},${z}.`
                );
            }
            if (terrain !== "black") {
                tiles.push({ x, z, terrain });
            }
        }
    }

    const edges = [];
    function readEdge(px, py, x, z, direction) {
        const marker = colorAt(px, py);
        if (!marker) {
            throw new Error(
                `[XANADU] Unknown edge color at image pixel ${px},${py}.`
            );
        }
        if (marker === "black") return;
        if (marker === "corridor" || marker === "room" || marker === "water") {
            throw new Error(
                `[XANADU] Terrain color used as an edge marker at ${px},${py}.`
            );
        }
        edges.push({ x, z, direction, type: marker });
    }

    // Horizontal edge pixels, including north and south outer boundaries.
    for (let z = 0; z < height; z++) {
        for (let edgeX = 0; edgeX <= width; edgeX++) {
            const x = edgeX === 0 ? 0 : edgeX - 1;
            const direction = edgeX === 0 ? "west" : "east";
            readEdge(2 * edgeX, 2 * z + 1, x, z, direction);
        }
    }

    // Vertical edge pixels, including east/west outer boundaries.
    for (let edgeZ = 0; edgeZ <= height; edgeZ++) {
        for (let x = 0; x < width; x++) {
            const z = edgeZ === 0 ? 0 : edgeZ - 1;
            const direction = edgeZ === 0 ? "north" : "south";
            readEdge(2 * x + 1, 2 * edgeZ, x, z, direction);
        }
    }

    // Reserved corner pixels must remain opaque black.
    for (let z = 0; z <= height; z++) {
        for (let x = 0; x <= width; x++) {
            const corner = colorAt(2 * x, 2 * z);
            if (corner !== "black") {
                throw new Error(
                    "[XANADU] Reserved map-image corner pixels must be opaque black."
                );
            }
        }
    }

    return Object.freeze({
        format: "XANADU_DUNGEON_MAP_V1",
        width,
        height,
        tiles: Object.freeze(tiles),
        edges: Object.freeze(edges)
    });
}

function createDungeonBuilder(options = {}) {
    const state = {
        initialized: true,
        lastPlan: null
    };

    const defaults = {
        tileSize: 1,
        wallHeight: 3,
        wallThickness: 0.18,
        floorThickness: 0.08
    };

    const configuration = Object.freeze({
        ...defaults,
        ...options
    });

    function buildPlan(floorTiles, planOptions = {}) {
        if (!Array.isArray(floorTiles) || floorTiles.length === 0) {
            throw new TypeError(
                "[XANADU] Dungeon Builder requires a nonempty floor tile array."
            );
        }

        const tiles = floorTiles.map(normalizeTile);
        const occupied = new Set();

        for (const tile of tiles) {
            occupied.add(tileKey(tile.x, tile.z));
        }

        if (occupied.size !== tiles.length) {
            throw new Error(
                "[XANADU] Dungeon layout contains duplicate floor tiles."
            );
        }

        const settings = {
            ...configuration,
            ...planOptions
        };

        const floors = [];
        const walls = [];

        for (const tile of tiles) {
            floors.push({
                type: "floor",
                x: tile.x,
                z: tile.z,
                terrain: tile.terrain,
                size: settings.tileSize,
                thickness: settings.floorThickness
            });

            for (const direction of DIRECTIONS) {
                const neighborKey = tileKey(
                    tile.x + direction.dx,
                    tile.z + direction.dz
                );

                if (occupied.has(neighborKey)) {
                    continue;
                }

                let x = tile.x;
                let z = tile.z;

                if (direction.name === "north") {
                    z -= settings.tileSize / 2;
                } else if (direction.name === "south") {
                    z += settings.tileSize / 2;
                } else if (direction.name === "east") {
                    x += settings.tileSize / 2;
                } else if (direction.name === "west") {
                    x -= settings.tileSize / 2;
                }

                walls.push({
                    type: "wall",
                    direction: direction.name,
                    x,
                    z,
                    tileX: tile.x,
                    tileZ: tile.z,
                    width: settings.tileSize,
                    height: settings.wallHeight,
                    thickness: settings.wallThickness
                });
            }
        }

        const plan = {
            version: DUNGEON_BUILDER_VERSION,
            tileSize: settings.tileSize,
            floorCount: floors.length,
            wallCount: walls.length,
            floors,
            walls,
            createdAt: Date.now()
        };

        state.lastPlan = plan;

        return plan;
    }

    function getLastPlan() {
        return state.lastPlan;
    }

    function getStatus() {
        return Object.freeze({
            initialized: state.initialized,
            version: DUNGEON_BUILDER_VERSION,
            hasPlan: Boolean(state.lastPlan),
            floorCount: state.lastPlan?.floorCount || 0,
            wallCount: state.lastPlan?.wallCount || 0
        });
    }

    function shutdown() {
        state.lastPlan = null;
        state.initialized = false;
    }

    return Object.freeze({
        buildPlan,
        parseMapImageData,
        getLastPlan,
        getStatus,
        shutdown
    });
}

const DUNGEON_BUILDER = Object.freeze({
    version: DUNGEON_BUILDER_VERSION,
    create: createDungeonBuilder,
    parseMapImageData
});

export {
    DUNGEON_BUILDER_VERSION,
    DIRECTIONS,
    createDungeonBuilder,
    parseMapImageData,
    DUNGEON_BUILDER
};

export default DUNGEON_BUILDER;
