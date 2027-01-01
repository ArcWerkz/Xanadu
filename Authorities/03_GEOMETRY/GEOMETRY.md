## Object-owned deceptive states and candle links

The Map Designer exposes deceptive state in the selected object's Properties panel rather than a separate Falsifier selection workflow. Selection mode can inspect and move placed props/room markers, backdrop anchors, Player Position / Battle Player / Preview Player markers, transitions, door-edge runs, wall profiles, and Smart Trace segments. False Door properties allow the designer to manually link False Candle placements and choose `all` (any activation order) or `sequence` (authored order). The Designer writes these links as `candleRequirement=doorTarget|mode|candleTarget;candleTarget` mapdata records; Dungeon Builder parses and validates them. Selection dragging and object erasure preserve or remove the associated deception record with the owning door/wall geometry. Browser interaction and XMAP round-trip verification remain outstanding.

- In Sequence mode, the order in which the designer checks candles is the required activation order; the Properties panel displays the assigned sequence numbers. Uncheck and recheck a candle to reposition it in the sequence. In `all` mode, order is irrelevant.

## False Wall visual feedback

The Map Designer now draws a highlighted overlay for False Wall states on both authored wall profiles and Smart Trace segments. This is an editor-only visual indicator; the underlying wall geometry and deception records are unchanged. Browser visual testing remains outstanding.

## Authored False Door candle requirements — runtime contract



- A `falseDoor` deception may include `candleRequirements: { mode: "all" | "sequence", candles: [placementTarget, ...] }`. Each placement target must identify an authored `falseCandle` state using the full `p:x,z,slot,direction,type` target key.

- The False Door owns the link list. A candle may appear in no more than one False Door's list. `all` mode requires every listed candle to be extinguished, in any order. `sequence` mode requires the listed order; a wrong activation relights every candle in that door's list and clears their persisted extinguished state.

- Unlinked False Candles retain their existing chest/Stalker event behavior. Doors without an authored requirement list do not acquire candles through proximity or random selection.

- Dungeon Builder **1.7.15** validates the contract; CORE evaluates it at runtime. The current Designer UI/serialization does not yet expose the link list or mode, so authored records currently require a compatible sidecar source rather than the Designer workflow.

- Source inspection only; browser and gameplay behavior remain unverified.



## Dungeon Map Designer Settings panel repair

- The Settings sidebar is an explicit workspace overlay controlled by its `aria-hidden` state; opening, closing, and Escape dismissal now share one state setter so visibility and the button's expanded state cannot drift apart.
- The sidebar's native `details` sections use block layout, preserving the browser's closed-section behavior; only an opened section displays its controls. The panel has an explicit stacking level and bounded, independently scrollable height.
- Existing Map Settings controls, IDs, and their action handlers are preserved. No Authority version or map-format version changed.

## Dungeon Map Designer — File menu and map interchange

The File dropdown is positioned immediately to the left of the Toolbox controls.

- **Open Map** decodes one XMAP archive, or one BMP with an optional matching `.mapdata` or `.objects.json` sidecar, into a staged candidate. A YES / NO confirmation describes the replacement before the active working document changes. BMP sidecar data is restored into the working floor, including placements, walls, deceptive states, transitions, and backdrop paint where those records are present.
- **Export Map · XMAP** retains the existing whole-dungeon archive export.
- **Export Map · BMP** exports the active floor as a raw BMP plus its matching `.mapdata` sidecar. The sidecar preserves editor data that the bitmap channels cannot encode.
- **Share Map** builds an XMAP file and invokes the operating-system file share sheet when Web Share file support is available. Otherwise, it downloads the XMAP; availability of email or Bluetooth depends on the device and installed share targets.
- **Git-commit** writes the current whole-dungeon XMAP as one file into `Authorities/03_GEOMETRY/MAPS/` on a branch selected from the live GitHub branch list. `Designer/map-suite` is preselected when available. It requests a GitHub fine-grained token at action time and shows an explicit YES / NO confirmation with the selected branch and exact path. The token is used only for the request and is not saved in browser storage or map data. The token requires Contents: Read and write access to `ArcWerkz/Xanadu`. Existing map files are updated by supplying their current blob SHA.
- **Import BMP** stages only raw BMP terrain and edge channels, then requires YES / NO confirmation before replacing the working document; it deliberately does not load sidecars.
- **Inspect cached preview** reads the existing Map Snapshot Cache through its read-only lookup API.
- **Cache working XMAP** appends an immutable XMAP revision to the Designer's separate IndexedDB cache after YES confirmation. **Restore cached XMAP** validates the latest cached revision and requires a separate YES confirmation before replacing the working document. Existing revisions are not overwritten or deleted.

The Git action commits one XMAP file per operation. It does not upload a loose BMP/sidecar pair or commit multiple files atomically. Browser network access and GitHub authorization are required.

Verification: source checks confirm file routing, staged import confirmation, append-only cache writes, read-only snapshot-cache access, branch enumeration, selected-branch destination lookup, and selected-branch upload payload. The Git token is not persisted. Authenticated GitHub upload, browser file-picker/share-sheet interaction, and browser IndexedDB interaction remain unverified.

