# PLAYER DOSSIER

## Player
The Player is the human-controlled combatant. The current class determines the class ability loadout. Class abilities appear in the unified ABILITIES menu, under SPELLS. Player-level abilities remain distinct from class abilities.

### Player abilities
- **Inspect** — Player-level ability, independent of class. Effect not yet specified.
- **Guard** — Player-level combat ability, independent of class. The Player must select it; it consumes the Player's action and passes the turn through the companion phase to the enemy phase. During the following enemy turn, incoming damage to the guarding actor is capped at 1 per hit. Guard expires at round end. Doggo and every summoned friendly Charm Yōma also have Guard as an additional player-selected ability during their own companion slots. It consumes that actor's action and is never autonomous.

## Onmyōji
### Class abilities
- **Burn** — Costs 1 MP; 2-turn cooldown. Deals 1 damage to one enemy, then deals 1 additional damage per turn for 2 turns.
- **Shield** — Restores 1 HP to the Player for 1 turn and reduces incoming damage by 1 per hit for the entire party for 2 turns.

### Subclasses
**Occultism**
- **Embalm** — Can target an enemy at 30% HP or less. Applies 1 damage per turn. If the enemy dies to Embalm, a burial mound remains after battle. Deliberate corpse creation forfeits the enemy's normal combat loot.
- **Create Tarot** — Transforms a burial mound into a Tarot containing one Spell or Yōma ability belonging to the fallen enemy. Each Tarot holds exactly one ability.
- **Fuse Tarots** — Combines two regular Tarots into one Lucky Tarot. The Lucky Tarot retains one of the two stored skills, selected at random with equal 50/50 odds. Feeding a regular Tarot to Doggo restores 1 HP and grants 1 GP; feeding a Lucky Tarot restores 2 HP and grants 3 GP. HP restoration is capped at Doggo's maximum HP.

**Purification**
- **Seal** — Consumes all current MP to attempt an instant kill against one eligible enemy. Has a 40% success chance and a 3-turn cooldown. Boss and Swarm Yōma are excluded; Stalkers remain eligible. A miss costs the Player 1 HP.
- **Osmose** — Exchanges 1 HP for 1 MP.
- **Transmog** — Costs 1 MP and converts the selected Spellbook into one Talisman. Multiple Spellbooks are supported; the selected inventory item is the target.
- **Call** — Summons the Yōma stored in a Charm into an empty Companion slot. Cost: 3 Talismans plus all current Player MP.

### Doggo BARGAIN
- Replaces Doggo's former CALL command. It is available only while Doggo has 0 HP.
- The Player pays 50% of current HP, 1 Talisman, and 1 MP.
- Doggo is revived at 50% of maximum HP with full MP.

## Mercenary
A direct-fire combatant with Combat Stim and Bullet disciplines.
- **Shoot** — 0 cost; deals 1 damage, cannot be blocked, and does not miss.

**Combat Stim**
- **Adrenaline** — Costs 0; 2-turn cooldown. Increases one friendly target's damage by 1 for 1 turn.
- **Panacea** — Medium Chance (40%); immediately ends damage-per-turn effects on one friendly target. Cost unspecified.
- **Ironhide** — Costs 2 MP; reduces damage to one friendly target by half for 2 turns.

**Bullet**
- **Phosphorous** — Cost: 1 MP. Adds fire damage to the next Shoot; target takes 1 damage per turn. Duration unspecified.
- **Salpeter** — Cost: 2 MP. Kills a Unit-class Yōma in one shot.
- **Diamond Rain** — Costs 4 MP. Deals 1 damage to all enemies, with Low Chance (20%) to deal double damage. Flavor: lime and crystal blessed by mountain druids.

## Hunter
A marksman whose Mark coordinates damage from Charm Yōma and companions.
- **Mark** — 0 cost; 2-turn cooldown. Marks one enemy; Charm Yōma and companions deal +1 damage to it.
- **Shoot** — 0 cost; deals 1 damage, cannot be blocked, and does not miss.

