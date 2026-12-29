# PLAYER CLASS DOSSIER — BRAWLER

A close-combatant whose Stance Discipline owns Neutral, Guard, and Killer controls/status. Pummel, Stinger, and Athletics are the only Brawler Player Combat actions. Roundhouse and Blitz are retired. Release is a stance command, not a Combat action.

## Stance Discipline interface

The Brawler has exactly one Discipline tab: **Stance**. It is a stance-control and status display, not a set of selectable stance-status tabs. Neutral is the default/home stance; Grit activates Guard Stance, Release returns to Neutral, and Grin activates Killer Stance. These three controls are Discipline commands, not Player Combat actions.

The top of the panel presents three persistent stance indicators in one horizontal row: **Shield (Guard) / Fist (Neutral) / Dagger (Killer)**. All three remain visible; the active stance glyph is white and inactive glyphs are grey.

Directly beneath those indicators, the three stance buttons appear in one horizontal row, in the same three-column alignment: **Grit / Release / Grin**. Grit is directly beneath Shield/Guard, Release is directly beneath Fist/Neutral, and Grin is directly beneath Dagger/Killer. All three buttons are equal peers in the same row; they must not wrap into a two-column or stacked layout. Release is disabled while Neutral is active.

Below the three stance buttons, the panel presents current effects in two side-by-side columns: **Positive** on the left and **Negative** on the right. These effect columns sit beneath the controls, not between the stance indicators and buttons. The live Counter gauge and stance-specific information follow below the effects. There are no clickable Neutral / Guard / Killer status selectors.


### Neutral — Fist

- Default stance; no incoming or outgoing damage bonuses or penalties.
- **Athletics:** A Neutral-only activated Combat action. It consumes the Player's action and establishes a 2-turn effect. Each incoming enemy hit has a Low Chance (20%) to be completely evaded.
- The first non-evaded enemy hit during an Athletics activation triggers Counter Stage 1 for 2 damage. The second non-evaded enemy hit triggers a separate Counter: Stage 1 for 2 damage, with a Medium Chance (40%) to become Stage 2 for 4 damage. Each of the first two hits triggers its own Counter; later hits during that activation do not trigger another. Counter release does not end or refresh Athletics; its remaining duration continues.
- Athletics is not active automatically at battle start. It is greyed out in Guard and Killer; an attempted activation outside Neutral logs “Athletics requires Neutral stance.”
- Release returns the Brawler to Neutral and clears all ongoing conditions affecting the Brawler from every source, including Athletics, Malice, Controlled Breathing, debuffs, buffs, and Guard cooldown. It does not restore HP or MP. The Athletics hit count belongs to the active 2-turn condition and resets when Athletics is activated again; it permits one Counter on each of the first two non-evaded enemy hits.
- Neutral is the home stance and carries no stance damage bonus or penalty. A successful Neutral Pummel has a Medium Chance (40%) to apply Concussed to its target, reducing that enemy's outgoing damage by 1 per stack. Concussed stacks to three; reaching the third stack ends the effect and resets its counter.

### Guard — Shield

- **Grit** activates Guard Stance.
- Every positive incoming hit from any source passes through a 3-point damage gate: 3 damage or less becomes 1 applied damage; damage above 3 has 3 subtracted (applied damage = total − 3).
- All attacks deal 1 less damage. This penalty increases by a further 1 each turn Guard remains active. Counter damage is exempt from this outgoing penalty.
- Guard costs 1 HP per turn to maintain.
- Each damaging hit that gets through the gate adds exactly **1 Counter gauge stage**, regardless of the hit's amount or source, up to 3/3. Reaching 3/3 automatically releases the full Stage 3 Counter for 6 damage.
- When the gauge reaches 3/3, the full Counter triggers automatically for **6 damage** against the incoming enemy source (or the default living enemy if the source is not an enemy), ends Guard, returns the Player to Neutral, and starts the 2-turn Guard cooldown. The automatic Counter removes Guard stance, Athletics, and Malice; unrelated ongoing conditions remain.
- The Stance Discipline always displays the Counter gauge and 2 / 4 / 6 damage stages. When Guard is active, it displays automatic release at 3/3, current outgoing penalty, maintenance cost, cooldown, and Malice. A successful Guard Pummel establishes Malice; its damage bonus increases by 1 each turn Guard remains active. While Malice is active, being struck has a Low Chance (20%) to trigger a retaliatory Pummel. Malice ends and resets on its third stack or when Guard is left.

### Killer — Dagger

