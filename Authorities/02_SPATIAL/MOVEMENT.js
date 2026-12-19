
/* =========================================================
   XANADU
   MOVEMENT SYSTEM

   File:
   AUTHORITIES/02_SPATIAL/MOVEMENT.js

   Responsibilities:
   - Execute validated player movement.
   - Coordinate Grid and Collision.
   - Execute cardinal turns.
   - Preserve one-tile movement.
   - Expose movement state and lifecycle.

   Does not:
   - Create or modify world geometry.
   - Maintain a separate player position.
   - Define walkable terrain.
   - Perform collision calculations independently.
   - Install keyboard listeners.
   - Implement combat or gameplay.

   Dependencies:
   - WORLD_INSTANCE.js
   - GRID.js
   - COLLISION.js
   ========================================================= */

"use strict";

/* =========================================================
   CONSTANTS
   ========================================================= */

const MOVEMENT_VERSION = "1.0.0";

const MOVEMENT_DISTANCE = 1;

const TURN_AMOUNT = Object.freeze({
    LEFT: -1,
    RIGHT: 1
});

const MOVEMENT_DIRECTIONS = Object.freeze({
    FORWARD: "forward",
    BACKWARD: "backward"
});

const MOVEMENT_REASONS = Object.freeze({
    MOVED: "moved",
    TURNED: "turned",
    BLOCKED: "blocked",
    INVALID_DIRECTION: "invalid-direction",
    INVALID_PLAYER_STATE: "invalid-player-state",
    INACTIVE: "inactive"
});

/* =========================================================
   MOVEMENT FACTORY
   ========================================================= */