## Dungeon Map Designer toolbox layout

The left toolbox is an icon-led, two-column dock. Each tool group is an independent collapsed panel with a distinct icon; the group name and purpose are exposed through the shared hover/focus tooltip and accessible label. Opening an icon reveals that group's existing controls in a separate, width-preserving panel beside the dock. The tool palettes and their controls remain inside their original group containers; the layout change does not alter tool IDs, mode routing, map data, or authoring behavior. Panels are closed by default so the canvas retains workspace width.

## Dungeon Map Designer — directional rotation handles (implemented)

The Designer uses one red-arrow rotational handle for every authored placement that has a meaningful facing or mounting direction. The handle is a canvas editor control; it does not add a gameplay authority or alter runtime object transforms.

- **Player Position, Battle Player, Preview Player:** cardinal facing (North/East/South/West). Each marker retains its own `direction` value and can be rotated by dragging its on-map handle. Preview Player handle dragging now uses the correct marker discriminator and no longer references an undefined variable.
- **UP/DN stairs:** cardinal facing. The handle appears on the selected stair; rotating it updates the paired stair on the adjacent floor to the same facing.
- **Wall-mounted torches:** cardinal edge mounting (N/E/S/W). Select the torch and drag its handle to move it clockwise/counter-clockwise around the tile. The existing double-click rotation remains available.
- **Pillars:** edge mounting (N/E/S/W) or corner mounting (NW/NE/SE/SW). The handle supports both four-way cardinal and four-way diagonal orientation. The existing double-click rotation remains available.
- **Area Portal Pair** remains omnidirectional and has no facing handle. Centered props (chests, candles, Old Hag) and room markers have no authored directional orientation and are not rotatable. Doors and wall profiles remain aligned to their authored grid edges/profiles rather than receiving free-rotation handles.

Placement rotation updates only the existing placement slot/direction key. It preserves the tile, object type, chest settings, and associated deception metadata. The existing JSON sidecar and mapdata `slot`/`direction` fields already serialize all supported cardinal and corner values; no map-format migration or Dungeon Builder / World Instance change is required. Pointer-up and pointer-cancel handling is scoped to the initiating pointer so unrelated pointer events cannot terminate an active rotation drag.

Verification: both Designer inline scripts pass JavaScript syntax parsing; static checks cover cardinal/corner handle mapping, Preview Player dispatch, placement-key updates, and pointer ownership. No live browser Designer interaction test was performed.


## Object-owned deceptive states — implemented authoring contract

The Map Designer exposes deceptive state in the selected object's Properties panel; there is no separate Falsifier tool or target-selection workflow. Selection mode can inspect placed props, door edges, wall profiles, and Smart Trace segments. False Door properties manually link existing False Candle placements and select `all` or `sequence` mode. The door owns the requirement list, and each candle can be linked to no more than one door. State validation retains the existing placement-type and door-run constraints.

Mapdata stores state as `deception=target|state` and door links as `candleRequirement=doorTarget|mode|candleTarget;candleTarget`. The Designer's mapdata/XMAP import and export preserve these records; Dungeon Builder **1.7.15** validates the link references and carries them into floor data. Runtime CORE consumes authored links rather than proximity or random association. Browser interaction and XMAP round-trip testing remain outstanding.


## Historical Falsifier design contract — superseded by implementation above

The Falsifier Tool is an authoring/editor control, not a gameplay authority. Its visual is a black open square with a one-tile footprint. Placing it over an eligible authored object converts that object into the selected deceptive/trick state. A dropdown selects the state to apply so door-state variants remain explicit and unambiguous.

The named deceptive states covered by the current design are False Wall / False Door, False Candle, Booby Trapped Chest, Booby Trapped Door, and Magically Sealed Door. False Door and False Wall remain separately named until their exact relationship is clarified. The tool must not infer or silently substitute one for the other.

False Candle / False Door association constraints are runtime design rules carried by the authored objects: a corresponding candle may be no more than 75 tiles from its door and no more than one floor difference away. Multiple candles may be assigned to a door; when multiple doors are in range, the required candle associations are rolled per door. The authoring tool selects and records deceptive states; runtime authorities remain responsible for validating associations and resolving interactions.

The implemented Falsifier Tool and mapdata serialization are described in the implementation section above; this historical design text is superseded.


# GEOMETRY Runtime Dossier

## Scope and authority

Geometry Authority coordinates map parsing, structural planning, architecture construction, and material resources for the active World. It reports version **1.6.10**. The Dungeon Builder reports **1.7.14**; Architecture reports **1.1.1**. World Instance reports **1.7.48**.

Geometry Authority depends on Spatial Authority and the active World scene. It creates the Dungeon Builder and Architecture systems, initializes Material Authority/resources, and exposes map loading, dungeon loading, plan building, and world-rebinding operations.

## Stalker Battle Map room type — implementation status

