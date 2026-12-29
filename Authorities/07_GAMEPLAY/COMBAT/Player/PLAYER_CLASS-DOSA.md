# PLAYER CLASS DOSSIER — DOSA

The Dosa is a Korean mystic in a foreign land where Yōma roam. After finding a wounded beast that had protected a small child, the Dosa felt compelled to help it. He infused the wounded Yōma beast with his own essence through mysticism, restoring it. The beast then insisted on forming a bond with the young Dosa. Having no medium and no understanding of Charms, the beast chose to hide its core within the Dosa's left eye.

The Dosa's bonded beast is identified in the interface and player-facing text as **Dog**.

The Dosa's **Mystic Arts** are organized into **Occultism** and **Purification**. Both disciplines are included automatically whenever Dosa is the selected Player class; neither requires a separate selection.

## Player abilities

These are shared Player capabilities, independent of class:

- **Inspect / Talk** — General Player ability.
- **Guard** — General Player ability.
- **Call / Dismiss** — General Player ability, available when at least one Charm is in Player inventory. Call summons the Yōma stored in a Charm into an empty Companion slot and costs 3 MP. Dismiss is the paired Player ability. Call does not consume Talismans or drain MP beyond its 3 MP cost. Charm durability is decremented once per battle in which that Charm is summoned; repeated summons in the same battle do not decrement it again. Finite Charms break after the battle in which their remaining charge reaches zero; Master Charms are permanent.

Call / Dismiss is not a class ability or Mystic Art. It remains independent of Dog's Discipline skills Brace and Hibernate.

## Action Commands

Dosa's Action Commands are class-contextual combat actions, not generic Player actions. Their charges initialize at the start of each battle and do not carry between encounters.

### Lantern
- **Charges:** 3 per battle.
- **Target:** One living enemy.
- **Immediate effect:** Deals 1 damage.
- **Burn:** Applies a 3-turn Burn. Each Burn tick deals 1 damage plus 1 damage for every point of HP Dog is missing from his MAX HP at the time the tick resolves.
- Dog's missing HP is read dynamically on each tick; the bonus is not snapshotted when Lantern is used.
- Dosa's MIGHT damage scaling applies to Lantern's immediate and Burn damage.
- Casting Lantern gains 1 persistent Dark and subtracts 1 Light, regardless of whether its damage hits or misses.

### Mirror
- **Charges:** 2 per battle.
- **Target:** Self / party protection.
- **Effect:** Arms the next incoming enemy hit against Dosa or Dog. That hit is split in half: Dosa/Dog receives half, and the attacker immediately receives the other half as reflected damage.
- Each successful hit Dog lands on an enemy advances reflection strength from x1 to x3, then x6.
- The reflected half is multiplied by the current reflection strength.
- Reflection strength resets after the x6 reflection resolves or when Mirror charges are exhausted. An armed Mirror still resolves if it consumed the final charge.
- Only the next incoming hit is affected; Mirror does not persist for the enemy turn.
- Casting Mirror gains 1 persistent Light and subtracts 2 Dark.

The retired generic Dosa actions Burn and Shield are no longer registered or executable as Dosa class actions.

## Mystic Arts

Mystic Arts contains two disciplines. Each discipline is the organizational home for its own abilities and any additional skills learned into that discipline.

### Occultism

#### Embalm
- **Target:** Any living enemy without an active Embalm mark; there is no HP threshold.
- **Effect:** Applies a two-turn mark that deals 1 base damage plus SOUL at each round end.
- If the marked enemy is killed by damage from any source while the mark is active, it leaves one Unstable Talisman immediately. Normal combat loot is unchanged.
- Embalm gains 2 Dark and subtracts 2 Light. The Unstable Talisman begins its five-successful-step expiry after the battle ends if unused. The former Stalker / Player-and-Dog recovery lottery is retired.
- **Feed Dog:** In a Dosa run with Dog present, FEED DOG appears on Unstable Talisman items in Inventory. It is available outside battle and not during a Talk encounter. It consumes one Talisman and grants 1 GP, with a Medium Chance (40%) to grant 3 GP instead. If Dog is alive, it restores 3 HP; if Dog is Hibernating, it immediately awakens at 50% MAX HP. A defeated Dog who is not Hibernating cannot be fed; GP uses Dog's current Form cap and evolution rules.
- **In-game target command:** `occult.embalm.<participantId>`.


