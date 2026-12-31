
/* =========================================================
   XANADU
   SPATIAL AUTHORITY

   File:
   AUTHORITIES/02_SPATIAL/SPATIAL_AUTHORITY.js

   Responsibility:
   - Initialize the Spatial subsystem.
   - Connect to the World Authority.
   - Create and manage Grid.
   - Create and manage Collision.
   - Create and manage Movement.
   - Expose spatial systems to dependent authorities.
   - Manage Spatial lifecycle and shutdown.

   Does not:
   - Initialize or construct the World Instance.
   - Generate geometry.
   - Create a separate player state.
   - Implement combat or gameplay.
   - Install keyboard listeners.

   Dependencies:
   - WORLD_AUTHORITY
   - GRID.js
   - COLLISION.js
   - MOVEMENT.js
   ========================================================= */

"use strict";

import {
    createGrid
} from "./GRID.js";

import {
    createCollision
} from "./COLLISION.js";

import {
    createMovement
} from "./MOVEMENT.js";

import {
    createLocomotionModifierRuntime
} from "./LOCOMOTION_MODIFIER_RUNTIME.js";

/* =========================================================
   AUTHORITY IDENTITY
   ========================================================= */

const AUTHORITY_ID = "SPATIAL";
const AUTHORITY_VERSION = "1.1.0";

/* =========================================================
   AUTHORITY STATE
   ========================================================= */

const state = {
    status: "uninitialized",
    world: null,
    grid: null,
    collision: null,
    movement: null,
    locomotionModifiers: null,
    error: null
};

/* =========================================================
   INITIALIZATION
   ========================================================= */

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
        if (
            !context ||
            typeof context.getAuthority !== "function"
        ) {
            throw new Error(
                "[XANADU] Spatial requires runtime authority access."
            );
        }

        const worldAuthority =
            context.getAuthority("world");

        if (!worldAuthority) {
            throw new Error(
                "[XANADU] World Authority is unavailable."
            );
        }

        if (
            typeof worldAuthority.getWorld !== "function" ||
            typeof worldAuthority.getStatus !== "function"
        ) {
            throw new TypeError(
                "[XANADU] Invalid World Authority interface."
            );
        }

        const worldStatus = worldAuthority.getStatus();

        if (!worldStatus.ready) {
            throw new Error(
                "[XANADU] World Authority is not ready."
            );
        }

        const world = worldAuthority.getWorld();

        if (!world) {
            throw new Error(
                "[XANADU] World Instance is unavailable."
            );
        }

        // Establish the dependency chain.
        const grid = createGrid(world);

        const collision = createCollision(grid);

        const movement = createMovement(world, grid, collision);
        const gameplayAuthority = context.getAuthority("gameplay");
        const locomotionModifiers = createLocomotionModifierRuntime({
            gameStateAuthority: gameplayAuthority || null
        });
        locomotionModifiers.initialize();

        // Commit only after every dependent system initializes.
        state.world = world;
        state.grid = grid;
        state.collision = collision;
        state.movement = movement;
        state.locomotionModifiers = locomotionModifiers;

        state.status = "initialized";
        state.error = null;

        console.info(
            "[XANADU] Spatial Authority initialized.",
            {
                world: true,
                grid: true,
                collision: true,
                movement: true
            }
        );

        return getSystems();

    } catch (error) {
        state.status = "failed";
        state.error = error;

        state.locomotionModifiers?.shutdown();
        state.locomotionModifiers = null;
        shutdownSystems();

        throw error;
    }
}

/* =========================================================
   START
   ========================================================= */

function start() {
    if (state.status === "started") {
        return getSystems();
    }

    if (state.status !== "initialized") {
        throw new Error(
            `[XANADU] Cannot start Spatial Authority: ${state.status}`
        );
    }

    state.status = "started";

    console.info(
        "[XANADU] Spatial Authority started."
    );

    return getSystems();
}

/* =========================================================
   SYSTEM ACCESS
   ========================================================= */

function getWorld() {
    return state.world;
}

function rebindWorld(world) {
    if (state.status !== "started") {
        throw new Error("[XANADU] Spatial world rebinding requires a started Spatial Authority.");
    }
    if (!world || typeof world.isWalkable !== "function" ||
        typeof world.getPlayerState !== "function" ||
        typeof world.moveForward !== "function" ||
        typeof world.turn !== "function") {
        throw new TypeError("[XANADU] Spatial received an invalid replacement World Instance.");
    }

    let nextGrid = null;
    let nextCollision = null;
    let nextMovement = null;

    try {
        nextGrid = createGrid(world);
        nextCollision = createCollision(nextGrid);
        nextMovement = createMovement(world, nextGrid, nextCollision);
    } catch (error) {
        nextMovement?.shutdown();
        nextCollision?.shutdown();
        nextGrid?.shutdown();
        throw error;
    }

    shutdownSystems();
    state.world = world;
    state.grid = nextGrid;
    state.collision = nextCollision;
    state.movement = nextMovement;

    console.info("[XANADU] Spatial systems rebound to replacement World Instance.");
    return getSystems();
}

function getGrid() {
    return state.grid;
}

function getCollision() {
    return state.collision;
}

function getMovement() {
    return state.movement;
}

function getLocomotionModifiers() {
    return state.locomotionModifiers;
}

function getSystems() {
    return Object.freeze({
        world: state.world,
        grid: state.grid,
        collision: state.collision,
        movement: state.movement,
        locomotionModifiers: state.locomotionModifiers
    });
}

/* =========================================================
   STATUS
   ========================================================= */

function getStatus() {
    return Object.freeze({
        id: AUTHORITY_ID,
        version: AUTHORITY_VERSION,
        status: state.status,
        ready:
            state.status === "initialized" ||
            state.status === "started",
        systems: Object.freeze({
            world: Boolean(state.world),
            grid: Boolean(state.grid),
            collision: Boolean(state.collision),
            movement: Boolean(state.movement),
            locomotionModifiers: Boolean(state.locomotionModifiers)
        }),
        error: state.error
            ? state.error.message
            : null
    });
}

/* =========================================================
   INTERNAL SYSTEM SHUTDOWN
   ========================================================= */

function shutdownSystems() {
    // Reverse dependency order.
    if (state.movement) {
        state.movement.shutdown();
        state.movement = null;
    }

    if (state.collision) {
        state.collision.shutdown();
        state.collision = null;
    }

    // Grid does not own the World Instance.
    state.grid = null;

    // World belongs to World Authority.
    // Spatial must never shut it down.
    state.world = null;
}

/* =========================================================
   SHUTDOWN
   ========================================================= */

function shutdown() {
    state.locomotionModifiers?.shutdown();
    state.locomotionModifiers = null;
    shutdownSystems();

    state.status = "uninitialized";
    state.error = null;

    console.info(
        "[XANADU] Spatial Authority shut down."
    );

    return true;
}

/* =========================================================
   AUTHORITY EXPORT
   ========================================================= */

export const SPATIAL_AUTHORITY = Object.freeze({
    id: AUTHORITY_ID,
    version: AUTHORITY_VERSION,

    initialize,
    start,

    getWorld,
    rebindWorld,
    getGrid,
    getCollision,
    getMovement,
    getLocomotionModifiers,
    getSystems,

    getStatus,
    shutdown
});

export {
    initialize,
    start,

    getWorld,
    rebindWorld,
    getGrid,
    getCollision,
    getMovement,
    getSystems,

    getStatus,
    shutdown
};

export default SPATIAL_AUTHORITY;
