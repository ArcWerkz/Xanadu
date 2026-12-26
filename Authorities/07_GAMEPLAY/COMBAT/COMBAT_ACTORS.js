
"use strict";

/* =========================================================
   XANADU
   COMBAT ACTORS

   Authority: 07_GAMEPLAY / COMBAT
   File: COMBAT_ACTORS.js

   Version: 1.3.3

   Responsibilities:
   - Define Player and Doggo combat identities.
   - Define their inherent skill access.
   - Define commanded and autonomous actions.
   - Retrieve current actor statistics from Game State.
   - Provide a common actor interface for combat.

   Access principle:
   - Actor loadouts determine available skills.
   - Skill classifications are defined in SKILL_POOL.
   - Commanded actions are an actor access group.
   - Yōma-exclusive skills are not Doggo-exclusive.
   - Doggo's autonomous actions remain Doggo-exclusive.

   Does not:
   - Apply damage.
   - Execute skills.
   - Determine skill costs or effects.
   - Manage turns or encounters.
   - Define enemies.
   - Duplicate persistent gameplay statistics.
   ========================================================= */

const MODULE_ID = "COMBAT_ACTORS";
const MODULE_VERSION = "1.4.0";

/* Current class abilities are shared by combat access and the interface. */
export const PLAYER_CLASS_ABILITIES = Object.freeze({
    onmyoji: Object.freeze(["burn", "shield"]),
    mercenary: Object.freeze(["shoot", "grenade"]),
    hunter: Object.freeze(["mark", "shot_correction", "shoot", "poach"]),
    brawler: Object.freeze([]),
    gambler: Object.freeze(["shoot", "coin_toss"]),
    soul_etcher: Object.freeze(["crystalize", "substitute"])
});

export const PLAYER_COMBAT_ACTIONS = Object.freeze({
    brawler: Object.freeze(["pummel", "stinger", "athletics"]),
    gambler: Object.freeze(["take_cover"])
});

export const PLAYER_DISCIPLINE_ABILITIES = Object.freeze({
    onmyoji: Object.freeze({
        occultism: Object.freeze(["embalm", "create_tarot", "fuse_tarots"]),
        purification: Object.freeze(["seal", "osmose", "transmog"])
    }),
    mercenary: Object.freeze({
        combat_stim: Object.freeze(["adrenaline", "sedative"]),
        bullet_arts: Object.freeze(["craft_bullet", "fire_shot", "ice_shot"])
    }),
    hunter: Object.freeze({ hunt: Object.freeze(["bodyguard", "assault"]) }),
    brawler: Object.freeze({
        stance: Object.freeze(["guard_stance", "release", "killer_stance"])
    }),
    gambler: Object.freeze({
        miser: Object.freeze(["haggle", "bribe", "extort"]),
        twelve_chambers: Object.freeze(["twelve_chambers"])
    }),
    soul_etcher: Object.freeze({
        homunculus_arts: Object.freeze(["homunculus_arts"]),
        body_horror: Object.freeze(["body_horror"])
    })
});


/* =========================================================
   ACTOR IDENTIFIERS
========================================================= */

export const ACTOR_IDS = Object.freeze({
    PLAYER: "player",
    DOGGO: "doggo"
});

/* =========================================================
   PLAYER DEFINITION
========================================================= */

const PLAYER_DEFINITION = Object.freeze({
    id: ACTOR_IDS.PLAYER,

    name: "Onmyoji",

    type: "player",

    class: "onmyoji",

    role: "occult_practitioner",

    abilityAccess: Object.freeze({
        inherent: Object.freeze(["guard"])
    }),

    skillAccess: Object.freeze({
        inherent: Object.freeze([
            "burn",
            "shield"
        ]),

        acquired: "abilities"
    }),

    resources: Object.freeze([
        "hp",
        "mp"
    ])
});

/* =========================================================
   DOGGO DEFINITION
========================================================= */

const DOGGO_DEFINITION = Object.freeze({
    id: ACTOR_IDS.DOGGO,

    name: "Doggo",

    type: "companion",

    species: "yoma",

    role: "physical_attacker",

    abilityAccess: Object.freeze({
        inherent: Object.freeze(["guard"])
    }),

    skillAccess: Object.freeze({

        /*
         * Commanded actions are skills the Player can
         * direct Doggo to perform.
         *
         * Gnash and Swipe belong to the shared Yōma skill
         * classification in SKILL_POOL.
         */
        commanded: Object.freeze([
            "gnash",
            "swipe"
        ]),

        /*
         * Autonomous actions are exclusive to Doggo.
         * They are not part of the shared Yōma skill pool.
         */
        autonomous: Object.freeze([
            "bite",
            "scratch_fleas"
        ])
    }),

    resources: Object.freeze([
        "hp",
        "gp"
    ]),

    presence: Object.freeze({
        stateProperty: "present",
        defeatedAtZeroHp: true
    })
});

/* =========================================================
   ACTOR DEFINITIONS
========================================================= */

const ACTOR_DEFINITIONS = Object.freeze({
    [ACTOR_IDS.PLAYER]: PLAYER_DEFINITION,
    [ACTOR_IDS.DOGGO]: DOGGO_DEFINITION
});

/* =========================================================
   VALIDATION
========================================================= */

