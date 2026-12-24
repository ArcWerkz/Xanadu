# CHARM YŌMA DOSSIER

## Overview
A Charm stores a Yōma for later use. Charm Yōma are distinct from hostile enemy Yōma and from Hunter's Hound. The Hound is technically a Yōma but is directly controlled by Hunter as a skill set; it is not an ordinary Charm Yōma.

## Merchant acquisition, rarity, and durability
- The General Merchant offers all eight canonical Yōma Charms.
- Each Charm offer receives an independent random rarity assignment at runtime start. The assigned rarity remains fixed for that game session, like Merchant Spellbook rarity.
- The rarity determines the crafting material, quantity, and number of battles the physical Charm can be summoned in:

| Rarity | Crafting cost | Durability |
|---|---|---|
| Apprentice | 2 regular Tarots | Breaks after being summoned in 3 battles |
| Novice | 5 regular Tarots | Breaks after being summoned in 7 battles |
| Herald | 3 Lucky Tarots | Breaks after being summoned in 10 battles |
| Master | 5 Lucky Tarots | Does not break |

- A purchased Charm retains its session-assigned rarity and its own remaining summoned-battle count in Player inventory.
- Durability is reduced once after each battle in which that physical Charm was summoned. Calling it repeatedly within the same encounter does not consume extra durability.
- Onmyōji Call and Soul Etcher Substitute both count as summons. When a finite-durability Charm reaches zero remaining battles, it breaks and is removed from inventory after that battle.
- Master Charms do not lose durability.
- Crafting a Charm consumes Tarots or Lucky Tarots only; it does not cost Gold. This crafting cost is separate from the in-battle cost of Call.

## Inspect coverage

A summoned Charm Yōma appears in the shared combat Inspect report while it is an active party participant. Inspect describes its current condition and recognizable active effects in plain player-facing language, without numerical values, internal status names, or technical design terminology. Inspect does not consume an action.

## Established interactions

### Inherent Companion ability — Guard
- Every summoned friendly Charm Yōma has Guard inherently; it is not part of the Yōma skill list or Skill Pool.
- Guard is selectable only during that Yōma's own active Companion slot and consumes that slot's action.
- During the following enemy turn, incoming damage to that Yōma is capped at 1 per hit. Guard expires at round end.
- Guard is not an autonomous action.

### Onmyōji — Call
- Summons the Yōma stored in a Charm into an empty Companion slot.
- Cost: 3 MP. No Talismans are required, and remaining MP is not consumed.
- Requires an empty Companion slot.

### Soul Etcher — Substitute
- Runtime connected: select a targetable Charm Yōma by Charm ID; it is summoned as a temporary protector.
- For 2 turns, incoming damage directed at Soul Etcher is redirected to the summoned Charm Yōma.
- The temporary Yōma does not take a normal Companion action.
- It is removed from battle when the 2-turn duration ends or when it is defeated. The Charm item is not consumed; the summon still counts toward that Charm's summoned-battle durability.
- If the summoned Yōma is defeated before the 2-turn duration ends, Soul Etcher takes 1 HP damage and 1 MP damage.

### Soul Etcher — Body Horror
- Can subsume a Charm Yōma or enemy Yōma at 30% of maximum HP or less.
- Restores 4 HP and 2 MP to Soul Etcher.
- The bitten target becomes a corpse after 2 turns.

### Hunter — Mark
- Marked enemies take +1 damage from Charm Yōma and companions.
- Mark costs 0 and has a 2-turn cooldown.

### Soul Etcher — Homunculus Arts
- Uses Tarot skills as a Yōma would.
- Cost: 1 HP.
- Tarot is destroyed after use.

### Class interactions affecting Charm Yōma
- **Hunter — Mark:** Marked enemies take +1 damage from Charm Yōma and companions. Mark costs 0 and has a 2-turn cooldown; active duration is unspecified.
- **Mercenary — Adrenaline:** One friendly target gains +1 damage for 1 turn. Costs 0 and has a 2-turn cooldown.
- **Mercenary — Panacea:** Medium Chance (40%) to immediately end damage-per-turn effects on one friendly target. Activation cost is unspecified.
- **Mercenary — Ironhide:** Costs 2 MP; halves damage received by one friendly target for 2 turns.
- **Soul Etcher — Body Horror:** A Charm Yōma at 30% HP or less may be subsumed; Soul Etcher restores 4 HP and 2 MP, and the target becomes a corpse after 2 turns.
- **Soul Etcher — Homunculus Arts:** Uses one Tarot's stored skill as a Yōma would, costs 1 HP, and destroys that Tarot after use.

## Hunter's Hound is a separate case
The Hound is a large werebeast, technically a Yōma, but completely controlled by Hunter and trusting of its master. It functions as Hunter's skill set rather than as an ordinary Charm Yōma. It has 12 HP, 8 MP, and 0 GP; cannot evolve; and levels like a human Player using its own progression and human STATs. Its skills are Eat (High Chance to consume a weakened enemy, restoring 3 HP and 1 MP), Bodyguard (2 MP), Assault (1 MP), Roar, Swipe, and Poach (1 MP; instant; Medium Chance to harvest Hide worth 10 Gold, Low Chance to also harvest a Spellbook; failure forfeits Hunter's next turn). Bodyguard and Assault costs are paid from Hound's MP pool.

The Hound's control model must not be applied to all Charm Yōma.


## Not yet specified
- Individual Charm Yōma names, appearances, species, and personalities.
- Charm capacity, storage, and release rules.
- Individual Charm Yōma stats, levels, costs, and skill lists.
- Whether summoned Charm Yōma remain in the Companion slot after combat.
- Whether Charm Yōma have independent AI or another command model.

## Corpse and loot rule
When an ability deliberately creates a corpse from a Yōma, that target forfeits all normal combat loot it would otherwise drop. Ability-specific effects and rewards remain separate.
