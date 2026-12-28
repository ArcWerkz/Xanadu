## Exploration Eye and deceptive-object runtime terms

- **Eye acquisition ring** — Separate tick-mark UI around the unchanged Eye glyph. It fills after 1,000 ms of continuous target lock; release commits the target and exposes its action.
- **Falsifier Tool** — One-tile black open-square map-authoring tool with a dropdown for deceptive object states.
- **False Candle** — Special candle switch; EXTINGUISH opens linked False Doors when all assigned switches are extinguished, or rolls a room event when unlinked.
- **False Door** — Deceptive door edge; DEMOLISH opens it after its linked switches are extinguished, or immediately if no candle is associated.
- **Booby Trapped Chest** — Special instance chest using DISARM; its Medium Chance reward is Tarot, Yōma Charm, or 2,000–5,000 Gold, with a separate Medium Chance 1-damage check.
- **Booby Trapped Door** — Door using LOCKPICK and a Yes / No risk prompt.
- **Magically Sealed Door** — Door using DISPEL; 1 MP per attempt with the specified success, damage, and surcharge chances.


## Exploration interaction and deceptive-object terms

- **Eye acquisition ring** — A separate tick-mark ring around the existing Eye glyph. It fills while the held Eye remains aimed at an eligible target; completion followed by release commits the target and exposes its action. It does not replace or modify the Eye glyph.
- **Falsifier Tool** — Planned one-tile authoring control, represented by a black open square, that converts an eligible authored object into the deceptive state selected from its dropdown.
- **False Wall** — A deceptive wall/hidden-entrance target eligible for Eye acquisition. Its exact mapping to the separately named False Door remains unresolved.
- **False Door** — Deceptive door target with the **DEMOLISH** action and possible False Candle switch associations. Kept distinct from False Wall pending explicit clarification.
- **False Candle** — Special candle switch associated with a False Door; **EXTINGUISH** resolves its door requirement or, without a door, a room event. Ordinary non-special candles are not Eye targets.
- **Booby Trapped Chest** — Special instance chest using **DISARM**. Its successful reward roll selects Tarot, Yōma Charm, or 2,000–5,000 Gold; it is not an ordinary loot chest.
- **Booby Trapped Door** — Door using **LOCKPICK** and a Yes / No risk prompt.
- **Magically Sealed Door** — Door using **DISPEL**, with a 1 MP base attempt cost and the specified success/failure/additional-cost chances.


# Xanadu Terminology Glossary & Linkback Index

**Status:** Living project reference  
**Authority:** Terminology, naming, and cross-document navigation  
**Maintenance rule:** Update this file whenever a term is introduced, renamed, reclassified, or materially changes meaning. Update the relevant canonical dossier and implementation in the same change. Do not let this glossary silently override runtime behavior or a more specific approved design decision.

This file is the shared vocabulary for Xanadu. It covers combat terminology, general gameplay verbs, Player terminology, and links back to the files that own each subject.

## Non-negotiable distinctions

### Guard and Guard Stance are different systems

| Term | Meaning | Where it belongs |
|---|---|---|
| **Guard** / **shared Guard action** | The general Player Combat action available to classes that retain it. It consumes the Player action and caps incoming damage at 1 per hit during the following Enemy turn; it expires at round end. Brawler replaces it with Pummel; Gambler replaces it with Take Cover. | Shared Player combat action. |
| **Guard Stance** / **Brawler Guard Stance** | A Brawler stance state activated by **Grit**. It uses the Brawler's 3-point incoming-damage gate, Counter gauge, upkeep, and stance-specific outgoing damage penalty. | Brawler's Stance Discipline. |
| **Grit** | The Brawler Discipline command that activates Guard Stance. | Brawler Stance Discipline. |
| **Counter** | A Brawler combat response. Its behavior depends on the system that generated it; do not assume every Counter is the Guard Stance gauge Counter. | Brawler combat mechanics. |

**Never use “Guard” as shorthand for Guard Stance when the distinction matters.** Use “shared Guard action” for the general Player action and “Guard Stance” for the Brawler stance. “Grit” names the command that enters Guard Stance; it is not the shared Guard action.

The Brawler's Pummel replaces the shared Guard action in the Brawler Combat action menu; the Gambler's Take Cover replaces it in the Gambler Combat action menu. Neither changes Grit or the Brawler Guard Stance control. These are separate routes and controls.

The shared Guard action's 1-damage cap must not be used to describe, explain, or implement the Brawler Guard Stance damage gate. Conversely, the Brawler's 3-point damage gate must not be attributed to the shared Guard action.

## Player primary stats

| Stat | Canonical contribution |
|---|---|
| **WIT** | +0.5 Spell damage and +0.5 Discipline damage per point; +1 MAX MP for every 2 WIT. |
| **SOUL** | +1 MAX HP, +0.1 MAX MP, and +0.25 Companion damage per point. |
| **HUMANITY** | +3 percentage points to ailment evasion for every 5 points; +0.01% to favorable event outcomes per point. |
| **MIGHT** | +0.25 Class Ability damage, +0.20 Discipline damage, and +0.01% general damage reduction per point. |

Damage additions are flat and cumulative; WIT and MIGHT both contribute to Discipline damage. WIT MAX MP uses complete 2-point increments, while SOUL MAX MP is cumulative at 0.1 per point. Runtime implements the damage, vitality, MP, damage-reduction, current hostile-ailment-evasion, and favorable world-event contributions. Each positive world-event outcome gains 0.01 percentage points per HUMANITY point; the combined increase is subtracted evenly from negative outcomes, while neutral outcomes remain unchanged. WIT's direct Spell damage route has no currently connected damaging Spellbook Spell.

## Combat terms

