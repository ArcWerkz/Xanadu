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
- **Grenade** — Class ability specified; runtime implementation status not established in this dossier.
- **Adrenaline** — Connected; selected friendly target gains +1 damage for 1 turn; 2-turn cooldown.
- **Ironhide** — Connected; selected friendly target receives half damage for 2 turns.
- **Salpeter** — Connected; instantly kills a living Unit-class enemy Yōma.
- **Diamond Rain** — Connected; deals 1 damage to all living enemies, with Low Chance (20%) to deal double damage. Runtime currently applies one double-damage roll to the cast.
- **Panacea** — Registered but not executable; Medium Chance (40%) is defined.
- **Phosphorous** — Registered but not executable; next-Shoot trigger and 3-turn damage-over-time effect are defined.

## Class boundaries and source references

- Inspect / Talk, Guard, and Call / Dismiss are shared Player abilities.
- Shoot and Grenade are Mercenary class abilities.
- Adrenaline, Panacea, Ironhide, Phosphorous, Salpeter, and Diamond Rain belong to Mercenary subclass disciplines.
- Learned Spellbook Spells remain separate Player Spell actions.
- See [Player.md](./Player.md) for shared Player rules, Spellbook data, stats, progression, and equipment.
