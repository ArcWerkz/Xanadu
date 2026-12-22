# PLAYER CLASS DOSSIER — MERCENARY

Source: `Player.md` class specification and class ability runtime status.

A direct-fire combatant with Combat Stim and Bullet disciplines.

## Class ability

- **Shoot** — 0 cost; deals 1 damage, cannot be blocked, and does not miss.

## Subclasses

### Combat Stim

- **Adrenaline** — Costs 0; 2-turn cooldown. Increases one friendly target's damage by 1 for 1 turn.
- **Panacea** — Medium Chance (40%); immediately ends damage-per-turn effects on one friendly target. Cost unspecified.
- **Ironhide** — Costs 2 MP; reduces damage to one friendly target by half for 2 turns.

### Bullet

- **Phosphorous** — Cost: 1 MP. Adds fire damage to the next Shoot; target takes 1 damage per turn. Duration unspecified.
- **Salpeter** — Cost: 2 MP. Kills a Unit-class Yōma in one shot.
- **Diamond Rain** — Costs 4 MP. Deals 1 damage to all enemies, with Low Chance (20%) to deal double damage. Flavor: lime and crystal blessed by mountain druids.

## Runtime status

- **Shoot** — Connected as a base-class ability.
- **Adrenaline** — Connected; selected friendly target gains +1 damage for 1 turn. 2-turn cooldown.
- **Ironhide** — Connected; selected friendly target receives half damage for 2 turns.
- **Salpeter** — Connected; instantly kills a living Unit-class enemy Yōma.
- **Diamond Rain** — Connected; deals 1 damage to all living enemies, with Low Chance (20%) to deal double damage. Runtime currently applies one double-damage roll to the cast.
- **Panacea** — Registered but not executable; Medium Chance (40%) is defined, activation cost remains unspecified.
- **Phosphorous** — Registered but not executable; next-Shoot trigger and 1 damage-per-turn effect are defined, duration remains unspecified.

## Specification notes

- Do not infer a cost for Panacea or a duration for Phosphorous.
- See `Player.md` for shared Player rules, Spellbook data, stats, progression, and equipment.
