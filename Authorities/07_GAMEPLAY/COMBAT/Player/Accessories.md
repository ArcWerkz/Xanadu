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

The dossier is the design authority. The first runtime slice now supports Old Hag purchases, inventory storage, equipping/unequipping, equipment-slot display, and active stat/vital bonuses.

- The Old Hag sells one generated accessory for 500 Gold.
- The item's STAT is randomly assigned at purchase from WIT, SOUL, HUMANITY, or MIGHT. The Player accepts the rolled result; there is no selection or reroll.
- Accessory bonuses are applied only while equipped. Removing an item removes its contribution; underlying Player stats are not mutated.
- Runtime rarity is currently Common (+1) for all Old Hag purchases because rarity distribution/roll weights have not been specified.
- The Amulet currently rolls either +1 MAX MP or +1 MAX HP at purchase. Confirm this secondary-bonus roll if the original rule differs.
- Inscription text/effect generation and inscription combat execution are not yet connected. The recovered effect tables above remain design reference pending confirmation of the original inscription data and unresolved timing/stacking behavior.

Equipment positions: 2 Rings, 1 Earring, 1 Head/Face, 1 Brooch, and 1 Amulet.