| Term | Canonical meaning / usage |
|---|---|
| **Combat** | The encounter system and its rules as a whole. |
| **Combat action** | An action command exposed for use during combat. A Player Combat action is not automatically a Discipline Ability. |
| **Player Combat action** | A combat command available to the Player in the combat action interface. It may be shared or class-specific and may use different validation/execution routes. |
| **Player Action Command** | A catalogue classification for a Player-sourced command handled by the Player action pipeline. It is not interchangeable with Class Ability or Discipline Ability. |
| **Class Ability** | An ability owned by the Player's current class and validated/executed through the class ability route. |
| **Discipline** | A named Player class discipline presented as its own discipline tab/view. A combat-action grouping is not a Discipline. |
| **Discipline Ability** | An ability registered to a specific Discipline and resolved under Discipline rules. |
| **Combat-action grouping** | A catalogue/UI grouping for related combat actions. It does not create a Discipline tab or change an action's execution category. |
| **Spellbook Spell / Spell** | A learned Player Spellbook skill. It remains separate from Class Abilities and Discipline Abilities. |
| **Skill** | A general catalogue/runtime term. When precision matters, state the actual category: Class Ability, Discipline Ability, Spellbook Spell, Player Action Command, Combat Action, Yōma Skill, or item action. |
| **Action source** | The authority/identity that submits an action (for example, Player-sourced or class-sourced). Source determines validation and routing; it is not necessarily the same as the catalogue owner. |
| **Owner** | The class, Discipline, actor, or system to which a catalogue entry belongs. |
| **Actor** | The combat participant taking an action or receiving an effect. |
| **Target** | The participant or object an action/effect resolves against. |
| **Player turn / Player action** | The Player's place in the combat sequence and the action opportunity consumed by a command. State whether a rule consumes the action, grants a bonus action, or is free. |
| **Enemy turn / Enemy phase** | The Enemy portion of the combat sequence. Do not use “round” when a rule applies only to the Enemy phase. |
| **Round** | The full combat cycle. A turn/phase and a round are not interchangeable. |
| **Condition** | A runtime state/effect attached to a participant, often with a duration, stack count, or trigger rule. |
| **Obelisk** | The third map-authored Talk NPC: a silent glowing stone beside a bone-and-wire altar. It offers Craft, Fuse, Distill, and Transmog and relocates after a failed Transmog. It is not a Player class ability. |
| **Safe Room** | The room currently occupied by the Obelisk. Its floor uses the Player start-room material; random encounters and Stalker manifestations are suppressed, and entering it clears Player Conditions and Dog's equipped Spellbook Condition. |
| **Obelisk Transmog** | A Talk NPC transaction that consumes one Spellbook and one Tarot for mutually exclusive 20% Accessory / 40% unowned Spellbook / 40% failure outcomes. Failure closes the Talk encounter and relocates the Obelisk. This is distinct from the retired Dosa Transmog class concept. |
| **Healing Mist** | The result of Obelisk Distill: one Tarot is consumed to restore up to 4 HP and 4 MP. |
| **Counter gauge** | The Brawler Guard Stance's three-stage gauge. Each qualifying damaging hit adds one stage; a full gauge automatically releases the Stage 3 Counter under the current implementation. This is distinct from Athletics' per-hit Counter triggers. |
| **Athletics Counter** | The separate Counter response attached to Athletics: first and second non-evaded enemy hits each trigger their own Counter during one activation; the second has a 40% chance to become Stage 2. It is not Guard gauge progression. |
| **Malice** | The Brawler Guard Pummel condition: its stack count increases with active Guard Stance turns, adds damage to subsequent Pummel attacks, and can retaliate when the Brawler is struck. |
| **Concussed** | The Neutral Pummel condition that reduces the affected enemy's outgoing damage by 1 per stack, up to the defined reset point. |
| **Controlled Breathing** | The Killer Pummel condition that makes the next Skill cost 0 MP and clears that Skill's cooldown if any of its hits miss. |
| **Stance** | A Brawler state (Neutral, Guard, or Killer) that modifies available actions/effects. A stance is not itself a combat action. |
| **Neutral** | The Brawler's home/default stance. Athletics requires Neutral. |
| **Guard Stance** | The Brawler stance entered by Grit. Use the full term to distinguish it from shared Guard. |
| **Killer Stance** | The Brawler stance entered by Grin. |
| **Grit / Release / Grin** | The three Brawler Stance Discipline commands: enter Guard Stance, return to Neutral, and enter Killer Stance. |
| **Pugilism** | The Brawler combat-action grouping. It is not a Discipline. |
| **Pummel** | A Brawler Player Action Command available in all stances, with stance-dependent costs and effects. |
| **Stinger** | A Brawler class-sourced Combat Action in the Pugilism grouping. |
| **Athletics** | A Brawler class-sourced Player Combat action requiring Neutral; it is not a Discipline Ability. |
| **Take Cover** | Gambler-only Player Combat action replacing shared Guard: 0 MP, 40% chance to evade the next positive incoming Player damage instance, including DOT; consumed on the attempt; 1-turn cooldown. Whenever Gambler actually takes positive damage, whether or not Take Cover was active, CORE automatically grants Coin Toss Tails' secondary escape effect without a cast or extra Player action and puts normal Coin Toss on a 1-turn cooldown. While Take Cover is active, actual damage queues All In → Tower; an evade while Take Cover is active queues Double Down → Judgement. The corresponding effect activates immediately at the next Player-phase entry, before combat-turn UI publication and other Player-turn effects, with an independent 2-turn prevention window per trigger. These follow-ups do not load Sharpshooter ammunition. |
| **Bribe** | Executable Gambler → Miser Discipline Ability. Offers 333 / 666 / 999 Gold from `player.gold`, spends the full offer on success or failure, and uses Unit / Swarm / Stalker base chances of 40/20/0%, 75/40/20%, and 100/75/20%, respectively. CORE scales the selected chance by Player current HP / maximum HP. Success removes an eligible target from the encounter as a departure, not a defeat. |
| **Bluff** | Former Gambler class ability, now WIP-only and not selectable or executable. |

## General gameplay verbs

Use these verbs consistently in design, dossiers, interface text, and code comments. If a verb has a specific gameplay meaning, do not substitute a near-synonym that obscures the event.

