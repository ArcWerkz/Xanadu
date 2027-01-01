# Infinite Dungeon Algorithm
## A practical authoring method for Xanadu's multi-floor dungeons

**Document location:** repository root  
**Authoring branch:** `Designer/map-suite`  
**Primary authoring tool:** `Authorities/03_GEOMETRY/DUNGEON_MAP_DESIGNER.html`  
**Published format:** one `.xmap` archive per dungeon  
**Current archive limit:** 1–32 floors

---

## 1. What this algorithm does

This document describes a repeatable way to plan and build a dungeon that feels extensive, varied, and connected while using the tools Xanadu already has.

For now, “infinite” describes the *design method*: a dungeon can be planned as a long sequence of themed floors, with a repeatable structure that can be extended in later editions. The current XMAP format stores a finite dungeon. One archive can contain **up to 32 authored floors**. It does not create new floors during play.

The method is deliberately practical:

1. Plan the dungeon's progression before drawing.
2. Give every floor a purpose and a recognizable theme.
3. Draw the floors in the Dungeon Map Designer.
4. Place the route, encounters, treasure, and secrets.
5. Connect floors with transitions.
6. validate the complete archive.
7. Export and publish one XMAP file.

The algorithm is a design and quality-control process, not a new executable generator. The existing Designer, Dungeon Builder, XMAP parser, Geometry Authority, and World Instance remain the authorities for authoring and gameplay.

## 2. The tools and what each one does

| Tool or file | Use |
|---|---|
| `Authorities/03_GEOMETRY/DUNGEON_MAP_DESIGNER.html` | Draw and edit every floor; place terrain, walls, objects, room markers, and transitions. |
| `Authorities/03_GEOMETRY/DUNGEON_BUILDER.js` | Parses map data, checks map structures, validates XMAP data, and checks floor transitions. |
| `Authorities/03_GEOMETRY/GEOMETRY_AUTHORITY.js` | Runtime authority for loading maps and moving between floors. |
| `Authorities/01_WORLD/WORLD_INSTANCE.js` | Builds the actual world from the validated floor data. |
| `Authorities/03_GEOMETRY/MAP_SNAPSHOT_CACHE.js` | Creates or reuses the XMAP's Preview Floor image snapshot in browser IndexedDB. |
| `Authorities/03_GEOMETRY/MAPS/README.md` | Publication and runtime-consumption rules for map archives. |
| `Authorities/03_GEOMETRY/DUNGEON_MAP_DESIGNER_DOSSIER.md` | Detailed Designer controls, behavior, and known verification limits. |

The Designer is where the dungeon is authored. The Builder validates and decodes it. Geometry and World build it for play. The snapshot cache stores a preview image; it is **not** the saved dungeon and it is not a substitute for the XMAP archive.

## 3. Plan the dungeon before opening the Designer

### 3.1 Choose one dungeon identity

Choose a short, unique ID using letters, numbers, underscores, or hyphens. Keep it stable after publication.

Example:

- Dungeon ID: `xanadu_infinite_pleasure_dome`
- Archive: `xanadu_infinite_pleasure_dome.xmap`
- Display name: `Xanadu Infinite: The Pleasure Dome`

The archive filename (without `.xmap`) is the runtime dungeon ID. Do not create a second ID for the same dungeon.

### 3.2 Write a floor plan

Before drawing, make a simple list of floors. Each floor should have:

- A floor number and unique floor ID.
- A short name and a visual theme.
- A gameplay purpose (introduction, exploration, combat, rest, treasure, or climax).
- A rough layout idea.
- A planned entrance and exit.
- A list of important encounters, objects, and rewards.

A useful 32-floor plan can be divided into four chapters of eight floors. Each chapter should introduce a visual variation, raise the pressure, and end with a memorable encounter or change of pace.

Do not make every floor a battle floor. Mix open exploration, narrow corridors, safe spaces, treasure rooms, puzzle-like locked routes, and dedicated battle arenas.

### 3.3 Use a repeatable pacing pattern

A simple starting pattern for each eight-floor chapter is:

| Floor in chapter | Suggested purpose |
|---:|---|
| 1 | Establish the new area and its safe route. |
| 2 | Explore branches and introduce its hazards. |
| 3 | Offer a reward route or optional challenge. |
| 4 | Increase pressure; use a stalker or elite encounter. |
| 5 | Change the environment or introduce a new mechanic. |
| 6 | Provide a difficult battle or guarded treasure. |
| 7 | Build toward the chapter's climax. |
| 8 | Deliver the chapter climax, then lead into the next theme. |

