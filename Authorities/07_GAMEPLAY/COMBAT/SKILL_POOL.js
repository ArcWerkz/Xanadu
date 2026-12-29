
import {
    getSpellbook,
    getAllSpellbooks,
    getSpellbooksForSpell,
    getSpellbookConditions,
    getAllSpellbookConditions,
    getSpellbooksForCondition,
    getDogExclusiveSpells,
    getSpellbookStatus
} from "./SPELLBOOK_CATALOGUE.js";

"use strict";

/* =========================================================
   XANADU
   SHARED SKILL POOL

   Authority: 07_GAMEPLAY / COMBAT
   File: SKILL_POOL.js

   Version: 1.3.20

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
   - Skill classification does not determine allegiance.

   Does not:
   - Execute skills.
   - Apply damage or conditions.
   - Define resource costs.
   - Determine turn order.
   - Determine actor eligibility.
   - Define skill effects.
   ========================================================= */

const MODULE_ID = "SKILL_POOL";
const MODULE_VERSION = "1.3.20";

/* =========================================================
   SKILL CATEGORIES

   Categories describe the nature of a skill.

   They do not determine:
   - Actor eligibility.
   - Combat allegiance.
   - Whether an actor commands or autonomously performs
     an action.

   Compatibility aliases:
   COMMANDED -> YOMA
   SHARED    -> SPELL

   These aliases preserve compatibility with older modules.
   ========================================================= */

export {
    getSpellbook,
    getAllSpellbooks,
    getSpellbooksForSpell,
    getSpellbookConditions,
    getAllSpellbookConditions,
    getSpellbooksForCondition,
    getDogExclusiveSpells,
    getSpellbookStatus
};

export const SKILL_CATEGORIES = Object.freeze({
    DOSA: "dosa",
    YOMA: "yoma",
    AUTONOMOUS: "autonomous",
    SPELL: "spell",
    CONDITION: "condition",
    CLASS: "class",
    DISCIPLINE: "discipline",
    COMPANION: "companion",

    // Legacy compatibility aliases.
    COMMANDED: "yoma",
    SHARED: "spell"
});

/* =========================================================
   CANONICAL SKILL DEFINITIONS

   Every skill has one canonical ID and definition.

   Skill effects and resource costs belong in SKILL_LEDGER.js,
   not in this registry.
   ========================================================= */