| Verb | Meaning / preferred use |
|---|---|
| **activate** | Deliberately enter or enable a state/effect through an action or explicit system command. Example: Grit activates Guard Stance. |
| **apply** | Attach a condition, modifier, or effect to a target. Example: apply Concussed. |
| **consume** | Spend a resource, charge, item, or action opportunity. State exactly what is consumed. |
| **validate** | Check whether an action is structurally valid and eligible before execution. |
| **register** | Add an action, ability, actor, or rule to an authoritative catalogue/registry. Registration alone does not make it executable. |
| **route** | Dispatch a validated action to its appropriate handler/executor. |
| **execute** | Run the registered handler that performs an action's gameplay effects. |
| **resolve** | Complete the processing of an action, hit, damage instance, or effect, including applicable modifiers and outcomes. |
| **trigger** | Cause a conditional event to occur when its specified condition is met. Use for event-driven effects, not for a player deliberately selecting an action. |
| **deal** | Inflict damage from an actor/source to a target. |
| **take / receive** | Describe damage applied to a participant. Distinguish raw/incoming damage from final applied damage when mitigation exists. |
| **mitigate** | Reduce incoming damage before final damage is applied. Name the rule and calculation. |
| **cap** | Set an upper limit on a value. Example: shared Guard caps damage at 1 per hit. Do not use “cap” for a subtractive damage gate. |
| **gate** | Apply a threshold rule to an incoming value. For Brawler Guard Stance, hits at or below 3 become 1; hits above 3 have 3 subtracted. |
| **redirect** | Change the destination/resource that receives an effect. Example: Killer's threshold can redirect damage from HP to MP. |
| **evade** | Avoid an incoming hit entirely. Do not use for damage reduction. |
| **block** | Prevent an attack/effect according to a defined blocking rule. Do not use as a synonym for evade or mitigate. |
| **retaliate** | Perform a response against an attacker after a qualifying incoming event. |
| **stack** | Increase the count/intensity of a stackable condition. State its maximum and reset/removal rule. |
| **reset** | Return a counter, stack sequence, or state to its defined starting value. State whether the condition itself remains. |
| **refresh** | Reapply or renew an existing effect's duration/state. Do not use when an effect merely continues with its remaining duration. |
| **preserve** | Keep a state/value unchanged through another event. Name what is preserved. |
| **clear** | Remove the specified condition(s) or state. State the scope; “clear all ongoing Player conditions” is broader than “remove Brawler stance.” |
| **remove** | Delete a specific condition, entry, or effect from active state. |
| **expire** | End naturally when a duration reaches its terminal point. Distinguish from manual clearing or forced removal. |
| **consume the Player action** | Spend the Player's current action opportunity. This is not the same as spending MP or another resource. |
| **grant a bonus action** | Give the Player an additional action opportunity under the relevant turn rules. |
| **cost / spend** | Deduct a named resource such as MP, HP, Gold, or a charge. Always name the resource and amount. |
| **available** | An action is currently eligible to be selected. Availability alone does not prove the action's executor works. |
| **disabled / unavailable** | The action cannot currently be selected or executed; state the actual restriction. |
| **defeat** | A participant reaches the encounter's defeat state under the applicable recovery rules. |
| **revive** | Restore a defeated participant to an active state under a specific recovery rule. |

## Player terminology

| Term | Canonical meaning / usage |
|---|---|
| **Player** | The human-controlled protagonist and persistent Player record. Use “Player” as the proper gameplay role, not as a synonym for every combat actor. |
| **Player class** | The selected class that determines class-specific abilities and Discipline access. |
| **Player ability** | Broad umbrella only. When discussing implementation or eligibility, specify its actual category and source. |
| **Shared Player ability** | A Player capability available independently of class, such as Inspect / Talk, shared Guard, and Call / Dismiss. Call is a 3 MP base-cost Charm summon with no Talisman cost. |
| **Player Combat action** | A command presented for combat use. It may be shared or class-specific. |
| **Player Action Command** | A specific action-source/catalogue category. Do not assume every Player Combat action uses this route. |
| **Class-sourced action** | An action submitted under the current Player class identity and validated by the class combat authority. |
| **Player-sourced action** | An action submitted under the Player identity and validated through the Player action route. |
| **Player action menu** | The interface area listing currently available Player Combat actions. It is distinct from the Discipline tab/view. |
| **Discipline tab/view** | The interface view for one Player Discipline. Do not place combat-action groupings here merely because their actions are class-specific. |
| **ABILITIES panel** | The general interface panel. Its contents do not redefine the underlying action category. |
| **Companion** | A party actor that participates alongside the Player. A Companion is not the Player and does not use Player action terminology unless explicitly controlled through a Player command. |
| **Yōma** | The game's creature/actor term. Specify hostile Yōma, summoned Charm Yōma, or Companion Yōma where the distinction matters. |
| **Hound** | The Hunter's werebeast Companion. Keep distinct from Dog. |
| **Dog** | The separate dog Companion and its associated Discipline/recovery systems. |

## Action and execution vocabulary

A complete action path should be described in this order:

1. **Registration** — the action exists in the relevant catalogue/registry.
2. **Availability / eligibility** — current class, Discipline, state, target, resource, and other requirements are checked.
3. **Validation** — the submitted action's type, source, ownership, and target are accepted.
4. **Routing** — the Player action pipeline dispatches the action to the correct route.
5. **Execution** — the registered executor performs the gameplay operation.
6. **Resolution** — costs, hit/miss, damage, conditions, triggers, and state changes are applied.
7. **Turn completion** — the action's turn-consumption or bonus-action behavior is committed.

Do not describe a feature as implemented merely because it is visible in the interface, registered in a catalogue, or documented. Trace the complete path and verify the gameplay effects.

## Dosa / Dog action terms