**Subclass: Hound**
The Hound is a large werebeast and technically a Yōma. Unlike Doggo, it is completely under Hunter's control, trusts its master, and functions as a skill set wielded by the Hunter. It silently scouts, stalks, clears obstacles, and goads targets into the Hunter's sights.

Hound baseline: 12 HP, 0 MP, 0 GP; cannot evolve; levels like a human Player using werebeast progression.
- **Bodyguard** — Cost: 2 MP. Takes the next blow intended for Hunter. Exact interception resolution and which actor pays the MP cost are unspecified.
- **Assault** — Cost: 1 MP. Attacks a Hunter-indicated target for 2 damage; +1 damage while Mark is active on that target. Which actor pays the MP cost is unspecified.
- **Roar / Swipe** — Identified as Yōma skills; effects and costs unspecified.

- **Poach** — Harvests enemy hides or bits for sale to the Merchant for Gold; has a 20% chance to poach a Spellbook. Harvest timing and material values are unspecified.

## Brawler
A stance-based close-combatant.
- **Guard Stance** — Takes 1 less damage from all sources and deals 1 less damage. Activation/switching rules unspecified.
- **Killer Stance** — Takes 2 more damage and deals 2 more damage. Activation/switching rules unspecified.

**Berserk**
- **Wild Instinct** — Cost: 4 MP. For 2 turns, hits affect all enemies, including the main target, but deal 1 HP damage back to Brawler. Exact hit/self-damage timing unspecified.

**Pugilist**
- **Stinger** — Fires 4 jabs at random enemies; each has a 20% hit chance and adds +1 damage per successful hit. Base damage and roll scope unspecified.
- **Roundhouse** — Cost: 2 MP and 1 HP. Deals 2 damage to all enemies with a precise, head-severing swing.
- **Blitz** — Cost: 3 MP. Hits one enemy 3 times for 1 damage each and prevents it acting for 1 turn. Prevention timing unspecified.

## Gambler
A risk-oriented combatant using deception, firearms, wagers, and chamber effects.
- **Bluff** — Low Chance (20%) to convince one enemy to leave. On failure, draws enemy aggro.
- **Shoot** — 0 cost; deals 1 damage, cannot be blocked, and does not miss.
- **Coin Toss** — Cost: 5 Gold and 1 MP; 50/50 result lasts 2 turns.
  - **Heads:** Shoot gains +1 damage; each successful shot drains 1 HP.
  - **Tails:** Shoot deals 0 damage; Bluff chance becomes 50%.

**Miser**
- **Haggle** — Cost: 1 HP and 1 Gold. Reduces skill costs by 50%. Rounding and duration unspecified.
- **Extort** — Cost: 3 MP. Against an enemy at 30% of maximum HP or less, takes its Gold or items and makes it leave. Failure costs Gambler 1 HP and 10 Gold.

**12 Chambers**
- **12 Chambers** — 0 MP; 3-turn cooldown. Lines up a single bullet in two rotating chambers; large explosion deals 50% HP to all enemies. HP basis and chamber selection unspecified.
  1. **Devil:** +1 damage; take 1 damage per action, per turn, for 2 turns.
  2. **Empress:** Enemies ignore Gambler for 1 turn.
  3. **Tower:** Reduce damage taken by 2 for 2 turns.
  4. **Judgement:** All enemies take 1 damage and 1 damage per action per turn for 3 turns.
  5. **Hierophant:** Adds current HP value to MP without consuming HP.
  6. **Fool:** Seals all abilities for 1 turn; next ability cast gains +3 damage.

## Soul Etcher
A soul-energy combatant using Charm Yōma substitution, Tarot techniques, and subsumption.
- **Crystalize** — Fires condensed soul-energy blades for 1 damage. Three consecutive hits cause a 3-damage explosion. Combo reset rule unspecified.
- **Substitute** — Summons a Charm Yōma to take Soul Etcher's place and damage for 2 turns; it disappears after the duration.

