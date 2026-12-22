# Combat Authority and Rules

## Purpose

This document describes the combat model, authority boundaries, action categories, damage resolution, and current runtime coverage. The Skill Pool defines canonical skill identity. The Skill Ledger defines canonical rules. Neither catalogue alone executes a skill.

## Authority ownership

| Authority | Responsibility |
|---|---|
| `TURN_AUTHORITY` | Player, Companion, Enemy, and round sequencing. |
| `PLAYER_COMBAT_AUTHORITY` | Player-turn gate, target validation, action execution handoff, and Player action completion. |
| `PLAYER_ACTION_PIPELINE` | Player action validation and resolution routing. |
| `PLAYER_ACTION_VALIDATOR` | Validates action type, source, class/subclass access, learned Spell access, and configured validators. |
| `PLAYER_ACTION_RESOLVER` | Dispatches a validated action to its registered execution handler. |
| `ONMYOJI_COMBAT_AUTHORITY` / `ONMYOJI_SKILL_EXECUTOR` | Onmyōji class abilities Burn and Shield. |
| `PLAYER_CLASS_COMBAT_AUTHORITY` | Active Player class and subclass ability eligibility. |
| `COMBAT_AUTHORITY` / `COMBAT_ACTORS` | Player and Doggo identities, available skills, and skill access. |
| `SKILL_EXECUTION_AUTHORITY` | Executable Yōma/Companion skill effects, including Doggo's Subsume. |
| `BATTLE_AUTHORITY` | Temporary encounter participants, vitals, conditions, and battle state. |
| `GAME_STATE_AUTHORITY` | Persistent Player and Doggo resources, acquired abilities, inventory, and progression. |
| `COMBAT_TARGET_VALIDATOR` | Structural validation that requested battle targets exist and are eligible. |
| `SKILL_POOL` | Canonical skill IDs and classifications. |
| `SKILL_LEDGER` | Declarative costs, targets, effects, durations, and restrictions. |

A catalogue entry is not evidence of runtime execution. An action is available only when its access validation and execution handler are both connected.

## Player action categories

Player actions use the shared Player action pipeline.

| Category | Action contract | Source |
|---|---|---|
| Class Ability | `actionType: "ability"` | Current class |
| Player ability | `actionType: "ability"` | Player |
| Subclass Ability | `actionType: "ability"` | Current class; validated against active subclass |
| Spellbook Spell | `actionType: "skill"` | Player; must be learned and on the executable Spell allowlist |
| Item | `actionType: "item"` | Item |
| Other | `actionType: "other"` | Action-specific |

The Player action pipeline validates and resolves an action. `PLAYER_COMBAT_AUTHORITY` owns Player-turn eligibility and completes the Player action only when the handler returns `turnConsumed: true`.

### Class and subclass access

The active class is stored in `player.class`. The active subclass is stored in `player.subclass` (the legacy alias `player.subclassId` is also read). A subclass ability is not eligible merely because it exists in the Skill Ledger; it must belong to the active class/subclass and have an executable handler.

The current runtime allowlists are intentionally narrower than the full class/subclass catalogue:

- Base class actions connected: Shoot, Bluff, Coin Toss, plus Onmyōji Burn and Shield through the Onmyōji executor.
- Subclass actions connected: Mercenary/Bullet Salpeter; Brawler/Pugilist Roundhouse.
- Other registered class and subclass abilities remain unavailable until their missing rules or execution handlers are supplied.
- No subclass selection/progression UI is currently defined. The runtime reads the active subclass from Player state; it does not invent a subclass choice.

## Spell execution

Player Spellbook Spells use the Player action pipeline as learned Player skills. The validator checks that the skill is a Spell, is learned by the Player, has complete rules, and is in the current executable Spell allowlist.

The following Player Spells are connected:

| Spell | Runtime effect |
|---|---|
| Entice | 20% success; affected enemy attacks its own side until it dies. If no other enemy is alive, it attacks itself. |
| Embolden | All living friendly Companions gain +1 damage for their next Companion turn. |
| Enthrall | 20% success; affected enemy attacks its allies until it dies. If no other enemy is alive, it kills itself. |
| Vigilance | For 1 turn, each incoming Player hit independently has a 50% dodge chance. |
| Inspired | For 2 turns, +1 MP at each round end and +1 Player damage. |
| Restore | Costs 2 MP and restores 4 Player HP, capped at maximum HP. |
| Renew | Consumes one living friendly Charm Yōma and restores 30% of Player maximum HP. Doggo and class-based Companions are ineligible. |

