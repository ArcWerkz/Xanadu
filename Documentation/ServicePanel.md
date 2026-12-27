## Exploration Eye acquisition and interaction controls

The existing Eye drag/free-look control remains unchanged. Holding the Eye over an eligible target fills a separate tick-ring over 1,000 ms; release commits the target, returns the Eye to rest, and changes the interaction button to the target's action. This is unavailable during active Combat and Talk.


## Exploration Eye interaction extension

The Controls reference continues to describe the existing Eye drag/free-look input. During exploration, holding the Eye over an eligible target fills a separate acquisition tick-ring; release after completion commits the target, returns the Eye to its resting position, and changes the action button to the object's verb. The existing Eye glyph is unchanged. This acquisition/action interaction is unavailable during active Combat and Talk encounters.


# Service Panel Dossier

**Status:** Implemented presentation system  
**Scope:** Header service tray, expandable service display pane, service contents, interaction model, and current boundaries  
**Source branch:** `main`

## 1. Overview

The Service Panel is a shared access point for five player-facing services:

1. **Inventory**
2. **Merchant**
3. **Status** — includes an expandable Session Status sub-menu
4. **Equipment**
5. **Options** — tabbed window for run actions and interface references

The services are presented as a compact tray in the top header, immediately to the right of the **XANADU** title. Selecting a tray button opens one shared display pane beneath the header. The pane changes content according to the selected service; the interface does not open five separate windows.

The design takes its interaction cue from the systems tray in *Shin Megami Tensei: Imagine*: a compact row of service controls that exposes a larger working area when requested. Xanadu retains its existing dark panels, antique-gold accents, restrained borders, and terminal-like typography.

The Service Panel is an Interface presentation change. It reuses existing service renderers and their current data and command routes; it does not create a new Gameplay authority or replace the underlying service logic.

## Main menu and Character Select

The main menu is the entry point to the game and includes **Start Game**, **Character Select**, **Help**, **About**, and **Quit Game**. It uses the selected world-map BMP as its backdrop, with the existing dark overlay and antique-gold / charcoal / parchment presentation.

Character Select presents the six available Player classes: Dosa, Mercenary, Hunter, Brawler, Gambler, and Soul Etcher. Each class card exposes its role, defining Class Abilities, subclass disciplines, ability descriptions, and current runtime availability. Shared Player abilities are presented separately from class abilities.

Selecting a class updates the existing Gameplay State Player identity (`player.class` and its display `player.name`) and clears the active subclass. It does not create a separate character record, class authority, or save system. The selected class is the identity used by the existing combat actor and class-eligibility authorities when gameplay starts. The current selection is marked on the class card; Start Game begins with that selection.

Gambler intentionally has three defining Class Abilities—Bluff, Shoot, and Coin Toss. The two-ability pattern used by several other classes is not a universal limit.

## 2. Header tray

The tray contains five buttons, in this order:

| Button | Displayed content |
|---|---|
| INVENTORY | Player's carried items |
| MERCHANT | General Merchant catalogue, Old Hag accessory shop, or Obelisk Talk economy panel during its Talk encounter |
| STATUS | Player / Dog status, active conditions, equipment summary, and an expandable Session Status sub-menu |
| EQUIPMENT | Equipped accessory slots and active equipment bonuses |
| OPTIONS | Tabbed window: Return to Main Menu, Audio, Visual, Controls, Reset Run |

The Xanadu title remains at the left of the header. The tray occupies the available header space beside it, and the interface version label remains at the far right on wider screens.

At narrower viewport widths, the tray aligns to the left and can scroll horizontally so its buttons remain reachable. The version label is hidden at the mobile breakpoint to preserve room for the service controls.

## 3. Open / close behavior

Only one service pane is active at a time.

- **Select a closed service:** Opens the shared pane and renders that service.
- **Select a different service:** Replaces the current pane contents with the newly selected service.
- **Select the active service again:** Closes the pane.
- **Select the pane's × control:** Closes the pane.
- **Select a remaining sidebar panel:** Closes the service pane and switches the sidebar panel. The sidebar contains Abilities, Dog, Occult, and Purification; Status and Session Status are available only through the header Status service.