| Term | Canonical meaning / usage |
|---|---|
| **Lantern** | Dosa Action Command with 3 charges per battle. Deals 1 immediate damage and applies a 3-turn Burn; each tick adds 1 damage per point of Dog's missing MAX HP. Casting gains 1 Dark and subtracts 1 Light, even on a miss. |
| **Mirror** | Dosa Action Command with 2 charges per battle. Splits the next incoming enemy hit against Dosa or Dog in half, reflecting the other half. Dog's successful hits raise reflection strength to x3, then x6. Casting gains 1 Light and subtracts 1 Dark. |
| **Dosa command charges** | Encounter-local Lantern and Mirror use counts. Initialize at battle start; do not persist between encounters. Great Hunt can add extra charges during an encounter. |
| **Mirror reflection strength** | The multiplier applied to the reflected half of an incoming hit. Dog's successful enemy hits advance x1 → x3 → x6; the sequence resets after the x6 reflection resolves or Mirror charges run out. |
| **Embalm** | Dosa Occultism Discipline Ability. Marks any living enemy for 2 turns and deals 1 base damage plus SOUL at each round end. Any damage source that defeats the marked enemy during the active window leaves an Unstable Talisman; normal combat loot is unchanged. Embalm gains 2 Dark and subtracts 2 Light. |
| **Fuse Tarots** | Shared Inventory function available to every Player outside battle. Consumes two different regular Tarots, each holding one skill, and creates one Lucky Tarot retaining one input skill at equal 50/50 odds. Lucky Tarots cannot be fusion inputs. |
| **Unstable Talisman** | Item left by an enemy killed from any source while Embalm's two-turn mark is active. FEED DOG consumes it: a living Dog restores 3 HP; a Hibernating Dog awakens at 50% MAX HP. Grants 1 GP, with a Medium Chance (40%) to grant 3 GP instead. It dissolves after 5 successful movement steps after battle if unused. |
| **Purify** | Dosa Purification Discipline Ability. Costs 2 MP and 1 Mirror charge for a Low Chance (20%) to instantly kill one living enemy. A miss consumes one additional Mirror charge. Gains 2 Light and subtracts 2 Dark. |
| **Osmose** | Dosa Purification Discipline Ability. Costs 1 HP and 1 MP and restores 1 Lantern and 1 Mirror charge. Light dominance adds 2 Player HP, 1 Dog HP, and 1 Dog MP. Dark dominance grants Dog +1 outgoing damage and -1 incoming damage, plus a Medium Chance (40%) to strike a random enemy for 1 damage at Enemy-turn start. |
| **Dosa Light/Dark Balance** | Persistent opposing Player-state values used by Dosa Mystic Arts. Gaining an amount of Light subtracts the same amount from Dark; gaining Dark subtracts the same amount from Light. Values are clamped from 0 to 5. Equal values are Neutral; the greater value is dominant. Lantern/Mirror shift by 1; Embalm/Purify shift by 2. |
| **Great Hunt** | Dog Brace follow-up: after a reactive Swipe deals damage, a 65% chance to trigger Great Hunt is followed by a separate 65% chance to find a Mirror charge under Light dominance or a Lantern charge under Dark dominance. The charge is added at the start of the next Player turn. |
| **Dog Brace** | Dog's 0-MP, 1-turn reactive Combat Action with a 2-turn cooldown. Each positive damage instance has a 40% chance to trigger free Swipe if Dog survives. A damaging reactive Swipe has a 65% chance to trigger Great Hunt, followed by a separate 65% chance to find a Mirror charge under Light dominance or a Lantern charge under Dark dominance; the charge is added at the next Player-turn start. Neutral balance gives no reward. It does not redirect aggro or prevent fatal damage. |
| **Embody** | Dog's commanded balance-attunement action. While Light dominates, Dog restores 1 HP per Dog turn and gains additional damage equal to Player Humanity × 0.100. While Dark dominates, Dog gains +1 damage and loses 1 HP per Dog turn. The attunement ends when its dominance shifts. |
| **Bargain** | Unassigned WIP Player-class concept. Not registered, selectable, or executable; mechanics remain undefined. |
| **Transmog** | Former Dosa Purification concept: consume a selected Spellbook to create a Talisman. Retained only in the Player-class WIP reserve; not registered, selectable, or executable. |

| **봉 / 파** | Hangul glyphs used on the Dosa Mystic Arts controls: 봉 labels Purify (Seal) and 파 labels Embalm (Break). |



## Soul Etcher Heart

The Body Horror Heart costs 1 Player HP, overheals every living Companion by 1 HP beyond its maximum, and does not consume the Player's turn. It can be used once per Player turn. If no Companion is present, it triggers a special Split Off that creates an Organelle.

## Soul Etcher / Body Horror terms

