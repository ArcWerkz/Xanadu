# INTERFACE AUTHORITY DOSSIER

## Scope

Interface Authority owns the browser-facing presentation and interaction layer. It presents gameplay data and routes player commands to the relevant gameplay authorities; it does not own gameplay state, combat rules, progression, world movement, or item transactions.

## Map selection preview

The map selector renders its selected map from the same `DUNGEON_BUILDER` parser functions used by runtime map loading. It decodes BMP terrain and edge markers, then parses the matching `.mapdata` or legacy `.objects.json` sidecar to display authored placements, Player start position, and transitions. Dungeon manifest sidecar declarations are honored. The preview is a logical tile view rather than a scaled raw BMP; strict palette and sidecar validation remain shared with runtime loading. Map confirmation and launch behavior are unchanged. Interface Authority version: **1.26.1**.

## Main Menu Help reference

The Main Menu Help is a browsable reference library inspired by the information architecture of Civilization VI's Civilopedia. It uses three levels of navigation:

1. **Major categories** appear as tabs across the top.
2. **Topic entries** for the selected category appear in a navigation index.
3. **The article pane** presents the selected topic's explanation, grouped under short section headings.

The six categories are:

- **Getting Started** — Welcome, Character Select, Beginning a Run.
- **Player** — General Player Abilities, Player Stats, Level Up and Experience, Classes and Disciplines.
- **Combat** — Turn Order, Combat Action Types, Inspect and Guard, Defeat and Retry.
- **Companions** — The Companion Party, Calling and Dismissing Yōma, Doggo, Hunter's Hound, Summoned Charm Yōma.
- **Exploration** — Movement and Encounters, World Maps and Transitions, Talk Encounters.
- **Items & Equipment** — Spellbooks, Yōma Charms, Tarots and Lucky Tarots, Inventory and Equipment.

The reference is available from the Main Menu before a run. Category and topic navigation replace the article in place. The Help screen uses a dedicated expanded menu-panel layout rather than the narrow default Main Menu panel. Category tabs remain in a horizontal strip across the top (with horizontal scrolling when needed); the selected category's entries stay in a vertically scrollable left sidebar; the selected article occupies the independently scrollable main pane. The Help panel and its navigation controls explicitly retain pointer interaction. The two-column sidebar/article structure is retained on narrow screens with compact sizing.

## Doggo recovery controls

- Doggo's Discipline panel exposes **BRACE** as a commanded Companion action. The button is unavailable while Doggo is defeated or Hibernating.
- **AWAKEN** appears in the Onmyōji Purification controls only while Doggo is Hibernating; it is enabled when Doggo has at least 40% maximum HP. During combat it is also exposed in the active Player turn menu.
- Doggo's status panel identifies Hibernation. The Help article explains Brace, Hibernation, Awaken, Hidden Potential, and the absence of automatic victory recovery.

## Content and authority rules

- Help articles explain established player-facing behavior; they do not create or modify gameplay rules.
- Player Stats Help defines additive category scaling: `Final Damage = Base Damage + (Relevant Stat × 0.10)`. The stat categories are WIT for Spells, SOUL for Discipline abilities, HUMANITY for Companion damage, and MIGHT for Player Class Abilities.
- CORE and Skill Execution apply the additive primary-stat contribution in the implemented Player Class Ability, Discipline Ability, and Companion damage routes. WIT remains the assigned stat for Player Spell damage; no currently connected Player Spellbook Spell deals direct damage.
- Gameplay dossiers remain the detailed source of truth for stats, progression, combat, Companions, items, movement, and encounters.
- Shared Player Abilities and Player Stats remain in Help rather than the Character Select lower-right information area.
- Character Select retains the four starting stats inline with the class name and class title, beneath PLAYER CLASS//01.
- During a summoned Charm Yōma's Companion slot, **END TURN** resolves its profile-defined automatic action; there is no **ACT** ability. **GUARD** remains a selectable alternative and consumes that Yōma's slot. Passive traits remain active without manual activation. Inventory exposes **INVOKE** only for Charms whose summoned Yōma profile defines an outside-combat effect; Invoke consumes one durability use.
- During an Onmyōji run, the sidebar exposes two separate tabs: **MYSTIC ARTS** for Dosa's disciplines and **DOG'S DISCIPLINE** for Dog's Tarot Skills. Dog's tab contains the existing Fuse Tarots interface and the Transfer Spellbook slot. Transfer is visibly locked before Form 13; at Form 13, Spellbooks can be dragged from Inventory into the slot, with Condition selection and Yes/No replacement confirmation when required.
- The former standalone Fuse Tarots sidebar entry now routes to Dog's Discipline for compatibility; fusion behavior and layout are unchanged. The Inventory Spellbook context menu no longer exposes a separate Transfer command; the Dog's Discipline drop slot is the sole interface entry point.
- Inspecting a closed locked door displays its existing description in a Yes/No prompt. Yes opens Inventory restricted to KEY items, each with a **USE KEY** action; No is handled by CORE and turns the Player away from the door. The Interface does not validate key compatibility or unlock doors itself. A successful matching-key unlock consumes and destroys the selected key; wrong keys remain in Inventory.
- Article text is escaped before insertion into the Help article pane.
- Interface Authority version: **1.25.27**. The key-only door inventory also classifies legacy key records by canonical key name even when their category/type metadata is incomplete.

