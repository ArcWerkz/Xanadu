
/**
 * CHARM_YOMA_PROFILE.js
 * Version: 3.1.4
 *
 * Canonical Charm and Charm Yoma profiles.
 *
 * Rules:
 * - Every Charm summons a Yoma.
 * - Every summoned Yoma occupies one companion slot.
 * - All Charm Yoma use Unit combat classification.
 * - HP and base damage derive from physical size.
 * - Unassigned sizes and abilities remain TBD.
 *
 * This module defines profiles and effects.
 * It does not execute combat mechanics.
 */

const MODULE_ID = "charm-yoma-profile";
const MODULE_VERSION = "3.1.4";

export const CHARM_SLOT_COST = 1;
export const CHARM_YOMA_CATEGORY = "unit";
export const CHARM_YOMA_INHERENT_ABILITIES = Object.freeze(["guard"]);

export const YOMA_SIZES = Object.freeze([
    "small",
    "medium",
    "large",
    "x-large"
]);

const UNIT_MODIFIER = Object.freeze({
    hp: 2,
    damage: 1
});

const SIZE_BASELINES = Object.freeze({
    small: Object.freeze({
        hp: 3,
        damage: 1
    }),
    medium: Object.freeze({
        hp: 5,
        damage: 2
    }),
    large: Object.freeze({
        hp: 8,
        damage: 4
    }),
    "x-large": Object.freeze({
        hp: 12,
        damage: 3
    })
});

export const CHARM_IDS = Object.freeze({
    OMINOUS: "ominous",
    SPIRITED: "spirited",
    MELODIOUS: "melodious",
    LOYAL: "loyal",
    DESPICABLE: "despicable",
    CANTANKEROUS: "cantankerous",
    UNASSUMING: "unassuming",
    HANDSOME: "handsome"
});

export const CHARM_YOMA_IDS = Object.freeze({
    RAVEN: "raven",
    PRODIGY_CHILD: "prodigy_child",
    SAD_FLUTE: "sad_flute",
    INUGAMI: "inugami",
    CURSED_POT: "cursed_pot",
    GRANNY: "granny",
    SPECTRE: "spectre",
    CURSED_MIRROR: "cursed_mirror"
});

export function deriveCombatStats(size) {
    const baseline = SIZE_BASELINES[size];

    if (!baseline) {
        throw new Error(
            `Invalid or unassigned Charm Yoma size: ${size}`
        );
    }

    return Object.freeze({
        maxHP: baseline.hp + UNIT_MODIFIER.hp,
        baseDamage: baseline.damage + UNIT_MODIFIER.damage
    });
}

/*
 * Summoned Yoma profiles.
 *
 * All eight are Unit combatants.
 * Profiles without assigned sizes retain null stats
 * until their size is established.
 */

