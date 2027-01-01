# Merchant Integration Dossier

**Status:** Representative source-backed dossier  
**Scope:** General Merchant storefront, Old Hag accessory shop, Obelisk Talk economy panel, UI-to-gameplay command flow, and current implementation boundaries  
**Source branch:** `main`

## 1. Overview

Xanadu has three shop/service experiences rendered through the shared **MERCHANT** interface panel:

1. **General Merchant storefront** — a catalogue of Spellbooks and Charms. It supports browsing, search, category filtering, item selection, session rarity assignment, Gold purchases for Spellbooks, and Tarot-based acquisition of Yōma Charms.
2. **Old Hag accessory shop** — a talk-encounter shop rendered in place of the general storefront. It exposes five accessory slots and has a separate working purchase route into Gameplay State.
3. **Obelisk Talk service** — a Talk-NPC economy panel for Craft, Fuse, Distill, and Transmog. It is not a general Merchant catalogue or Player-class ability; its transactions are owned by Gameplay State and its relocation/Safe Room behavior by CORE and World.

These are separate paths. General Merchant Spellbooks and Yōma Charms are purchasable; Old Hag accessories use their separate purchase route; Obelisk Tarot creation and conversion use its own Talk-NPC transactions.

## 2. Source ownership

| Layer | File | Responsibility |
|---|---|---|
| Interface / presentation | `Authorities/08_INTERFACE/INTERFACE_AUTHORITY.js` | Static catalogue, product rendering, search/filter state, Old Hag and Obelisk shop rendering, command emission |
| Gameplay state | `Authorities/07_GAMEPLAY/GAME_STATE_AUTHORITY.js` | Merchant inventory state, Spellbook/accessory purchases, Obelisk Tarot and Transmog transactions, Gold deduction, inventory mutation |
| Core command routing | `Authorities/00_CORE/CORE_ENTRY.js` | Merchant, Old Hag, and Obelisk command validation, Talk routing, relocation, calls into Gameplay State, event-log feedback |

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
- A fixed-size icon grid with spacing between independent item cells.
- Item descriptions and actions are hidden at rest. Clicking an item opens its anchored context submenu; it remains open when the pointer leaves the item.
- Clicking the same item again closes its submenu; clicking another item switches the submenu; clicking elsewhere dismisses it. Only one submenu is open at a time.

The payment label is derived from the product's configured resource:

- `GOLD`: displays a numeric Gold price only when `product.price` is finite; otherwise displays **Gold price TBD**.
- `TAROT`: displays the configured count and type (`TAROT` or `LUCKY TAROT`) when `product.tarotCost` is finite; otherwise displays **Tarot cost TBD**.
- Other or missing payment configuration displays **Payment TBD**.

### Header service tray and display pane

Inventory, Merchant, Session Status, Equipment, and the Options placeholder are accessed from a compact service tray in the top header, immediately to the right of the Xanadu title. Selecting a service opens its single shared display pane below the tray; selecting another service switches the pane, and selecting the active service or its close control collapses it. This is an accordion-style open/close interaction, not five permanently visible windows.

The existing Inventory, Merchant (including the Old Hag shop mode), Equipment, and Session renderers are reused inside that pane. Their data, search/filter state, purchase commands, and equipment commands remain on their existing paths. The right sidebar retains Status, Abilities, Dog, Occult, and Purification.

Options is currently a presentation placeholder and does not expose settings yet. The public `setPanel()` entry point accepts both the remaining sidebar panels and the service-tray panels; requesting `MERCHANT`, for example, opens the Merchant service pane.

Item context menus are root-level viewport overlays rather than children clipped by the service pane. They open to the right or left as space allows, remain bounded by the viewport, reposition on scroll or resize, and use internal scrolling for long content.

### Shared inventory and shop icon language

Inventory, the general Merchant, and the Old Hag use the same category-aware icon treatment. Each item remains an individual icon cell; an optional item `iconSrc` / `src` image takes precedence, with a category glyph used when the source is absent or fails to load.

