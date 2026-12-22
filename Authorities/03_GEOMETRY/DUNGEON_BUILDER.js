
"use strict";

const DUNGEON_BUILDER_VERSION = "1.0.0";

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

    return { x: tile.x, z: tile.z };
}

function tileKey(x, z) {
    return `${x},${z}`;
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
        getLastPlan,
        getStatus,
        shutdown
    });
}

const DUNGEON_BUILDER = Object.freeze({
    version: DUNGEON_BUILDER_VERSION,
    create: createDungeonBuilder
});

export {
    DUNGEON_BUILDER_VERSION,
    DIRECTIONS,
    createDungeonBuilder,
    DUNGEON_BUILDER
};

export default DUNGEON_BUILDER;