- **Grin** activates Killer Stance.
- The Player takes 2 additional damage from all sources.
- Damage dealt receives an additive **+0.01 per enemy** recorded in the Status **Kills** tracker.
- When a single hit reaches 5 or more damage after Killer's incoming penalty, the damage is redirected to MP instead of HP and the Player returns to Neutral.
- When Killer is active, the Stance tab displays the incoming damage penalty, current Kills-derived damage bonus, and the 5-damage redirection threshold. A successful Killer Pummel has a Low Chance (20%) to prepare Controlled Breathing: the next Skill costs 0 MP, and if any of that Skill's hits miss, its cooldown is reduced to 0 turns.

## Stance transitions

- Neutral is the default stance.
- Grit activates Guard.
- Release returns to Neutral from Guard or Killer, clearing all ongoing Brawler conditions regardless of source.
- Grin activates Killer.
- Activating Grit or Grin toggles into the requested stance.
- Guard Counter release and Killer's 5-damage redirection also return the Player to Neutral; these automatic transitions do not perform Release's full condition cleanse.

## Shared Player abilities

These are shared Player capabilities, independent of class:

- **Inspect / Talk** — General Player ability.
- **Guard** — General Player ability, distinct from Brawler Guard Stance.
- **Call / Dismiss** — General Player ability, available when at least one Charm is in Player inventory. Call summons the Yōma stored in a Charm into an empty Companion slot and costs 3 MP. Dismiss is the paired Player ability. Call does not consume Talismans or drain MP beyond its 3 MP cost. Charm durability is decremented once per battle in which that Charm is summoned; repeated summons in the same battle do not decrement it again. Finite Charms break after the battle in which their remaining charge reaches zero; Master Charms are permanent.

Call / Dismiss is not a class ability or subclass discipline skill. It remains independent of Dog's Companion recovery mechanics.

## Pugilism

Pugilism is a skill grouping for Brawler Combat actions, not a separate Discipline sidebar tab. Pummel and Stinger are available in every stance. Athletics is a Neutral-only Player Combat action and is greyed out in Guard and Killer. Pummel's resource cost remains stance-dependent.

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

- **Neutral / Guard / Killer stance system** — Implemented in CORE_ENTRY 1.9.56; current stance, transition, upkeep, Counter, and condition behavior are statically source-verified. No in-game combat test performed.
- **Counter gauge** — Implemented as three stages (2 / 4 / 6 damage); each damaging hit received in Guard adds one gauge stage, up to 3/3. Gauge fill automatically releases the full 6-damage Counter at 3/3, targets the incoming enemy source (or the default living enemy if the source is not an enemy), returns to Neutral, and starts a 2-turn Guard cooldown.
- **Stance Discipline interface** — Implemented in Interface Authority 1.26.40; the three-stage gauge is rendered as live segmented progress in one Stance Discipline view. Grit, Release, and Grin appear in one horizontal three-column row directly beneath and aligned with the Guard, Neutral, and Killer stance indicators above (Grit under Shield, Release under Fist, Grin under Dagger). Positive and Negative effects appear beneath the buttons in two side-by-side columns. Release is disabled in Neutral; Grit activates Guard, Release returns to Neutral and clears all ongoing Brawler conditions, and Grin activates Killer. Athletics is disabled outside Neutral in the Player Combat action menu; the Stance tab displays its active duration and Counter behavior. Stance-specific details are contextual. Brawler Combat actions are not duplicated in the general Abilities panel. Visual/browser verification remains outstanding.
- **Pugilism combat actions** — Pummel is routed as a Player-sourced ability through the Player Action Validator to its CORE executor, and replaces the shared Guard action in the Brawler Combat menu; its per-cast 0–3 damage roll, stance-dependent cost, miss recoil, Killer-to-Neutral hit transition, and 20% bonus-action chance are implemented. Stinger is a class-sourced Combat action in the Pugilism grouping; its class-validation message identifies it as a Brawler Combat action, not a Discipline. Neutral Pummel applies Medium-Chance Concussed stacks; Guard Pummel starts Malice and its retaliation; Killer Pummel can prepare Controlled Breathing. Stinger is the only remaining Pugilism skill; Roundhouse and Blitz have been removed from the active Brawler catalogue, CORE executor, canonical Skill Pool, and Skill Ledger. The Player Combat action list is Pummel, Stinger, Athletics. Static source verification only; no in-game combat test performed.
- **Athletics** — Registered separately from Pugilism and implemented as a Neutral-only activated combat action in CORE_ENTRY 1.9.55: consumes the Player action, lasts 2 turns, and has a 20% complete-evade chance per incoming enemy hit. The first non-evaded enemy hit during an Athletics activation triggers Stage 1 Counter (2 damage). The second non-evaded enemy hit triggers a separate Counter: Stage 1 (2 damage), with a Medium Chance (40%) to become Stage 2 (4 damage). Each of the first two hits triggers its own Counter; later hits during that activation do not trigger another. Athletics remains active for its remaining duration. Entering Guard or Killer logs “Athletics requires Neutral stance”; an out-of-stance activation attempt also logs the same requirement.
- **Retired Brawler skills** — Wild Instinct, Roundhouse, and Blitz are absent from active catalogues and runtime. Their former design data is preserved in `WIP_PLAYER_CLASSES.md` as non-executable WIP concepts.

