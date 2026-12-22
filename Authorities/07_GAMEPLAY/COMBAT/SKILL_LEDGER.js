
/*
 * SKILL_LEDGER.js
 * Xanadu — Combat Skill Rules
 * Version: 1.0.0
 *
 * PURPOSE
 * Stores authoritative, declarative skill rules:
 * - Costs
 * - Targets
 * - Effects
 * - Durations
 * - Activation conditions
 * - Special restrictions
 *
 * This module does NOT execute skills.
 * It does not modify HP, MP, GP, turns, actors, or battle state.
 *
 * SKILL_POOL.js remains responsible for canonical skill identity.
 * COMBAT_AUTHORITY and the battle-resolution layer handle execution.
 *
 * Unspecified mechanics are intentionally left unspecified.
 */

const VERSION = "1.0.0";

/* =========================================================
   CLASSIFICATIONS
========================================================= */

export const SKILL_CLASSIFICATIONS = Object.freeze({
  ONMYOJI: "onmyoji",
  YOMA: "yoma",
  AUTONOMOUS: "autonomous",
  SPELL: "spell"
});

/* =========================================================
   RULE DEFINITIONS
========================================================= */

const DEFINITIONS = {

  /* -------------------------------------------------------
     ONMYOJI CLASS-EXCLUSIVE SKILLS
  ------------------------------------------------------- */

  burn: {
    id: "burn",
    name: "Burn",
    classification: "onmyoji",
    owner: {
      type: "class",
      id: "onmyoji"
    },
    playerCategory: "abilities",
    cost: {
      mp: 0
    },
    cooldownTurns: 2,
    target: "single_enemy",
    effect: {
      type: "damage_over_time",
      initialDamage: 1,
      damagePerTurn: 1,
      durationTurns: 2,
      onTargetDeath: {
        type: "jump_to_another_enemy"
      }
    }
  },

  shield: {
    id: "shield",
    name: "Shield",
    classification: "onmyoji",
    owner: {
      type: "class",
      id: "onmyoji"
    },
    playerCategory: "abilities",
    cost: {
      mp: 0
    },
    cooldownTurns: 2,
    target: "self",
    effect: {
      type: "damage_reduction_and_recovery",
      incomingDamageMultiplier: 0.5,
      recoveryPerTurn: {
        hp: 1
      },
      durationTurns: 2
    }
  },

  inspect: {
    id: "inspect",
    name: "Inspect",
    classification: "player",
    owner: {
      type: "player",
      id: "player"
    },
    playerCategory: "abilities",
    rulesStatus: "effect_undefined"
  },

  occultism: {
    id: "occultism",
    name: "Occultism",
    classification: "discipline",
    owner: {
      type: "class",
      id: "onmyoji"
    },
    discipline: "occultism",
    playerCategory: "disciplines"
  },

  purification: {
    id: "purification",
    name: "Purification",
    classification: "discipline",
    owner: {
      type: "class",
      id: "onmyoji"
    },
    discipline: "purification",
    playerCategory: "disciplines"
  },

  embalm: {
    id: "embalm",
    name: "Embalm",
    classification: "discipline_ability",
    owner: {
      type: "class",
      id: "onmyoji"
    },
    discipline: "occultism",
    target: "single_enemy",
    condition: {
      targetHPPercentAtOrBelow: 30
    },
    effect: {
      type: "encase_in_burial_sand",
      onTargetDeath: {
        choices: ["collect_burial_sand", "convert_to_tarot"]
      }
    },
    rulesStatus: "burial_sand_collection_resolution_undefined"
  },

  create_tarot: {
    id: "create_tarot",
    name: "Create Tarot",
    classification: "discipline_ability",
    owner: {
      type: "class",
      id: "onmyoji"
    },
    discipline: "occultism",
    cost: {
      mp: 0
    },
    target: "corpse_submerged_in_burial_sand",
    effect: {
      type: "create_tarot",
      abilitySource: "target_yoma_abilities",
      selection: "random_one"
    }
  },

  fuse_tarots: {
    id: "fuse_tarots",
    name: "Fuse Tarots",
    classification: "discipline_ability",
    owner: {
      type: "class",
      id: "onmyoji"
    },
    discipline: "occultism",
    target: "two_tarots_same_rank",
    effect: {
      type: "create_lucky_tarot",
      output: {
        skillCount: 1,
        doggoGpValue: "exceptional"
      },
      regularTarotDoggoGpValue: 1
    }
  },

  seal: {
    id: "seal",
    name: "Seal",
    classification: "discipline_ability",
    owner: {
      type: "class",
      id: "onmyoji"
    },
    discipline: "purification",
    cost: {
      mp: "all"
    },
    target: "single_enemy",
    restrictions: {
      excludedTargetTypes: ["stalker", "boss"]
    },
    effect: {
      type: "divine_technique",
      instantKillChance: null
    },
    failure: {
      type: "lose_resource",
      resource: "hp",
      amount: 1,
      when: "miss"
    },
    rulesStatus: "instant_kill_probability_undefined"
  },

  osmose: {
    id: "osmose",
    name: "Osmose",
    classification: "discipline_ability",
    owner: {
      type: "class",
      id: "onmyoji"
    },
    discipline: "purification",
    cost: {
      hp: 1
    },
    effect: {
      type: "restore_resource",
      resource: "mp",
      amount: 1
    }
  },

  transmog: {
    id: "transmog",
    name: "Transmog",
    classification: "discipline_ability",
    owner: {
      type: "class",
      id: "onmyoji"
    },
    discipline: "purification",
    cost: {
      mp: 1
    },
    target: "spellbook",
    effect: {
      type: "convert_item",
      from: "spellbook",
      to: "talisman"
    }
  },

  call: {
    id: "call",
    name: "Call",
    classification: "discipline_ability",
    owner: {
      type: "class",
      id: "onmyoji"
    },
    discipline: "purification",
    cost: {
      talismans: 3,
      mp: "all"
    },
    target: "charm",
    condition: {
      companionSlot: "empty"
    },
    effect: {
      type: "summon_yoma_from_charm",
      destination: "empty_companion_slot"
    }
  },

  /* -------------------------------------------------------
     YŌMA-EXCLUSIVE SKILLS
     These are available to eligible Yōma regardless of
     combat allegiance or origin.
  ------------------------------------------------------- */

  gnash: {
    id: "gnash",
    name: "Gnash",
    classification: "yoma",
    cost: {
      hp: 1
    },
    activationRequirement: {
      minimumHP: 2
    },
    target: "single_enemy",
    effect: {
      type: "damage",
      amount: 2
    }
  },

  swipe: {
    id: "swipe",
    name: "Swipe",
    classification: "yoma",
    cost: {
      hp: 1
    },
    activationRequirement: {
      minimumHP: 2
    },
    target: "all_enemies",
    effect: {
      type: "damage",
      amount: 1
    }
  },

  pester: {
    id: "pester",
    name: "Pester",
    classification: "yoma",
    cost: {
      hp: 1
    },
    activationRequirement: {
      minimumHP: 2
    },
    target: "all_enemies",
    effect: {
      type: "draw_aggro",
      additionalDoggoActions: 2,
      timing: "next_turn"
    }
  },

  split: {
    id: "split",
    name: "Split",
    classification: "yoma",
    cost: {
      hp: 1
    },
    activationRequirement: {
      minimumHP: 2
    },
    target: "self",
    effect: {
      type: "create_clone",
      statRatio: 0.5,
      damageRatio: 0.5,
      durationTurns: 2,
      occupiesCompanionSlot: true,
      joinsCombatLineup: true
    }
  },

  devour: {
    id: "devour",
    name: "Devour",
    classification: "yoma",
    cost: {
      hp: 1
    },
    activationRequirement: {
      minimumHP: 2
    },
    target: "single_enemy",
    condition: {
      targetHPPercentAtOrBelow: 30
    },
    effect: {
      type: "consume_enemy",
      reward: {
        gp: 1
      }
    },
    failure: {
      type: "lose_accumulated_gp",
      amount: "all"
    }
  },

  encrust: {
    id: "encrust",
    name: "Encrust",
    classification: "yoma",
    cost: {
      hp: 1
    },
    activationRequirement: {
      minimumHP: 2
    },
    target: "self",
    effect: {
      type: "protect_player",
      durationTurns: 3,
      companionCannotAct: true,
      damageReduction: 0.5,
      chance: null
    },
    rulesStatus: "probability_undefined"
  },

  roar: {
    id: "roar",
    name: "Roar",
    classification: "yoma",
    cost: {
      hp: 1
    },
    activationRequirement: {
      minimumHP: 2
    },
    target: "all_enemies",
    effect: {
      type: "halt_enemy_actions",
      chance: 0.2,
      durationTurns: 1
    }
  },

  snipe: {
    id: "snipe",
    name: "Snipe",
    classification: "yoma",
    cost: {
      hp: 1,
      mp: 1
    },
    target: "single_enemy",
    turnCost: "sacrifices_turn",
    effect: {
      type: "damage_remaining_hp_percent",
      amount: 0.5
    },
    rulesStatus: "rounding_undefined"
  },

  needle_rain: {
    id: "needle_rain",
    name: "Needle Rain",
    classification: "yoma",
    cost: {
      mp: 2
    },
    target: "enemy_party",
    effect: {
      type: "repeated_projectile_damage",
      hitEvents: 4,
      damagePerSuccessfulHit: 1,
      durationTurns: 2,
      hitResolution: "random_hit_or_miss"
    },
    rulesStatus: "target_randomization_undefined"
  },

  enshade: {
    id: "enshade",
    name: "Enshade",
    classification: "yoma",
    cost: null,
    target: "self",
    effect: {
      type: "darkness_aura",
      setting: "Sekai",
      evadesNextAttack: true,
      untargetable: true,
      durationTurns: 2,
      recoveryPerTurn: {
        hp: 1
      },
      actingCancelsEffect: true
    },
    rulesStatus: "activation_cost_undefined"
  },

  reflex: {
    id: "reflex",
    name: "Reflex",
    classification: "yoma",
    cost: {
      hp: 1
    },
    target: "self",
    effect: {
      type: "counter_projectiles",
      durationTurns: 2,
      projectileTreatment: "melee_ability"
    }
  },

  regenerate: {
    id: "regenerate",
    name: "Regenerate",
    classification: "yoma",
    cost: null,
    trigger: "fatal_damage",
    effect: {
      type: "slumber_recovery",
      preventsDeath: true,
      recoveryPerTurn: {
        hp: 1,
        mp: 1
      },
      recoveryStopsWhen: "hp_or_mp_reaches_max",
      returnsToCombat: true
    },
    aftermath: {
      durationBattles: 5,
      behavior: "acts_freely_and_disobeys_orders",
      mayAttackPlayer: true
    },
    restrictions: {
      forbiddenTechnique: true,
      appliesToAllYoma: true
    }
  },

  /* -------------------------------------------------------
     DOGGO-EXCLUSIVE AUTONOMOUS ACTIONS
  ------------------------------------------------------- */

  bite: {
    id: "bite",
    name: "Bite",
    classification: "autonomous",
    rulesStatus: "effect_undefined"
  },

  scratch_fleas: {
    id: "scratch_fleas",
    name: "Scratch Fleas",
    classification: "autonomous",
    rulesStatus: "effect_undefined"
  },

  /* -------------------------------------------------------
     SPELLBOOK SKILLS
     Shared canonical skills. Player and eligible Yōma
     use the same skill definitions.
  ------------------------------------------------------- */

  shadewalk: {
    id: "shadewalk",
    name: "Shadewalk",
    classification: "spell",
    effect: {
      type: "encounter_suppression",
      encounterChance: 0,
      duration: null
    },
    rulesStatus: "duration_undefined"
  },

  falcon: {
    id: "falcon",
    name: "Falcon",
    classification: "spell",
    effect: {
      type: "damage",
      amount: 2,
      additionalCast: {
        count: 1,
        timing: "second_turn"
      }
    }
  },

  quick_step: {
    id: "quick_step",
    name: "Quick Step",
    classification: "spell",
    effect: {
      type: "warp",
      distanceTiles: 4,
      direction: "facing",
      movementStepCounterIncrease: 0
    }
  },

  safeguard: {
    id: "safeguard",
    name: "Safeguard",
    classification: "spell",
    effect: {
      type: "intercept_player_damage",
      beneficiary: "player",
      protector: "doggo",
      chance: null,
      selection: "random"
    },
    restrictions: {
      mpCost: 0
    },
    rulesStatus: "probability_undefined"
  },

  samsara: {
    id: "samsara",
    name: "Samsara",
    classification: "spell",
    cost: {
      mp: "all"
    },
    target: "single_enemy",
    effect: {
      type: "damage_scaled_to_target_max_hp",
      scalingFormula: null
    },
    rulesStatus: "damage_formula_undefined"
  },

  refract: {
    id: "refract",
    name: "Refract",
    classification: "spell",
    cost: {
      mp: 1,
      frequency: "per_turn"
    },
    effect: {
      type: "reflect_damage",
      reflectedDamageRatio: 0.5,
      trigger: "damage_sustained",
      chance: null,
      duration: null
    },
    rulesStatus: "chance_and_duration_undefined"
  },

  temperance: {
    id: "temperance",
    name: "Temperance",
    classification: "spell",
    effect: {
      type: "condition",
      mpPerStep: 1,
      attractsEnemies: true
    }
  },

  curse_word: {
    id: "curse_word",
    name: "Curse Word",
    classification: "spell",
    target: "self",
    effect: {
      type: "draw_aggro",
      durationTurns: 2,
      incomingDamageMultiplier: 0.5
    }
  },

  instigate: {
    id: "instigate",
    name: "Instigate",
    classification: "spell",
    target: "doggo",
    effect: {
      type: "damage_modifier",
      outgoingDamageMultiplier: 2,
      outgoingDurationTurns: 1,
      incomingDamageMultiplier: 2,
      incomingDurationTurns: 2
    }
  },

  dissonance: {
    id: "dissonance",
    name: "Dissonance",
    classification: "spell",
    target: "player",
    effect: {
      type: "spell_restriction",
      durationTurns: 3,
      restriction: "cannot_cast_spells"
    }
  },

  subjugation: {
    id: "subjugation",
    name: "Subjugation",
    classification: "spell",
    cost: {
      mp: 3
    },
    target: "single_enemy",
    condition: {
      targetHPPercentAtOrBelow: 30
    },
    effect: {
      type: "convert_enemy_to_tarot",
      chance: null
    },
    rulesStatus: "probability_undefined"
  },

  subsume: {
    id: "subsume",
    name: "Subsume",
    classification: "spell",
    target: "single_living_enemy",
    effect: {
      type: "latch_onto_enemy",
      damagePerTurn: 1,
      restrictsEnemyActions: true,
      doggoUntargetable: true,
      doggoCannotPerformOtherActions: true,
      durationTurns: 2,
      onTargetDeath: {
        restoreDoggoMaxHP: true,
        damageMultiplier: 2,
        damageMultiplierDurationTurns: 1
      }
    }
  },

  /* -------------------------------------------------------
     EXISTING SPELL POOL
     Effects have not yet been defined.
  ------------------------------------------------------- */

  entice: {
    id: "entice",
    name: "Entice",
    classification: "spell",
    rulesStatus: "effect_undefined"
  },

  embolden: {
    id: "embolden",
    name: "Embolden",
    classification: "spell",
    rulesStatus: "effect_undefined"
  },

  enthrall: {
    id: "enthrall",
    name: "Enthrall",
    classification: "spell",
    rulesStatus: "effect_undefined"
  },

  vigilance: {
    id: "vigilance",
    name: "Vigilance",
    classification: "spell",
    rulesStatus: "effect_undefined"
  },

  inspired: {
    id: "inspired",
    name: "Inspired",
    classification: "spell",
    rulesStatus: "effect_undefined"
  },

  restore: {
    id: "restore",
    name: "Restore",
    classification: "spell",
    rulesStatus: "effect_undefined"
  },

  renew: {
    id: "renew",
    name: "Renew",
    classification: "spell",
    rulesStatus: "effect_undefined"
  }
};