This is a guide, not a rigid rule. Change the rhythm when the story or gameplay needs it. The important thing is to alternate tension and relief.

## 4. Draw each floor in the Dungeon Map Designer

Open `Authorities/03_GEOMETRY/DUNGEON_MAP_DESIGNER.html` on the `Designer/map-suite` branch.

### 4.1 Set up the document

1. Create or open the dungeon document.
2. Set the map dimensions large enough for the intended route, but avoid making every floor unnecessarily large.
3. Open **Settings → FLOORS**.
4. Set the floor count to the number in your plan (up to 32).
5. Select each floor and give it the matching floor map ID using one consistent numbering pattern.
6. Set the shared wall height and any per-floor void settings deliberately.

The Designer's floor-count control accepts whole numbers from 1 through 32. Increasing the count creates new blank floors; it does not automatically design their rooms or populate them.

### 4.2 Build the walkable route first

For each floor:

1. Paint the starting room.
2. Draw the main corridor and the route to the exit.
3. Add side rooms and optional branches.
4. Add loops only when they reconnect meaningfully to the route.
5. Use void cells for deliberate gaps or drops, not as accidental holes.
6. Check that every required room can be reached from the start.

Think of the layout as a simple graph:
- Rooms are the places the player can visit.
- Corridors are the connections between rooms.
- The main route leads to the floor exit.
- Branches lead to optional rewards, secrets, or encounters.
- Loops give the player another way through an area.

**Important:** keep at least one complete, walkable route from the start position to the floor's required exit. Optional branches must not accidentally cut that route.

### 4.3 Give rooms readable purposes

Use the Designer's terrain and room-marker tools to distinguish spaces. The current terrain vocabulary includes ordinary rooms and corridors, start rooms, safe rooms, boss rooms, stalker rooms, battle rooms, water, locked routes, and unlocked routes.

Use a consistent visual language:
- Start rooms should be easy to recognize.
- Safe rooms should feel visibly calmer.
- Battle rooms should have enough clear space for the encounter.
- Boss rooms should feel distinct and should not be confused with ordinary treasure rooms.
- Stalker spaces should create uncertainty without making the required route unreadable.

A room's terrain color is a design aid. It does not, by itself, create every gameplay behavior. Use the appropriate object placements and runtime-supported markers as well.

### 4.4 Add walls, doors, and scenery

Use the relevant Toolbox groups:
- **Walls** for wall profiles and Smart Trace segments.
- **Edge Markings** for locked and unlocked door edges and supported edge markers.
- **Backdrop Paint** for supported scenery anchors.
- **Objects** for props and interactable placements.
- **Room Markers** for special room and encounter markers.

The current object placement format supports types including torches, candles, chests, pillars, old hags, obelisks, boss markers, Stalker spawn and mimic-chest markers, and rusty, silver, and boss keys. Use only the types and placement slots accepted by the Designer and Builder. For example, chests and centered encounter markers use center placements; torches use wall-edge placements.

Place objects where the player can understand and use them. Keep stairs and important routes clear. Do not cover a transition with a chest or a large prop.

### 4.5 Add encounters and rewards

For each floor, decide what the player is likely to encounter and what makes the floor worth exploring.

A useful placement order is:

1. Required route and exit.
2. Required keys, locks, and gates.
3. Main encounters.
4. Optional encounters and Stalker placements.
5. Chests and other rewards.
6. Decorative props, lights, and backdrops.

This order prevents decoration and treasure from obscuring the route logic.

Keep rewards proportional to the difficulty and risk of reaching them. Put the most valuable rewards behind a meaningful challenge, optional route, or secret—not directly on top of the required stairs.

The Designer records placements. Actual enemy behavior and reward outcomes still depend on the gameplay authorities that consume those placements. A marker should not be treated as proof that an enemy or special event is fully implemented; check the relevant runtime behavior before relying on it.

**Battle Map requirement:** a floor with role `battleMap` must contain a `battlePlayer=x|z|direction` record on a Battle Room, Boss Room, or Stalker Room tile. CORE currently chooses the *first* floor with role `battleMap` for its battle handoff. It does not yet select among multiple battle-map floors by encounter category. The selected arrival tile must match the encounter: Boss encounters require `bossRoom`, Stalker encounters require `stalkerRoom`, and ordinary encounters can use `battleRoom` (or a compatible non-Stalker arena). Until the runtime selector is extended, do not assume that multiple `battleMap` floors will be chosen independently for different encounter types.