**Homunculus Arts**
- **Homunculus Arts** — Cost: 1 HP. Uses Tarot skills as a Yōma would; Tarot is destroyed after use.

**Body Horror**
- **Body Horror** — Subsumes a Charm Yōma or enemy Yōma at 30% of maximum HP or less to regenerate Soul Etcher from damage. The bitten target becomes a corpse after 2 turns. Regeneration amount and exact resolution are unspecified.



### Class and subclass specification notes
- **Osmose** remains the established 1 HP to 1 MP exchange; the latest class outline left its effect blank and does not revoke the established rule.
- **Transmog** remains the established 1 MP conversion of a selected Spellbook into one Talisman; the latest class outline left its effect blank and does not revoke the established rule.
- **Seal** remains the established 40% success chance (Medium Chance), not the 20% Low Chance used by the new outline. It still consumes all current MP, has a 3-turn cooldown, excludes Boss and Swarm Yōma, allows Stalkers, and costs 1 Player HP on a miss.
- **Hound MP costs:** Hound's baseline is 0 MP while Bodyguard costs 2 MP and Assault costs 1 MP. The source of those skill costs is unresolved; do not silently charge Hunter or give Hound a new MP pool.
- **12 Chambers:** six chamber outcomes are currently specified. The remaining six chambers and the exact HP basis for the 50% explosion remain unspecified.
- **Panacea:** Medium Chance is 40%, following the established global skill probability tiers (Low 20%, Medium 40%, High 65%).

## Shared corpse and loot rule
An ability that deliberately creates a corpse forfeits all normal combat loot the enemy would otherwise drop. This includes Embalm and Body Horror. Ability-generated rewards remain separate: Embalm's burial sand and Tarot conversion are still available under their own rules.

## Spellbook Spells

The following Spellbook Spells have explicit design effects. These entries define intended behavior; they are not a claim that the runtime execution handlers are connected.

| Spell | Spellbook | Canonical effect |
|---|---|---|
| Entice | Romance | **Low Chance (20%).** Causes the targeted enemy to attack members of its own party, or itself when no other targets are present. Target-bound: persists until the affected enemy dies; no fixed turn duration. |
| Embolden | Romance | All friendly Companions deal +1 damage during their next turn. |
| Enthrall | Melancholy | **Low Chance (20%).** Causes the targeted enemy to attack its allies. If no other targets are alive, the affected enemy kills itself. Target-bound: persists until the affected enemy dies; no fixed turn duration. |
| Quickstep | Melancholy | Effect not yet specified in this design record. |
| Vigilance | Old Tale | For 1 turn, each incoming hit independently has a 50% chance to be dodged. Roll separately for every incoming hit. |
| Inspired | Old Tale | For 2 turns, restores 1 MP per turn and grants +1 damage. Both effects share the same 2-turn duration. |
| Restore | Devotional | Costs 2 MP and restores 4 HP to the Player. |
| Renew | Devotional | Consumes one eligible friendly Yōma to restore 30% of the Player's maximum HP. Doggo and other class-based Companions are ineligible targets. |
| Shadewalk | Book of Poems | Effect not yet specified in this design record. |
| Falcon | Book of Poems | Effect not yet specified in this design record. |
| Samsara | Modern Meditation | Effect not yet specified in this design record. |
| Subjugation | Modern Meditation | Effect not yet specified in this design record. |
| Safeguard | Loyal Companion | Doggo-exclusive; effect not yet specified in this design record. |
| Instigate | The Irreverent Scholar | Effect not yet specified in this design record. |
| Inspire | The Irreverent Scholar | Effect not yet specified in this design record. |
| Subsume | Writhing Tome | Doggo-exclusive; effect not yet specified in this design record. |

