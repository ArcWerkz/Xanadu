"use strict";

import {
    validateActionRequest,
    createValidationResult
} from "./PLAYER_ACTION_CONTRACT.js";

const AUTHORITY_ID = "PLAYER_CLASS_COMBAT";
const AUTHORITY_VERSION = "1.4.6";

const CLASS_ABILITIES = Object.freeze({
    dosa: Object.freeze(["lantern", "mirror"]),
    mercenary: Object.freeze(["shoot", "grenade"]),
    hunter: Object.freeze(["mark", "shot_correction", "shoot", "poach"]),
    brawler: Object.freeze([]),
    gambler: Object.freeze(["shoot", "coin_toss"]),
    soul_etcher: Object.freeze(["shoot", "absorb", "point"])
});

const CLASS_COMBAT_ACTIONS = Object.freeze({
    brawler: Object.freeze(["stinger", "athletics"])
});

const DISCIPLINE_ABILITIES = Object.freeze({
    dosa: Object.freeze({
        occultism: Object.freeze(["embalm"]),
        purification: Object.freeze(["purify", "osmose"])
    }),
    mercenary: Object.freeze({
        combat_stim: Object.freeze(["adrenaline", "sedative"]),
        bullet_arts: Object.freeze(["craft_bullet", "fire_shot", "ice_shot"])
    }),
    hunter: Object.freeze({
        hound: Object.freeze(["eat", "roar", "swipe"]),
        hunt: Object.freeze(["bodyguard", "assault"])
    }),
    brawler: Object.freeze({
        stance: Object.freeze(["guard_stance", "release", "killer_stance"])
    }),
    gambler: Object.freeze({
        miser: Object.freeze(["haggle", "bribe", "extort"]),
        twelve_chambers: Object.freeze(["twelve_chambers"])
    }),
    soul_etcher: Object.freeze({
        homunculus_arts: Object.freeze(["homunculus_arts", "crystallize", "process", "prime_detonate"]),
        body_horror: Object.freeze(["body_horror_heart"])
    })
});

const EXECUTABLE_DISCIPLINE_ABILITIES = Object.freeze({
    hunter: Object.freeze({
        hound: Object.freeze(["eat", "roar", "swipe"]),
        hunt: Object.freeze(["bodyguard", "assault"])
    }),
    gambler: Object.freeze({
        miser: Object.freeze(["haggle", "bribe", "extort"]),
        twelve_chambers: Object.freeze(["twelve_chambers"])
    }),
    soul_etcher: Object.freeze({
        homunculus_arts: Object.freeze(["homunculus_arts", "crystallize", "process", "prime_detonate"]),
        body_horror: Object.freeze(["body_horror_heart"])
    }),
    mercenary: Object.freeze({
        combat_stim: Object.freeze(["adrenaline", "sedative"]),
        bullet_arts: Object.freeze(["craft_bullet", "fire_shot", "ice_shot"])
    }),
    brawler: Object.freeze({
        stance: Object.freeze(["guard_stance", "release", "killer_stance"])
    })
});

const EXECUTABLE_CLASS_ABILITIES = Object.freeze({
    mercenary: Object.freeze(["shoot", "grenade"]),
    hunter: Object.freeze(["mark", "shot_correction", "shoot", "poach"]),
    brawler: Object.freeze([]),
    gambler: Object.freeze(["shoot", "coin_toss"]),
    soul_etcher: Object.freeze(["shoot", "absorb", "point"])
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
        return normalizeClassId(player.class || "dosa");
    }

    function getClassSkills(classId = getActiveClassId()) {
        return [...(CLASS_ABILITIES[normalizeClassId(classId)] || [])];
    }

    function getDisciplineSkills(classId = getActiveClassId(), disciplineId = null) {
        const disciplines = DISCIPLINE_ABILITIES[normalizeClassId(classId)] || {};
        if (disciplineId) return [...(disciplines[normalizeClassId(disciplineId)] || [])];
        return [...new Set(Object.values(disciplines).flat())];
    }

    function getExecutableDisciplineSkills(classId = getActiveClassId(), disciplineId = null) {
        const disciplines = EXECUTABLE_DISCIPLINE_ABILITIES[normalizeClassId(classId)] || {};
        if (disciplineId) return [...(disciplines[normalizeClassId(disciplineId)] || [])];
        return [...new Set(Object.values(disciplines).flat())];
    }

    function hasClassSkill(classId, skillId) {
        return getClassSkills(classId).includes(
            typeof skillId === "string" ? skillId.trim().toLowerCase() : ""
        );
    }

    function hasDisciplineSkill(classId, disciplineId, skillId) {
        return getDisciplineSkills(classId, disciplineId).includes(
            typeof skillId === "string" ? skillId.trim().toLowerCase() : ""
        );
    }

    function canExecuteDisciplineSkill(classId, disciplineId, skillId) {
        return getExecutableDisciplineSkills(classId, disciplineId).includes(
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

        if ((CLASS_COMBAT_ACTIONS[activeClassId] || []).includes(action.actionId)) {
            return createValidationResult(true, null, {
                classId: activeClassId,
                category: "combat_action",
                skillId: action.actionId
            });
        }

        if (hasClassSkill(activeClassId, action.actionId)) {
            if (!(EXECUTABLE_CLASS_ABILITIES[activeClassId] || []).includes(action.actionId)) {
                return createValidationResult(false, "This class ability is registered, but its runtime effect is not yet executable.");
            }
            return createValidationResult(true, null, {
                classId: activeClassId,
                category: "class",
                skillId: action.actionId
            });
        }

        const disciplineSkillId = typeof action.actionId === "string"
            ? action.actionId.trim().toLowerCase()
            : "";
        const houndState = gameStateAuthority?.getPlayerState?.()?.hound;
        if (disciplineSkillId === "eat" && houndState?.humanForm !== true) {
            return createValidationResult(false, "Hound can use Eat only in human form.");
        }
        const disciplineEntry = Object.entries(DISCIPLINE_ABILITIES[activeClassId] || {})
            .find(([, skills]) => skills.includes(disciplineSkillId));
        if (!disciplineEntry) {
            return createValidationResult(false, "The active class does not provide this discipline ability.");
        }

        const [disciplineId] = disciplineEntry;
        if (!canExecuteDisciplineSkill(activeClassId, disciplineId, disciplineSkillId)) {
            return createValidationResult(false, "This discipline ability is registered, but its runtime effect is not yet executable.");
        }

        return createValidationResult(true, null, {
            classId: activeClassId,
            disciplineId: disciplineId,
            category: "discipline",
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
        getDisciplineSkills,
        hasClassSkill,
        hasDisciplineSkill,
        canExecuteDisciplineSkill,
        validateAction
    });
}

export {
    AUTHORITY_ID,
    AUTHORITY_VERSION,
    CLASS_ABILITIES,
    DISCIPLINE_ABILITIES,
    CLASS_COMBAT_ACTIONS,
    EXECUTABLE_DISCIPLINE_ABILITIES,
    EXECUTABLE_CLASS_ABILITIES,
    createPlayerClassCombatAuthority
};

export default createPlayerClassCombatAuthority;