function assertGameState(gameState) {
    if (
        !gameState ||
        typeof gameState !== "object" ||
        Array.isArray(gameState)
    ) {
        throw new TypeError(
            "[XANADU] Combat Actors requires a valid gameplay state."
        );
    }

    if (
        !gameState.player ||
        typeof gameState.player !== "object"
    ) {
        throw new TypeError(
            "[XANADU] Player state is unavailable."
        );
    }

    if (
        !gameState.doggo ||
        typeof gameState.doggo !== "object"
    ) {
        throw new TypeError(
            "[XANADU] Doggo state is unavailable."
        );
    }
}

function assertActorId(actorId) {
    if (!ACTOR_DEFINITIONS[actorId]) {
        throw new Error(
            `[XANADU] Unknown combat actor: ${actorId}`
        );
    }
}

/* =========================================================
   ACTOR STATE
========================================================= */

function getActorState(actorId, gameState) {
    assertActorId(actorId);
    assertGameState(gameState);

    return gameState[actorId];
}

/* =========================================================
   ACTOR AVAILABILITY
========================================================= */

export function isActorAvailable(actorId, gameState) {
    const actorState = getActorState(actorId, gameState);

    if (actorId === ACTOR_IDS.PLAYER) {
        return actorState.hp > 0;
    }

    if (actorId === ACTOR_IDS.DOGGO) {
        return (
            actorState.present === true &&
            actorState.hp > 0
        );
    }

    return false;
}

/* =========================================================
   SKILL ACCESS
========================================================= */

export function getActorSkills(actorId, gameState) {
    assertActorId(actorId);
    assertGameState(gameState);

    const definition = ACTOR_DEFINITIONS[actorId];

    if (actorId === ACTOR_IDS.PLAYER) {
        const currentClass =
            gameState.player.class || definition.class;

        const playerAbilities = Array.isArray(gameState.abilities)
            ? gameState.abilities
                .map(item => {
                    return typeof item === "string"
                        ? item
                        : item?.id;
                })
                .filter(Boolean)
            : [];

        const classAbilities = [
            ...(PLAYER_CLASS_ABILITIES[currentClass] ?? [])
        ];
        const disciplineGroups = PLAYER_DISCIPLINE_ABILITIES[currentClass] || {};
        const disciplineAbilities = [
            ...new Set(Object.values(disciplineGroups).flat())
        ];
        const inherentAbilities = [...new Set([...classAbilities, ...disciplineAbilities])];

        const abilities = [...new Set([
            ...playerAbilities,
            ...inherentAbilities
        ])];

        return {
            abilities,
            inherent: inherentAbilities,
            acquired: playerAbilities,
            player: playerAbilities,
            class: classAbilities,
            discipline: disciplineAbilities,
            disciplines: Object.fromEntries(
                Object.entries(disciplineGroups).map(([disciplineId, skills]) => [disciplineId, [...skills]])
            ),
            currentClass,
        };
    }

    const acquiredSkills = [...new Set([
        ...(Array.isArray(gameState.doggo.acquiredSkills) ? gameState.doggo.acquiredSkills : []),
        ...(Array.isArray(gameState.doggo.spellbookSkills) ? gameState.doggo.spellbookSkills : [])
    ].filter(skillId => typeof skillId === "string" && skillId.trim()))];

    return {
        commanded: [
            ...new Set([
                ...definition.skillAccess.commanded,
                ...acquiredSkills
            ])
        ],

        acquired: [...acquiredSkills],

        autonomous: [
            ...definition.skillAccess.autonomous
        ],

        abilities: [...(definition.abilityAccess?.inherent || [])]
    };
}

/* =========================================================
   ACTOR SNAPSHOTS
========================================================= */

export function getActor(actorId, gameState) {
    assertActorId(actorId);
    assertGameState(gameState);

    const definition = ACTOR_DEFINITIONS[actorId];
    const actorState = getActorState(actorId, gameState);

    return Object.freeze({
        id: definition.id,

        name: actorState.name || definition.name,

        type: definition.type,

        species: definition.species || null,

        class: actorState.class || definition.class || null,

        role: definition.role,

        available: isActorAvailable(actorId, gameState),

        stats: Object.freeze({
            ...actorState
        }),

        skills: Object.freeze(
            getActorSkills(actorId, gameState)
        ),

        resources: [...definition.resources]
    });
}

/* =========================================================
   ALL COMBAT ACTORS
========================================================= */

export function getCombatActors(gameState) {
    assertGameState(gameState);

    return Object.freeze({
        player: getActor(
            ACTOR_IDS.PLAYER,
            gameState
        ),

        doggo: getActor(
            ACTOR_IDS.DOGGO,
            gameState
        )
    });
}

/* =========================================================
   ACTOR DEFINITIONS
========================================================= */

export function getActorDefinition(actorId) {
    assertActorId(actorId);

    return ACTOR_DEFINITIONS[actorId];
}

export function getActorDefinitions() {
    return ACTOR_DEFINITIONS;
}

/* =========================================================
   MODULE INFORMATION
========================================================= */

export function getModuleStatus() {
    return Object.freeze({
        id: MODULE_ID,
        version: MODULE_VERSION,
        ready: true,
        actors: Object.keys(ACTOR_DEFINITIONS)
    });
}

/* =========================================================
   DEFAULT EXPORT
========================================================= */

const COMBAT_ACTORS = Object.freeze({
    id: MODULE_ID,
    version: MODULE_VERSION,

    ACTOR_IDS,

    getActor,
    getCombatActors,

    getActorSkills,
    getActorDefinition,
    getActorDefinitions,

    isActorAvailable,
    getModuleStatus
});

export default COMBAT_ACTORS;