const SKILL_DEFINITIONS = [

    /* -----------------------------------------------------
       DOSA CLASS-EXCLUSIVE SKILLS
    ----------------------------------------------------- */

    {
        id: "lantern",
        name: "Lantern",
        category: SKILL_CATEGORIES.DOSA
    },
    {
        id: "mirror",
        name: "Mirror",
        category: SKILL_CATEGORIES.DOSA
    },
    {
        id: "inspect",
        name: "Inspect",
        category: SKILL_CATEGORIES.DOSA
    },
    {
        id: "occultism",
        name: "Occultism",
        category: SKILL_CATEGORIES.DOSA
    },
    {
        id: "purification",
        name: "Purification",
        category: SKILL_CATEGORIES.DOSA
    },


    /* -----------------------------------------------------
       PLAYER CLASS AND DISCIPLINE SKILLS
    ----------------------------------------------------- */

    { id: "shoot", name: "Shoot", category: "class" },
    { id: "grenade", name: "Conditional Grenade", category: "class" },
    { id: "purify", name: "Purify", category: "discipline" },
    { id: "osmose", name: "Osmose", category: "discipline" },
    { id: "embalm", name: "Embalm", category: "discipline" },
    { id: "adrenaline", name: "Adrenaline", category: "discipline" },
    { id: "sedative", name: "Sedative", category: "discipline" },
    { id: "craft_bullet", name: "Craft Bullet", category: "discipline" },
    { id: "fire_shot", name: "Fire Shot", category: "discipline" },
    { id: "ice_shot", name: "Ice Shot", category: "discipline" },
    { id: "panacea", name: "Panacea", category: "discipline" },
    { id: "ironhide", name: "Ironhide", category: "discipline" },
    { id: "phosphorous", name: "Phosphorous", category: "discipline" },
    { id: "salpeter", name: "Salpeter", category: "discipline" },
    { id: "diamond_rain", name: "Diamond Rain", category: "discipline" },

    { id: "mark", name: "Mark", category: "class" },
    { id: "shot_correction", name: "Shot Correction", category: "class" },
    { id: "bodyguard", name: "Bodyguard", category: "discipline" },
    { id: "assault", name: "Assault", category: "discipline" },
    { id: "poach", name: "Poach", category: "class" },

    { id: "guard_stance", name: "Grit", category: "class" },
    { id: "killer_stance", name: "Grin", category: "class" },
    { id: "release", name: "Release", category: "discipline" },
    { id: "pummel", name: "Pummel", category: "class" },
    { id: "stinger", name: "Stinger", category: "discipline" },
    { id: "athletics", name: "Athletics", category: "class" },
    { id: "take_cover", name: "Take Cover", category: "class" },
    { id: "eat", name: "Eat", category: "companion" },
    { id: "revert", name: "Revert", category: "companion" },

    { id: "coin_toss", name: "Coin Toss", category: "class" },
    { id: "haggle", name: "Haggle", category: "discipline" },
    { id: "bribe", name: "Bribe", category: "discipline" },
    { id: "extort", name: "Extort", category: "discipline" },
    { id: "twelve_chambers", name: "12 Chambers", category: "discipline" },

    { id: "crystallize", name: "Crystallize", category: "discipline" },
    { id: "process", name: "Process", category: "discipline" },
    { id: "prime", name: "Prime", category: "discipline" },
    { id: "re_genesis", name: "Re-Genesis", category: "discipline" },
    { id: "absorb", name: "Absorb", category: "class" },
    { id: "point", name: "Point", category: "class" },
    { id: "detonate", name: "Detonate", category: "class" },
    { id: "body_horror_heart", name: "Body Horror Heart", category: "discipline" },

    /* -----------------------------------------------------
       DOG-EXCLUSIVE COMMAND ACTIONS
    ----------------------------------------------------- */

    { id: "embody", name: "Embody", category: SKILL_CATEGORIES.COMPANION },

    /* -----------------------------------------------------
       YŌMA-EXCLUSIVE SKILLS

       Shared by eligible Yōma regardless of:
       - Party or enemy allegiance.
       - Original or summoned origin.
    ----------------------------------------------------- */

    {
        id: "gnash",
        name: "Gnash",
        category: SKILL_CATEGORIES.YOMA
    },
    {
        id: "swipe",
        name: "Swipe",
        category: SKILL_CATEGORIES.YOMA
    },
    {
        id: "pester",
        name: "Pester",
        category: SKILL_CATEGORIES.YOMA
    },
    {
        id: "split",
        name: "Split",
        category: SKILL_CATEGORIES.YOMA
    },
    {
        id: "devour",
        name: "Devour",
        category: SKILL_CATEGORIES.YOMA
    },
    {
        id: "encrust",
        name: "Encrust",
        category: SKILL_CATEGORIES.YOMA
    },
    {
        id: "roar",
        name: "Roar",
        category: SKILL_CATEGORIES.YOMA
    },
    {
        id: "snipe",
        name: "Snipe",
        category: SKILL_CATEGORIES.YOMA
    },
    {
        id: "needle_rain",
        name: "Needle Rain",
        category: SKILL_CATEGORIES.YOMA
    },
    {
        id: "enshade",
        name: "Enshade",
        category: SKILL_CATEGORIES.YOMA
    },
    {
        id: "reflex",
        name: "Reflex",
        category: SKILL_CATEGORIES.YOMA
    },
    {
        id: "regenerate",
        name: "Regenerate",
        category: SKILL_CATEGORIES.YOMA
    },

    /* -----------------------------------------------------
       SPELLBOOK CONDITIONS
       Conditions are catalogued separately from spells.
    ----------------------------------------------------- */

    { id: "burned", name: "Burned", category: SKILL_CATEGORIES.CONDITION },
    { id: "befuddled", name: "Befuddled", category: SKILL_CATEGORIES.CONDITION },
    { id: "confused", name: "Confused", category: SKILL_CATEGORIES.CONDITION },
    { id: "stalwart", name: "Stalwart", category: SKILL_CATEGORIES.CONDITION },
    { id: "frenzied", name: "Frenzied", category: SKILL_CATEGORIES.CONDITION },

    /* -----------------------------------------------------
       DOG-EXCLUSIVE AUTONOMOUS ACTIONS
    ----------------------------------------------------- */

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

    /* -----------------------------------------------------
       SPELLBOOK SKILLS
       Shared canonical spell pool.
    ----------------------------------------------------- */

    {
        id: "shadewalk",
        name: "Shadewalk",
        category: SKILL_CATEGORIES.SPELL
    },
    {
        id: "falcon",
        name: "Falcon",
        category: SKILL_CATEGORIES.SPELL
    },
    {
        id: "quick_step",
        name: "Quickstep",
        category: SKILL_CATEGORIES.SPELL
    },
    {
        id: "safeguard",
        name: "Safeguard",
        category: SKILL_CATEGORIES.SPELL
    },
    {
        id: "samsara",
        name: "Samsara",
        category: SKILL_CATEGORIES.SPELL
    },
    {
        id: "refract",
        name: "Refract",
        category: SKILL_CATEGORIES.SPELL
    },
    {
        id: "temperance",
        name: "Temperance",
        category: SKILL_CATEGORIES.CONDITION
    },
    {
        id: "curse_word",
        name: "Curse Word",
        category: SKILL_CATEGORIES.CONDITION
    },
    {
        id: "instigate",
        name: "Instigate",
        category: SKILL_CATEGORIES.SPELL
    },
    {
        id: "dissonance",
        name: "Dissonance",
        category: SKILL_CATEGORIES.CONDITION
    },
    {
        id: "subjugation",
        name: "Subjugation",
        category: SKILL_CATEGORIES.SPELL
    },
    {
        id: "subsume",
        name: "Subsume",
        category: SKILL_CATEGORIES.SPELL
    },

    /* -----------------------------------------------------
       EXISTING SPELL POOL
    ----------------------------------------------------- */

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
        id: "inspire",
        name: "Inspire",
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

    const validCategories = [
        SKILL_CATEGORIES.DOSA,
        SKILL_CATEGORIES.YOMA,
        SKILL_CATEGORIES.AUTONOMOUS,
        SKILL_CATEGORIES.SPELL,
        SKILL_CATEGORIES.CONDITION,
        SKILL_CATEGORIES.CLASS,
        SKILL_CATEGORIES.DISCIPLINE,
        SKILL_CATEGORIES.COMPANION
    ];

    if (!validCategories.includes(definition.category)) {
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
    const validCategories = [
        SKILL_CATEGORIES.DOSA,
        SKILL_CATEGORIES.YOMA,
        SKILL_CATEGORIES.AUTONOMOUS,
        SKILL_CATEGORIES.SPELL,
        SKILL_CATEGORIES.CONDITION,
        SKILL_CATEGORIES.CLASS,
        SKILL_CATEGORIES.DISCIPLINE,
        SKILL_CATEGORIES.COMPANION
    ];

    if (!validCategories.includes(category)) {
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

   It does not grant actor eligibility.
========================================================= */

export function actorCanAccessSkill(actorId, skillId) {
    if (
        typeof actorId !== "string" ||
        !actorId.trim() ||
        typeof skillId !== "string"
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

    getSpellbook,
    getAllSpellbooks,
    getSpellbooksForSpell,
    getSpellbookConditions,
    getAllSpellbookConditions,
    getSpellbooksForCondition,
    getDogExclusiveSpells,
    getSpellbookStatus,

    actorCanAccessSkill,

    registerSkill,

    getModuleStatus
});

export default SKILL_POOL;
