# CHARM YŌMA DOSSIER

## Overview
A Charm stores a Yōma for later use. Charm Yōma are distinct from hostile enemy Yōma and from Hunter's Hound. The Hound is technically a Yōma but is directly controlled by Hunter as a skill set; it is not an ordinary Charm Yōma.

## Established interactions

### Shared combat command — Guard
- Every summoned friendly Charm Yōma has Guard as an additional, player-selected ability.
- Guard can be selected only during that Yōma's active companion slot and consumes that slot's action.
- Until the end of the following enemy turn, incoming damage to that Yōma is capped at 1 per hit. Guard expires at round end.
- Guard is not an autonomous action.

### Onmyōji — Call
- Summons the Yōma stored in a Charm into an empty Companion slot.
- Cost: 3 Talismans plus all current MP.
- Requires an empty Companion slot.

### Soul Etcher — Substitute
- Runtime connected: select a targetable Charm Yōma by Charm ID; it is summoned as a temporary protector.
- For 2 turns, incoming damage directed at Soul Etcher is redirected to the summoned Charm Yōma.
- The temporary Yōma does not take a normal Companion action.
- It is removed from battle when the 2-turn duration ends or when it is defeated. The Charm item is not consumed.

### Soul Etcher — Body Horror
- Can subsume a Charm Yōma or enemy Yōma at 30% of maximum HP or less.
- Regenerates Soul Etcher from damage; exact amount unspecified.
- The bitten target becomes a corpse after 2 turns.

### Hunter — Mark
- Marked enemies take +1 damage from Charm Yōma and companions.
- Mark costs 0 and has a 2-turn cooldown.

### Soul Etcher — Homunculus Arts
- Uses Tarot skills as a Yōma would.
- Cost: 1 HP.
- Tarot is destroyed after use.

### Class interactions affecting Charm Yōma
- **Hunter — Mark:** While an enemy is marked, Charm Yōma and companions deal +1 damage to that enemy. Mark costs 0 and has a 2-turn cooldown; its active duration is not yet specified.
- **Mercenary — Adrenaline:** One friendly target receives +1 damage for 1 turn. The ability costs 0 and has a 2-turn cooldown.
- **Mercenary — Panacea:** Medium Chance (40%) to immediately end damage-per-turn effects on one friendly target. Cost is unspecified.
- **Mercenary — Ironhide:** Costs 2 MP; reduces damage received by one friendly target by half for 2 turns.
- **Soul Etcher — Substitute:** A summoned Charm Yōma takes damage in Soul Etcher's place for 2 turns, then disappears.
- **Soul Etcher — Body Horror:** A Charm Yōma at 30% HP or less may be subsumed to regenerate Soul Etcher; the target becomes a corpse after 2 turns. Regeneration amount is unspecified.
- **Soul Etcher — Homunculus Arts:** Uses one Tarot's stored skill as a Yōma would, costs 1 HP, and destroys that Tarot after use.

## Hunter's Hound is a separate case
The Hound is a large werebeast, technically a Yōma, but completely controlled by Hunter and trusting of its master. It functions as Hunter's skill set rather than as an ordinary Charm Yōma. It has 12 HP, 0 MP, and 0 GP; cannot evolve; and levels like a human Player. Its defined skills are Bodyguard (2 MP), Assault (1 MP), Roar, and Swipe. The MP payer for Bodyguard and Assault is not yet specified.

The Hound's control model must not be applied to all Charm Yōma.


## Not yet specified
- Individual Charm Yōma names, appearances, species, and personalities.
- Charm capacity, acquisition, storage, and release rules.
- Individual Charm Yōma stats, levels, costs, and skill lists.
- Whether summoned Charm Yōma remain in the Companion slot after combat.
- Whether Charm Yōma have independent AI or another command model.
- Exact Substitute damage interception and duration-end resolution.

## Corpse and loot rule
When an ability deliberately creates a corpse from a Yōma, that target forfeits all normal combat loot it would otherwise drop. Ability-specific effects and rewards remain separate.
