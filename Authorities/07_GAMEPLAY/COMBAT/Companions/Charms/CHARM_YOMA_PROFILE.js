
"use strict";

import {
    getSkill,
    SKILL_CATEGORIES
} from "../../SKILL_POOL.js";

const PROFILE_ID = "CHARM_YOMA_PROFILE";
const PROFILE_VERSION = "1.0.0";

const YOMA_SIZES = Object.freeze({
    SMALL: "small",
    MEDIUM: "medium",
    LARGE: "large",
    XLARGE: "x-large"
});

const COMBAT_CATEGORIES = Object.freeze({
    UNIT: "unit",
    STALKER: "stalker",
    BOSS: "boss",
    SWARM: "swarm"
});

const SIZE_BASELINES = Object.freeze({
    small: Object.freeze({ hp: 3, damage: 1 }),
    medium: Object.freeze({ hp: 5, damage: 2 }),
    large: Object.freeze({ hp: 8, damage: 4 }),
    "x-large": Object.freeze({ hp: 12, damage: 3 })
});

const CATEGORY_MODIFIERS = Object.freeze({
    unit: Object.freeze({ hp: 2, damage: 1 }),
    stalker: Object.freeze({ hp: 3, damage: 2 }),
    boss: Object.freeze({ hp: 5, damage: 4 }),
    swarm: Object.freeze({ hp: -1, damage: 1 })
});

/* =====================================================
   PROFILE VALIDATION
   ===================================================== */

function validateProfileInput(input) {
    const errors = [];

    if (!input || typeof input !== "object" || Array.isArray(input)) {
        return {
            valid: false,
            errors: ["Profile input must be an object."]
        };
    }

    if (
        typeof input.id !== "string" ||
        !input.id.trim()
    ) {
        errors.push("Yōma profile ID is required.");
    }

    if (
        typeof input.name !== "string" ||
        !input.name.trim()
    ) {
        errors.push("Yōma name is required.");
    }

    if (!Object.values(YOMA_SIZES).includes(input.size)) {
        errors.push("Invalid Yōma physical size.");
    }

    if (
        !Object.values(COMBAT_CATEGORIES).includes(
            input.combatCategory
        )
    ) {
        errors.push("Invalid Yōma combat category.");
    }

    if (!Array.isArray(input.skills)) {
        errors.push("Yōma skills must be an array.");
    } else {
        const duplicates = input.skills.filter(
            (skillId, index) =>
                input.skills.indexOf(skillId) !== index
        );

        if (duplicates.length > 0) {
            errors.push("Yōma skill assignments cannot contain duplicates.");
        }

        for (const skillId of input.skills) {
            const skill = getSkill(skillId);

            if (!skill) {
                errors.push(`Unknown Yōma skill: ${skillId}.`);
                continue;
            }

            if (skill.category !== SKILL_CATEGORIES.YOMA) {
                errors.push(
                    `${skillId} is not classified as a Yōma skill.`
                );
            }
        }
    }

    return {
        valid: errors.length === 0,
        errors
    };
}

/* =====================================================
   STAT DERIVATION
   ===================================================== */

function deriveCombatStats(size, combatCategory) {
    const baseline = SIZE_BASELINES[size];
    const modifier = CATEGORY_MODIFIERS[combatCategory];

    if (!baseline || !modifier) {
        throw new Error(
            "Cannot derive Yōma stats from invalid size or category."
        );
    }

    return Object.freeze({
        maxHP: baseline.hp + modifier.hp,
        baseDamage: baseline.damage + modifier.damage
    });
}

/* =====================================================
   PROFILE CREATION
   ===================================================== */

function createCharmYomaProfile(input) {
    const validation = validateProfileInput(input);

    if (!validation.valid) {
        throw new Error(
            `[XANADU] Invalid Charm Yōma profile: ${validation.errors.join(" ")}`
        );
    }

    const stats = deriveCombatStats(
        input.size,
        input.combatCategory
    );

    return Object.freeze({
        id: input.id,
        name: input.name,
        species: "yoma",
        size: input.size,
        combatCategory: input.combatCategory,
        skills: Object.freeze([...input.skills]),
        stats
    });
}

/* =====================================================
   PROFILE INSPECTION
   ===================================================== */

function getProfileSkills(profile) {
    if (!profile || !Array.isArray(profile.skills)) {
        return [];
    }

    return profile.skills.map(skillId => getSkill(skillId));
}

function hasProfileSkill(profile, skillId) {
    return Boolean(
        profile &&
        Array.isArray(profile.skills) &&
        profile.skills.includes(skillId)
    );
}

function getModuleStatus() {
    return Object.freeze({
        id: PROFILE_ID,
        version: PROFILE_VERSION,
        status: "ready",
        supportedSizes: Object.values(YOMA_SIZES),
        supportedCombatCategories:
            Object.values(COMBAT_CATEGORIES)
    });
}

export {
    PROFILE_ID,
    PROFILE_VERSION,
    YOMA_SIZES,
    COMBAT_CATEGORIES,
    SIZE_BASELINES,
    CATEGORY_MODIFIERS,
    validateProfileInput,
    deriveCombatStats,
    createCharmYomaProfile,
    getProfileSkills,
    hasProfileSkill,
    getModuleStatus
};

export default createCharmYomaProfile;
