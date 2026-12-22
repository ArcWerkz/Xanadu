
"use strict";

/* =========================================================
   XANADU
   COMBAT AUTHORITY

   Authority: 07_GAMEPLAY / COMBAT
   File: COMBAT_AUTHORITY.js

   Version: 1.3.0

   Responsibilities:
   - Connect combat to Gameplay State Authority.
   - Initialize Player and Doggo combat actors.
   - Resolve actor skill availability.
   - Distinguish inherent, acquired, commanded,
     autonomous, and shared skills.
   - Use the canonical shared skill registry.
   - Validate skill-use requests.
   - Provide combat readiness information.
   - Expose a common interface for future combat execution.

   Access principle:
   - All actors reference the same skill registry.
   - Actor skill groups determine current availability.
   - Registry membership does not grant permission.
   - Skill categories do not impose actor restrictions.

   Does not:
   - Own persistent Player or Doggo statistics.
   - Define skill costs or effects.
   - Apply damage.
   - Manage enemy encounters.
   - Advance combat turns.
   ========================================================= */

import COMBAT_ACTORS, {
    ACTOR_IDS,
    getActor,
    getCombatActors,
    getActorSkills,
    isActorAvailable
} from "./COMBAT_ACTORS.js";

import SKILL_POOL from "./SKILL_POOL.js";

const AUTHORITY_ID = "COMBAT";
const AUTHORITY_VERSION = "1.3.0";

/* =========================================================
   INTERNAL STATE
   ========================================================= */

const state = {
    status: "uninitialized",
    error: null,

    gameplay: null,
    actors: null,
    context: null
};

/* =========================================================
   SKILL GROUPS
   ========================================================= */

const SKILL_GROUPS = Object.freeze([
    "inherent",
    "acquired",
    "commanded",
    "autonomous",
    "shared"
]);

/* =========================================================
   VALIDATION
   ========================================================= */

function assertGameplayAuthority(gameplay) {
    if (!gameplay) {
        throw new Error(
            "[XANADU] Combat requires Gameplay State Authority."
        );
    }

    const requiredMethods = [
        "getState",
        "getPlayerState",
        "getDoggoState",
        "subscribe"
    ];

    for (const method of requiredMethods) {
        if (typeof gameplay[method] !== "function") {
            throw new Error(
                `[XANADU] Gameplay Authority is missing ${method}().`
            );
        }
    }
}

function assertReady() {
    if (
        state.status !== "initialized" &&
        state.status !== "started"
    ) {
        throw new Error(
            `[XANADU] Combat Authority is not ready: ${state.status}`
        );
    }
}

function isKnownActor(actorId) {
    return Object.values(ACTOR_IDS).includes(actorId);
}

/* =========================================================
   GAMEPLAY CONNECTION
   ========================================================= */

function resolveGameplayAuthority(context) {
    return (
        context?.getAuthority?.("gameplay") ||
        context?.runtime?.getAuthority?.("gameplay") ||
        null
    );
}

function refreshActors() {
    if (!state.gameplay) {
        return null;
    }

    const gameState = state.gameplay.getState();

    state.actors = getCombatActors(gameState);

    return state.actors;
}

/* =========================================================
   ACTOR ACCESS
   ========================================================= */

function getActors() {
    assertReady();

    refreshActors();

    return state.actors;
}

function getPlayer() {
    assertReady();

    const gameState = state.gameplay.getState();

    return getActor(
        ACTOR_IDS.PLAYER,
        gameState
    );
}

function getDoggo() {
    assertReady();

    const gameState = state.gameplay.getState();

    return getActor(
        ACTOR_IDS.DOGGO,
        gameState
    );
}

function getActorStatus(actorId) {
    assertReady();

    const gameState = state.gameplay.getState();

    return Object.freeze({
        actor: getActor(actorId, gameState),
        available: isActorAvailable(actorId, gameState)
    });
}

/* =========================================================
   SKILL GROUP NORMALIZATION
   ========================================================= */

function normalizeSkillIds(skillIds) {
    if (!Array.isArray(skillIds)) {
        return [];
    }

    return skillIds
        .map(entry => {
            if (typeof entry === "string") {
                return entry;
            }

            if (
                entry &&
                typeof entry === "object" &&
                typeof entry.id === "string"
            ) {
                return entry.id;
            }

            return null;
        })
        .filter(Boolean);
}

/* =========================================================
   SKILL ACCESS
   ========================================================= */

function getAvailableSkills(actorId) {
    assertReady();

    if (!isKnownActor(actorId)) {
        return [];
    }

    const gameState = state.gameplay.getState();

    if (!isActorAvailable(actorId, gameState)) {
        return [];
    }

    const actorSkills = getActorSkills(
        actorId,
        gameState
    );

    if (!actorSkills) {
        return [];
    }

    const available = [];
    const registered = new Set();

    for (const group of SKILL_GROUPS) {
        const skillIds = normalizeSkillIds(
            actorSkills[group]
        );

        for (const skillId of skillIds) {
            if (registered.has(skillId)) {
                continue;
            }

            const skill = SKILL_POOL.getSkill(skillId);

            if (!skill) {
                continue;
            }

            if (
                actorId !== ACTOR_IDS.DOGGO &&
                SKILL_POOL.getDoggoExclusiveSpells().includes(skillId)
            ) {
                continue;
            }

            registered.add(skillId);

            available.push(
                Object.freeze({
                    ...skill,
                    accessType: group
                })
            );
        }
    }

    return available;
}

/* =========================================================
   SKILL-USE VALIDATION
   ========================================================= */

