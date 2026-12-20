
"use strict";

/* =========================================================
   XANADU
   WORLD AUTHORITY

   Version: 1.1.0

   Responsibilities:
   - Own World Instance lifecycle.
   - Expose player state.
   - Expose movement and collision APIs.
   - Provide a stable access point for other authorities.
   - Preserve World Instance ownership of rendering,
     camera, movement input, and collision.
   ========================================================= */

import createWorldInstance from "./WORLD_INSTANCE.js";

const AUTHORITY_ID = "WORLD";
const AUTHORITY_VERSION = "1.1.0";

const state = {
    status: "uninitialized",
    instance: null,
    error: null
};

/* =========================================================
   VALIDATION
   ========================================================= */

function requireWorld() {
    if (!state.instance) {
        throw new Error(
            "[XANADU] World Instance is not available."
        );
    }

    return state.instance;
}

function validateNumber(value, name) {
    if (
        typeof value !== "number" ||
        !Number.isFinite(value)
    ) {
        throw new TypeError(
            `[XANADU] ${name} must be a finite number.`
        );
    }

    return value;
}

/* =========================================================
   INITIALIZATION
   ========================================================= */

function initialize(context = {}) {
    if (
        state.status === "initialized" ||
        state.status === "started"
    ) {
        return state.instance;
    }

    if (state.status === "failed") {
        throw state.error;
    }

    try {
        const canvas =
            context.mounts?.world ||
            context.canvas ||
            document.getElementById(
                context.canvasId || "world-canvas"
            );

        if (!canvas) {
            throw new Error(
                "[XANADU] World canvas not found."
            );
        }

        const instance = createWorldInstance({
            canvas
        });

        const requiredMethods = [
            "getPlayerState",
            "moveForward",
            "turn",
            "isWalkable",
            "getFloorCount",
            "getMaterialTargets",
            "getMaterialTargetMeshes",
            "getMaterialTargetCounts",
            "shutdown"
        ];

        for (const method of requiredMethods) {
            if (typeof instance?.[method] !== "function") {
                throw new TypeError(
                    `[XANADU] World Instance is missing required method: ${method}`
                );
            }
        }

        state.instance = instance;
        state.status = "initialized";
        state.error = null;

        console.info(
            "[XANADU] World Authority initialized.",
            {
                floors: instance.getFloorCount(),
                player: instance.getPlayerState()
            }
        );

        return instance;

    } catch (error) {
        state.status = "failed";
        state.error = error;
        state.instance = null;

        throw error;
    }
}

/* =========================================================
   START
   ========================================================= */

function start() {
    if (state.status === "started") {
        return state.instance;
    }

    if (state.status !== "initialized") {
        throw new Error(
            `[XANADU] Cannot start World Authority: ${state.status}`
        );
    }

    // The World Instance owns its render loop.
    // No additional animation loop is created here.

    state.status = "started";

    console.info(
        "[XANADU] World Authority started.",
        {
            player: getPlayerState()
        }
    );

    return state.instance;
}

/* =========================================================
   WORLD ACCESS
   ========================================================= */

function getWorld() {
    return state.instance;
}

function getPlayerState() {
    const world = requireWorld();

    return world.getPlayerState();
}

function getWorldStatus() {
    return getStatus();
}

/* =========================================================
   PLAYER MOVEMENT API
   ========================================================= */

function moveForward(distance = 1) {
    const world = requireWorld();

    validateNumber(distance, "Movement distance");

    return world.moveForward(distance);
}

function turn(amount = 1) {
    const world = requireWorld();

    validateNumber(amount, "Turn amount");

    return world.turn(amount);
}

function isWalkable(x, z) {
    const world = requireWorld();

    validateNumber(x, "Grid X");
    validateNumber(z, "Grid Z");

    return world.isWalkable(x, z);
}

/* =========================================================
   WORLD GEOMETRY AND MATERIAL ACCESS
   ========================================================= */

function getFloorCount() {
    return requireWorld().getFloorCount();
}

function getMaterialTargets() {
    return requireWorld().getMaterialTargets();
}

function getMaterialTargetMeshes(materialId) {
    return requireWorld().getMaterialTargetMeshes(materialId);
}

function getMaterialTargetCounts() {
    return requireWorld().getMaterialTargetCounts();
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

        error: state.error
            ? state.error.message
            : null
    });
}

/* =========================================================
   SHUTDOWN
   ========================================================= */

function shutdown() {
    if (state.instance) {
        state.instance.shutdown();
        state.instance = null;
    }

    state.status = "uninitialized";
    state.error = null;

    console.info(
        "[XANADU] World Authority shut down."
    );
}

/* =========================================================
   AUTHORITY EXPORT
   ========================================================= */

export const WORLD_AUTHORITY = Object.freeze({
    id: AUTHORITY_ID,
    version: AUTHORITY_VERSION,

    initialize,
    start,

    getWorld,
    getPlayerState,
    getWorldStatus,

    moveForward,
    turn,
    isWalkable,

    getFloorCount,
    getMaterialTargets,
    getMaterialTargetMeshes,
    getMaterialTargetCounts,

    getStatus,
    shutdown
});

export {
    initialize,
    start,

    getWorld,
    getPlayerState,
    getWorldStatus,

    moveForward,
    turn,
    isWalkable,

    getFloorCount,
    getMaterialTargets,
    getMaterialTargetMeshes,
    getMaterialTargetCounts,

    getStatus,
    shutdown
};

export default WORLD_AUTHORITY;