/* =========================================================
   IMMUTABILITY
========================================================= */

function deepFreeze(value) {
  if (
    value === null ||
    typeof value !== "object" ||
    Object.isFrozen(value)
  ) {
    return value;
  }

  Object.freeze(value);

  for (const key of Object.keys(value)) {
    deepFreeze(value[key]);
  }

  return value;
}

const normalizedDefinitions = {};

for (const [id, definition] of Object.entries(DEFINITIONS)) {
  normalizedDefinitions[id] = deepFreeze({
    ...definition
  });
}

export const SKILL_LEDGER = Object.freeze(normalizedDefinitions);

/* =========================================================
   LOOKUP
========================================================= */

export function getSkillRules(skillId) {
  if (typeof skillId !== "string") return null;

  return SKILL_LEDGER[skillId] ?? null;
}

export function getAllSkillRules() {
  return Object.values(SKILL_LEDGER);
}

export function getSkillRulesByClassification(classification) {
  return Object.values(SKILL_LEDGER).filter(
    skill => skill.classification === classification
  );
}

export function hasSkillRules(skillId) {
  return Object.prototype.hasOwnProperty.call(
    SKILL_LEDGER,
    skillId
  );
}

/* =========================================================
   VALIDATION
========================================================= */

export function validateSkillRule(skillId) {
  const skill = getSkillRules(skillId);

  if (!skill) {
    return {
      valid: false,
      skillId,
      reason: "skill_rules_not_found"
    };
  }

  return {
    valid: true,
    skillId,
    classification: skill.classification,
    rulesStatus: skill.rulesStatus ?? "defined"
  };
}

export function getUnspecifiedSkillRules() {
  return Object.values(SKILL_LEDGER)
    .filter(skill => skill.rulesStatus)
    .map(skill => ({
      id: skill.id,
      name: skill.name,
      status: skill.rulesStatus
    }));
}

/* =========================================================
   MODULE STATUS
========================================================= */

export function getModuleStatus() {
  const skills = Object.values(SKILL_LEDGER);

  const defined = skills.filter(
    skill => !skill.rulesStatus
  ).length;

  const incomplete = skills.length - defined;

  return {
    module: "SKILL_LEDGER",
    version: VERSION,
    status: "ready",
    executionEnabled: false,
    totalSkills: skills.length,
    defined,
    incomplete
  };
}

/* =========================================================
   DEFAULT EXPORT
========================================================= */

export default SKILL_LEDGER;