### Purification

#### Purify
- **Cost:** All current MP and all 5 Light charges. Requires Light balance 5; does not spend or alter Mirror charges.
- **Cooldown:** 3 complete Player turns after casting.
- **Target:** One living enemy.
- **Execution chain:** Medium Chance (40%) to instantly kill the selected target. Independently, Low Chance (20%) to damage all living enemy Yōma and Dog for 50% of each target's MAX HP. Either effect can resolve independently or both can resolve on the same cast.
- **On kill:** If either Purify effect kills at least one Yōma, High Chance (75%) creates a Bakaneko Coin byproduct.
- **Bakaneko Coin:** An implied automatic effect, not an inventory item or manual action. It lasts for the single Enemy round immediately following Purify. If incoming Enemy damage would reduce Player HP below 20% MAX HP, Medium Chance (40%) determines whether the Coin transforms that misfortune into survival. On success, Player cannot be defeated during that Enemy round; at its end, if HP is below 20% MAX HP, restore HP to exactly 20%. The Coin dissolves after use or unused when control returns to Player. Its presentation is an old macaroon cookie with a prestigious cat motif, expressing transformation and the translative nature of fortune into misfortune and back.
- **In-game target command:** `purification.purify.<participantId>`.

#### Osmose
- **Cost:** 1 HP and 1 MP.
- **Effect:** Restores 1 Lantern charge and 1 Mirror charge, up to their per-battle maximums.
- **Light dominant:** Additionally restores 2 Player HP, 1 Dog HP, and 1 Dog MP.
- **Dark dominant:** At the start of each Enemy turn, Medium Chance (40%) to deal 1 damage to a random living enemy. While Dark dominates, Dog deals 1 additional damage and takes 1 less damage.



## Shared Inventory — Fuse Tarots

Fuse Tarots is available to every Player outside battle. It consumes two different regular Tarots, each holding one stored skill, and creates one Lucky Tarot retaining one of the two skills at equal 50/50 odds. Lucky Tarots cannot be used as fusion inputs. This function is not owned by Dosa or Occultism.

## Learned Mystic Arts

Additional skills may be learned and added to a particular discipline for a class or individual Player. A learned Mystic Art remains part of that discipline; it does not become one of the Dosa's defining class abilities.

## Light / Dark balance limits and backlash

Light and Dark are opposing balances, each clamped from **0 to 5**. Gaining an amount on one side subtracts that same amount from the other side, stopping at 0. Equal Light and Dark values are Neutral; the greater value is dominant. If either balance remains at 5 for two complete Player turns, Dosa suffers 1 damage at the start of the following Player turn and both balances reset to 0. Falling below 5 or changing which side is capped restarts the cap duration. This is a combat-turn backlash, not a passive world-step effect.

Dog's Gnash has Dosa-specific dominant-balance effects:

- **Dark dominant:** Gnash consumes all Dark balance and has a Low Chance (20%) to land a second normal-damage hit. The bonus hit does not charge Dog a second HP cost.
- **Light dominant:** Gnash consumes all Light balance. A damaging initial hit has a Low Chance (20%) to restore 1 Player HP, capped at maximum.
- **Balanced / Neutral:** Gnash remains the normal Yōma skill and consumes no balance.

If Gnash fails its execution validation and falls back to Swipe, no balance is consumed.

## Runtime identity

- Canonical Player class ID: `dosa`.
- Combat authority: `DOSA_COMBAT`, implemented by `Authorities/07_GAMEPLAY/COMBAT/Player/Classes/DOSA/DOSA_COMBAT_AUTHORITY.js`.
- Class skill executor: `DOSA_SKILL_EXECUTOR`, implemented beside the combat authority.
- Registered Dosa Action Commands: `lantern` and `mirror`; both are canonical entries in SKILL_POOL and SKILL_LEDGER and are available through Combat Authority's actor skill-access validation.
- Encounter charge state is held on the active Player battle participant and initializes to 3 Lantern charges and 2 Mirror charges per battle. Great Hunt can add extra charges at the start of a Player turn; found charges can exceed the initial per-battle counts.

## Runtime routing

