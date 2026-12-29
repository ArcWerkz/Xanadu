
/*
 * SKILL_LEDGER.js
 * Xanadu — Combat Skill Rules
 * Version: 1.0.51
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
 * DURATION SEMANTICS
 * - Positive timed effects use player_rounds (returns to Player control).
 * - Utility lifetimes such as hostile Yōma Split use utility_turns.
 * - Negative conditions on the Player use player_turns.
 * - Negative conditions on Yōma use yoma_rounds.
 * - durationTurns remains the legacy numeric count; durationUnit declares
 *   its clock. Explicit exceptions retain their specifically named clocks.
 *
 * This module does NOT execute skills.
 * It does not modify HP, MP, GP, turns, actors, or battle state.
 *
 * SKILL_POOL.js remains responsible for canonical skill identity.
 * COMBAT_AUTHORITY and the battle-resolution layer handle execution.
 *
 * Unspecified mechanics are intentionally left unspecified.
 */

const VERSION = "1.0.51";

/* Shared combat rules and actor baselines. */
export const PLAYER_CLASS_HIERARCHY = Object.freeze({
  dosa: Object.freeze({
    name: "Dosa",
    abilities: Object.freeze(["lantern", "mirror"]),
    disciplines: Object.freeze({
      occultism: Object.freeze({
        name: "Occultism",
        abilities: Object.freeze(["embalm"])
      }),
      purification: Object.freeze({
        name: "Purification",
        abilities: Object.freeze(["purify", "osmose"])
      })
    })
  }),
  mercenary: Object.freeze({
    name: "Mercenary",
    abilities: Object.freeze(["shoot", "grenade"]),
    disciplines: Object.freeze({
      combat_stim: Object.freeze({
        name: "Combat Stim",
        abilities: Object.freeze(["adrenaline", "sedative"])
      }),
      bullet_arts: Object.freeze({
        name: "Bullet Arts",
        abilities: Object.freeze(["craft_bullet", "fire_shot", "ice_shot"])
      })
    })
  }),
  hunter: Object.freeze({
    name: "Hunter",
    abilities: Object.freeze(["mark", "shot_correction", "shoot", "poach"]),
    disciplines: Object.freeze({
      hound: Object.freeze({
        name: "Hound",
        abilities: Object.freeze(["eat", "roar", "swipe"])
      }),
      hunt: Object.freeze({
        name: "Hunt",
        abilities: Object.freeze(["bodyguard", "assault"])
      })
    })
  }),
  brawler: Object.freeze({
    name: "Brawler",
    abilities: Object.freeze([]),
    disciplines: Object.freeze({
      stance: Object.freeze({
        name: "Stance",
        abilities: Object.freeze(["guard_stance", "release", "killer_stance"])
      })
    }),
    combatActions: Object.freeze(["pummel", "stinger", "athletics"])
  }),
  gambler: Object.freeze({
    name: "Gambler",
    abilities: Object.freeze(["shoot", "coin_toss"]),
    combatActions: Object.freeze(["take_cover"]),
    passiveEffects: Object.freeze(["coin_toss_on_damage"]),
    disciplines: Object.freeze({
      miser: Object.freeze({
        name: "Miser",
        abilities: Object.freeze(["haggle", "bribe", "extort"])
      }),
      twelve_chambers: Object.freeze({
        name: "12 Chambers",
        abilities: Object.freeze(["twelve_chambers"])
      })
    })
  }),
  soul_etcher: Object.freeze({
    name: "Soul Etcher",
    abilities: Object.freeze(["shoot", "absorb", "point", "detonate"]),
    disciplines: Object.freeze({
      homunculus_arts: Object.freeze({
        name: "Homunculus Arts",
        abilities: Object.freeze(["crystallize", "process", "prime"])
      }),
      body_horror: Object.freeze({
        name: "Body Horror",
        abilities: Object.freeze(["body_horror_heart"])
      })
    })
  })
});

export const COMBAT_RULES = Object.freeze({
  houndSkillSet: Object.freeze({
    ownerClass: "hunter",
    hp: 12,
    mp: 8,
    gp: 0,
    canEvolve: false,
    progression: "human_player_leveling",
    species: "werebeast",
    controlledBy: "hunter",
    companionSlot: true,
    turnControl: "hunter_commanded_companion_turn",
    autonomousActions: false,
    forms: {
      wolf: ["guard", "roar", "swipe"],
      human: ["guard", "eat", "revert_at_half_hp"]
    },
    fullHumanGaugeRevertBonus: { damageBonus: 2, hpRegeneration: 1, durationTurns: 2, durationUnit: "player_rounds" },
    skills: ["eat", "roar", "swipe", "revert"]
  }),
  companions: Object.freeze({
    dog: Object.freeze({
      ownerClass: "dosa",
      classExclusive: true,
      hp: 8,
      mp: 6,
      gp: 0,
      form: 0,
      mpRestoration: {
        amount: 1,
        everyTurns: 2
      },
      scratchFleas: {
        triggerChance: 0.2,
        effect: "waste_dog_turn_grooming"
      }
    })
  })
});


/* =========================================================
   CLASSIFICATIONS
========================================================= */

export const SKILL_CLASSIFICATIONS = Object.freeze({
  DOSA: "dosa",
  YOMA: "yoma",
  AUTONOMOUS: "autonomous",
  SPELL: "spell",
  CLASS_PASSIVE: "class_passive"
});

/* =========================================================
   RULE DEFINITIONS
========================================================= */

