# XMAP archives

A dungeon is published as **one ZIP-based `.xmap` file**. Export it from Dungeon Map Designer and place that single file in this directory. The archive contains `dungeon.json`, which holds the dungeon ID, every ordered floor, BMP terrain data, and each floor's complete mapdata (placements, walls, player start, void settings, and transitions).

- No `.dungeon` manifest, loose BMP, JSON sidecar, or catalogue edit is required.
- CORE discovers `.xmap` files in this repository's MAPS directory through the GitHub Contents API, parses their archive metadata, and registers every floor automatically.
- Geometry Authority loads the archive directly for floor changes and validates/generates paired stair transitions.
- The archive uses standard ZIP storage and can be opened by ordinary ZIP tools. The `.xmap` extension identifies its role to Xanadu.
- Legacy BMP maps, sidecars, manifests, and catalogue entries continue to use the existing loading path.

# Dungeon Map Catalogue

Place authored `.xmap` dungeon archives and their `.dungeon` manifests in this directory. Legacy 24-bit BMP maps with `.mapdata` or `.objects.json` sidecars remain supported.

- Filename without extension is the runtime map ID.
- Example file: `crypt_001.bmp`
- Runtime request: `GEOMETRY_AUTHORITY.buildMap("crypt_001")`
- `catalogue.json` is the runtime map registry. CORE loads this small same-origin JSON file once at startup; it does not call the GitHub Contents API or scan the repository directory. Each map entry declares its ID, sidecar format (`mapdata`, `objects`, `auto`, `none`, or `xmap`), and optional dungeon ID. XMAP floor entries use `sidecarFormat: "xmap"` and must reference their containing dungeon ID. The catalogue also lists all dungeon manifest IDs.
- When publishing a map, add its BMP ID and sidecar format to `catalogue.json`; add its dungeon ID and map-to-dungeon assignment when it belongs to a `.dungeon` bundle. The runtime validates the selected map against its manifest and fetches only that map's manifest, rather than requesting every dungeon manifest serially.
- CORE registers the catalogue as the session `mapLedger`; the Main Menu map selector reads that ledger.
- The main menu's **SELECT MAP // DEBUG** action reads the runtime ledger. A sidebar lists available map IDs; selecting one decodes its BMP through the shared Dungeon Builder parser and renders a logical tile preview. The preview also overlays sidecar placements, Player start position, and authored transitions when present; manifest-declared sidecar formats are honored. It is not a raw BMP image. The separate confirmation checkbox must be checked before **START GAME** is enabled.
- **Character Select** updates the current Player class before map selection. The map-selection screen displays that selected character and class alongside the available maps.
- **Start Game** launches with `?map=<mapId>&class=<classId>&start=1`. Core validates the confirmed map against the session ledger, decodes the selected BMP and optional object sidecar, and builds the actual world from that map. The selected class is applied to Gameplay State before runtime startup; `start=1` bypasses the menu on the launched session.
- Returning to the Main Menu clears the launch parameters so a later fresh session does not silently reuse the previous map or character.

## Map-selection preview

The Main Menu map selector uses the shared `DUNGEON_BUILDER` parsing functions to decode each selected BMP and its matching `.mapdata` or `.objects.json` sidecar, honoring the sidecar format declared by any matching `.dungeon` manifest. The preview renders one logical cell per tile, including terrain, edge markings, object placements, authored Player start position, and transition endpoint markers. This represents decoded map data rather than the raw 2W+1 by 2H+1 BMP pixel grid. BMP palette, sidecar validation, and game-start behavior are unchanged.

## Local editing and paired export

- Open `Authorities/03_GEOMETRY/DUNGEON_MAP_DESIGNER.html` in a browser. Use the **Import Map** footer to select a `.dungeon` manifest and all of its referenced BMP and sidecar files, or select one BMP and its matching sidecar for a standalone map. Then click **Load Selected Files**.
- The sidecar is optional. If omitted, terrain and edge markings load from the BMP and object placements/Player Position start empty.
- After editing, enter only the **First map name** in the **Export Map** footer and click **EXPORT MAP**. That first basename establishes the dungeon ID and floor naming convention; every later floor BMP, `.objects.json`, `.mapdata`, and manifest reference is generated automatically. A trailing `-floor-N` or `_floor_N` preserves its separator, digit width, and starting number; otherwise multi-floor names use `-floor-001`, `-floor-002`, and so on. Keep each generated floor BMP with its matching sidecars and the `.dungeon` manifest.
- Export is local-only; it does not upload, commit, or overwrite files in the repository. Replace/add the matching pair in this folder when ready to publish.


For an XMAP dungeon, register each floor ID in `maps` with `sidecarFormat: "xmap"` and its shared `dungeonId`, then add that dungeon ID to `dungeons`. For example: `{ "id": "crypt-floor-001", "sidecarFormat": "xmap", "dungeonId": "crypt" }`. The runtime resolves the floor from `crypt.dungeon` and `crypt.xmap`; it does not request separate BMP or sidecar files for those entries.

## XMAP archive format

The preferred published dungeon format is a paired `.dungeon` manifest and `.xmap` archive.

