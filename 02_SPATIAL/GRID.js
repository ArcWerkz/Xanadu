
/**
 * XANADU — GRID AUTHORITY MODULE
 * File: AUTHORITIES/02_SPATIAL/GRID.js
 *
 * Responsibilities:
 * - Establish the one-unit tile coordinate model.
 * - Provide coordinate validation and normalization.
 * - Provide tile keys and cardinal adjacency helpers.
 * - Query the existing world's walkability.
 *
 * This module does not:
 * - Generate or store a second floor map.
 * - Move the player.
 * - Handle keyboard input.
 * - Create geometry or render anything.
 */

export const GRID_TILE_SIZE = 1;

export const CARDINAL_DIRECTIONS = Object.freeze({
    NORTH: "north",
    EAST: "east",
    SOUTH: "south",
    WEST: "west"
});

export const CARDINAL_VECTORS = Object.freeze({
    north: Object.freeze({ x: 0, z: -1 }),
    east: Object.freeze({ x: 1, z: 0 }),
    south: Object.freeze({ x: 0, z: 1 }),
    west: Object.freeze({ x: -1, z: 0 })
});

const DEFAULT_COORDINATE_TOLERANCE = 0.000001;

function isFiniteNumber(value) {
    return typeof value === "number" && Number.isFinite(value);
}

function assertCoordinate(x, z) {
    if (!isFiniteNumber(x) || !isFiniteNumber(z)) {
        throw new TypeError(
            "Grid coordinates must be finite numbers."
        );
    }
}

function normalizeInteger(value, tolerance) {
    const rounded = Math.round(value);

    if (Math.abs(value - rounded) > tolerance) {
        return null;
    }

    return rounded;
}

/**
 * Creates a grid utility instance bound to an existing world.
 *
 * The world must expose:
 *     isWalkable(x, z)
 *
 * The world remains the sole source of floor/walkability data.
 */
