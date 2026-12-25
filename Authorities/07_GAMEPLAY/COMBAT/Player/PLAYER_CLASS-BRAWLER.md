# PLAYER CLASS DOSSIER — BRAWLER

A close-combatant whose Stance Discipline owns Neutral, Guard, and Killer controls/status. Stinger, Roundhouse, and Blitz are Pugilism combat actions; Athletics is a separate combat action. Neither receives a Discipline sidebar tab.

## Stance Discipline interface

The Brawler Discipline is a stance-status display, not a conventional list of stance abilities. It presents three peer status tabs:

| Stance | Glyph | Activation / role |
|---|---|---|
| Neutral | Fist (✊) | Default stance and refresher |
| Killer | Dagger (🗡) | Activated by Grin |
| Guard | Shield (🛡) | Activated by Grit |

Each tab displays live, pertinent state for that stance, including active effects, penalties, counters, thresholds, and remaining durations where applicable. Grit and Grin are stance-toggle commands; they are not separate Discipline tabs.

### Neutral — Fist

- Default stance; no incoming or outgoing damage bonuses or penalties.
- **Athletics:** An activated combat action. It requires Neutral stance, consumes the Player's action, and establishes a 2-turn effect without changing stance. Each incoming enemy hit has a Low Chance (20%) to be completely evaded.
- If an enemy hit is not evaded while Athletics is active, the Brawler immediately releases a full Stage 3 Counter (6 damage) during that Enemy turn. The existing Athletics duration continues after the Counter; it is not automatically reactivated or refreshed.
- Athletics is not active automatically at battle start or after another Counter.
- Neutral is the refresher stance: entering Neutral clears negative stance penalties.
- The Neutral tab displays Athletics remaining duration and the full-Counter trigger state.

### Guard — Shield

- **Grit** activates Guard Stance.
- All incoming damage is capped at 1 HP per hit.
- All attacks deal 1 less damage. This penalty increases by a further 1 each turn Guard remains active. Counter damage is exempt from this outgoing penalty.
- Guard costs 1 HP per turn to maintain.
- Incoming raw damage accumulates toward a **3 cumulative-damage Counter threshold**. Each accumulated damage point charges one stage: Stage 1 deals 2 damage, Stage 2 deals 4 damage, and Stage 3 deals 6 damage. Reaching 3 cumulative damage fully charges and automatically releases Stage 3.
- A single incoming hit of **5 or more raw damage** immediately releases Counter at **Stage 1 (2 damage)**, regardless of current gauge progress. Excessive force is a Stage 1 trigger, not a separate Counter type.
- The cumulative gauge and 5-damage single-hit threshold are independent. The gauge accumulates raw damage across events; excessive force evaluates one incoming hit before Guard's 1-HP-per-hit cap.
- Counter release ends Guard, returns the Player to Neutral, and starts Guard's 2-turn cooldown.
- The Stance Discipline displays the Counter gauge and 2 / 4 / 6 damage stages regardless of which stance status tab is selected. The Guard tab additionally displays cumulative buildup, the independent excessive-force threshold, current outgoing penalty stack, maintenance cost, and cooldown.

### Killer — Dagger

- **Grin** activates Killer Stance.
- The Player takes 2 additional damage from all sources.
- Damage dealt receives an additive **+0.01 per enemy** recorded in the Status **Kills** tracker.
- When a single hit reaches 5 or more damage after Killer's incoming penalty, the damage is redirected to MP instead of HP and the Player returns to Neutral.
- The Killer tab displays the incoming damage penalty, current Kills-derived damage bonus, and the 5-damage redirection threshold.

## Stance transitions

- Neutral is the default stance.
- Grit activates Guard.
- Grin activates Killer.
- Activating the other stance toggles out of the current stance and into the requested stance.
- Entering Neutral acts as a refresher and clears negative stance penalties.
- Guard Counter release and Killer's 5-damage redirection both return the Player to Neutral.

## Shared Player abilities

These are shared Player capabilities, independent of class:

- **Inspect / Talk** — General Player ability.
- **Guard** — General Player ability, distinct from Brawler Guard Stance.
- **Call / Dismiss** — General Player ability, available when at least one Charm is in Player inventory. Call summons the Yōma stored in a Charm into an empty Companion slot and costs 3 MP. Dismiss is the paired Player ability. Call does not consume Talismans or drain MP beyond its 3 MP cost. Charm durability is decremented once per battle in which that Charm is summoned; repeated summons in the same battle do not decrement it again. Finite Charms break after the battle in which their remaining charge reaches zero; Master Charms are permanent.

Call / Dismiss is not a class ability or subclass discipline skill. It remains independent of Doggo's Companion recovery mechanics.

## Pugilism

Pugilism is the skill grouping for Brawler combat actions, not a separate Discipline sidebar tab. Its actions are available regardless of whether the Brawler is in Neutral, Guard, or Killer stance.

