# Merchant Integration Dossier

**Status:** Representative source-backed dossier  
**Scope:** Merchant storefront, Old Hag accessory shop, UI-to-gameplay command flow, and current implementation boundaries  
**Source branch:** `main`

## 1. Overview

Xanadu currently has two storefront experiences rendered through the same **MERCHANT** interface panel:

1. **General Merchant storefront** — a static catalogue of Spellbooks and Charms. It supports catalogue presentation, search, category filtering, item selection, and payment labels. Its purchase controls are deliberately disabled because prices and purchase rules are not configured.
2. **Old Hag accessory shop** — a talk-encounter shop rendered in place of the general storefront. It exposes five accessory slots and has a working purchase route into Gameplay State.

These are not yet one unified commerce system. The general Merchant is currently a catalogue/presentation surface; Old Hag accessories are the only merchant-side purchases wired to gameplay state.

## 2. Source ownership

| Layer | File | Responsibility |
|---|---|---|
| Interface / presentation | `Authorities/08_INTERFACE/INTERFACE_AUTHORITY.js` | Static catalogue, product rendering, search/filter state, Old Hag shop rendering, command emission |
| Gameplay state | `Authorities/07_GAMEPLAY/GAME_STATE_AUTHORITY.js` | Merchant inventory state accessors, accessory purchase transaction, inventory mutation |
| Core command routing | `Authorities/00_CORE/CORE_ENTRY.js` | Old Hag talk routing, accessory command validation, calls into Gameplay State, event-log feedback |

No separate Merchant authority or merchant-specific command authority exists in the inspected integration.

## 3. General Merchant storefront

### Catalogue

The interface owns a static `MERCHANT_CATALOG` containing **17 entries**:

- **9 Spellbooks:** Romance, Melancholy, Old Tale, Devotional, Book of Poems, Modern Meditation, Loyal Companion, The Irreverent Scholar, and Writhing Tome.
- **8 Charms:** Ominous Charm, Spirited Charm, Melodious Charm, Loyal Charm, Despicable Charm, Cantankerous Charm, Unassuming Charm, and Handsome Charm.

Each entry carries an ID, display name, category, payment resource, description, and a contents list. The contents are rendered as descriptive product details; this storefront code does not itself grant those contents.

### Presentation and browsing

The general storefront renders:

- The Xanadu Exchange banner and available Gold balance.
- A search field that matches product name, description, and listed contents.
- Category filters: **All**, **Spellbooks**, and **Charms**.
- A result count and compact product grid.
- Product type, name, description, contents, and payment label.
- Click selection and hover-revealed product information using the shared product-card presentation.

The payment label is derived from the product's configured resource:

- `GOLD`: displays a numeric Gold price only when `product.price` is finite; otherwise displays **Gold price TBD**.
- `TAROT`: displays a Tarot cost only when `product.tarotCost` is finite; otherwise displays **Tarot cost TBD**.
- Other or missing payment configuration displays **Payment TBD**.

### Purchase state

Every general Merchant product card currently renders a disabled **COMING SOON** button. Its title explains that purchase rules and prices have not been configured. The storefront note likewise identifies Spellbooks as Gold purchases and Charms as Tarot purchases, while stating that prices and availability are pending.

There is no general Merchant purchase command in the inspected Core command listener, and no purchase handler is attached to these catalogue cards. Therefore, the current storefront does **not** deduct Gold or Tarot, create inventory items, grant Spellbook contents, or summon Charms through a purchase action.

## 4. Merchant inventory data seam

Gameplay State contains:

```js
merchant: {
    inventory: []
}
```

It exposes:

- `getMerchantInventory()` — returns a cloned copy of the merchant inventory array.
- `setMerchantInventory(items)` — validates that the input is an array and writes it to Gameplay State.

The interface's `getMerchantProducts()` reads `state.data.merchant.inventory`:

- If the supplied array is absent or empty, it uses the static interface catalogue unchanged.
- If it is non-empty, supplied records are matched to catalogue entries by `id` and merged over those entries.
- The storefront still maps the static catalogue, so supplied records do not introduce entirely new product IDs into the displayed catalogue.

The inspected Core file contains no call to `setMerchantInventory`. This is therefore an available state seam, not an active stock-generation or stock-rotation integration.

## 5. Old Hag accessory shop

### Entry and presentation route

The Old Hag is identified in Core as talker ID `yamauba`.

1. The active talk encounter presents the Old Hag's interaction options.
2. The `talk.shop` command is accepted only when the active talker is `yamauba` and it is the Player's turn.
3. Core sets the interface talk-encounter state with `shopMode: true` and selects the **MERCHANT** panel.
4. `renderMerchant()` detects the active `yamauba` shop encounter and calls `renderOldHagShop()` instead of rendering the general catalogue.
5. **RETURN TO TALK** emits `talk.shopBack`, which returns the interface to the Old Hag's talk options.

### Current shop offers

The Old Hag shop displays five accessory types:

| Slot | Display item | Current UI base effect |
|---|---|---:|
| Head / Face | Gold Mask | +4 STAT |
| Ring | Gold Ring | +1 STAT |
| Earring | Gold Earring | +2 STAT |
| Brooch | Gold Brooch | +2 STAT, +1 MAX HP |
| Amulet | Gold Amulet | +3 STAT, +1 MAX MP or MAX HP |

The current UI displays **500 Gold** for each offer and disables the purchase button when the Player has less than 500 Gold.

### Purchase command and transaction

Each offer emits one of these commands:

- `accessory.buy.head_face`
- `accessory.buy.ring`
- `accessory.buy.earring`
- `accessory.buy.brooch`
- `accessory.buy.amulet`

Core's interface command listener:

1. Matches the command against the five allowed slot IDs.
2. If a battle is active, requires the Player's active turn.
3. Verifies that the active talker is the Old Hag (`yamauba`).
4. Calls `GAME_STATE_AUTHORITY.buyAccessory(slot)`.
5. Adds a purchase result to the gameplay event log; errors are caught and logged as system messages.

Gameplay State's `buyAccessory(slot)`:

- Validates the requested slot against `ACCESSORY_SLOT_RULES`.
- Requires at least 500 Gold.
- Randomly assigns one of WIT, SOUL, HUMANITY, or MIGHT.
- Creates a generic slot-specific accessory item with Common rarity.
- Sets its STAT bonus to the slot's base bonus plus the current rarity bonus.
- Adds +1 MAX HP to Brooches.
- Gives Amulets either +1 MAX MP or +1 MAX HP.
- Deducts 500 Gold and appends the created accessory to Player inventory.

The purchase is a real Gameplay State transaction. It does not use the general Merchant catalogue or `merchant.inventory`.

## 6. Equipment continuation

After purchase, the accessory is placed in Player inventory. The wider accessory integration supports:

- Equipping an accessory from inventory.
- Two independent Ring equipment positions.
- Preventing a second item from occupying an already-filled non-Ring slot.
- Returning equipped accessories to inventory when unequipped.
- Deriving accessory STAT and MAX HP / MAX MP contributions from currently equipped items.
- Removing those contributions when an item is unequipped, without permanently mutating base Player STAT values.

Core routes `equipment.equip.<inventoryIndex>` and `equipment.unequip.<equipmentIndex>` into Gameplay State. During battle, the active Player turn is required and the Player battle participant's vitals are synchronized after the equipment change.

## 7. Current implementation versus the defined accessory economy

The current Old Hag runtime is a **legacy flat-price implementation**:

- Every slot costs 500 Gold.
- Purchases are Common rarity.
- The runtime does not implement the defined rarity-based price formula, sale offers, or six-offer stock composition.

The current accessory design rules specify slot price factors, rarity bonuses, and a 45% discount for the guaranteed Rare and Common sale offers. Those rules are not reflected in the current Old Hag purchase path described above. The dossier records this as an integration gap, not as implemented behavior.

Likewise, the general Merchant catalogue has no configured prices or purchase route. Its Spellbook Gold and Charm Tarot payment labels describe intended payment resources, not functioning transactions.

## 8. Integration map

```text
General Merchant panel
  INTERFACE_AUTHORITY
    static MERCHANT_CATALOG
    merchant.inventory ID overrides (if supplied)
    search / category filters / product cards
    disabled COMING SOON control
    [no purchase command route]

Old Hag talk encounter
  CORE_ENTRY: talk.shop
    -> INTERFACE_AUTHORITY: MERCHANT panel + shopMode
      -> renderMerchant()
        -> renderOldHagShop()
          -> accessory.buy.<slot>
            -> CORE_ENTRY command listener
              -> GAME_STATE_AUTHORITY.buyAccessory(slot)
                -> deduct 500 Gold
                -> create accessory
                -> add to Player inventory
              -> event log feedback
```

## 9. Known boundaries and unfinished work

- General Merchant purchase transactions are not implemented.
- General Merchant prices and Tarot costs are unset in the static catalogue.
- General Merchant product cards cannot currently purchase or grant their displayed contents.
- `merchant.inventory` can override known catalogue entries, but the inspected runtime has no caller that populates it and no stock lifecycle.
- No dynamic Merchant stock rotation, offer count, or refresh schedule is implemented in this integration.
- Old Hag accessories are purchasable, but the current runtime price/rarity behavior does not yet match the defined accessory economy.
- The Old Hag shop is a special mode of the shared Merchant panel, not a separate interface panel or authority.

## 10. Source snapshot

The dossier was traced against these live `main` source blobs:

| File | Blob SHA |
|---|---|
| `Authorities/08_INTERFACE/INTERFACE_AUTHORITY.js` | `c5434559590fd66f27200970b7047aa3d7c184b2` |
| `Authorities/07_GAMEPLAY/GAME_STATE_AUTHORITY.js` | `4ee7511a40608911aa38a68305e78c5c22374e0a` |
| `Authorities/00_CORE/CORE_ENTRY.js` | `e9357e6db394a2c37f21675c77d983fe47655c99` |

This is a source-level integration trace. No runtime, browser, or gameplay test was performed while preparing the dossier.