Entice and Enthrall are both Low Chance (20%) and remain active until their specific affected enemy dies. They do not use a fixed turn timer. Their target's death ends the effect.

**Spellbook Spell runtime status:** Spellbook READ acquisition and catalogue registration are connected. General Player Spellbook Spell execution is not yet connected to the combat action pipeline. The effects above are documented design rules, not evidence of runtime implementation.

## Spellbook Conditions

The canonical Spellbook Condition assignments and effects are:

| Condition | Spellbook | Effect |
|---|---|---|
| Burned | Romance | During exploration, the Player takes 1 damage per movement step for 3 steps; in combat, 1 damage per turn for 3 turns. |
| Befuddled | Melancholy | The Player cannot use Player Class Abilities for 2 turns during combat. |
| Confused | Melancholy | The Player can accidentally target a friendly Yōma when attacking. |
| Stalwart | Old Tale | The Player receives 1 less damage for 3 turns in battle. |
| Frenzied | Devotional | Doubles damage dealt and damage received for 3 turns in battle. |
| Dissonance | Book of Poems | Companion Yōma feel compelled to attack the Player. Low chance (20%): a Yōma Companion attack on the Player deals 1 damage for 2 turns. |
| Temperance | Modern Meditation | Restores 1 MP per movement step and attracts enemies to the Player. |
| Curse Word | The Irreverent Scholar | Draws aggro to the caster and halves incoming damage for 2 turns. |
| Silenced | Writhing Tome | Prevents the Player from using Spells and Subclass Skills for 2 turns. |

Dissonance does not prevent Player spellcasting. Silenced is the Condition that prevents Spells and Subclass Skills; Befuddled separately prevents Player Class Abilities. These are distinct restrictions.

## Class ability runtime status

The Player action pipeline validates and executes Player abilities, base Class Abilities, Subclass Abilities, and learned Player Spellbook Spells. Some Onmyōji Occultism/Purification commands remain on their legacy direct-command route and complete their own Player turn.

**Connected Onmyōji effects**
- **Burn / Shield** — Connected through the Onmyōji class action pipeline. Burn costs 1 MP, has a 2-turn cooldown, deals 1 immediate damage and 1 damage per turn for 2 turns. Shield reduces incoming damage by 1 per hit for the entire party for 2 turns and restores 1 Player HP for 1 turn.
- **Osmose** — Connected: exchanges 1 HP for 1 MP.
- **Transmog** — Connected: costs 1 MP and converts the selected Spellbook into one Talisman.
- **Embalm** — Connected: can be used on one eligible enemy at 30% HP or less with `occult.embalm.<participantId>`. Applies 1 damage at each round end until the enemy dies. Deliberate corpse creation forfeits normal combat loot. When battle ends, a persistent Burial Mound is added to inventory.
- **Create Tarot** — Connected outside battle: consumes one Burial Mound and creates one Tarot containing one randomly selected recorded Spell or Yōma ability from the fallen enemy. Command accepts an inventory index when multiple Burial Mounds exist.
- **Fuse Tarots** — Connected outside battle: consumes two regular Tarots and creates one Lucky Tarot. One of the two stored skills is selected at random (equal 50/50 selection). Command accepts two inventory indexes when more than two regular Tarots exist.
- **Seal** — Connected through the legacy Purification command route. Retains the established 40% success chance (Medium Chance), all-current-MP cost, 3-turn cooldown, Boss/Swarm exclusions, Stalker eligibility, and 1-HP miss penalty. Select a target with `purification.seal.<participantId>`.
- **Call** — Connected through the Charm inventory action: summons the Charm's Yōma into an empty Companion slot, consuming 3 Talismans and all current Player MP.
- **Doggo BARGAIN** — Revives Doggo from 0 HP by consuming 50% of current Player HP, 1 Talisman, and 1 MP; Doggo returns at 50% maximum HP and full MP.
- **Spellbook READ / Onmyōji Transfer** — Acquisition and Doggo's Form 13 Condition-slot assignment are connected as described above. Condition passive execution remains incomplete.