## 5. Connect the floors

A multi-floor dungeon is only as useful as its connections.

### 5.1 Place stairs

Use the **Transitions** Toolbox group to place UP and DN stairs. Use the red direction handle to set their facing. Paired stairs on adjacent floors keep their facing synchronized when edited through the Designer.

The transition validator expects ordered floors and checks counterpart relationships. It can report generated counterpart records, but authors should still inspect the actual floor connections in the Designer.

For a straightforward 32-floor dungeon, follow the current runtime's floor-index convention:
- Floor 1 (index 0) has an **UP** stair to floor 2.
- Floors 2–31 have a **DOWN** stair to the previous floor and an **UP** stair to the next floor.
- Floor 32 (index 31) has a **DOWN** stair to floor 31.
- Do not place a DOWN stair on floor 1.
- Do not place an UP stair on floor 32.

In the current runtime, UP advances to the next floor index (the game log describes this as descending); DOWN returns to the previous index (the log describes this as ascending). The transition validator uses this same index convention. Pair each stair with the opposite kind on the adjacent floor at the exact same tile coordinates. Use a walkable tile on both floors, keep the two stairs on a floor at different positions, and leave room around each stair for the player to turn and move.

### 5.2 Set destinations only when needed

In **Settings → TRANSITIONS**, select a transition and use the destination fields when the route needs an explicit target:
- **Map:** destination map or dungeon ID.
- **Floor:** destination floor number, starting at 1.
- **Arrival:** optional destination transition ID.

For ordinary connections inside the same dungeon, leave destination fields blank when the Designer/runtime contract treats the transition as an internal floor link. Use explicit destinations for cross-map links or when a specific arrival transition is required.

After editing transitions, inspect the transition list on each floor. Confirm that every stair leads where intended and that there are no orphaned or reversed connections.

## 6. Design the Preview Floor

Every newly exported XMAP must contain **exactly one Preview Floor**. It must also contain a Preview Player marker with a valid walkable position.

Choose a floor that represents the dungeon well. It is usually the opening floor or a visually distinctive safe viewpoint.

1. Set that floor's role to **Preview Floor** in the floor/document controls.
2. Place its Preview Player marker on a walkable tile.
3. Set the marker's facing so the snapshot shows a useful view.
4. Render the temporary preview.
5. Check that the image shows the intended environment and does not point into a wall, void, or empty corner.

The preview snapshot is used by the map selector. It is not the player's saved position and does not replace the floor's gameplay start position.

## 7. Validate before export

Use this checklist for every floor and then for the complete dungeon.

### Per-floor checks

- [ ] The floor has a unique, correctly numbered ID.
- [ ] The main route is walkable from start to exit.
- [ ] Optional branches reconnect or terminate intentionally.
- [ ] No required room is isolated.
- [ ] No stairs, keys, chests, or important objects are blocked by scenery.
- [ ] Doors and locked edges are placed on the intended grid edges.
- [ ] Objects use supported types, slots, and directions.
- [ ] Battle spaces have enough clear room for their encounter.
- [ ] The floor's theme is visually distinct from adjacent floors.
- [ ] The floor's transitions point to the intended neighbors.

### Whole-dungeon checks

- [ ] There are between 1 and 32 floors.
- [ ] Floor records are in the intended order.
- [ ] Every floor ID is unique.
- [ ] Exactly one floor is designated as Preview Floor.
- [ ] The Preview Floor has a valid Preview Player position.
- [ ] The top floor has no DN stair.
- [ ] The bottom floor has no UP stair.
- [ ] Every required connection has a valid counterpart or destination.
- [ ] Cross-map destinations use the correct map and floor IDs.
- [ ] The dungeon ID matches the intended archive filename.

The XMAP parser requires a valid archive ID, ordered floor records, a supported role for each floor, valid bitmap/mapdata content, and 1–32 floors. It also checks that exactly one Preview Floor is present during export. The Builder applies its map and transition validation to the decoded data.

## 8. Export and publish the XMAP

