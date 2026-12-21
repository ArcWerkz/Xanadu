
/**
 * CHARM_YOMA_PROFILE.js
 * Version: 2.0.0
 *
 * Purpose:
 * Canonical Charm roster and summoned Yoma profiles.
 *
 * A Charm occupies one companion slot.
 *
 * Charm effects and summoned companion abilities are
 * declarative data. This module does not execute them.
 *
 * Unspecified values remain TBD.
 */

const MODULE_ID = "charm-yoma-profile";
const MODULE_VERSION = "2.0.0";

export const CHARM_SLOT_COST = 1;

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

export const CHARM_PROFILES = Object.freeze({

    ominous: Object.freeze({
        id: "ominous",
        name: "Ominous Charm",
        type: "summon",
        companionSlots: CHARM_SLOT_COST,

        summon: Object.freeze({
            id: "raven",
            name: "Raven",
            species: "yoma",
            abilities: Object.freeze([])
        }),

        effects: Object.freeze([
            Object.freeze({
                id: "raven_random_damage",
                trigger: "turn",
                target: "random_enemy",
                damage: 1,
                damageType: "direct"
            })
        ]),

        unspecified: Object.freeze([
            "Raven abilities"
        ])
    }),

    spirited: Object.freeze({
        id: "spirited",
        name: "Spirited Charm",
        type: "effect",
        companionSlots: CHARM_SLOT_COST,

        effects: Object.freeze([
            Object.freeze({
                id: "party_mp_regeneration",
                trigger: "turn",
                target: "party",
                resource: "mp",
                amount: 1
            })
        ])
    }),

    melodious: Object.freeze({
        id: "melodious",
        name: "Melodious Charm",
        type: "effect",
        companionSlots: CHARM_SLOT_COST,

        effects: Object.freeze([
            Object.freeze({
                id: "companion_double_damage",
                trigger: "while_summoned",
                target: "all_companions",
                damageMultiplier: 2
            })
        ])
    }),

    loyal: Object.freeze({
        id: "loyal",
        name: "Loyal Charm",
        type: "summon",
        companionSlots: CHARM_SLOT_COST,

        summon: Object.freeze({
            id: "inugami",
            name: "Inugami",
            abilities: Object.freeze([
                "gnash"
            ])
        }),

        unspecified: Object.freeze([
            "Additional Inugami abilities"
        ])
    }),

    despicable: Object.freeze({
        id: "despicable",
        name: "Despicable Charm",
        type: "effect",
        companionSlots: CHARM_SLOT_COST,

        effects: Object.freeze([
            Object.freeze({
                id: "gold_cost",
                trigger: "combat_turn",
                resource: "gold",
                amount: null,
                amountStatus: "TBD"
            }),

            Object.freeze({
                id: "random_target_damage",
                trigger: "combat_turn",
                target: "any_random_target",
                damagePercent: 50,
                damageBasis: "target_hp"
            }),

            Object.freeze({
                id: "combat_departure",
                trigger: "combat_turn_count",
                duration: 2,
                action: "leave_combat"
            })
        ]),

        outsideCombat: Object.freeze({
            active: false,
            goldCost: 0
        }),

        unspecified: Object.freeze([
            "Gold cost per combat turn",
            "Whether damage uses current or maximum target HP"
        ])
    }),

    cantankerous: Object.freeze({
        id: "cantankerous",
        name: "Cantankerous Charm",
        type: "effect",
        companionSlots: CHARM_SLOT_COST,

        control: Object.freeze({
            controllable: false
        }),

        effects: Object.freeze([
            Object.freeze({
                id: "enemy_hit_retaliation",
                trigger: "hit_by_enemy",
                target: "all_enemies",
                damage: 2
            })
        ])
    }),

    unassuming: Object.freeze({
        id: "unassuming",
        name: "Unassuming Charm",
        type: "effect",
        companionSlots: CHARM_SLOT_COST,

        effects: Object.freeze([
            Object.freeze({
                id: "stationary_party_cloak",
                trigger: "standing_still",
                location: "outside_combat",
                durationSeconds: 3,
                target: "party",
                effect: "cloak"
            }),

            Object.freeze({
                id: "combat_damage_reduction",
                trigger: "while_active",
                location: "combat",
                target: "all_combatants",
                damageModifier: -1
            })
        ])
    }),

    handsome: Object.freeze({
        id: "handsome",
        name: "Handsome Charm",
        type: "effect",
        companionSlots: CHARM_SLOT_COST,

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
                id: "increased_encounter_frequency",
                trigger: "exploration",
                effect: "reduce_encounter_steps",
                amount: null,
                amountStatus: "TBD"
            })
        ])
    })
});

