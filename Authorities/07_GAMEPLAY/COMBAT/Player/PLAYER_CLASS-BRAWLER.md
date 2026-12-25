# PLAYER CLASS DOSSIER — BRAWLER

A close-combatant whose Stance Discipline owns Neutral, Guard, and Killer controls/status. Pummel, Stinger, and Athletics are the only Brawler Player Combat actions. Roundhouse and Blitz are retired. Neither receives a Discipline sidebar tab.

## Stance Discipline interface

The Brawler Discipline is a single stance-control and status display, not a set of selectable stance-status tabs. Neutral is the default state; Grit and Grin are the only stance controls.


The tab displays the current stance, active/inactive stance glyphs, live Counter gauge, and current effects. Shield (Guard) is left, Fist (Neutral) is center, and Dagger (Killer) is right; all three remain visible, with the active stance glyph white and inactive glyphs grey. Beneath the stance indicator, current beneficial effects appear in a left column and harmful effects in a right column. **Grit** activates Guard; **Grin** activates Killer. There are no clickable Neutral / Guard / Killer status selectors.

### Neutral — Fist

- Default stance; no incoming or outgoing damage bonuses or penalties.
- **Athletics:** An activated Combat action available in every stance. It consumes the Player's action and establishes a 2-turn effect without changing stance. Each incoming enemy hit has a Low Chance (20%) to be completely evaded.
- If an enemy hit is not evaded while Athletics is active, the Brawler immediately releases a full Stage 3 Counter (6 damage) during that Enemy turn. The existing Athletics duration continues after the Counter; it is not automatically reactivated or refreshed.
- Athletics is not active automatically at battle start or after another Counter.
- Neutral is the refresher stance: entering Neutral clears negative stance penalties. Athletics remains available in this stance, as it does in Guard and Killer.
- The Stance tab displays Athletics remaining duration and the full-Counter trigger state whenever Athletics is active, regardless of the current stance. A successful Neutral Pummel has a Medium Chance (40%) to apply Concussed to its target, reducing that enemy's outgoing damage by 1 per stack. Concussed stacks to three; reaching the third stack ends the effect and resets its counter.

### Guard — Shield

- **Grit** activates Guard Stance.
- All incoming damage is capped at 1 HP per hit.
- All attacks deal 1 less damage. This penalty increases by a further 1 each turn Guard remains active. Counter damage is exempt from this outgoing penalty.
- Guard costs 1 HP per turn to maintain.
- Incoming raw damage accumulates toward a **3 cumulative-damage Counter threshold**. Each accumulated damage point charges one stage: Stage 1 deals 2 damage, Stage 2 deals 4 damage, and Stage 3 deals 6 damage. Reaching 3 cumulative damage fully charges and automatically releases Stage 3.
- A single incoming hit of **5 or more raw damage** immediately releases Counter at **Stage 1 (2 damage)**, regardless of current gauge progress. Excessive force is a Stage 1 trigger, not a separate Counter type.
- The cumulative gauge and 5-damage single-hit threshold are independent. The gauge accumulates raw damage across events; excessive force evaluates one incoming hit before Guard's 1-HP-per-hit cap.
- Counter release ends Guard, returns the Player to Neutral, and starts Guard's 2-turn cooldown.
- The Stance Discipline always displays the Counter gauge and 2 / 4 / 6 damage stages. When Guard is active, it also displays cumulative buildup, the independent excessive-force threshold, current outgoing penalty stack, maintenance cost, cooldown, and Malice. A successful Guard Pummel establishes Malice; its damage bonus increases by 1 each turn Guard remains active. While Malice is active, being struck has a Low Chance (20%) to trigger a retaliatory Pummel. Malice ends and resets on its third stack or when Guard is left.

### Killer — Dagger

- **Grin** activates Killer Stance.
- The Player takes 2 additional damage from all sources.
- Damage dealt receives an additive **+0.01 per enemy** recorded in the Status **Kills** tracker.
- When a single hit reaches 5 or more damage after Killer's incoming penalty, the damage is redirected to MP instead of HP and the Player returns to Neutral.
- When Killer is active, the Stance tab displays the incoming damage penalty, current Kills-derived damage bonus, and the 5-damage redirection threshold. A successful Killer Pummel has a Low Chance (20%) to prepare Controlled Breathing: the next Skill costs 0 MP, and if any of that Skill's hits miss, its cooldown is reduced to 0 turns.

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

Pugilism is a skill grouping for Brawler Combat actions, not a separate Discipline sidebar tab. Pummel, Stinger, and Athletics are all available in every stance; stance modifies their effects or interacts with them, but never restricts their availability. Pummel's resource cost remains stance-dependent.