The active tray button receives the active visual treatment and exposes its expanded state through `aria-expanded`. Inactive buttons report `aria-expanded="false"`. **OPTIONS** opens the shared service pane like the other tray buttons. Its five tabs appear inside the window and switch the content area in place; selecting a tab does not close the pane.

The active service is held in Interface state as `activeService`. The panel renderer reads that value and routes the selected service to its existing content renderer. When no service is active, the pane is hidden and its content container is cleared.

The public `setPanel()` interface entry point accepts both the service names and the remaining sidebar panel names. `STATUS` opens the header Status service, while `SESSION` remains a compatibility alias that opens Status with its Session Status sub-menu expanded. Neither Status nor Session Status appears in the sidebar. The remaining sidebar panels are Abilities, Dog, Occult, and Purification.

## 4. Shared display pane

The display pane is centered below the header tray. It has:

- A service heading that updates to the selected service name.
- A close control in the heading.
- One content region into which the selected service renderer is mounted.
- A content region that retains its own vertical scrolling when service content exceeds the available pane height.

The pane is capped at 760 CSS pixels wide on larger screens and retains its existing height limit and clipped outer frame. On narrow screens it uses nearly the full available width.

## 5. Service contents

### 5.1 Inventory

Inventory displays the items currently carried by the Player.

Its existing controls remain available:

- Search by item name, category, description, and item details.
- Category tabs generated from the categories currently represented in inventory.
- Sort by **Name**, **Type**, or **Quantity**.
- A compact icon grid with separate cells and quantity badges on stackable item icons.
- Click-to-select item cards with one contextual submenu anchored beside the selected item.
- Item descriptions and available actions remain visible while the submenu is open, independent of pointer position.
- Clicking the selected item again or clicking elsewhere dismisses the submenu; selecting another item switches the submenu to that item.
- Item actions continue through the existing inventory command flow.

Gold remains an item in the grid with its own coin icon; Gold/Currency is excluded from the category-tab strip.

Inventory search text, selected category, sort choice, and selected Spellbook state remain in Interface state. Re-rendering the pane does not create a separate inventory data store.

During a talker's item-request interaction, the same Inventory renderer can enter its existing request mode. In that case it identifies the requested item, provides the return-to-talk control, and exposes the exact requested item or Gold interaction as appropriate. This is a contextual Inventory mode, not a second Inventory service.

### 5.2 Merchant

Merchant reuses the existing storefront renderer.

The normal Merchant view contains:

- Xanadu Exchange heading and available Gold balance.
- Product search.
- **All**, **Spellbooks**, and **Charms** category filters.
- Catalogue result count.
- The compact item icon grid.
- Click-selected product context menus containing product details, payment information, and the available purchase action.

Spellbook offers retain their session-assigned rarity and Gold price. Configured Spellbook purchases use the existing `merchant.buy.<spellbookId>` command path. Charm entries remain unavailable for purchase while their Tarot cost and purchase rules are undefined.

**Old Hag shop mode:** When the active talk encounter is the Old Hag (`yamauba`) and her shop mode is active, the Merchant renderer displays the Old Hag's accessory offers instead of the general catalogue. The five current offers are Head / Face, Ring, Earring, Brooch, and Amulet. They retain the existing accessory purchase commands and **RETURN TO TALK** action. This is a contextual mode of the Merchant service, not a sixth tray button or a separate panel.

**Obelisk Talk mode:** When the active Talk encounter is the Obelisk, the same Merchant pane renders its four commands: Craft, Fuse, Distill, and Transmog. Craft/Fuse are Gold transactions; Distill selects a Tarot from Inventory; Transmog selects a physical Spellbook + Tarot pair. The panel is contextual to the Obelisk Talk NPC and does not add a new header tray button or Merchant catalogue product. Failed Transmog closes the Talk encounter while CORE relocates the Obelisk.