#### Stinger
- **Cost:** 1 MP.
- **Sequence:** Fires four rapid jabs, each independently selecting a random living enemy.
- **Hit chance:** Low (20%) for each jab.
- **Damage:** Base damage is 1. Each successful hit increases the base damage of all subsequent jabs by 1.
- **Double damage:** Each successful hit has a Medium Chance (40%) to deal double its current jab damage.
- **Resistance:** Stinger pierces enemy resistance.

#### Roundhouse
- **Cost:** 2 MP and 1 HP.
- **Effect:** Each living enemy is independently hit for 2 damage on a Medium Chance (40%) roll.
- **Status:** Existing behavior retained.

#### Blitz
- **Cost:** 2 MP.
- **Sequence:** Strikes one selected enemy up to three times for 1 base damage per hit.
- **Hit chance:** Medium (40%) for each strike.
- **Effect:** If at least one strike lands, the target forfeits its next Enemy-phase action.

## Additional Pugilism actions

Additional skills may be learned into the Pugilism skill grouping for a class or individual Player. They remain Player Combat actions; Pugilism does not create another sidebar tab.

## Runtime status

- **Neutral / Guard / Killer stance system** — Implemented in CORE_ENTRY 1.9.42; static source verification only, no in-game combat test performed.
- **Counter gauge** — Implemented as three stages (2 / 4 / 6 damage); 3 cumulative raw incoming damage releases Stage 3, while one 5+ raw-damage hit releases Stage 1 for 2 damage. Guard Counter release returns to Neutral and starts a 2-turn Guard cooldown.
- **Stance status tabs and Counter gauge** — Implemented in Interface Authority 1.26.28; the three-stage gauge is rendered as live segmented progress as the dedicated Stance Discipline tab. The Counter gauge and 2 / 4 / 6 stages remain visible across Neutral, Killer, and Guard status tabs; stance-specific details remain contextual. Brawler Combat actions are not duplicated in the general Abilities panel. Visual/browser verification remains outstanding.
- **Pugilism combat actions** — Stinger, Roundhouse, and Blitz remain registered in the Pugilism skill group but are presented in the Player Combat action menu, not a Pugilism sidebar tab. CORE_ENTRY 1.9.45 retains their effects. Static source verification only; no in-game combat test performed.
- **Athletics** — Registered separately from Pugilism and implemented as a Neutral-only activated combat action in CORE_ENTRY 1.9.45: consumes the Player action, lasts 2 turns, has a 20% complete-evade chance per incoming enemy hit, and releases a full 6-damage Counter when an enemy hit is not evaded. It does not change stance and is no longer initialized automatically.
- **Wild Instinct** — Removed from the active Brawler class and runtime. Its former design is preserved in `WIP_PLAYER_CLASSES.md` as a non-executable WIP concept.

## Class boundaries and source references

- Inspect / Talk, Guard, and Call / Dismiss are shared Player abilities. Guard (the Player ability) is distinct from Brawler's Guard Stance.
- Grit and Grin are Brawler stance-toggle commands.
- Neutral, Guard, and Killer are status tabs in the Brawler Discipline.
- Stinger, Roundhouse, and Blitz belong to Pugilism and appear in the Player Combat action menu; Athletics is also a Player Combat action. Stinger, Roundhouse, and Blitz are available regardless of stance; Athletics requires Neutral stance. Pugilism does not receive a separate sidebar tab. Wild Instinct is not part of the active Brawler class; see `WIP_PLAYER_CLASSES.md`.
- Learned Spellbook Spells remain separate Player Spell actions.
- See [Player.md](./Player.md) for shared Player rules, Spellbook data, stats, progression, and equipment.

## Shared Player stats and progression

All Player classes use the same four primary stats. Each begins at **1**.

- **WIT — Player Spell damage.**
- **SOUL — Player Discipline Ability damage.**
- **HUMANITY — Companion attacks and abilities.**
- **MIGHT — Player Class Ability damage.**

Each stat inherently contributes to damage in its assigned category using the additive formula: **Final Damage = Base Damage + (Relevant Stat × 0.10)**. This is not a multiplier of base damage. Only the matching stat contributes; unrelated damage categories receive no contribution. The bonus is applied once per damage instance before existing outgoing modifiers.

On each level-up, the Player receives all of the following:
- One randomly selected primary stat increases by **1–3**.
- Maximum HP increases by either **1 or 3**.
- Maximum MP independently increases by either **1 or 2**.
- Current HP and current MP are both restored to their respective new maximums.

The HP and MP gains are independent of the primary-stat increase. The existing XP threshold remains **Player Level + (Dog Form × the lowest primary stat)**. These rules apply to every Player class.

## Shared Player Discipline interface construction

This class uses the shared Player interface process: Character Select selects the class, and the Stance Discipline receives its own peer tab in the fixed Discipline sidebar. The Brawler's three stance status tabs are presented within that tab. Pugilism remains a registered skill grouping whose commands appear in the Player Combat action menu, not a second Discipline tab. Class differences determine tab count and content, not a different Player construction. Dosa is the proof of concept: Mystic Arts and Dog's Discipline are separate tabs; Occultism and Purification remain composed inside Mystic Arts. See [Player.md](./Player.md) and [INTERFACE.md](../../../08_INTERFACE/INTERFACE.md) for the shared contract.
