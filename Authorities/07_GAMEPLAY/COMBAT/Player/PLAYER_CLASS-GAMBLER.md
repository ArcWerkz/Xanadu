# PLAYER CLASS DOSSIER — GAMBLER

A risk-oriented combatant using deception, firearms, wagers, and chance-driven discipline abilities.

## Player abilities

These are shared Player capabilities, independent of class:

- **Inspect / Talk** — General Player ability.
- **Guard** — Shared Player ability for classes that retain it. Brawler replaces it with Pummel; Gambler replaces it with Take Cover.
- **Call / Dismiss** — General Player ability, available when at least one Charm is in Player inventory. Call summons the Yōma stored in a Charm into an empty Companion slot and costs 3 MP. Dismiss is the paired Player ability. Call does not consume Talismans or drain MP beyond its 3 MP cost. Charm durability is decremented once per battle in which that Charm is summoned; repeated summons in the same battle do not decrement it again. Finite Charms break after the battle in which their remaining charge reaches zero; Master Charms are permanent.

Call / Dismiss is not a class ability or subclass discipline skill. It remains independent of Dog's Companion recovery mechanics.

## Player Combat actions

### Take Cover — implemented
- **Cost:** 0 MP.
- **Effect:** Gambler has a Medium Chance (40%) to evade the next incoming damage instance against the Player, including damage over time.
- **Duration / cooldown:** One eligible damage instance; 1-turn cooldown.
- **Scope:** Gambler replaces the shared Guard combat action with Take Cover. This is not the Brawler's Guard Stance and does not use Grit, the Counter gauge, or the Brawler damage gate.
- **Damage-triggered passive:** Whenever Gambler actually takes positive damage, whether or not Take Cover was active, automatically apply Coin Toss's Tails secondary escape effect without casting Coin Toss or consuming another Player action. This automatic trigger places the normal Coin Toss skill on a 1-turn cooldown, preventing a passive defensive trigger followed by another Coin Toss roll on the Player's turn.
- **Runtime:** Connected through the Player ability validator and executor. The shared damage resolver applies it to direct and DOT damage, including the Devil per-action tick, after Substitute / Hound interception and before the separate Vigilance evade roll. The effect is consumed on the next positive incoming damage attempt, whether its 40% evade roll succeeds or fails.
- **All In / Double Down:** Take Cover's active window is its existing single eligible incoming damage instance; it is consumed on that attempt whether its evade roll succeeds or fails. An actual positive HP damage result during that window queues **All In**; an evade during that window queues **Double Down** (including a Vigilance evade on the same incoming hit). The queued effect activates immediately at Player-phase entry on the next Player turn, before combat-turn UI publication and other Player-turn effects, not during incoming damage resolution.
  - **All In → Tower:** Applies Tower's existing effect: reduce incoming damage by 2 for 2 turns.
  - **Double Down → Judgement:** Applies Judgement's existing effect: deal 1 immediate damage to every living enemy, then deal 1 damage per Player action for 3 turns.
  - Each trigger has its own 2-turn prevention window after its effect activates. The same trigger cannot queue again during its two blocked Player turns. The cooldowns are independent.
  - These are direct effect activations, not Sharpshooter ammunition loads. Existing Sharpshooter chamber-loading triggers and 12 Chambers remain unchanged.

## Class abilities

### Shoot
- **Cost:** 0.
- **Effect:** Deals 1 damage; cannot be blocked and never misses.

### Coin Toss
- **Cost:** 5 Gold and 1 MP.
- **Duration:** 2 turns.
- **Resolution:** 50/50 result.
  - **Heads:** Shoot gains +1 damage; each successful shot drains 1 HP.
  - **Tails:** Retains the 50% secondary escape chance associated with Bluff; it no longer imposes a Shoot damage penalty. Bluff itself is WIP-only.

## Subclass disciplines

### Miser

The detailed discipline rules and runtime path are maintained in the [canonical Miser dossier](./Classes/GAMBLER/miser.md).

#### Miser controls — interface
- The Miser tab presents three glyph buttons in one horizontal row, ordered **Haggle → Bribe → Extort**.
- **Haggle:** upturned hand, palm facing upward.
- **Bribe:** waving hand.
- **Extort:** pointing finger.
- Selecting **Bribe** opens a dedicated offer panel. For each eligible target, show three vertically stacked cost buttons: **333 Gold**, **666 Gold**, and **999 Gold**. Each button displays its cost and the target category's base success chance; disable an offer when the Player's current Gold is insufficient.
- Selecting a cost submits the existing Bribe action for that target and offer. This panel changes presentation and selection flow only; it does not alter Bribe's runtime rules.

#### Haggle
- **Cost:** 1 HP and 1 Gold.
- **Duration:** 1 turn.
- **Effect:** Reduces the Gambler's Class Ability skill costs by 50%.

