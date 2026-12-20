
"use strict";

/* =========================================================
   XANADU
   SHARED SKILL POOL

   Authority: 07_GAMEPLAY / COMBAT
   File: SKILL_POOL.js

   Version: 1.0.0

   Responsibilities:
   - Maintain canonical skill definitions.
   - Provide a shared registry for all combat actors.
   - Identify skill ownership and access classifications.
   - Allow future enemies to reference the same pool.
   - Prevent duplicate skill definitions.

   Does not:
   - Execute skills.
   - Apply damage or conditions.
   - Define resource costs.
   - Determine turn order.
   - Invent skill effects.
   ========================================================= */

const MODULE_ID = "SKILL_POOL";
const MODULE_VERSION = "1.0.0";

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
   SKILL DEFINITIONS
   ========================================================= */

const SKILL_DEFINITIONS = [
    {
        id: "burn",
        name: "Burn",
        category: SKILL_CATEGORIES.ONMYOJI,
        access: ["player"]
    },
    {
        id: "shield",
        name: "Shield",
        category: SKILL_CATEGORIES.ONMYOJI,
        access: ["player"]
    },
    {
        id: "inspect",
        name: "Inspect",
        category: SKILL_CATEGORIES.ONMYOJI,
        access: ["player"]
    },
    {
        id: "gnash",
        name: "Gnash",
        category: SKILL_CATEGORIES.COMMANDED,
        access: ["doggo"]
    },
    {
        id: "swipe",
        name: "Swipe",
        category: SKILL_CATEGORIES.COMMANDED,
        access: ["doggo"]
    },
    {
        id: "bite",
        name: "Bite",
        category: SKILL_CATEGORIES.AUTONOMOUS,
        access: ["doggo"]
    },
    {
        id: "scratch_fleas",
        name: "Scratch Fleas",
        category: SKILL_CATEGORIES.AUTONOMOUS,
        access: ["doggo"]
    },
    {
        id: "entice",
        name: "Entice",
        category: SKILL_CATEGORIES.SPELL,
        access: ["player"]
    },
    {
        id: "embolden",
        name: "Embolden",
        category: SKILL_CATEGORIES.SPELL,
        access: ["player"]
    },
    {
        id: "enthrall",
        name: "Enthrall",
        category: SKILL_CATEGORIES.SPELL,
        access: ["player"]
    },
    {
        id: "vigilance",
        name: "Vigilance",
        category: SKILL_CATEGORIES.SPELL,
        access: ["player"]
    },
    {
        id: "inspired",
        name: "Inspired",
        category: SKILL_CATEGORIES.SPELL,
        access: ["player"]
    },
    {
        id: "restore",
        name: "Restore",
        category: SKILL_CATEGORIES.SPELL,
        access: ["player"]
    },
    {
        id: "renew",
        name: "Renew",
        category: SKILL_CATEGORIES.SPELL,
        access: ["player"]
    }
];

/* =========================================================
   REGISTRY
   ========================================================= */

const skillRegistry = new Map();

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

    if (
        !Array.isArray(definition.access) ||
        definition.access.length === 0 ||
        definition.access.some(
            actor => typeof actor !== "string" || !actor.trim()
        )
    ) {
        throw new TypeError(
            `[XANADU] Skill ${definition.id} requires valid access declarations.`
        );
    }

    return Object.freeze({
        id: definition.id,
        name: definition.name,
        category: definition.category,
        access: Object.freeze([...definition.access])
    });
}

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
    const skill = skillRegistry.get(skillId);

    return skill || null;
}

export function getAllSkills() {
    return [...skillRegistry.values()];
}

export function getSkillsByCategory(category) {
    if (!Object.values(SKILL_CATEGORIES).includes(category)) {
        throw new Error(
            `[XANADU] Unknown skill category: ${category}`
        );
    }

    return getAllSkills().filter(
        skill => skill.category === category
    );
}

export function getSkillsForActor(actorId) {
    if (
        typeof actorId !== "string" ||
        !actorId.trim()
    ) {
        throw new TypeError(
            "[XANADU] Actor ID is required."
        );
    }

    return getAllSkills().filter(
        skill => skill.access.includes(actorId)
    );
}

/* =========================================================
   SKILL ACCESS
   ========================================================= */

export function actorCanAccessSkill(actorId, skillId) {
    const skill = getSkill(skillId);

    if (!skill) {
        return false;
    }

    return skill.access.includes(actorId);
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
        skillCount: skillRegistry.size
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
