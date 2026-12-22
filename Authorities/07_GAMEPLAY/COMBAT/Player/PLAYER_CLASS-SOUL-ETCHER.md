# PLAYER CLASS DOSSIER — SOUL ETCHER

Source: `Player.md` class specification and class ability runtime status.

A soul-energy combatant using Charm Yōma substitution, Tarot techniques, and subsumption.

## Class abilities

- **Crystalize** — Fires condensed soul-energy blades for 1 damage. Three consecutive hits cause a 3-damage explosion. Combo reset rule unspecified in the class specification.
- **Substitute** — Summons a Charm Yōma to take Soul Etcher's place and damage for 2 turns; it disappears after the duration.

## Subclasses

### Homunculus Arts

- **Homunculus Arts** — Cost: 1 HP. Uses Tarot skills as a Yōma would; Tarot is destroyed after use.

### Body Horror

- **Body Horror** — Subsumes a Charm Yōma or enemy Yōma at 30% of maximum HP or less to regenerate Soul Etcher from damage. The bitten target becomes a corpse after 2 turns. Regeneration amount and exact resolution are unspecified.

## Runtime status

- **Crystalize** — Connected. Each use deals 1 damage; the third consecutive use triggers an additional 3-damage explosion, then resets the combo.
- **Substitute** — Connected. Select a targetable Charm Yōma by Charm ID using `ability.substitute:<charmId>`. It takes incoming damage in the Player's place for 2 turns, then is removed from battle; the Charm item is not consumed.
- **Homunculus Arts** — Registered but not yet executable. 1 HP cost and Tarot destruction are defined; Tarot-to-Yōma-skill execution is not connected.
- **Body Horror** — Registered but not yet executable. Weakened-target threshold and 2-turn corpse creation are defined; regeneration amount is unspecified.

## Specification notes

- Deliberately creating a corpse forfeits normal combat loot. Ability-generated rewards, if any, remain separate.
- See `Player.md` for shared Player rules, Spellbook data, stats, progression, and equipment.