| Term | Canonical meaning / usage |
|---|---|
| **Soul Etcher Action Commands** | Class Action Commands: Shoot, Absorb, and Point. They use the same class-ability command route and Player Combat menu grouping as Dosa Lantern and Mirror. Shoot uses the existing 1-base-damage action; Absorb randomly targets a living Companion with a 40% kill chance and caster recovery or 2-damage failure; Point costs 2 HP and commands each living Companion to deal exactly 1 damage, with an Organelle fallback when none are alive. Split Off is passive, not an Action Command; Pound of Flesh has no Basic Attack. |
| **Absorb** | Soul Etcher class Action Command. Randomly targets one living Companion; Medium Chance (40%) to kill it. The caster alone receives the outcome: success grants the caster +1 HP at the start of each of its next 2 turns; failure deals 2 damage to the caster. Player casts recover Player HP from Gameplay State; Organelle casts recover the Organelle. The selected Companion is only the target and receives no caster effect. Costs 0 MP and requires a living Companion. No weakened-enemy modifier. |
| **Point** | Soul Etcher class Action Command costing 2 Player HP and requiring at least 3 Player HP. Living Companions each deal 1 damage to the selected enemy during the Player's turn. With no living Companions, an Organelle strikes for current Player HP / 2 and enters a Companion slot after the Player's turn with Bio Resilience: temporary HP equal to 50% of the Player's post-cost HP, not taken from the Player, expiring at the next Player turn. If the selected enemy has 3 Enemy Crystal Stacks, Point clears the Player's accumulated Crystal Facets but preserves the enemy's Stacks, then applies the existing Companion slot-order evolution / replacement effect. |
| **Homunculus Arts** | Soul Etcher Discipline containing the three-shard crystal, Crystallize / Process, Point's Crystal interaction, and Prime / Detonate. Tarot Invocation is a WIP-only concept and is not registered or executable. The Interface shows the three shard facets above Crystallize / Process and Prime / Detonate controls. |
| **Tarot Invocation** | WIP-only former Soul Etcher concept: spend 1 Player HP to execute a Tarot's stored Yōma skill through a temporary Homunculus actor and consume one Tarot use. It is not registered, selectable, or executable in the current runtime; see [WIP_PLAYER_CLASSES.md](./Authorities/07_GAMEPLAY/COMBAT/Player/WIP_PLAYER_CLASSES.md). |
| **Player Crystal Facet (Crystal shard)** | One of three Player-owned green facets in the Homunculus Arts crystal. Player facets are generated only by successful Soul Etcher Player Shoot or automated Perfect Clone Shoot hits: Low Chance (20%) while Crystallize is inactive, guaranteed while active. Facets are consumed by Detonate or the triple-damage Shoot, or cleared by Point / Crystallize resolution. |
| **Enemy Crystal Stack** | An enemy-applied stack generated by successful Soul Etcher Shoot hits: Low Chance (20%) while Crystallize is inactive and guaranteed while active. Stacks build the target's Crystallize Stun chance, are capped at three per enemy, and expire two turns after their latest application. They are distinct from the Player's three Crystal Facets. |
| **Crystallize** | Active Homunculus Arts Discipline ability costing 2 MP. Opens a two-Player-turn window covering the activation Player turn and the immediately following Player turn. During the window, every successful Player or Perfect Clone Shoot hit generates a Player Crystal Facet and applies one Enemy Crystal Stack to the struck enemy, up to 3. Each hit adds 10 percentage points to that enemy's cumulative Stun chance; the chance is rolled on each hit and resets after a successful Stun. Enemy Crystal Stacks and Stun buildup expire two turns after their latest application. When the Player's three-facet crystal reaches capacity, the next Shoot deals triple damage; all enemy stacks, Stun buildup, and Player facets are then cleared and Crystallize enters its one-Player-turn cooldown. If the window expires before capacity, the same clearing and cooldown begin without a triple-damage shot. Outside the window, successful Shoot hits have a Low Chance (20%) to generate a Player facet and Enemy Crystal Stack, without the stacking Stun chance. |
| **Process** | Homunculus Arts action available against an enemy with 3 Enemy Crystal Stacks. Kills the selected enemy immediately, consumes those enemy stacks, and heals the Player and every living Companion by 3 HP, respecting defined maximum HP. |
| **Prime / Detonate** | One two-state Homunculus Arts button. Prime costs 2 MP and does not consume the Player turn; it arms all living Companions to keep their normal actions and deal +1 damage on their next Companion turn only. A Primed Companion killed before Detonate deals 1 damage to its attacker. Detonate becomes available on the next Player turn, requires at least one Player Crystal Facet, and hits every living enemy for Player facets consumed + Primed Companions that survived without dying while Primed; any Companion that died while Primed is excluded even if restored before Detonate. It consumes all remaining facets; each surviving Primed Companion has a 20% survival chance, and each survivor independently has a 65% chance to become a Perfect Clone. |
| **Body Horror** | Soul Etcher Discipline built around a live Player-HP Heart meter and two living-clone growth slots. The polygonal Heart is a background image with a red blood fill proportional to current / maximum Player HP. The unframed white mechanical-counter readout is the clickable control; each cast costs 1 Player HP and overheals every living Companion by 1 HP beyond maximum. It can be cast once per Player turn and does not consume the Player's turn. If no Companion is present, it triggers a special Split Off that creates an Organelle in a free slot; the readout remains enabled when Soul Etcher has at least 2 HP. Its upper-left result glyph shows white `+` for successful Player-cast Absorb and white `−` for failure; no glyph appears before a Player-cast result. All Player HP decreases briefly flash `−`, and all increases briefly flash `+`, before the stored Absorb result returns. |
| **Split Off** | Body Horror passive that triggers at Player-turn start when its 1-Player-turn cooldown has expired and Soul Etcher has at least 2 HP; it sheds 1 Player HP and creates a 1-HP Pound of Flesh if a slot is free, or force-evolves the next eligible flesh clone in Companion slot order by one stage if both slots are occupied. If no clone can evolve, it does not trigger. It does not invoke a Charm, consume MP or inventory, or use the Player action. The clone appears in the normal Companion slot and mirrored Body Horror Discipline slot. |
| **Pound of Flesh** | 1-HP living flesh occupying a Companion slot for 2 turns. At the start of its own Companion turn, Substantiate has a 40% chance to kill it. If it survives, it immediately makes a 65% High Chance Wild Growth attempt to evolve into Organelle; failure leaves it at 1 HP with no attack action. It has a 40% Substitution chance to sacrifice itself and absorb the Player's next incoming damage instance. |
| **Wild Growth** | Pound of Flesh evolution check: High Chance (65%) immediately after it survives its Substantiate check on its own Companion turn. A failed attempt leaves Pound of Flesh alive at 1 HP without an attack action. |
| **Organelle** | Clone stage starting at 2 HP with no MAX HP cap. Reaching this stage extends expiry by 1 turn. It has a 40% Substitution chance to sacrifice itself and absorb the Player's next incoming damage instance, a 65% High Chance to cast Absorb on its turn if another living Companion exists, and one 65% High Chance to evolve into Perfect Clone on its next scheduled Companion turn after becoming an Organelle, regardless of HP gained; an eligible evolution attempt takes priority over Absorb for that turn. An Organelle generated by Point also receives temporary Bio Resilience HP equal to 50% of the Player's post-cost HP until the next Player turn. |
| **Perfect Clone** | Persistent clone stage with 5 HP and no expiry condition. Genetic Hardening adds 1 damage per HP gained as Organelle above 3 HP. On its own Companion turn, it first has a 20% Low Chance to destabilize and die instantly; if it survives, it has a 65% High Chance to cast Shoot. |
| **Genetic Hardening** | Perfect Clone damage bonus: +1 damage for each HP gained while it was an Organelle above the 3-HP threshold. |
| **Homunculus Arts runtime status** | Connected. CORE validates and executes Crystallize, Process, Point's Crystal interaction, and Prime / Detonate through the Player class action pipeline; CORE and Skill Execution Authority apply the Primed Companion damage / death effects across direct and skill-based damage paths. Player Crystal Facets are generated only by successful Player or Perfect Clone Shoot hits (20% chance outside Crystallize, guaranteed while active); Enemy Crystal Stacks are applied to the struck enemy, capped at three, and their Stun buildup expires after two turns. During active Crystallize, each successful hit adds 10 percentage points to the target's cumulative Stun chance; a successful Stun resets that buildup. Three Player facets make the next Shoot deal triple damage and clear enemy stacks, Stun buildup, and facets; expiry before capacity performs the same clearing without triple damage. Point clears Player facets while preserving a fully stacked target's Enemy Crystal Stacks. Prime costs 2 MP without consuming the Player turn, grants +1 damage to all living Companions for their next Companion turn, and gives a killed Primed Companion a 1-damage retaliation against its attacker. Detonate is available on the next Player turn, requires at least one facet, and deals facets consumed + Primed Companions that survived without dying while Primed to all living enemies; it then resolves 20% Companion survival and 65% survivor bonding. Interface Authority renders the crystal and stateful controls. |
| **Body Horror runtime status** | Connected. The Heart / two clone-slot Discipline display, once-per-turn overheal action, special Organelle Split Off when no Companion is present, Absorb result glyph, Player health-change flashes, Split Off passive, Pound of Flesh / Organelle / Perfect Clone lifecycle, Substitution, Absorb, expiry, Genetic Hardening, destabilization, and automatic Shoot execute through CORE, Interface, and Turn Authority. Split Off fills a free Companion slot with Pound of Flesh or, when both slots are occupied, force-evolves the next eligible flesh clone in slot order by one stage. Pound of Flesh resolves Substantiate (40%) before High Chance Wild Growth (65%); failed growth leaves it alive at 1 HP without an attack. Organelle makes one High Chance (65%) Perfect Clone evolution attempt on its next scheduled Companion turn after becoming an Organelle, regardless of HP gained; a failed attempt returns it to normal Organelle behavior. Pound of Flesh and Organelle each have a 40% chance to sacrifice themselves and absorb the Player's next incoming damage instance; Perfect Clone does not. Point-generated Organelles receive temporary Bio Resilience HP equal to 50% of the Player's post-cost HP until the next Player turn, without spending Player HP. During active Crystallize, successful Shoot hits add 10 percentage points to the struck enemy's cumulative Stun chance per hit; a successful Stun resets that enemy's accumulated chance. Enemy Crystal Stacks and Stun buildup expire two turns after their latest application. Three filled Player Crystal Facets make the next Shoot deal triple damage, then clear all Enemy Crystal Stacks, Stun buildup, and Player facets and start cooldown; window expiry clears them and starts cooldown without a triple-damage shot. Any clone reaching 0 HP is removed immediately through normal Companion death handling, clearing both slot displays; a clone defeated by its own action does not block turn progression. The former low-health subsumption behavior is retired. |