function createMovement(world, grid, collision) {
    if (!world || typeof world !== "object") {
        throw new TypeError(
            "[XANADU] Movement requires a World Instance."
        );
    }

    if (
        typeof world.getPlayerState !== "function" ||
        typeof world.moveForward !== "function" ||
        typeof world.turn !== "function"
    ) {
        throw new TypeError(
            "[XANADU] Invalid World Instance interface."
        );
    }

    if (!grid || typeof grid !== "object") {
        throw new TypeError(
            "[XANADU] Movement requires a Grid instance."
        );
    }

    if (
        typeof grid.getPlayerTile !== "function"
    ) {
        throw new TypeError(
            "[XANADU] Invalid Grid interface."
        );
    }

    if (!collision || typeof collision !== "object") {
        throw new TypeError(
            "[XANADU] Movement requires a Collision instance."
        );
    }

    if (
        typeof collision.canMove !== "function"
    ) {
        throw new TypeError(
            "[XANADU] Invalid Collision interface."
        );
    }

    let active = true;

    /* =====================================================
       PLAYER STATE
       ===================================================== */

    function getPlayerState() {
        if (!active) {
            return null;
        }

        const player = world.getPlayerState();

        if (
            !player ||
            !Number.isInteger(player.x) ||
            !Number.isInteger(player.z) ||
            !Number.isInteger(player.direction) ||
            player.direction < 0 ||
            player.direction > 3
        ) {
            return null;
        }

        return {
            x: player.x,
            z: player.z,
            direction: player.direction
        };
    }

    function getCurrentTile() {
        if (!active) {
            return null;
        }

        const tile = grid.getPlayerTile();

        if (
            !tile ||
            !Number.isInteger(tile.x) ||
            !Number.isInteger(tile.z)
        ) {
            return null;
        }

        return {
            x: tile.x,
            z: tile.z
        };
    }

    /* =====================================================
       MOVEMENT RESULT
       ===================================================== */

    function createResult(
        success,
        reason,
        details = {}
    ) {
        return Object.freeze({
            success,
            reason,
            ...details
        });
    }

    /* =====================================================
       FORWARD / BACKWARD MOVEMENT
       ===================================================== */

    function move(direction) {
        if (!active) {
            return createResult(
                false,
                MOVEMENT_REASONS.INACTIVE
            );
        }

        if (
            direction !== MOVEMENT_DIRECTIONS.FORWARD &&
            direction !== MOVEMENT_DIRECTIONS.BACKWARD
        ) {
            return createResult(
                false,
                MOVEMENT_REASONS.INVALID_DIRECTION
            );
        }

        const player = getPlayerState();
        const origin = getCurrentTile();

        if (!player || !origin) {
            return createResult(
                false,
                MOVEMENT_REASONS.INVALID_PLAYER_STATE
            );
        }

        const isForward =
            direction === MOVEMENT_DIRECTIONS.FORWARD;

        const collisionDirection = isForward
            ? player.direction
            : (player.direction + 2) % 4;

        const validation = collision.canMove(
            origin,
            collisionDirection
        );

        if (!validation.allowed) {
            return createResult(
                false,
                MOVEMENT_REASONS.BLOCKED,
                {
                    direction,
                    from: origin,
                    to: validation.to,
                    collisionReason: validation.reason,
                    player: world.getPlayerState()
                }
            );
        }

        // The World Instance performs the actual translation.
        // Only whole-tile distances are permitted.
        world.moveForward(
            isForward
                ? MOVEMENT_DISTANCE
                : -MOVEMENT_DISTANCE
        );

        const updatedPlayer = getPlayerState();
        const updatedTile = getCurrentTile();

        return createResult(
            true,
            MOVEMENT_REASONS.MOVED,
            {
                direction,
                distance: MOVEMENT_DISTANCE,
                from: origin,
                to: updatedTile,
                player: updatedPlayer
            }
        );
    }

    function moveForward() {
        return move(MOVEMENT_DIRECTIONS.FORWARD);
    }

    function moveBackward() {
        return move(MOVEMENT_DIRECTIONS.BACKWARD);
    }

    /* =====================================================
       CARDINAL TURNS
       ===================================================== */

    function turnLeft() {
        if (!active) {
            return createResult(
                false,
                MOVEMENT_REASONS.INACTIVE
            );
        }

        const before = getPlayerState();

        if (!before) {
            return createResult(
                false,
                MOVEMENT_REASONS.INVALID_PLAYER_STATE
            );
        }

        world.turn(TURN_AMOUNT.LEFT);

        return createResult(
            true,
            MOVEMENT_REASONS.TURNED,
            {
                turn: "left",
                before,
                player: getPlayerState()
            }
        );
    }

    function turnRight() {
        if (!active) {
            return createResult(
                false,
                MOVEMENT_REASONS.INACTIVE
            );
        }

        const before = getPlayerState();

        if (!before) {
            return createResult(
                false,
                MOVEMENT_REASONS.INVALID_PLAYER_STATE
            );
        }

        world.turn(TURN_AMOUNT.RIGHT);

        return createResult(
            true,
            MOVEMENT_REASONS.TURNED,
            {
                turn: "right",
                before,
                player: getPlayerState()
            }
        );
    }

    /* =====================================================
       STATUS
       ===================================================== */

    function getStatus() {
        return Object.freeze({
            id: "MOVEMENT",
            version: MOVEMENT_VERSION,
            active,
            tileDistance: MOVEMENT_DISTANCE,
            cardinalOnly: true,
            keyboardOwnedByWorld: true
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
        version: MOVEMENT_VERSION,

        move,
        moveForward,
        moveBackward,

        turnLeft,
        turnRight,

        getPlayerState,
        getCurrentTile,

        getStatus,
        shutdown
    });
}

/* =========================================================
   MODULE EXPORTS
   ========================================================= */

export {
    MOVEMENT_VERSION,
    MOVEMENT_DISTANCE,
    MOVEMENT_DIRECTIONS,
    MOVEMENT_REASONS,
    createMovement
};

export const MOVEMENT = Object.freeze({
    version: MOVEMENT_VERSION,
    create: createMovement
});

export default MOVEMENT;
