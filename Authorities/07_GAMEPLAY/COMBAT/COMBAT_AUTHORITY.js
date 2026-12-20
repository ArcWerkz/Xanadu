
"use strict";

/* =========================================================
   XANADU
   COMBAT AUTHORITY

   Authority: 07_GAMEPLAY / COMBAT
   File: COMBAT_AUTHORITY.js

   Version: 1.0.0

   Responsibilities:
   - Connect combat to Gameplay State Authority.
   - Initialize Player and Doggo combat actors.
   - Resolve actor skill access.
   - Distinguish inherent, acquired, commanded,
     and autonomous skills.
   - Provide combat readiness information.
   - Expose a common interface for future combat execution.

   Does not:
   - Own persistent Player or Doggo statistics.
   - Invent skill effects or costs.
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

import SKILL_POOL, {
    SKILL_CATEGORIES
} from "./SKILL_POOL.js";

const AUTHORITY_ID = "COMBAT";
const AUTHORITY_VERSION = "1.0.0";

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
   SKILL ACCESS
   ========================================================= */

function getAvailableSkills(actorId) {
    assertReady();

    const gameState = state.gameplay.getState();

    const actorSkills = getActorSkills(
        actorId,
        gameState
    );

    const available = [];

    if (actorId === ACTOR_IDS.PLAYER) {
        const inherent = actorSkills.inherent || [];
        const acquired = actorSkills.acquired || [];

        for (const skillId of inherent) {
            const skill = SKILL_POOL.getSkill(skillId);

            if (
                skill &&
                SKILL_POOL.actorCanAccessSkill(actorId, skillId)
            ) {
                available.push({
                    ...skill,
                    accessType: "inherent"
                });
            }
        }

        for (const skillId of acquired) {
            const skill = SKILL_POOL.getSkill(skillId);

            if (
                skill &&
                skill.category === SKILL_CATEGORIES.SPELL &&
                SKILL_POOL.actorCanAccessSkill(actorId, skillId)
            ) {
                available.push({
                    ...skill,
                    accessType: "acquired"
                });
            }
        }
    }

    if (actorId === ACTOR_IDS.DOGGO) {
        for (const skillId of actorSkills.commanded || []) {
            const skill = SKILL_POOL.getSkill(skillId);

            if (
                skill &&
                SKILL_POOL.actorCanAccessSkill(actorId, skillId)
            ) {
                available.push({
                    ...skill,
                    accessType: "commanded"
                });
            }
        }

        for (const skillId of actorSkills.autonomous || []) {
            const skill = SKILL_POOL.getSkill(skillId);

            if (
                skill &&
                SKILL_POOL.actorCanAccessSkill(actorId, skillId)
            ) {
                available.push({
                    ...skill,
                    accessType: "autonomous"
                });
            }
        }
    }

    return available;
}

function canUseSkill(actorId, skillId) {
    assertReady();

    const gameState = state.gameplay.getState();

    if (!isActorAvailable(actorId, gameState)) {
        return false;
    }

    const skill = SKILL_POOL.getSkill(skillId);

    if (!skill) {
        return false;
    }

    if (!SKILL_POOL.actorCanAccessSkill(actorId, skillId)) {
        return false;
    }

    const availableSkills = getAvailableSkills(actorId);

    return availableSkills.some(
        entry => entry.id === skillId
    );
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
                gameplayConnected: true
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

    getSkill,
    getSkillPool,

    getCombatReadiness
};

export default COMBAT_AUTHORITY;
