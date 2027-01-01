## Designer map publication and Performance consumption

Designer owns the authored files in this directory. Publish a complete dungeon as one `.xmap` archive; the runtime discovers each archive from the MAPS directory and registers every floor from its archive contents without a `catalogue.json` entry. Legacy `.bmp` maps remain registered through `catalogue.json`, which declares the sidecar format and optional dungeon membership. Their `.mapdata` or `.objects.json` sidecars and any legacy `.dungeon` manifests are read from this same Designer branch.

For pre-promotion validation, the Performance launcher selects `Performance/garbage-collection` for runtime code and `Designer/map-suite` for map data. CORE and Geometry use that map source for discovery, archive/floor loading, and legacy BMP/sidecar reads. Loading is read-only; it does not write to Designer or promote map data to Main. The normal Dungeon Builder parser and Geometry/World runtime path remain authoritative.

## Designer-authored deceptive states and candle links

False Door candle requirements are edited from the selected door's Object state properties in the Map Designer. The designer manually selects the False Candle placements and chooses `all` or `sequence`; each candle can be linked to at most one door. XMAP/mapdata preserves the link list using `candleRequirement` records, which the Builder validates and CORE evaluates. Selection movement and erasure keep door/wall deception records attached to their owning geometry. Browser interaction and XMAP round-trip verification remain outstanding.

- In Sequence mode, the order in which the designer checks candles is the required activation order; the Properties panel displays the assigned sequence numbers. Uncheck and recheck a candle to reposition it in the sequence. In `all` mode, order is irrelevant.

## Authored False Door candle requirements — current runtime contract



False Door sidecar records may include `candleRequirements` with `mode` set to `all` or `sequence` and `candles` containing the full placement target key for each linked False Candle. The door owns the list; each candle may be linked to at most one door. `all` requires every linked candle in any order. `sequence` requires the authored order and visibly relights all linked candles after an incorrect activation. Unlinked candles retain their chest/Stalker event behavior. The Builder validates the references and CORE consumes them directly; proximity-based and randomized association is no longer used.



**Authoring limitation:** the Map Designer UI and its JSON/mapdata/XMAP serialization have not yet been updated to edit or preserve `candleRequirements`. This runtime contract is not yet fully authorable through the Designer.



# Map authorship and runtime interchange

**Authorship authority:** the Dungeon Map Designer on `Designer/map-suite` owns creation, editing, and publication of authored map files in this folder. The game consumes these files; it does not become an alternate authoring surface and must not rewrite Designer source files.

**Runtime authority:** the game's internal Dungeon Builder parser remains the production parser. It reads the supported XMAP and legacy BMP / `.mapdata` / `.objects.json` formats directly. The optional Performance Map Runtime Bridge is a developer validation and preview utility only; it is not required for in-game loading.

**Direct source access:** CORE can select this folder as its map source independently of the branch hosting the game code. For a runtime started from another branch, set the CORE module URL query parameter `mapSource=Designer/map-suite`. Omit it to use the runtime's own source branch. The source selector changes read-only map discovery and file URLs; it does not change the code branch or the Designer's authorship authority.

**End-user boundary:** ordinary players use the normal map selection and game-loading flow. They do not open the bridge, choose GitHub files, or run a conversion step.

---

## Directional object rotation — implemented

In Select mode, select a wall-mounted Torch or Pillar to reveal its red-arrow rotational handle. Drag the handle around the tile to change its authored mounting direction; double-click remains a rotation shortcut. Torches rotate among the four cardinal tile edges. Pillars rotate among four cardinal edges or four diagonal corners, depending on their current mounting slot. The editor changes the existing placement slot/direction key, so undo/history, floor switching, JSON sidecars, `.mapdata`, and XMAP import/export retain the orientation without a format migration.

The same shared handle continues to edit Player Position, Battle Player, Preview Player, and selected UP/DN stair facing. Stair counterparts stay synchronized. Area Portal Pairs remain omnidirectional. Centered props and room markers have no facing and are not rotatable; doors and wall profiles remain grid-edge/profile aligned.

The Designer's two inline scripts pass syntax parsing. Pointer behavior has source-level checks only; no live browser interaction test was performed.


## Object-owned deceptive states and candle links — implemented

The Map Designer exposes deceptive state in the selected object's Properties panel; there is no separate Falsifier Select tool. False Door properties let the designer manually select linked False Candle placements and choose `all` (any order) or `sequence` (authored order). Each candle can be linked to at most one door. Mapdata/XMAP preserves links as `candleRequirement=doorTarget|mode|candleTarget;candleTarget` records. Dungeon Builder **1.7.15** validates and carries the records into floor data; CORE consumes them without proximity-based or randomized association. Unlinked candles retain their standalone chest/Stalker event behavior. Selection movement and erasure preserve or remove associated deception state with its owning object/geometry. Browser interaction and XMAP round-trip testing remain outstanding.


## Historical Falsifier design contract — superseded by implementation above

The planned Falsifier Tool is a one-tile authoring control shown as a black open square. Placing it over an eligible map object converts that object to the deceptive state selected in its dropdown. The dropdown makes the intended door/object state explicit rather than relying on ambiguous automatic interpretation.

Current named states: False Wall, False Door, False Candle, Booby Trapped Chest, Booby Trapped Door, and Magically Sealed Door. False Wall and False Door are preserved as separate labels pending an explicit definition of their relationship. The tool does not itself resolve gameplay interactions.

False Candle / False Door associations are constrained to 75 tiles maximum and no more than one floor difference. Multiple candles can be required for one door; if multiple doors are in range, requirements are rolled per door. Runtime World / CORE authorities own association resolution and interaction outcomes.

The implemented mapdata serialization is described in the section above; this historical design text is superseded.


