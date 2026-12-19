
/* =========================================================
   XANADU
   WORLD AUTHORITY
   Authority: 01_WORLD
   File: WORLD_AUTHORITY.js

   Responsibility:
   - Initialize the World Instance.
   - Own its lifecycle.
   - Expose world access to dependent authorities.
   - Shut down and release the World Instance.

   Does not:
   - Initialize or manage Core.
   - Implement spatial rules.
   - Construct geometry independently.
   - Implement gameplay or interface systems.
   ========================================================= */

"use strict";

import createWorldInstance from "./WORLD_INSTANCE.js";

const AUTHORITY_ID = "WORLD";
const AUTHORITY_VERSION = "1.0.0";

const state = {
    status: "uninitialized",
    instance: null,
    error: null
};

/* =========================================================
   INITIALIZATION
   ========================================================= */

function initialize(context = {}) {
    if (state.status === "initialized" ||
        state.status === "started") {
        return state.instance;
    }

    if (state.status === "failed") {
        throw state.error;
    }

    try {
        const canvas =
            context.canvas ||
            document.getElementById(
                context.canvasId || "world-canvas"
            );

        if (!canvas) {
            throw new Error(
                "[XANADU] World canvas not found."
            );
        }

        state.instance = createWorldInstance({
            canvas
        });

        if (
            !state.instance ||
            typeof state.instance.getPlayerState !== "function" ||
            typeof state.instance.moveForward !== "function" ||
            typeof state.instance.turn !== "function" ||
            typeof state.instance.isWalkable !== "function" ||
            typeof state.instance.shutdown !== "function"
        ) {
            throw new TypeError(
                "[XANADU] Invalid World Instance interface."
            );
        }

        state.status = "initialized";
        state.error = null;

        console.info(
            "[XANADU] World Authority initialized.",
            {
                floors: state.instance.getFloorCount()
            }
        );

        return state.instance;

    } catch (error) {
        state.status = "failed";
        state.error = error;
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

    /*
     * WORLD_INSTANCE already owns its render loop.
     * No second animation loop is created here.
     */

    state.status = "started";

    console.info(
        "[XANADU] World Authority started."
    );

    return state.instance;
}

/* =========================================================
   WORLD ACCESS
   ========================================================= */

function getWorld() {
    return state.instance;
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
    getStatus,
    shutdown
});

export {
    initialize,
    start,
    getWorld,
    getStatus,
    shutdown
};

export default WORLD_AUTHORITY;