/*
 * Summoned Yoma profiles.
 *
 * These are identity and ability definitions only.
 * Size, combat category, HP, and damage are not assigned
 * until their rules are established.
 */

export const CHARM_YOMA_PROFILES = Object.freeze({

    raven: Object.freeze({
        id: "raven",
        name: "Raven",
        species: "yoma",
        size: null,
        combatCategory: null,
        skills: Object.freeze([]),
        stats: null,
        unspecified: Object.freeze([
            "Size",
            "Combat category",
            "HP",
            "Base damage",
            "Abilities"
        ])
    }),

    inugami: Object.freeze({
        id: "inugami",
        name: "Inugami",
        species: "yoma",
        size: null,
        combatCategory: null,
        skills: Object.freeze([
            "gnash"
        ]),
        stats: null,
        unspecified: Object.freeze([
            "Size",
            "Combat category",
            "HP",
            "Base damage",
            "Additional abilities"
        ])
    })
});

/*
 * Optional stat derivation.
 *
 * These formulas are retained for profiles that have
 * explicitly been assigned a size and combat category.
 * They are not automatically applied to summoned Yoma.
 */

export const YOMA_SIZES = Object.freeze([
    "small",
    "medium",
    "large",
    "x-large"
]);

export const COMBAT_CATEGORIES = Object.freeze([
    "unit",
    "stalker",
    "boss",
    "swarm"
]);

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

const CATEGORY_MODIFIERS = Object.freeze({
    unit: Object.freeze({
        hp: 2,
        damage: 1
    }),
    stalker: Object.freeze({
        hp: 3,
        damage: 2
    }),
    boss: Object.freeze({
        hp: 5,
        damage: 4
    }),
    swarm: Object.freeze({
        hp: -1,
        damage: 1
    })
});

export function deriveCombatStats(size, combatCategory) {
    const baseline = SIZE_BASELINES[size];
    const modifier = CATEGORY_MODIFIERS[combatCategory];

    if (!baseline || !modifier) {
        throw new Error(
            "Valid size and combat category are required."
        );
    }

    return Object.freeze({
        maxHP: baseline.hp + modifier.hp,
        baseDamage: baseline.damage + modifier.damage
    });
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

    if (!Array.isArray(input.skills)) {
        errors.push("Profile skills must be an array.");
    }

    if (
        input.size != null &&
        !YOMA_SIZES.includes(input.size)
    ) {
        errors.push("Invalid Yōma size.");
    }

    if (
        input.combatCategory != null &&
        !COMBAT_CATEGORIES.includes(input.combatCategory)
    ) {
        errors.push("Invalid combat category.");
    }

    if (
        (input.size == null) !==
        (input.combatCategory == null)
    ) {
        errors.push(
            "Size and combat category must either both be supplied or both be omitted."
        );
    }

    return {
        valid: errors.length === 0,
        errors
    };
}

export function createCharmYomaProfile(input) {
    const validation = validateProfileInput(input);

    if (!validation.valid) {
        throw new Error(
            validation.errors.join(" ")
        );
    }

    const stats =
        input.size && input.combatCategory
            ? deriveCombatStats(
                input.size,
                input.combatCategory
            )
            : null;

    return Object.freeze({
        id: input.id,
        name: input.name,
        species: "yoma",
        size: input.size ?? null,
        combatCategory: input.combatCategory ?? null,
        skills: Object.freeze([...input.skills]),
        stats
    });
}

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

export function getProfileSkills(profile) {
    return Array.isArray(profile?.skills)
        ? [...profile.skills]
        : [];
}

export function hasProfileSkill(profile, skillId) {
    return getProfileSkills(profile).includes(skillId);
}

export function getModuleStatus() {
    return Object.freeze({
        id: MODULE_ID,
        version: MODULE_VERSION,
        initialized: true,
        charmCount: Object.keys(CHARM_PROFILES).length,
        summonedYomaCount: Object.keys(CHARM_YOMA_PROFILES).length,
        responsibilities: [
            "Charm definitions",
            "Charm effect metadata",
            "Summoned Yōma profiles",
            "Optional combat stat derivation"
        ],
        doesNotManage: [
            "Charm activation",
            "Resource consumption",
            "Battle execution",
            "Turn sequencing",
            "Summoning lifecycle"
        ]
    });
}

export default Object.freeze({
    CHARM_SLOT_COST,
    CHARM_IDS,
    CHARM_PROFILES,
    CHARM_YOMA_PROFILES,
    YOMA_SIZES,
    COMBAT_CATEGORIES,
    deriveCombatStats,
    validateProfileInput,
    createCharmYomaProfile,
    getCharmProfile,
    getAllCharmProfiles,
    getCharmYomaProfile,
    getAllCharmYomaProfiles,
    getProfileSkills,
    hasProfileSkill,
    getModuleStatus
});