The dedicated Stalker room is a distinct Battle Map floor type, `stalkerRoom`, with dark-grey terrain `#404040`. It is parallel to the standard yellow `battleRoom` and red `bossRoom` types, not a color variant of the standard room. Designer presets, Free Draw terrain painting, floor metadata, map parsing, and room-footprint sizing recognize the dedicated type. Legacy `battleRoomDark` records are normalized to `stalkerRoom` during loading; new exports use `stalkerRoom`.

CORE_ENTRY **1.9.200** requires Stalker-category encounters to arrive on Stalker Room terrain, rejects non-Stalker encounters in that room, and retains Boss Room / standard Battle Room eligibility. Supporting non-Stalker enemies may accompany a Stalker encounter. The exploration `stalkerSpawnMarker` and Mimic Chest markers remain separate encounter triggers and are not Battle Map room types.

Current Dungeon Builder version: **1.7.14**. World Instance version: **1.7.48**.

## XMAP runtime room snapshots

CORE discovers and decodes XMAP archives during game launch, then invokes MAP_SNAPSHOT_CACHE.js once per discovered archive. Each XMAP must designate exactly one `previewFloor` and one `previewPlayer` position. The cache constructs an isolated World Instance in preview-only mode, builds the entire designated floor and its authored placements, attaches the generated Boss Yōma model for each Boss Marker, and applies the Preview Player through the World Instance's normal `setPlayerPosition` path, then captures one 960×540 WebP frame using that same first-person camera and cardinal facing. The Designer temporary preview uses the identical path; neither renderer reconstructs a separate camera pose.

Snapshots are stored persistently as WebP Blobs in IndexedDB (xanadu-map-snapshots), keyed by the XMAP dungeon ID. Cache identity includes the designated Preview Floor ID, its complete render data, Preview Player coordinates/facing, and snapshot version 1.1.2. Matching records are reused; changed floor content, camera pose, or a bumped snapshot version triggers regeneration. The Main Menu map selector continues to retrieve the cached image by the XMAP dungeon ID. Legacy BMP, .mapdata, .objects.json, and .dungeon entries continue through the existing logical 2D canvas preview path unchanged.

The snapshot renderer is deliberately isolated: it does not move the active camera, alter Player state, attach preview geometry to the live scene, or start an exploration render loop. MAP_SNAPSHOT_CACHE.js owns persistent generation and cache access; WORLD_INSTANCE.js owns the one-frame render operation. The Designer's Preview control is a separate, temporary render of the current unsaved editor state; it does not call the cache writer, and closing it releases the WebGL instance and temporary image URL.

## Map inputs and parser contracts

Dungeon Builder supports three related map data paths:

1. A legacy BMP map with an optional matching `.objects.json` sidecar.
2. A BMP map with an optional matching `.mapdata` sidecar.
3. A `.dungeon` manifest that lists an ordered set of floors, each referencing its BMP and selected sidecar format.

The BMP parser accepts the established uncompressed 24-bit BI_RGB format with odd pixel dimensions of at least 9 by 9. The image dimensions encode a logical map of `(pixelWidth - 1) / 2` by `(pixelHeight - 1) / 2` cells. Terrain and edge colors are parsed separately; unknown/transparent pixels and invalid map dimensions are rejected.

