# INTERFACE AUTHORITY DOSSIER

## Scope

Interface Authority owns the browser-facing presentation and interaction layer. It presents gameplay data and routes player commands to the relevant gameplay authorities; it does not own gameplay state, combat rules, progression, world movement, or item transactions.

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

The reference is available from the Main Menu before a run. Category and topic navigation replace the article in place. On narrow screens, the topic index moves above the article pane.

## Content and authority rules

- Help articles explain established player-facing behavior; they do not create or modify gameplay rules.
- Gameplay dossiers remain the detailed source of truth for stats, progression, combat, Companions, items, movement, and encounters.
- Shared Player Abilities and Player Stats remain in Help rather than the Character Select lower-right information area.
- Character Select retains the four starting stats inline with the class name and class title, beneath PLAYER CLASS//01.
- Article text is escaped before insertion into the Help article pane.
- Interface Authority version: **1.25.17**.

## Verification

Source-level JavaScript syntax validation passed with module import/export syntax removed for the parser check. Browser visual/interaction testing and in-game testing have not been performed.