- The `.xmap` file is a single-file, versioned, DEFLATE-compressed container holding every floor's BMP terrain image and complete `XANADU_MAPDATA_V1` sidecar text. Floor order, floor IDs, object placements, wall profiles, Player start position, void settings, wall height, and transitions are preserved.
- The `.dungeon` manifest retains the existing `XANADU_DUNGEON_V1` header and `id=` / `floorCount=` fields, and adds `xmap=<dungeon-id>.xmap`. The archive ID and floor count are validated against the manifest before use.
- The Dungeon Map Designer imports either an `.xmap` directly or both the matching `.dungeon` manifest and `.xmap` archive. Its export produces the archive and manifest, while also retaining legacy BMP, JSON sidecar, mapdata sidecar, and legacy manifest downloads for migration.
- Runtime loading continues to accept existing manifests with per-floor BMP plus `.mapdata` or `.objects.json` sidecars. No legacy map or manifest conversion is required.
- XMAP version 1 supports 1–32 floors and a maximum 64 MiB uncompressed payload. The archive uses a fixed signature/version header followed by a DEFLATE stream; unsupported versions, invalid lengths, malformed floor records, and mismatched manifest metadata are rejected.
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
- **Stalker (Mimic Chest)** is an alternate Stalker room marker. It uses the same 11-step ambush and also displays a decorative, non-interactive chest model; first room entry adds an uncanny but non-threatening Event Log hint.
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
- Boss remains red and Stalker remains violet. Their placement types and runtime manifestation behavior are unchanged.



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
- **World replacement:** CORE locks movement, clears old map-bound Yōma instances and manifestation records, replaces the World Instance, rebinds Spatial / Geometry / Rendering / Yōma Instance, reconstructs map-authored content, and reapplies world materials. The camera remains the Player's spatial representation; no separate Player scene object or browser reload is involved.
- **In-world markers:** UP stairs render as blue steps, DN stairs as green steps, and each Area Portal Pair renders two separate purple endpoint cylinders. There is no connecting line. These are intentionally simple functional indicators, not final art assets.
- Gameplay State and session encounter counters are retained. If replacement/rebinding fails, CORE attempts to reconstruct the previous map and restore the previous Player position.
- Map-local Yōma, manifestation progress, and room key-drop assignments are not persisted between visits; authored map content is recreated when revisiting.
- If one side of a generated stair pair is absent from a manifest, Geometry creates the missing counterpart at load time. Invalid UP/DN placement at the dungeon's outermost floors is rejected.

CORE resolves the selected BMP's manifest membership at startup and loads that full bundle when present. Other destination manifests are loaded on demand.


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

Export downloads every floor's BMP, legacy JSON sidecar, and plain-text mapdata sidecar. Authored wall profiles, line segments, and per-floor wall height are retained in both sidecar variants. It also downloads two manifests:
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

The **Smart Trace** mode is a drag-based wall-boundary tool. Press on the map and drag along grid intersections and tile edges; the cursor snaps to those points and edges, and the preview traces only the snapped boundary geometry. Turning between horizontal and vertical edges automatically joins them at their shared grid intersection. Release to commit the connected wall path. It is not a freehand stroke or a two-click straight line. JSON stores the resulting connected runs as `{ "kind": "segment", "x1": 3.5, "z1": 4.5, "x2": 3.5, "z2": 9.25 }` entries in the existing `walls` array; mapdata stores each run as `wallSegment=x1|z1|x2|z2`. Segment coordinates are finite tile-center world coordinates bounded by the map's outer edges (−0.5 through width/height − 0.5). Existing integer tile-center segments remain valid.

Wall height is authored per floor and shared by perimeter, profile, and smart-traced walls. The Designer provides a live cross-section preview, a 1–20 slider, and a whole-number input. JSON stores `wallHeight` at the root; mapdata stores `wallHeight=<integer>`. Old sidecars default to 3 world units. Runtime Architecture uses the authored height and the existing wall-thickness setting.

Black terrain cells are decoded as void cells and rendered below floor elevation. Their lower surface uses the selected Architecture void gradient (default `black`); the available presets are `black`, `sky`, `earth`, `stone`, and `blood`. `voidDepth` controls the lower surface elevation (default 2 world units), and `voidEdgeThickness` controls drop-face thickness (default 0.04 world units); both are independent of normal wall dimensions. Cardinally connected void cells are rendered as continuous surface regions so the gradient does not restart at every tile. The selected gradient is applied to those lower surfaces and their vertical drop faces. Floor-to-void boundaries receive vertical drop faces; outer map boundaries retain their normal perimeter walls. The Map Designer exposes the complete configuration in **Map Settings → Void Geometry**: all five material presets, void depth, and drop-face thickness. Values are stored per floor, included in both `.mapdata` and `.objects.json` exports, restored on import, and used by Geometry Authority when building the map. Explicit runtime build options can override saved values. This remains presentation geometry only and does not define collision, falling, traversal, or death behavior.

## Designer Toolbox layout

The Toolbox presents Terrain, Walls, Edge Markings, Room Markers, Selection, Objects, and Transitions as separate stacked, bordered sections. Each section has an independent disclosure header and can be expanded or collapsed without changing the state or contents of other sections. Sections start expanded. Tool-specific guidance is provided through contextual tooltips on the relevant controls and tools rather than persistent explanatory paragraphs in the Toolbox.