#### Pummel
- **Cost:** 0 base cost. In Neutral stance, costs 1 MP; in Guard stance, consumes 1 Counter gauge charge; in Killer stance, costs no MP or Counter charge.
- **Damage:** One random integer damage roll per cast, from 0–3. A 0 result is a miss; a 1–3 result is a hit. Pummel's rolled damage also inherits the active stance's outgoing damage modifier: Neutral has none, Guard applies its escalating outgoing damage penalty, and Killer applies its kill-count damage bonus before returning to Neutral.
- **On hit:** Low Chance (20%) to grant one additional Player action. A successful hit while in Killer stance returns the Brawler to Neutral.
- **On miss:** The Brawler takes 1 recoil damage. The stance does not change.
- Pummel replaces the shared Guard command in the Brawler's Player Combat action menu. It does not replace Grit, the Guard Stance control.

#### Stinger
- **Cost:** 1 MP.
- **Sequence:** Fires four rapid jabs, each independently selecting a random living enemy.
- **Hit chance:** Low (20%) for each jab.
- **Damage:** Base damage is 1. Each successful hit increases the base damage of all subsequent jabs by 1.
- **Double damage:** Each successful hit has a Medium Chance (40%) to deal double its current jab damage.
- **Resistance:** Stinger pierces enemy resistance.

## Additional Pugilism actions

Additional skills may be learned into the Pugilism skill grouping for a class or individual Player. They remain Player Combat actions; Pugilism does not create another sidebar tab.

## Runtime status

- **Neutral / Guard / Killer stance system** — Implemented in CORE_ENTRY 1.9.49; static source verification only, no in-game combat test performed.
- **Counter gauge** — Implemented as three stages (2 / 4 / 6 damage); 3 cumulative raw incoming damage releases Stage 3, while one 5+ raw-damage hit releases Stage 1 for 2 damage. Guard Counter release returns to Neutral and starts a 2-turn Guard cooldown.
- **Stance Discipline interface** — Implemented in Interface Authority 1.26.32; the three-stage gauge is rendered as live segmented progress in one Stance Discipline view. The current stance is displayed directly; Grit activates Guard and Grin activates Killer. Neutral is the default state. No clickable Neutral / Killer / Guard status selectors remain. Stance-specific details are contextual. Brawler Combat actions are not duplicated in the general Abilities panel. Visual/browser verification remains outstanding.
- **Pugilism combat actions** — Pummel is routed as a Player-sourced ability through the Player Action Validator to its CORE executor, and replaces Guard in the Brawler Combat menu; its per-cast 0–3 damage roll, stance-dependent cost, miss recoil, Killer-to-Neutral hit transition, and 20% bonus-action chance are implemented. Neutral Pummel applies Medium-Chance Concussed stacks; Guard Pummel starts Malice and its retaliation; Killer Pummel can prepare Controlled Breathing. Stinger is the only remaining Pugilism skill; Roundhouse and Blitz have been removed from the active Brawler catalogue, CORE executor, canonical Skill Pool, and Skill Ledger. The Player Combat action list is Pummel, Stinger, Athletics. Static source verification only; no in-game combat test performed.
- **Athletics** — Registered separately from Pugilism and implemented as an activated combat action available in every stance in CORE_ENTRY 1.9.49: consumes the Player action, lasts 2 turns, has a 20% complete-evade chance per incoming enemy hit, and releases a full 6-damage Counter when an enemy hit is not evaded. It does not change stance and is no longer initialized automatically.
- **Wild Instinct** — Removed from the active Brawler class and runtime. Its former design is preserved in `WIP_PLAYER_CLASSES.md` as a non-executable WIP concept.

## Class boundaries and source references

- Inspect / Talk, Guard, and Call / Dismiss are shared Player abilities. Guard (the Player ability) is distinct from Brawler's Guard Stance.
- Grit and Grin are Brawler stance-toggle commands.
- Neutral, Guard, and Killer are stance states presented in the single Brawler Stance Discipline view.
- Stinger belongs to Pugilism and appears in the Player Combat action menu; Pummel and Athletics are also Player Combat actions. Pummel uses the Player-ability route; Athletics uses the class-discipline route. Pummel, Stinger, and Athletics are all available regardless of stance; stance modifies or interacts with their effects but never gates availability. Roundhouse and Blitz are retired. Pugilism does not receive a separate sidebar tab. Wild Instinct is not part of the active Brawler class; see `WIP_PLAYER_CLASSES.md`.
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

This class uses the shared Player interface process: Character Select selects the class, and the Stance Discipline receives its own peer tab in the fixed Discipline sidebar. The current stance and its effects are presented in one view, with Grit and Grin as the only stance controls. Pugilism remains a registered skill grouping whose commands appear in the Player Combat action menu, not a second Discipline tab. Class differences determine tab count and content, not a different Player construction. Dosa is the proof of concept: Mystic Arts and Dog's Discipline are separate tabs; Occultism and Purification remain composed inside Mystic Arts. See [Player.md](./Player.md) and [INTERFACE.md](../../../08_INTERFACE/INTERFACE.md) for the shared contract.