Entice and Enthrall are target-bound statuses; their duration is the affected enemy's remaining life, not a turn counter. Their 20% chance is rolled once when the Spell is cast.

Doggo-exclusive Subsume is executed through the Yōma Skill Execution Authority, not the Player Spell handler. It latches onto one living enemy for 2 enemy turns, deals 1 damage per enemy turn, prevents that target from acting, and makes Doggo untargetable and unable to act while latched. If the target dies, Doggo returns to maximum HP and deals double damage during his next Companion turn. If the effect expires first, Doggo and the target become available again without the death reward.

Other registered Spells are not automatically executable. Incomplete or unconnected entries remain blocked.

## Damage resolution

Damage is applied against current Battle Authority participant state. Persistent Player and Doggo HP are synchronized back to Gameplay State.

The current damage paths are:

- Core combat damage for Player actions, direct Companion effects, and turn-resolution effects.
- Skill Execution Authority damage for Yōma skill execution.

Both paths account for connected outgoing damage modifiers, Spectre's party-wide reduction, Shield mitigation, Guard's per-hit cap, and Player Vigilance. Player/Companion damage bonuses are read from the source participant's active conditions. Marked-target bonus damage is recognized by the damage resolver, but Hunter Mark is not yet an executable action because its mark duration has not been specified.

Damage resolution order:
1. A Player Vigilance roll is made independently for each incoming hit.
2. Outgoing source modifiers are applied.
3. Spectre's active party reduction is applied.
4. Shield flat reduction and/or multiplier is applied.
5. Guard caps the final incoming hit at 1 damage.

## Conditions and duration ownership

Conditions are stored on Battle Authority participants. Turn/round processing is handled by the combat flow, not by the Skill Ledger.

Currently connected condition timing includes:
- Burn: enemy damage-over-time tick.
- Shield: flat damage reduction for 2 turns and 1 HP recovery for its first turn.
- Guard: 1 damage maximum per hit during the following enemy turn; expires at round end.
- Coin Toss: 2-turn result.
- Vigilance: one-turn independent dodge.
- Inspired: 2 round-end MP recoveries and +1 damage during the same duration.
- Embolden: +1 damage during the next Companion phase.
- Entice/Enthrall: target-bound until target death.
- Subsume: 2 enemy turns, with Doggo's action and targetability restrictions.

Spellbook Conditions acquired by READ and the Doggo Form 13 Transfer slot are catalogued and stored. Their complete passive application/execution system is still outstanding; a stored Condition is not proof that its passive is active.

## Runtime boundary and remaining work

The following remain registered but are not currently executable:

- Hunter Mark (mark duration unspecified).
- Brawler Guard Stance and Killer Stance (activation and stance-switching rules unspecified).
- Soul Etcher Crystalize (combo reset rule unspecified) and Substitute (Charm selection/interception resolution not connected).
- Mercenary Combat Stim abilities (activation costs unspecified), Ironhide (duration and cost unspecified), Phosphorous (damage duration unspecified), and Diamond Rain (double-damage chance unspecified).
- Hunter Hound Bodyguard (interception timing/MP payer unspecified), Assault (MP payer unspecified), and Poach (harvest timing/material values unspecified).
- Brawler Wild Instinct (damage amount/timing incomplete), Stinger (base damage/roll scope incomplete), and Blitz (action-prevention scope incomplete).
- Gambler Haggle (cost rounding/duration incomplete), Extort (loot selection/resolution incomplete), and 12 Chambers (chamber selection/HP damage basis incomplete).
- Soul Etcher Homunculus Arts (Tarot-to-Yōma execution handoff not connected) and Body Horror (regeneration amount/target resolution incomplete).
- Spellbook spells not in the Player Spell allowlist, including Shadewalk, Falcon, Quickstep, Safeguard, Samsara, Refract, Subjugation, Instigate, and Inspire. Subsume is the Doggo exception and is connected separately.
- Spellbook Condition passive execution, including the transferred Doggo Condition slot.
- Onmyōji Occultism and Purification command handlers still use their existing direct command route rather than the shared Player action pipeline.
- Item and Other Player action categories have contracts but do not yet have general execution handlers.

Do not add missing costs, probabilities, durations, target-selection rules, or success behavior by inference. Update the Skill Ledger and this document whenever a canonical rule changes.
