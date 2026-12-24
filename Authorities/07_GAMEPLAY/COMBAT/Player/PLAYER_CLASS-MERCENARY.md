# PLAYER CLASS DOSSIER — MERCENARY

A direct-fire combatant whose subclass disciplines provide combat stimulants and specialized ammunition.

## Player abilities

These are shared Player capabilities, independent of class:

- **Inspect / Talk** — General Player ability.
- **Guard** — General Player ability.
- **Call / Dismiss** — General Player ability, available when at least one Charm is in Player inventory. Call summons the Yōma stored in a Charm into an empty Companion slot and costs 3 MP. Dismiss is the paired Player ability. Call does not consume Talismans or drain MP beyond its 3 MP cost. Charm durability is decremented once per battle in which that Charm is summoned; repeated summons in the same battle do not decrement it again. Finite Charms break after the battle in which their remaining charge reaches zero; Master Charms are permanent.

Call / Dismiss is not a class ability or subclass discipline skill. It is distinct from **NEW BARGAIN**.

## Class abilities

### Shoot
- **Cost:** 0.
- **Effect:** Deals 1 damage; cannot be blocked and never misses.

### Grenade
- **Cost:** 2 MP.
- **Cooldown:** 3 turns.
- **Effect:** Medium Chance to hit all enemies with shrapnel, dealing 2 damage.
- **Secondary effect:** Low Chance to inflict 1 damage per turn for the following 2 turns.

## Subclass disciplines

### Combat Stim

#### Adrenaline
- **Cost:** 0.
- **Cooldown:** 2 turns.
- **Target:** One friendly target.
- **Effect:** Increases that target's damage by 1 for 1 turn.

#### Panacea
- **Cost:** None.
- **Success chance:** Medium (40%).
- **Target:** One friendly target.
- **Effect:** Immediately ends damage-per-turn effects on that target.

#### Ironhide
- **Cost:** 2 MP.
- **Target:** One friendly target.
- **Effect:** Reduces damage received by half for 2 turns.

### Bullet

#### Phosphorous
- **Cost:** 1 MP.
- **Trigger:** Next Shoot.
- **Effect:** Adds fire damage to the next Shoot; the target then takes 1 damage per turn for 3 turns.

#### Salpeter
- **Cost:** 2 MP.
- **Effect:** Kills a Unit-class Yōma in one shot.

#### Diamond Rain
- **Cost:** 4 MP.
- **Effect:** Deals 1 damage to all enemies, with Low Chance (20%) to deal double damage.
- **Description:** A wide array of lime and crystal blessed by mountain druids.

## Learned discipline skills

Additional skills may be learned into Combat Stim or Bullet for a class or individual Player. Such skills remain discipline abilities, not defining class abilities.

## Runtime status

- **Shoot** — Connected as a base-class ability.
- **Grenade** — Connected; costs 2 MP, has a 3-turn cooldown, and makes one 40% hit roll for the shrapnel attack against all living enemies. Each enemy hit independently has a 20% chance to receive 1 damage per turn for 2 turns.
- **Adrenaline** — Connected; costs 0, has a 2-turn cooldown, defaults to the Player when no friendly target is specified, and grants the selected living friendly target +1 damage for 1 turn.
- **Panacea** — Connected; costs no MP and has a 40% success chance to remove damage-over-time conditions from one living friendly target. Defaults to the Player.
- **Ironhide** — Connected; costs 2 MP and gives one living friendly target half incoming damage for 2 turns. Defaults to the Player.
- **Phosphorous** — Connected; costs 1 MP and primes the next Shoot to apply 1 fire damage per turn for 3 turns to its target.
- **Salpeter** — Connected; costs 2 MP and instantly defeats a living Unit-class enemy Yōma.
- **Diamond Rain** — Connected; costs 4 MP and deals 1 damage to all living enemies, with one 20% double-damage roll for the cast.
## Class boundaries and source references

- Inspect / Talk, Guard, and Call / Dismiss are shared Player abilities.
- Shoot and Grenade are Mercenary class abilities.
- Adrenaline, Panacea, Ironhide, Phosphorous, Salpeter, and Diamond Rain belong to Mercenary subclass disciplines.
- Learned Spellbook Spells remain separate Player Spell actions.
- See [Player.md](./Player.md) for shared Player rules, Spellbook data, stats, progression, and equipment.

## Shared Player stats and progression

All Player classes use the same four primary stats. Each begins at **1**.

- **WIT — Spell damage:** Governs damage dealt by Player Spells. It does not automatically increase every Spell; an individual Spell must use WIT scaling in its own definition.
- **SOUL — Discipline damage:** Governs damage dealt by Discipline abilities where their definitions call for SOUL scaling.
- **HUMANITY — Companion damage:** Governs damage dealt by Player Companions where their ability definitions call for HUMANITY scaling.
- **MIGHT — Class Ability damage:** Governs damage dealt by Player Class Abilities where their definitions call for MIGHT scaling.

These are damage-scaling categories, not universal flat damage bonuses. A stat only affects an ability when that ability's rules explicitly apply the corresponding scaling. A stat increase therefore does not add damage to unrelated attacks or effects.

On each level-up, the Player receives all of the following:
- One randomly selected primary stat increases by **1–3**.
- Maximum HP increases by either **1 or 3**.
- Maximum MP independently increases by either **1 or 2**.
- Current HP and current MP are both restored to their respective new maximums.

The HP and MP gains are independent of the primary-stat increase. The existing XP threshold remains **Player Level + (Dog Form × the lowest primary stat)**. These rules apply to every Player class.
