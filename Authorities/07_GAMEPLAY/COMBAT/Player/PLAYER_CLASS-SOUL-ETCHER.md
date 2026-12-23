# PLAYER CLASS DOSSIER — SOUL ETCHER

A soul-energy combatant using Charm Yōma substitution, Tarot techniques, and subsumption.

## Player abilities

These are shared Player capabilities, independent of class:

- **Inspect / Talk** — General Player ability.
- **Guard** — General Player ability.
- **Call / Dismiss** — General Player ability, available when at least one Charm is in Player inventory. Call summons the Yōma stored in a Charm into an empty Companion slot and costs 3 MP. Dismiss is the paired Player ability. Call does not consume Talismans or drain MP beyond its 3 MP cost. Charm durability is decremented once per battle in which that Charm is summoned; repeated summons in the same battle do not decrement it again. Finite Charms break after the battle in which their remaining charge reaches zero; Master Charms are permanent.

Call / Dismiss is not a class ability or subclass discipline skill. It is distinct from **NEW BARGAIN**.

## Class abilities

### Crystalize
- **Effect:** Fires condensed soul-energy blades for 1 damage.
- **Combo:** If a target takes three hits from Crystalize, the third-hit sequence deals 2 damage to all enemies.

### Substitute
- **Effect:** Summons a Charm Yōma to take Soul Etcher's place, receiving damage that Soul Etcher would otherwise take.
- **Duration:** 2 turns.
- **End condition:** The Charm Yōma disappears when the duration ends or if it is killed first.
- **Early death penalty:** If the summoned Yōma is killed before the duration ends, Soul Etcher takes 1 HP damage and 1 MP damage.
- **Runtime selection:** Select a targetable Charm Yōma by Charm ID using `ability.substitute:<charmId>`. The Charm item itself is not consumed.

## Subclass disciplines

### Homunculus Arts

#### Homunculus Arts
- **Cost:** 1 HP.
- **Effect:** Uses Tarot skills as a Yōma would.
- **Consumption:** The Tarot is destroyed after use.

### Body Horror

#### Body Horror
- **Target:** A Charm Yōma or enemy Yōma at 30% HP or less.
- **Effect:** Subsumes the target and regenerates Soul Etcher by 4 HP and 2 MP.
- **Aftereffect:** The target becomes a corpse after 2 turns.

## Learned discipline skills

Additional skills may be learned into Homunculus Arts or Body Horror for a class or individual Player. They remain abilities of their discipline.

## Runtime status

- **Crystalize** — Connected. Each use deals 1 damage; the three-hit sequence deals 2 damage to all enemies.
- **Substitute** — Connected. Charm Yōma takes incoming damage in the Player's place for 2 turns, then is removed from battle; the Charm item is not consumed. The early-death penalty is part of the class specification.
- **Homunculus Arts** — Registered but not yet executable; 1 HP cost and Tarot destruction are defined, but Tarot-to-Yōma-skill execution is not connected.
- **Body Horror** — Registered but not yet executable; 30% HP threshold, 4 HP / 2 MP regeneration, and 2-turn corpse creation are specified.

## Class boundaries and source references

- Inspect / Talk, Guard, and Call / Dismiss are shared Player abilities.
- Crystalize and Substitute are Soul Etcher class abilities.
- Homunculus Arts and Body Horror skills belong to their respective subclass disciplines.
- Learned Spellbook Spells remain separate Player Spell actions.
- See [Player.md](./Player.md) for shared Player rules, Spellbook data, stats, progression, and equipment; see the Charm Yōma dossier for Charm behavior and durability.
