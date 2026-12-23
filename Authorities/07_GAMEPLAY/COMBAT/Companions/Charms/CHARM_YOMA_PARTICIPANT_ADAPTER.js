
/**
 * CHARM_YOMA_PARTICIPANT_ADAPTER.js
 * Version: 3.1.0
 *
 * Converts Charm Yoma profiles into Battle Authority
 * participant records.
 *
 * Rules:
 * - Every Charm Yoma occupies one companion slot.
 * - All Charm Yoma belong to the party side.
 * - All Charm Yoma use Unit classification.
 * - Yoma with assigned sizes are targetable combatants.
 * - Yoma without assigned sizes are non-targetable
 *   effect providers.
 *
 * Does not:
 * - Summon Yoma.
 * - Consume resources.
 * - Execute skills or effects.
 * - Advance turns.
 */

import {
    CHARM_YOMA_CATEGORY,
    CHARM_YOMA_INHERENT_ABILITIES
} from "./CHARM_YOMA_PROFILE.js";

const MODULE_ID = "charm-yoma-participant-adapter";
const MODULE_VERSION = "3.1.0";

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

function isTargetable(profile) {
    return profile.size !== null &&
        profile.size !== undefined;
}

function resolveVitals(profile, suppliedVitals) {
    if (!isTargetable(profile)) {
        return {
            hp: null,
            maxHp: null,
            maxHP: null,
            targetable: false
        };
    }

    if (!profile.stats) {
        throw new Error(
            "Targetable Charm Yoma requires derived combat stats."
        );
    }

    const maxHP = profile.stats.maxHP;
    const hp = suppliedVitals?.hp ?? maxHP;

    if (
        !Number.isFinite(hp) ||
        hp < 0 ||
        hp > maxHP
    ) {
        throw new Error(
            "HP must be between zero and maximum HP."
        );
    }

    return {
        hp,
        maxHp: maxHP,
        maxHP,
        targetable: true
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

        if (
            isTargetable(profile) &&
            !isObject(profile.stats)
        ) {
            errors.push(
                "Targetable Yoma must have derived combat stats."
            );
        }
    }

    if (!isNonEmptyString(input.id)) {
        errors.push("Participant ID is required.");
    }

    if (!isNonEmptyString(input.sourceAuthority)) {
        errors.push("Source authority must be supplied.");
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
    const targetable = isTargetable(profile);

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
            [...new Set([...cloneArray(profile.skills), ...CHARM_YOMA_INHERENT_ABILITIES])]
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

            targetable,

            baseDamage: targetable
                ? profile.stats.baseDamage
                : null,

            effects: Object.freeze(
                cloneArray(profile.effects)
            ),

            companionSlotCost: 1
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
            "Targetability classification",
            "Combat vitals initialization",
            "Skill transfer",
            "Effect transfer"
        ]
    });
}

export default Object.freeze({
    validateCharmYomaParticipantInput,
    createCharmYomaParticipant,
    getModuleStatus
});