#### Bribe — implemented
- **Offer:** Choose exactly 333, 666, or 999 Gold directly from the Player's existing `player.gold` value. The full selected offer must be affordable and is paid from that balance; Bribe does not use Inventory items.
- **Effect:** Chance to make the selected enemy flee. The resulting chance is scaled by the Player's current HP / maximum HP; lower current HP reduces success chance.
- **Offer / target tiers:**

| Gold offer | Unit | Swarm | Stalker |
|---:|---:|---:|---:|
| 333 | Medium (40%) | Low (20%) | 0% |
| 666 | High (75%) | Medium (40%) | Low (20%) |
| 999 | Inevitable (100%) | High (75%) | Low (20%) |

- **Target restriction:** Bosses and categories other than Unit, Swarm, and Stalker are not eligible.
- **Gold source and payment:** Reads and deducts the selected offer directly from `player.gold`. The offer is spent on both success and failure. The available offers are 333, 666, or 999 Gold, and cannot exceed the current balance.

#### Extort
- **Cost:** 3 MP.
- **Target requirement:** Enemy at 30% HP or less.
- **Rewards:** Medium Chance to extort a Tarot or Gold, determined by the enemy's ledger and size; Low Chance to extort a Yōma Charm.

### 12 Chambers

#### 12 Chambers
- **Cost:** 0 MP.
- **Cooldown:** 3 turns.
- **Identity:** Gambler is a gunslinger who is missing a gun. The second revolver belongs to his dead wife, the Sharpshooter; her ghost watches and judges him from Hell.
- **Firearms:** Two six-round Army Action revolvers. Each cylinder displays six bullet positions, with the effect glyph on the butt of each bullet casing.
- **Gambler's revolver:** The right-handed cylinder begins empty. Whenever 12 Chambers becomes ready, CORE prepares one random chamber with one random glyph from the six defined outcomes. The loaded bullet is displayed as a **?** in the upper-right Gambler cylinder and is the activation control. The actual validator glyph remains hidden from the Player. Clicking the question-mark bullet uses the privately prepared validator for the resolution; the Gambler cylinder's established one-clockwise-revolution validator roll is preserved.
- **Sharpshooter's revolver:** The left-handed ghost cylinder begins empty and passively loads rounds during combat from the six event triggers below, plus Gambler's **Commitment** passive at the start of every Player turn. Commitment generates one random glyph round, with a Low Chance (20%) to generate a second independently random round. Each round is placed in a randomly selected vacant chamber; glyphs are not tied to chamber numbers. Repeated Devil, Empress, Hierophant, and Fool rounds may occupy multiple chambers. Tower and Judgement are each limited to one loaded round at a time; this duplicate prevention applies only to those two glyphs. Occupied chambers are never overwritten; once all six are occupied, further triggers load nothing. On activation the cylinder spins counterclockwise for three complete revolutions, then stops on a randomly selected chamber. It may stop on an empty chamber.
- **12 Chambers Discipline display:** Shows both front-facing cylinders at two-thirds of the previous display size: Gambler upper-right, Sharpshooter lower-left. The Sharpshooter's six radial cartridge-base openings show the actual loaded glyph in each existing slot; empty openings remain vacant. The Gambler cylinder shows the prepared validator bullet when ready, and clicking that bullet activates 12 Chambers. CORE publishes read-only projections for the Interface, including the actual Sharpshooter landing after resolution. The display does not independently generate validator glyphs, load rounds, choose the landing, or consume ammunition.
- **Resolution:** The Sharpshooter's final glyph must match the locked Gambler validator glyph. A match triggers that chamber's effect and the explosion; a mismatch, including a stop on an empty chamber, triggers neither. The Gambler cylinder is not continuously spinning or passively loaded.
- **Explosion:** On a match, each living enemy takes damage equal to half its current HP.

#### Sharpshooter cylinder loading triggers

**Commitment — passive:** At the start of every Player turn, Gambler generates one random Sharpshooter bullet. There is a Low Chance (20%) to generate a second independently random bullet. Both use the normal vacant-chamber loader and the Tower/Judgement-only duplicate restriction.

The matching numbered round is loaded into the Sharpshooter's cylinder when its event occurs during combat:
1. **Devil round:** A Companion takes damage.
2. **Empress round:** The Player misses an enemy with an Ability or Skill.
3. **Tower round:** The Player regenerates HP from any source.
4. **Judgement round:** The Player takes at least 3 damage in one instance.
5. **Hierophant round:** The Player casts one Spellbook spell.
6. **Fool round:** The Player spends all remaining MP.