| Category | Fallback glyph | Foreground | Background | Tab |
|---|---|---|---|---|
| Spellbooks | Open book | Gold | Blue | Yes |
| Accessories | Ring | Gold | Brown | Yes |
| Tarots / Lucky Tarots | Small coffin silhouette | Gold | Purple | Yes |
| Talismans | Chinese talisman silhouette, using the `符` character | Gold | Red | Yes |
| Gold | Coin | Gold | None | **No** |

Gold is represented as its own coin item icon, never as a category tab. Its category is omitted from the Inventory tab strip while the currency item remains visible in the item grid. The same category glyph and color treatment is used for item fallbacks and category tabs. The category-tab image-source data seam remains `inventoryCategoryIcons` / `merchantCategoryIcons`; item art uses `iconSrc` or `src`.

### Spellbook rarity and session pricing

At Gameplay State startup, every canonical Spellbook is independently assigned one of three rarities at random. The assignment is stored in `merchant.inventory` and remains fixed for the current runtime session; the idempotent start path does not reroll it.

All Spellbooks have a base price of **100 Gold**. Rarity applies its literal Gold factor to that base price:

| Rarity | Gold factor | Session price |
|---|---:|---:|
| Nameless | ×100 Gold | 10,000 Gold |
| Timeless | ×250 Gold | 25,000 Gold |
| Transcendent | ×400 Gold | 40,000 Gold |

The runtime stores the rarity, 100-Gold base price, literal Gold factor (100 / 250 / 400), and calculated final price against each Spellbook's catalogue ID. The Merchant interface merges those session values into its static product definitions, displays the rarity, and uses the calculated price in the Gold payment field.

### Yōma Charm rarity and crafting costs

At Gameplay State startup, each of the eight canonical Yōma Charm offers is independently assigned one random rarity. Like Spellbook rarity, the offer assignment remains fixed for the runtime session and is merged into the static Merchant catalogue by Charm ID.

| Rarity | Crafting material | Cost | Durability |
|---|---|---:|---|
| Apprentice | Regular Tarot | 2 Tarots | Breaks after being summoned in 3 battles |
| Novice | Regular Tarot | 5 Tarots | Breaks after being summoned in 7 battles |
| Herald | Lucky Tarot | 3 Lucky Tarots | Breaks after being summoned in 10 battles |
| Master | Lucky Tarot | 5 Lucky Tarots | Does not break |

Each acquired physical Charm stores its assigned rarity and its own remaining summoned-battle durability. The Merchant displays the session rarity, durability, and exact Tarot type/cost; its **PURCHASE** control is enabled only when the Player has enough of that Tarot category. The transaction consumes the required Tarot stacks and adds the Charm to Player inventory in one Gameplay State commit. It does not consume Gold.

Durability is spent once after a battle in which that physical Charm was summoned. Inventory CALL and Soul Etcher SUBSTITUTE both count as summons; repeated use within the same encounter does not spend additional durability. A Charm with no remaining battles breaks and is removed from inventory after that battle. Master Charms are permanent.

The crafting cost is separate from Inventory CALL's in-battle cost of exactly 3 MP. CALL is available to every Player class, requires an empty Companion slot, opens a confirmation prompt, and consumes no Talismans. Acquiring a Charm does not summon it or consume MP.

### Purchase state

Spellbook and Charm product cards expose **PURCHASE** when their session offer is configured and the Player has the required resource. Spellbook buttons check Gold; Charm buttons check the exact regular or Lucky Tarot category and quantity.

**Spellbook purchase flow**

1. The selected product emits `merchant.buy.<spellbookId>`.
2. Core routes the command to `GAME_STATE_AUTHORITY.buyMerchantSpellbook(spellbookId)`.
3. Gameplay State validates the canonical offer and available Gold.
4. One physical Spellbook is added to Player inventory with its session-assigned rarity.
5. The exact offer price is deducted from Player Gold in the same state commit.