## Verification

Source-level JavaScript syntax validation and interaction-path checks passed for the Onmyōji tabs, Form 13 Spellbook Transfer, and locked-door prompt/key selection flow. The locked-door checks cover both-side door metadata, KEY-only Inventory, matching-key validation, reusable keys, explicit door opening, wrong-key rejection, and No turning the Player away. Browser visual/interaction testing and in-game testing have not been performed.


## Compass and Eye — planned HUD contract (not implemented)

The planned Compass sits beneath the Service Panel at the top of the HUD. The Compass is the Eye's nesting place: the Eye rests in a central socket, with a symmetrical graduated band extending around it. The band tracks cardinal and ordinal directions and carries degree tick marks so the bearing can be read between the named directions. It reflects camera look direction, not Player movement facing.

Grabbing the Eye pulls it out of its socket and enables constrained free-look. The current proposal is 45 degrees vertically in either direction and 30 degrees horizontally to either side; these limits are provisional. On release, the Eye springs back to the center socket and the camera recenters on the Player's forward view.

The Eye's live observation tooltip describes the object currently under its view when that object is within three tiles. It updates as the view moves between observable objects and does not write observations to the Event Log. The Eye is unavailable during Combat. It is a separate exploration instrument, not a replacement for the existing Inspect command or the existing World Map minimap.

The Compass is not an objective-navigation HUD. Xanadu has no objective, quest, or destination markers and no automatic enemy radar/tracking. Skyrim is used only as a reference for compass orientation and spatial presentation; objective guidance and hostile-tracking conventions are explicitly excluded. The policy for any other location/discovery markers remains unspecified and must not be inferred from Skyrim. This is a design record only; no Compass/Eye UI or runtime behavior is currently implemented.


## Compass and Eye runtime — Interface Authority 1.26.0

The HUD displays a circular graduated Compass beneath the top Service tray. Its band carries 72 degree graduations, stronger cardinal marks, and eight cardinal/ordinal labels. The dial rotates against a fixed top bearing to show camera heading, including the Eye's temporary look offset; the numeric bearing updates continuously.

The Eye occupies the center socket. Pointer-dragging pulls it out and changes camera yaw within ±30 degrees and pitch within ±45 degrees. Releasing or cancelling the pointer returns the Eye to the socket with a spring-like UI transition while World Instance eases the camera back to Player-forward over 260 ms. Movement and turning remain locked until that return completes.

A live tooltip below the Compass displays the first registered object intersected by the camera's center ray within three tiles, respecting line of sight. It currently observes torches, loot chests, and locked doors. Tooltip updates are local UI text only and do not append to the Event Log. The Compass/Eye is hidden whenever a battle phase is active (including Talk encounters) and while the Main Menu is displayed. Interface Authority requires World Authority and does not own camera or object-observation logic.

The Compass provides orientation only: no objective, quest, destination, or automatic enemy markers/radar. The World Map minimap remains separate. Existing Inspect remains unchanged.