The terrain palette includes black, corridor gray, room brown, beige start-room terrain, light-pink Safe Room terrain (#F4B6D2), blue water, and three distinct Battle Map room types: yellow Battle Room terrain (#FFFF00) for standard encounters, red Boss Room terrain (#C00000) for Boss Yōma, and dark-grey Stalker Room terrain (#404040) reserved exclusively for Stalker encounters. The Stalker Room is its own terrain and `battleFloorType` value (`stalkerRoom`), parallel to `bossRoom`; it is not a visual variant of the standard Battle Room. All three use the same authored Battle Map sizing, Battle Player placement, and encounter-room capacity rules. CORE validates the encounter category against the Battle Player tile and resolved room profile. Green unlocked-door and red locked-door edges remain separate edge markers. Authored placements and transitions are stored in sidecars rather than inferred from visual presentation.

The JSON sidecar format is `XANADU_DUNGEON_OBJECTS_V1`; the plain-text mapdata format is `XANADU_MAPDATA_V1`; the plain-text dungeon manifest format is `XANADU_DUNGEON_V1`. Both sidecar formats persist per-floor `voidSettings` (`voidDepth`, `voidEdgeThickness`, and `voidMaterial`), with defaults of 2, 0.04, and `black`. Older sidecars without these fields remain compatible. Parsers validate dimensions, placement coordinates/types/slots/directions, Player start placement, transition records, manifest floor ordering, floor naming, and transition consistency.

### Obelisk Safe Room authoring

The Dungeon Map Designer includes a light-pink `safeRoom` terrain and a centered `obelisk` room marker rendered as a black upward-facing triangle. The Obelisk marker must occupy a Safe Room tile; a floor may contain only one Obelisk and must include another eligible ordinary room for same-floor relocation. Dungeon Builder validates the marker and terrain in both JSON and plain-text mapdata sidecars. Safe Room terrain uses the same World Instance material target as the beige Player start room. The Obelisk is instantiated by CORE as a Talk NPC; its current room suppresses enemy encounter checks and clears Conditions on entry. On failed Transmog, runtime moves the Obelisk and transfers Safe Room terrain/material assignment to another eligible room on the same floor.

## Preview Floor authoring contract

Every exported XMAP contains exactly one floor with role `previewFloor`. That floor remains an ordinary playable floor with its normal terrain, wall profiles, edge markings, transitions, and object placements. It also contains exactly one `previewPlayer=x|z|direction` record on walkable terrain. Preview Player is distinct from the exploration Player start and supplies the first-person camera position and cardinal facing for both the Designer render and the in-game cached thumbnail. Other floors cannot contain a Preview Player. Dungeon Builder validates the role, marker, walkable tile, and direction when decoding XMAP data, and enforces single-floor cardinality when encoding. Pre-contract XMAP archives remain loadable but do not receive a runtime thumbnail until re-exported with the new Preview Floor contract.

The Designer's **PREVIEW** action renders the current Preview Floor configuration in a temporary pane using the World Instance camera after applying the authored Preview Player position through `setPlayerPosition`. Re-rendering uses current edits. Closing the pane discards the image and shuts down the isolated preview renderer; nothing is written to IndexedDB or the XMAP archive until the author exports the map.

## Structural map behavior

- A Player start position is separate metadata with tile coordinates and cardinal facing.
- Boss markers register a physical Boss Yōma model and a contact-triggered manifestation. Stalker Spawn and Stalker (Mimic Chest) markers are room-condition triggers: 11 successful steps inside the marked room arm an ambush warning, and the next successful step triggers the encounter. The Mimic Chest variant adds a non-interactive chest prop.
- Rusty Key, Silver Key, and Boss Key markers are assigned to successive Yōma spawns in their room.
- Consecutive red `locked` and green `unlocked` edge segments are independently grouped into physical doors: one segment is single, two are double, and three or more are grand/triple. Red doors begin locked and require the matching Rusty, Silver, or Boss Key; successful unlock consumes the key but leaves the door closed. Green doors begin unlocked and closed. Falsifier door states are constrained by run color and width: Blocked Door is 1 or 3 red segments and cannot be unlocked, lockpicked, dispelled, demolished, or restored open; Magically Sealed Door is 1 or 3 green segments; False Door and Booby Trapped Door are lockpickable and require exactly 2 red or green segments. Both types use the same inspection and Talk-menu **OPEN** interaction. Door edges are structural openings: their grid-edge intervals are reserved when collinear authored wall runs are built, and each opening receives aligned jambs and a header using the floor's wall height and wall thickness. The door panel sits inside this frame; opening it hides the panel without removing the frame. Yellow Yōma wall edges remain separate.
- Yellow Yōma wall-edge segments are grouped into continuous collinear Nurikabe runs. Gaps and changes in line/direction split runs.
- Dungeon manifests preserve explicit floor order and can mix JSON and mapdata sidecars across floors.
- Stair counterparts are derived from adjacent floor indexes and matching coordinates; UP/DN stairs share one cardinal facing. Area Transitions store two distinct endpoint tiles and an optional destination map/floor/transition assignment. They are omnidirectional and activate from either endpoint regardless of approach direction.
- World Instance renders a purple, passable cylinder at every authored transition point: one point for each stair transition and both endpoints for each Area Transition. Each marker has a 0.8-unit diameter within its 1-unit tile and spans the configured room height. A separate derived 1×1 tile footprint is registered as a placement obstacle for runtime-spawned actors and dynamic chest props; it is not added to Player movement occupancy, so transition tiles remain traversable. `getTransitionFootprints()` exposes immutable footprint records through World Authority. Runtime staircases remain 1×1×1 tile assemblies with three graduated treads and paired banisters; UP remains blue and DN remains green.
- The Designer rejects new room-marker and object placements on transition footprint tiles, prevents new stair pairs from overlapping existing placements/transitions on either paired floor, and rejects overlapping Area Portal endpoints. Moving a transition checks the destination footprint on its paired floor(s); moving an object onto an existing transition footprint is rejected. Imported legacy records are preserved rather than rewritten.

Geometry validates and produces structural plans. World Instance constructs and owns the active world-space scene and objects; CORE coordinates map transition lifecycle and content registration.

## Dungeon Map Designer directional editing

The standalone Dungeon Map Designer owns the editor interaction for authored facing; this is not a Geometry runtime transform or a new gameplay authority.

- Any authored object whose data contract requires a cardinal facing or a directional entry/arrival side is eligible for the shared red-arrow handle. The current map data model's facing-sensitive authored elements are Player Position and UP/DN stair transitions.
- Select a stair in the Transition Registry. A compact red arrow appears on that selected stair; click-dragging the arrow snaps to North, East, South, or West. The larger invisible hit area improves pointer access without enlarging the visible glyph or obscuring neighboring tiles.
- Each handle changes only the existing authored direction field (`startPosition.direction` or transition `facing`). It does not change tile coordinates, endpoint coordinates, placement slot, object position, scale, or any other transform. Undo records the direction edit.
- The generated stair counterpart on the adjacent floor receives the same facing. The facing remains part of the existing JSON and mapdata transition records; no sidecar migration or new orientation field is introduced.
- New stairs default to North. The Transition Registry reports the selected stair's current facing; the former Facing dropdown is removed.
- Area Portal Pair endpoints are entry points but intentionally omnidirectional: either endpoint activates on contact from any approach direction. They therefore do not display a facing arrow and do not gain a facing requirement.
- Torch and Pillar placement `direction` identifies their edge/corner mounting slot. They now use the same red-arrow editor handle with cardinal edge and diagonal corner orientations; this edits the existing placement slot/direction only and does not change runtime transform semantics.

The eligibility rule is semantic rather than tied to a visual category: if a future map object introduces a real directional facing or directional entry side, it should use the same editor handle rather than adding another facing dropdown.

## Destructible False Wall geometry — World Instance 1.7.29

False Wall DEMOLISH is a geometric cutout operation, not deletion of the full authored wall run. World Instance cuts an opening from floor level to **2.0 world units high**, across the target's horizontal footprint and through the wall's full thickness. The Map Designer human scale reference is 1.6 units; the resulting opening therefore clears that model while retaining the wall above it as an upper lintel. Adjacent wall geometry remains intact.

The cutout is represented in the wall mesh itself. Multiple destroyed False Wall targets on one wall are combined as separate horizontal cutout intervals. Persistent-state restoration removes only the matching cutout and rebuilds the remaining wall geometry from its original mesh.

## Architecture construction

`ARCHITECTURE.js` builds connected recessed-void surfaces. The active World Instance owns floor rendering, exposed floor side faces, authored wall rendering, and doorway frames. Door-edge intervals are shared with collinear authored wall runs so openings remain aligned. It does not generate perimeter walls from exposed floor boundaries.

## Material pipeline

Material Authority coordinates Material Registry, Session Cache, and Material Processor.

- Material identity and source-set identity are separate.
- Diffuse is the required texture input; specular, ambient occlusion, and normal maps are optional.
- Material Blob stores validated image inputs and their source references.
- Material Resources resolves repository-relative texture assets and creates source sets.
- Material Processor loads/validates image resources, prepares texture maps, creates Three.js materials, and supplies fallback textures when source inputs are absent or invalid.
- Session Cache owns session resources and object URLs and disposes owned cached values on replacement, removal, clear, or shutdown.
- Rendering Authority applies the resulting materials to registered World meshes.

The current registry includes floor, start-room floor, wall, and pillar material identities. The floor and wall source sets have repository texture assets; start-room texture input remains unset and uses the standard floor fallback.

## Authored wall geometry

The Dungeon Map Designer keeps floor terrain, edge markings, and authored wall geometry as separate layers. Wall data is independent of BMP terrain colors and remains compatible with older `.objects.json` and `.mapdata` sidecars that omit wall records.

Each logical tile can contain one authored top-down wall profile: `slash` (lower-left to upper-right), `backslash` (upper-left to lower-right), `leftBracket` (three-sided return open right), or `rightBracket` (three-sided return open left). The 1×1, 3×3, and 5×5 brushes paint profiles continuously; Subtract removes profiles without changing terrain, edges, or placements.

The **Smart Trace** wall mode is a drag-based boundary tool, not a two-click straight-line tool. Pointer movement magnetically snaps to the map's grid intersections and horizontal/vertical tile edges; the preview follows those snapped points and edges only. When the trace turns from one edge orientation to another, the editor inserts the shared grid intersection so the resulting path remains connected and orthogonal. Pointer-up commits the traced path as continuous wall segments. The tool is independent of the four preset profiles; Subtract can remove traced segments by clicking their rendered line.

The wall-height control is per floor and applies only to authored profile and smart-traced walls on that floor. It never creates walls by itself. Its default is 3 world units; accepted values are whole numbers from 1 through 20. The numeric field and slider stay synchronized, and the cross-section preview updates live while scrubbing. Legacy sidecars without an authored height retain the default of 3. Doorway jambs and headers use the same authored wall height and wall-thickness alignment. When a door edge lies on an authored axis-aligned wall segment, the runtime splits that segment around the opening rather than drawing a wall through the door.

JSON sidecars store profile entries as `{x, z, profile}` and traced or manually authored segments as `{kind: "segment", x1, z1, x2, z2}` inside the existing `walls` array, with `wallHeight` at the sidecar root. Smart Trace records connected axis-aligned runs along map edges; coordinates may be fractional along an edge and use tile-center world coordinates (grid intersections are offset by −0.5). Runtime translates both endpoint axes by +0.5 into the floor-grid coordinate system before wall construction and door-opening matching; profile-wall coordinates remain tile-relative and are not shifted. Mapdata uses `wall=x|z|profile`, `wallSegment=x1|z1|x2|z2`, and `wallHeight=<integer>` records. Dungeon Builder validates finite endpoints against map boundary extents, endpoint distinction, profile names, and whole-number height, then passes profile-wall and line-segment descriptors to Architecture. Architecture constructs both using the authored height and existing wall thickness.

Black BMP cell centers are decoded into explicit void cells rather than discarded. Dungeon Builder keeps void cells separate from walkable floor tiles, places their surfaces at a configurable negative elevation (`voidDepth`, default 2 world units), and creates a vertical drop face only where a floor tile borders a void cell. Open floor boundaries remain open; no perimeter walls are inferred from floor boundaries. Void depth (`voidDepth`, default 2 world units) and drop-face thickness (`voidEdgeThickness`, default 0.04 world units) are independent of normal wall height and thickness.

The runtime merges cardinally connected void cells into continuous lower surface meshes, with one gradient spanning each connected region rather than restarting at every tile. Separate drop-face meshes render only at floor-to-void boundaries. They are recessed geometry, not room walls. The selected gradient is applied to both the lower surface and its vertical drop faces. The default material collection contains five reusable gradients: Black (default), Sky (blue to white), Earth (green to dark brown), Stone (white to gray), and Blood (black to blood red). Select a preset with the `voidMaterial` build option; all five are constructed and owned by Architecture. The Map Designer exposes all three settings in its per-floor **Void Geometry** panel and exports/imports them in both JSON and mapdata sidecars; Geometry Authority applies persisted map settings by default, while explicit build options override them. This is visual geometry only: void collision, falling, traversal, and death behavior remain undefined. Authored profile walls retain their existing behavior.

## Current boundaries

Geometry does not own combat, enemy selection, Yōma generation, Player progression, or UI/UX. The Map Designer remains an editor rather than a runtime authority. Its directional-handle interaction is documented here where it directly edits the existing authored transition contract; unrelated workspace presentation details remain in the Map catalogue workflow documentation.

## Source files

- `GEOMETRY_AUTHORITY.js`
- `DUNGEON_BUILDER.js`
- `MAP_SNAPSHOT_CACHE.js`
- `ARCHITECTURE.js`
- `04_MATERIAL/MATERIAL_AUTHORITY.js`
- `04_MATERIAL/MATERIAL_REGISTRY.js`
- `04_MATERIAL/MATERIAL_BLOB.js`
- `04_MATERIAL/MATERIAL_PROCESSOR.js`
- `04_MATERIAL/MATERIAL_RESOURCES.js`
- `04_MATERIAL/SESSION_CACHE.js`
- Map data reference: `MAPS/README.md`

## Authored chest accessory loot

Map-authored Chest placements may specify an accessory type (`head_face`, `ring`, `earring`, `brooch`, or `amulet`) and rarity (`Common`, `Rare`, `Brilliant`, `Prismatic`, or `Ancestral`). Either setting may be `random`. The settings are retained in decoded map placements and passed to the World Instance chest interaction. Old sidecars without these optional properties remain valid.

## Dungeon Map Designer Toolbox presentation

The left Toolbox groups Terrain, Walls, Edge Markings, Room Markers, Selection, Objects, and Transitions into independent, vertically stacked disclosure sections. Each section can be expanded or collapsed separately; all are expanded on initial load. Tool and control guidance is surfaced through contextual tooltips instead of persistent explanatory paragraphs in the Toolbox. This is editor presentation only and does not alter map data or runtime geometry.


## Stalker marker footprint presentation

The existing `stalkerSpawnMarker` is the sole room-ambush placement. CORE attaches the stale-blood-red paired footprint trail to that marker's existing room-step lifecycle; the trail appears behind the Player on the first successful in-room movement step, creeps along the recorded cardinal route as the Player moves, and stops while the Player is stationary. The 12th successful in-room step completes the approach and dispatches the existing Stalker manifestation. No separate footprint marker type or Designer tool exists.

## Map Designer runtime room-view module loading

The runtime Room View and Temporary Preview load their World modules (`WORLD_INSTANCE.js` and `MAP_SNAPSHOT_CACHE.js`) from jsDelivr at pinned Xanadu repository commit `328aa69b81386e99ec3d1123acf722e7982a66ef`. It must not import JavaScript modules from `raw.githubusercontent.com`: that host serves source as `text/plain`, which browsers reject for ES-module imports under strict MIME checking. The pinned CDN URL serves JavaScript with a module-compatible MIME type, and the module's relative `WORLD_ACTUATION.js` import resolves from the same repository commit. Advance the pinned commit when either runtime module or its relative dependencies change. This is module delivery only; room construction and World Instance behavior are unchanged.


## Authored room bounds

The Map Designer's Room Bounds tool authors explicit rectangular room identities independently of terrain painting. A bound is stored as `roomBounds=x1|z1|x2|z2` in the existing `XANADU_MAPDATA_V1` mapdata stream. Bounds are inclusive, at least 2×2 cells, in map bounds, non-overlapping, and may cover only `room`, `startRoom`, or `safeRoom` terrain. They persist through undo, floor cloning/switching, resize pruning, sidecar import/export, XMAP encoding/decoding, and preview map-data construction.

Dungeon Builder validates the collection and terrain coverage. CORE's `buildMapRoomLookup()` gives explicit bounds precedence, assigns room IDs to covered room-terrain cells, then uses connected-room detection for remaining cells. Door edges and authored wall segments continue to block automatic connectivity. Existing maps without room bounds retain their automatic room grouping.

## Map-Map authoring and XMAP contract

The Dungeon Map Designer stores Map-Map authored settings in the existing per-floor, version-1 `mapMap` envelope inside the XMAP `dungeon.json` payload. Map-Map does not create a parallel map format or persist generated renderer resources. Existing XMAP unknown-property and uncompressed ZIP-entry preservation behavior remains in the Designer/Builder paths.

Implemented Map-Map behavior:
- Per-placement Light and Ambient authoring values are stored in the floor's Map-Map data. Enabled Light settings support Point, Spot, Directional, and Area emitters in World Instance. Point/Spot use range and decay; Spot additionally uses cone angle and penumbra; Area uses width and height and does not support range falloff or shadows; Directional has no range falloff. The editor hides controls that do not apply to the selected emitter type. Directional shadow distance is a separate advanced control; warmth/coolness is available in the Light Editor.
- Ambient AO power is consumed by the runtime contact-occlusion path: it uses a surface AO texture when available, otherwise it samples the floor beneath the emitter and applies distance-attenuated contact occlusion. This is not a general-purpose ray-traced AO pass.
- The Map-Map environment control applies a procedural equirectangular studio environment for image-based illumination/reflections; it is not an imported HDRI asset or path-traced renderer.
- Candleholder emitter offsets are authored per centered candle placement and move the existing candle light, not the candle mesh.
- The Viewfinder builds an isolated temporary World Instance from current editor state, including unsaved Map-Map values. Its refresh is debounced (220 ms), and setting-only edits reuse the preview runtime through World Instance's in-place Map-Map update API.
- Stable material target IDs are registered for floor tiles, authored wall meshes, and pillars. Version-1 XML assignments in `mapMap.data.materialOverridesXml` apply profiles through the existing Material Authority/Resources pipeline and fall back to target metadata when cleared.
- A draggable crosshair on the main map canvas adjusts the selected enabled Light or Candleholder emitter's X/Z offsets without moving or rotating the source placement. Drag start records one undo snapshot.

These capabilities are distinct from unimplemented Map-Map work. Area emitters do not cast shadows; point, spot, and directional emitters use the existing shadow-map controls. The Viewfinder remains a captured image rather than a continuously interactive GL viewport. Zone footprint gameplay effects remain outside the runtime scope; full prop/model editing and snap-point editing are described separately in the Map-Map dossier.

Verification to date is source-level. Browser interaction, WebGL appearance, texture loading, and XMAP save/load round-trip testing remain outstanding. See the root `MAP_MAP_DOSSIER.md` for the pass-by-pass implementation record and persistence/runtime boundary.


## Smart Trace wall connection geometry — implemented

Smart Trace resolves its pointer anchor against each existing independent authored wall segment. Every segment exposes derived connection nodes at both endpoints, the quarter points, midpoint, and three-quarter point. A nearby pointer may attach to those nodes within 0.18 map-cell units; otherwise the existing grid-intersection fallback is retained. The snap test projects onto actual segment geometry and therefore also works for angled records.

Committed orthogonal runs retain their existing one-cell independent segment records. Angled runs are now accepted as independent segment records using the same coordinate convention and XMAP serialization. Coincident angled records are suppressed without merging or rewriting existing records. Connection nodes are derived at edit time and are not serialized, so Map-Map record identity and the existing wallSegment format remain unchanged.

Verification boundary: source-level checks confirm the snapping candidates, angled record path, and unchanged XMAP serialization. Browser pointer feel, 3D seam appearance, and measured performance have not been benchmarked.


## Backdrop Paint — presentational scenery

Dungeon Map Designer includes a separate Backdrop Paint layer. Presets are Village, Mountains, Forest, Ruins, and Junk / Clutter. Each painted tile persists as a `backdrop=x|z|preset|height|depth` record in XANADU_MAPDATA_V1; it does not change the underlying floor terrain, walls, placements, or navigation. Height is a vertical world-space offset; Depth offsets along the map Z axis. Both are editable per painted tile and validated to bounded numeric ranges. Runtime renders grouped InstancedMesh scenery in a dedicated presentational group, excluded from collision, placement obstacles, interaction, material targets, and gameplay registries.


Dungeon Builder **1.7.18** validates and carries Backdrop Paint records, deriving simple optional geometry descriptors from the preset IDs; missing geometry is a warning with a `null` fallback. World Instance **1.7.51** skips null-geometry scenery and renders available presets as non-colliding instanced scenery. The Map Designer's BMP/mapdata and XMAP loaders preserve backdrop records in the staged floor. CORE_ENTRY **1.9.203** carries backdrop records from XMAP, legacy mapdata, and legacy JSON sidecars into the runtime worldMap asset. Geometry Authority **1.6.11** likewise preserves backdrops when its direct loadMap() path parses either sidecar format. Both runtime handoffs default absent backdrop collections to an empty collection; toolbox preset definitions do not create scene instances.

Legacy JSON object sidecars may omit the placements array when no objects were authored. The Map Designer validator and Dungeon Builder normalize that absent field to an empty placement collection; a present non-array placements field remains invalid. This preserves strict validation for malformed data without requiring legacy files to serialize empty object arrays. Browser round-trip and runtime rendering tests remain outstanding.


## Object Properties inspector — object-owned state and selection

The Object Properties inspector exposes state on the currently selected object, door edge, wall profile, or Smart Trace segment. The separate Falsifier Select tool has been removed. False Door state exposes a manual checklist of authored False Candles and an `all` / `sequence` mode selector; candles already linked to another door are unavailable. Selection dragging moves door edges and wall profiles/segments while preserving their deception records. Erasure removes placements, transitions, door edges, wall profiles, and Smart Trace segments with their associated state. Candle movement updates its owning door's target list; candle erasure or clearing its state removes its link from that door.

The Chest Loot group continues to expose chest accessory type and rarity. Specialized object settings beyond the existing connected controls remain in their existing Map-Map or dedicated editing workflows; this pass does not claim a universal property editor for every specialized field.

Verification: source inspection confirms the separate Falsifier Select palette item and handlers are removed, object-state controls are in the Properties panel, and mapdata records include door-owned candle requirements. No live browser or XMAP round-trip test has been performed.

## Dungeon Map Designer — Map Settings panel containment fix
The Map Settings sidebar is a direct child of the workspace, not the map-scroll viewport. It overlays the workspace below the options bar and sizes against the viewport width, so narrow mobile grid columns cannot collapse the settings panel to the width of the map canvas. The map canvas remains inside the scroll/pan viewport. The existing Settings toggle, close control, settings sections, and control IDs are preserved. This is a Designer layout correction; no runtime Authority version or map-format version changed.


## Dungeon Map Designer dossier

The official Designer implementation record, current behavior, compatibility boundaries, implementation history, and verification ledger are maintained in [`DUNGEON_MAP_DESIGNER_DOSSIER.md`](DUNGEON_MAP_DESIGNER_DOSSIER.md). Update it after every Designer implementation pass.


## Map Authoring Suite — branch-aware commit workflow

The executable Designer is being developed on `Designer/map-suite`, created from `Performance/garbage-collection`. Its Git-commit action enumerates the repository's current branches after the user provides a fine-grained Contents token, presents the destination branch and exact XMAP path, and requires an explicit YES confirmation before creating or updating the single XMAP file under `Authorities/03_GEOMETRY/MAPS/`. The token is request-scoped and is not persisted. The existing Maps path is not user-editable. Authenticated API execution remains unverified. Open Map and raw BMP import stage their decoded data and require explicit YES / NO confirmation before replacing the active working document. The Designer can inspect existing Preview Floor snapshots read-only and keeps complete working XMAP revisions in a separate append-only IndexedDB cache; cache writes and restores require confirmation, and the UI exposes no delete/overwrite operation.

The Map-Map implementation boundary is maintained pass-by-pass in the root `MAP_MAP_DOSSIER.md`; the Maps README is the concise current data/runtime contract. The README must not describe completed Zone, AO, prop/structure editor, or staged-Recompile paths as unimplemented.


The Map-Map applet's Room View / Viewfinder, Prop Browser, Structure Editor, and Object Lighting / Ambient panes each expose POPOUT / DOCK controls. A popped-out pane is a movable, resizable in-application window that retains its existing DOM, controls, and renderer. Closing the applet returns all panes to the docked grid. This does not create separate OS/browser windows or alter Map-Map persistence.


## Dungeon Builder 1.7.14 — map-edge validation handoff

XMAP floor parsing passes the edge collection decoded from the floor bitmap through mapdata parsing into deceptive-door validation. Door-state target and contiguous-run checks use the supplied `mapEdges` collection. Callers that omit the optional parser argument retain the empty-edge default. Existing deceptive-door rules are unchanged.


## Map-Map WebGL UV painting — World Instance 1.7.48

The Map-Map Structure Editor's existing Three.js 0.180.0 WebGL scene supports direct UV-space brush painting on the selected runtime structure model. Pointer rays hit the actual cloned 3D mesh; hit UV coordinates are stored as authored brush dabs in the selected material layer. Brush color, UV radius, and opacity are captured per dab.

The existing World Instance material-layer pipeline reconstructs a 1024×1024 CanvasTexture from the authored UV stroke records and samples it in the material shader. The base Material Authority profile remains intact. Paint data is stored inside the existing mapMap.data.materialLayers XMAP payload; generated CanvasTexture and shader/GPU resources remain transient runtime resources and are disposed with their material clones.

Limits: 32 layers per target, 4,096 brush dabs per layer, normalized UV coordinates, and existing UV-mapped runtime targets only. The feature does not create a second renderer, alter material-profile assets, or change the XMAP envelope. Browser/WebGL painting, UV seam behavior, and XMAP round-trip remain unverified.

- Follow-up safety bound: World Instance also limits a material payload to 16,384 total UV paint dabs across all targets and layers, in addition to the per-layer and per-target limits.
