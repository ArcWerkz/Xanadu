## 2027-01-01 — Validate explicit room bounds

- Dungeon Builder 1.7.19 now rejects a non-array `roomBounds` collection.
- Authored room bounds remain inclusive, in-bounds rectangles of at least 2×2 cells and may not overlap. When decoded terrain is available, every cell in each bound must be `room`, `startRoom`, or `safeRoom`.
- The existing mapdata parser already accepts additive `roomBounds=x1|z1|x2|z2` records and returns normalized bounds to CORE. Maps without bounds remain compatible and use automatic connected-room detection.
- Source-level cross-file consistency checks only. Browser import, XMAP round-trip fixtures, and in-game room-identity behavior remain unverified.

## 2026-12-30 — Make optional backdrop loading non-blocking

- Missing or non-array sidecar backdrop data falls back to an empty collection. Invalid and duplicate backdrop records are skipped; unknown preset geometry resolves to null.
- World Instance skips malformed optional backdrop records with a warning instead of throwing, preserving map loading and all valid backdrop rendering.
- Existing backdrop editing tools, persisted records, and valid preset visuals are retained. Browser runtime tests remain outstanding; no Authority version changed.

## 2026-12-30 — Fix backdrop sidecar validator scope error

- Fixed `validateLocalSidecar()` referencing undeclared `backdropItems`. The validator now reads `data.backdrops` locally and defaults an absent field to an empty collection.
- Valid backdrop records retain preset-derived geometry and are validated for supported presets, bounds, numeric ranges, and duplicate tiles.
- This removes the accidental dependency on backdrop usage for ordinary BMP/JSON sidecar imports while preserving backdrop support.
- Source-level verification only; browser import and XMAP round-trip tests remain outstanding. No Authority version changed.

## 2026-12-30 — Align Designer modules and restore XMAP backdrops

- Updated the Designer's runtime World Instance and Map Snapshot Cache dynamic imports to resolve sibling modules from the published Designer directory rather than fixed historical commits. This prevents the Designer from mixing current parser/editor code with stale runtime implementations.
- Fixed XMAP floor reconstruction to retain parsed backdrop records. Backdrop records were serialized and parsed correctly but dropped from the decoded floor object; BMP plus sidecar loading already retained them.
- Fixed Temporary Preview map-data construction to pass active-floor backdrops to World Instance, matching the existing Map-Map Viewfinder behavior.
- Optional/unknown backdrop geometry remains nullable and warning-only; malformed coordinates and duplicate backdrop tiles remain validation errors.
- Source inspection only; browser module loading, rendering, and XMAP round-trip tests remain outstanding.

## 2026-12-29 — Move deceptive state editing into object properties

- Replaced the Falsifier-labelled property section with object-owned state controls in the Properties panel. Selection mode now targets placed props/room markers, backdrop anchors, Player Position / Battle Player / Preview Player markers, transitions, door-edge runs, and wall profiles/segments.
- Added manual False Door candle linking and `all` / `sequence` selection. Candle links are serialized in mapdata as `candleRequirement` records and parsed into the Builder's existing deception records.

- In Sequence mode, the order in which the designer checks candles is the required activation order; the Properties panel displays the assigned sequence numbers. Uncheck and recheck a candle to reposition it in the sequence. In `all` mode, order is irrelevant.
- Selection movement and erasure now include door edges and wall profiles/segments; linked deception records move/delete with their owning geometry.
- Dungeon Builder remains **1.7.15**. Browser selection, movement, erasure, and XMAP round-trip tests were not run.

## 2026-12-29 — Render False Wall state in Designer

- Added a visible canvas highlight for False Wall wall profiles and Smart Trace segments using the existing wall rendering primitives.
- No map-data or Authority version change. Browser visual testing was not performed.

## 2026-12-29 — Add authored False Door candle requirements

- Dungeon Builder advanced from **1.7.14** to **1.7.15**.
- False Door records may own an explicit ordered candle-target list and `all` or `sequence` mode. The parser validates target existence, duplicate references, and one-door-per-candle ownership.
- CORE now consumes authored links rather than proximity/random association. Sequence mode resets and relights every linked candle on out-of-order activation; all mode accepts any order.
- The Designer authoring UI and serialization path have not yet been updated to expose or preserve these new fields. No browser/gameplay test was run.

## 2026-12-29 — Add World candle relight foundation

- World Instance advanced from **1.7.49** to **1.7.50** with `relightCandle(id)`, restoring the visible flame and light of an extinguished candle.
- World Authority advanced from **1.16.4** to **1.16.5** and exposes the operation through the public API, publishing persistence when the state changes.
- This prepares the World layer for the agreed sequence-reset behavior. Explicit Designer-authored candle links, sequence evaluation/reset, and the object-owned authoring UI are not implemented by this pass.
- Source inspection only; no browser or gameplay test was run.
## 2026-12-29 — Pass bitmap edges into deceptive-door validation

- Dungeon Builder advanced from **1.7.13** to **1.7.14**.
- Corrected the XMAP mapdata parsing path so the edge collection decoded from the floor bitmap is passed through `parseMapDataText()` into `parseMapObjectData()`.
- Deceptive-door validation now uses the supplied `mapEdges` collection for the target edge and its contiguous run instead of referencing an undeclared `edges` variable.
- The optional parser argument defaults to an empty array for callers that omit edge data; XMAP parsing explicitly supplies the decoded bitmap edges. Existing door-state validation rules are unchanged.
- Source inspection only; browser startup and affected XMAP loading remain unverified.

## 2026-12-29 — Add detachable Map-Map preview windows

- Renamed the Designer page and application header to **Xanadu — Map Authoring Suite**.
- Added POPOUT / DOCK controls to the Room View / Viewfinder, Prop Browser, Structure Editor, and Object Lighting / Ambient panes. Each can become a movable, resizable in-app window while retaining its original controls and renderer.
- Docking and applet close restore the original grid. No separate browser/OS windows, duplicate renderers, map-format changes, dependency changes, or runtime Authority changes were introduced.
- Updated the Map-Map dossier, Designer dossier, Geometry authority, and Maps README. Browser drag/resize and WebGL interaction remain unverified.

## 2026-12-29 — Add branch selection to Map Designer Git commits

