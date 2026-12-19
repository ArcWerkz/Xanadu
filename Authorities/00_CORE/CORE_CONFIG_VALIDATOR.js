
/* =========================================================
   XANADU
   CORE CONFIGURATION VALIDATOR
   Authority: 00_CORE

   Purpose:
   - Validate foundational configuration.
   - Detect missing or conflicting spatial rules.
   - Prevent invalid configuration from reaching authorities.

   This module does not initialize the game.
   ========================================================= */

"use strict";

import { CORE_CONFIG } from "./CORE_CONFIG.js";

/* ---------------------------------------------------------
   VALIDATION
   --------------------------------------------------------- */

export function validateCoreConfig(config = CORE_CONFIG) {
    const errors = [];
    const warnings = [];

    function requireValue(condition, message) {
        if (!condition) errors.push(message);
    }

    function requireNumber(value, name, expected) {
        requireValue(
            Number.isFinite(value) && value === expected,
            `${name} must equal ${expected}.`
        );
    }

    /* -----------------------------------------------------
       PROJECT
       ----------------------------------------------------- */

    requireValue(
        config?.project?.name === "Xanadu",
        "Project name must be Xanadu."
    );

    /* -----------------------------------------------------
       WORLD SCALE
       ----------------------------------------------------- */

    requireNumber(
        config?.world?.tileSize,
        "World tile size",
        1
    );

    requireNumber(
        config?.spatial?.tileDimensions?.width,
        "Tile width",
        1
    );

    requireNumber(
        config?.spatial?.tileDimensions?.height,
        "Tile height",
        1
    );

    requireNumber(
        config?.spatial?.tileDimensions?.depth,
        "Tile depth",
        1
    );

    requireNumber(
        config?.spatial?.corridorWidth,
        "Corridor width",
        1
    );

    /* -----------------------------------------------------
       REGIONS
       ----------------------------------------------------- */

    const expectedRegions = [
        "pleasure-dome",
        "ice-caves",
        "underground-forests",
        "gardens",
        "sacred-tunnels"
    ];

    const regions = config?.world?.regions;

    requireValue(
        Array.isArray(regions),
        "World regions must be an array."
    );

    if (Array.isArray(regions)) {
        const actualIDs = regions.map(region => region?.id);

        requireValue(
            actualIDs.length === expectedRegions.length,
            "World must define exactly five primary regions."
        );

        requireValue(
            new Set(actualIDs).size === actualIDs.length,
            "World region IDs must be unique."
        );

        for (const id of expectedRegions) {
            requireValue(
                actualIDs.includes(id),
                `Missing required region: ${id}.`
            );
        }
    }

    /* -----------------------------------------------------
       PLAYER SPATIAL RULES
       ----------------------------------------------------- */

    requireValue(
        config?.spatial?.player?.fixedWorldOrigin === true,
        "Player must remain at the fixed world origin."
    );

    requireValue(
        config?.spatial?.player?.translateWorldInstead === true,
        "Movement must translate the world instead of the player."
    );

    requireValue(
        config?.spatial?.collision?.source === "walkable-floor",
        "Walkability must be determined by floor data."
    );

    requireValue(
        config?.spatial?.collision?.blockOccupiedEnemyTiles === true,
        "Occupied enemy tiles must block movement."
    );

    requireValue(
        config?.spatial?.objects?.centeredOnTiles === true,
        "World objects must be centered on tiles."
    );

    requireValue(
        config?.spatial?.walls?.constructAtExposedEdges === true,
        "Walls must be constructed at exposed tile edges."
    );

    /* -----------------------------------------------------
       MOVEMENT
       ----------------------------------------------------- */

    requireValue(
        config?.movement?.mode === "discrete-grid",
        "Movement mode must be discrete-grid."
    );

    requireNumber(
        config?.movement?.translation?.tilesPerMove,
        "Tiles per movement input",
        1
    );

    requireNumber(
        config?.movement?.rotation?.degreesPerTurn,
        "Degrees per rotation input",
        90
    );

    requireValue(
        config?.movement?.translation?.forwardInput === "KeyW",
        "Forward movement must use KeyW."
    );

    requireValue(
        config?.movement?.translation?.backwardInput === "KeyS",
        "Backward movement must use KeyS."
    );

    requireValue(
        config?.movement?.rotation?.leftInput === "KeyA",
        "Left rotation must use KeyA."
    );

    requireValue(
        config?.movement?.rotation?.rightInput === "KeyD",
        "Right rotation must use KeyD."
    );

    /* -----------------------------------------------------
       FRENZIED EFFECT
       ----------------------------------------------------- */

    requireValue(
        config?.gameplay?.frenzied?.modifiesIncomingDamage === true,
        "Frenzied must modify incoming damage."
    );

    requireValue(
        config?.gameplay?.frenzied?.modifiesOutgoingDamage === true,
        "Frenzied must modify outgoing damage."
    );

    requireValue(
        config?.gameplay?.frenzied?.modifiesMovementSpeed === false,
        "Frenzied must not modify movement speed."
    );

    requireValue(
        config?.gameplay?.frenzied?.modifiesMovementDistance === false,
        "Frenzied must not modify movement distance."
    );

    /* -----------------------------------------------------
       MATERIAL CACHE
       ----------------------------------------------------- */

    requireValue(
        config?.materials?.cache?.scope === "game-session",
        "Material cache must be scoped to the game session."
    );

    requireValue(
        config?.materials?.cache?.persistent === false,
        "Material cache must not persist between sessions."
    );

    /* -----------------------------------------------------
       INPUT
       ----------------------------------------------------- */

    const supportedInputs = [
        "keyboard",
        "mouse",
        "touch",
        "gamepad"
    ];

    for (const input of supportedInputs) {
        requireValue(
            config?.input?.supportedDevices?.includes(input),
            `Missing input support: ${input}.`
        );
    }

    requireValue(
        config?.input?.sharedMovementRules === true,
        "All input devices must use shared movement rules."
    );

    /* -----------------------------------------------------
       RESULT
       ----------------------------------------------------- */

    return Object.freeze({
        valid: errors.length === 0,
        errors: Object.freeze(errors),
        warnings: Object.freeze(warnings)
    });
}

/* ---------------------------------------------------------
   ASSERTION
   --------------------------------------------------------- */

export function assertCoreConfig(config = CORE_CONFIG) {
    const result = validateCoreConfig(config);

    if (!result.valid) {
        const message = [
            "[XANADU] Core configuration validation failed:",
            ...result.errors.map(error => `- ${error}`)
        ].join("\n");

        throw new Error(message);
    }

    return result;
}

/* ---------------------------------------------------------
   DEFAULT EXPORT
   --------------------------------------------------------- */

export default validateCoreConfig;