## Gambler / 12 Chambers terms
- **12 Chambers dice-pip glyphs:** Devil = 3; Empress = 4; Tower = 5; Judgement = 2; Hierophant = 6; Fool = 0 (blank face).

| Term | Canonical meaning / usage |
|---|---|
| **12 Chambers** | Gambler Discipline using two six-chamber revolvers: the Gambler cylinder supplies a concealed validator; the Sharpshooter cylinder supplies event-loaded rounds and the final landing glyph. |
| **Sharpshooter round** | A glyph-bearing bullet loaded into a randomly selected vacant chamber by a defined combat event or Commitment. Chamber position does not determine glyph identity. |
| **Commitment** | Gambler's passive start-of-Player-turn loading effect: one random Sharpshooter round, with a 20% Low Chance for a second. |
| **Tower / Judgement loading restriction** | Only these two glyphs are limited to one loaded round each at a time. The restriction does not apply to Devil, Empress, Hierophant, or Fool. |
| **Gambler validator** | The privately prepared random glyph/chamber in Gambler's cylinder. It remains hidden until the Sharpshooter spin settles and is compared against the Sharpshooter landing. |

| **Dosa balance cap / backlash** | Dosa Light and Dark each cap at 5. If either remains at its cap for two complete Player turns, Dosa takes 1 damage at the following Player-turn start and both balances reset to 0. |
| **Dark Gnash** | Dosa Dog's Dark-dominant Gnash: consumes all Dark balance and has a 20% chance to land a second normal-damage hit without a second HP cost. CORE aggregates both hit records without mutating the immutable execution result. |
| **Light Gnash** | Dosa Dog's Light-dominant Gnash: consumes all Light balance and has a 20% chance to restore 1 Player HP when the initial hit deals damage. |

## Character Select presentation

| Term | Canonical meaning / usage |
|---|---|
| **Character Select** | Selects the Player class only; all Disciplines belonging to that class are included automatically. The class card displays starting stats, class abilities / Player Combat actions, and the complete Discipline loadout. The viewport-fitted card has no internal vertical scrolling; Return to Main Menu is bottom-left and Continue to Map Select is bottom-right. |

## Linkback index — canonical files and authority

These links point to the files that own the detailed rules or implementation. This glossary summarizes terminology; it does not replace those sources.

| Subject | Canonical reference | Use it for |
|---|---|---|
| Shared combat rules, action categories, shared Guard, stat scaling, authority boundaries | [Combat dossier](Authorities/07_GAMEPLAY/COMBAT/Combat.md) | Shared combat model and category distinctions. |
| Combat phase order and lifecycle | [Combat Flow dossier](Authorities/07_GAMEPLAY/COMBAT/CombatFlow.md) | Player / Companion / Enemy sequencing, turn completion, and effect timing. |
| Dosa class, Mystic Arts, Occultism, Purification | [Dosa Player-class dossier](Authorities/07_GAMEPLAY/COMBAT/Player/PLAYER_CLASS-DOSA.md) and [Dosa class-path dossier](Authorities/07_GAMEPLAY/COMBAT/Player/Classes/DOSA/dosa.md) | Canonical Dosa class abilities, active discipline ownership, runtime routes, and class boundaries. |
| Fuse Tarots | [CORE runtime](Authorities/00_CORE/CORE_ENTRY.js), [Interface Authority](Authorities/08_INTERFACE/INTERFACE_AUTHORITY.js), and [Player dossier](Authorities/07_GAMEPLAY/COMBAT/Player/Player.md) | Shared Inventory fusion for all Players, two-card consumption, 50/50 skill retention, and Lucky Tarot creation. |
| Embalm and Unstable Talisman | [CORE runtime](Authorities/00_CORE/CORE_ENTRY.js) and [Dosa dossier](Authorities/07_GAMEPLAY/COMBAT/Player/PLAYER_CLASS-DOSA.md) | Two-turn mark, any-source death drop, Feed Dog HP/GP rewards, Hibernation revival, and movement expiry. |
| Purify, Osmose, and Dosa Balance | [CORE runtime](Authorities/00_CORE/CORE_ENTRY.js), [Gameplay State](Authorities/07_GAMEPLAY/GAME_STATE_AUTHORITY.js), and [Dosa dossier](Authorities/07_GAMEPLAY/COMBAT/Player/PLAYER_CLASS-DOSA.md) | Persistent balance values, charge/resource exchange, dominance effects, and instant-kill resolution. |
| Dog Embody and Form 5 Transfer | [CORE runtime](Authorities/00_CORE/CORE_ENTRY.js), [Dog dossier](Authorities/07_GAMEPLAY/COMBAT/Companions/Dog.md), and [Interface Authority](Authorities/08_INTERFACE/INTERFACE_AUTHORITY.js) | Dog's balance attunement, wolf silhouette, and Form 5 Spellbook Transfer. |
| Bargain WIP | [Player class WIP reserve](Authorities/07_GAMEPLAY/COMBAT/Player/WIP_PLAYER_CLASSES.md) | Retained as an unassigned, non-executable Player-class concept. |

