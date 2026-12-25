# ACCESSORIES DOSSIER

## Purpose

Accessories are equippable Player items. Their item names are generic material-and-slot labels (for example, Gold Ring or Iron Amulet); the meaningful properties are equipment slot, rarity, rolled STAT bonus, fixed vitality bonus, and mechanical inscription effects.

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

The wearable slot formerly called Talisman is named **Brooch**. It is separate from the Talisman consumable used by Onmyōji abilities.

## Item icon identity

The shared Inventory / shop presentation uses a gold Ring glyph on a brown background for the Accessories category. This is a category-level fallback, not a claim that every accessory item is a Ring: individual accessory artwork may be supplied through the item's icon source, with the category glyph used when no usable source is available.

## Rolled STAT and equipped effects

- Each accessory is assigned one STAT at random when it is generated, spawned, or sold: WIT, SOUL, HUMANITY, or MIGHT.
- The Player accepts the STAT rolled on the item; the Player cannot choose or reroll it.
- The item's STAT bonus is the slot's base bonus plus its rarity bonus.
- STAT and fixed MAX HP / MAX MP bonuses apply only while the item is equipped. Unequipping the item removes its contribution; it does not permanently alter the Player's base stats.
- A Brooch provides +1 MAX HP.
- An Amulet provides either +1 MAX MP or +1 MAX HP.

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

Rarity bonus applies to the accessory's selected STAT bonus. Fixed Brooch and Amulet HP/MP bonuses are separate.

## Old Hag shop

The Old Hag's shop has exactly **six accessory offers** available at any one time.

### Guaranteed offer composition

1. One accessory is always either **Brilliant** or **Prismatic** rarity.
2. One accessory is always **Rare** and marked **On Sale**.
3. One accessory is always **Common** and marked **On Sale**.
4. The remaining three offers have unrestricted random rarity and slot selection.

The Brilliant-or-Prismatic offer is a random choice between those two rarities. The three unrestricted offers may roll any rarity, including rarities already represented by the guaranteed offers. Slots are randomly selected for shop offers.

All offers are randomly generated within these constraints. The shop must never display more or fewer than six offers at a time.

The On Sale designation identifies the guaranteed Rare and Common offers. Each On Sale offer receives a **45% discount** from its normal slot-and-rarity price; the Player pays **55% of the normal price**. Calculate the normal price first, then apply the discount. For example, a Common Ring normally costs 1,000 Gold and costs 550 Gold when On Sale; a Rare Ring normally costs 2,000 Gold and costs 1,100 Gold when On Sale.

### Price by slot and rarity

Price is calculated in hundreds of Gold:

**Price = slot price factor × rarity bonus × 100 Gold.**

| Slot | Price factor |
|---|---:|
| Head / Face | 90 |
| Ring | 10 |
| Earring | 30 |
| Brooch | 50 |
| Amulet | 80 |

| Rarity | Bonus multiplier |
|---|---:|
| Common | 1 |
| Rare | 2 |
| Brilliant | 3 |
| Prismatic | 4 |
| Ancestral | 5 |

Examples:
- Common Ring: 10 × 1 × 100 = 1,000 Gold.
- Rare Earring: 30 × 2 × 100 = 6,000 Gold.
- Brilliant Brooch: 50 × 3 × 100 = 15,000 Gold.
- Prismatic Amulet: 80 × 4 × 100 = 32,000 Gold.

Head / Face uses a price factor of 90.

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

**Threshold distinction:** Yours activates at or below 50% Player HP. Of The Day activates strictly below 50% Player HP.

## Runtime implementation status

The dossier is the design authority. Runtime now generates one inscription from one of the two inscription families whenever an accessory is purchased (and backfills legacy accessories when first equipped). The inscription name, family, prefix, and suffix are stored on the physical item. Its effects resolve only while equipped and only when its suffix condition is active.

- The current runtime shop implementation predates this shop catalogue and pricing specification. It does not yet implement the six-offer stock, guaranteed rarity composition, sale labels, or slot/rarity pricing above.
- The earlier flat 500-Gold purchase price is superseded by the pricing rules in this dossier.
- The existing purchase path randomly assigns WIT, SOUL, HUMANITY, or MIGHT. The Player accepts the rolled result; there is no selection or reroll.
- Accessory bonuses are applied only while equipped. Removing an item removes its contribution; underlying Player stats are not mutated.
- Runtime rarity generation and the new shop stock rules are not yet connected.
- Inscription generation and combat execution are connected. Player inscriptions modify Player damage, incoming damage, or Player-turn HP recovery. Companion inscriptions modify Companion damage, Player damage, Companion-turn HP recovery, or Player MP costs according to the active suffix condition. Multiple equipped inscriptions of the same active effect stack additively.
- The guaranteed Rare and Common On Sale offers are discounted by 45% from their normal price (the sale price is 55% of normal). This discount is a shop-offer pricing rule; it does not change the accessory's underlying value or properties.
- Head / Face pricing uses the 90 factor shown above.

Equipment positions: 2 Rings, 1 Earring, 1 Head/Face, 1 Brooch, and 1 Amulet. The Equipment service presents these in a Path of Exile-inspired arrangement: Head / Face centered above two separated Ring positions, with Earring, Brooch, and Amulet aligned in the lower row. Each occupied accessory displays its slot glyph and uses a hover tooltip containing only the inscription text; the tooltip does not disclose the effect.


## Runtime inscription resolution

- Only restores +1 Player HP at the start of each Player turn while its suffix is active.
- Eternally reduces each incoming Player damage instance by 1 while active.
- Madly adds 2 damage to Player attacks while active.
- Remembrance adds 1 damage to Companion attacks and subtracts 1 from Player attacks while active.
- Dream adds 2 damage to Companion attacks and 1 damage to Player attacks while active.
- Hope restores 1 HP to each living Companion at the start of that Companion's turn and reduces Player MP costs by 1 while active.
- Yours checks Player HP at or below 50%; Of The Day checks strictly below 50%.
- For You checks that every Companion is dead or absent; With You is active during combat rounds 1 and 2.
- For A Time activates for the Player turn immediately following a Companion kill; For Now checks whether a Companion is exactly at 50% HP.
- The tooltip intentionally exposes the inscription phrase only. It does not expose the prefix effect or suffix condition.

## Chest loot integration

Opening a chest has an independent 20% chance to award one accessory in addition to guaranteed Gold and the existing 40% Spellbook chance. A map-authored chest with either slot or rarity explicitly selected guarantees an accessory; any remaining Random property is rolled. Chests with both properties Random use the 20% accessory drop chance. Chest accessories use the same five rarity bonuses as the dossier, receive a random Player STAT, and generate one inscription. This chest drop path does not change the separate outstanding Old Hag six-offer shop catalogue/pricing work.