# XMAP archives

A dungeon is published as **one ZIP-based `.xmap` file**. Export it from Dungeon Map Designer and place that single file in this directory. The archive contains `dungeon.json`, which holds the dungeon ID, every ordered floor, BMP terrain data, and each floor's complete mapdata (placements, walls, Player start, Preview Floor role and Preview Player camera pose, void settings, and transitions). Exactly one floor must be designated as `previewFloor` and contain one walkable `previewPlayer` marker when exporting new archives. Existing pre-contract XMAP files still decode for gameplay, but their map-selection snapshot remains unavailable until they are imported into the Designer and re-exported with the new designation.

- No `.dungeon` manifest, loose BMP, JSON sidecar, or catalogue edit is required.
- CORE discovers `.xmap` files in this repository's MAPS directory through the GitHub Contents API, parses their archive metadata, and registers every floor automatically.
- Geometry Authority loads the archive directly for floor changes and validates/generates paired stair transitions.
- The archive uses standard ZIP storage and can be opened by ordinary ZIP tools. The `.xmap` extension identifies its role to Xanadu.
- Legacy BMP maps, sidecars, manifests, and catalogue entries continue to use the existing loading path.

# Dungeon Map Catalogue

Place one exported `.xmap` archive in this directory. Legacy 24-bit BMP maps with `.mapdata` or `.objects.json` sidecars remain supported.

- Filename without extension is the runtime map ID.
- Example file: `crypt_001.bmp`
- Runtime request: `GEOMETRY_AUTHORITY.buildMap("crypt_001")`
- `catalogue.json` remains the registry for legacy BMP maps and legacy dungeon manifests. CORE also discovers `.xmap` archives automatically through the GitHub Contents API; their floors are registered from the archive contents.
- When publishing a map, add its BMP ID and sidecar format to `catalogue.json`; add its dungeon ID and map-to-dungeon assignment when it belongs to a `.dungeon` bundle. The runtime validates the selected map against its manifest and fetches only that map's manifest, rather than requesting every dungeon manifest serially.
- CORE registers the catalogue as the session `mapLedger`; the Main Menu map selector reads that ledger.
- The main menu's map selector uses format-specific previews. Each XMAP displays one persistent first-person snapshot (WebP) captured from its designated Preview Floor and Preview Player camera pose, then cached in IndexedDB under the XMAP dungeon ID. CORE generates or reuses snapshots during game startup; the selector also resolves by archive ID and generates the selected archive's snapshot on demand if the cache is still empty. Every floor entry belonging to the same XMAP displays that same designated Preview Floor thumbnail. Legacy BMP / manifest entries continue to use the existing decoded logical 2D tile preview, including terrain, edge markings, placements, Player start, and transitions. The separate confirmation checkbox must be checked before START GAME is enabled.
- **Character Select** updates the current Player class before map selection. The map-selection screen displays that selected character and class alongside the available maps.
- **Start Game** launches with `?map=<mapId>&class=<classId>&start=1`. Core validates the confirmed map against the session ledger, decodes the selected BMP and optional object sidecar, and builds the actual world from that map. The selected class is applied to Gameplay State before runtime startup; `start=1` bypasses the menu on the launched session.
- Returning to the Main Menu clears the launch parameters so a later fresh session does not silently reuse the previous map or character.

## Map-selection preview

Legacy map entries continue to use the shared DUNGEON_BUILDER parsing functions to decode the selected BMP and matching .mapdata or .objects.json sidecar, honoring any matching .dungeon manifest. The existing preview renders one logical cell per tile, including terrain, edge markings, placements, Player start, and transition endpoints; it is not the raw 2W+1 by 2H+1 BMP pixel grid. This legacy path is unchanged.

XMAP entries use a separate runtime snapshot path. At game launch CORE processes each discovered archive once. A detached preview-only World Instance builds the entire designated Preview Floor, renders authored encounter/object placements (including generated Boss Yōma models), positions the first-person camera at the Preview Player tile and cardinal facing, and captures a 960×540 WebP image. The cache persists the image in IndexedDB under the XMAP dungeon ID and reuses it while the Preview Floor content, Preview Player pose, and snapshot version match. Map changes or a snapshot-version change trigger regeneration. The map selector reads the stored image by archive ID; it does not use the selected floor ID for cache lookup and does not require an exposed image file in the archive or a companion preview asset.

## Local editing and paired export

- In the **Floor role** dropdown, designate exactly one floor as **Preview Floor**. Use the cyan **Preview Player** marker tool to place the camera position on walkable terrain; drag its facing handle or use **ROTATE PREVIEW** / **Shift+R** to set its cardinal facing. This marker is separate from the ordinary Player Position.
- Use **PREVIEW** to render the current editor state temporarily. The preview is not saved; close it to discard it, and render again to reflect later edits.
- Open `Authorities/03_GEOMETRY/DUNGEON_MAP_DESIGNER.html` in a browser. Use the **Import Map** footer to select a `.dungeon` manifest and all of its referenced BMP and sidecar files, or select one BMP and its matching sidecar for a standalone map. Then click **Load Selected Files**.
- The sidecar is optional. If omitted, terrain and edge markings load from the BMP and object placements/Player Position start empty.
- After editing, enter only the **First map name** in the **Export Map** footer and click **EXPORT MAP**. That first basename establishes the dungeon ID and floor naming convention; every later floor BMP, `.objects.json`, `.mapdata`, and manifest reference is generated automatically. A trailing `-floor-N` or `_floor_N` preserves its separator, digit width, and starting number; otherwise multi-floor names use `-floor-001`, `-floor-002`, and so on. Keep each generated floor BMP with its matching sidecars and the `.dungeon` manifest.
- Export is local-only; it does not upload, commit, or overwrite files in the repository. Replace/add the matching pair in this folder when ready to publish.


