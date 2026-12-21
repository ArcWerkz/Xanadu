
/**
 * CHARM_YOMA_PARTICIPANT_ADAPTER.js
 * Version: 2.0.0
 *
 * Converts Charm Yoma profiles into Battle Authority
 * participant records.
 *
 * Rules:
 * - All Charm Yoma join the party side.
 * - All Charm Yoma use Unit classification.
 * - Sized Yoma receive HP and base damage from their profile.
 * - Unassigned sizes require explicitly supplied vitals.
 * - Profile skills and passive effects are preserved.
 *
 * Does not:
 * - Summon Yoma.
 * - Consume resources.
 * - Execute skills or effects.
 * - Advance turns.
 * - Manage battle sequencing.
 */

import {
    CHARM_YOMA_CATEGORY
} from "./CHARM_YOMA_PROFILE.js";

const MODULE_ID = "charm-yoma-participant-adapter";
const MODULE_VERSION = "2.0.0";

const PARTY_SIDE = "party";

function isObject(value) {
    return (
        value !== null &&
        typeof value === "object" &&
        !Array.isArray(value)
    );
}

function isNonEmptyString(value) {
    return (
        typeof value === "string" &&
        value.trim().length > 0
    );
}

function cloneArray(value) {
    return Array.isArray(value) ? [...value] : [];
}

function cloneObject(value) {
    return isObject(value) ? { ...value } : {};
}

function resolveVitals(profile, suppliedVitals) {
    if (profile.stats) {
        const maxHP = profile.stats.maxHP;

        const currentHP =
            suppliedVitals?.hp ?? maxHP;

        if (
            !Number.isFinite(currentHP) ||
            currentHP < 0 ||
            currentHP > maxHP
        ) {
            throw new Error(
                "Supplied HP must be between zero and maximum HP."
            );
        }

        return {
            hp: currentHP,
            maxHP
        };
    }

    if (!isObject(suppliedVitals)) {
        throw new Error(
            "This Charm Yoma has no assigned size. " +
            "Explicit combat vitals are required."
        );
    }

    const { hp, maxHP } = suppliedVitals;

    if (
        !Number.isFinite(hp) ||
        !Number.isFinite(maxHP) ||
        hp < 0 ||
        maxHP <= 0 ||
        hp > maxHP
    ) {
        throw new Error(
            "Valid HP and maxHP values are required."
        );
    }

    return {
        hp,
        maxHP
    };
}

export function validateCharmYomaParticipantInput(input) {
    const errors = [];

    if (!isObject(input)) {
        return {
            valid: false,
            errors: ["Participant input must be an object."]
        };
    }

    const profile = input.profile;

    if (!isObject(profile)) {
        errors.push("A Charm Yoma profile is required.");
    } else {
        if (!isNonEmptyString(profile.id)) {
            errors.push("Profile ID is required.");
        }

        if (!isNonEmptyString(profile.name)) {
            errors.push("Profile name is required.");
        }

        if (profile.species !== "yoma") {
            errors.push("Profile species must be yoma.");
        }

        if (profile.combatCategory !== CHARM_YOMA_CATEGORY) {
            errors.push("Charm Yoma must use Unit classification.");
        }

        if (!Array.isArray(profile.skills)) {
            errors.push("Profile skills must be an array.");
        }

        if (!Array.isArray(profile.effects)) {
            errors.push("Profile effects must be an array.");
        }
    }

    if (!isNonEmptyString(input.id)) {
        errors.push("Participant ID is required.");
    }

    if (!isNonEmptyString(input.sourceAuthority)) {
        errors.push("Source authority must be supplied.");
    }

    if (
        profile &&
        !profile.stats &&
        !isObject(input.vitals)
    ) {
        errors.push(
            "Explicit vitals are required for a Yoma without assigned size."
        );
    }

    return {
        valid: errors.length === 0,
        errors
    };
}

export function createCharmYomaParticipant(input) {
    const validation =
        validateCharmYomaParticipantInput(input);

    if (!validation.valid) {
        throw new Error(
            `Invalid Charm Yoma participant: ${validation.errors.join(" ")}`
        );
    }

    const profile = input.profile;

    const vitals = resolveVitals(
        profile,
        input.vitals
    );

    return Object.freeze({
        id: input.id,
        name: profile.name,
        side: PARTY_SIDE,
        category: CHARM_YOMA_CATEGORY,
        sourceAuthority: input.sourceAuthority,

        vitals: Object.freeze(vitals),

        abilities: Object.freeze(
            cloneArray(profile.skills)
        ),

        conditions: Object.freeze(
            cloneArray(input.conditions)
        ),

        metadata: Object.freeze({
            ...cloneObject(input.metadata),

            species: "yoma",
            profileId: profile.id,
            profileSize: profile.size,
            combatCategory: CHARM_YOMA_CATEGORY,

            baseDamage: profile.stats?.baseDamage ?? null,

            effects: Object.freeze(
                cloneArray(profile.effects)
            ),

            charmEffects: Object.freeze(
                cloneArray(profile.effects)
            )
        })
    });
}

export function getModuleStatus() {
    return Object.freeze({
        id: MODULE_ID,
        version: MODULE_VERSION,
        initialized: true,
        responsibilities: [
            "Charm Yoma participant construction",
            "Combat vitals initialization",
            "Skill transfer",
            "Passive effect transfer"
        ],
        doesNotManage: [
            "Summoning",
            "Resource consumption",
            "Skill execution",
            "Effect execution",
            "Turn sequencing",
            "Battle registration"
        ]
    });
}

export default Object.freeze({
    validateCharmYomaParticipantInput,
    createCharmYomaParticipant,
    getModuleStatus
});