- Created `Designer/map-suite` from `Performance/garbage-collection` for the Map Authoring Suite.
- Replaced the Git-commit action's hardcoded destination branch with a live branch list fetched from the GitHub repository API after the user supplies a fine-grained Contents token.
- Added an explicit YES / NO confirmation dialog showing the selected branch and exact `Authorities/03_GEOMETRY/MAPS/<id>.xmap` destination. Existing-file SHA lookup and create/update behavior are preserved; cancellation writes nothing.
- Updated the Dungeon Map Designer dossier, Geometry authority, and Maps README. No map schema, runtime Authority, or dependency version changed.
- Source inspection confirms branch enumeration and consistent use of the selected branch for destination lookup and upload. Authenticated network and browser interaction tests remain outstanding.

## 2026-12-29 — Add blocked, magically sealed, and lockpickable door segment rules

- Dungeon Builder advanced to **1.7.13**. Falsifier door validation now checks the contiguous edge run and its color: Blocked Door requires 1 or 3 red segments; Magically Sealed Door requires 1 or 3 green segments; False Door and Booby Trapped Door require exactly 2 red or green segments.
- Added Blocked Door to the Designer's Falsifier selector and mapdata/XMAP sidecar parsing.
- World Instance advanced to **1.7.46**. Blocked doors expose a dedicated observation target and reject key unlock, opening, dispel, damage, demolition, and persistent unlock/open restoration.
- CORE logs the exact interaction response: “The door won't budge.”
- Source-level changes only; browser interaction and runtime gameplay verification remain outstanding.

# 2026-12-29 — Give Stalkers a dedicated Battle Map room type

- Dungeon Builder advanced to **1.7.7**.
- Renamed the dark-grey terrain to the dedicated `stalkerRoom` type (`#404040`), parallel to `bossRoom` and `battleRoom`. It is a distinct Stalker Room terrain, not a dark-grey variant of the standard Battle Room.
- Updated BMP palette import, XMAP/mapdata validation, Battle Player placement, Battle Floor presets, and Free Draw tooling to use `stalkerRoom`. Legacy `battleRoomDark` mapdata is normalized on load.
- Stalker Room terrain is restricted to Battle Map floors and participates in the same contiguous-room footprint/capacity rules as other Battle Map room types. CORE enforces Stalker-only encounter eligibility; Boss Yōma remain restricted to red Boss Room terrain.

## 2026-12-28 — Remove separate Stalker Footsteps placement

- Bumped DUNGEON_BUILDER to 1.7.5.
- Removed `stalkerFootstepsMarker` from accepted placement types, centered-marker validation, room validation, and Safe Room exclusion.
- The existing `stalkerSpawnMarker` is now the sole authoring marker and drives the footprint presentation through CORE.
- Confirmed the existing `stalkerSpawnMarker` remains the sole supported Stalker room marker; no test-map placement is required.

## 2026-12-28 — Add Stalker Footsteps map placement

- Bumped DUNGEON_BUILDER to 1.7.4.
- Added `stalkerFootstepsMarker` to the accepted centered room marker types.
- Included the new marker in ordinary room terrain validation and Obelisk Safe Room exclusion.
- Existing placement serialization and all other map placement types remain unchanged.

## 2026-12-27 — Unified rotational handles for directional placements

- Extended the Designer's shared red-arrow handle to selected wall-mounted Torches and Pillars. Torches rotate across cardinal edges; Pillars rotate across cardinal edges or diagonal corners according to their mounting slot. Double-click rotation remains available.
- Fixed Preview Player facing-handle drag dispatch, which previously referenced an undefined variable. Scoped pointer-up and pointer-cancel cleanup to the pointer that initiated the active drag.
- Preserved Player Position, Battle Player, Preview Player, and UP/DN stair facing controls; paired stairs continue to share facing. Area Portal Pairs remain omnidirectional, and centered props/room markers remain non-rotatable.
- Rotation continues to use existing placement slot/direction and marker/transition facing fields. No map-data schema migration, Dungeon Builder, or World Instance source change was required. Dungeon Builder remains **1.7.3**.
- Both Designer inline scripts passed JavaScript syntax parsing; static orientation and pointer-ownership checks passed. No live browser Designer interaction test was performed.

## 2026-12-27 — Falsifier deceptive-state serialization

- Dungeon Map Designer adds the one-tile black open-square Falsifier Tool, state dropdown, candle placement, and False Door / False Candle preview outlines.
- XMAP mapdata now carries additive deception=target|state records; JSON object sidecars may carry a deceptions array. Supported states: False Wall, False Door, False Candle, Booby Trapped Chest, Booby Trapped Door, and Magically Sealed Door.
- Dungeon Builder validates each state against its base placement, wall profile, or in-bounds door-edge target and returns normalized deceptions on the decoded floor. XMAP archive version is unchanged.
- Dungeon Builder advanced to **1.7.2**. Static syntax and parser round-trip checks passed; no live browser Designer session was run.

## 2026-12-27 — Authored Preview Floor and temporary Designer render

- Added the `previewFloor` role to the Dungeon Map Designer. An exported XMAP must contain exactly one Preview Floor and exactly one `previewPlayer=x|z|direction` marker on walkable terrain; the Preview Player is distinct from the ordinary Player start and carries the camera's cardinal facing.
- Added the cyan Preview Player marker tool, on-map facing handle, clockwise rotation control, Shift+R shortcut, and clear control. The marker persists through floor switching, undo/history, mapdata serialization, and XMAP import/export.
- Added a temporary Designer Preview pane that renders the current Preview Floor through an isolated preview-only World Instance. Re-rendering reads current editor state; closing the pane shuts down the renderer and revokes the temporary image URL. This workflow does not write to IndexedDB or the XMAP archive.
- Runtime XMAP snapshot generation now processes one designated Preview Floor per archive, renders its authored floor geometry and placements, attaches generated Boss Yōma model clones at Boss Markers, and uses the Preview Player tile/facing as the camera pose. Persistent IndexedDB caching and the Main Menu lookup by XMAP dungeon ID remain in place; cache version advanced to 1.1.0.
- Dungeon Builder now parses and validates Preview Floor roles, Preview Player records, walkable placement, and one-per-XMAP cardinality. Dungeon Builder advanced to 1.7.1; World Instance advanced to 1.7.12.
- Static source review only. Browser Designer rendering, WebGL Boss model cloning, runtime cache regeneration, and Main Menu display still require live browser/in-game verification.