**Connected Player-level and base-class effects**
- **Guard** — Available independently of class. Consumes the Player action; caps incoming damage at 1 per hit for the following enemy turn, then expires at round end.
- **Shoot** — Available to Mercenary, Hunter, and Gambler. Costs 0; deals 1 damage; cannot be blocked and does not miss.
- **Bluff** — Gambler only. Low Chance (20%) to make the target leave; failure applies aggro to the Player.
- **Coin Toss** — Gambler only. Costs 5 Gold and 1 MP; Heads/Tails lasts 2 turns and modifies Shoot/Bluff as specified above.
- **Crystalize** — Soul Etcher only. Each use deals 1 damage; the third consecutive use triggers an additional 3-damage explosion, then resets the combo.
- **Substitute** — Soul Etcher only. Select a targetable Charm Yōma by Charm ID using `ability.substitute:<charmId>`. It takes incoming damage in the Player's place for 2 turns, then is removed from battle; the Charm item is not consumed.

**Connected Subclass Abilities**
- **Mercenary / Combat Stim — Adrenaline:** 0 cost; 2-turn cooldown; selected friendly target gains +1 damage for 1 turn. Select target using `ability.adrenaline:<participantId>`.
- **Mercenary / Combat Stim — Ironhide:** Costs 2 MP; selected friendly target receives half damage for 2 turns. Select target using `ability.ironhide:<participantId>`.
- **Mercenary / Bullet — Salpeter:** Costs 2 MP; instantly kills a living Unit-class enemy Yōma.
- **Mercenary / Bullet — Diamond Rain:** Costs 4 MP; deals 1 damage to all living enemies, with Low Chance (20%) to deal double damage. Current runtime applies one double-damage roll to the cast.
- **Brawler / Pugilist — Roundhouse:** Costs 2 MP and 1 HP; deals 2 damage to all living enemies.
- **Brawler / Pugilist — Blitz:** Costs 3 MP; hits one enemy up to three times for 1 damage per hit and prevents its next Enemy-phase action for 1 turn.

**Registered but not yet executable**
- **Mercenary / Combat Stim — Panacea:** Medium Chance (40%) is defined, but activation cost remains unspecified.
- **Mercenary / Bullet — Phosphorous:** Next-Shoot trigger and 1 damage-per-turn effect are defined; damage duration is unspecified.
- **Hunter — Mark:** +1 damage from Charm Yōma/companions and 2-turn cooldown are defined; active mark duration is unspecified.
- **Hunter / Hound — Bodyguard and Assault:** Hound has 0 MP baseline while the abilities list costs of 2 MP and 1 MP; the payer is unresolved. Roar and Swipe effects are unspecified.
- **Hunter / Hound — Poach:** 20% Spellbook chance is defined; harvest timing and material values are unspecified.
- **Brawler — Guard Stance / Killer Stance:** Activation and switching rules are unspecified.
- **Brawler / Berserk — Wild Instinct:** 4 MP and 2-turn duration are defined; the exact timing of the 1-HP self-damage is unspecified.
- **Brawler / Pugilist — Stinger:** Four jabs and 20% hit chance are defined; base damage and hit-roll scope are unspecified.
- **Gambler / Miser — Haggle:** 1 HP and 1 Gold cost are defined; cost rounding and duration are unspecified.
- **Gambler / Miser — Extort:** 3 MP, weakened-target threshold, and failure penalty are defined; reward selection/amount is not.
- **Gambler — 12 Chambers:** Six chamber outcomes are defined; chamber selection, the remaining six outcomes, and the 50% explosion HP basis are unspecified.
- **Soul Etcher / Homunculus Arts:** 1 HP cost and Tarot destruction are defined; Tarot-to-Yōma-skill execution is not connected.
- **Soul Etcher / Body Horror:** Weakened-target threshold and 2-turn corpse creation are defined; regeneration amount is unspecified.