1. Save the working document.
2. Choose **Export Map · XMAP** to export the complete dungeon—not just the active floor.
3. Keep the resulting single `.xmap` file.
4. Re-open that exported XMAP in the Designer as a round-trip check.
5. Confirm the floor count, floor order, placements, walls, backdrops, and transitions survived.
6. Render the Preview Floor again if necessary.
7. Use the Designer's **Git-commit** action to publish the archive to:
   `Authorities/03_GEOMETRY/MAPS/<dungeon_id>.xmap`
8. Confirm the selected branch is `Designer/map-suite`.

A published dungeon is one XMAP archive. Do not split its floors into separate XMAP files. Do not add a loose BMP, sidecar, manifest, or catalogue entry for a normal XMAP publication. The MAPS README describes the current discovery and publication contract.

## 9. Runtime and cache behavior

When the game loads the Designer map source, CORE discovers the XMAP archive and registers the floors in its normal map ledger. Geometry loads the selected floor through the existing Dungeon Builder and World Instance path.

The Preview Floor snapshot cache:
- Uses browser IndexedDB.
- Identifies a snapshot using the dungeon ID, Preview Floor ID, snapshot version, and a content fingerprint.
- Reuses a matching cached preview or renders a new one.
- Stores the preview image, not the full dungeon archive.

The authoritative saved dungeon remains the published `.xmap` file. Keep that file in source control. Do not rely on browser cache as the only copy of a dungeon.

For pre-promotion testing, use the Performance runtime with `Designer/map-suite` as its map source. The Designer branch owns the map archive; the Performance branch consumes it. Do not edit the same authored archive independently in both branches.

## 10. How to make a 32-floor dungeon manageable

Use a simple production structure:

- **One planning sheet:** names, themes, purposes, exits, encounters, and rewards for all 32 floors.
- **Four chapters:** group floors 1–8, 9–16, 17–24, and 25–32.
- **One floor at a time:** finish and inspect a floor before moving to the next.
- **One connection pass:** after the layouts are stable, walk through the entire floor sequence and verify every transition.
- **One final archive:** export the complete dungeon as one XMAP and re-open it.
- **One published source:** commit the final archive to the Designer MAPS directory.

For the first pass, prioritize a complete, navigable dungeon over decoration. Once the full route works, add optional rooms, secrets, encounter variety, scenery, and lighting.

## 11. Current limits and things not to assume

- **32 floors is the current XMAP archive limit.** The parser and encoder accept 1–32 ordered floors. A single archive cannot currently contain floor 33.
- **The Designer creates blank floors when the floor count is increased.** It does not automatically generate a complete dungeon layout.
- **The generator metadata in the Pleasure Dome example is a design contract, not a running procedural generator.** It does not create new floors during gameplay.
- **The snapshot cache stores Preview Floor images.** It is not a general dungeon save system and does not prove that every floor has been visited or persisted as gameplay state.
- **A placed marker is not a guarantee of a finished gameplay feature.** Enemy spawning, loot, traps, and interactions must be supported by the runtime authorities.
- **Battle Map selection is currently limited.** CORE selects the first `battleMap` floor and requires its Battle Player marker to match the encounter's terrain category. Multiple battle-map floors are not yet selected by encounter type; Boss and Stalker encounters may fail if the first arena has the wrong room terrain.
- **Export validation is not the same as a complete play test.** Re-open the archive, inspect each floor, and test actual gameplay traversal in the running game.

## 12. Reference implementation

The first eight-floor archive created with this process is:

`Authorities/03_GEOMETRY/MAPS/xanadu-infinite-pleasure-dome.xmap`

It demonstrates:
- A single XMAP containing multiple ordered floors.
- Different floor roles and environmental themes.
- Dungeon, battle, and preview-floor layouts.
- Authored object placements and map transitions.
- Generator metadata describing how the design could be extended.

It is a useful starting example, not a claim that the current game performs infinite procedural generation.

---

## Quick production checklist

1. Plan 1–32 floors and give each one a purpose.
2. Set the floor count in **Settings → FLOORS**.
3. Draw the main route, then branches and rooms.
4. Add doors, keys, encounters, chests, and scenery.
5. Connect adjacent floors with UP/DN transitions.
6. Designate exactly one Preview Floor and place its Preview Player.
7. Check every floor and every transition.
8. Export one XMAP and re-open it.
9. Commit it to `Authorities/03_GEOMETRY/MAPS/` on `Designer/map-suite`.
10. Test the published archive through the Performance runtime using the Designer map source.