## 2026-12-27 — Runtime-generated XMAP room snapshots

- Added an isolated World Instance preview mode that builds decoded XMAP floor geometry without moving the live Player camera, registering global input/resize listeners, or starting the exploration render loop.
- Added MAP_SNAPSHOT_CACHE.js: game startup processes every floor in every discovered XMAP archive, selects the largest connected room, positions a first-person camera inside it, and stores a 960×540 WebP snapshot in IndexedDB.
- Cache identity includes map content and snapshot version. Matching snapshots are reused; content/version changes regenerate the image. Obsolete snapshots for a floor are removed before a refresh attempt, so a failed regeneration cannot leave the selector showing an outdated image.
- The map selector displays cached XMAP snapshots. Legacy BMP/sidecar previews continue to use the existing decoded 2D renderer unchanged.
- Static source review only. Browser WebGL rendering, IndexedDB persistence across reloads, cache invalidation, and map-selector visual behavior still require live browser verification.

## 2026-12-26 — ZIP-based, automatically discovered XMAP

- Replaced the proprietary XMAP DEFLATE container with a standard ZIP archive containing `dungeon.json`. The payload retains the dungeon identity, ordered floor IDs, terrain BMP data, and complete per-floor mapdata.
- Dungeon Map Designer now exports exactly one `.xmap` file. It no longer requires a companion manifest or loose floor files.
- CORE discovers `.xmap` files from the MAPS repository directory through the GitHub Contents API, validates each archive, and registers its floors automatically without catalogue edits.
- CORE loads the selected floor directly from its archive. Geometry Authority loads the same archive as a dungeon bundle for floor transitions and stair-pair validation; legacy BMP and manifest paths remain available.
- Verification: JavaScript syntax checks passed for CORE, Geometry Authority, Dungeon Builder, and the Designer inline script. ZIP writer/reader round-trip passed, including CRC validation. Full browser download and in-game transition testing remain outstanding.

## 2026-12-26 — Versioned XMAP dungeon archive

- Added the version 1 `.xmap` single-file archive: a DEFLATE-compressed container preserving every floor's BMP terrain and complete `XANADU_MAPDATA_V1` data.
- Extended `.dungeon` manifests with an optional `xmap=<dungeon-id>.xmap` reference. Archive identity, floor count, floor order, and floor records are validated before use.
- Added XMAP encode/decode APIs to Dungeon Builder and archive loading to Geometry Authority.
- Updated CORE map registration so XMAP-backed floor IDs can be selected and loaded without separate BMP or sidecar requests. Catalogue entries use `sidecarFormat: "xmap"` and retain their dungeon ID.
- Updated the Dungeon Map Designer to import `.xmap` directly or a matching `.dungeon` + `.xmap` pair, and to export the archive plus manifest.
- Kept legacy BMP + `.mapdata` and `.objects.json` loading intact. Designer export continues to provide legacy BMP, sidecar, and legacy-manifest files for migration.
- Builder, Geometry Authority, CORE, and map catalogue documentation updated. Builder, Geometry, CORE, and designer JavaScript syntax checks passed; legacy and XMAP manifest parser checks passed. Full browser compression/decompression and in-game runtime tests remain outstanding.
## 2026-12-26 — Authored top-down wall profiles

- Added an independent wall layer to the Dungeon Map Designer, separate from BMP floor terrain and edge markings.
- Added four top-down profiles: slash, backslash, left bracket, and right bracket; 1×1, 3×3, and 5×5 paint brushes; and drag-to-subtract for one wall segment per tile.
- Preserved authored walls through undo, floor changes, resizing, JSON sidecars, and mapdata sidecars. Existing sidecars without wall records remain valid.
- Dungeon Builder validates wall profile names, bounds, and duplicate tile entries, then emits profile-wall descriptors. Architecture builds the corresponding wall segments using the existing runtime wallHeight and wallThickness settings.
- Black terrain and void/fall/death semantics are unchanged and remain deferred for separate parameter design.
- Dungeon Builder advanced to 1.5.4, Architecture to 1.0.1, and Geometry Authority to 1.6.1.
- Source-level verification only; browser visual and in-game geometry tests remain outstanding.

## 2026-12-26 — On-map directional facing handles

- Replaced the Transitions sidebar Facing dropdown with shared on-map red-arrow handles: Player Position's arrow is always visible while authored, and a selected UP/DN stair displays its arrow.
- The arrow is click-dragged and snaps to the four cardinal directions. Its visible glyph stays within the stair tile; the larger hit area is interaction-only.
- Facing edits change only the existing transition `facing` field. Tile coordinates, paired endpoint coordinates, and object transforms are untouched. The generated or authored stair counterpart on the adjacent floor receives the same facing.
- New stairs default to North. Area Portal Pairs remain omnidirectional and do not show a facing handle because either endpoint activates from any approach direction.
- Updated the Geometry dossier, Map catalogue authoring workflow, and root terminology/linkback index. Existing JSON and mapdata formats remain unchanged.
- JavaScript syntax validation passed. Browser visual, pointer interaction, undo, and in-game stair traversal tests were not performed.

## 2026-12-26 — Obelisk map object and Safe Room terrain