**Spellbook Spell runtime status**
- Connected Player Spells: Entice, Embolden, Enthrall, Vigilance, Inspired, Restore, and Renew.
- Doggo-exclusive Subsume is connected through Doggo's Yōma skill execution.
- Quickstep, Shadewalk, Falcon, Samsara, Subjugation, Safeguard, Instigate, Inspire, and other effects without complete rules remain unavailable.
- READ acquisition does not itself make a Spell executable.

**Spellbook Condition runtime status**
- Conditions can be acquired and Doggo can store one Condition through Form 13 Transfer.
- The complete passive runtime for Spellbook Conditions is not yet connected. A stored Condition does not imply its passive is active.

## Player stats and level progression

The Player starts with WIT 1, SOUL 1, HUMANITY 1, and MIGHT 1.

The Player's four level-up stats are:

| Stat | Governs |
|---|---|
| WIT | Spell damage |
| SOUL | Subclass damage |
| HUMANITY | Companion damage |
| MIGHT | Class Ability damage |

XP required for the next Player level is:

`Player Level + (Doggo Form × lowest of WIT, SOUL, HUMANITY, and MIGHT)`

On level-up, one of the four stats is selected randomly and increased by +1 to +3. The Player does not choose the stat or increment. Runtime XP awards now accumulate toward this formula, carry excess XP forward, process every earned level, and display current XP against the next threshold.

## Accessory equipment

All equipment slots are Accessories.

| Slot | Slot value | Quantity |
|---|---:|---:|
| Ring | 1 | 2 |
| Amulet | 3 | 1 |
| Talisman | 2 | 1 |
| Head/Face | 4 | Not specified |

Rarity adds directly to the slot value; it does not multiply it.

| Rarity | Added value |
|---|---:|
| Common | +1 |
| Rare | +2 |
| Brilliant | +3 |
| Prismatic | +4 |
| Ancestral | +5 |

**Accessory stat value = slot value + rarity bonus.** For example, a Common Ring has a value of +2. The stat affected by an accessory has not yet been specified.

### Accessory inscriptions

An accessory can roll either inscription family. It receives one randomly affixed prefix and one randomly affixed suffix from that same family. Their combined phrase defines the battle effect. Prefixes and suffixes are independently combinable within their own family, regardless of accessory slot. Cross-family combinations are not allowed. This creates nine possible phrases per family, eighteen total.

**Family 1 — Player-focused**

Prefixes:

| Prefix | Effect |
|---|---|
| Only | +1 HP per turn |
| Eternally | -1 damage taken |
| Madly | +2 damage |

Suffixes:

| Suffix | Activation condition |
|---|---|
| Yours | Player at 50% HP or lower |
| For You | All Companions are desummoned or killed |
| With You | For the first 2 turns after combat starts |

Any of these three prefixes can combine with any of these three suffixes.

**Family 2 — Companion-focused**

Prefixes:

| Prefix | Effect |
|---|---|
| Remembrance | Companions deal +1 damage; Player deals -1 damage |
| Dream | Companions gain +2 damage; Player gains +1 damage |
| Hope | Companions gain +1 HP per turn; Player MP costs are reduced by 1 |

Suffixes:

| Suffix | Activation condition |
|---|---|
| Of The Day | Player has less than 50% HP remaining |
| For A Time | When a Companion kills an enemy, and for 1 turn afterward |
| For Now | Companion has 50% HP remaining |

Any of these three prefixes can combine with any of these three suffixes.

The inscription effects and their activation conditions are recorded as supplied. Unspecified stacking, stat selection, and accessory-generation details remain open.

## Design boundaries
Unspecified costs, durations, probabilities, damage bases, and resolution details remain open. This dossier does not invent missing mechanics.