### 5.3 Status and Session Status

Status presents the Player and Dog vitals, effective Player stats, active conditions, and equipment summary. A compact icon button at the bottom-left of the Status content expands the Session Status sub-menu in the same pane. The icon toggles the sub-menu open and closed; it does not open a second service window.

The Session Status sub-menu presents the current session record:

| Metric | Meaning |
|---|---|
| Steps | Player movement steps recorded |
| Enemies Killed | Enemies defeated during the session |
| Skills Used | Skills used |
| Spells Learned | Spells learned |
| Spells Cast | Spells cast |
| Chests Opened | Chests opened |

The panel reads the existing `state.data.session` values. It is a session activity summary, not a save/load screen or a settings panel.

### 5.4 Equipment

Equipment displays the Player's accessory loadout and the bonuses currently contributed by equipped accessories.

The slots shown are:

- Head / Face
- Ring 1
- Ring 2
- Earring
- Brooch
- Amulet

For an occupied slot, the panel displays the item name, rarity, assigned STAT and STAT bonus, plus any MAX HP or MAX MP bonus. Each occupied slot has an **UNEQUIP** action.

An Active Equipment Bonuses summary displays the current total contribution to:

- WIT
- SOUL
- HUMANITY
- MIGHT
- MAX HP
- MAX MP

The panel uses the current equipment data and existing equipment command routes. It does not roll new accessory properties or independently calculate a new item when opened.

The Equipment renderer's **OPEN INVENTORY** control opens the header tray's Inventory service in the shared pane. It switches the active service to `BAG`, so the Inventory view is the same service window used by the tray button rather than a legacy sidebar panel.

### 5.5 Options

The **OPTIONS** header button opens the same shared service window used by Inventory, Merchant, Status, and Equipment. Inside that window, five peer tabs switch the content area in place:

- **RETURN TO MAIN MENU** — displays a Yes / No confirmation. Yes resets the complete gameplay session and returns to the Main Menu; No leaves the current run unchanged.
- **AUDIO** — placeholder marked **TBD**. No audio preferences or settings behavior are implied.
- **VISUAL** — placeholder marked **TBD**. No visual preferences or settings behavior are implied.
- **CONTROLS** — displays the technical keyboard and Eye control reference from the Movement Input dossier.
- **RESET RUN** — displays a Yes / No confirmation. Yes resets the current run and its battle/world/session state to the current instance's authored starting position without returning to the Main Menu; No leaves the current run unchanged.

Changing tabs replaces only the Options content; it does not close the service window. The selected tab receives the active visual treatment. The tabs and content use the existing dark panel, antique-gold accent, restrained borders, and terminal-like typography. The two reset actions use the existing CORE command routes; the Interface does not own or duplicate gameplay reset logic.

## 6. Item selection and contextual menus

Inventory, Merchant, and Old Hag use one shared click-to-select interaction model inspired by *Resident Evil* inventory interfaces.

- Item details and actions are hidden while no item is selected.
- Clicking an item opens that item's contextual submenu, anchored beside the selected icon.
- The submenu contains the item's available description, details, payment information, and applicable actions.
- The submenu remains open when the pointer leaves the item; it is not tied to hover or cursor position.
- Clicking the selected item again closes its submenu.
- Clicking another item closes the previous submenu and opens the newly selected item's submenu.
- Clicking elsewhere dismisses the open submenu.
- Only one item submenu can be open at a time.

The submenu is rendered as an interface-root overlay positioned from the selected card's viewport bounds. It opens to the right when space permits and to the left when needed, then clamps vertically and horizontally to the visible viewport. Its position is recalculated when the page scrolls or the viewport is resized. The submenu has its own viewport-bounded height and internal scrolling when its contents exceed the available space. This keeps the submenu visible above the Service Panel's bounded, scrollable content without changing the pane's overflow behavior.