export const CHARM_YOMA_PROFILES = Object.freeze({

    raven: Object.freeze({
        id: "raven",
        name: "Raven",
        species: "yoma",
        size: "small",
        combatCategory: CHARM_YOMA_CATEGORY,
        skills: Object.freeze([
            "needle_rain",
            "snipe"
        ]),
        // Raven's Companion action is Needle Rain / Snipe. No passive
        // random-damage tick is defined for this profile.
        effects: Object.freeze([]),
        stats: deriveCombatStats("small")
    }),

    prodigy_child: Object.freeze({
        id: "prodigy_child",
        name: "Prodigy Child",
        species: "yoma",
        size: null,
        combatCategory: CHARM_YOMA_CATEGORY,
        skills: Object.freeze([]),
        effects: Object.freeze([
            Object.freeze({
                id: "player_mp_regeneration",
                trigger: "combat_round_end",
                target: "player",
                resource: "mp",
                amount: 1
            })
        ]),
        stats: null,
        unspecified: Object.freeze([
            "Size",
            "Abilities"
        ])
    }),

    sad_flute: Object.freeze({
        id: "sad_flute",
        name: "Sad Flute",
        species: "yoma",
        size: null,
        combatCategory: CHARM_YOMA_CATEGORY,
        skills: Object.freeze([]),
        effects: Object.freeze([
            Object.freeze({
                id: "companion_double_damage",
                trigger: "while_summoned",
                target: "all_companions",
                damageMultiplier: 2
            })
        ]),
        stats: null,
        unspecified: Object.freeze([
            "Size",
            "Abilities"
        ])
    }),

    inugami: Object.freeze({
        id: "inugami",
        name: "Inugami",
        species: "yoma",
        size: "medium",
        combatCategory: CHARM_YOMA_CATEGORY,
        skills: Object.freeze([
            "gnash",
            "devour"
        ]),
        effects: Object.freeze([]),
        stats: deriveCombatStats("medium")
    }),

    cursed_pot: Object.freeze({
        id: "cursed_pot",
        name: "Cursed Pot",
        species: "yoma",
        size: null,
        combatCategory: CHARM_YOMA_CATEGORY,
        skills: Object.freeze([]),
        effects: Object.freeze([
            Object.freeze({
                id: "gold_cost",
                trigger: "combat_round_end",
                resource: "gold",
                amount: 1000
            }),
            Object.freeze({
                id: "random_target_damage",
                trigger: "cost_unpaid_or_turn_limit",
                turnLimit: 2,
                target: "any_random_target",
                damagePercent: 50,
                damageBasis: "target_hp"
            }),
            Object.freeze({
                id: "combat_departure",
                trigger: "combat_round_end_count",
                count: 2,
                action: "leave_combat"
            })
        ]),
        outsideCombat: Object.freeze({
            active: false,
            goldCost: 0
        }),
        stats: null,
        unspecified: Object.freeze([
            "Size",
            "Abilities"
        ])
    }),

    granny: Object.freeze({
        id: "granny",
        name: "Granny",
        species: "yoma",
        size: "medium",
        combatCategory: CHARM_YOMA_CATEGORY,
        skills: Object.freeze([]),
        effects: Object.freeze([
            Object.freeze({
                id: "enemy_hit_retaliation",
                trigger: "hit_by_enemy",
                target: "all_enemies",
                damage: 2
            })
        ]),
        control: Object.freeze({
            controllable: false
        }),
        stats: deriveCombatStats("medium")
    }),

    spectre: Object.freeze({
        id: "spectre",
        name: "Spectre",
        species: "yoma",
        size: null,
        combatCategory: CHARM_YOMA_CATEGORY,
        skills: Object.freeze([]),
        effects: Object.freeze([
            Object.freeze({
                id: "encounter_frequency_reduction",
                trigger: "inventory_invoke",
                location: "outside_combat",
                encounterMultiplier: 0.25,
                durationSteps: 6,
                target: "random_encounters"
            }),
            Object.freeze({
                id: "combat_damage_reduction",
                trigger: "while_summoned",
                location: "combat",
                target: "all_combatants",
                damageModifier: -1
            }),
            Object.freeze({
                id: "stationary_stalker_cloak",
                trigger: "stationary_outside_combat",
                target: "stalker_detection",
                status: "unresolved"
            })
        ]),
        outsideCombat: Object.freeze({
            active: true,
            trigger: "inventory_invoke",
            encounterMultiplier: 0.25,
            durationSteps: 6
        }),
        stats: null,
        unspecified: Object.freeze([
            "Size",
            "Abilities"
        ])
    }),

    cursed_mirror: Object.freeze({
        id: "cursed_mirror",
        name: "Cursed Mirror",
        species: "yoma",
        size: "small",
        combatCategory: CHARM_YOMA_CATEGORY,
        skills: Object.freeze([]),
        effects: Object.freeze([
            Object.freeze({
                id: "double_kill_gold",
                trigger: "enemy_killed",
                target: "party",
                resource: "gold",
                multiplier: 2
            }),
            Object.freeze({
                id: "half_experience",
                trigger: "experience_awarded",
                target: "party",
                resource: "experience",
                multiplier: 0.5
            }),
            Object.freeze({
                id: "enemy_attention",
                trigger: "while_summoned",
                target: "all_enemies",
                effect: "draw_attention"
            }),
            Object.freeze({
                id: "shatter_on_death",
                trigger: "yoma_death",
                target: "killing_attacker",
                damagePercent: 50,
                damageBasis: "attacker_hp"
            })
        ]),
        stats: deriveCombatStats("small")
    })
});

/*
 * Charm-to-Yoma associations.
 *
 * Every Charm summons exactly one Yoma and occupies
 * one companion slot.
 */

