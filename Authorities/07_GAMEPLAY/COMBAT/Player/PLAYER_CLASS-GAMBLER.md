# PLAYER CLASS DOSSIER — GAMBLER

A risk-oriented combatant using deception, firearms, wagers, and chance-driven discipline abilities.

## Player abilities

These are shared Player capabilities, independent of class:

- **Inspect / Talk** — General Player ability.
- **Guard** — General Player ability.
- **Call / Dismiss** — General Player ability, available when at least one Charm is in Player inventory. Call summons the Yōma stored in a Charm into an empty Companion slot and costs 3 MP. Dismiss is the paired Player ability. Call does not consume Talismans or drain MP beyond its 3 MP cost. Charm durability is decremented once per battle in which that Charm is summoned; repeated summons in the same battle do not decrement it again. Finite Charms break after the battle in which their remaining charge reaches zero; Master Charms are permanent.

Call / Dismiss is not a class ability or subclass discipline skill. It remains independent of Doggo's Companion recovery mechanics.

## Class abilities

### Bluff
- **Success chance:** Low (20%) to convince one enemy to leave.
- **Failure:** Draws enemy aggro.

### Shoot
- **Cost:** 0.
- **Effect:** Deals 1 damage; cannot be blocked and never misses.

### Coin Toss
- **Cost:** 5 Gold and 1 MP.
- **Duration:** 2 turns.
- **Resolution:** 50/50 result.
  - **Heads:** Shoot gains +1 damage; each successful shot drains 1 HP.
  - **Tails:** Shoot deals 0 damage; Bluff chance becomes 50%.

## Subclass disciplines

### Miser

#### Haggle
- **Cost:** 1 HP and 1 Gold.
- **Duration:** 1 turn.
- **Effect:** Reduces the Gambler's Class Ability skill costs by 50%.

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
- **Gambler's revolver:** The right-handed cylinder begins empty. On activation it rotates clockwise for one revolution. One random chamber is assigned a random glyph from the six defined outcomes and locked as the validator for that resolution.
- **Sharpshooter's revolver:** The left-handed ghost cylinder begins empty and passively loads rounds during combat from the six event triggers below. Each qualifying event loads one round bearing that event's glyph into a randomly selected vacant chamber; glyphs are not tied to chamber numbers. Repeated qualifying events can load additional rounds of the same glyph into other vacant chambers. Occupied chambers are never overwritten; once all six are occupied, further triggers load nothing. On activation the cylinder spins counterclockwise for three complete revolutions, then stops on a randomly selected chamber. It may stop on an empty chamber.
- **Resolution:** The Sharpshooter's final glyph must match the locked Gambler validator glyph. A match triggers that chamber's effect and the explosion; a mismatch, including a stop on an empty chamber, triggers neither. The Gambler cylinder is not continuously spinning or passively loaded.
- **Explosion:** On a match, each living enemy takes damage equal to half its current HP.

#### Sharpshooter cylinder loading triggers
The matching numbered round is loaded into the Sharpshooter's cylinder when its event occurs during combat:
1. **Devil round:** A Companion takes damage.
2. **Empress round:** The Player misses an enemy with an Ability or Skill.
3. **Tower round:** The Player regenerates HP from any source.
4. **Judgement round:** The Player takes at least 3 damage in one instance.
5. **Hierophant round:** The Player casts one Spellbook spell.
6. **Fool round:** The Player spends all remaining MP.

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

- **Shoot / Bluff / Coin Toss** — Connected.
- **Haggle / Extort** — Connected.
- **12 Chambers** — Connected to the two-cylinder combat model: event-loaded Sharpshooter chambers, random Gambler validator, three-revolution opposite-direction resolution, matching effects, and Hierophant bonus action. All six chamber outcomes are defined.

## Class boundaries and source references

- Inspect / Talk, Guard, and Call / Dismiss are shared Player abilities.
- Bluff, Shoot, and Coin Toss are Gambler class abilities as currently recorded.
- Haggle and Extort belong to Miser; 12 Chambers belongs to its namesake discipline.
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

This class uses the shared Player interface process: Character Select selects the class, and each Player Discipline defined for this class receives its own peer tab in the fixed Discipline sidebar. The number and contents of tabs are class data, not a class-specific interface construction. Dosa is the proof of concept: Mystic Arts and Dog's Discipline are separate tabs; Occultism and Purification remain composed inside Mystic Arts. Hunter's Hound status is a separate Companion panel, not a Player Discipline tab. See [Player.md](./Player.md) and [INTERFACE.md](../../../08_INTERFACE/INTERFACE.md) for the shared contract.