| Action / ability | Current route / status |
|---|---|
| Lantern / Mirror | Dosa class action pipeline and Dosa Skill Executor; registered, validated, routed, and executed |
| Embalm | Occultism command route; two-turn mark, 1 base damage plus SOUL per round-end tick, any-source lethal Unstable Talisman drop |
| Fuse Tarots | Shared Inventory function for all Players outside battle; connected |
| Purify | Purification command route; all MP + 5 Light, 3-Player-turn cooldown, Medium 40% instant kill, Low 20% all-Yōma 50%-MAX-HP backlash, High 75% automatic Bakaneko Coin byproduct on kill |
| Osmose | Restores Dosa Action Command charges and applies balance effects |
| Brace / Hibernate | Dog's Discipline tab; Brace is activated, Hibernate is automatic |
| Call / Dismiss | General Player ability; Charm inventory availability |

Legacy direct-command handlers that complete the Player turn must not also request turn completion from the shared Player action pipeline.

## Class boundaries and source references

- Inspect / Talk, Guard, and Call / Dismiss are Player abilities shared across classes.
- Lantern and Mirror are Dosa's class Action Commands. Burn and Shield are retired as Dosa action IDs.
- Embalm, Purify, and Osmose are Mystic Arts belonging to Occultism or Purification. Fuse Tarots is a shared Inventory function available to every Player and is not a Discipline ability.
- Transmog is retired from active gameplay and retained only as an unassigned, non-executable concept in [WIP_PLAYER_CLASSES.md](./WIP_PLAYER_CLASSES.md). It is absent from the active Player Class Combat Authority discipline catalogue. The Obelisk's separate NPC Transmog service is a world Talk action, not a Dosa class ability, and does not restore this retired class action.
- Fuse Tarots is a shared Inventory function for every Player; it is not registered under Dosa / Occultism.
- Tarot crafting, Lucky Tarot crafting, Tarot Distill, and NPC Transmog are Obelisk Talk services. Dosa does not own these transactions; the Obelisk replaces the removed class-side Tarot creation economy without restoring Dosa Tarot crafting. See the [Obelisk Talk NPC dossier](../../TALK/Obelisk.md) for its rules and runtime path.
- **Active class catalogue:** Player Class Combat Authority 1.4.9 lists Dosa Occultism as Embalm only and Purification as Purify / Osmose only. Fuse Tarots and Transmog are not active Dosa Discipline entries.
- Bribe belongs exclusively to Gambler → Miser and is not available to Dosa.
- The canonical class-path summary is maintained in [Classes/DOSA/dosa.md](./Classes/DOSA/dosa.md).
- Learned Spellbook Spells are separate Player Spell actions.
- Brace and Hibernate belong to Dog's Discipline tab and are not Player Purification actions. Brace is the 0-MP reactive Light/Dark stance; it does not alter Call / Dismiss.
- MIGHT governs the Dosa's Class Ability damage, including Lantern; SOUL governs damage from Occultism and Purification Discipline Abilities.
- Shared Player rules and stat progression are documented in [Player.md](./Player.md). Charm rarity, crafting, and durability are documented in [CharmYomas.md](../Companions/Charms/CharmYomas.md). The Skill Ledger supplies structured skill definitions.

Unspecified resolution details remain unspecified; this dossier does not infer additional costs, durations, probabilities, or turn behavior.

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

This class uses the shared Player interface process: Character Select selects the class, and each Player Discipline defined for this class receives its own peer tab in the fixed Discipline sidebar. The number and contents of tabs are class data, not a class-specific interface construction. Dosa is the proof of concept: Mystic Arts and Dog's Discipline are separate tabs; Occultism and Purification remain composed inside Mystic Arts. Character Select summaries are maintained in Interface Authority **1.27.9**; this dossier remains the detailed gameplay reference. Active canonical skill identities and structured class rules are registered in Skill Pool **1.3.19** and Skill Ledger **1.0.45**. See [Player.md](./Player.md) and [INTERFACE.md](../../../08_INTERFACE/INTERFACE.md) for the shared contract.

## Duration clock clarification

Lantern's Burn and Embalm's enemy mark are negative effects on Yōma and advance on the Yōma-turn clock. Their tick damage and mark rewards remain governed by their existing effect rules; the clock clarification does not change their duration counts or damage values. Dog's separate Subsume restraint is measured in Player returns, while the latched target's condition advances on Yōma turns. Runtime clock contract: CORE_ENTRY **1.9.127**, Turn Authority **1.3.7**, Skill Ledger **1.0.45**.
