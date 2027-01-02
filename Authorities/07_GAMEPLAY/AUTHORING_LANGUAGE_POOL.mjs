/**
 * XANADU — Canonical Combat Language Pool
 *
 * Curated from PLAYER_CLASS_HIERARCHY, SKILL_POOL and SKILL_LEDGER.
 * Vocabulary is constrained authoring language, not runtime logic.
 * Terms retain semantic domains and provenance so the builder can
 * offer context-aware choices rather than an untyped word cloud.
 */
const freeze = value => {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {
    Object.freeze(value);
    Object.values(value).forEach(freeze);
  }
  return value;
};

export const COMBAT_LANGUAGE_POOL = freeze({
  id: "xanadu.combat-language-pool",
  version: "1.0.0",
  sourceAuthorities: [
    "Authorities/07_GAMEPLAY/COMBAT/SKILL_POOL.js",
    "Authorities/07_GAMEPLAY/COMBAT/SKILL_LEDGER.js#PLAYER_CLASS_HIERARCHY",
    "Authorities/07_GAMEPLAY/COMBAT/SKILL_LEDGER.js#DEFINITIONS"
  ],
  verbs: {
    attack: ["attack", "shoot", "strike", "pummel", "jab", "swipe", "stinger", "assault", "detonate", "fire"],
    target_and_control: ["mark", "designate", "point", "command", "intercept", "protect", "subdue", "halt", "redirect", "cover", "evade"],
    resource_and_preparation: ["load", "craft", "charge", "spend", "consume", "restore", "recover", "transfer", "absorb", "regenerate"],
    condition_and_transformation: ["apply", "inflict", "burn", "freeze", "crystallize", "prime", "process", "purify", "embalm", "reflect", "release", "reset", "clear"],
    chance_and_reward: ["wager", "toss", "bluff", "haggle", "bribe", "extort", "match", "roll", "execute", "poach", "summon", "convert", "leave", "reward", "bond"]
  },
  nouns: {
    actors: ["Player", "enemy", "living enemy", "friendly target", "companion", "Hound", "Yōma", "clone", "Organelle", "party"],
    combat: ["attack", "hit", "damage", "counter", "recoil", "shot", "strike", "action", "turn", "target", "mark", "interception"],
    resources: ["HP", "MP", "GP", "Gold", "bullet", "Bullet Arts round", "charge", "capacity", "Crystal facet", "stack"],
    states_and_effects: ["stance", "condition", "Burn", "Freeze", "stasis", "vulnerability", "protection", "reflection", "backlash", "regeneration", "cooldown", "duration"],
    thematic: ["Lantern", "Mirror", "Light", "Dark", "balance", "talisman", "glyph", "chamber", "cylinder", "Tarot", "crystal", "homunculus", "Body Horror"]
  },
  adjectives: {
    eligibility: ["living", "eligible", "marked", "indicated", "friendly", "hostile", "excluded"],
    state: ["active", "inactive", "primed", "crystallized", "frozen", "burned", "guarded", "neutral", "surviving", "consumed"],
    outcome: ["successful", "failed", "missed", "random", "independent", "conditional", "delayed", "immediate", "automatic"],
    quantity: ["remaining", "maximum", "minimum", "full", "empty", "vacant", "occupied", "consecutive", "additional", "opposing"],
    theme: ["incendiary", "elemental", "unstable", "spiritual", "reflected", "dominant", "unstable"]
  },
  quantities: {
    resource: {
      units: ["HP", "MP", "GP", "Gold", "bullets", "charges", "Crystal facets", "stacks"],
      examples: [0, 1, 2, 3, 4, 5, 8, 9, 12],
      constraints: ["non_negative", "integer_unless_explicitly_fractional"]
    },
    damage: {
      units: ["damage", "damage per hit", "damage per turn", "damage per successful hit", "maximum HP percent"],
      examples: [0, 1, 2, 3, 4],
      constraints: ["non_negative", "target_and_damage_type_required"]
    },
    chance: {
      units: ["probability", "percent"],
      examples: [0.1, 0.2, 0.4, 0.5, 0.65, 0.75, 1],
      tiers: { low: 0.2, medium: 0.4, high: 0.75 },
      constraints: ["between_zero_and_one", "roll_scope_must_be_declared"]
    },
    count: {
      units: ["hits", "hit events", "uses", "charges", "stacks", "targets", "chambers", "revolutions", "actions"],
      examples: [1, 2, 3, 4, 6, 12],
      constraints: ["non_negative_integer"]
    },
    currency: {
      units: ["Gold"],
      examples: [1, 5, 333, 666, 999],
      constraints: ["non_negative_integer", "offer_must_match_allowed_values_when_restricted"]
    },
    multiplier: {
      units: ["multiplier", "damage bonus", "cost multiplier"],
      examples: [0.5, 1, 2, 3],
      constraints: ["positive_number"]
    }
  },
  durations: {
    turn_clocks: [
      { id: "player_turns", label: "Player turns", meaning: "Counts Player turns." },
      { id: "player_rounds", label: "Player rounds", meaning: "Counts rounds returning to Player control." },
      { id: "yoma_rounds", label: "Yōma rounds", meaning: "Counts Yōma/enemy rounds." },
      { id: "utility_turns", label: "Utility turns", meaning: "Counts temporary utility lifetimes, such as clones." }
    ],
    event_bound: [
      "next_player_turn",
      "next_companion_turn",
      "following_enemy_turn",
      "start_of_hound_turn",
      "next_enemy_round",
      "round_end",
      "until_target_defeated_or_replaced",
      "first_qualifying_damage_event"
    ],
    examples: [
      { amount: 1, unit: "player_rounds", source: ["adrenaline", "take_cover"] },
      { amount: 2, unit: "player_rounds", source: ["mark", "coin_toss", "athletics"] },
      { amount: 3, unit: "yoma_rounds", source: ["lantern", "grenade"] },
      { amount: 2, unit: "yoma_rounds", source: ["embalm", "fire_shot"] },
      { amount: 2, unit: "utility_turns", source: ["split"] },
      { amount: 3, unit: "player_turns", source: ["purify"] }
    ],
    constraints: [
      "Every numeric duration must declare a clock.",
      "Use event_bound for event-terminated effects instead of inventing a turn count.",
      "Cooldown and effect duration are separate fields."
    ]
  },
  trigger_verbs: [
    "when", "after", "before", "while", "if", "until", "on", "at the start of", "at the end of"
  ],
  grammar: {
    direct_action: "When [actor] uses [action] on [target], [effect] [quantity] for [duration].",
    conditional_action: "If [condition] is true, [actor] [verb] [target] and [outcome].",
    event_trigger: "When [event] occurs, [effect] [target] [quantity] for [duration].",
    chance_effect: "[Effect] has a [chance] chance to [outcome] per [roll_scope].",
    resource_cost: "Spend [quantity] [resource] to [verb] [target].",
    stacking_effect: "Each successful [event] adds [quantity] [stack_type], up to [maximum].",
    delayed_effect: "At [event_bound], [queued_effect] resolves against [target].",
    state_transition: "While [state] is active, [action] [modified_behavior]; [exit_condition] clears [state]."
  },
  role_semantics: {
    combat_action: "A selectable combat command. Its action economy and turn cost must be explicit.",
    class_ability: "A capability granted by class ownership. It may be active, conditional, or passive only when explicitly classified.",
    discipline_skill: "A capability granted by a named discipline under a specific class.",
    passive_effect: "A non-selected rule that activates from a declared event or state predicate."
  },
  provenanceExamples: {
    combat_action: ["pummel", "stinger", "athletics", "take_cover"],
    class_ability: ["lantern", "mirror", "shoot", "grenade", "mark", "coin_toss", "absorb", "point", "detonate"],
    discipline_skill: ["embalm", "purify", "adrenaline", "fire_shot", "bodyguard", "grin", "bribe", "crystallize"],
    passive_effect: ["coin_toss_on_damage"]
  },
  authoringWarnings: [
    "Do not infer class ownership from a Skill Pool category.",
    "Do not merge combat actions and class abilities.",
    "Do not turn event triggers into free-text descriptions when a structured trigger can be selected.",
    "Do not accept a duration without a clock or explicit event-bound expiry.",
    "Do not treat chance tiers as exact probabilities unless a numeric mapping is present.",
    "Do not treat a discipline membership as proof that its Skill Ledger classification is correct."
  ]
});

export default COMBAT_LANGUAGE_POOL;
