# PLAYER CLASS DOSSIER — MERCENARY

A precision shooter who manages a limited supply of abstract elemental ammunition and uses combat stimulants to amplify Class Abilities or subdue eligible Yōma.

## Player abilities

These are shared Player capabilities, independent of class:

- **Inspect / Talk** — General Player ability.
- **Guard** — General Player ability.
- **Call / Dismiss** — General Player ability, available when at least one Charm is in Player inventory. Call summons the Yōma stored in a Charm into an empty Companion slot and costs 3 MP. Dismiss is the paired Player ability. Call does not consume Talismans or drain MP beyond its 3 MP cost. Charm durability is decremented once per battle in which that Charm is summoned; repeated summons in the same battle do not decrement it again. Finite Charms break after the battle in which their remaining charge reaches zero; Master Charms are permanent.

Call / Dismiss is not a class ability or subclass discipline skill. It remains independent of Dog's Companion recovery mechanics.

## Class abilities

### Shoot
- **Cost:** 0.
- **Effect:** Deals 1 damage; cannot be blocked and never misses.
- **Bullet Arts interaction:** While at least one Bullet Arts round remains, normal Shoot is replaced in the combat menu by both Fire Shot and Ice Shot. Once the supply reaches zero, normal Shoot returns.

### Conditional Grenade
- **Cost:** 0 MP; no cooldown.
- **Loading:** Two consecutive successful Fire Shots load an Incendiary Grenade. Two consecutive successful Ice Shots load a Stasis Grenade. Alternating elements resets the matching-shot streak to one for the newly fired element.
- **Incendiary Grenade:** Deals 3 immediate damage to all living enemies, then 1 damage per turn for 2 turns.
- **Stasis Grenade:** Deals 4 immediate damage to all living enemies, then drains 1 MP per turn for 3 turns.
- **Full charge:** Four consecutive successful shots of the same element fully charge the corresponding grenade and double its damage. Incendiary damage becomes 6 immediately and 2 per turn for 2 turns. Stasis damage becomes 8 immediately; its MP drain remains 1 per turn for 3 turns.
- **Launch:** Firing either grenade empties all remaining Bullet Arts rounds and resets the shot streak. Craft Bullet is unavailable for the next 2 Player turns. Grenades affect all living enemies.

## Disciplines

### Combat Stim

- **Discipline indicator:** The Combat Stim tab displays a skull glyph that follows the retained rifle color: red for Fire/red rifle and blue for Ice/blue rifle. It is neutral gray before either elemental shot has been fired.

#### Adrenaline
- **Cost:** 0 MP.
- **Preparation:** Normally consumes one Player turn to prepare. Adrenaline becomes available to cast on the next Player turn; the normal cast requires no Bullet Arts ammunition.
- **Effect:** All Class Ability skills deal +1 damage for 1 Player turn.
- **Cooldown:** 2 turns after activation.
- **Red-rifle interaction:** While the rifle is red (Fire), Adrenaline has 0 preparation time and can be cast immediately. This instant cast overrides an active Adrenaline cooldown. Each red-rifle cast consumes one Bullet Arts round; red-rifle casts stack +1 Class Ability damage per cast, up to 4×. The red-rifle effect persists while any Bullet Arts rounds remain and ends immediately at zero rounds. Normal Adrenaline does not require or consume ammunition and lasts 1 Player turn.
- Activates on the Mercenary; it does not target a friendly Companion.

#### Sedative
- **Cost:** 0 MP.
- **Base success chance by current Bullet Arts ammunition:** 1 or fewer bullets = Low Chance (20%); 2 bullets = Medium Chance (40%); 3 or more bullets = High Chance (65%).
- **Target:** One eligible enemy.
- **Effect on success:** Instantly subdues and defeats the target, converting it into a Tarot in the Player's inventory.
- **Effect on miss:** The next Player turn is forfeited, except while the rifle is blue.
- **Blue-rifle interaction:** Sedative is usable at any ammunition count. While the rifle is blue (Ice), it has no missed-turn penalty and consumes 1 available Bullet Arts round per use, whether it succeeds or fails; it remains usable when no round is available.
- **Restrictions:** Bosses and Stalkers cannot be targeted.

### Bullet Arts

Bullet Arts is a discipline process, not an item-crafting system. Bullets are abstract ammunition state used only to represent the temporary elemental transformation of Shoot.

#### Craft Bullet
- **Turn cost:** Sacrifices the Player's turn.
- **Effect:** Crafts 1 abstract Bullet.
- **Bonus:** Medium Chance (40%) to craft 2 instead.
- **Capacity:** Maximum 4 bullets. Excess production is discarded.
- **Availability:** Hidden from combat options while the capacity is full; it reappears after a bullet is spent. Craft Bullet is also unavailable for the next 2 Player turns after launching a grenade.

#### Ruby — Fire Shot
- **Ammunition:** Incendiary round.
- **Cost:** 1 Bullet.
- **Effect:** Replaces normal Shoot while ammunition is available; deals 2 damage.
- **Secondary effect:** High Chance (65%) to inflict Burn, dealing 1 follow-up damage per turn for 2 turns.