No catalogue changes are made for `.xmap` archives. The filename supplies the dungeon ID; the archive supplies the ordered floor IDs and map data.

## BMP requirements

- Windows BMP, 24-bit BI_RGB, uncompressed.
- Odd pixel width and height, each at least 9.
- Dimensions are `(2W+1) × (2H+1)` for a logical map of W × H cells.
- Exact palette colors and terrain/edge pixel positions are defined by the Dungeon Map Designer and Dungeon Builder. Light-pink Safe Room terrain is RGB (244, 182, 210) / #F4B6D2; it uses the same World Instance material as beige start-room terrain.
- Do not resave through software that changes the image's colors or dimensions.
## Room markers and door edges

The companion `.objects.json` sidecar stores room placements independently of BMP terrain and edge pixels.

- **Player Position** is stored in `startPosition` with a cardinal `direction`: 0 north, 1 east, 2 south, 3 west. It must be on beige start-room terrain. Its small red on-map arrow is always visible while the start is authored; drag it to snap the facing to a cardinal direction. The Rotate Start toolbar action and R shortcut remain available.
- If `startPosition` is omitted, runtime uses the existing beige `startRoom` terrain placement as the Player Room fallback and starts on the available tile nearest the center of that room's footprint, facing north. No Player Room object is spawned or instantiated. The legacy fixed start coordinate and nearest-walkable-cell fallback are used only when no Player Room terrain exists. An explicit Player Position always takes precedence.
- **Obelisk** is a centered room marker rendered as a black upward-facing triangle. It must be placed on light-pink `safeRoom` terrain, and only one Obelisk may be authored per floor. The floor must contain another eligible ordinary room for failed-Transmog relocation. The Obelisk starts a Talk encounter on Inspect. Its room suppresses random enemy encounters and Stalker manifestations and clears Player/Dog Spellbook Conditions on entry. Failed Transmog relocates it to another room on the same floor and transfers the Safe Room terrain/material state.
- **Boss Marker** and **Stalker Spawn Marker** are tile-centered placements on brown room or beige start-room terrain. Boss markers display a physical Boss Yōma model and trigger its battle on contact. Stalker Spawn markers remain invisible and count successful steps inside their room: 11 steps arm a warning, and the next step triggers the ambush regardless of direction or room exit.
- **Stalker (Mimic Chest)** is an alternate Stalker room marker. It uses the same room-local 11-step ambush and displays an inspectable chest model that is not a loot chest. First room entry adds an uncanny hint. Inspecting the chest immediately starts its assigned Stalker encounter and consumes the marker's room ambush; if untouched, the normal 11-step warning and next-step ambush remain active.
- **Rusty Key**, **Silver Key**, and **Boss Key** are tile-centered room or start-room placements. Each marker assigns one corresponding key to one Yōma that spawns in that room; the defeated carrier drops the key.
- Red `locked` edge runs and green `unlocked` edge runs both instantiate physical door models. One consecutive red edge is a single door (Rusty Key), two are a double door (Silver Key), and three or more form the triple/grand class (Boss Key). Green doors begin unlocked and closed; inspect them and choose **OPEN** from the Talk menu. Red doors require their matching key to become unlocked/closed, then use the same **OPEN** action. Yellow edges remain Nurikabe walls.
- A matching Rusty, Silver, or Boss Key is consumed when it unlocks a red-edge door. Unlocking leaves the physical door closed; inspect the now-unlocked door and choose **OPEN** from its Talk menu. Green-edge doors start unlocked and closed and use the same **OPEN** action. Walking into a door never opens it automatically.


After a non-Talk battle resolves in a room containing a Stalker marker, runtime independently rolls Low Chance (20%) for an immediate Stalker follow-up. This is separate from the room-step ambush and cannot recursively chain from the follow-up battle.

## Designer workspace layout

The standalone Designer uses a compact, desktop-first workspace:

- The top application bar contains Undo, Eraser, object erase, Player Position rotation/removal, Clear Map, and Export Map actions.
- The left **Toolbox** keeps Terrain, Walls, Edge Markings, Room Markers, Selection, Objects, and Transitions available beside the map.
- The central viewport displays the map against a neutral checkerboard work surface. The canvas fits the available viewport while preserving pixelated rendering and direct painting coordinates.
- **SETTINGS** opens one horizontally collapsible sidebar over the map viewport. It contains vertical, independently collapsible **DOCUMENT**, **FLOORS**, and **TRANSITIONS** sections. Document dimensions, floor count/selection, and transition destination controls live inside their respective sections. Facing is edited with on-map red arrows, not a sidebar dropdown: Player Position shows its arrow whenever authored, and the selected UP/DN stair shows its arrow when selected. The **Import Map** and **Export Map** controls are grouped horizontally in the workspace footer.
- The desktop layout is sized to the browser window. Properties and import/export controls wrap into additional rows as needed instead of creating horizontal scrollbars; the map canvas remains clipped to its viewport. Narrow screens use a responsive fallback layout with vertical page scrolling only.
- The workspace redesign changes presentation only; the BMP format, exact palette, placement data, validation, undo behavior, and paired export contract remain unchanged.

### Canvas navigation and dock controls

- Use the mouse wheel over the map viewport to zoom toward the pointer.
- Use **+ / −** to zoom around the viewport center, **100%** for actual pixel scale, and **FIT** to fit the full map in the available viewport.
- Pan with the middle mouse button, or hold **Space** and drag with the left mouse button. A pan gesture does not paint the map.
- Use **TOOLS** and **PROPERTIES** in the top bar to collapse or restore the Toolbox and horizontal Properties strip independently. Use **SETTINGS** to reveal or dismiss the entire Map Settings sidebar. Expand or collapse each of its three vertical sections independently.
- Painting, edge snapping, and object placement remain available at any zoom level.