| Dosa balance and Gnash interactions | [Dosa Player-class dossier](Authorities/07_GAMEPLAY/COMBAT/Player/PLAYER_CLASS-DOSA.md), [Dog dossier](Authorities/07_GAMEPLAY/COMBAT/Companions/Dog.md), [CORE runtime](Authorities/00_CORE/CORE_ENTRY.js), and [CORE dossier](Authorities/00_CORE/CORE.md) | Reciprocal Light/Dark gains, 0–5 bounds, equality as Neutral, balance cap/backlash timing, dominant-balance Gnash consumption, double-hit chance, and healing chance. |
| Dog Companion, Forms, Brace, Hibernate, Infuse and Spellbook interactions | [Dog dossier](Authorities/07_GAMEPLAY/COMBAT/Companions/Dog.md) | Canonical Dog Companion design, Combat Action placement, Hibernation status glyph, and implementation status. |
| Dog Brace and Great Hunt runtime | [Dog dossier](Authorities/07_GAMEPLAY/COMBAT/Companions/Dog.md), [CORE runtime](Authorities/00_CORE/CORE_ENTRY.js), and [Combat Flow dossier](Authorities/07_GAMEPLAY/COMBAT/CombatFlow.md) | Reactive Swipe chance, Great Hunt reward rolls, Light/Dark reward selection, and next-Player-turn charge timing. |
| Shared Player rules, abilities, stats, progression, equipment | [Player dossier](Authorities/07_GAMEPLAY/COMBAT/Player/Player.md) | Player-wide rules and class-independent actions. |
| Soul Etcher Action Commands and Body Horror clone growth | [Soul Etcher dossier](Authorities/07_GAMEPLAY/COMBAT/Player/PLAYER_CLASS-SOUL-ETCHER.md) and [Player dossier](Authorities/07_GAMEPLAY/COMBAT/Player/Player.md) | Canonical Shoot / Absorb / Point class Action Commands, Heart display, passive Split Off, and Pound of Flesh → Organelle → Perfect Clone design and status. |
| Brawler stance, Pummel, Stinger, Athletics, Counter, Malice | [Brawler dossier](Authorities/07_GAMEPLAY/COMBAT/Player/PLAYER_CLASS-BRAWLER.md) | Canonical Brawler design and implementation status. |
| Retired and proposed Player class material | [Player WIP dossier](Authorities/07_GAMEPLAY/COMBAT/Player/WIP_PLAYER_CLASSES.md) | Non-active concepts, including Transmog; not runtime authority. |
| Gambler class and 12 Chambers discipline | [Gambler dossier](Authorities/07_GAMEPLAY/COMBAT/Player/PLAYER_CLASS-GAMBLER.md) | Active Gambler class rules, Player Combat actions, and 12 Chambers. |
| Gambler Miser discipline and Bribe runtime | [Miser path dossier](Authorities/07_GAMEPLAY/COMBAT/Player/Classes/GAMBLER/miser.md), [CORE runtime](Authorities/00_CORE/CORE_ENTRY.js), [Player Class Combat Authority](Authorities/07_GAMEPLAY/COMBAT/Player/PLAYER_CLASS_COMBAT_AUTHORITY.js), and [Interface Authority](Authorities/08_INTERFACE/INTERFACE_AUTHORITY.js) | Haggle / Bribe / Extort ownership, Bribe offers and chance tiers, payment, target eligibility, action routing, and Miser controls. |
| CORE runtime behavior | [CORE dossier](Authorities/00_CORE/CORE.md) | Runtime authority and gameplay effects implemented in CORE. |
| Map catalogue and startup discovery | [Map catalogue](Authorities/03_GEOMETRY/MAPS/README.md), [catalogue.json](Authorities/03_GEOMETRY/MAPS/catalogue.json), [CORE runtime](Authorities/00_CORE/CORE_ENTRY.js), and [CORE dossier](Authorities/00_CORE/CORE.md) | Explicit map IDs, sidecar formats, dungeon membership, and session mapLedger registration; avoids GitHub API directory scans. |
| Map-local room persistence | [CORE runtime](Authorities/00_CORE/CORE_ENTRY.js), [World Instance](Authorities/01_WORLD/WORLD_INSTANCE.js), [CORE dossier](Authorities/00_CORE/CORE.md), [World Authority](Authorities/01_WORLD/WORLD_AUTHORITY.js), and [World dossier](Authorities/01_WORLD/WORLD.md) | Session-scoped per-map state retained across floor/location transitions, including separately tracked unlocked/closed and opened doors (red locked and green unlocked edge runs), opened chests, room key-loot queues, Stalker progress, Talker state, and runtime map-data changes. |
| Dungeon Map Designer and directional facing authoring | [Geometry dossier](Authorities/03_GEOMETRY/GEOMETRY.md), [Map catalogue and authoring workflow](Authorities/03_GEOMETRY/MAPS/README.md), and [Designer implementation](Authorities/03_GEOMETRY/DUNGEON_MAP_DESIGNER.html) | Cardinal stair facing, draggable on-map handle, adjacent-floor pair synchronization, and omnidirectional Area Portal distinction. |
| Dungeon Map Designer wall authoring | [Geometry dossier](Authorities/03_GEOMETRY/GEOMETRY.md), [Map catalogue and authoring workflow](Authorities/03_GEOMETRY/MAPS/README.md), [Dungeon Builder](Authorities/03_GEOMETRY/DUNGEON_BUILDER.js), and [Architecture](Authorities/03_GEOMETRY/ARCHITECTURE.js) | Independent wall layer, four top-down profiles, Smart Trace drag-snapping to grid intersections and tile edges, connected boundary segments, brush sizing/subtract behavior, per-floor integer wall height with live cross-section preview, sidecar persistence, and runtime geometry. Black map cells decode into lower void surfaces with selectable gradient materials and floor-to-void drop faces; gameplay fall behavior remains undefined. |
| Obelisk Talk NPC and Safe Room | [Obelisk dossier](Authorities/07_GAMEPLAY/TALK/Obelisk.md), [CORE runtime](Authorities/00_CORE/CORE_ENTRY.js), [Gameplay State](Authorities/07_GAMEPLAY/GAME_STATE_AUTHORITY.js), [World](Authorities/01_WORLD/WORLD.md), and [Map catalogue](Authorities/03_GEOMETRY/MAPS/README.md) | Talk actions, Tarot economy replacement, Condition cleansing, encounter suppression, map object placement, and Safe Room relocation. |
| Interface construction and presentation | [Interface dossier](Authorities/08_INTERFACE/INTERFACE.md) | UI structure and presentation contract. |
| Player class action validation and class routing | [Player Class Combat Authority](Authorities/07_GAMEPLAY/COMBAT/Player/PLAYER_CLASS_COMBAT_AUTHORITY.js) | Class eligibility and class-sourced action validation. |
| Player combat actor catalogue | [Combat Actors](Authorities/07_GAMEPLAY/COMBAT/COMBAT_ACTORS.js) | Player action and Discipline registries. |
| Skill classification and declared rules | [Skill Ledger](Authorities/07_GAMEPLAY/COMBAT/SKILL_LEDGER.js) | Skill ownership, classification, costs, targets, and declared effects. |
| Interface implementation | [Interface Authority](Authorities/08_INTERFACE/INTERFACE_AUTHORITY.js) | Actual Player/Discipline/Combat menu rendering and UI command wiring, including Soul Etcher Body Horror's inline Heart SVG matched to the Homunculus Arts crystal rendering pattern. |
| World branch streaming | [World Branch Streaming Architecture dossier](WORLD_BRANCH_STREAMING_DOSSIER.md) | Proposed browser/WebGL loading of declarative world data from independently developed Git branches, including transition markers, World Registry, commit pinning, streaming lifecycle, trade-offs, and prototype plan. |
| Repository change history | [CHANGELOG](CHANGELOG.md) | Chronological record of implementation and documentation changes. |