**Yōma Charm acquisition flow**

1. The selected product emits `merchant.buy.<charmId>`.
2. Core identifies the offer category and routes it to `GAME_STATE_AUTHORITY.buyMerchantCharm(charmId)`.
3. Gameplay State validates the Charm offer, rarity, Tarot category, and required quantity.
4. The required Tarot or Lucky Tarot stacks are consumed and one physical Charm is added to Player inventory with its rarity and durability in the same state commit.
5. Core writes the acquisition result to the gameplay log.

The catalogue offers remain present after acquisition; no finite stock, rotation, or refresh rule has been defined. Purchasing a Spellbook does not grant its contents; the physical book continues through Inventory READ / TRANSFER. Acquiring a Charm stores it in Inventory for later class-independent CALL; acquisition does not summon it or consume MP.



### Icon grid and item context menus

Inventory, General Merchant, and Old Hag accessory offers share the same compact icon-grid presentation. Cells are fixed at 68 × 68 CSS pixels with 12-pixel grid gaps. Item details are hidden by default. Clicking a card opens its own anchored context submenu, which remains open independently of pointer hover. Clicking the same card toggles it closed; another card switches the active submenu; clicking elsewhere dismisses it. The grid preserves individual item cells and stack quantity badges.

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

- Gameplay State populates this array at runtime start with one independently randomized rarity/price record for each canonical Spellbook and one independently randomized rarity/crafting-cost record for each canonical Yōma Charm.
- The interface matches those records to static catalogue entries by `id` and merges the session values into the displayed products.
- The storefront still maps the static catalogue, so supplied records do not introduce entirely new product IDs into the displayed catalogue.
- `setMerchantInventory(items)` remains available for explicit state updates; it is not the mechanism used for the initial rarity roll.

No dynamic stock rotation, offer count, or refresh schedule is implemented.

## 5. Hound Hide buyback

Hunter's Hound can harvest Hide through Poach. Each Hide is stored as an Inventory item rather than converted directly into Gold. The General Merchant panel lists held Hides under **Sell Materials**; selling one Hide consumes one unit and awards 10 Gold. This buyback route is limited to Hides and does not add a general player-item selling system.

## 6. Old Hag accessory shop

### Entry and presentation route

The Old Hag is identified in Core as talker ID `yamauba`.

1. The Old Hag's active-turn encounter menu presents **Give**, **Refuse**, **Attack**, and **Shop**. Shop is exclusive to `yamauba`; Nurikabe has no shop action.
2. Selecting **Shop** emits `talk.shop`, which Core accepts only when the active talker is `yamauba` and it is the Player's turn.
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

## 7. Obelisk Talk economy panel

The Obelisk is a map-authored third Talk NPC, not a fourth Merchant catalogue or a Player class. Inspect starts the Talk encounter. The Player action menu exposes Craft (500 Gold), Fuse (1,100 Gold), Distill, and Transmog. Craft creates a random regular Tarot with 20% failure; Fuse creates a Lucky Tarot with 20% failure, producing a regular Tarot instead. Both Gold costs are spent on failure. Distill consumes a Tarot/Lucky Tarot and restores up to 4 HP / 4 MP. Transmog consumes a physical Spellbook and Tarot, with 20% Accessory / 40% unowned Spellbook / 40% failure. Failure closes the Talk encounter and relocates the Obelisk, transferring its Safe Room to another room on the same floor. The service is rendered through the existing MERCHANT panel but is owned by the Obelisk Talk route, not the General Merchant catalogue. See [Obelisk Talk NPC dossier](../Authorities/07_GAMEPLAY/TALK/Obelisk.md).

## 8. Equipment continuation

After purchase, the accessory is placed in Player inventory. Each purchased accessory now receives a randomly generated inscription from one of the two nine-combination families. Its inscription phrase is stored with the item. Hovering an accessory in Inventory or Equipment displays that phrase only; the tooltip deliberately omits its mechanical effect.

