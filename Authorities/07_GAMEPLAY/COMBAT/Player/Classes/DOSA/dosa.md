# Dosa — Class Path Dossier

This path-level dossier records the Dosa class's active runtime boundary. The full class rules remain in the [canonical Dosa Player-class dossier](../../PLAYER_CLASS-DOSA.md).

## Class identity and loadout

- **Canonical class ID:** `dosa`.
- **Class authority:** `DOSA_COMBAT` at `DOSA_COMBAT_AUTHORITY.js`.
- **Class skill executor:** `DOSA_SKILL_EXECUTOR`.
- **Mystic Arts:** Occultism and Purification are both included automatically when Dosa is selected; neither is separately selected.
- **Dog's Discipline:** A separate Companion Discipline tab, not part of the Player's Mystic Arts.

## Active Dosa class Action Commands

### Lantern
- **Charges:** 3 per battle.
- **Effect:** Deals 1 immediate damage and applies a 3-turn Burn. Each tick deals 1 plus Dog's currently missing MAX HP.
- **Scaling / balance:** MIGHT scales the immediate hit and each tick. Casting gains 1 Dark and subtracts 1 Light, regardless of hit or miss.

### Mirror
- **Charges:** 2 per battle.
- **Effect:** Arms against the next incoming enemy hit against Dosa or Dog, splitting the hit in half and reflecting the other half.
- **Reflection:** Dog's successful hits advance the reflection multiplier x1 → x3 → x6. The multiplier resets after the x6 reflection or when Mirror charges are exhausted.
- **Scaling / balance:** Casting gains 1 Light and subtracts 2 Dark.

Great Hunt can add extra encounter-local Lantern or Mirror charges at the start of the next Player turn. These found charges may exceed the initial per-battle allotment.

## Mystic Arts

### Occultism
- **Embalm:** Marks any living enemy for 2 turns and deals 1 base damage plus SOUL at each round end. If any damage source kills the enemy while marked, it leaves one Unstable Talisman. Normal combat loot is unchanged. Embalm gains 2 Dark and subtracts 2 Light.
- No Tarot creation or Tarot-feeding action belongs to Occultism.

### Purification
- **Purify:** Requires 5 Light charges, consumes all current MP and all 5 Light charges, and has a 3-Player-turn cooldown. Its execution chain independently rolls Medium Chance (40%) to instantly kill the selected living enemy and Low Chance (20%) to damage every living enemy Yōma and Dog for 50% of each target's MAX HP. Either effect may occur, both may occur, or neither may occur.
- **Bakaneko Coin byproduct:** If Purify kills at least one enemy Yōma, High Chance (75%) creates an implied, automatic one-round protection effect. It is not an inventory item and has no manual activation. During the next Enemy round, the first positive enemy damage instance that would leave Player HP below 20% MAX HP triggers one Medium Chance (40%) survival roll. On success, it prevents Player defeat for the remainder of that Enemy round; after all round-end effects resolve, if HP is below 20% MAX HP, restore it to exactly 20%. The Coin dissolves after a failed roll, after a successful use, or unused when control returns to Player. Its old-macaroon form carries a prestigious cat motif; the symbolism is transformation and fortune turning into misfortune, and vice versa.
- **Osmose:** Costs 1 HP and 1 MP; restores 1 Lantern and 1 Mirror charge up to their normal per-battle maxima. While Light dominates, it additionally restores 2 Player HP, 1 Dog HP, and 1 Dog MP. While Dark dominates, a Medium Chance (40%) damages a random living enemy for 1 at Enemy-turn start; Dog deals 1 more damage and takes 1 less damage.

## Balance cap and Dog Gnash

Light and Dark are opposing balances, each clamped from 0 to 5. Gaining an amount on one side subtracts the same amount from the other side, stopping at 0. Equal values are Neutral; the greater value is dominant. If either remains at 5 for two complete Player turns, Dosa takes 1 damage at the start of the next Player turn and both balances reset to 0. Falling below 5 or changing the capped side resets the streak.

Dog's Gnash consumes the dominant balance: Dark dominance consumes all Dark and grants a 20% chance of a second normal-damage hit without a second HP cost; Light dominance consumes all Light and grants a 20% chance to restore 1 Player HP on a damaging hit. Balanced or Neutral Gnash remains unchanged and consumes no balance. Failed Gnash execution/fallback does not consume balance.

## Shared Player and Inventory boundaries

- **Call / Dismiss** are shared Player abilities. Call costs exactly 3 MP, consumes no Talisman, and summons the Yōma stored in a Charm into an empty Companion slot.
- **Fuse Tarots** is a shared Inventory function available to every Player outside battle. It consumes two different regular Tarots and creates one Lucky Tarot that retains one input skill at equal 50/50 odds. It is not a Dosa ability or an Occultism skill.
- **Obelisk economy** is class-independent: Craft, Fuse, Distill, and Transmog are Talk NPC transactions, not Dosa abilities or Mystic Arts. See the [Obelisk Talk NPC dossier](../../../../TALK/Obelisk.md).
- **FEED DOG** is available on Unstable Talisman Inventory items in a Dosa run with Dog present. It is not a Tarot action.
- **Transmog** is WIP-only. It is not registered, selectable, or executable by Dosa or any other active Player class. The Obelisk's separate NPC Transmog is a world Talk service and does not reactivate the retired Dosa class ability.
- **Bribe** belongs only to Gambler → Miser. Dosa does not own or expose Bribe.

## Runtime routes

| Action | Runtime owner / route |
|---|---|
| Lantern / Mirror | Dosa Combat Authority and Dosa Skill Executor |
| Embalm | CORE Occultism command route |
| Purify / Osmose | CORE Purification command route (Purify owns its automatic Bakaneko Coin byproduct) |
| Fuse Tarots | Shared Inventory → CORE transaction; class-independent |
| Call / Dismiss | Shared Player ability route |
| Brace / Hibernate | Dog's Companion Discipline and recovery flow |
| Transmog | WIP reserve only; no runtime route |
| Bribe | Gambler → Miser only; no Dosa route |

The generic Player Class Combat Authority's Dosa catalogue contains only Embalm under Occultism and Purify / Osmose under Purification. Fuse Tarots is not registered to Dosa; Transmog is absent from active class and discipline registration. Dosa's class Action Command authority remains limited to Lantern and Mirror.

See [Player.md](../../Player.md), [Dosa Player-class dossier](../../PLAYER_CLASS-DOSA.md), [Player WIP reserve](../../WIP_PLAYER_CLASSES.md), and [Combat Flow](../../../CombatFlow.md) for the broader rules and action lifecycle.