#### Round-face glyphs
The visual round identities use dice-style pips rather than text labels: Devil = 3, Empress = 4, Tower = 5, Judgement = 2, Hierophant = 6, and Fool = 0 (no pips). These faces identify the round only; they do not change chamber selection, loading, matching, or outcome resolution.

#### Recorded chamber outcomes
1. **Devil:** Deal +1 damage; take 1 damage per Player action for 2 turns.
2. **Empress:** Enemies ignore Gambler for 1 turn.
3. **Tower:** Reduce damage taken by 2 for 2 turns.
4. **Judgement:** All enemies take 1 immediate damage, then take 1 damage per Player action for 3 turns.
5. **Hierophant:** Restores MP equal to current HP without consuming HP. Any restoration above current maximum MP increases maximum MP by the overflow amount. Grants the Player one additional action immediately.
6. **Fool:** Seals all abilities for 1 turn; the next Ability or Skill cast gains +3 damage.

All six defined glyph outcomes are recorded above; the two cylinders each have six physical chamber positions, and chamber positions are not assigned fixed glyph identities.

## Learned discipline skills

Additional skills may be learned into Miser or 12 Chambers for a class or individual Player. They remain abilities of their discipline.

## Runtime status

- **Shoot / Coin Toss** — Connected. Tails no longer reduces Shoot damage.
- **Take Cover** — Connected as Gambler's Player Combat action; includes direct/DOT interception and the automatic Tails response with normal Coin Toss cooldown.
- **Haggle / Bribe / Extort** — Connected in Miser. Bribe uses `player.gold`, supports the three defined offers, scales success by current HP / maximum HP, and removes the target on success.
- **Bluff** — WIP-only; removed from active registration, skill pool, validation, and execution.
- **12 Chambers** — Connected to the two-cylinder combat model: all six event-loaded Sharpshooter bullet triggers, Commitment's start-of-Player-turn random loading (one bullet, with a 20% Low Chance for a second), Tower/Judgement-only duplicate prevention, random Gambler validator, three-revolution opposite-direction resolution, matching effects, and Hierophant bonus action. All six chamber outcomes are defined. The Discipline UI renders the live Sharpshooter slot state through CORE's read-only participant metadata projection.

## Class boundaries and source references

- Inspect / Talk and Call / Dismiss are shared Player abilities. Gambler does not receive shared Guard; Take Cover is its replacement.
- Shoot and Coin Toss remain active Gambler class abilities. Bluff is retained only in WIP_PLAYER_CLASSES.md.
- Haggle, Bribe, and Extort belong to Miser; Bribe reads and deducts `player.gold` directly. 12 Chambers belongs to its namesake discipline.
- Take Cover is a Player Combat action, not a Class Ability or Discipline Ability. It is distinct from the Brawler's Guard Stance.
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

This class uses the shared Player interface process: Character Select selects the class, and each Player Discipline defined for this class receives its own peer tab in the fixed Discipline sidebar. The number and contents of tabs are class data, not a class-specific interface construction. Dosa is the proof of concept: Mystic Arts and Dog's Discipline are separate tabs; Occultism and Purification remain composed inside Mystic Arts. Hunter's Hound status is a separate Companion panel, not a Player Discipline tab. Character Select summaries are maintained in Interface Authority **1.27.9**; this dossier remains the detailed gameplay reference. Active canonical skill identities and structured class rules are registered in Skill Pool **1.3.19** and Skill Ledger **1.0.45**. See [Player.md](./Player.md) and [INTERFACE.md](../../../08_INTERFACE/INTERFACE.md) for the shared contract.


## 12 Chambers post-spin reveal

The Gambler validator bullet displays **?** while ready and remains concealed throughout the Sharpshooter cylinder's three counterclockwise revolutions. When that cylinder finishes and settles on its selected chamber, the same prepared Gambler glyph is revealed in the upper-right cylinder. CORE retains the consumed validator alongside the authoritative landing record; the Interface only controls when the glyph becomes visible. Match/mismatch and chamber effects remain resolved by the existing CORE action path.


### Sharpshooter cylinder rotation presentation

The Sharpshooter cylinder face turns around a stationary central pin, with its six chambers and loaded rounds rotating as one assembly. Its three counterclockwise revolutions sustain motion before progressively slowing into the selected landing chamber; the Gambler pick is revealed only after the face settles.

## Duration clock clarification

Positive timed Gambler effects (including Haggle and timed 12 Chambers outcomes) advance on Player returns. Negative conditions applied to the Player, including Fool's seal, advance after the Player completes a turn; negative effects applied to Yōma, including Judgement's damage-over-time condition, advance on Yōma turns. These clocks do not change the existing effect counts, immediate damage, prevention windows, or cooldowns. Runtime clock contract: CORE_ENTRY **1.9.127**, Turn Authority **1.3.7**, Skill Ledger **1.0.45**.
