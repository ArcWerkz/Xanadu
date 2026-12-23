# ACCESSORIES DOSSIER

## Purpose

Accessories are equippable Player items. Their item names are generic material-and-slot labels (for example, Gold Ring or Iron Amulet); the meaningful properties are equipment slot, rarity, stat bonus, and mechanical inscription effects.

## Equipment slots

The Player has six accessory positions:

| Slot | Equipped quantity | Base bonus |
|---|---:|---:|
| Head / Face | 1 | +4 to one STAT |
| Rings | 2 | +1 to one STAT per Ring |
| Earrings | 1 | +2 to one STAT |
| Brooch | 1 | +2 to one STAT; +1 MAX HP |
| Amulet | 1 | +3 to one STAT; +1 MAX MP or +1 MAX HP |

STAT means one of the Player's four attributes: WIT, SOUL, HUMANITY, or MIGHT.

The wearable slot formerly called Talisman is renamed **Brooch**. This is separate from the Talisman consumable used by Onmyōji abilities.

## Rarity bonus

The rarity bonus is additive to the slot's base STAT bonus.

| Rarity | Additional STAT bonus |
|---|---:|
| Common | +1 |
| Rare | +2 |
| Brilliant | +3 |
| Prismatic | +4 |
| Ancestral | +5 |

Final accessory STAT bonus = slot base bonus + rarity bonus.

Rarity bonus applies to the accessory's selected STAT bonus. The fixed Brooch and Amulet HP/MP bonuses are listed separately.

## Inscription generation

Each accessory receives one inscription family, then one randomly selected prefix and one randomly selected suffix from that same family. Prefixes and suffixes never cross between families. Each family has nine possible combinations.

The inscription is mechanical: its prefix effect and suffix activation condition work together as the accessory's combined effect.

### Family 1 — Player combat

**Prefixes and effects**

| Prefix | Effect |
|---|---|
| Only | Restore +1 Player HP per turn. |
| Eternally | Reduce incoming damage by 1. |
| Madly | Increase Player damage by 2. |

**Suffixes and activation conditions**

| Suffix | Activation condition |
|---|---|
| Yours | Player is at or below 50% HP. |
| For You | All Companions are dead or desummoned. |
| With You | The first 2 turns of combat. |

Valid combinations:
- Only Yours
- Only For You
- Only With You
- Eternally Yours
- Eternally For You
- Eternally With You
- Madly Yours
- Madly For You
- Madly With You

### Family 2 — Companion combat

**Prefixes and effects**

| Prefix | Effect |
|---|---|
| Remembrance | Companions deal +1 damage; Player deals 1 less damage. |
| Dream | Companions deal +2 damage; Player deals +1 damage. |
| Hope | Companion restores +1 HP per turn; Player MP costs are reduced by 1. |

**Suffixes and activation conditions**

| Suffix | Activation condition |
|---|---|
| Of The Day | Player is below 50% HP. |
| For A Time | Activates after a Companion kill, for 1 turn. |
| For Now | A Companion is at 50% HP. |

Valid combinations:
- Remembrance Of The Day
- Remembrance For A Time
- Remembrance For Now
- Dream Of The Day
- Dream For A Time
- Dream For Now
- Hope Of The Day
- Hope For A Time
- Hope For Now

## Vendor

The Old Hag sells accessories for **500 Gold each** for the current implementation.

## Runtime implementation status

The dossier is the design authority. Runtime implementation is being introduced incrementally.

The following generation/equipment details are not yet specified in the recovered design record and must not be inferred:
- Whether the accessory's selected STAT is randomly rolled or chosen by the Player.
- Whether the Amulet's +1 MAX MP / +1 MAX HP is randomly rolled or selected by the Player.
- Rarity distribution/roll weights.
- Whether the inscription family is selected with equal probability.
- Exact duration/refresh/stacking rules where an inscription says "per turn", "reduce damage by 1", or "after a Companion kill".
