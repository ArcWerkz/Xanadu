"use strict";

import {
    validateActionRequest,
    createValidationResult
} from "../../PLAYER_ACTION_CONTRACT.js";

const AUTHORITY_ID = "PLAYER_CLASS_COMBAT";
const AUTHORITY_VERSION = "1.0.0";

const CLASS_ABILITIES = Object.freeze({
    mercenary: Object.freeze(["shoot"]),
    hunter: Object.freeze(["mark", "shoot"]),
    brawler: Object.freeze(["guard_stance", "killer_stance"]),
    gambler: Object.freeze(["bluff", "shoot", "coin_toss"]),
    soul_etcher: Object.freeze(["crystalize", "substitute"])
});

function normalizeClassId(value) {
    return typeof value === "string"
        ? value.trim().toLowerCase().replace(/[ōö]/g, "o").replace(/[\s-]+/g, "_")
        : "";
}

function createPlayerClassCombatAuthority(dependencies = {}) {
    const state = {
        status: "uninitialized",
        error: null,
        revision: 0
    };

    const gameStateAuthority = dependencies.gameStateAuthority || null;

    function getActiveClassId() {
        const player = gameStateAuthority?.getPlayerState?.() || {};
        return normalizeClassId(player.class || "onmyoji");
    }

    function getClassSkills(classId = getActiveClassId()) {
        return [...(CLASS_ABILITIES[normalizeClassId(classId)] || [])];
    }

    function hasClassSkill(classId, skillId) {
        return getClassSkills(classId).includes(
            typeof skillId === "string" ? skillId.trim().toLowerCase() : ""
        );
    }

    function validateAction(action) {
        if (state.status !== "initialized" && state.status !== "started") {
            return createValidationResult(false, "Player Class Combat Authority is not initialized.");
        }

        const structural = validateActionRequest(action);
        if (!structural.valid) {
            return createValidationResult(false, structural.errors.join(" "));
        }

        if (action.source.type !== "class") {
            return createValidationResult(false, "Class abilities must identify a class source.");
        }

        if (action.actionType !== "ability") {
            return createValidationResult(false, "Class abilities must use the ability action type.");
        }

        const activeClassId = getActiveClassId();
        const sourceClassId = normalizeClassId(action.source.id);

        if (sourceClassId !== activeClassId) {
            return createValidationResult(false, "Action source does not match the Player's current class.");
        }

        if (!hasClassSkill(activeClassId, action.actionId)) {
            return createValidationResult(false, `${activeClassId} does not provide the ability: ${action.actionId}.`);
        }

        return createValidationResult(true, null, {
            classId: activeClassId,
            skillId: action.actionId
        });
    }

    function initialize() {
        if (state.status === "initialized" || state.status === "started") return getStatus();
        if (!gameStateAuthority || typeof gameStateAuthority.getPlayerState !== "function") {
            throw new Error("Gameplay State Authority is required.");
        }
        state.status = "initialized";
        state.error = null;
        state.revision += 1;
        return getStatus();
    }

    function start() {
        if (state.status === "started") return getStatus();
        if (state.status !== "initialized") throw new Error(`Cannot start Player Class Combat Authority: ${state.status}.`);
        state.status = "started";
        state.revision += 1;
        return getStatus();
    }

    function shutdown() {
        state.status = "uninitialized";
        state.error = null;
        state.revision += 1;
    }

    function getStatus() {
        return Object.freeze({
            id: AUTHORITY_ID,
            version: AUTHORITY_VERSION,
            status: state.status,
            ready: state.status === "initialized" || state.status === "started",
            activeClassId: getActiveClassId(),
            error: state.error
        });
    }

    return Object.freeze({
        id: AUTHORITY_ID,
        version: AUTHORITY_VERSION,
        initialize,
        start,
        shutdown,
        getStatus,
        getActiveClassId,
        getClassSkills,
        hasClassSkill,
        validateAction
    });
}

export {
    AUTHORITY_ID,
    AUTHORITY_VERSION,
    CLASS_ABILITIES,
    createPlayerClassCombatAuthority
};

export default createPlayerClassCombatAuthority;