function createValidationResult(
    valid,
    reason,
    actorId,
    skillId,
    skill = null,
    accessType = null
) {
    return Object.freeze({
        valid,
        reason,
        actorId,
        skillId,
        skill,
        accessType
    });
}

function validateSkillUse(actorId, skillId) {
    assertReady();

    if (!isKnownActor(actorId)) {
        return createValidationResult(
            false,
            "unknown_actor",
            actorId,
            skillId
        );
    }

    if (
        typeof skillId !== "string" ||
        !skillId.trim()
    ) {
        return createValidationResult(
            false,
            "invalid_skill_id",
            actorId,
            skillId
        );
    }

    const normalizedSkillId = skillId.trim();

    const skill = SKILL_POOL.getSkill(
        normalizedSkillId
    );

    if (!skill) {
        return createValidationResult(
            false,
            "unknown_skill",
            actorId,
            normalizedSkillId
        );
    }

    const gameState = state.gameplay.getState();

    if (!isActorAvailable(actorId, gameState)) {
        return createValidationResult(
            false,
            "actor_unavailable",
            actorId,
            normalizedSkillId,
            skill
        );
    }

    const availableSkills = getAvailableSkills(actorId);

    const availableSkill = availableSkills.find(
        entry => entry.id === normalizedSkillId
    );

    if (!availableSkill) {
        return createValidationResult(
            false,
            "skill_unavailable_to_actor",
            actorId,
            normalizedSkillId,
            skill
        );
    }

    return createValidationResult(
        true,
        null,
        actorId,
        normalizedSkillId,
        skill,
        availableSkill.accessType
    );
}

function canUseSkill(actorId, skillId) {
    return validateSkillUse(actorId, skillId).valid;
}

/* =========================================================
   SKILL LOOKUP
   ========================================================= */

function getSkill(skillId) {
    return SKILL_POOL.getSkill(skillId);
}

function getSkillPool() {
    return SKILL_POOL.getAllSkills();
}

/* =========================================================
   COMBAT READINESS
   ========================================================= */

function getCombatReadiness() {
    assertReady();

    const gameState = state.gameplay.getState();

    const playerAvailable = isActorAvailable(
        ACTOR_IDS.PLAYER,
        gameState
    );

    const doggoAvailable = isActorAvailable(
        ACTOR_IDS.DOGGO,
        gameState
    );

    return Object.freeze({
        ready: playerAvailable,

        player: Object.freeze({
            available: playerAvailable,
            skills: getAvailableSkills(ACTOR_IDS.PLAYER)
        }),

        doggo: Object.freeze({
            available: doggoAvailable,
            skills: getAvailableSkills(ACTOR_IDS.DOGGO)
        })
    });
}

/* =========================================================
   GAMEPLAY STATE SUBSCRIPTION
   ========================================================= */

let unsubscribeGameplay = null;

function handleGameplayUpdate() {
    refreshActors();
}

/* =========================================================
   INITIALIZATION
   ========================================================= */

function initialize(context = {}) {
    if (
        state.status === "initialized" ||
        state.status === "started"
    ) {
        return getStatus();
    }

    try {
        const gameplay = resolveGameplayAuthority(context);

        assertGameplayAuthority(gameplay);

        state.gameplay = gameplay;
        state.context = context;

        refreshActors();

        unsubscribeGameplay = gameplay.subscribe(
            handleGameplayUpdate
        );

        state.status = "initialized";
        state.error = null;

        console.info(
            "[XANADU] Combat Authority initialized.",
            {
                version: AUTHORITY_VERSION,
                actors: Object.keys(ACTOR_IDS),
                skills: SKILL_POOL.getAllSkills().length,
                gameplayConnected: true,
                sharedSkillPool: true,
                skillValidation: true
            }
        );

        return getStatus();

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
        return getStatus();
    }

    if (state.status !== "initialized") {
        throw new Error(
            `[XANADU] Cannot start Combat Authority: ${state.status}`
        );
    }

    refreshActors();

    state.status = "started";

    console.info(
        "[XANADU] Combat Authority started."
    );

    return getStatus();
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

        gameplayConnected: Boolean(state.gameplay),

        actorCount: state.actors
            ? Object.keys(state.actors).length
            : 0,

        skillCount: SKILL_POOL.getAllSkills().length,

        sharedSkillPool: true,

        skillValidation: true,

        error: state.error
            ? state.error.message
            : null
    });
}

/* =========================================================
   SHUTDOWN
   ========================================================= */

function shutdown() {
    if (typeof unsubscribeGameplay === "function") {
        unsubscribeGameplay();
        unsubscribeGameplay = null;
    }

    state.gameplay = null;
    state.actors = null;
    state.context = null;

    state.status = "uninitialized";
    state.error = null;

    console.info(
        "[XANADU] Combat Authority shut down."
    );

    return getStatus();
}

/* =========================================================
   AUTHORITY EXPORT
   ========================================================= */

export const COMBAT_AUTHORITY = Object.freeze({
    id: AUTHORITY_ID,
    version: AUTHORITY_VERSION,

    initialize,
    start,
    shutdown,
    getStatus,

    getActors,
    getPlayer,
    getDoggo,
    getActorStatus,

    getAvailableSkills,
    canUseSkill,
    validateSkillUse,

    getSkill,
    getSkillPool,

    getCombatReadiness
});

export {
    initialize,
    start,
    shutdown,
    getStatus,

    getActors,
    getPlayer,
    getDoggo,
    getActorStatus,

    getAvailableSkills,
    canUseSkill,
    validateSkillUse,

    getSkill,
    getSkillPool,

    getCombatReadiness
};

export default COMBAT_AUTHORITY;