Hover no longer opens, follows, or dismisses item details. Existing item-specific command routes and transaction rules remain unchanged.

## 7. Sidebar relationship

The Service Panel does not replace the entire right sidebar. The sidebar retains only the legacy panels:

- Abilities
- Dog
- Occult
- Purification

Status and its expandable Session Status sub-menu are accessed through the header Service Panel, not the sidebar. The Player and Dog vitals remain in the sidebar's existing vitals area. Inventory, Merchant, Status (including its Session Status sub-menu), Equipment, and Options are available from the header tray.

Selecting a sidebar panel closes the active service pane so the two navigation systems do not remain open as competing content views.

## 8. Implementation map

| Interface element | Implementation |
|---|---|
| Service list and labels | `SERVICE_PANELS`, `SERVICE_PANEL_LABELS` |
| Active service selection | `state.activeService` |
| Header tray markup | `data-service` buttons inside `xan-service-tray`; OPTIONS wraps its direct-entry dropdown |
| Shared pane markup | `data-role="service-pane"` |
| Pane content mounting | `renderServicePane()` |
| Shared content routing | `renderPanelContent(panel, panelName)` |
| Click / close behavior | `handleClick()` |
| Programmatic panel selection | `setPanel()` |
| Selected-item submenu positioning | `positionProductContext()` |

The service content is delegated to the existing renderers:

- `renderBag()`
- `renderMerchant()` / `renderOldHagShop()` / `renderObeliskShop()`
- `renderStatusService()` / `renderStatus()`
- `renderSession()` (nested beneath Status)
- `renderEquipment()`
- `renderOptions()` for the selected Options entry and its confirmation/reference content

The Options tabs and their selected content are rendered inside the shared service pane. The header tray contains only the OPTIONS service button.

## 9. Current boundaries

- The tray and shared pane are implemented in `INTERFACE_AUTHORITY.js`; there is no separate Service Panel authority.
- Inventory, Merchant, Old Hag, Obelisk Talk, and Equipment continue to use their existing state and command paths.
- Session Status is read-only session telemetry.
- Audio and Visual remain TBD placeholders; no settings behavior or persistence is implemented.
- Options is a tabbed service window; its five tabs share one content area and retain the selected tab while the window remains open.
- Return to Main Menu and Reset Run are connected to CORE's existing session lifecycle commands; they are not presentation-only buttons.
- Reset Run preserves the active map/instance and returns to its authored start. Return to Main Menu resets the session and refreshes/reloads into the Main Menu.
- Browser appearance and click-through behavior still require runtime verification.
- Status is a tray service; Session Status is expanded in-place from the bottom-left Status icon. The legacy programmatic `SESSION` panel selection opens Status with the sub-menu expanded.
- Item context menus are click-selected, anchored to the selected item, and rendered as interface-root overlays above the Service Panel's bounded, scrollable content. Hover does not control their visibility. Visual behavior still requires browser/in-game verification.
- No gameplay data schema or save format was changed for the Service Panel.

## 10. Source snapshot

The dossier was prepared against the live `main` source:

| File | Blob SHA |
|---|---|
| `Authorities/08_INTERFACE/INTERFACE_AUTHORITY.js` | Updated in this Options-window pass |

This is a source-level implementation dossier. No browser, visual, or gameplay test was performed while preparing it.


## Exploration Eye

The free-floating Eye remains at its existing HUD position beneath the top Service tray, separate from expandable Service panes and the World Map minimap. The circular Compass background, graduated band, degree marks, ordinal labels, and numeric bearing display have been removed. A single cardinal letter (N, E, S, or W) appears directly beneath the Eye and follows camera heading. The Eye can be dragged for constrained free-look and springs back to its resting screen position on release. Its object-observation tooltip is hidden unless a registered inspectable target is currently under the Eye's center view; it appears with that target's live description and disappears when no target is in view. The Eye is hidden during active Combat/Talk encounters and does not display objectives, destinations, or automatic enemy markers.