## Class boundaries and source references

- Inspect / Talk, Guard, and Call / Dismiss are shared Player abilities. Guard (the Player ability) is distinct from Brawler's Guard Stance.
- Grit, Release, and Grin are Brawler Stance Discipline commands. Release is class-sourced and registered/executable through Player Class Combat Authority.
- Neutral, Guard, and Killer are stance states presented in the single Brawler Stance Discipline view.
- Stinger belongs to Pugilism and appears in the Player Combat action menu; Pummel and Athletics are also Player Combat actions. Pummel uses the Player-ability route; Stinger and Athletics use the class combat-action route; Release uses the Stance Discipline route. Pummel and Stinger are available in every stance; Athletics requires Neutral. Roundhouse and Blitz are retired. Pugilism does not receive a separate sidebar tab. Wild Instinct is not part of the active Brawler class; see `WIP_PLAYER_CLASSES.md`.
- Learned Spellbook Spells remain separate Player Spell actions.
- See [Player.md](./Player.md) for shared Player rules, Spellbook data, stats, progression, and equipment.

## Shared Player stats and progression

All Player classes use the same four primary stats. Each begins at **1**. These contributions apply to every class; class starting-stat allocations have not been assigned.

| Stat | Contribution per point |
|---|---|
| **WIT** | +0.5 Spell damage; +0.5 Discipline damage; +1 MAX MP for every 2 WIT |
| **SOUL** | +1 MAX HP; +0.1 MAX MP; +0.25 Companion damage |
| **HUMANITY** | +3 percentage points to ailment evasion for every 5 HUMANITY; +0.01% to favorable event outcomes |
| **MIGHT** | +0.25 Class Ability damage; +0.20 Discipline damage; +0.01% general damage reduction |

Stat damage contributions are additive flat amounts per stat point, not the former +0.10-per-point formula. Where multiple stats contribute to one category, their contributions are added together: Discipline damage receives both WIT and MIGHT. MAX MP contributions from WIT and SOUL are cumulative; WIT grants each full 2-point increment, while SOUL grants 0.1 MAX MP per point. The existing random per-level MAX HP / MAX MP gains and full resource restoration remain separate progression effects.

On each level-up, the Player receives all of the following:
- One randomly selected primary stat increases by **1–3**.
- Maximum HP increases by either **1 or 3**.
- Maximum MP independently increases by either **1 or 2**.
- Current HP and current MP are both restored to their respective new maximums.

The existing XP threshold remains **Player Level + (Dog Form × the lowest primary stat)**. These progression rules apply to every Player class.

## Shared Player Discipline interface construction

This class uses the shared Player interface process: Character Select selects the class, and the Stance Discipline receives its own peer tab in the fixed Discipline sidebar. The current stance and its effects are presented in one view, with Grit and Grin as the only stance controls. Pugilism remains a combat-action grouping whose commands appear in the Player Combat action menu, not a second Discipline tab. Class differences determine tab count and content, not a different Player construction. Dosa is the proof of concept: Mystic Arts and Dog's Discipline are separate tabs; Occultism and Purification remain composed inside Mystic Arts. Character Select summaries are maintained in Interface Authority **1.27.9**; this dossier remains the detailed gameplay reference. Active canonical skill identities and structured class rules are registered in Skill Pool **1.3.19** and Skill Ledger **1.0.45**. See [Player.md](./Player.md) and [INTERFACE.md](../../../08_INTERFACE/INTERFACE.md) for the shared contract.

## Duration clock clarification

Athletics' positive 2-turn effect is measured in Player returns, not in each individual enemy action. It advances when Player control returns. The first two non-evaded incoming hits still trigger their separate Counter responses; those responses do not refresh or end Athletics. Runtime clock contract: CORE_ENTRY **1.9.127**, Turn Authority **1.3.7**, Skill Ledger **1.0.45**.