## Authored Player start position at runtime

- The matching `.objects.json` sidecar carries `startPosition: { x, z, direction }`. CORE and Geometry Authority parse this as an explicit field alongside the object-placement list and retain it on the loaded map data.
- World Instance starts the Player on the authored beige start-room cell and applies the authored cardinal facing: 0 North, 1 East, 2 South, 3 West. Fresh-session reset returns to the same authored cell and facing.
- CORE's map-load diagnostic includes the parsed `startPosition`; check this value when verifying a newly published map pair.
- A BMP without its matching sidecar has no authored Player Position and uses the existing Player Room placement fallback when beige start-room terrain is present; otherwise it uses the legacy fallback spawn.


### Staircase dimensions and continuous stamping (2026-12-24)

- Runtime UP/DN stair models fit a 1×1×1 tile volume, with three graduated steps (one-third tile run per tread) and matching-color banisters on both sides. UP remains blue and DN remains green; both remain passable.
- One Stairs Tool stamp creates one tile segment. Dragging across tiles or clicking an orthogonally adjacent tile extends the same run; each segment has its own paired transition to the corresponding tile on the adjacent floor. A non-adjacent stamp begins a separate run.
- The Designer preview shows the tile-sized stair footprint and side rails. Existing UP/DN colors are unchanged.

### Boss and Stalker marker appearance

- Boss Marker and Stalker Spawn Marker use skull-shaped icons in the Designer toolbox and on the map canvas.
- Stalker (Mimic Chest) retains its lilac marker symbol.
- The existing Stalker Spawn Marker remains the only room-ambush placement. It automatically produces the paired deep stale-blood-red floor decal as the Player moves; there is no separate footprint marker or toolbox entry.
- Boss remains red and the Stalker Spawn marker remains violet.



## Dungeon floors and transition data (2026-12-23)

The map data layer now defines two compatible authoring paths:

- **Legacy map:** one BMP plus an optional matching `.objects.json` sidecar.
- **Dungeon manifest:** a plain-text `.dungeon` file listing an explicit ordered floor count. Each floor references its own BMP and may use either an `.objects.json` or `.mapdata` sidecar.

Both paths are intended to support single-floor and multi-floor maps. The manifest floor order is top-to-bottom: floor index 0 is the top floor, and the final index is the bottom floor. No legacy BMP or JSON sidecar needs conversion merely to be referenced by a manifest. Geometry Authority's loadDungeon(dungeonId) now loads the manifest and every referenced floor, respecting whether each floor explicitly references .mapdata or .objects.json; loadMap(mapId) retains automatic sidecar selection for standalone map loads.

### Plain-text manifest

```text
XANADU_DUNGEON_V1
id=crypt
floorCount=2
floor=0|crypt-upper|crypt-upper.bmp|crypt-upper.mapdata
floor=1|crypt-lower|crypt-lower.bmp|crypt-lower.objects.json
```

### Plain-text mapdata

```text
XANADU_MAPDATA_V1
width=32
height=24
start=4|5|1
placement=8|6|center||bossMarker
transition=upper-exit|area|2|4|east|2|12|overworld|0|town-entry
transition=upper-stairs|down|10|8|south|||||
```

Each transition record contains an ID, kind, first endpoint, optional stair facing, optional second endpoint, and optional destination map/floor/transition ID. An Area Portal Pair stores two distinct in-bounds tiles; both are contact triggers and are bidirectionally linked by default. An explicit destination assignment routes contact to another map/floor/arrival transition instead of the local paired endpoint.

Stair counterparts are determined by adjacent floor and identical coordinates, not by manually linking destination IDs: UP Stairs on a floor produce DN Stairs at the same position on the floor below; DN Stairs produce UP Stairs on the floor above. A top-floor DN stair or bottom-floor UP stair is invalid.

The Designer imports and exports these manifests and sidecars, provides floor layers and a transition registry, and preserves generated stair-pair references. Runtime transition behavior is now connected:

- **Stairs:** the Designer's generated pair is authoritative. An UP marker on floor index *i* links to its DN counterpart on floor *i+1*; a DN marker links to its UP counterpart on floor *i-1*. The Player must step onto the marker while facing its authored direction.
- **Area Transition:** each record stores two portal endpoint tiles. Contact with either endpoint transports the Player directly to the other endpoint, regardless of approach direction; a destination assignment can instead route to another map/floor/arrival transition. No facing or separate interaction is required for Area Portal activation. Stair transitions retain their facing requirement. A destination transition ID places the Player at that marker facing into the destination map; without one, the destination's authored Player start or normal fallback is used.
- **Transition footprints:** each stair reserves its single 1×1 tile; each Area Transition reserves both 1×1 endpoint tiles. World Instance derives these footprints from existing transition records and registers hidden footprint colliders as placement obstacles for runtime-spawned actors and dynamic chest props. The Player can still walk onto the tiles and trigger the existing CORE transition handler. Footprints are exposed read-only through World Authority `getTransitionFootprints()`; no XMAP field or format version is added. These transition footprints are separate from Map-Map Trap / Trigger event Zones.
- The Designer prevents new placed objects and room markers from overlapping transition footprints, checks both floors when creating or moving paired stairs, and prevents Area Portal endpoint overlap. Legacy imported placements are retained; the editor does not silently delete or rewrite them.
- **World replacement:** CORE locks movement, clears old map-bound Yōma instances and manifestation records, replaces the World Instance, rebinds Spatial / Geometry / Rendering / Yōma Instance, reconstructs map-authored content, and reapplies world materials. The camera remains the Player's spatial representation; no separate Player scene object or browser reload is involved.
- **In-world markers:** UP stairs render as blue steps, DN stairs as green steps, and each Area Portal Pair renders two separate purple endpoint cylinders. There is no connecting line. These are intentionally simple functional indicators, not final art assets.
- Gameplay State and session encounter counters are retained. If replacement/rebinding fails, CORE attempts to reconstruct the previous map and restore the previous Player position.
- Map-local Yōma, manifestation progress, and room key-drop assignments are not persisted between visits; authored map content is recreated when revisiting.
- If one side of a generated stair pair is absent from a manifest, Geometry creates the missing counterpart at load time. Invalid UP/DN placement at the dungeon's outermost floors is rejected.