export const CHARM_PROFILES = Object.freeze({

    ominous: Object.freeze({
        id: "ominous",
        name: "Ominous Charm",
        summonId: "raven",
        companionSlots: CHARM_SLOT_COST
    }),

    spirited: Object.freeze({
        id: "spirited",
        name: "Spirited Charm",
        summonId: "prodigy_child",
        companionSlots: CHARM_SLOT_COST
    }),

    melodious: Object.freeze({
        id: "melodious",
        name: "Melodious Charm",
        summonId: "sad_flute",
        companionSlots: CHARM_SLOT_COST
    }),

    loyal: Object.freeze({
        id: "loyal",
        name: "Loyal Charm",
        summonId: "inugami",
        companionSlots: CHARM_SLOT_COST
    }),

    despicable: Object.freeze({
        id: "despicable",
        name: "Despicable Charm",
        summonId: "cursed_pot",
        companionSlots: CHARM_SLOT_COST
    }),

    cantankerous: Object.freeze({
        id: "cantankerous",
        name: "Cantankerous Charm",
        summonId: "granny",
        companionSlots: CHARM_SLOT_COST
    }),

    unassuming: Object.freeze({
        id: "unassuming",
        name: "Unassuming Charm",
        summonId: "spectre",
        companionSlots: CHARM_SLOT_COST
    }),

    handsome: Object.freeze({
        id: "handsome",
        name: "Handsome Charm",
        summonId: "cursed_mirror",
        companionSlots: CHARM_SLOT_COST
    })
});

export function getCharmProfile(charmId) {
    return CHARM_PROFILES[charmId] ?? null;
}

export function getAllCharmProfiles() {
    return Object.freeze(
        Object.values(CHARM_PROFILES)
    );
}

export function getCharmYomaProfile(yomaId) {
    return CHARM_YOMA_PROFILES[yomaId] ?? null;
}

export function getAllCharmYomaProfiles() {
    return Object.freeze(
        Object.values(CHARM_YOMA_PROFILES)
    );
}

export function getSummonedYoma(charmId) {
    const charm = getCharmProfile(charmId);

    if (!charm) {
        return null;
    }

    return getCharmYomaProfile(charm.summonId);
}

export function getProfileSkills(profile) {
    return Array.isArray(profile?.skills) ? [...profile.skills] : [];
}

export function hasProfileSkill(profile, skillId) {
    return getProfileSkills(profile).includes(skillId);
}

export function validateProfileInput(input) {
    const errors = [];

    if (!input || typeof input !== "object") {
        return {
            valid: false,
            errors: ["Profile input must be an object."]
        };
    }

    if (
        typeof input.id !== "string" ||
        !input.id.trim()
    ) {
        errors.push("Profile ID is required.");
    }

    if (
        typeof input.name !== "string" ||
        !input.name.trim()
    ) {
        errors.push("Profile name is required.");
    }

    if (input.species !== "yoma") {
        errors.push("Profile species must be yoma.");
    }

    if (
        input.size != null &&
        !YOMA_SIZES.includes(input.size)
    ) {
        errors.push("Invalid Yōma size.");
    }

    if (!Array.isArray(input.skills)) {
        errors.push("Profile skills must be an array.");
    }

    return {
        valid: errors.length === 0,
        errors
    };
}

export function createCharmYomaProfile(input) {
    const validation = validateProfileInput(input);

    if (!validation.valid) {
        throw new Error(validation.errors.join(" "));
    }

    return Object.freeze({
        id: input.id,
        name: input.name,
        species: "yoma",
        size: input.size ?? null,
        combatCategory: CHARM_YOMA_CATEGORY,
        skills: Object.freeze([...input.skills]),
        effects: Object.freeze([...(input.effects ?? [])]),
        stats: input.size
            ? deriveCombatStats(input.size)
            : null
    });
}

export function getModuleStatus() {
    return Object.freeze({
        id: MODULE_ID,
        version: MODULE_VERSION,
        initialized: true,
        charmCount: Object.keys(CHARM_PROFILES).length,
        summonedYomaCount: Object.keys(CHARM_YOMA_PROFILES).length,
        combatCategory: CHARM_YOMA_CATEGORY,
        companionSlotsPerCharm: CHARM_SLOT_COST
    });
}

export default Object.freeze({
    CHARM_SLOT_COST,
    CHARM_YOMA_CATEGORY,
    CHARM_YOMA_INHERENT_ABILITIES,
    CHARM_IDS,
    CHARM_YOMA_IDS,
    CHARM_PROFILES,
    CHARM_YOMA_PROFILES,
    YOMA_SIZES,
    deriveCombatStats,
    getCharmProfile,
    getAllCharmProfiles,
    getCharmYomaProfile,
    getAllCharmYomaProfiles,
    getSummonedYoma,
    getProfileSkills,
    hasProfileSkill,
    validateProfileInput,
    createCharmYomaProfile,
    getModuleStatus
});