#### Sapphire — Ice Shot
- **Ammunition:** Cryo round.
- **Cost:** 1 Bullet.
- **Effect:** Replaces normal Shoot while ammunition is available; deals 1 damage.
- **Secondary effect:** Medium Chance (40%) to Freeze the target for 2 turns, causing it to lose its actions while Frozen.

## Bullet Arts display and combat availability

- The Bullet Arts Discipline tab displays a sniper-rifle silhouette and four recessed bullet receptacles. Player Combat actions never display the rifle or receptacle graphics.
- Each crafted bullet fills one receptacle with a gold bullet glyph.
- Consuming either elemental shot removes one filled glyph.
- Fire Shot and Ice Shot become available as Combat actions only after at least one bullet has been crafted; they are not commands in the Bullet Arts Discipline tab.
- While bullets remain, both elemental shots appear in Player Combat actions and normal Shoot is hidden. At zero bullets, both elemental shots disappear and normal Shoot returns.
- The rifle silhouette is neutral until an elemental shot is fired. It then remains red after the most recent Fire Shot or blue after the most recent Ice Shot, even if the ammunition count reaches zero.
- The rifle color records the last elemental shot fired; it does not select or reserve the next shot.
- Red (Fire) grants Adrenaline instant cast and lets it override its cooldown. Blue (Ice) removes Sedative's missed-turn penalty and makes each Sedative attempt consume 1 available bullet.

## Runtime status

- **Shoot / Fire Shot / Ice Shot / Conditional Grenade** — Integrated with the Player combat action pipeline. Mercenary's baseline Combat actions are Shoot and shared Guard. Fire Shot and Ice Shot appear while ammunition remains; the matching conditional grenade appears after two consecutive successful shots of one element. Grenade launch empties the magazine and starts the two-Player-turn Craft Bullet lockout.
- **Craft Bullet** — Integrated; sacrifices a turn, has a 40% chance to craft 2, and caps at 4.
- **Adrenaline** — Integrated; normally costs one Player turn to prepare, then grants +1 Class Ability damage for 1 Player turn without requiring or consuming ammunition; 2-turn cooldown. Red rifle makes it instant-cast, overrides cooldown, consumes one round per cast, and stacks +1 damage per cast up to 4× while rounds remain. The red-rifle effect ends at zero bullets.
- **Sedative** — Integrated; usable at any ammunition count, with Low/Medium/High success chance (20%/40%/65%) based on current ammunition. Blue rifle removes the miss penalty and consumes 1 bullet per attempt; Bosses and Stalkers remain excluded.
- **Conditional Grenade** — Integrated; two matching elemental shots load it, four matching shots fully charge it, and firing clears all ammunition and locks Craft Bullet for the next two Player turns.

## Class boundaries and source references

- Inspect / Talk, Guard, and Call / Dismiss are shared Player abilities.
- Shoot and the conditional Grenade are Mercenary class abilities. Grenade is absent from the Combat menu until its elemental charge is loaded.
- Adrenaline and Sedative belong to Combat Stim and appear only in that Discipline tab, never in Player Combat actions.
- The Bullet Arts Discipline tab contains only its rifle/bullet graphics and Craft Bullet. Fire Shot and Ice Shot are conditional Player Combat actions, not Bullet Arts tab commands.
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


## Bullet Arts visual presentation

The Interface Authority renders the Bullet Arts Discipline tab with inline vector artwork: a side-profile sniper rifle (stock, receiver, scope, grip, barrel and detail lines) above four recessed cartridge receptacles. Loaded receptacles show seated gold/brass bullet glyphs; empty receptacles remain dark. The rifle is neutral before the first elemental shot, then retains a red Fire Shot or blue Ice Shot finish according to the most recently fired element, including when the supply is empty. These are display graphics only; encounter-local Bullet Arts state remains authoritative. No external image asset or inventory item is created.

## Shared Player Discipline interface construction

This class uses the shared Player interface process: Character Select selects the class, and each Player Discipline defined for this class receives its own peer tab in the fixed Discipline sidebar. The number and contents of tabs are class data, not a class-specific interface construction. Dosa is the proof of concept: Mystic Arts and Dog's Discipline are separate tabs; Occultism and Purification remain composed inside Mystic Arts. Character Select summaries are maintained in Interface Authority **1.27.9**; this dossier remains the detailed gameplay reference. Active canonical skill identities and structured class rules are registered in Skill Pool **1.3.19** and Skill Ledger **1.0.45**. See [Player.md](./Player.md) and [INTERFACE.md](../../../08_INTERFACE/INTERFACE.md) for the shared contract.

## Duration clock clarification

Positive timed Player effects such as Adrenaline and Ironhide advance on Player returns. Negative conditions on the Player advance after the Player completes a turn; negative conditions applied to Yōma, such as Burn and Freeze, advance on Yōma turns. Grenade damage / MP-drain schedules and the post-grenade Craft Bullet lockout remain separate: the lockout advances on Player turns and is not a positive buff duration. Existing damage, ammunition, effect counts, and cooldowns are unchanged. Runtime clock contract: CORE_ENTRY **1.9.127**, Turn Authority **1.3.7**, Skill Ledger **1.0.45**.