const DEFINITIONS = {

  /* -------------------------------------------------------
     DOSA CLASS-EXCLUSIVE SKILLS
  ------------------------------------------------------- */

  lantern: {
    id: "lantern",
    name: "Lantern",
    classification: "dosa",
    owner: { type: "class", id: "dosa" },
    playerCategory: "abilities",
    cost: { mp: 0 },
    target: "single_enemy",
    effect: {
      type: "damage_over_time",
      initialDamage: 1,
      damagePerTurn: 1,
      durationTurns: 3,
      durationUnit: "yoma_rounds",
      dynamicBonus: { source: "dog", stat: "missing_hp", perPoint: 1 },
      usesPerBattle: 3,
      onCast: { dosaBalance: { dark: 1, opposingLightDelta: -1 }, independentOfHitOrMiss: true }
    },
    rulesStatus: "defined"
  },

  mirror: {
    id: "mirror",
    name: "Mirror",
    classification: "dosa",
    owner: { type: "class", id: "dosa" },
    playerCategory: "abilities",
    cost: { mp: 0 },
    target: "party",
    effect: {
      type: "next_incoming_hit",
      damageReduction: 0.5,
      reflectedDamage: 0.5,
      usesPerBattle: 2,
      reflectionProgression: [1, 3, 6],
      progressionSource: "dog_successful_hits",
      progressionReset: ["x6_reflection", "charges_exhausted"],
      onCast: { dosaBalance: { light: 1, opposingDarkDelta: -1 } }
    },
    rulesStatus: "defined"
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

  guard: {
    id: "guard",
    name: "Guard",
    classification: "player_ability",
    owner: {
      type: "player",
      id: "player"
    },
    playerCategory: "abilities",
    companionAccess: ["hound", "friendly_charm_yoma"],
    target: "self",
    effect: {
      type: "guard",
      incomingDamageCapPerHit: 1,
      duration: "following_enemy_turn",
      expiresAt: "round_end"
    },
    rulesStatus: "defined"
  },

  occultism: {
    id: "occultism",
    name: "Occultism",
    classification: "discipline",
    owner: {
      type: "class",
      id: "dosa"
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
      id: "dosa"
    },
    discipline: "purification",
    playerCategory: "disciplines"
  },

  embalm: {
    id: "embalm",
    name: "Embalm",
    classification: "discipline_ability",
    owner: { type: "class", id: "dosa" },
    discipline: "occultism",
    target: "single_enemy",
    effect: {
      type: "two_turn_damage_mark",
      damagePerTurn: 1,
      durationTurns: 2,
      durationUnit: "yoma_rounds",
      onDeathFromAnySource: "leave_unstable_talisman",
      normalCombatLoot: "unchanged"
    },
    rulesStatus: "defined"
  },

  unstable_talisman: {
    id: "unstable_talisman",
    name: "Unstable Talisman",
    classification: "consumable",
    owner: { type: "class", id: "dosa" },
    activation: "inventory_feed_dog",
    availability: "outside_battle",
    effect: {
      type: "feed_dog",
      livingDog: { hpRestoration: 3 },
      hibernatingDog: { endHibernate: true, restoreHpPercent: 50 },
      gp: { default: 1, mediumChance: 0.4, mediumChanceAward: 3 },
      expirySuccessfulMovementSteps: 5,
      expiryStartsAfterBattle: true
    },
    rulesStatus: "defined"
  },

  purify: {
    id: "purify",
    name: "Purify",
    classification: "discipline_ability",
    owner: { type: "class", id: "dosa" },
    discipline: "purification",
    target: "single_enemy",
    cost: { mp: "all", lightBalance: 5 },
    cooldown: { durationTurns: 3, durationUnit: "player_turns" },
    effect: {
      type: "purify_execution_chain",
      instantKill: { chance: "medium", chanceValue: 0.40 },
      yomaBacklash: {
        chance: "low",
        chanceValue: 0.20,
        targets: ["all_living_enemies", "dog"],
        damageMaxHpPercent: 0.50
      },
      onEnemyKill: {
        byproduct: "bakaneko_coin",
        chance: "high",
        chanceValue: 0.75,
        activation: "automatic",
        inventoryItem: false,
        window: "next_enemy_round",
        survivalTrigger: "first_positive_enemy_damage_that_would_leave_player_below_20_percent_max_hp",
        survivalChance: 0.40,
        protectUntil: "end_of_enemy_round",
        restorePlayerHpToMaxPercent: 0.20,
        restoreTiming: "after_all_round_end_effects",
        dissolve: ["after_failed_roll", "after_successful_use", "when_player_returns_unused"]
      }
    },
    rulesStatus: "defined"
  },

  osmose: {
    id: "osmose",
    name: "Osmose",
    classification: "discipline_ability",
    owner: { type: "class", id: "dosa" },
    discipline: "purification",
    cost: { hp: 1, mp: 1 },
    effect: {
      type: "restore_dosa_action_charges",
      charges: { lantern: 1, mirror: 1 },
      lightDominant: { playerHp: 2, dogMp: 1, dogHp: 1 },
      darkDominant: {
        enemyTurnDamageChance: 0.40,
        randomEnemyDamage: 1,
        dogIncomingDamageReduction: 1,
        dogOutgoingDamageBonus: 1
      }
    },
    rulesStatus: "defined"
  },

  call: {
    id: "call",
    name: "Call",
    classification: "player_ability",
    owner: {
      type: "player",
      id: "player"
    },
    cost: {
      mp: 3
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
     MERCENARY
  ------------------------------------------------------- */

  grenade: {
    id: "grenade",
    name: "Conditional Grenade",
    classification: "class_ability",
    owner: { type: "class", id: "mercenary" },
    cost: { mp: 0 },
    target: "all_living_enemies",
    effect: {
      type: "conditional_elemental_grenade",
      load: {
        incendiary: { requiredConsecutiveSuccessfulShots: 2, source: "fire_shot" },
        stasis: { requiredConsecutiveSuccessfulShots: 2, source: "ice_shot" },
        fullChargeAtConsecutiveSuccessfulShots: 4,
        alternatingElementResetsOtherStreak: true
      },
      incendiary: { immediateDamage: 3, damagePerTurn: 1, durationTurns: 2, durationUnit: "yoma_rounds" },
      stasis: { immediateDamage: 4, mpDrainPerTurn: 1, durationTurns: 3, durationUnit: "yoma_rounds" },
      fullChargeDamageMultiplier: 2,
      launch: { clearsAllRemainingBulletArtsRounds: true, resetsShotStreak: true, craftBulletLockoutPlayerTurns: 2 }
    }
  },

  shoot: {
    id: "shoot",
    name: "Shoot",
    classification: "class_ability",
    owners: [
      { type: "class", id: "mercenary" },
      { type: "class", id: "hunter" },
      { type: "class", id: "gambler" },
      { type: "class", id: "soul_etcher" }
    ],
    cost: { mp: 0 },
    target: "single_enemy",
    effect: {
      type: "damage",
      amount: 1,
      blocked: false,
      misses: false
    }
  },

  adrenaline: {
    id: "adrenaline",
    name: "Adrenaline",
    classification: "discipline_ability",
    owner: { type: "discipline", classId: "mercenary", id: "combat_stim" },
    target: "single_friendly",
    cost: { mp: 0 },
    cooldownTurns: 2,
    effect: {
      type: "outgoing_damage_modifier",
      amount: 1,
      durationTurns: 1,
      durationUnit: "player_rounds"
    }
  },

  sedative: {
    id: "sedative",
    name: "Sedative",
    classification: "discipline_ability",
    owner: { type: "discipline", classId: "mercenary", id: "combat_stim" },
    cost: { mp: 0 },
    target: "single_eligible_enemy",
    effect: {
      type: "subdue_and_convert_to_tarot",
      successChanceByBulletArtsCount: { "0-1": 0.20, "2": 0.40, "3-4": 0.75 },
      excludedCombatCategories: ["boss", "stalker"],
      failure: { forfeitNextPlayerTurn: true },
      blueRifle: { removeFailureTurnPenalty: true, consumeOneBulletWhenAvailableOnEveryAttempt: true }
    }
  },

  craft_bullet: {
    id: "craft_bullet",
    name: "Craft Bullet",
    classification: "discipline_ability",
    owner: { type: "discipline", classId: "mercenary", id: "bullet_arts" },
    cost: { mp: 0 },
    effect: {
      type: "craft_bullet",
      consumesPlayerTurn: true,
      amount: 1,
      bonusChance: 0.40,
      bonusAmount: 2,
      maximumCapacity: 4,
      unavailableAtCapacity: true,
      unavailableAfterGrenadeLaunchPlayerTurns: 2
    }
  },

  fire_shot: {
    id: "fire_shot",
    name: "Fire Shot",
    classification: "discipline_ability",
    owner: { type: "discipline", classId: "mercenary", id: "bullet_arts" },
    cost: { bulletArts: 1 },
    target: "single_enemy",
    effect: {
      type: "elemental_shot",
      element: "fire",
      damage: 2,
      burn: { chance: 0.75, damagePerTurn: 1, durationTurns: 2, durationUnit: "yoma_rounds" }
    }
  },

  ice_shot: {
    id: "ice_shot",
    name: "Ice Shot",
    classification: "discipline_ability",
    owner: { type: "discipline", classId: "mercenary", id: "bullet_arts" },
    cost: { bulletArts: 1 },
    target: "single_enemy",
    effect: {
      type: "elemental_shot",
      element: "ice",
      damage: 1,
      freeze: { chance: 0.40, durationTurns: 2, durationUnit: "yoma_rounds" }
    }
  },

  panacea: {
    id: "panacea",
    name: "Panacea",
    classification: "discipline_ability",
    owner: { type: "discipline", classId: "mercenary", id: "combat_stim" },
    cost: { mp: 0 },
    target: "single_friendly",
    effect: {
      type: "remove_damage_over_time_effects",
      successChance: 0.40
    }
  },

  ironhide: {
    id: "ironhide",
    name: "Ironhide",
    classification: "discipline_ability",
    owner: { type: "discipline", classId: "mercenary", id: "combat_stim" },
    target: "single_friendly",
    cost: { mp: 2 },
    effect: {
      type: "incoming_damage_modifier",
      multiplier: 0.5,
      durationTurns: 2,
      durationUnit: "player_rounds"
    }
  },

  phosphorous: {
    id: "phosphorous",
    name: "Phosphorous",
    classification: "discipline_ability",
    owner: { type: "discipline", classId: "mercenary", id: "bullet" },
    cost: { mp: 1 },
    target: "next_shoot",
    effect: {
      type: "augment_next_attack",
      damageType: "fire",
      targetDamagePerTurn: 1,
      durationTurns: 3,
      durationUnit: "yoma_rounds"
    }
  },

  salpeter: {
    id: "salpeter",
    name: "Salpeter",
    classification: "discipline_ability",
    owner: { type: "discipline", classId: "mercenary", id: "bullet" },
    cost: { mp: 2 },
    target: "single_unit_class_yoma",
    effect: {
      type: "instant_kill",
      chance: 1
    }
  },

  diamond_rain: {
    id: "diamond_rain",
    name: "Diamond Rain",
    classification: "discipline_ability",
    owner: { type: "discipline", classId: "mercenary", id: "bullet" },
    cost: { mp: 4 },
    target: "all_enemies",
    effect: {
      type: "damage",
      amount: 1,
      chanceForDoubleDamage: 0.20,
      chanceRollScope: "cast",
      flavor: "lime_and_crystal_blessed_by_mountain_druids"
    }
  },

  /* -------------------------------------------------------
     HUNTER
  ------------------------------------------------------- */

  mark: {
    id: "mark",
    name: "Mark",
    classification: "class_ability",
    owner: { type: "class", id: "hunter" },
    cost: { mp: 0 },
    cooldownTurns: 2,
    target: "single_enemy",
    effect: {
      type: "incoming_damage_vulnerability",
      amount: 1,
      sources: ["charm_yoma", "companions"],
      durationTurns: 2,
      durationUnit: "player_rounds",
      duration: "until_target_defeated_or_replaced"
    }
  },

  shot_correction: {
    id: "shot_correction",
    name: "Shot Correction",
    classification: "class_ability",
    owner: { type: "class", id: "hunter" },
    cost: { mp: 0 },
    target: "single_marked_enemy",
    activation: { requires: "mark_active", availableWhileMarkActive: true },
    effect: {
      type: "delayed_shot",
      resolves: "start_of_hound_turn",
      damageBonus: 1,
      receivesCompanionMarkBonus: true
    }
  },

  poach: {
    id: "poach",
    name: "Poach",
    classification: "class_ability",
    owner: { type: "class", id: "hunter" },
    cost: { mp: 1 },
    target: "single_enemy",
    effect: {
      type: "instant_kill",
      successChanceTier: "medium",
      excludedCombatCategories: ["boss", "stalker"],
      failedAttempt: { forfeitNextPlayerTurn: true },
      rewards: {
        hide: { successChanceTier: "medium", collectionCapacity: 9 },
        tarot: { successChanceTier: "low", independentRoll: true }
      }
    }
  },

  bodyguard: {
    id: "bodyguard",
    name: "Bodyguard",
    classification: "discipline_ability",
    owner: { type: "discipline", classId: "hunter", id: "hunt" },
    cost: { mp: 2 },
    target: "hunter",
    effect: {
      type: "intercept_next_damage_event",
      protector: "hound",
      damageTransfer: "full_incoming_damage"
    }
  },

  assault: {
    id: "assault",
    name: "Assault",
    classification: "discipline_ability",
    owner: { type: "discipline", classId: "hunter", id: "hunt" },
    cost: { mp: 1 },
    target: "hunter_indicated_enemy",
    effect: {
      type: "damage",
      amount: 2,
      conditionalBonus: {
        when: "mark_active_on_target",
        amount: 1
      }
    }
  },

  eat: {
    id: "eat",
    name: "Eat",
    classification: "discipline_ability",
    owner: { type: "discipline", classId: "hunter", id: "hound" },
    target: "living_enemy",
    effect: {
      type: "damage_and_leech",
      damage: 1,
      successTier: "high",
      successChance: 0.75,
      restore: { hp: 3, mp: 1 },
      targetRemainsAlive: true
    }
  },

  revert: {
    id: "revert",
    name: "Revert",
    classification: "discipline_ability",
    owner: { type: "discipline", classId: "hunter", id: "hound" },
    target: "self",
    condition: { form: "human", hpPercentAtLeast: 50 },
    effect: {
      type: "change_form",
      form: "wolf",
      fullGaugeBonus: { damageBonus: 2, hpRegeneration: 1, durationTurns: 2, durationUnit: "player_rounds" }
    }
  },

  /* -------------------------------------------------------
     BRAWLER
  ------------------------------------------------------- */

  guard_stance: {
    id: "guard_stance",
    name: "Grit",
    classification: "discipline_ability",
    owner: { type: "discipline", classId: "brawler", id: "stance" },
    effect: { type: "activate_stance", stance: "guard" }
  },

  release: {
    id: "release",
    name: "Release",
    classification: "discipline_ability",
    owner: { type: "discipline", classId: "brawler", id: "stance" },
    condition: { stanceNot: "neutral" },
    effect: {
      type: "return_to_neutral",
      clearAllOngoingPlayerConditions: true,
      preserve: ["brawler_stance", "brawler_neutral_initialized"],
      restoreVitals: false
    }
  },

  killer_stance: {
    id: "killer_stance",
    name: "Grin",
    classification: "discipline_ability",
    owner: { type: "discipline", classId: "brawler", id: "stance" },
    effect: { type: "activate_stance", stance: "killer" }
  },

  pummel: {
    id: "pummel",
    name: "Pummel",
    classification: "player_action_command",
    owner: { type: "class", id: "brawler" },
    target: "single_enemy",
    cost: { neutral: { mp: 1 }, guard: { counterCharge: 1 }, killer: {} },
    effect: {
      type: "single_random_damage_roll",
      damageRange: [0, 3],
      zeroIsMiss: true,
      missRecoil: { hp: 1 },
      hitBonusActionChance: 0.2,
      neutral: { concussedChance: 0.4, enemyOutgoingDamageReductionPerStack: 1, maximumStacks: 3, thirdStackResets: true },
      guard: { maliceDamagePerActiveGuardTurn: 1, retaliationChanceWhenStruck: 0.2, maximumStacks: 3 },
      killer: { controlledBreathingChance: 0.2, nextSkillMpCost: 0, missedHitClearsCooldown: true }
    }
  },

  stinger: {
    id: "stinger",
    name: "Stinger",
    classification: "combat_action",
    owner: { type: "class", id: "brawler" },
    target: "random_enemies",
    cost: { mp: 1 },
    effect: {
      type: "multi_hit",
      hitEvents: 4,
      targetSelection: "random_living_enemy_per_jab",
      hitChance: 0.2,
      baseDamagePerSuccessfulHit: 1,
      additionalDamagePerSuccessfulHit: 1,
      doubleDamageChancePerSuccessfulHit: 0.4,
      resistanceTreatment: "pierce"
    }
  },

  athletics: {
    id: "athletics",
    name: "Athletics",
    classification: "combat_action",
    owner: { type: "class", id: "brawler" },
    condition: { requiredStance: "neutral", unavailableWhileActive: true },
    effect: {
      type: "evade_and_counter",
      durationTurns: 2,
      durationUnit: "player_rounds",
      evadeChancePerIncomingEnemyHit: 0.2,
      counterTriggersOnNonEvadedEnemyHits: [1, 2],
      firstHit: { stage: 1, damage: 2 },
      secondHit: { baseStage: 1, baseDamage: 2, stage2Chance: 0.4, stage2Damage: 4 },
      maximumCounterTriggersPerActivation: 2,
      counterPreservesRemainingAthleticsDuration: true
    }
  },

  /* -------------------------------------------------------
     GAMBLER
  ------------------------------------------------------- */

  coin_toss: {
    id: "coin_toss",
    name: "Coin Toss",
    classification: "class_ability",
    owner: { type: "class", id: "gambler" },
    cost: { gold: 5, mp: 1 },
    effect: {
      type: "random_two_outcome",
      chancePerOutcome: 0.5,
      durationTurns: 2,
      durationUnit: "player_rounds",
      heads: {
        shootDamageBonus: 1,
        hpDrainPerSuccessfulShoot: 1
      },
      tails: {
        bluffSuccessChance: 0.5
      }
    }
  },

  take_cover: {
    id: "take_cover",
    name: "Take Cover",
    classification: "combat_action",
    owner: { type: "class", id: "gambler" },
    cost: { mp: 0 },
    cooldownTurns: 1,
    target: "self",
    effect: {
      type: "evade_next_damage_instance",
      chance: 0.40,
      includesDamageOverTime: true,
      consumesOnAttempt: true
    }
  },

  coin_toss_on_damage: {
    id: "coin_toss_on_damage",
    name: "Coin Toss — Damage Response",
    classification: "class_passive",
    owner: { type: "class", id: "gambler" },
    trigger: {
      type: "positive_player_damage_applied",
      minimumDamage: 1
    },
    effect: {
      type: "apply_coin_toss_result",
      result: "tails",
      bluffSuccessChance: 0.5,
      durationTurns: 2,
      durationUnit: "player_rounds",
      cast: false,
      additionalPlayerAction: false,
      normalSkillCooldown: { skillId: "coin_toss", turns: 1 }
    }
  },

  haggle: {
    id: "haggle",
    name: "Haggle",
    classification: "discipline_ability",
    owner: { type: "discipline", classId: "gambler", id: "miser" },
    cost: { hp: 1, gold: 1 },
    effect: {
      type: "skill_cost_modifier",
      multiplier: 0.5,
      durationTurns: 1,
      durationUnit: "player_rounds"
    }
  },

  bribe: {
    id: "bribe",
    name: "Bribe",
    classification: "discipline_ability",
    owner: { type: "discipline", classId: "gambler", id: "miser" },
    cost: { gold: "selected_offer" },
    target: "single_enemy",
    effect: {
      type: "force_enemy_to_leave",
      goldSource: "player.gold",
      allowedOffers: [333, 666, 999],
      maximumOffer: 999,
      successChanceByOfferAndCombatCategory: {
        333: { Unit: 0.40, Swarm: 0.20, Stalker: 0 },
        666: { Unit: 0.75, Swarm: 0.40, Stalker: 0.20 },
        999: { Unit: 1, Swarm: 0.75, Stalker: 0.20 }
      },
      chanceScale: "player_current_hp / player_max_hp",
      chargeOfferOnFailure: true,
      excludedCombatCategories: ["Boss"]
    }
  },

  extort: {
    id: "extort",
    name: "Extort",
    classification: "discipline_ability",
    owner: { type: "discipline", classId: "gambler", id: "miser" },
    cost: { mp: 3 },
    target: "single_enemy",
    condition: {
      targetHPPercentAtOrBelow: 30
    },
    effect: {
      type: "extort_enemy_reward",
      successChance: 0.4,
      standardRewardSelection: "random_available_tarot_or_gold",
      standardRewardDistribution: { tarot: 0.5, gold: 0.5 },
      tarotSkillSource: "target_enemy_actual_combat_abilities_with_roster_fallback",
      goldFormula: "5 * sizeRank * combatCategoryMultiplier",
      sizeRanks: { Small: 1, Medium: 2, Large: 3, "X-Large": 4 },
      combatCategoryMultipliers: { Unit: 10, Swarm: 10, Stalker: 20, Boss: 30 },
      charmChance: 0.2,
      charmReward: "random_merchant_yoma_charm_profile",
      charmRollIndependent: true
    }
  },

  twelve_chambers: {
    id: "twelve_chambers",
    name: "12 Chambers",
    classification: "discipline_ability",
    owner: { type: "discipline", classId: "gambler", id: "twelve_chambers" },
    cost: { mp: 0 },
    cooldownTurns: 3,
    target: "all_enemies",
    effect: {
      type: "revolver_cylinder_match",
      cylinders: {
        gambler: { hand: "right", startingState: "empty", revolutions: 1, direction: "clockwise", validator: "random_chamber_and_glyph" },
        sharpshooter: { hand: "left", startingState: "empty", loading: "combat_event_triggers", revolutions: 3, direction: "counterclockwise", stop: "random_chamber" }
      },
      sharpshooterLoading: {
        devil: { trigger: "companion_takes_damage" },
        empress: { trigger: "player_misses_enemy_with_ability_or_skill" },
        tower: { trigger: "player_regenerates_hp" },
        judgement: { trigger: "player_takes_at_least_3_damage_in_one_instance" },
        hierophant: { trigger: "player_casts_spellbook_spell" },
        fool: { trigger: "player_spends_all_remaining_mp" }
      },
      loadingRule: "Each trigger loads one round of its glyph into a randomly selected vacant Sharpshooter chamber. Chamber number is not tied to glyph. Every qualifying event can load another round while a vacant chamber remains; occupied chambers are never overwritten. If all six chambers are occupied, further triggers load nothing.",
      trigger: "final_glyphs_match",
      mismatch: "no_effect",
      matchedEffect: {
        type: "area_damage",
        targetHPPercent: 50,
        hpBasis: "target_current_hp"
      },
      chamberOutcomes: {
        devil: {
          outgoingDamageModifier: 1,
          selfDamagePerActionPerTurn: 1,
          durationTurns: 2,
          durationUnit: "player_rounds"
        },
        empress: {
          enemiesIgnoreActor: true,
          durationTurns: 1,
          durationUnit: "player_rounds"
        },
        tower: {
          incomingDamageReduction: 2,
          durationTurns: 2,
          durationUnit: "player_rounds"
        },
        judgement: {
          enemyDamage: 1,
          enemyDamagePerActionPerTurn: 1,
          durationTurns: 3,
          durationUnit: "yoma_rounds"
        },
        hierophant: {
          restoreMPByCurrentHP: true,
          overflowIncreasesMaxMP: true,
          consumesHP: false,
          grantsImmediateExtraPlayerAction: 1
        },
        fool: {
          sealsAbilities: true,
          sealDurationTurns: 1,
          sealDurationUnit: "player_turns",
          nextAbilityDamageBonus: 3
        }
      }
    }
  },

  /* -------------------------------------------------------
     SOUL ETCHER
  ------------------------------------------------------- */

  crystallize: {
    id: "crystallize",
    name: "Crystallize",
    classification: "discipline_ability",
    owner: { type: "discipline", classId: "soul_etcher", id: "homunculus_arts" },
    cost: { mp: 1 },
    target: "none",
    effect: {
      type: "shoot_crystal_application_window",
      durationRounds: 2,
      durationPlayerReturns: 3,
      expiresOnPlayerReturn: 3,
      stacksPerShootHit: 1,
      inactiveGenerationChance: 0.20,
      activeGenerationChance: 1,
      generationChanceRollScope: "per_successful_shoot_hit",
      generatedStackAlsoFillsCrystalFacet: true,
      maximumStacksPerEnemy: 3,
      stunChancePerSuccessfulHit: 0.10,
      stunChanceStacksOnTarget: true,
      tripleDamageAtCrystalCapacity: true,
      tripleDamageMultiplier: 3,
      tripleDamageConsumesAllPlayerCrystalFacets: true,
      clearAllEnemyCrystalStacksOnWindowExpiry: true,
      clearPlayerCrystalFacetsOnWindowExpiry: true,
      enemyCrystalStackDurationTurns: 2,
      enemyStunChanceDurationRounds: 2,
      stacksPersistAfterWindow: false,
      cooldownTurnsAfterWindow: 1
    }
  },

  process: {
    id: "process",
    name: "Process",
    classification: "discipline_ability",
    owner: { type: "discipline", classId: "soul_etcher", id: "homunculus_arts" },
    cost: { mp: 0 },
    target: "single_fully_crystallized_enemy",
    effect: {
      type: "crystal_execution_and_healing_mist",
      instantKill: true,
      consumesEnemyCrystalStacks: true,
      healingMist: {
        playerHp: 3,
        eachLivingCompanionHp: 3,
        respectDefinedMaximumHp: true
      }
    }
  },

  prime: {
    id: "prime",
    name: "Prime",
    classification: "discipline_ability",
    owner: { type: "discipline", classId: "soul_etcher", id: "homunculus_arts" },
    cost: { mp: 1 },
    target: "state_dependent",
    effect: {
      type: "prime_companions",
      prime: {
        consumesPlayerTurn: false,
        armsAllLivingCompanions: true,
        preservesNormalCompanionActions: true,
        companionDamageBonus: 1,
        companionDamageBonusDuration: "their_next_companion_turn",
        killedWhilePrimed: { retaliationDamage: 1, target: "attacker", marksCompanionIneligibleForDetonate: true }
      },
      detonate: {
        actionVerb: "detonate",
        available: "first_player_return_after_primed_companion_turn",
        target: "all_living_enemies",
        requiresPlayerCrystalFacets: 1,
        damage: "playerCrystalFacetsConsumed + survivingPrimedCompanions",
        excludesCompanionsThatDiedWhilePrimed: true,
        consumesAllPlayerCrystalFacets: true,
        companionSurvivalChance: 0.20,
        survivorBondingChance: 0.65,
        bondingResult: "perfect_clone"
      }
    }
  },

  detonate: {
    id: "detonate", name: "Detonate", classification: "class_ability",
    owner: { type: "class", id: "soul_etcher" }, cost: { mp: 0, hp: 0 }, target: "all_living_enemies",
    turnCost: "sacrifices_turn",
    condition: { primeActive: true, detonateReady: true, atLeastOnePlayerCrystalFacet: true },
    effect: { type: "soul_etcher_detonation", resolvesThrough: "existing_prime_detonate_resolver",
      damage: "playerCrystalFacetsConsumed + survivingPrimedCompanions", consumesAllPlayerCrystalFacets: true,
      excludesCompanionsThatDiedWhilePrimed: true, companionSurvivalChance: 0.20,
      survivorBondingChance: 0.65, bondingResult: "perfect_clone" }
  },

  re_genesis: {
    id: "re_genesis",
    name: "Re-Genesis",
    classification: "discipline_ability",
    owner: { type: "discipline", classId: "soul_etcher", id: "homunculus_arts" },
    cost: { mp: 0 },
    target: "none",
    condition: {
      playerHpAtOrBelowMaxPercent: 50,
      primeActive: true,
      detonateReady: true,
      atLeastOneLivingSoulEtcherFleshClone: true
    },
    effect: {
      type: "consume_companions_and_enemy",
      consumeAllLivingCompanions: { chance: 1, instantKill: true },
      consumeOneRandomLivingEnemy: { chance: 0.40, instantKill: true },
      enemyConsumed: {
        playerMp: "set_to_zero",
        playerHp: "restore_to_maximum",
        bioResilience: { chance: 0.40, amount: "consumed_enemy_remaining_hp_before_consumption" }
      },
      noEnemyConsumed: {
        playerHpRestoration: "50_percent_of_lost_hp",
        bioResilience: false
      }
    }
  },

  absorb: {
    id: "absorb",
    name: "Absorb",
    classification: "class_ability",
    owner: { type: "class", id: "soul_etcher" },
    cost: { mp: 0, hp: 0 },
    target: "random_living_companion",
    effect: {
      type: "companion_absorption",
      successChance: 0.40,
      success: {
        killTarget: true,
        immediateCasterRecovery: { amount: "min(target_remaining_hp, floor(target_max_hp * 0.5))" },
        casterRegeneration: { hpPerTurn: 1, durationTurns: 2, durationUnit: "player_rounds" },
        casterGuard: { maxIncomingDamage: 1, durationTurns: 1, durationUnit: "player_rounds" }
      },
      failure: { casterDamage: 2 }
    }
  },

  point: {
    id: "point",
    name: "Point",
    classification: "class_ability",
    owner: { type: "class", id: "soul_etcher" },
    cost: { hp: 1 },
    condition: { minimumActorHp: 2 },
    target: "single_enemy",
    effect: {
      type: "command_companions",
      damagePerLivingCompanion: 1,
      fullCrystalTarget: "enemy_with_3_crystal_stacks",
      fullCrystalInteraction: {
        clearPlayerCrystalFacets: true,
        preserveTargetEnemyCrystalStacks: true,
        companionResolution: "existing_slot_order_evolution_or_replacement_effect"
      },
      noLivingCompanions: { summon: "organelle", strikeDamage: "current_player_hp_after_cost_divided_by_2", enterCompanionSlotAfterPlayerTurn: true }
    }
  },

  body_horror_heart: {
    id: "body_horror_heart",
    name: "Body Horror Heart",
    classification: "discipline_ability",
    owner: { type: "discipline", classId: "soul_etcher", id: "body_horror" },
    cost: { hp: 1 },
    condition: { minimumActorHp: 2, oncePerPlayerTurn: true },
    target: "self_and_living_body_horror_clones",
    effect: {
      type: "transfer_player_hp",
      hpPerLivingClone: 1,
      appliesToAllLivingClones: true,
      noLivingClones: { summon: "organelle", trigger: "split_off" }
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
    },
    dosaDominance: {
      dark: { consumeAllDark: true, secondHitChance: 0.20, secondHitHpCost: 0 },
      light: { consumeAllLight: true, onDamagingHit: { healPlayerHpChance: 0.20, amount: 1 } },
      neutral: { consumeBalance: false, effect: "normal_gnash" }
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
      additionalDogActions: 2,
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
      durationUnit: "utility_turns",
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
      durationUnit: "player_rounds",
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
      durationTurns: 1,
      durationUnit: "player_turns"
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
      durationUnit: "player_turns",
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
      durationUnit: "player_rounds",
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
      durationUnit: "player_rounds",
      projectileTreatment: "melee_ability"
    }
  },


  embody: {
    id: "embody",
    name: "Embody",
    classification: "companion_ability",
    owner: { type: "companion", id: "dog" },
    target: "self",
    effect: {
      type: "balance_attunement_until_dominance_shifts",
      light: {
        hpRestorationPerDogTurn: 1,
        outgoingDamageBonus: { stat: "humanity", multiplier: 0.10 }
      },
      dark: {
        outgoingDamageBonus: 1,
        hpLossPerDogTurn: 1
      },
      neutral: "cannot_activate"
    },
    rulesStatus: "defined"
  },
    brace: {
      id: "brace",
      name: "Brace",
      classification: "companion_ability",
      owner: { type: "companion", id: "dog" },
      cost: { mp: 0 },
      cooldownTurns: 2,
      target: "self",
      effect: {
        type: "reactive_stance",
        durationTurns: 1,
        durationUnit: "player_rounds",
        afterTakingDamage: { chance: "medium", chanceValue: 0.40, action: "swipe", requiresDogAlive: true },
        onSwipeHit: {
          greatHuntTriggerChance: "high",
          greatHuntTriggerChanceValue: 0.75,
          rewardChance: "high",
          rewardChanceValue: 0.75,
          lightDominantReward: "mirror_charge",
          darkDominantReward: "lantern_charge",
          rewardTiming: "start_of_next_player_turn"
        }
      }
    },
  awaken: { id: "awaken", name: "Awaken", classification: "discipline_ability", owner: { type: "discipline", classId: "dosa", id: "purification" }, target: "dog", condition: { dogHibernating: true, dogHPPercentAtLeast: 40 }, effect: { type: "end_hibernation", atFullHP: { forcedAbility: "roar", learnedSkillRequired: false, unblockable: true, cannotMiss: true, damage: { base: 2, addPlayerMissingHP: true }, enemyStunTurns: 2, playerStunTurns: 1 } } },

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
     DOG-EXCLUSIVE AUTONOMOUS ACTIONS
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
    owner: { type: "companion", id: "dog" },
    triggerChance: 0.2,
    effect: {
      type: "skip_action",
      reason: "grooming"
    },
    rulesStatus: "defined"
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
    name: "Quickstep",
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
      protector: "dog",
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

  burned: {
    id: "burned", name: "Burned", classification: "condition", target: "player",
    description: "During exploration, the Player takes 1 damage per movement step for 3 steps. In combat, the Player takes 1 damage per turn for 3 turns.",
    effect: { type: "movement_and_combat_damage_over_time", exploration: { damagePerStep: 1, durationSteps: 3 }, combat: { damagePerTurn: 1, durationTurns: 3, durationUnit: "player_turns" } }
  },

  befuddled: {
    id: "befuddled", name: "Befuddled", classification: "condition", target: "player",
    description: "The Player cannot use Player Class Abilities for 2 turns during combat.",
    effect: { type: "ability_restriction", restriction: "player_class_abilities", durationTurns: 2, durationUnit: "player_turns" }
  },

  confused: {
    id: "confused", name: "Confused", classification: "condition", target: "player",
    description: "During combat only, Medium Chance (40%): when attacking, the Player can accidentally target a living friendly Yōma. If acquired outside combat, it activates at the start of the next combat encounter; if acquired during combat, it activates immediately. It lasts for 2 combat turns.",
    effect: { type: "friendly_yoma_target_misdirection", chance: 0.40, durationTurns: 2, durationUnit: "player_turns", activation: "combat_start" }
  },

  stalwart: {
    id: "stalwart", name: "Stalwart", classification: "condition", target: "player",
    description: "The Player receives 1 less damage for 3 turns in battle.",
    effect: { type: "incoming_damage_reduction", amount: 1, durationTurns: 3, durationUnit: "player_rounds" }
  },

  frenzied: {
    id: "frenzied", name: "Frenzied", classification: "condition", target: "player",
    description: "Doubles damage dealt and damage received for 3 turns in battle.",
    effect: { type: "damage_modifier", outgoingDamageMultiplier: 2, incomingDamageMultiplier: 2, durationTurns: 3, durationUnit: "player_turns" }
  },

  temperance: {
    id: "temperance", name: "Temperance", classification: "condition", target: "player",
    description: "Restores 1 MP per successful movement step and advances the randomized encounter movement threshold twice as fast for 4 successful steps. It ends immediately when an encounter begins while active.",
    effect: { type: "condition", mpPerStep: 1, exploration: { durationSteps: 4 }, attractsEnemies: true, encounterStepProgressMultiplier: 2, endsOnEncounter: true }
  },

  curse_word: {
    id: "curse_word", name: "Curse Word", classification: "condition", target: "self",
    description: "Draws aggro to the caster and halves incoming damage for 2 turns.",
    effect: { type: "draw_aggro", durationTurns: 2, durationUnit: "player_rounds", incomingDamageMultiplier: 0.5 }
  },

  dissonance: {
    id: "dissonance", name: "Dissonance", classification: "condition", target: "companion_yoma",
    description: "Companion Yōma feel compelled to attack the Player. Low Chance (20%): on a Companion turn, a Yōma Companion may strike the Player for 1 damage. The effect lasts 2 turns.",
    effect: { type: "companion_attack_player", chance: 0.20, damage: 1, durationTurns: 2, durationUnit: "yoma_rounds" }
  },

  silenced: {
    id: "silenced", name: "Silenced", classification: "condition", target: "player",
    description: "Prevents the Player from using Spells and discipline Skills for 2 turns.",
    effect: { type: "ability_restriction", restrictions: ["spells", "discipline_skills"], durationTurns: 2, durationUnit: "player_turns" }
  },

  instigate: {
    id: "instigate",
    name: "Instigate",
    classification: "spell",
    target: "dog",
    effect: {
      type: "damage_modifier",
      outgoingDamageMultiplier: 2,
      outgoingDurationTurns: 1,
      outgoingDurationUnit: "player_rounds",
      incomingDamageMultiplier: 2,
      incomingDurationTurns: 2,
      incomingDurationUnit: "player_rounds"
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
      dogUntargetable: true,
      dogCannotPerformOtherActions: true,
      dogDurationRounds: 2,
      dogDurationUnit: "player_rounds",
      targetDurationRounds: 2,
      targetDurationUnit: "yoma_rounds",
      durationTurns: 2,
      onTargetDeath: {
        restoreDogMaxHP: true,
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
    target: "single_enemy",
    effect: {
      type: "compel_enemy_to_attack_own_side",
      chance: 0.20,
      persistsUntil: "target_death",
      fallback: "attack_self_when_no_other_targets"
    }
  },

  embolden: {
    id: "embolden",
    name: "Embolden",
    classification: "spell",
    target: "all_friendly_companions",
    effect: {
      type: "outgoing_damage_modifier",
      amount: 1,
      duration: "next_companion_turn"
    }
  },

  enthrall: {
    id: "enthrall",
    name: "Enthrall",
    classification: "spell",
    target: "single_enemy",
    effect: {
      type: "compel_enemy_to_attack_allies",
      chance: 0.20,
      persistsUntil: "target_death",
      fallback: "kill_self_when_no_other_targets_alive"
    }
  },

  vigilance: {
    id: "vigilance",
    name: "Vigilance",
    classification: "spell",
    target: "self",
    effect: {
      type: "independent_incoming_hit_dodge",
      chancePerHit: 0.50,
      durationTurns: 1,
      durationUnit: "player_rounds"
    }
  },

  inspired: {
    id: "inspired",
    name: "Inspired",
    classification: "spell",
    target: "self",
    effect: {
      type: "mp_recovery_and_damage_modifier",
      mpPerTurn: 1,
      damageBonus: 1,
      durationTurns: 2,
      durationUnit: "player_rounds"
    }
  },

  inspire: {
    id: "inspire",
    name: "Inspire",
    classification: "spell",
    rulesStatus: "effect_undefined"
  },

  restore: {
    id: "restore",
    name: "Restore",
    classification: "spell",
    cost: { mp: 2 },
    target: "self",
    effect: {
      type: "restore_hp",
      amount: 4
    }
  },

  renew: {
    id: "renew",
    name: "Renew",
    classification: "spell",
    target: "single_friendly_yoma",
    effect: {
      type: "consume_friendly_yoma_and_restore_hp",
      excludes: ["dog", "class_companions"],
      playerMaxHpRatio: 0.30
    }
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