For legacy BMP maps, CORE resolves manifest membership at startup and loads the full bundle when present. Other legacy destination manifests are loaded on demand. ZIP-based `.xmap` archives bypass the catalogue and manifest workflow.


## Dungeon floor Designer workflow (2026-12-23)

The Dungeon Map Designer supports 1–32 independent floor layers. Set the floor count, select the floor to edit, and author terrain, placements, and transitions on that layer. Floor index 0 is the top floor; the last index is the bottom floor.

### Import

- **Single floor:** select its BMP and its matching .objects.json or .mapdata sidecar.
- **Multi-floor dungeon:** select the .dungeon manifest, then select all BMPs and all sidecars referenced by that manifest in the multi-file pickers. The filenames must match the manifest exactly.
- Legacy JSON sidecars and plain-text mapdata sidecars may be mixed within one manifest.

### Transition authoring

- **Area Portal Pair:** select the blue Area Portal Pair tool, click the first portal tile, then click the second. Both tiles are contact triggers and transport the Player to the paired point. A destination assignment may be added when the portal should lead to another map/floor.
- **UP Stairs:** select UP Stairs and place it on any floor except the bottom floor. It creates DN Stairs at the same cell on the floor below.
- **DN Stairs:** select DN Stairs and place it on any floor except the top floor. It creates UP Stairs at the same cell on the floor above.
- Player Position and stairs use the same on-map directional handle. Player Position's red arrow is always visible while the start marker exists; a stair's red arrow appears when that stair is selected in the Transition Registry. Drag either arrow to snap the facing to North, East, South, or West. The glyph stays compact and its larger invisible hit area scales with zoom. The handle changes only the existing `startPosition.direction` or transition `facing` value; it never moves or transforms the object. The generated counterpart on the adjacent floor updates to the same facing. New stairs default to North. There is no Facing dropdown.
- The transition registry lists transitions from all floors. Select a row to switch to its floor and select its marker. Assign destination map, floor, and transition ID for a link; configure the reverse transition separately when a reciprocal link is wanted.
- Move Selected Transition repositions both endpoints of a selected Area Portal Pair together, or repositions a stair pair. Delete removes the selected transition and its generated stair counterpart.

### Export

Legacy manifest exports can still be used for compatibility and migration. The primary Export Map action now downloads one ZIP-based `.xmap` archive containing every floor's BMP terrain and complete mapdata, including authored wall profiles, line segments, wall height, placements, player start, and transitions. No separate files are needed to publish an XMAP.
- The dungeon-ID .dungeon manifest references each floor's .mapdata sidecar.
- The dungeon-ID-legacy .dungeon manifest references each floor's .objects.json sidecar.

Legacy .objects.json sidecars now accept an optional transitions array. Older sidecars remain valid and are interpreted as containing no transitions. Both manifest variants can describe single-floor or multi-floor maps.

CORE and Geometry load transition metadata from .mapdata when available, otherwise from the legacy JSON sidecar. CORE's map ledger also records discovered .dungeon manifest IDs in its dungeons collection. Startup selection still chooses an individual BMP. If that map is listed in a .dungeon manifest, CORE loads the manifest and its complete floor bundle during startup; other destination manifests are loaded on demand.
Transition records may include an optional final generatedFrom field. This identifies an automatically generated stair counterpart and is preserved by both JSON and mapdata exports. Ten-field mapdata transition records remain accepted for compatibility. When a manifest is loaded, Geometry validates stair placement and synthesizes a missing paired marker if necessary.


### Contextual Map Designer guidance

- The Toolbox, toolbar, viewport controls, document dimensions, floor controls, transition registry, destination fields, and import/export actions expose concise tooltips on hover or keyboard focus.
- Tooltips close when the pointer leaves the focused control or keyboard focus moves elsewhere. Tool descriptions distinguish terrain, edge markings, room markers, objects, and transition behavior.
- Persistent placement, dimension, floor, import, and export instruction paragraphs were removed from the workspace; the corresponding guidance is now attached to the relevant controls.
- This is a presentation-only update. Map data, BMP encoding, sidecar formats, validation, editing behavior, undo, transition pairing, and export behavior are unchanged.


### Transition and object-selection controls

- **Area Transition:** select the tool and click the starting tile (Location 1), then click the destination tile (Location 2). The editor displays a numbered marker at each endpoint and stores both coordinates in one transition record.
- **Select objects:** choose Select in the Toolbox. It selects placed objects and room markers only; floor terrain cannot be selected or moved with this tool.
- Click a placed item to select it. Drag to move it to another valid placement position. Room markers and keys remain restricted to room terrain.
- Right-click while an item is selected to delete it. Undo restores the deletion or move.
- Double-click a selected torch or pillar to rotate its edge/corner mounting slot clockwise by 90 degrees. This changes the authored mounting slot and is distinct from cardinal facing. Centered objects and room markers have no directional orientation in the current placement format. Stair facing uses the separate red-arrow handle described above.
- The selected placement is outlined on the map. The ordinary terrain, edge, marker, and object tools continue to paint/place as before.