export function createGrid(world, options = {}) {
    if (!world || typeof world.isWalkable !== "function") {
        throw new TypeError(
            "GRID requires a world exposing isWalkable(x, z)."
        );
    }

    const tileSize = options.tileSize ?? GRID_TILE_SIZE;
    const tolerance =
        options.coordinateTolerance ??
        DEFAULT_COORDINATE_TOLERANCE;

    if (!isFiniteNumber(tileSize) || tileSize <= 0) {
        throw new TypeError(
            "Grid tileSize must be a positive finite number."
        );
    }

    if (!isFiniteNumber(tolerance) || tolerance < 0) {
        throw new TypeError(
            "Grid coordinateTolerance must be a non-negative finite number."
        );
    }

    let active = true;

    function ensureActive() {
        if (!active) {
            throw new Error("GRID has been shut down.");
        }
    }

    /**
     * Converts world-space coordinates to integer tile coordinates.
     *
     * Returns null when either coordinate does not fall on a tile center.
     */
    function toTile(x, z) {
        ensureActive();
        assertCoordinate(x, z);

        const tileX = normalizeInteger(x / tileSize, tolerance);
        const tileZ = normalizeInteger(z / tileSize, tolerance);

        if (tileX === null || tileZ === null) {
            return null;
        }

        return Object.freeze({
            x: tileX,
            z: tileZ
        });
    }

    /**
     * Converts integer tile coordinates to world-space coordinates.
     */
    function toWorld(tileX, tileZ) {
        ensureActive();
        assertCoordinate(tileX, tileZ);

        if (!Number.isInteger(tileX) || !Number.isInteger(tileZ)) {
            throw new TypeError(
                "Tile coordinates must be integers."
            );
        }

        return Object.freeze({
            x: tileX * tileSize,
            z: tileZ * tileSize
        });
    }

    /**
     * Tests whether coordinates represent a valid tile center.
     */
    function isTileCoordinate(x, z) {
        ensureActive();

        if (!isFiniteNumber(x) || !isFiniteNumber(z)) {
            return false;
        }

        return (
            normalizeInteger(x / tileSize, tolerance) !== null &&
            normalizeInteger(z / tileSize, tolerance) !== null
        );
    }

    /**
     * Produces a stable key for a tile.
     */
    function getTileKey(x, z) {
        ensureActive();
        assertCoordinate(x, z);

        const tile = toTile(x, z);

        if (!tile) {
            throw new RangeError(
                "Cannot create a tile key from fractional coordinates."
            );
        }

        return `${tile.x},${tile.z}`;
    }

    /**
     * Parses a tile key.
     */
    function parseTileKey(key) {
        ensureActive();

        if (typeof key !== "string") {
            return null;
        }

        const match = /^(-?\d+),(-?\d+)$/.exec(key);

        if (!match) {
            return null;
        }

        return Object.freeze({
            x: Number(match[1]),
            z: Number(match[2])
        });
    }

    /**
     * Returns the Manhattan distance between two tiles.
     */
    function getDistance(a, b) {
        ensureActive();

        if (!a || !b) {
            throw new TypeError(
                "Distance calculation requires two tile coordinates."
            );
        }

        assertCoordinate(a.x, a.z);
        assertCoordinate(b.x, b.z);

        return (
            Math.abs(a.x - b.x) +
            Math.abs(a.z - b.z)
        );
    }

    /**
     * Returns true when two tiles share an edge.
     * Diagonal adjacency is not accepted.
     */
    function areAdjacent(a, b) {
        ensureActive();

        if (!a || !b) {
            return false;
        }

        return getDistance(a, b) === 1;
    }

    /**
     * Returns the neighboring tile in a named cardinal direction.
     */
    function getNeighbor(tile, direction) {
        ensureActive();

        if (!tile || !isFiniteNumber(tile.x) || !isFiniteNumber(tile.z)) {
            throw new TypeError(
                "getNeighbor requires valid tile coordinates."
            );
        }

        const vector = CARDINAL_VECTORS[direction];

        if (!vector) {
            throw new RangeError(
                `Unknown cardinal direction: ${direction}`
            );
        }

        return Object.freeze({
            x: tile.x + vector.x,
            z: tile.z + vector.z
        });
    }

    /**
     * Returns all four cardinal neighbors.
     * Order: north, east, south, west.
     */
    function getNeighbors(tile) {
        ensureActive();

        return Object.freeze([
            getNeighbor(tile, CARDINAL_DIRECTIONS.NORTH),
            getNeighbor(tile, CARDINAL_DIRECTIONS.EAST),
            getNeighbor(tile, CARDINAL_DIRECTIONS.SOUTH),
            getNeighbor(tile, CARDINAL_DIRECTIONS.WEST)
        ]);
    }

    /**
     * Queries the existing world's floor map.
     * No local copy of the floor map is created.
     */
    function isWalkable(x, z) {
        ensureActive();

        if (!isTileCoordinate(x, z)) {
            return false;
        }

        const tile = toTile(x, z);

        return world.isWalkable(tile.x, tile.z) === true;
    }

    /**
     * Checks whether a tile is walkable using tile coordinates.
     */
    function isTileWalkable(tile) {
        ensureActive();

        if (!tile || !Number.isInteger(tile.x) || !Number.isInteger(tile.z)) {
            return false;
        }

        const position = toWorld(tile.x, tile.z);

        return isWalkable(position.x, position.z);
    }

    /**
     * Returns cardinal neighbors that are walkable in the world.
     */
    function getWalkableNeighbors(tile) {
        ensureActive();

        return Object.freeze(
            getNeighbors(tile).filter(isTileWalkable)
        );
    }

    /**
     * Resolves a world heading only when the caller supplies
     * the direction-to-vector mapping used by its world implementation.
     *
     * This avoids assuming how WORLD_INSTANCE.js encodes direction.
     */
    function getHeadingVector(heading, headingVectors) {
        ensureActive();

        if (!headingVectors || typeof headingVectors !== "object") {
            return null;
        }

        const vector = headingVectors[heading];

        if (
            !vector ||
            !isFiniteNumber(vector.x) ||
            !isFiniteNumber(vector.z)
        ) {
            return null;
        }

        const isCardinal =
            Math.abs(vector.x) + Math.abs(vector.z) === 1;

        if (!isCardinal) {
            return null;
        }

        return Object.freeze({
            x: vector.x,
            z: vector.z
        });
    }

    /**
     * Reads the current player tile from the existing world.
     */
    function getPlayerTile() {
        ensureActive();

        if (typeof world.getPlayerState !== "function") {
            return null;
        }

        const state = world.getPlayerState();

        if (
            !state ||
            !isFiniteNumber(state.x) ||
            !isFiniteNumber(state.z)
        ) {
            return null;
        }

        return toTile(state.x, state.z);
    }

    function getStatus() {
        return Object.freeze({
            active,
            tileSize,
            coordinateTolerance: tolerance,
            source: "WORLD_INSTANCE.isWalkable"
        });
    }

    function shutdown() {
        active = false;
    }

    return Object.freeze({
        tileSize,

        toTile,
        toWorld,
        isTileCoordinate,

        getTileKey,
        parseTileKey,

        getDistance,
        areAdjacent,
        getNeighbor,
        getNeighbors,

        isWalkable,
        isTileWalkable,
        getWalkableNeighbors,

        getHeadingVector,
        getPlayerTile,

        getStatus,
        shutdown
    });
}

export const GRID = Object.freeze({
    create: createGrid,
    tileSize: GRID_TILE_SIZE,
    directions: CARDINAL_DIRECTIONS,
    vectors: CARDINAL_VECTORS
});

export default GRID;
