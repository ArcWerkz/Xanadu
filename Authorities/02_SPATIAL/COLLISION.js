
/* =========================================================
   XANADU
   COLLISION SYSTEM

   File:
   AUTHORITIES/02_SPATIAL/COLLISION.js

   Responsibilities:
   - Evaluate tile occupancy.
   - Validate cardinal movement transitions.
   - Detect blocked destination tiles.
   - Report collision results.
   - Provide a consistent collision interface to Movement.

   Does not:
   - Create or modify the World Instance.
   - Maintain a second floor map.
   - Generate geometry.
   - Move the player.
   - Render scenes.
   - Implement gameplay or enemy behavior.

   Dependencies:
   - GRID.js
   ========================================================= */

"use strict";

/* =========================================================
   CONSTANTS
   ========================================================= */

const COLLISION_VERSION = "1.0.0";

const COLLISION_REASONS = Object.freeze({
    CLEAR: "clear",
    BLOCKED: "blocked",
    INVALID_ORIGIN: "invalid-origin",
    INVALID_DESTINATION: "invalid-destination",
    INVALID_DIRECTION: "invalid-direction",
    SHUTDOWN: "shutdown"
});

/* =========================================================
   COLLISION FACTORY
   ========================================================= */

function createCollision(grid) {
    if (!grid || typeof grid !== "object") {
        throw new TypeError(
            "[XANADU] Collision requires a Grid instance."
        );
    }

    if (
        typeof grid.isWalkable !== "function" ||
        typeof grid.isTileWalkable !== "function" ||
        typeof grid.getNeighbor !== "function"
    ) {
        throw new TypeError(
            "[XANADU] Invalid Grid interface supplied to Collision."
        );
    }

    let active = true;

    /* =====================================================
       VALIDATION
       ===================================================== */

    function isValidTile(tile) {
        return Boolean(
            tile &&
            Number.isInteger(tile.x) &&
            Number.isInteger(tile.z)
        );
    }

    function isValidDirection(direction) {
        return (
            Number.isInteger(direction) &&
            direction >= 0 &&
            direction <= 3
        );
    }

    /* =====================================================
       OCCUPANCY
       ===================================================== */

    function canOccupy(x, z) {
        if (!active) {
            return {
                allowed: false,
                reason: COLLISION_REASONS.SHUTDOWN,
                tile: null
            };
        }

        if (
            !Number.isInteger(x) ||
            !Number.isInteger(z)
        ) {
            return {
                allowed: false,
                reason: COLLISION_REASONS.INVALID_DESTINATION,
                tile: null
            };
        }

        const allowed = grid.isWalkable(x, z);

        return {
            allowed,
            reason: allowed
                ? COLLISION_REASONS.CLEAR
                : COLLISION_REASONS.BLOCKED,
            tile: { x, z }
        };
    }

    function canOccupyTile(tile) {
        if (!active) {
            return {
                allowed: false,
                reason: COLLISION_REASONS.SHUTDOWN,
                tile: null
            };
        }

        if (!isValidTile(tile)) {
            return {
                allowed: false,
                reason: COLLISION_REASONS.INVALID_DESTINATION,
                tile: null
            };
        }

        const allowed = grid.isTileWalkable(tile);

        return {
            allowed,
            reason: allowed
                ? COLLISION_REASONS.CLEAR
                : COLLISION_REASONS.BLOCKED,
            tile: { x: tile.x, z: tile.z }
        };
    }

    /* =====================================================
       MOVEMENT VALIDATION
       ===================================================== */

    function canMove(from, direction) {
        if (!active) {
            return {
                allowed: false,
                reason: COLLISION_REASONS.SHUTDOWN,
                from: null,
                to: null,
                direction: null
            };
        }

        if (!isValidTile(from)) {
            return {
                allowed: false,
                reason: COLLISION_REASONS.INVALID_ORIGIN,
                from: null,
                to: null,
                direction
            };
        }

        if (!isValidDirection(direction)) {
            return {
                allowed: false,
                reason: COLLISION_REASONS.INVALID_DIRECTION,
                from: { x: from.x, z: from.z },
                to: null,
                direction
            };
        }

        const origin = {
            x: from.x,
            z: from.z
        };

        const destination = grid.getNeighbor(
            origin,
            direction
        );

        if (!isValidTile(destination)) {
            return {
                allowed: false,
                reason: COLLISION_REASONS.INVALID_DESTINATION,
                from: origin,
                to: null,
                direction
            };
        }

        const occupancy = canOccupyTile(destination);

        return {
            allowed: occupancy.allowed,
            reason: occupancy.reason,
            from: origin,
            to: {
                x: destination.x,
                z: destination.z
            },
            direction
        };
    }

    /* =====================================================
       NEIGHBOR COLLISION QUERIES
       ===================================================== */

    function getBlockedNeighbors(tile) {
        if (!active || !isValidTile(tile)) {
            return [];
        }

        const blocked = [];

        for (let direction = 0; direction < 4; direction++) {
            const destination = grid.getNeighbor(
                tile,
                direction
            );

            if (!isValidTile(destination)) {
                continue;
            }

            if (!grid.isTileWalkable(destination)) {
                blocked.push({
                    direction,
                    tile: {
                        x: destination.x,
                        z: destination.z
                    },
                    reason: COLLISION_REASONS.BLOCKED
                });
            }
        }

        return blocked;
    }

    function getAvailableNeighbors(tile) {
        if (!active || !isValidTile(tile)) {
            return [];
        }

        const available = [];

        for (let direction = 0; direction < 4; direction++) {
            const result = canMove(tile, direction);

            if (result.allowed) {
                available.push(result);
            }
        }

        return available;
    }

    /* =====================================================
       STATUS
       ===================================================== */

    function getStatus() {
        return Object.freeze({
            id: "COLLISION",
            version: COLLISION_VERSION,
            active,
            gridConnected: Boolean(grid)
        });
    }

    /* =====================================================
       SHUTDOWN
       ===================================================== */

    function shutdown() {
        active = false;

        return true;
    }

    /* =====================================================
       PUBLIC INTERFACE
       ===================================================== */

    return Object.freeze({
        version: COLLISION_VERSION,

        canOccupy,
        canOccupyTile,

        canMove,

        getBlockedNeighbors,
        getAvailableNeighbors,

        getStatus,
        shutdown
    });
}

/* =========================================================
   MODULE EXPORTS
   ========================================================= */

export {
    COLLISION_VERSION,
    COLLISION_REASONS,
    createCollision
};

export const COLLISION = Object.freeze({
    version: COLLISION_VERSION,
    create: createCollision
});

export default COLLISION;
