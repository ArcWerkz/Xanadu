
"use strict";

/* =========================================================
   XANADU
   COMBAT ACTORS

   Authority: 07_GAMEPLAY / COMBAT
   File: COMBAT_ACTORS.js

   Version: 1.0.0

   Responsibilities:
   - Define Player and Doggo combat identities.
   - Identify class-inherent and commanded skills.
   - Identify autonomous Doggo skills.
   - Retrieve current actor data from Gameplay State.
   - Provide a common actor interface for combat systems.

   Does not:
   - Store or duplicate actor statistics.
   - Define skill effects, damage, or costs.
   - Execute combat actions.
   - Define enemy actors.
   ========================================================= */

const MODULE_ID = "COMBAT_ACTORS";
const MODULE_VERSION = "1.0.0";

/* =========================================================
   ACTOR DEFINITIONS

   Skill identifiers reference the shared skill pool.
   These entries establish access only.
   They do not define skill mechanics.
   ========================================================= */

const ACTOR_DEFINITIONS = Object.freeze({

    PLAYER: Object.freeze({
        id: "player",
        name: "Onmyoji",
        actorType: "player",
        classId: "onmyoji",

        skillAccess: Object.freeze({
            inherent: Object.freeze([
                "burn",
                "shield",
                "inspect"
            ]),

            commanded: Object.freeze([]),

            autonomous: Object.freeze([])
        }),

        stateAccessor: "getPlayerState"
    }),

    DOGGO: Object.freeze({
        id: "doggo",
        name: "Doggo",
        actorType: "companion",

        skillAccess: Object.freeze({
            inherent: Object.freeze([]),

            commanded: Object.freeze([
                "gnash",
                "swipe"
            ]),

            autonomous: Object.freeze([
                "bite",
                "scratch_fleas"
            ])
        }),

        stateAccessor: "getDoggoState"
    })

});

/* =========================================================
   ACTOR LOOKUP
   ========================================================= */

function normalizeActorId(actorId) {
    if (typeof actorId !== "string") {
        throw new TypeError(
            "[XANADU] Actor ID must be a string."
        );
    }

    return actorId.trim().toLowerCase();
}

function getActorDefinition(actorId) {
    const id = normalizeActorId(actorId);

    const definition = Object.values(ACTOR_DEFINITIONS)
        .find(actor => actor.id === id);

    if (!definition) {
        throw new Error(
            `[XANADU] Unknown combat actor: ${actorId}`
        );
    }

    return definition;
}

/* =========================================================
   SKILL ACCESS
   ========================================================= */

function getActorSkillAccess(actorId) {
    const actor = getActorDefinition(actorId);

    return {
        inherent: [...actor.skillAccess.inherent],
        commanded: [...actor.skillAccess.commanded],
        autonomous: [...actor.skillAccess.autonomous]
    };
}

function getActorSkillIds(actorId) {
    const access = getActorSkillAccess(actorId);

    return [
        ...access.inherent,
        ...access.commanded,
        ...access.autonomous
    ];
}

function canActorAccessSkill(actorId, skillId) {
    if (typeof skillId !== "string") {
        return false;
    }

    return getActorSkillIds(actorId)
        .includes(skillId.trim().toLowerCase());
}

/* =========================================================
   GAMEPLAY STATE CONNECTION
   ========================================================= */

function getActorState(gameplay, actorId) {
    if (
        !gameplay ||
        typeof gameplay !== "object"
    ) {
        throw new TypeError(
            "[XANADU] Gameplay State Authority is required."
        );
    }

    const actor = getActorDefinition(actorId);
    const accessor = gameplay[actor.stateAccessor];

    if (typeof accessor !== "function") {
        throw new Error(
            `[XANADU] Gameplay Authority does not provide ${actor.stateAccessor}().`
        );
    }

    return accessor.call(gameplay);
}

/* =========================================================
   ACTOR PROFILE
   ========================================================= */

function getActorProfile(gameplay, actorId) {
    const definition = getActorDefinition(actorId);
    const actorState = getActorState(gameplay, actorId);

    return {
        id: definition.id,
        name: actorState.name || definition.name,
        actorType: definition.actorType,
        classId: definition.classId || null,

        state: actorState,

        skillAccess: getActorSkillAccess(definition.id)
    };
}

/* =========================================================
   ACTOR LIST
   ========================================================= */

function getActorIds() {
    return Object.values(ACTOR_DEFINITIONS)
        .map(actor => actor.id);
}

/* =========================================================
   MODULE STATUS
   ========================================================= */

function getStatus() {
    return Object.freeze({
        id: MODULE_ID,
        version: MODULE_VERSION,
        ready: true,
        actors: getActorIds()
    });
}

/* =========================================================
   EXPORTS
   ========================================================= */

export {
    MODULE_ID,
    MODULE_VERSION,

    ACTOR_DEFINITIONS,

    getActorDefinition,
    getActorSkillAccess,
    getActorSkillIds,
    canActorAccessSkill,

    getActorState,
    getActorProfile,
    getActorIds,

    getStatus
};

export default Object.freeze({
    id: MODULE_ID,
    version: MODULE_VERSION,

    ACTOR_DEFINITIONS,

    getActorDefinition,
    getActorSkillAccess,
    getActorSkillIds,
    canActorAccessSkill,

    getActorState,
    getActorProfile,
    getActorIds,

    getStatus
});