## Geometry and map-authoring terms

| Term | Canonical meaning / usage |
|---|---|
| **Facing** | The cardinal direction an authored Player Position, transition, or object requires for its directional behavior. It is separate from tile coordinates, placement slot, and world transform. |
| **Directional Handle** | The compact red, on-map editor control used to change an authored element's cardinal facing. Player Position shows its handle while authored; a selected facing-sensitive transition (currently UP/DN stairs) shows its handle when selected. It snaps to North, East, South, or West and edits authored direction data only; it does not move, scale, or transform the object. |
| **Wall Layer** | The Dungeon Map Designer's independent authored wall data, separate from BMP floor terrain and edge markings. One top-down profile may be assigned per logical tile and is persisted in the existing sidecar formats. |
| **Wall Profile** | A top-down wall shape authored per tile: slash, backslash, left bracket (three-sided return open right), or right bracket (three-sided return open left). Runtime wall height and thickness continue to come from existing Geometry settings. |
| **Entry Point** | An authored location through which the Player enters or activates a transition/object. An entry point is not automatically directional; its activation contract determines whether a facing handle is appropriate. |
| **Area Portal Pair** | Two linked, omnidirectional transition endpoints. Contact with either endpoint activates travel to the other (or its assigned destination) regardless of approach direction; it does not require facing. |
| **Stair Counterpart** | The UP/DN transition at the same coordinates on the adjacent floor. Its cardinal facing is synchronized with its paired stair. |
| **Mounting Slot Direction** | The edge/corner slot used to position a Torch or Pillar in a tile. It is placement metadata, not a cardinal facing or entry direction. |
| **Void Cell** | A black BMP map cell decoded separately from walkable floor tiles. It receives a lower visual surface and floor-facing drop edges; it does not, by itself, define collision, falling, traversal, or death behavior. |
| **Void Gradient** | One of Architecture\u2019s five reusable materials for lower void surfaces: Black (default), Sky, Earth, Stone, or Blood. The Map Designer exposes the presets alongside per-floor void depth and drop-face thickness; these are rendering choices, not gameplay state. |

## Maintenance and change-control rules

- Add a glossary entry when a new gameplay term, action category, state, or overloaded verb is introduced.
- When a term changes meaning, update this file and every affected canonical dossier, interface label, and implementation reference in the same change.
- Preserve explicit distinctions even when UI labels are abbreviated. If an abbreviation becomes ambiguous, expand it in documentation or UI.
- Never infer an action's category from where it appears in a menu. Use its registered classification, source, validator, route, and executor.
- Never infer runtime behavior from a dossier alone. Verify the current source path and effects before marking behavior implemented.
- Keep the Linkback Index current when files are added, moved, renamed, or become the canonical owner of a subject.
- Historical changelog entries remain historical; do not silently rewrite them to make old decisions appear current. Add a new entry describing corrections.


- **Absorb (Soul Etcher):** the caster is the recipient of its 2-turn HP regeneration; a successful cast kills the selected living Companion and clears its active Companion slot through the established removal path.


- **Soul Etcher Heart ratio:** the Body Horror Heart's normalized HP display, formatted to six decimal places from 0.000000 (empty) to 1.000000 (full). The first four decimal places form the primary readout; a smaller two-digit micro value supplies the final two places. Both and the clipped blood fill use the same current-HP / maximum-HP ratio.
- **Door state:** a physical map-edge door progresses from `locked` to `unlocked/closed` to `opened`. Green authored edges begin `unlocked/closed`; red authored edges begin `locked/closed`. A matching key is consumed to unlock a red door; the separate Talk-menu **OPEN** action opens either type. Unlocked and opened states persist separately per map for the current session.

## Combat duration clock terms

- **Player return / Player round** — A return to the Player phase. Positive timed Player effects declared `player_rounds` advance when Player control returns; a two-round effect remains through the first return and expires on the second.
- **Player turn duration** — A countdown for a negative condition affecting the Player. A `player_turns` count advances after the Player completes a turn, not after each Companion or Yōma action.
- **Yōma round duration** — A countdown for a negative condition affecting a Yōma. A `yoma_rounds` count advances on the Yōma turn / round-resolution path.
- **Utility turn duration** — A lifetime advanced after the affected unit completes its own turn. Hostile Split Off copies use this clock.
- **Cooldown** — A separate action-availability timer; it is not interchangeable with effect duration.
- **Damage-over-time schedule** — The trigger schedule for damage or resource drain. It remains distinct from the condition's duration clock unless explicitly defined otherwise.
- **Enemy Crystal Stack expiry** — Explicit two-turn exception; do not convert it to the Crystallize Player-return clock.
- **Crystallize window** — Two Player returns; expires on the second return before the Player acts.