- Added light-pink `safeRoom` terrain to the BMP palette and parser (RGB 244, 182, 210 / #F4B6D2).
- Added the centered `obelisk` room marker, rendered as a black upward-facing triangle in the Designer and map-selection preview. It must be placed on Safe Room terrain; only one Obelisk is allowed per floor, and at least one other ordinary room must be available for relocation.
- Updated JSON and mapdata validation to preserve the new placement type and reject an Obelisk on ordinary room terrain.
- Runtime World Instance maps Safe Room tiles to the same material target as the beige Player start room; CORE owns the NPC and encounter behavior.
- Dungeon Builder version: 1.5.3. Static parser and Designer script checks passed; browser and in-game map-authoring tests were not performed.

## 2026-12-25 — Chest accessory loot settings

- Added optional accessory type and rarity properties to centered Chest objects in the Map Designer Properties dock. The settings are preserved across selection, movement, undo, floor changes, JSON sidecars, and extended `.mapdata` export/import; older sidecars remain compatible.
- Extended Dungeon Builder validation and decoding to retain chest loot settings, and passed them through World Instance chest inspection.
- Chest openings now independently have a 20% accessory drop chance in addition to guaranteed Gold and the existing 40% Spellbook roll. A chest with either property explicitly configured guarantees an accessory; any remaining Random property is rolled. Chests with both fields Random use the 20% accessory drop chance. Generated accessories receive a random STAT, inscription, slot bonuses, and rarity bonus data.
- Dungeon Builder version: 1.5.2; World Instance: 1.7.3; Gameplay State: 1.5.6; CORE_ENTRY: 1.9.37. Static source checks only; browser and in-game chest testing remain outstanding.

## 2026-12-24 — Repository-wide documentation audit

- The repository-wide Player/combat source-to-dossier audit did not change Dungeon Builder, map authoring, geometry, or transition behavior.
- No Dungeon Builder implementation or map-format change is implied by this entry. The repository-level summary and combat discrepancy register are maintained in the root `CHANGELOG.md` and combat dossiers.

## 2026-12-24 — Area Transition portal contact behavior

- Reworked Area Transitions as paired portal tiles: either endpoint activates on tile contact from any direction and transports the Player to the opposite endpoint. No facing check or destination assignment is required for a same-map pair.
- Same-map portal travel now performs a direct Player position handoff without rebuilding the World, preserving map-local encounter/manifestation state. Explicit cross-map destination assignments remain supported; stairs retain their facing-sensitive behavior.
- Updated the Designer to show two distinct endpoint markers instead of a connecting line, and revised the tool help, registry description, and MAPS documentation.
- World Authority version: 1.13.0; World Instance version: 1.7.2. Browser and in-game portal traversal tests remain outstanding.

## 2026-12-24 — Stalker Mimic Chest room marker

- Added a distinct **Stalker (Mimic Chest)** room-marker choice alongside the invisible **Stalker Spawn Marker**. Both remain centered room/start-room placements and are preserved by JSON and mapdata parsing/export.
- The mimic variant requests a decorative chest model in the authored room; runtime does not treat it as a normal loot chest.
- Dungeon Builder version: 1.5.1. Static parser/Designer schema review only; browser visual and in-game testing remain outstanding.

## 2026-12-24 — Tile-sized staircases and continuous Stairs Tool stamping

- Resized runtime UP/DN staircases to a 1×1×1 tile volume. Three graduated treads each occupy one-third of the tile run; both models have banisters on both sides. Existing blue UP / green DN colors and passable transition behavior are retained.
- Updated the Designer preview. One stamp creates one tile segment; dragging or clicking an orthogonally adjacent tile extends the run, with a generated counterpart for each segment on the adjacent floor. Non-adjacent stamps begin separate runs.
- World Instance version: 1.6.5. Source-level checks only; browser visual and in-game traversal testing remain outstanding.

## 2026-12-23 — Dungeon key matching and triple-door mapping

- Made Gameplay State resolve carried keys by canonical key type or exact key item name, so existing Inventory records without the newer `keyType` field still match. The HUD key count uses the same recognition.
- Made World Authority require the Gameplay `hasKey()` contract at initialization and explicitly accept only a successful matching-key result. Door widths remain mapped as one = Rusty, two = Silver, three = Boss.
- Updated the Player and Combat dossiers to state the single / double / triple mapping and key persistence. Updated the MAPS README to distinguish the triple/grand Boss Key class.
- Source-level checks only; no browser or in-game movement test was run.

## 2026-12-23 — Unified collapsible map settings sidebar

- Moved Document dimensions/apply, Floors count/selection, and Transitions editing into one sidebar over the map viewport.
- Added independent vertical collapsible sections for DOCUMENT, FLOORS, and TRANSITIONS, plus horizontal slide-in/slide-out behavior for the entire sidebar through the SETTINGS toggle. The close control and Escape also dismiss the sidebar.
- Removed the separate horizontal Properties strip. The map viewport and Import/Export footer remain in place; map data and editing behavior are unchanged.
- Updated the MAPS README. Source-level markup/CSS/JavaScript checks only; no browser visual or interaction test was run.

## 2026-12-23 — Document settings sidebar

- Moved only the map Width, Height, and Apply controls from the Properties strip into a collapsible sidebar over the map viewport.
- Added a DOCUMENT toggle in the status/zoom bar; the sidebar closes with its close control or Escape and does not change the map workspace layout.
- Kept Floors and Transitions in the existing horizontal Properties strip. Map data, editing behavior, validation, undo, and import/export contracts are unchanged.
- Updated the MAPS README. Source-level markup/CSS/JavaScript checks only; no browser visual or interaction test was run.

# Dungeon Builder Changelog

## 2026-12-23 — Responsive workspace without horizontal scrolling

- Reworked the Properties strip into a responsive grid; document, floor, and transition controls wrap within their available width.
- Reworked the Import Map / Export Map footer into responsive groups with wrapping labels and controls. Removed horizontal overflow scrolling from both workspace bands.
- Narrow layouts allow vertical page scrolling while suppressing horizontal page overflow; the map viewport remains constrained and the Toolbox retains its independent vertical scroll.
- Updated the MAPS README. Map data, editing behavior, import/export formats, and runtime contracts are unchanged.
- Source-level CSS and markup checks only; no browser visual or interaction test was run.

## 2026-12-23 — Map Designer horizontal properties and workspace footer

- Moved map dimensions, floor controls, and transition editing into one horizontal Properties strip directly beneath the map status and zoom bar.
- Moved Dungeon manifest, BMP, and sidecar selection plus the First map name and Export Map action into horizontal Import Map / Export Map footer groups inside the workspace.
- Added multi-file selection for placement sidecars so a manifest import can select all referenced per-floor sidecars in one operation.
- Kept the first-map naming rule authoritative: its suffix establishes the floor separator, zero-padding width, and starting number; subsequent BMP, JSON, mapdata, and manifest names are generated and validated from that convention.
- Preserved the BMP, `.objects.json`, `.mapdata`, and `.dungeon` formats, map content, placement data, transition behavior, and runtime parser contracts.
- Updated the MAPS README and Dungeon Builder changelog. Source-level verification only; no browser visual or interaction test was run.

## 2026-12-23 — First-name-driven dungeon packaging

- Added a single **First map name** field to the Designer. The entered basename establishes the dungeon ID and generated floor naming convention.
- Multi-floor export derives every BMP, `.objects.json`, `.mapdata`, and manifest floor reference from that first name. A supplied trailing `-floor-N` or `_floor_N` suffix determines the separator, digit width, and starting number; otherwise the Designer uses `-floor-001` onward.
- Single-floor exports retain the entered basename. Manifest import and the runtime Dungeon Builder parser reject inconsistent floor sequences or bitmap/sidecar basenames that do not match the manifest map IDs.
- Existing mixed `.mapdata` / legacy JSON sidecar support remains intact.
- Source-level syntax and parser checks performed; no browser visual or in-game test was run.

## 2026-12-23 — Existing dungeon test bundle filenames

- Corrected `dungeon-test.dungeon` to reference the existing three-floor `dungeon-test-floor-001` through `dungeon-test-floor-003` BMP and `.mapdata` files.
- Corrected `dungeon-test1.dungeon` to reference its existing two-floor `dungeon-test1-floor-1` and `dungeon-test1-floor-2` BMP and `.objects.json` files.
- Assigned distinct manifest IDs (`dungeon-test` and `dungeon-test1`) to prevent exported dungeon filename collisions.
- Renamed the third Dungeon Test BMP to `dungeon-test-floor-003.bmp` so its basename matches both existing sidecars.
- No map pixels, placements, transitions, or floor content were changed. Source/tree consistency checks only; no browser import or visual test was performed.

Component: `Authorities/03_GEOMETRY/DUNGEON_BUILDER.js`

## 2026-12-23

### Version 1.4.0 — Room markers, key loot, and locked doors

- Expanded the existing `.objects.json` sidecar marker vocabulary with Boss Marker, Stalker Spawn Marker, Rusty Key, Silver Key, and Boss Key. These are tile-centered room or start-room placements; they do not use wall edges.
- Boss and Stalker markers register map-positioned Yōma manifestations. Boss markers select from the existing Boss manifestation roster; Stalker markers select from the existing Stalker manifestation roster.
- Key markers are room loot directives. Each placed key is assigned to one Yōma that spawns in that room; a defeated carrier drops exactly one corresponding key. Multiple key markers queue multiple independent key-bearing Yōma. Room key queues reset with a fresh session.
- Red locked-door edge markers are grouped into consecutive straight runs. One line creates a single door requiring a Rusty Key; two create a double door requiring a Silver Key; three or more create a grand door requiring a Boss Key. The generated door plan records its width, class, required key, and edge segments.
- World Instance constructs a blocking door mesh for each red run. Passage checks the Player's carried keys; the matching key opens the door and remains in Inventory. Inspect gives a vague size hint and warns of a menacing presence beyond, without naming the required key.
- Player Position remains a separate start-position field but now supports north/east/south/west facing. The editor's Rotate Player Position control and R shortcut rotate the chevron; the runtime uses the authored facing.
- Existing BMP V1 terrain/edge encoding and existing sidecars remain compatible. No map binary or existing map placement was rewritten in this pass.

## 2026-12-22

### Version 1.3.3 — Player start room and position

- Added a beige terrain paint (#D8C6A0, BMP RGB 216,198,160) to designate the player start room. It is decoded as walkable map terrain and does not replace existing room, corridor, water, or edge-marker colors.
- Added a dedicated player marker tool. It places one white chevron using the minimap player-indicator shape and styling, centered on the selected map cell and facing north.
- The player start chevron is independent of object placements and is exported as `startPosition` metadata in the existing `.objects.json` sidecar. Repositioning it replaces the previous marker; it can also be erased and restored through Undo.
- The start-position metadata is validated against map dimensions and must point to a beige start-room tile. Existing sidecars without this optional field remain compatible.
- CORE and Geometry loading expose the validated start position with the map data. World Instance uses it as the player's initial tile and facing; maps without an authored marker retain the existing fallback spawn behavior.
- The BMP remains the terrain/edge source; the companion JSON continues to carry authored object placements and now also carries the player start position.

### Version 1.3.2 — Nurikabe wall runs

- Connected yellow wall-Yōma edge markers to the existing `nurikabe` model through Yōma Instance Authority during CORE runtime startup.
- CORE groups markers by wall axis, fixed boundary coordinate, and direction. Duplicate segment positions are ignored; adjacent segments are combined into continuous straight runs.
- Each continuous run creates exactly one Nurikabe instance. A run of two adjacent marked edges creates one Nurikabe spanning two tiles, not two separate entities.
- Gaps split runs. Turns, perpendicular edges, different wall lines, and separately oriented boundaries are not merged into one instance.
- The instance is positioned at the midpoint of its full run, on the authored wall boundary, and rotated to face the map interior.
- Horizontal model scale is derived from run length using the existing model's 1.65-unit base width, so the rendered width spans one world tile per marked edge. Height and depth scale remain unchanged.
- Instance IDs are stable within a map load and include the map ID and run index.
- Wall-Yōma markers are no longer reported as unimplemented placements by Dungeon Builder or World Instance. Door markers remain structural metadata and are not instantiated by this integration.


### Version 1.3.1 — Existing prop instancing

- Added independent object placement tools to Dungeon Map Designer:
  - Torch: orange, edge-mounted.
  - Chest: white, tile-centered.
  - Pillar: beige, edge- or corner-mounted.
  - Old Hag: purple, tile-centered.
- Torches and pillars are stored as separate placements and may share an edge.
- Preserved the existing BMP v1 terrain and door/Yōma edge-marker encoding.
- Designer now exports a companion `.objects.json` file for layered placements.
- Geometry Authority loads the companion file when present; legacy BMP-only maps remain valid.
- Dungeon Builder validates placement coordinates, object types, slots, and directions, then includes object placements in the structural plan.
- CORE startup now loads the map-matched `.objects.json` sidecar and attaches validated placements to the registered `worldMap` asset.
- World Instance consumes chest, torch, and pillar placements through the existing object construction logic. Chest inspection behavior, torch lighting, pillar materials, and pillar material-target registration are retained.
- Edge-mounted pillars use the same in-tile mounting offset as torches, allowing a torch and pillar to share the same authored edge position.
- Editor edge directions (`N/E/S/W`) are normalized to the cardinal direction names expected by the existing runtime placement logic.
- Old Hag placements instantiate the existing `yamauba` model through Yōma Instance Authority at the authored tile center. No separate Hag model or object-spawning system was introduced.
- Door and wall Yōma edge markers remain structural metadata and retain their non-blocking warning; this update concerns the four editor-authored object types only.
- Maps without an object sidecar remain compatible and load with an empty object-placement list.
- Legacy maps without an object sidecar continue using their original room-based chest, torch, and pillar placement.


### Version 1.2.0 — Uncompressed BMP map decoding

- Added `parseMapBitmap(binaryData)` for Windows BMP input.
- Restricted the map interchange format to uncompressed 24-bit BI_RGB BMP.
- Added handling for BMP BGR channel order, four-byte row alignment, and both bottom-up and top-down row orientation.
- Retained the existing exact RGB palette and `(2W+1) × (2H+1)` terrain/edge coordinate layout.
- Added `buildMapPlan(mapData)` to turn decoded terrain into the existing structural plan and preserve edge markers as explicit object-placement descriptors.
- Edge placements suppress inferred wall descriptors at the same tile edge, leaving the marked position available for its corresponding object.
- The browser Designer now exports `dungeon-map.bmp` with no compression, alpha channel, smoothing, or color conversion.

### Map catalogue

- Store authored maps in `Authorities/03_GEOMETRY/MAPS/`.
- Runtime map IDs are filenames without the `.bmp` extension.
- `GEOMETRY_AUTHORITY.loadMap(mapId)` fetches and decodes a map by ID.
- `GEOMETRY_AUTHORITY.buildMap(mapId, options)` builds its structural geometry and returns the decoded map, plan, and placement descriptors.
- Map IDs are restricted to letters, numbers, underscores, and hyphens.

### Current integration boundary

- Terrain is passed into the existing Dungeon Builder and Architecture pipeline.
- Door and wall Yōma edge records are decoded into `plan.placements`. During CORE startup, wall Yōma records are grouped into continuous Nurikabe runs and instantiated through Yōma Instance Authority; door gameplay entities remain outside this integration.
- Existing Architecture and Material Authority texture behavior remains unchanged.
- Normal Core startup queries the live GitHub MAPS folder listing, discovers BMP files with valid map IDs, detects each matching `.objects.json` sidecar, and registers the session `mapLedger` before world startup. It loads the map requested by the `map` launch parameter when present, or selects a discovered map at random when no map is requested. The Map Select menu reads this same ledger, previews the selected BMP, and requires explicit checkbox confirmation before Start Game. `catalogue.json` remains a legacy reference but is no longer the runtime discovery source. Explicit callers may still use the Geometry Authority map-loading/building APIs when they need to load a map independently.

## Designer local map editing

- **Load a local map** in Dungeon Map Designer by selecting its `.bmp` file and, when present, the matching `<map-id>.objects.json` sidecar, then clicking **Load selected files**. The BMP and sidecar filenames must share the same map ID.
- The BMP restores terrain and edge markings. A matching sidecar restores object placements, room markers, keys, and Player Position/facing. The sidecar is optional; loading without one clears those authored placements and start metadata.
- The editor validates the BMP format, dimensions, palette, sidecar format, map dimensions, placement coordinates, room-marker terrain, and Player Position before replacing the current map.
- Corrected BMP extension stripping so valid filenames such as `test-002.bmp` resolve to the map ID `test-002` before validation. Invalid input leaves the current editor map unchanged.
- **Export BMP + JSON sidecar** creates a fresh matching pair using the loaded map ID: `<map-id>.bmp` and `<map-id>.objects.json`. The JSON is regenerated from the current editor state, not copied from the imported sidecar. For a new blank map, the default ID is `dungeon-map`.
- Export downloads both files locally. It does not upload to GitHub or overwrite repository files. Undo snapshots also preserve map dimensions and the loaded map ID, so undoing a local map load restores the previous map and export filename. Add or replace both files in `Authorities/03_GEOMETRY/MAPS/` yourself when ready to publish the edited map.

## USER NOTES

### Using your first exported dungeon map

1. **Export the map.** In Dungeon Map Designer, click **Export uncompressed BMP**. The Designer downloads two files: `dungeon-map.bmp` and `dungeon-map.objects.json`.
2. **Choose its map ID.** Rename the file to the ID you want to request in-game. Use only letters, numbers, underscores, and hyphens. For example: `crypt_001.bmp` has the map ID `crypt_001`.
3. **Add both files to the catalogue.** Rename the BMP to `crypt_001.bmp` and the companion JSON to `crypt_001.objects.json`. Place both in `Authorities/03_GEOMETRY/MAPS/`. The resulting paths should be `Authorities/03_GEOMETRY/MAPS/crypt_001.bmp` and `Authorities/03_GEOMETRY/MAPS/crypt_001.objects.json`.
4. **Commit and publish the map.** Add the BMP to the Xanadu repository on the deployed branch (`main`). Wait for the GitHub Pages deployment to finish before trying to load it from the hosted game.
5. **Request the map by ID.** After Geometry Authority has initialized, the runtime caller can request the map with:
   ```js
   await GEOMETRY_AUTHORITY.loadMap("crypt_001");
   ```
   This fetches and decodes the BMP and returns its map data without building geometry.
6. **Build the map.** To build its terrain and structural geometry through the existing Geometry pipeline, request:
   ```js
   const result = await GEOMETRY_AUTHORITY.buildMap("crypt_001");
   ```
   The result includes the decoded map, structural plan, generated architecture group, and placement descriptors.
7. **Check placements.** Door and wall Yōma edge markings plus object sidecar placements appear in `result.plan.placements`. `result.plan.doors` contains consecutive red-door runs with width, door class, and required key. During CORE startup, consecutive collinear wall-Yōma markers become one Nurikabe per continuous run; room Boss/Stalker markers register manifestations and room key markers assign key loot to Yōma spawns.

### Important checks

- The file must be a Windows BMP, 24-bit, uncompressed BI_RGB.
- Keep the exported dimensions and exact palette colors. Do not resize, recolor, optimize, or resave it through an editor that may alter pixel values.
- The pixel dimensions must be odd and at least 9 × 9; the logical map dimensions are half the pixel dimensions minus the edge/corner encoding.
- Paint the player start room with the beige terrain tool, then place the white Player Position chevron on one of those beige cells. Rotate it with the Rotate Player Position control or the R shortcut; its authored cardinal facing determines the initial camera direction.
- Export both the BMP and the companion JSON sidecar. The beige room is encoded in the BMP; the player start position is encoded in the sidecar.
- The map ID must match the filename exactly, excluding `.bmp`.
- The map must be deployed at the same repository path before the hosted game can fetch it.
- Normal game startup loads the requested `map` ID from the catalogue, or selects a catalogue entry at random when no map parameter is supplied. The selected BMP and matching sidecar are loaded before world startup. The explicit `GEOMETRY_AUTHORITY.loadMap()` and `buildMap()` examples above remain available when a caller needs to load or build a map independently after Geometry Authority initialization.
- A successful Geometry decode/build returns placement descriptors and generated door runs. CORE registers Boss/Stalker manifestations and room key-loot assignments; World Instance builds blocking red-edge doors. Wall-Yōma runs create Nurikabe instances.

### Designer docked workspace UI

- Rebuilt the standalone Dungeon Map Designer as a desktop-first, docked workspace inspired by professional graphics and CAD applications.
- Added a compact application header with grouped editing actions, a persistent left Toolbox for terrain, edge, room-marker, and object tools, a central map viewport, and a right Properties dock for dimensions and local file import/export.
- Kept the existing palette data, canvas painting, snapping, marker placement, undo history, BMP decoder, JSON sidecar validation, and paired export behavior unchanged.
- Replaced the map's independent scroll area with a fitted, centered viewport. The canvas scales down to the available workspace while retaining its pixelated rendering and coordinate mapping.
- Kept the full desktop workspace within the browser viewport to avoid routine page and canvas scrolling. Narrow layouts fall back to a responsive arrangement.
- Source-level verification: embedded script parses; all required control IDs remain present and unique. Browser visual and interaction testing was not performed.

### Designer canvas navigation and dock controls

- Added pointer-centered mouse-wheel zoom, toolbar zoom-in/zoom-out, 100% zoom, and Fit View.
- Added canvas panning with middle mouse or Space + left mouse. Panning is available from the map and empty viewport area; painting remains a left-click/drag action without the pan modifier.
- Added top-bar TOOLS and PROPERTIES toggles to collapse or restore either dock independently and expand the central workspace.
- Canvas painting and placement continue using the transformed canvas bounds, preserving map-cell and edge targeting while zoomed or panned.
- Fit View runs at startup, after viewport resize, after dock changes, after map import or dimension changes, and when undo restores a different map size.
- Source-level verification only; no browser gesture or visual testing was performed.


### Authored Player start-position handoff correction

- Changed the Dungeon Builder sidecar parser to return an explicit data object containing both `placements` and `startPosition`; Player start data is no longer stored as a hidden property on the placements array.
- Updated CORE and Geometry Authority to read the two parsed fields independently and register the authored Player coordinates and cardinal facing directly on their returned map data.
- Added the authored starting position to CORE's world-map startup diagnostic so the loaded coordinates and facing can be checked against the sidecar.
- Preserved the sidecar format: `direction` remains 0 North, 1 East, 2 South, 3 West. World Instance uses that authored direction for the initial camera facing and restores it on a fresh-session reset.
- Source-level verification only; browser and in-game spawn/facing tests were not performed.


### Boss and Stalker skull marker icons

- Replaced the plain color swatches for Boss Marker and Stalker Spawn Marker in the Dungeon Map Designer toolbox with skull glyphs, retaining their distinct red and violet identities.
- Updated map-canvas rendering so placed Boss and Stalker markers display matching skull shapes at their room-cell positions. Other room markers and all placement data remain unchanged.
- The skulls are presentation-only; marker types, coordinates, spawn registration, and sidecar compatibility are unchanged.
- Source-level verification only; no browser visual test was performed.
## 2026-12-23 — Dungeon and transition data contracts

- Advanced Dungeon Builder to 1.5.0 with plain-text parsers for `.dungeon` manifests and per-floor `.mapdata` sidecars.
- A dungeon manifest declares its ID, explicit floor count, and ordered floor entries. Each floor may reference the legacy `.objects.json` sidecar or the transition-capable `.mapdata` sidecar; the terrain remains the corresponding BMP.
- Mapdata records preserve the existing placement and Player start-position data while adding uniquely identified Area Transition, UP Stairs, and DN Stairs records.
- Area Transition records carry their line endpoints, facing, and optional destination map/floor/transition. Destinations are optional, so one-way links are valid; reciprocal travel is authored by assigning each transition to the other.
- Added ordered-floor stair validation. UP Stairs generate a DN counterpart on the floor below; DN Stairs generate an UP counterpart on the floor above. A stair cannot be authored where its required adjacent floor does not exist.
- The floor index convention is top-to-bottom: index 0 is the top floor and the final index is the bottom floor.
- This entry records the initial parser-only stage; the Designer controls, manifest import/export, registry, and sidecar integration were added in the subsequent implementation entry below. Runtime map replacement, Player instancing, and session lifecycle remain deferred.
- Source-level parser checks performed; no browser or in-game tests were run.

## 2026-12-23 — Dungeon floor Designer and transition integration

- Dungeon Map Designer now supports 1–32 independently editable floor layers, floor switching, and a multi-file dungeon-manifest import workflow.
- Added blue Area Transition line placement by selecting two endpoints. The transition registry lists transitions across every floor; selecting an entry selects its canvas marker and exposes its destination fields.
- Added destination map, floor, and transition assignment. Links may remain unassigned or one-way; reciprocal travel is configured by assigning the reverse transition.
- Added UP/DN stair drawing with the requested two-line step color and short directional indicator color. UP creates DN on the floor below; DN creates UP on the floor above. Moving or deleting a stair updates/removes its generated counterpart.
- Added selected-transition repositioning and deletion, including paired-stair maintenance.
- Designer imports BMP + legacy JSON or plain-text mapdata sidecars, and imports .dungeon manifests with all referenced BMP and sidecar files selected together.
- Export now emits each floor's BMP, legacy .objects.json sidecar, plain-text .mapdata sidecar, and two manifests: one referencing mapdata and one referencing legacy JSON.
- Extended legacy JSON sidecars with an optional transitions array. Existing sidecars without that property remain valid. Dungeon Builder now validates those transition records and exposes parsed transitions in the generated map plan.
- CORE and Geometry now prefer .mapdata when present, otherwise load .objects.json; both publish transition metadata with the map asset. This is data loading only: no runtime floor switching, Player instancing, or session/world replacement was implemented.
- Source syntax and parser round-trip tests passed. No browser visual or in-game tests were run.
- Extended both mapdata and legacy JSON transition records with an optional generatedFrom reference so generated stair counterparts remain paired after export/import.


### Version 1.6.0 — Runtime dungeon manifest loading

- Added `GEOMETRY_AUTHORITY.loadDungeon(dungeonId)` to fetch and parse a `.dungeon` manifest, then load all referenced floor maps in manifest order.
- Manifest floor entries now control sidecar selection: `.mapdata` and legacy `.objects.json` are loaded explicitly as authored instead of allowing the standalone map loader's automatic preference to override the manifest.
- Each loaded floor carries its dungeon ID, floor index, and total floor count alongside the existing map data and transition records.
- `loadMap(mapId)` remains backward-compatible and uses automatic sidecar selection unless a manifest supplies a format.
- Geometry Authority version advanced to 1.6.0. CORE uses the loader for runtime floor and map transitions; transition activation is implemented outside the Dungeon Builder parser.


### Runtime transition integration

- CORE resolves authored stair pairs across the ordered floor bundle and assigned Area Transition destinations across dungeon manifests or standalone maps.
- World replacement preserves the existing camera-based Player position/state contract, then rebinds Spatial, Geometry, Rendering, and Yōma Instance Authority before reconstructing map-authored content and reapplying materials.
- Geometry validates adjacent-floor stair pairs and synthesizes a missing generated counterpart at load time; invalid UP/DN markers on the outermost floors are rejected.
- World Instance renders simple stair-step and Area Transition line markers from the authored records. These are functional indicators rather than final art assets.
- This is runtime integration; the Dungeon Builder's BMP, JSON, mapdata, and manifest formats remain unchanged.
- Map-local manifestation/Yōma progress and room key-drop assignments are recreated on revisit rather than persisted.


### Transition-facing authoring and presentation

- The Designer's Transition facing selector now edits the selected Area Transition's facing, applies that facing to newly placed Area Transitions, and updates both ends of a generated stair pair together.
- World Instance renders UP/DN stair-step markers and Area Transition line markers. Trigger facing is taken from the same authored record, keeping the editor and runtime contract aligned.


### Final transition verification

- The Designer embedded JavaScript parses with the updated facing selector and pair synchronization handler.
- Runtime transition tests cover cardinal stair facing, orthogonal and diagonal Area Transition line proximity/facing, generated stair pairing, and destination arrival orientation.
- Geometry manifest loading was exercised with a mocked two-floor manifest, including declared sidecar formats and automatic generation of a missing stair counterpart.
- CORE world replacement was exercised for success and rollback after material application failure. World Authority replacement was exercised for success, restoration after destination construction failure, and failed-restoration status.
- World Instance transition marker construction was exercised with mocked Three.js primitives. No browser visual or in-game test was run.


## 2026-12-23 — Map Designer contextual tooltips

- Refined the Dungeon Map Designer's panel spacing and tool sizing.
- Replaced static instructional paragraphs with contextual guidance on the relevant controls.
- Added hover- and keyboard-focus tooltips for terrain, edge markings, room markers, objects, transitions, toolbar actions, viewport controls, document dimensions, floor management, transition destinations, and map import/export.
- Tooltips dismiss when the pointer leaves the control or keyboard focus moves away. No map format, validation, authoring, or runtime behavior changed.
- Source-level checks only; no browser visual or interaction test was run.


### Dungeon Map Designer — two-point transitions and object selection

- Clarified Area Transition authoring as a two-location workflow: click Location 1 (the starting tile), then Location 2 (the destination tile). Both endpoint coordinates are retained in the same Area Transition record and displayed with numbered endpoint markers.
- Added a dedicated Select Objects tool. It selects existing placements and room markers without selecting or editing floor terrain.
- Selection supports click-to-select, drag-to-move, right-click-to-delete, and double-click clockwise 90-degree rotation for directional torch and pillar placements.
- Room markers and keys remain constrained to room/start-room terrain when moved. Undo records object movement, rotation, and deletion.
- The current placement format has no directional orientation for centered objects and room markers; their double-click does not rotate them.
- Source-level verification only; browser interaction and visual testing were not performed.

- The Toolbox uses its own vertical scrolling when needed so the added Select Objects control remains reachable in shorter browser windows.

## 2026-12-29 — Fix Map Designer runtime Room View module URL

- Updated the runtime Room View's `WORLD_INSTANCE.js` dynamic import to use GitHub's explicit `refs/heads/Performance/garbage-collection/...` raw URL form. This avoids ambiguity between the slash-containing branch name and the repository file path.
- No World Instance logic, room geometry, map data, or preview rendering behavior changed.
- Source URL resolution was verified against the branch file and its relative `WORLD_ACTUATION.js` dependency. Browser rendering remains unverified.


## 2026-12-29 — Correct Room View module delivery

- The prior `refs/heads/` raw-GitHub URL adjustment did not address browser ES-module loading: `raw.githubusercontent.com` serves JavaScript source with a non-JavaScript MIME type, which strict browser module loading rejects.
- Replaced the Room View import with a jsDelivr URL pinned to the verified `Performance/garbage-collection` commit `328aa69b81386e99ec3d1123acf722e7982a66ef`. The relative `WORLD_ACTUATION.js` dependency consequently resolves from that same commit.
- The pin must be advanced when World Instance or its relative module dependencies change. Browser rendering remains unverified.
- Updated Temporary Preview's `WORLD_INSTANCE.js` and `MAP_SNAPSHOT_CACHE.js` dynamic imports from raw GitHub to jsDelivr, pinned to the same commit as Room View (`328aa69b81386e99ec3d1123acf722e7982a66ef`). Relative module dependencies resolve from that immutable revision.