- The left Toolbox scrolls independently when its tool groups exceed the available window height, keeping all editing tools accessible.


## Existing dungeon test bundles (2026-12-23)

- `dungeon-test.dungeon` is the three-floor bundle. Its floor IDs and referenced BMP/mapdata sidecars use the `dungeon-test-floor-001` through `dungeon-test-floor-003` names.
- `dungeon-test1.dungeon` is the separate two-floor bundle. Its floor IDs and referenced BMP/JSON sidecars use the `dungeon-test1-floor-1` and `dungeon-test1-floor-2` names.
- Dungeon manifest IDs are unique (`dungeon-test` and `dungeon-test1`) so their exported filenames do not collide.
- Floor 3's BMP filename is zero-padded to match its existing `.mapdata` and `.objects.json` sidecars.


## First-name-driven dungeon packaging (2026-12-23)

Name the dungeon once in the Designer's **First map name** field. For a single-floor map, that basename is used directly. For a multi-floor set, the first map name establishes the dungeon ID and floor naming pattern; the editor generates the complete ordered sequence for every BMP, `.objects.json`, `.mapdata`, and both dungeon manifests.

If the entered name ends in a floor suffix such as `-floor-001` or `_floor_1`, its separator, digit width, and starting number are continued for subsequent floors. If no floor suffix is supplied, the standard `-floor-001`, `-floor-002`, … pattern is used. The parser checks that every manifest entry follows the first floor's sequence and that each bitmap and sidecar basename matches its map ID. Designers do not rename individual floors or sidecars.

## Chest accessory loot settings

The Map Designer Properties dock exposes two fields for a selected Chest: **Accessory type** and **Accessory rarity**. Both default to `Random`. Supported types are `head_face`, `ring`, `earring`, `brooch`, and `amulet`; supported rarities are `Common`, `Rare`, `Brilliant`, `Prismatic`, and `Ancestral`.

The JSON object sidecar stores `accessoryType` and `accessoryRarity` on Chest placement objects. The extended `.mapdata` record accepts seven fields:

`placement=x|z|slot|direction|chest|accessoryType|accessoryRarity`

The original five-field placement record remains valid and defaults both settings to Random. These properties are chest-only; non-Chest placements containing either property are rejected.


## Authored wall profiles

The Designer's **Walls · top-down profiles** group adds a wall layer independent of floor terrain and edge markings. Select one of the four top-down profiles:

- `/` — diagonal from lower-left to upper-right.
- `\` — diagonal from upper-left to lower-right.
- `[` — three-sided return open to the right.
- `]` — three-sided return open to the left.

Choose a 1×1 brush for one segment, 3×3 for nine segments, or 5×5 for twenty-five segments. Drag to paint continuously. **Subtract** removes one wall segment per tile while dragging; it does not erase terrain, edge markings, or placements. Painting a profile over an occupied wall tile replaces that tile's prior profile.

Wall profiles are saved in the existing sidecars, not in BMP terrain pixels. JSON uses optional `walls` entries with `x`, `z`, and `profile`; mapdata uses `wall=x|z|profile`. Existing sidecars without wall records remain compatible.

The **Smart Trace** mode is a drag-based wall-boundary tool. Press on the map and drag along grid intersections and tile edges; the cursor snaps to those points and edges, and the preview traces only the snapped boundary geometry. Turning between horizontal and vertical edges automatically joins them at their shared grid intersection. Release to commit the connected wall path. It is not a freehand stroke or a two-click straight line. JSON stores the resulting connected runs as `{ "kind": "segment", "x1": 3.5, "z1": 4.5, "x2": 3.5, "z2": 9.25 }` entries in the existing `walls` array; mapdata stores each run as `wallSegment=x1|z1|x2|z2`. Segment coordinates are finite tile-center world coordinates bounded by the map's outer edges (−0.5 through width/height − 0.5). Existing integer tile-center segments remain valid. Runtime adds +0.5 to both X and Z endpoints so traced walls land on the same cell sides and grid corners displayed by the Designer; this conversion is runtime-only and does not rewrite saved map data.

Wall height is authored per floor and shared by perimeter, profile, and smart-traced walls. The Designer provides a live cross-section preview, a 1–20 slider, and a whole-number input. JSON stores `wallHeight` at the root; mapdata stores `wallHeight=<integer>`. Old sidecars default to 3 world units. Runtime Architecture uses the authored height and the existing wall-thickness setting.

Black terrain cells are decoded as void cells and rendered below floor elevation. Their lower surface uses the selected Architecture void gradient (default `black`); the available presets are `black`, `sky`, `earth`, `stone`, and `blood`. `voidDepth` controls the lower surface elevation (default 2 world units), and `voidEdgeThickness` controls exposed side-face thickness (default 0.04 world units); both are independent of normal wall dimensions. Cardinally connected void cells are rendered as continuous surface regions so the gradient does not restart at every tile. Exposed floor-tile sides extend from floor level down to the configured void depth wherever no neighboring floor tile exists. Floor-to-void side faces use the selected void gradient; exposed platform edges use the floor material. No perimeter walls are generated. The Map Designer exposes the complete configuration in **Map Settings → Void Geometry**: all five material presets, void depth, and side-face thickness. Values are stored per floor, included in both `.mapdata` and `.objects.json` exports, restored on import, and used by Geometry Authority when building the map. Explicit runtime build options can override saved values. This remains presentation geometry only and does not define collision, falling, traversal, or death behavior.

## Designer Toolbox layout

The Toolbox presents Terrain, Backdrop Paint, Walls, Edge Markings, Room Markers, Selection, Objects, and Transitions as separate stacked, bordered sections. Each section has an independent disclosure header and can be expanded or collapsed without changing the state or contents of other sections. Sections start collapsed. Tool-specific guidance is provided through contextual tooltips on the relevant controls and tools rather than persistent explanatory paragraphs in the Toolbox.


## Runtime floor, wall, and void behavior

Terrain paints floor surfaces only; choosing a floor tile never creates walls. The World Instance leaves every unauthored floor edge open, so platforms remain visually open to adjacent platforms and the recessed void. Physical walls appear only when explicitly drawn in the Designer's independent wall layer (profile walls or Smart Trace / line segments). The per-floor wall-height setting controls those authored walls only.

Black BMP cells are recessed void space, not black floor tiles. Their surfaces render below floor level using the per-floor void depth (default 2 world units). Every exposed floor-tile side extends down to that depth; shared edges between adjacent floor tiles remain hidden. Floor-to-void sides use the selected void gradient, while open platform boundaries use the floor material. No perimeter wall is generated around the platform.

Locked and unlocked door edges establish doorway openings on exact grid edges. Runtime splits any collinear authored wall segment around those openings and builds matching jambs and a header from the same edge coordinates. Door panels sit inset within the frame and use the configured wall height. Opening a door removes only its panel, leaving the frame in place.


### Runtime test fixture

- `test-002` carries the existing `stalkerSpawnMarker` and exercises its automatic footprint trail. No separate footprint placement is authored.


## Map-Map payload in XMAP

Map-Map authored configuration is stored per floor in the existing `dungeon.json` payload as an optional version-1 `mapMap` envelope. Older XMAP files without this field remain valid. The Designer carries Map-Map state through floor cloning, active-floor synchronization, undo, import, and export. XMAP and BMP imports are decoded to a candidate and require explicit YES confirmation before replacing the current working document; cancellation leaves the active document untouched. Unknown top-level JSON properties, unknown per-floor properties, and supported uncompressed non-`dungeon.json` ZIP entries are retained by the existing extension-preservation path; compressed unknown ZIP entries and ZIP64 are not claimed supported.

### Authored room identity

The optional `roomBounds=x1|z1|x2|z2` mapdata record defines an inclusive rectangular room identity. Bounds must be in-bounds, at least 2×2 cells, non-overlapping, and cover only `room`, `startRoom`, or `safeRoom` terrain. The Designer's Room Bounds tool draws, erases, and clears these records. Bounds are floor-scoped and survive undo, floor switching, resize pruning, BMP + mapdata sidecar import/export, XMAP encode/decode, and Temporary Preview. Dungeon Builder validates the records; CORE assigns explicit room IDs from them before automatic connected-room detection. Maps without this record retain the existing automatic grouping behavior.

### Authored data and runtime boundary

The current Map-Map payload includes:
- Per-placement Light settings and Candleholder emitter offsets.
- Ambient AO authoring values.
- Version-1 XML material assignments under `data.materialOverridesXml`, targeting stable runtime IDs for floor tiles, authored wall meshes, and pillars.
- Prop-to-structure associations, generated virtual snap-point/envelope data, singular pin data, and authored prop transforms.
- Material-layer assignments and UV brush dabs under the existing `mapMap.data.materialLayers` payload.

Light and Candleholder emitter X/Z offsets can be adjusted by dragging the selected emitter's crosshair handle on the main Designer canvas in Select mode. The handle moves the emitter only, not the placed object.

World Instance reconstructs Point, Spot, Directional, and Area emitters from authored values, plus candle emitter positions. Point/Spot use distance range and decay; Spot adds cone angle and penumbra; Area uses width/height and has no range falloff or shadow support; Directional has no range falloff and uses a separate shadow-camera distance. Warmth/coolness is an advanced Light Editor control. The Viewfinder uses an isolated temporary runtime instance; transient preview overrides are not written into gameplay World state or XMAP. Generated Three.js/GL resources are runtime-owned and are never part of the persisted payload.

### 3D model tools and material editing

The Prop Browser and Structure Editor use separate interactive Three.js 0.180.0 WebGL model editors. The Structure Editor supports:
- Material/Texture inspection and object-specific material overrides. An override replaces the internal texture only for the selected object; it does not rewrite the shared base material profile.
- Generated virtual envelope vertices and snap-point editing. These are editor attachment guides and do not alter physical structure geometry.
- Prop attachment, snap-point dragging, and singular pin editing.
- **Move / Rotate / Scale** 3D transform gizmos. Handles are raycast in the existing WebGL scene; the resulting position offset, Euler rotation, and scale are persisted separately from structure association, snap-point identity, and pin data. The room Viewfinder applies the authored transform to the corresponding runtime placement.
- **Paint on 3D Model**. Pointer rays intersect the selected model mesh and capture its actual UV coordinates. Brush color, UV radius, and opacity are stored per dab in the selected material layer. World Instance reconstructs a 1024×1024 CanvasTexture from those records and samples it through the existing material shader. The base Material Authority profile remains intact.

UV paint validation limits each target to 32 material layers, each layer to 4,096 brush dabs, and the complete material payload to 16,384 dabs. Paint layers use existing UV-mapped targets. Generated CanvasTextures, shader programs, and GPU resources are runtime-only and are disposed with their owning material clones. Paint strokes, material assignments, and prop transforms remain inside the existing Map-Map XMAP payload; no XMAP envelope or Map-Map payload version change was introduced.

### Preview, staging, and pane controls

The Room View / Viewfinder is an isolated runtime scene snapshot, not a directly interactive model-editing viewport. It can be refreshed against staged in-memory Map-Map edits before those edits are compiled into the active floor. The Prop Browser and Structure Editor are the interactive 3D model-editing surfaces.

Map-Map edits are staged in a working payload. Lighting, object settings, material overrides, prop configuration/transforms, snap edits, Zone edits, and material painting are previewed from staged state; they are copied into the active floor only after the user confirms **RECOMPILE**. Cancelling leaves the active floor's previously compiled Map-Map payload unchanged.

The Room View / Viewfinder, Prop Browser, Structure Editor, and Object Lighting / Ambient panes can each be popped out into movable, resizable in-app windows and docked back. Pop-out retains the original DOM node, controls, renderer, and editor instance; it does not create a separate OS/browser window or duplicate the renderer.

### Current scope and verification limits

Ambient AO authoring values are consumed by the Map-Map preview/runtime path. When a surface material supplies an AO texture, that texture is used; otherwise the runtime samples the floor surface from the associated light/emitter position and applies distance-attenuated contact occlusion. The procedural studio environment control supplies image-based illumination/reflections but is not an imported HDRI or path-traced renderer. Zone footprints are authored per event instance, validated, and rendered as translucent presentation volumes; they do not define gameplay activation semantics.

The existing material override and layer tools are the intended material-authoring scope; a broader multi-channel suite is not required. Direct UV painting is an optional enhancement for supported meshes with usable UVs; procedural Three.js models do not need UV authoring when their generated surfaces do not use UV textures. AO/shadow quality, UV seam behavior and texture orientation, browser pointer interaction, pop-out rendering, and full XMAP export/import round-trip still require live browser/WebGL verification. Map-Map Trap / Trigger Zone footprints are authored and rendered as tile volumes but do not yet execute gameplay event effects. They are separate from the runtime transition footprints documented above. See `Map-Map/MAP_MAP_DOSSIER.md` for the pass-by-pass implementation history and exact verification limits.

## Smart Trace segment adhesion

Smart Trace keeps wall segments as independent authored records. Each record contributes endpoint, quarter, midpoint, and three-quarter geometric connection nodes for snapping; nodes are derived, not persisted. Orthogonal traces retain one-cell segment subdivision, while angled trace spans are stored as individual segment records. Existing XMAP `wallSegment` records remain the interchange format.
\n\n## Backdrop Paint records\n\nThe optional `backdrop=x|z|preset|height|depth` mapdata record stores a presentational scenery anchor. Presets: `village`, `mountains`, `forest`, `ruins`, and `clutter`. Height is vertical offset; depth is world Z offset. The underlying terrain remains unchanged. Dungeon Builder validates and carries backdrop records to World Instance, which batches each preset into an isolated InstancedMesh group with no gameplay/collision registration.\n

Backdrop Paint is stored per floor in mapdata records and preserved by XMAP import/export. Dungeon Builder **1.7.12** validates the preset, tile coordinate, height offset, and depth offset; World Instance renders the records as presentational InstancedMesh groups only.

# Development sandbox ownership and runtime bridge

The map-authoring and runtime-validation pipelines are deliberately separated:

- **`Designer/map-suite` is the map construction sandbox.** The Dungeon Map Designer is the authoring authority. Authored maps and their source assets are stored under this `MAPS/` directory. Editor behavior, map construction, XMAP packaging, and authoring-side validation belong here.
- **`Performance/garbage-collection` is the runtime and performance sandbox.** It owns the experimental map-runtime bridge/import helper and the in-game debug/investigation tooling. It consumes the formats produced here; it must not become a second map authoring authority or introduce a competing map format or renderer.
- **`main` is the integration destination.** Only changes that have passed the appropriate authoring, compatibility, runtime, and performance checks should be integrated.

## Bridge and import contract

The runtime bridge must consume the existing XMAP archive and supported legacy BMP plus sidecar formats. It must validate the imported data against the existing Geometry and World contracts, then pass the decoded map data through the established World Instance construction path. The bridge is an adapter and diagnostic harness, not an alternate renderer or a new persistence format. Its preview is temporary and must not rewrite or silently normalize the authored source file.

The bridge's small preview pane should render the selected/imported map using the same runtime World Instance used by gameplay. Import failures must be reported without discarding the source file or mutating the authored map.

## In-game world investigator

The Performance sandbox's investigator is a runtime diagnostic tool, separate from the authoring UI. While active, selecting a visible world object should highlight that object and populate two linked views:

1. **Object details:** stable object ID, object/type metadata, transform and placement information, relevant game-state values, and available runtime observation/interaction data.
2. **World relationships:** parent/child and spatial relationships, related map records, and registered scripted-event or interaction connections. Unknown or unavailable relationships must be identified as such rather than inferred.

The investigator must be observational by default: selecting or highlighting an object must not trigger its gameplay action, alter its state, or write to map data. Any future mutating debug action must be explicit and separately identified.

The World Instance's existing observation-target IDs, metadata, and highlight support are reusable foundations, but registered observation targets are not a complete inventory of all rendered world objects. Full object picking and relationship inspection therefore require a deliberate runtime-facing diagnostic interface; the bridge must not pretend observation-target coverage is universal.

## Verification and integration gates

- Authoring gate: save and reopen the same XMAP without losing floors, placements, walls, transitions, or extended map data.
- Bridge gate: import XMAP and legacy BMP/sidecar fixtures, validate them, and preview them through the runtime World Instance.
- Investigator gate: pick and highlight ordinary world objects as well as registered observation targets; verify object details and relationship/event views against runtime records.
- Performance gate: measure load, preview, selection, and teardown behavior, including disposal of temporary runtime resources.
- Integration gate: only after the above checks pass should bridge/runtime changes be proposed for `main`.

The Designer branch remains the source of authored map assets. Runtime adapter code and runtime diagnostics belong to the Performance sandbox until explicitly integrated.
