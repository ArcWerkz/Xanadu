
/* =========================================================
   XANADU
   CORE AUTHORITY
   Authority: 00_CORE
   File: CORE_AUTHORITY.js

   Purpose:
   - Coordinate foundational Core initialization.
   - Validate shared configuration.
   - Expose Core configuration to dependent authorities.
   - Manage Core lifecycle state.

   Does not:
   - Generate the world.
   - Initialize rendering.
   - Start gameplay.
   - Load unfinished authorities.
   ========================================================= */

"use strict";

import { CORE_CONFIG } from "./CORE_CONFIG.js";

import {
    validateCoreConfig
} from "./CORE_CONFIG_VALIDATOR.js";

/* ---------------------------------------------------------
   AUTHORITY STATE
   --------------------------------------------------------- */

const state = {
    initialized: false,
    running: false,
    failed: false,
    validation: null
};

/* ---------------------------------------------------------
   CONFIGURATION ACCESS
   --------------------------------------------------------- */

export function getCoreConfig() {
    return CORE_CONFIG;
}

export function getCoreState() {
    return Object.freeze({
        initialized: state.initialized,
        running: state.running,
        failed: state.failed,
        validation: state.validation
    });
}

/* ---------------------------------------------------------
   INITIALIZATION
   --------------------------------------------------------- */

export async function initialize() {
    if (state.initialized) {
        return getCoreState();
    }

    if (state.failed) {
        throw new Error(
            "[XANADU] Core Authority cannot initialize after failure."
        );
    }

    try {
        const validation = validateCoreConfig(CORE_CONFIG);

        state.validation = validation;

        if (!validation.valid) {
            throw new Error(
                [
                    "[XANADU] Core configuration is invalid:",
                    ...validation.errors.map(
                        error => `- ${error}`
                    )
                ].join("\n")
            );
        }

        state.initialized = true;

        console.info(
            "[XANADU] Core Authority initialized."
        );

        return getCoreState();

    } catch (error) {
        state.failed = true;

        console.error(
            "[XANADU] Core Authority initialization failed:",
            error
        );

        throw error;
    }
}

/* ---------------------------------------------------------
   STARTUP
   --------------------------------------------------------- */

export async function start() {
    if (state.failed) {
        throw new Error(
            "[XANADU] Core Authority is in a failed state."
        );
    }

    if (!state.initialized) {
        throw new Error(
            "[XANADU] Core Authority must initialize before startup."
        );
    }

    if (state.running) {
        return getCoreState();
    }

    state.running = true;

    console.info(
        "[XANADU] Core Authority started."
    );

    return getCoreState();
}

/* ---------------------------------------------------------
   SHUTDOWN
   --------------------------------------------------------- */

export async function shutdown() {
    if (!state.initialized && !state.running) {
        return getCoreState();
    }

    state.running = false;
    state.initialized = false;
    state.failed = false;
    state.validation = null;

    console.info(
        "[XANADU] Core Authority shut down."
    );

    return getCoreState();
}

/* ---------------------------------------------------------
   AUTHORITY EXPORT
   --------------------------------------------------------- */

export const CORE_AUTHORITY = Object.freeze({
    id: "core",
    name: "Core Authority",
    requires: [],

    initialize,
    start,
    shutdown,

    getConfig: getCoreConfig,
    getState: getCoreState
});

export default CORE_AUTHORITY;