The Equipment service presents a Path of Exile-inspired slot layout: Head / Face at top center, the two Rings symmetrically beneath it, and Earring, Brooch, and Amulet across the lower row. Each slot uses its own glyph.

The wider accessory integration supports:

- Equipping an accessory from inventory.
- Two independent Ring equipment positions.
- Preventing a second item from occupying an already-filled non-Ring slot.
- Returning equipped accessories to inventory when unequipped.
- Deriving accessory STAT and MAX HP / MAX MP contributions from currently equipped items.
- Removing those contributions when an item is unequipped, without permanently mutating base Player STAT values.

Core routes `equipment.equip.<inventoryIndex>` and `equipment.unequip.<equipmentIndex>` into Gameplay State. During battle, the active Player turn is required and the Player battle participant's vitals are synchronized after the equipment change.

## 9. Current implementation versus the defined accessory economy

The current Old Hag runtime is a **legacy flat-price implementation**:

- Every slot costs 500 Gold.
- Purchases are Common rarity.
- The runtime does not implement the defined rarity-based price formula, sale offers, or six-offer stock composition.

The current accessory design rules specify slot price factors, rarity bonuses, and a 45% discount for the guaranteed Rare and Common sale offers. Those rules are not reflected in the current Old Hag purchase path described above. The dossier records this as an integration gap, not as implemented behavior.

The general Merchant has working Gold purchases for session-priced Spellbooks and Tarot-based acquisition for session-rarity Yōma Charms. Charm durability is tracked across summoned battles; no stock rotation or refresh schedule is defined.

## 10. Integration map

```text
General Merchant panel
  INTERFACE_AUTHORITY
    static MERCHANT_CATALOG
    merchant.inventory session rarity / price / crafting-cost records
    search / category filters / product cards
    merchant.buy.<spellbookId> / merchant.buy.<charmId>
      -> CORE_ENTRY command listener
        -> Spellbook: GAME_STATE_AUTHORITY.buyMerchantSpellbook()
        -> Charm: GAME_STATE_AUTHORITY.buyMerchantCharm()
          -> validate session offer and required resource
          -> deduct Gold or Tarot stacks + add physical item atomically
        -> event log feedback
    Charm summon markers -> battle completion -> durability decrement / break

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

## 11. Known boundaries and unfinished work

- General Merchant Spellbook purchases are implemented using the session-assigned price and Player Gold balance.
- All eight canonical Yōma Charms have session-assigned rarity and configured Tarot crafting costs; their physical copies track summoned-battle durability.
- Purchasing adds a physical Spellbook to inventory; it does not directly grant the book's spells or Conditions.
- `merchant.inventory` receives session Spellbook rarity/price and Yōma Charm rarity/crafting-cost records at Gameplay State startup; there is no stock rotation or refresh lifecycle.
- No dynamic Merchant stock rotation, offer count, or refresh schedule is implemented in this integration.
- Old Hag accessories are purchasable, but the current runtime price/rarity behavior does not yet match the defined accessory economy.
- The Old Hag shop is a special mode of the shared Merchant panel, not a separate interface panel or authority.

## 12. Source snapshot

The dossier was traced against these live `main` source blobs:

| File | Blob SHA |
|---|---|
| `Authorities/08_INTERFACE/INTERFACE_AUTHORITY.js` | `55442357ccda6c39fff878d9b7f3999a039c1a60` |
| `Authorities/07_GAMEPLAY/GAME_STATE_AUTHORITY.js` | `66dfb9b52fafd6b57a9fd4f8d123c8324945cf98` |
| `Authorities/00_CORE/CORE_ENTRY.js` | `c43b2cf1d67a1a3af97d2e69a8327911904a4e18` |

This is a source-level integration trace. No runtime, browser, or gameplay test was performed while preparing the dossier.
