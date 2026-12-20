
"use strict";

/* =========================================================
   XANADU
   SHARED SKILL POOL

   Authority: 07_GAMEPLAY / COMBAT
   File: SKILL_POOL.js

   Version: 1.1.0

   Responsibilities:
   - Maintain canonical skill definitions.
   - Provide one shared registry for all combat actors.
   - Allow actors to reference skills by canonical ID.
   - Allow future enemies to reference the same pool.
   - Prevent duplicate skill definitions.

   Access principle:
   - Skills belong to the shared registry, not to actors.
   - Actor eligibility is determined outside this registry.
   - Actor loadouts and acquired skills determine availability.

   Does not:
   - Execute skills.
   - Apply damage or conditions.
   - Define resource costs.
   - Determine turn order.
   - Determine actor eligibility.
   - Invent skill effects.
   ========================================================= */

const MODULE_ID = "SKILL_POOL";
const MODULE_VERSION = "1.1.0";

/* =========================================================
   SKILL CATEGORIES
   ========================================================= */

export const SKILL_CATEGORIES = Object.freeze({
    ONMYOJI: "onmyoji",
    COMMANDED: "commanded",
    AUTONOMOUS: "autonomous",
    SHARED: "shared",
    SPELL: "spell"
});

/* =========================================================
   CANONICAL SKILL DEFINITIONS

   No actor ownership or access restrictions are stored
   here. Every registered skill belongs to the same pool.
   ========================================================= */

const SKILL_DEFINITIONS = [
    {
        id: "burn",
        name: "Burn",
        category: SKILL_CATEGORIES.ONMYOJI
    },
    {
        id: "shield",
        name: "Shield",
        category: SKILL_CATEGORIES.ONMYOJI
    },
    {
        id: "inspect",
        name: "Inspect",
        category: SKILL_CATEGORIES.ONMYOJI
    },
    {
        id: "gnash",
        name: "Gnash",
        category: SKILL_CATEGORIES.COMMANDED
    },
    {
        id: "swipe",
        name: "Swipe",
        category: SKILL_CATEGORIES.COMMANDED
    },
    {
        id: "bite",
        name: "Bite",
        category: SKILL_CATEGORIES.AUTONOMOUS
    },
    {
        id: "scratch_fleas",
        name: "Scratch Fleas",
        category: SKILL_CATEGORIES.AUTONOMOUS
    },
    {
        id: "entice",
        name: "Entice",
        category: SKILL_CATEGORIES.SPELL
    },
    {
        id: "embolden",
        name: "Embolden",
        category: SKILL_CATEGORIES.SPELL
    },
    {
        id: "enthrall",
        name: "Enthrall",
        category: SKILL_CATEGORIES.SPELL
    },
    {
        id: "vigilance",
        name: "Vigilance",
        category: SKILL_CATEGORIES.SPELL
    },
    {
        id: "inspired",
        name: "Inspired",
        category: SKILL_CATEGORIES.SPELL
    },
    {
        id: "restore",
        name: "Restore",
        category: SKILL_CATEGORIES.SPELL
    },
    {
        id: "renew",
        name: "Renew",
        category: SKILL_CATEGORIES.SPELL
    }
];

/* =========================================================
   REGISTRY
   ========================================================= */

const skillRegistry = new Map();

/* =========================================================
   NORMALIZATION
   ========================================================= */

function normalizeDefinition(definition) {
    if (
        !definition ||
        typeof definition !== "object" ||
        Array.isArray(definition)
    ) {
        throw new TypeError(
            "[XANADU] Skill definition must be an object."
        );
    }

    if (
        typeof definition.id !== "string" ||
        !definition.id.trim()
    ) {
        throw new TypeError(
            "[XANADU] Skill definition requires an ID."
        );
    }

    if (
        typeof definition.name !== "string" ||
        !definition.name.trim()
    ) {
        throw new TypeError(
            "[XANADU] Skill definition requires a name."
        );
    }

    if (
        !Object.values(SKILL_CATEGORIES).includes(
            definition.category
        )
    ) {
        throw new TypeError(
            `[XANADU] Invalid skill category: ${definition.category}`
        );
    }

    return Object.freeze({
        id: definition.id.trim(),
        name: definition.name.trim(),
        category: definition.category
    });
}

/* =========================================================
   INITIAL REGISTRATION
   ========================================================= */

function registerInitialSkills() {
    for (const definition of SKILL_DEFINITIONS) {
        const skill = normalizeDefinition(definition);

        if (skillRegistry.has(skill.id)) {
            throw new Error(
                `[XANADU] Duplicate skill definition: ${skill.id}`
            );
        }

        skillRegistry.set(skill.id, skill);
    }
}

registerInitialSkills();

/* =========================================================
   SKILL LOOKUP
   ========================================================= */

export function getSkill(skillId) {
    if (typeof skillId !== "string") {
        return null;
    }

    return skillRegistry.get(skillId) || null;
}

export function getAllSkills() {
    return [...skillRegistry.values()];
}

export function getSkillsByCategory(category) {
    if (
        !Object.values(SKILL_CATEGORIES).includes(category)
    ) {
        throw new Error(
            `[XANADU] Unknown skill category: ${category}`
        );
    }

    return getAllSkills().filter(
        skill => skill.category === category
    );
}

/* =========================================================
   SHARED POOL ACCESS

   Compatibility method:
   getSkillsForActor(actorId) returns the shared registry.

   It does not determine which skills an actor can use.
   Actor eligibility belongs to the actor/combat layer.
   ========================================================= */

export function getSkillsForActor(actorId) {
    if (
        typeof actorId !== "string" ||
        !actorId.trim()
    ) {
        throw new TypeError(
            "[XANADU] Actor ID is required."
        );
    }

    return getAllSkills();
}

/* =========================================================
   REGISTRY MEMBERSHIP

   Compatibility method:
   actorCanAccessSkill(actorId, skillId) confirms that
   the skill exists in the shared pool.

   It does not grant actor eligibility. That determination
   belongs to the actor/combat layer.
   ========================================================= */

export function actorCanAccessSkill(actorId, skillId) {
    if (
        typeof actorId !== "string" ||
        !actorId.trim()
    ) {
        return false;
    }

    return skillRegistry.has(skillId);
}

/* =========================================================
   REGISTRATION
   ========================================================= */

export function registerSkill(definition) {
    const skill = normalizeDefinition(definition);

    if (skillRegistry.has(skill.id)) {
        throw new Error(
            `[XANADU] Skill already registered: ${skill.id}`
        );
    }

    skillRegistry.set(skill.id, skill);

    return skill;
}

/* =========================================================
   MODULE STATUS
   ========================================================= */

export function getModuleStatus() {
    return Object.freeze({
        id: MODULE_ID,
        version: MODULE_VERSION,
        ready: true,
        skillCount: skillRegistry.size,
        sharedPool: true,
        actorRestrictions: false
    });
}

/* =========================================================
   DEFAULT EXPORT
   ========================================================= */

const SKILL_POOL = Object.freeze({
    id: MODULE_ID,
    version: MODULE_VERSION,

    SKILL_CATEGORIES,

    getSkill,
    getAllSkills,
    getSkillsByCategory,
    getSkillsForActor,

    actorCanAccessSkill,

    registerSkill,

    getModuleStatus
});

export default SKILL_POOL;
