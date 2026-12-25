# PLAYER CLASS DOSSIER — SOUL ETCHER

A soul-energy combatant using Charm Yōma substitution, Tarot techniques, and subsumption.

## Player abilities

These are shared Player capabilities, independent of class:

- **Inspect / Talk** — General Player ability.
- **Guard** — General Player ability.
- **Call / Dismiss** — General Player ability, available when at least one Charm is in Player inventory. Call summons the Yōma stored in a Charm into an empty Companion slot and costs 3 MP. Dismiss is the paired Player ability. Call does not consume Talismans or drain MP beyond its 3 MP cost. Charm durability is decremented once per battle in which that Charm is summoned; repeated summons in the same battle do not decrement it again. Finite Charms break after the battle in which their remaining charge reaches zero; Master Charms are permanent.

Call / Dismiss is not a class ability or subclass discipline skill. It remains independent of Doggo's Companion recovery mechanics.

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

- **Crystalize** — Connected. Each use deals 1 damage; after the target has taken three Crystalize hits, the third-hit sequence deals 2 damage to all living enemies.
- **Substitute** — Connected. A selected targetable Charm Yōma takes incoming damage in the Player's place for 2 turns and is removed when the duration ends. The Charm item is not consumed; if the summoned Yōma dies early, Soul Etcher takes 1 HP and 1 MP damage.
- **Homunculus Arts** — Connected; costs 1 Player HP and requires a selected Tarot containing a Yōma skill. A temporary Homunculus actor executes the stored skill, then the Tarot is destroyed.
- **Body Horror** — Connected; targets a living enemy Yōma or summoned Charm Yōma at 30% HP or less, restores up to 4 Player HP and 2 Player MP, makes the target untargetable, and turns it into a corpse after 2 turns. Deliberate enemy corpse creation forfeits normal combat loot.
## Class boundaries and source references

- Inspect / Talk, Guard, and Call / Dismiss are shared Player abilities.
- Crystalize and Substitute are Soul Etcher class abilities.
- Homunculus Arts and Body Horror skills belong to their respective subclass disciplines.
- Learned Spellbook Spells remain separate Player Spell actions.
- See [Player.md](./Player.md) for shared Player rules, Spellbook data, stats, progression, and equipment; see the Charm Yōma dossier for Charm behavior and durability.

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
