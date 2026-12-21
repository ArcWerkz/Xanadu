
/**
 * CHARM_YOMA_PARTICIPANT_ADAPTER.js
 * Version: 1.0.0
 *
 * Purpose:
 * Convert a Charm Yōma profile into a generic Battle Authority
 * participant record.
 *
 * Responsibilities:
 * - Validate the supplied Charm Yōma profile.
 * - Require explicit participant identity and combat vitals.
 * - Map profile skills into the participant abilities list.
 * - Preserve Yōma profile information in metadata.
 *
 * Does not:
 * - Create or summon Yōma.
 * - Derive combat vitals.
 * - Advance turns or resolve actions.
 * - Execute skills or apply effects.
 * - Register participants with Battle Authority.
 */

const MODULE_ID = "charm-yoma-participant-adapter";
const MODULE_VERSION = "1.0.0";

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
        errors.push("A valid Charm Yōma profile is required.");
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

        if (!Array.isArray(profile.skills)) {
            errors.push("Profile skills must be an array.");
        }
    }

    if (!isNonEmptyString(input.id)) {
        errors.push("Participant ID is required.");
    }

    if (!isNonEmptyString(input.category)) {
        errors.push("Participant category must be supplied.");
    }

    if (!isNonEmptyString(input.sourceAuthority)) {
        errors.push("Source authority must be supplied.");
    }

    if (!isObject(input.vitals)) {
        errors.push("Participant vitals must be supplied.");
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
            `Invalid Charm Yōma participant: ${validation.errors.join(" ")}`
        );
    }

    const profile = input.profile;

    return Object.freeze({
        id: input.id,
        name: profile.name,
        side: PARTY_SIDE,
        category: input.category,
        sourceAuthority: input.sourceAuthority,

        vitals: Object.freeze(
            cloneObject(input.vitals)
        ),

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
            combatCategory: profile.combatCategory
        })
    });
}

export function getModuleStatus() {
    return Object.freeze({
        id: MODULE_ID,
        version: MODULE_VERSION,
        initialized: true,
        responsibilities: [
            "profile validation",
            "participant construction"
        ],
        doesNotManage: [
            "summoning",
            "combat vitals",
            "turn sequencing",
            "skill execution",
            "battle registration"
        ]
    });
}

export default Object.freeze({
    validateCharmYomaParticipantInput,
    createCharmYomaParticipant,
    getModuleStatus
});
