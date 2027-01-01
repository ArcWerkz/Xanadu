# Map-Map Dossier

## 2027-01-01 — Emitter-specific Light Editor and runtime contract

- The object Lighting pane is reached by selecting a placed object in the Designer and opening its Map-Map applet. Quick controls are Enable, Emitter type, Color, Intensity, and Range where the emitter supports distance falloff.
- The **OPEN LIGHT EDITOR** utility exposes position X/Y/Z and warmth/coolness for all types; Point/Spot decay; Spot cone angle/penumbra; Area width/height; and shadow settings for supported non-Area emitters. Directional lights expose a separate shadow-camera distance.
- World Instance **1.7.53** validates and applies range/decay only to Point/Spot, directional shadow distance only to Directional, and Area width/height without range falloff or shadows. Area-light shadow access is guarded because RectAreaLight has no shadow object.
- Ambient occlusion power is consumed as contact occlusion using a surface AO texture when available or a floor raycast/distance attenuation fallback. The environment control provides a procedural studio environment, not imported HDRI.
- Browser/WebGL rendering, shadow quality, and XMAP save/open round-trip remain unverified.

**Repository:** ArcWerkz/Xanadu  
**Working branch:** `Designer/map-suite` (branched from `Performance/garbage-collection`)  
**Authority area:** `Authorities/03_GEOMETRY/`  
**Status:** The specified Map-Map editor and runtime functions are implemented: XMAP persistence and extension preservation, Light/Candleholder authoring, room Viewfinder, per-target material overrides, Zone footprints, separate interactive 3D prop and structure model editors, a virtual vertex envelope fitted to the selected structure, direct 3D prop drag-and-drop attachment to envelope vertices, Material/Texture controls, prop pin/rotation configuration, and ambient-occlusion texture/surface attenuation. Browser/WebGL interaction verification remains outstanding. The integrated Map Authoring Suite adds detachable Map-Map panes, staged import confirmation, read-only snapshot-cache inspection, and an append-only working-XMAP cache with confirmed restore.

## 2027-01-01 — Room-isolated authoring and snapshot preview

- The top-right Viewfinder is a **rendered snapshot**, not a live manipulation viewport. Selecting a placed object resolves its authored room and renders a room-scoped scene snapshot. Switching between objects in the same room reuses the preview world instance; edits request a refreshed snapshot while the prior image remains visible during rendering.
- The snapshot scene is assembled from the selected room's tiles, edges, placements, walls, backdrops, and transitions. It does not intentionally show other rooms on the same floor.
- The lower prop browser remains the model/prop editing area. The larger structure workspace is for structure selection, material/texture authoring, transforms, mount points, and prop attachment.
- Object light/ambient/candleholder settings remain keyed by placement. Their records now carry a derived room owner. Prop configuration records also carry the selected room owner.
- Structure inventory and material target selection are filtered to the selected room. Structure snap-point IDs include room and structure-instance identity rather than grouping all same-type structures together. Runtime prop configuration rejects cross-room structure attachment.
- **Identity limitation:** current room ownership is derived from the authored room-bound array position (room-1, room-2, …), not a durable serialized Room ID. Reordering or deleting room bounds can therefore change derived IDs. Stable room identity remains a required follow-up before treating these IDs as long-term references.
- Source-level syntax checks passed for both inline scripts after this change. Browser/WebGL rendering and multi-room interaction remain unverified.

## 1. Purpose and boundary

Map-Map is an in-app utility for the Dungeon Map Designer. It adds room-specific visual, lighting, ambient-occlusion, event-footprint, and prop/structure configuration to an existing map without replacing, rewriting, or destructively transforming the underlying layout.

The Map-Map editor/application code belongs to Xanadu. Authored Map-Map configuration belongs inside the relevant `.xmap` file and must be available to the runtime parser. The utility itself is not serialized into the map.

## 2. Entry point

Clicking an object in the Map Designer opens the Map-Map applet for that object/room. This entry point must be integrated with the existing object selection and drag/move behavior; those existing interactions must not be broken. Exact activation handling is an implementation detail to resolve against the current event model, not permission to silently change established selection behavior.

## 3. Viewport 1 — room view

**Position:** top-right.

Displays the current room/section in runtime-like state within the Viewfinder capture, using a GL-preview-like presentation. It is used for mood and atmosphere work.

### 3.1 Light

Configure the selected object's light:
- Enable/disable and select Point, Spot, Directional, or Area emitter type.
- Color and intensity are available as quick controls.
- Range is available only for Point and Spot emitters; Directional and Area emitters do not use range falloff.
- The Light Editor exposes emitter position, warmth/coolness, Point/Spot decay, Spot cone angle and penumbra, Area width and height, and shadow controls where supported. Directional lights use a separate shadow-camera distance rather than range falloff.
- Area emitters do not cast shadows. Directional emitters do not use distance falloff.

### 3.2 Candleholder

Moves/positions a light source. The emitter is a persistent object, distinct from non-object Light configuration.

### 3.3 Ambient

Sets ambient-occlusion power. AO uses a texture file when available; otherwise it falls back to surface attenuation using light-to-surface sampling.

### 3.4 Zone

Places event types in the room, including traps and triggers. The configured event footprint is visualized as a short, semi-transparent volume.

Zone footprint is tile-based, not duration-based. Selecting Zone opens a side utility containing a preconfigured tile grid. Clicking grid squares fills or clears them to define the footprint. The live room model updates to reflect the currently configured tile footprint. The footprint belongs to that event instance in that room. No default dimensions or automatic footprint sizing are specified.

## 4. Viewport 2 — prop browser

**Position:** bottom-left.

- A list is populated with each map marker or object.
- Two toggles appear beneath the attached viewport; their labels and behavior remain unspecified.
- A smaller viewport is attached adjacent to the prop list. Dragging an object marker into it displays that object's WebGL model preview.
- Vertically oriented, book-spine-like controls on the left side of the list are labeled **Material** and **Texture**.

Do not invent toggle semantics or additional controls.

## 5. Viewport 3 — structure editor

**Position:** bottom-mid-right, with a larger prop configuration pane at bottom-right.

Initially displays the clicked room structure object in GL (for example, a wall or pillar). The user styles a prop, then drags it into the larger pane to snap/configure it in relation to the room structure.

### 5.1 Controls

Controls appear along the top; a list appears on the right.

- **Material:** applies a structure-object-specific material override, replacing the internal texture file only for the selected object.
- **Generate Snap Points:** generates virtual vertex points by subdividing the assumed volume into fractal quadrants or another suitable geometric polygon shape.
- Generated snap points are virtual and can be dragged.
- **Enable Snap Mode:** permits a prop to be dragged and snapped to any generated point.
- **Clear Snap Points:** removes all generated snap points.
- **Edit Prop:** provides rotation. Every prop has a singular pin vertex by which the prop's shape/function is anchored.

### 5.2 Structure list

Lists structure objects present in the current room, such as walls, doors, doorframes, and floor tiles, with one entry per type. Selecting an entry changes the structure object displayed in the viewport. The list is restricted to the current room.

## 6. XMAP persistence and runtime contract

Map-Map data must be stored inside the `.xmap` file so runtime can parse and apply it.

The data is additive refinement of the existing layout:
- Preserve existing map layout and geometry data.
- Do not rewrite, flatten, convert, or replace the underlying layout as a side effect of Map-Map editing.
- Keep Map-Map authored data associated with its relevant room/floor and object/event instance.
- Runtime consumes the authored data; runtime does not need the editor utility.
- Existing XMAP files without Map-Map data must remain loadable.
- Archive read/write must preserve existing XMAP entries and unrelated/unknown extension data.
- Map-Map data needs an explicit, versioned representation and validation before runtime use. The exact archive entry name and schema must be selected only after inspecting the current XMAP manifest, parser, encoder, and compatibility rules.

## 7. Existing implementation constraints to audit before coding

The current Map Designer already has object selection and drag/move behavior. Map-Map activation must be reconciled with those interactions without breaking them.

The current geometry implementation exposes XMAP parsing/encoding and mapdata parsing through Dungeon Builder. Before changing runtime or archive code, inspect the actual `.xmap` archive schema and read/write path. Do not assume a ZIP entry name or append an extension payload without verifying the current format.

Map Designer floor cloning, undo/history, load, and save paths must be audited before adding Map-Map state so the new data survives normal editing operations and does not mutate the base layout.

## 8. Implementation sequence

1. Confirm this dossier's location and the current branch/source state.
2. Inspect the XMAP archive manifest, parser, encoder, and all Map Designer floor clone/load/save/history paths.
3. Define the versioned Map-Map payload and validation rules against the verified XMAP structure.
4. Implement persistence and runtime parsing without changing existing layout semantics.
5. Implement the Map-Map applet and integrate its entry point with existing object interactions.
6. Implement the three viewports and the specified controls, including tile-grid Zone editing and live preview updates.
7. Update the relevant Authority documentation and version numbers alongside implementation.
8. Verify backward compatibility, round-trip preservation of unrelated XMAP data, Map Designer undo/load/save behavior, runtime parsing, and object selection/drag behavior.

## 9. Current status and exclusions

The dossier records implementation status by pass. Completion is not claimed while specified editor or runtime functions remain outstanding.

Not specified and therefore not authorized by this dossier:
- New event types or event execution semantics beyond placing event types already supported by the project.
- Names or meanings for the two prop-browser toggles.
- Default Zone footprint dimensions.
- A new material/texture asset pipeline.
- Changes to the underlying map layout format beyond an additive, versioned Map-Map payload within XMAP.
- Broad renderer, lighting, AO, input, or runtime architecture rewrites.

## 10. Verified repository baseline — 2026-12-29

The dossier was created on `Performance/garbage-collection` at the repository root as `MAP_MAP_DOSSIER.md`. The following source facts were checked on that branch before implementation:

- `Authorities/03_GEOMETRY/GEOMETRY_AUTHORITY.js` exports Geometry Authority **1.6.7**.
- `Authorities/03_GEOMETRY/DUNGEON_BUILDER.js` declares Dungeon Builder **1.7.7**.
- Geometry Authority's `loadDungeon()` already loads `.xmap` archives through Dungeon Builder's `parseXmapBuffer()`; `buildDungeonFloor()` passes the decoded floor into `buildMapPlan()`.
- XMAP currently uses the `XANADU_XMAP_V1` JSON payload (payload version 1) inside a ZIP archive. Each floor record currently carries index, id, role, instance mode, base64 bitmap, and mapdata text. The parser decodes the bitmap and mapdata into a floor object.
- The current encoder reconstructs the version-1 payload from its supplied floor inputs and writes a ZIP containing the current XMAP payload entry. The parser reads that named entry. Therefore, preservation of arbitrary ZIP entries or unknown payload properties is **not currently established**; the earlier compatibility requirement must be implemented deliberately rather than assumed to be satisfied by the existing encoder.
- `parseMapDataText()` is a strict parser for the `XANADU_MAPDATA_V1` sidecar. Map-Map should not be mixed into this strict record grammar without a separately agreed schema and compatibility strategy.
- `DUNGEON_MAP_DESIGNER.html` currently clones floor state in `cloneFloor()` and restores it in `loadFloor()`. The clone currently covers cells, edges, walls, placements, chest settings, deceptions, player positions, transitions, and floor settings; it has no Map-Map field.
- Existing selection help states: click to select, drag to move, right-click to delete, and double-click or the rotation handle to rotate torches and pillars. The canvas pointer handlers use pointer-down for selection/drag and double-click for rotation. A simple click-to-open Map-Map would collide with current selection semantics unless activation is carefully separated.

### Implementation implications

1. The XMAP envelope/schema needs an additive, versioned Map-Map field or extension strategy, with explicit handling of old version-1 files and unknown data preservation. Do not silently bump or reinterpret XMAP format without compatibility tests.
2. Map-Map floor state must be included in floor cloning, active-floor synchronization, floor switching, undo snapshots, import/load, and save/encode paths.
3. The click entry point must preserve selection and drag behavior; no interaction change should be made until the full pointer flow and desired activation gesture are reconciled.
4. Runtime parsing must expose validated Map-Map data to the relevant runtime consumers. Merely storing the payload in XMAP is not runtime integration.

**Implementation state:** no runtime, editor, or XMAP source files have been changed in this pass. This section records verified constraints and does not claim feature completion.


## 11. Implementation pass 1 — versioned XMAP persistence foundation

**Branch:** `Performance/garbage-collection`

### Changed source files

- `Authorities/03_GEOMETRY/DUNGEON_BUILDER.js` — Dungeon Builder **1.7.8**.
  - Added optional per-floor `mapMap` payload support inside the existing `dungeon.json` XMAP payload.
  - Payload envelope is `{ version: 1, data: { ... } }`.
  - Validates the version and object shape; rejects non-JSON-compatible data and payload data over 4 MiB per floor.
  - Old XMAP files without `mapMap` remain valid and decode to `mapMap: null`.
  - XMAP encoding writes the optional field only when present.
  - `buildMapPlan()` exposes decoded data as `plan.mapMap` for runtime consumers.

- `Authorities/03_GEOMETRY/DUNGEON_MAP_DESIGNER.html`
  - Added per-floor Map-Map state.
  - Included the state in floor cloning, active-floor synchronization, floor switching, undo snapshots/restoration, XMAP import, and XMAP export.
  - Import and export validate the same version-1 envelope and 4 MiB data limit.

- `Authorities/03_GEOMETRY/GEOMETRY_AUTHORITY.js` — Geometry Authority **1.6.8**.
  - Advanced the Authority version for the changed Geometry runtime data contract.

### Verification performed

- Re-fetched all three changed source files from the authorized branch and confirmed the expected version, parser, encoder, runtime-plan, clone, undo, floor-load, and import/export hooks are present.
- This was a source-level consistency check only. No browser execution, XMAP round-trip fixture, automated test suite, or runtime scene consumer test has yet been run.

### Remaining work — not claimed complete

- The Map-Map applet and its three viewports are not implemented yet.
- No authoring controls currently populate the `mapMap.data` object.
- Light, Candleholder, Ambient, Zone, prop material/texture, snap-point, and prop-editing behavior are not yet wired.
- Runtime parsing exposes the validated payload on the map plan, but no renderer/runtime subsystem currently consumes its lighting, AO, zone, or prop semantics.
- Unknown top-level payload properties and unrelated ZIP entries are not yet round-trip preserved by the editor's current archive reconstruction path. The compatibility/preservation requirement in Section 6 remains open and must be addressed before claiming full XMAP extension preservation.

**Pass 1 outcome:** the versioned storage and floor-state transport foundation is implemented. This is not completion of the Map-Map utility.


## 12. Implementation pass 2 — preserve unknown XMAP payload and archive data

**Branch:** `Performance/garbage-collection`

### Changed source files

- `Authorities/03_GEOMETRY/DUNGEON_MAP_DESIGNER.html`
  - XMAP import now reads every ZIP entry, validates its CRC, and retains every non-`dungeon.json` entry as byte data in editor state.
  - XMAP export writes the updated `dungeon.json` plus the retained archive entries. Existing entry names and uncompressed entry contents are retained; ZIP storage metadata is regenerated.
  - Unknown top-level `dungeon.json` properties are retained separately from known schema properties and merged back during export.
  - Unknown per-floor properties are retained on their floor record and survive floor cloning, active-floor synchronization, and export.
  - Archive-level extension state is included in undo snapshots/restoration.
  - Duplicate ZIP entry names, malformed directory bounds, invalid local headers, and CRC mismatches fail import rather than silently discarding data. Builder-side ZIP writing also rejects duplicate/empty names, excessive entry counts, and entry offsets outside the ZIP32 range.
  - The editor currently accepts only ZIP entries using standard uncompressed storage (ZIP method 0). An archive containing compressed entries is rejected with an explicit error before editing; it is not silently rewritten with missing data.

- `Authorities/03_GEOMETRY/DUNGEON_BUILDER.js` — Dungeon Builder **1.7.9**.
  - Added full stored-entry enumeration and validation to the XMAP ZIP reader.
  - Parsed floor records expose unknown fields as `xmapUnknown`; the parsed manifest exposes unknown top-level JSON properties as `xmapPayloadUnknown` and unrelated ZIP entries as `xmapArchiveEntries`.
  - `encodeXmapBuffer()` accepts an optional fourth `extensions` argument for re-emitting unknown top-level properties and unrelated ZIP entries; floor-level unknown fields are re-emitted from `floor.xmapUnknown`.
  - Known schema fields take precedence over unknown fields during reconstruction, preventing extension data from overriding core XMAP fields.
  - Existing three-argument encoder calls remain valid.

- `Authorities/03_GEOMETRY/GEOMETRY_AUTHORITY.js` — Geometry Authority **1.6.9**.
  - Advanced the Authority version for the expanded XMAP parser/encoder contract.

### Verification and limits

- Source changes were applied sequentially on the authorized branch using the current blob SHA for each file update.
- The Designer import path now rejects unsupported compression rather than dropping entries. Preservation of ZIP method-0 entries is implemented; DEFLATE-compressed unknown entries, ZIP64 archives, archive comments, and central-directory digital-signature records are not supported by this pass and must not be described as preserved.
- ZIP entry names and uncompressed contents are retained, but the writer rebuilds the ZIP container. Original compression flags, timestamps, extra fields, entry ordering, and other ZIP metadata are not byte-preserved.
- No browser execution, fixture-based XMAP round-trip, automated test suite, or runtime consumer test has yet been run. Source-level checks do not establish runtime correctness.

**Pass 2 outcome:** unknown JSON properties and unrelated uncompressed ZIP entries are now carried through the Map Designer's import/edit/export state instead of being unconditionally discarded. This is not full arbitrary-ZIP compatibility and does not complete Map-Map.


## 13. Implementation pass 3 — applet shell and non-drag entry point

**Branch:** `Performance/garbage-collection`

### Changed source files

- `Authorities/03_GEOMETRY/DUNGEON_MAP_DESIGNER.html`
  - Added the Map-Map applet shell with the specified high-level viewport arrangement: room view, prop browser, structure editor, and prop configuration pane.
  - The prop browser lists the current floor's placed objects and room markers. Selecting a listed item updates the applet's selected-object context.
  - Integrated the applet entry point into the existing Select pointer flow. A pointer-up on a selected placement opens Map-Map only when the pointer did not cross the existing drag threshold. Existing pointer-down selection, drag-to-move, right-click deletion, rotation-handle dragging, and double-click rotation handlers remain in place.
  - Added close-button and backdrop dismissal.
  - The applet surfaces explicitly identify preview and editing functions that are not yet connected. No placeholder controls were added for the two unspecified prop-browser toggles.

### Verification performed

- Re-fetched the latest source before editing and confirmed the existing pointer-down, pointer-move, pointer-up, and double-click handlers.
- Applied the entry-point change against the current file blob SHA on the authorized branch.
- The edit is a source-level implementation only. No browser interaction test was run; therefore, preservation of selection/drag/rotation behavior is not yet runtime-verified.

### Remaining work

- Room GL/Viewfinder preview is not connected.
- Light, Candleholder, Ambient, and Zone controls and their authoring data are not implemented.
- Prop model preview, Material/Texture behavior, the two unspecified toggles, structure-object listing, structure material override, snap-point generation/editing, snap mode, and prop pin editing are not implemented.
- Runtime consumers for Map-Map lighting, ambient occlusion, zones, and prop/structure configuration remain unimplemented.

**Pass 3 outcome:** the applet shell and a click-without-drag entry point are present. This is not a functional Map-Map editor and does not claim runtime preview or authoring behavior.


## 13. Implementation pass 4 — object Light and Ambient authoring

**Status:** first functional Map-Map authoring controls implemented; runtime rendering and the other editor systems remain incomplete.

### Changed files

- `Authorities/03_GEOMETRY/DUNGEON_MAP_DESIGNER.html`
  - Replaced the inert Prop Configuration placeholder with functional Light and Ambient controls for the currently selected placed object.
  - Light fields: enabled state, color, intensity, warmth/coolness, and X/Z placement offsets.
  - Ambient field: ambient-occlusion power.
  - Values are stored under the selected placement key in the active floor's version-1 Map-Map payload: `data.objects[placementKey]`.
  - Changes use the existing editor snapshot/undo path and synchronize to the active floor's Map-Map state.
  - Opening a selected object initializes an empty per-object record when needed; existing object records are retained.
  - No values are applied to the underlying map geometry or layout.

### Limits

- These controls currently author and persist values only. They do not yet create runtime lights, perform ambient-occlusion sampling, or update a GL Viewfinder.
- Candleholder movement, Zone footprint authoring, prop model browser, Material/Texture editing, structure editing, snap points, and runtime consumers remain outstanding.
- Browser interaction and XMAP round-trip tests were not run in this pass.

**Pass 4 outcome:** Light and Ambient have functional per-object authoring and undo-backed XMAP state transport. Map-Map is not complete.


## 14. Implementation pass 5 — runtime Light consumption

- `Authorities/01_WORLD/WORLD_INSTANCE.js`
  - Advanced World Instance version from `1.7.36` to `1.7.37`.
  - Reads the optional version-1 Map-Map payload carried on the runtime `mapData` asset.
  - Resolves each authored object record using the Map Designer placement key: `x,z,slot,direction,type`.
  - Creates a real Three.js point light for enabled per-object Light settings, with authored color, intensity, warmth/coolness tint, and X/Z offsets.
  - Validates all consumed values against the editor's supported ranges before creating lights.
  - Lights are attached to the World root and therefore participate in the actual game scene as well as any World Instance preview created with the same map asset.
- `Authorities/01_WORLD/WORLD_AUTHORITY.js`
  - Advanced Authority version from `1.16.2` to `1.16.3`.
  - The existing initialization and world-replacement paths pass the full map asset into World Instance construction, so the optional XMAP `mapMap` property reaches the runtime consumer without a parallel data channel.
- Ambient occlusion is **not** represented as a lighting multiplier. It remains unimplemented pending a real surface-attenuation implementation or texture input path; the existing renderer does not expose a verified AO pass here.
- Candleholder/emitter behavior, Zone footprints, prop/material/texture editing, snap points, and complete Viewfinder integration remain outstanding.
- Verification for this pass: source-level validation of the data path and code changes only. No browser render, gameplay scene, or XMAP fixture round-trip was executed.


## 15. Implementation pass 6 — Candleholder emitter positioning

- `Authorities/03_GEOMETRY/DUNGEON_MAP_DESIGNER.html`
  - Added Candleholder emitter-position controls for centered candle placements: local X, Y, and Z offsets.
  - Values persist in the existing per-placement Map-Map object record under `candleholder`.
  - Controls are shown only for centered candle placements.
- `Authorities/01_WORLD/WORLD_INSTANCE.js`
  - Advanced World Instance version from `1.7.37` to `1.7.38`.
  - Applies the authored offsets to the existing candle point light while leaving the candle mesh and persistent candle object in place.
  - Validates supported offset ranges before applying them.
- The Candleholder moves the emitter only; it does not move the candle mesh or alter candle persistence/deception state.
- Verification: source-level checks only. No browser interaction, rendered-scene test, or XMAP fixture round-trip was run.
- Ambient occlusion, Zone footprint editing/runtime behavior, prop model preview, Material/Texture, structure editing, snap points, and full Viewfinder remain outstanding.


## 16. Implementation pass 7 — runtime Viewfinder snapshot

- `Authorities/03_GEOMETRY/DUNGEON_MAP_DESIGNER.html`
  - Replaced the Map-Map room-view placeholder with a runtime scene snapshot surface.
  - Builds an isolated World Instance from the active floor's current editor state and passes its Map-Map payload through `mapData.mapMap`.
  - Positions the Viewfinder camera on the nearest unoccupied walkable tile to the selected placement.
  - Re-renders after opening the applet and after a Map-Map authoring change, so the current Light/Candleholder settings can be inspected in the same runtime renderer.
  - Shuts down the temporary World Instance and revokes the prior image URL to avoid retaining preview renderer resources.
  - Preview remains a captured image, not a continuously interactive viewport; full live GL interaction remains outstanding.
- Verification: source-level checks only. Browser rendering and visual correctness have not been tested.


## 17. Implementation pass 8 — transient Map-Map preview simulation

- `Authorities/01_WORLD/WORLD_INSTANCE.js`
  - Advanced World Instance version from `1.7.38` to `1.7.39`.
  - Added the optional `previewMapMap` construction input for isolated preview instances only. Passing this input to a gameplay World Instance is rejected.
  - The transient preview payload takes precedence over the map asset payload for that preview instance. Existing gameplay loading continues to read the authored XMAP `mapMap` payload.
  - Preview values are consumed by the same runtime light/emitter construction path; they are not copied into World Authority state, baked into geometry, or written to the map asset by World Instance.
- `Authorities/03_GEOMETRY/DUNGEON_MAP_DESIGNER.html`
  - The Map-Map Viewfinder now passes the current editor Map-Map state as `previewMapMap`, separately from the base map geometry asset.
  - The temporary World Instance is rebuilt from the current editor state after each Map-Map edit and shut down after snapshot capture. This includes unsaved in-memory changes and keeps preview simulation separate from runtime asset state.
- `MAP_MAP_DOSSIER.md`
  - Recorded the transient preview contract and separation between preview overrides and the authored XMAP payload.
- Verification: source-level anchor and data-flow checks only. No browser/WebGL visual test or XMAP fixture round-trip was run. Ambient occlusion is still not simulated by this pass; it requires a genuine surface-attenuation implementation rather than an ambient-light multiplier.

## 18. Persistence versus runtime-generated render data — clarified contract

**User clarification — 2026-12-29**

Map-Map persists authored settings and placements. It does not persist accelerated or renderer-generated GL data.

### Persist in XMAP

Persist the authored inputs needed to reconstruct the intended result, including (when their editor controls and runtime consumers are implemented):

- Light color, intensity, warmth/coolness, and authored placement.
- Candleholder emitter placement offsets.
- Structure-specific material/texture assignments, including wall material swaps.
- Prop placement, pin/anchor configuration, and authored snap-point positions or relationships.
- Zone event-instance identity and its tile footprint.
- Other authored configuration explicitly defined by the Map-Map editor.

These are configuration values, not baked render resources.

### Generate at runtime

Do not serialize transient renderer resources, including:

- Three.js objects and scene graph instances.
- GPU buffers, vertex/index buffers, VAOs, and uploaded texture resources.
- Compiled shader/program state and renderer caches.
- Generated geometry or other accelerated render data that can be reconstructed from authored settings.

Runtime rebuilds these resources from the XMAP settings and the available assets. The Viewfinder similarly constructs a disposable temporary runtime scene from the current editor state, including unsaved changes. It does not bake the scene or write generated render data back into XMAP.

### Lighting and ambient occlusion boundary

The current runtime supports authored Point, Spot, Directional, and Area emitters. Point and Spot use authored distance range and decay; Spot also uses cone angle and penumbra. Directional has no range falloff. Area uses width and height and deliberately has no range falloff or shadow support. Point, Spot, and Directional can use the existing shadow-map controls; the renderer does not provide area-light shadows.

Ambient AO power is consumed by the runtime contact-occlusion path. If the target surface material has an AO texture, that texture is used; otherwise the runtime raycasts from the associated emitter position toward the floor and applies distance-attenuated contact occlusion. This is a practical contact shadow approximation, not a general-purpose ray-traced AO pass. The studio environment control creates a procedural equirectangular environment for image-based illumination/reflections; it is not an imported HDRI or path-traced renderer.

### Implementation consequences

1. Authored configuration must survive XMAP save/load, floor cloning, undo, and export.
2. Runtime consumers must reconstruct the corresponding scene/material/placement behavior from that configuration.
3. The preview must use the same runtime consumers as gameplay where possible, but keep its overrides transient and isolated.
4. GPU/GL resources remain runtime-owned and disposable; they are never Map-Map persistence payload.
5. Material and prop/snap work must integrate with existing asset and geometry authorities rather than introduce parallel asset or renderer pipelines.

**Status after this clarification:** this section defines the persistence/runtime boundary. Material overrides, prop model previews, snap editing, Zone footprints, object lighting, AO contact attenuation, and emitter-specific shadow limitations are described by the current implementation sections above; browser/WebGL appearance and XMAP round-trip verification remain outstanding.

## 19. Implementation pass 9 — Viewfinder rebuild coalescing

- `Authorities/03_GEOMETRY/DUNGEON_MAP_DESIGNER.html`
  - Map-Map Viewfinder rebuild requests are now coalesced behind a 220 ms debounce. Rapid consecutive authoring changes no longer each construct and render a disposable World Instance.
  - A newer request invalidates the prior render token and shuts down any currently active temporary preview instance before the next rebuild is scheduled.
  - Closing the Map-Map applet cancels the pending debounce and invalidates in-flight work, in addition to the existing renderer/object-URL cleanup.
  - Authored Map-Map state still updates immediately; only the expensive snapshot refresh is delayed/coalesced.
- Verification: source-level checks confirmed the debounce, call-site routing, cancellation, and cleanup anchors after the commit. No browser/WebGL timing benchmark or visual regression test was available in this pass.
- This is a preview responsiveness improvement only. It does not implement per-ID XML material overrides, material dropdown application, prop/snap editing, Zone behavior, or AO.

## 20. Implementation pass 10 — Reuse the Map-Map preview runtime

- `Authorities/01_WORLD/WORLD_INSTANCE.js` 1.7.39 → 1.7.40
  - Added `updateMapMapData(payload)` to validate and apply Map-Map changes to an existing preview instance.
  - Non-object point lights are now tracked by placement key and updated in place (color, intensity, and position); disabled lights are removed and newly enabled lights are created without rebuilding room geometry.
  - Candleholder emitter offsets are applied to existing candle lights in place.
  - Preview shutdown removes tracked Map-Map lights.
- `Authorities/03_GEOMETRY/DUNGEON_MAP_DESIGNER.html`
  - The Map-Map Viewfinder retains its temporary World Instance while the same placement and floor remain selected. Setting changes update the existing runtime and capture a fresh snapshot rather than reconstructing the room.
  - Changing floor/placement or closing the applet still disposes the temporary runtime. Failed preview renders clear the cached identity so the next request rebuilds cleanly.
- Verification: re-fetched source confirms the new runtime method, tracked light lifecycle, candle offset update, preview reuse path, and cleanup. No browser/WebGL visual test or performance benchmark was run. Reuse currently covers Map-Map light and Candleholder setting changes; structural floor edits still require a new preview instance.
- Material XML overrides, material dropdown application, and other unconnected Map-Map panes remain outstanding.


## 21. Implementation pass 11 — stable per-ID material target registry

- `Authorities/01_WORLD/WORLD_INSTANCE.js` — World Instance **1.7.40 → 1.7.41**.
  - Every registered floor tile, authored wall mesh, and pillar now receives a stable target ID from its existing authored mesh name.
  - Target registration rejects unnamed meshes and duplicate IDs rather than silently making an XML assignment ambiguous.
  - Added `getMaterialTargetsById()`, exposing each target's ID, current metadata material ID, and mesh while retaining the existing category-based target APIs.
  - This gives the Map-Map XML layer a deterministic per-mesh key and preserves the existing `xanaduMaterialId` metadata as the fallback identity.

### Verification and limits

- Re-fetched the World Instance source before editing and applied the change to the authorized branch.
- Source-level verification is still required after the write. No browser scene test has been run.
- This pass establishes target identity only. XML parsing/persistence, material selection/application, Material Authority loading, and runtime/preview consumption remain outstanding; no material-editing functionality is claimed complete.


## 22. Implementation pass 12 — XML-backed per-target material assignment

- `Authorities/01_WORLD/WORLD_INSTANCE.js` — World Instance **1.7.41 → 1.7.43**.
  - Added version-1 XML parsing for `<material-overrides>` with explicit `<target id="…" material="…"/>` assignments. Malformed XML and duplicate target IDs are rejected. Stale target IDs and unknown profile IDs are warned about and skipped, allowing the affected target to retain its metadata fallback while valid assignments continue to apply.
  - Material profiles are loaded through the existing Material Authority and Material Resources pipeline. The implementation does not create a parallel texture or material registry.
  - Every registered target retains its original `xanaduMaterialFallbackId`. An explicit XML assignment overrides that profile; clearing an assignment reapplies the original metadata profile.
  - Persisted XML is consumed at World Instance startup, including gameplay map assets. The async application method is also exposed for Map-Map preview updates.
- `Authorities/03_GEOMETRY/DUNGEON_MAP_DESIGNER.html`
  - Replaced the disconnected Structure Editor placeholder with a runtime target dropdown, material-profile dropdown, Apply to Target, and Clear Override.
  - The target list comes from the actual preview World Instance registry, so floor tiles, authored wall meshes, and pillars use their real runtime IDs rather than guessed editor-side IDs.
  - Assignments are serialized as version-1 XML in `mapMap.data.materialOverridesXml`, inside the existing version-1 Map-Map payload in `dungeon.json`. The XML is authored configuration; no renderer/GPU resources are stored in XMAP.
  - Applying or clearing an assignment updates the active floor's Map-Map data, schedules the Viewfinder refresh, and applies the change through Material Authority to the actual preview meshes. Unassigned targets retain their metadata material fallback.
  - The Viewfinder waits for the initial asynchronous material load before taking its first snapshot.
- `MAP_MAP_DOSSIER.md` — recorded this implementation pass.

### Verification and limits

- Re-fetched the updated World Instance and Designer from the authorized branch and verified the XML parser, registry validation, Material Authority integration, metadata fallback, startup consumer, preview synchronization, target dropdown, apply/clear handlers, and XMAP persistence field.
- The Map-Map XML is embedded in the existing `dungeon.json` Map-Map payload, not a separate ZIP entry. Existing XMAP unknown-entry preservation remains unchanged.
- Source-level checks only. No browser/WebGL interaction, texture-load, XMAP round-trip, or gameplay visual test has been run. The editor currently assigns one runtime target per Apply action; bulk multi-selection is not part of this pass.


## 23. Implementation pass 13 — draggable Map-Map light-source handle

- `Authorities/03_GEOMETRY/DUNGEON_MAP_DESIGNER.html`
  - Added a visible crosshair light handle for the selected placement when its Map-Map non-object light is enabled. Candle placements also expose their Candleholder emitter handle.
  - The handle is drawn at the effective X/Z emitter position: placement center plus the corresponding Light or Candleholder offsets.
  - In Select mode, dragging the handle changes only the selected emitter's X/Z offsets. It does not move or rotate the source object.
  - Pointer capture keeps the drag associated with its initiating pointer. A single undo snapshot is taken at drag start; active-floor Map-Map data is updated during the drag, and the Viewfinder refresh is debounced while the applet is open.
  - The existing numeric offset fields remain available and are synchronized after the drag completes.
  - Enabling/disabling a light now redraws the map handle immediately. Hidden Map-Map Viewfinder updates are skipped when the applet is closed.

### Verification and limits

- Re-fetched the Designer source after implementation and verified the handle drawing, hit-testing, pointer drag path, Light versus Candleholder offset selection, XMAP floor persistence, and debounced Viewfinder update path.
- The handle is manipulated on the main map canvas in Select mode; close the Map-Map modal to expose that canvas. It is not a 3D gizmo inside the screenshot-only Viewfinder.
- Source-level verification only. No browser pointer interaction or rendered-light positioning test has been run.

## 24. Implementation pass 14 — align Map-Map preview runtime imports

- `Authorities/03_GEOMETRY/DUNGEON_MAP_DESIGNER.html`
  - Updated all three Map-Map / temporary-preview World module imports from the stale pinned revision `328aa69b81386e99ec3d1123acf722e7982a66ef` to the verified current `Performance/garbage-collection` branch head `d1c0ffb1d042f8466268901a411b6917a14b46ec` at the time of this pass.
  - This ensures the Map-Map Viewfinder and temporary preview load the current World Instance implementation and its relative module dependencies, rather than an earlier runtime revision that predates later Map-Map runtime changes.

### Verification and limits

- Confirmed exactly three stale pinned import occurrences before replacement; all three were updated.
- Re-fetched the branch head before the edit and verified the new pin against that branch head.
- Source-level verification only. Browser ES-module loading, WebGL rendering, and interaction were not exercised.
- The pin must be advanced again when the imported World modules or their relative dependencies change.

**Pass 14 outcome:** corrected a concrete Map-Map integration discrepancy. This does not complete the remaining Map-Map dossier requirements, including Zone footprint authoring/runtime behavior, prop model preview, and snap-point/prop editing.

## 25. Implementation pass 15 — Zone footprint authoring and runtime visualization

- `Authorities/03_GEOMETRY/DUNGEON_MAP_DESIGNER.html`
  - Added a Zone editor to the Map-Map prop browser for the currently selected placed event instance.
  - Supports the dossier's Trap and Trigger event categories without introducing new gameplay event semantics.
  - The tile grid follows the active floor's authored dimensions. Walkable cells can be toggled into or out of the footprint; void cells are disabled. No default footprint is created.
  - Zone records are stored per placement/event instance at `mapMap.data.zones[placementKey]` and follow the existing per-floor XMAP, clone, undo, and export persistence paths.
  - Changes refresh the isolated Viewfinder through the existing coalesced preview update path.

- `Authorities/03_GEOMETRY/DUNGEON_BUILDER.js` — Dungeon Builder **1.7.9 → 1.7.10**.
  - Validates Zone records in the version-1 Map-Map envelope: supported event type, array shape, non-negative integer tile coordinates, and no duplicate footprint cells.

- `Authorities/03_GEOMETRY/GEOMETRY_AUTHORITY.js` — Geometry Authority **1.6.9 → 1.6.10**.
  - Advanced the Authority version for the validated Map-Map payload contract.

- `Authorities/01_WORLD/WORLD_INSTANCE.js` — World Instance **1.7.43 → 1.7.44**.
  - Reconstructs translucent, short 3D footprint volumes from validated Zone tile records.
  - Applies Zone data both when constructing gameplay/preview instances and when Map-Map updates an existing preview instance.
  - Zone visualization is presentation only; it does not invent trap/trigger activation or gameplay effects.

### Verification and limits

- Re-fetched source after the edits and confirmed the Builder and Geometry Authority versions, Zone editor data path, runtime Zone construction/update path, and the current World Instance import pin.
- Source-level verification only. Browser interaction, XMAP fixture round-trip, and rendered WebGL appearance have not been exercised.
- Prop model preview, Material/Texture browser controls, snap-point generation/dragging, snap mode, and prop pin/rotation editing remain outstanding.

**Pass 15 outcome:** Zone tile footprints are authored, persisted per event instance, validated, and visualized in the runtime scene. Gameplay activation semantics remain unchanged.


## 26. Implementation pass 16 — complete the Map-Map editor surfaces and runtime AO

- \`Authorities/03_GEOMETRY/DUNGEON_MAP_DESIGNER.html\`
  - The Prop Browser now places the object list beside its attached WebGL model viewport. Placement entries are draggable into the viewport; dropping or selecting an entry previews its authored runtime model. The two unspecified toggle controls are present but disabled and have no invented labels or semantics.
  - The Structure Editor now lists one entry per structure type present on the active room/floor. Selecting an entry updates the structure WebGL preview and selects its corresponding runtime material target.
  - Added the vertical, book-spine-style Material and Texture controls. Material retains the existing per-target override/clear workflow. Texture displays the selected runtime material's texture source without creating a new asset pipeline.
  - Generate Snap Points creates 27 virtual vertices in a 3×3×3 subdivision. Points can be dragged within the structure viewport; Clear Snap Points removes the selected structure's generated set.
  - Enable Snap Mode accepts a dragged prop from the Prop Browser and anchors it to the nearest generated point. Prop configuration persists its structure association, snap point, rotation, and singular pin vertex. The isolated Viewfinder applies saved prop position/rotation settings when rendering the room.
  - Preview rendering is serialized so room, prop, and structure snapshots do not concurrently change the shared preview camera or scene visibility.
- \`Authorities/01_WORLD/WORLD_INSTANCE.js\` — World Instance **1.7.44 → 1.7.45**.
  - Ambient power is now consumed per Map-Map placement. When a surface material provides an AO texture, the AO preview uses that texture. Otherwise, a downward ray samples the floor surface from the associated light/emitter position and applies distance-attenuated contact occlusion.
  - Ambient surfaces are updated with the Map-Map payload at startup and on live preview updates. AO geometry, materials, and the shared fallback texture are disposed during preview shutdown.
- The Map-Map Viewfinder import is pinned to the World Instance revision containing the AO implementation.

### Verification and limits

- Re-fetched the current Map-Map Designer and World Instance from \`Performance/garbage-collection\`.
- JavaScript syntax compilation passed for both inline Designer scripts and the World Instance module body. Confirmed the Map-Map import pin resolves to the World Instance revision containing version 1.7.45 and the AO startup/update path.
- Source checks confirm the prop viewport, structure WebGL preview, structure type list, Material/Texture controls, 27-point generation, point dragging, prop drop/snap, prop pin/rotation controls, XMAP Map-Map persistence, and AO surface sampling are present.
- No browser/WebGL session was available to execute pointer interactions or visually inspect rendered AO/model snapshots. These are runtime visual checks, not unimplemented source features.

**Pass 16 outcome:** all editor and runtime functions specified by the Map-Map dossier now have implementation paths. No additional event semantics, unspecified toggle meanings, or separate material/texture asset pipeline were introduced.


## 27. Implementation pass 17 — fix Map-Map Zone startup initialization

- `Authorities/03_GEOMETRY/DUNGEON_BUILDER.js` — Dungeon Builder **1.7.10 → 1.7.11**.
  - Corrected `normalizeMapMapPayload()` to validate Zone records through the already-available `value.data` envelope.
  - Removed the temporal-dead-zone access to the later-declared local `data` variable that caused `ReferenceError: Cannot access 'data' before initialization` while parsing XMAP floors.
  - Retained the existing Zone validation rules, JSON normalization, 4 MiB limit, and version-1 payload shape.
- Geometry Authority version remains **1.6.10**; its public contract did not change.

### Verification and limits

- Confirmed the faulty reference and later declaration in the branch source before editing.
- Re-fetched the updated Builder source and verified the corrected reference and version **1.7.11**.
- The fix addresses the reported startup exception. A browser startup and XMAP round-trip test have not been run in this environment.

**Pass 17 outcome:** Map-Map Zone payload normalization no longer reads `data` before initialization.


## 28. Implementation pass 18 — replace model snapshots with interactive 3D editors

- \`Authorities/03_GEOMETRY/DUNGEON_MAP_DESIGNER.html\`
  - The Prop Browser viewport and Structure Editor viewport are now independent Three.js WebGL editors. Both display cloned runtime model geometry directly; neither uses a captured image or a room-render snapshot.
  - The room Viewfinder remains the only image-based pane. Its snapshot continues to communicate room tone and mood and is not reused as the prop or structure editing surface.
  - Both model editors provide interactive orbit and zoom. The prop model viewport is draggable as a 3D editor object; dropping it into the structure viewport transfers the selected prop model into the structure editor.
  - Generate Snap Points fits a virtual bounding envelope to the selected structure model. The envelope has 26 virtual vertices on its 3×3×3 surface subdivision (the interior center is omitted). These vertices are editor-only attachment handles, not physical geometry and not additional structure meshes.
  - Virtual vertices can be dragged in 3D. Dropping a prop onto the structure editor resolves the nearest corresponding envelope vertex under the drop point, attaches the prop model at that vertex, and stores the structure association, vertex ID, local position, and prop pin.
  - Prop rotation/pin editing now uses a separate control panel and does not replace or destroy either 3D canvas.
  - Saved prop attachment data is applied to the matching runtime placement in the room Viewfinder.
  - The prior prop and structure image-preview code has been removed. The shared room Viewfinder render queue remains in place.
  
### Verification and limits

- Re-fetched the Map-Map Designer from \`Performance/garbage-collection\`.
- Both inline Designer scripts pass JavaScript syntax compilation.
- Source checks confirm two independent Three.js renderer/canvas editors, direct model cloning, camera orbit/zoom, draggable prop canvas, structure drop handling, bounding-envelope vertex generation, virtual vertex drag handling, drop-point-to-vertex resolution, prop attachment persistence, and no image elements in either model editor. The room Viewfinder retains its image element.
- Live browser/WebGL interaction and visual fit/attachment checks have not been run in this environment.

**Pass 18 outcome:** prop and structure panes are actual 3D object editor windows. The only screenshot-based pane is the room Viewfinder. Virtual snap vertices are fitted to the selected structure's bounding envelope and connect a dragged prop to a corresponding vertex.


## 29. Implementation pass 19 — slide attached props between envelope vertices

- `Authorities/03_GEOMETRY/DUNGEON_MAP_DESIGNER.html`
  - An attached prop can now be grabbed directly in the Structure Editor's 3D viewport and dragged to reposition it between the virtual envelope vertices.
  - While dragging, the prop tracks the nearest envelope vertex to the pointer's 3D position. Its saved `snapPointId` and local attachment position update together, and the prop remains aligned to its configured pin.
  - Releasing the pointer persists the new attachment. Dragging an envelope vertex itself continues to reposition that vertex independently.

### Verification and limits

- Re-fetched the updated Designer from `Performance/garbage-collection` and compiled both inline scripts successfully.
- Source checks confirm prop hit-testing, pointer-plane movement, nearest-vertex reassignment, pin-aware placement, and persistence on release.
- Live browser/WebGL pointer interaction has not been exercised in this environment.

**Pass 19 outcome:** attached props can be slid directly between virtual envelope vertices in the 3D Structure Editor without changing physical structure geometry.


## 30. Implementation pass 20 — stage Map-Map edits until confirmed Recompile

- `Authorities/03_GEOMETRY/DUNGEON_MAP_DESIGNER.html`
  - Map-Map editing now stages changes in the working Map-Map payload instead of automatically copying each change into the active floor's `mapMap` data.
  - Added a persistent **RECOMPILE** button to the Map-Map footer. Clicking it asks for confirmation; only after confirmation is the complete staged Map-Map payload copied into the active floor data.
  - Snap/prop edits, Zone edits, lighting offsets, object settings, and material overrides no longer auto-commit their working payload to the floor. The Viewfinder can still refresh against staged edits while editing.
  - Cancelling the confirmation leaves the staged edits uncompiled and does not replace the active floor's Map-Map payload.

### Verification and limits

- Re-fetched the Designer from `Performance/garbage-collection` after the change.
- Both inline scripts pass JavaScript syntax compilation.
- Source checks confirm the Recompile control, confirmation gate, staged preview path, and that the sole active-floor Map-Map assignment is inside the confirmed Recompile action.
- Live browser confirmation, cancel, and XMAP round-trip behavior have not been exercised in this environment.

**Pass 20 outcome:** Map-Map changes are staged and become part of the floor's Map-Map data only after the user clicks RECOMPILE and confirms.


## 31. Implementation pass 21 — detachable Map-Map preview and editor windows

- `Authorities/03_GEOMETRY/DUNGEON_MAP_DESIGNER.html`
  - Renamed the application title to **Xanadu — Map Authoring Suite**.
  - Added a **POPOUT / DOCK** control to each of the four Map-Map panes: Room View / Viewfinder, Prop Browser, Structure Editor, and Object Lighting / Ambient.
  - Popping out a pane converts that existing pane into a movable, resizable in-page window. Its existing controls, preview surface, renderer, and event handlers remain in the same DOM node; no duplicate editor state or preview renderer is created.
  - Windows can be dragged by their title bar and returned to the Map-Map grid with DOCK. Closing the Map-Map applet docks all panes before the applet is hidden.
  - This is an in-application window system, not a separate browser/OS window. The room Viewfinder remains a runtime snapshot; prop and structure panes remain interactive 3D editors.
  
### Verification and limits

- Source inspection confirms all four pane controls are installed once, detached state is reversible, title-bar dragging is pointer-scoped, resize is enabled, and closing the applet restores the original grid.
- Existing pane IDs and their controls/renderers are preserved. No XMAP schema, World Instance, Dungeon Builder, dependency, or map-data behavior changed.
- Browser pointer/resize interaction and WebGL rendering after pop-out have not been exercised.

**Pass 21 outcome:** Map-Map preview and editor surfaces can be opened as independent movable, resizable in-app windows without replacing their existing controls or runtime editor instances.


## 32. Implementation pass 22 — incorporate current map-edge validation fix

- Brought the current `Authorities/03_GEOMETRY/DUNGEON_BUILDER.js` implementation from `Performance/garbage-collection` into `Designer/map-suite`.
- Dungeon Builder advanced from **1.7.13** to **1.7.14**.
- The XMAP mapdata parser now passes the edge collection decoded from the floor bitmap through `parseMapDataText()` into `parseMapObjectData()`. Deceptive-door validation uses that supplied `mapEdges` collection for target and contiguous-run checks rather than an undeclared `edges` variable.
- Existing door-state validation rules are unchanged. The optional parser argument defaults to an empty collection for callers that do not supply edge data; XMAP parsing supplies the decoded bitmap edges.
- This incorporates the two commits that had advanced on the source branch after `Designer/map-suite` was created, without merging unrelated repository history or changing the Designer branch ref.
  
### Verification and limits

- Confirmed the suite branch's Builder source now reports **1.7.14**, matching the source branch.
- Source inspection confirms `parseMapBitmap()` returns the edge collection, XMAP parsing passes `decodedMap.edges`, and deceptive-door validation uses `mapEdges`.
- Browser startup and loading an affected XMAP have not been exercised.

**Pass 22 outcome:** the Map Authoring Suite branch contains the current map-edge validation fix and no longer carries the 1.7.13 parser implementation.


## 33. Implementation pass 23 — confirm map imports before replacing the working document

- `Authorities/03_GEOMETRY/DUNGEON_MAP_DESIGNER.html`
  - Open Map decodes XMAP or BMP plus an optional supported sidecar into a candidate without changing the active document.
  - A YES / NO dialog describes the exact replacement: map ID, floor count, whether sidecar records or preserved XMAP extension entries are included, and that no repository write occurs.
  - Only YES calls `applyOpenedMap()`. NO leaves the active map, undo history, and archive-extension state unchanged.
  - Raw BMP import has the same confirmation gate and explicitly states that matching sidecars are ignored.
  
### Verification and limits

- Source inspection confirms all decode work occurs before the confirmation, and both Open Map and raw BMP call `applyOpenedMap()` only after YES.
- Cancel paths return before snapshotting or replacing floor state.
- Browser file-picker and confirmation interaction remain unverified.

**Pass 23 outcome:** map imports are staged in memory and cannot replace the working document without an explicit, described YES action.


## 34. Implementation pass 24 — append-only working XMAP cache and read-only snapshot inspection

- `Authorities/03_GEOMETRY/DUNGEON_MAP_DESIGNER.html`
  - Added read-only preview inspection using the existing Map Snapshot Cache **1.1.2** `getCachedXmapSnapshot()` API. This reads the stored Preview Floor image and does not alter cache records.
  - Added a separate `xanadu-map-authoring-cache` IndexedDB database with a `documents` store and `mapId` index.
  - Cache Working XMAP builds the current complete XMAP and requires YES confirmation before adding a new immutable record. Writes use `add()`, not `put()`; the Designer UI has no delete or overwrite path.
  - Restore Latest Cached XMAP reads the latest record for the current map ID, validates it through the existing XMAP decoder, and requires YES confirmation before replacing the working document. The cached source record remains untouched.
  - The existing Map Snapshot Cache `generateXmapSnapshots()` writer is intentionally not called: its current implementation prunes previous snapshot records, which would violate the non-destructive cache requirement.
  
### Verification and limits

- Source inspection confirms read-only access to the existing snapshot cache, append-only IndexedDB writes, pre-write confirmation, XMAP validation before restore confirmation, and no cache delete/overwrite calls.
- No new external dependency or existing cache Authority was changed.
- Browser IndexedDB persistence, cache write/read/restore, and browser UI interaction remain unverified.

**Pass 24 outcome:** the Designer can inspect existing preview cache data and maintain its own append-only XMAP revision cache without overwriting or deleting prior revisions.


## 35. Implementation pass 25 — WebGL 3D transform gizmo for authored prop manipulation

- `Authorities/03_GEOMETRY/DUNGEON_MAP_DESIGNER.html`
  - Added a 3D Transform mode selector to the Structure Editor: **Move**, **Rotate**, and **Scale**.
  - Added a camera-scaled WebGL gizmo attached to the selected prop model. The gizmo is drawn in the existing Three.js structure editor scene; it does not create another renderer or alter the room runtime.
  - Gizmo handles are raycast in 3D. Move constrains translation to the selected world axis, Rotate applies an axis-angle rotation, and Scale adjusts the selected axis with a positive lower bound.
  - Transform edits update the selected 3D prop immediately. On release, the authored transform is stored in `mapMap.data.props[key].transform` as position offset, Euler rotation, and scale.
  - Existing structure association, snap-point identity, and singular pin remain separate fields. Reattaching or sliding a prop between snap vertices retains its saved transform offset.
  - The room Viewfinder applies the authored transform to the matching runtime placement through the existing World Instance scene graph. No renderer-generated objects, GPU buffers, or textures are written to XMAP.
  - Replacing the structure model clears the prior transient prop selection; closing the applet disposes gizmo geometry and materials with the existing editor lifecycle.
  - No new dependency was added. The gizmo uses the already-loaded Three.js **0.180.0** module.

### Verification and limits

- Source inspection confirms all three gizmo modes, 3D raycast handles, axis-constrained updates, persisted transform data, runtime transform consumption, preservation of snap/pin offsets, and disposal of transient gizmo resources.
- Both inline scripts were checked with the same syntax-compilation method used on the source branch. Script 2 passes. Script 1 produces the same pre-existing generic Function-constructor parse failure on both the source branch baseline and this suite branch; this is not a new regression signal.
- Browser pointer interaction, transform orientation, snapping after free movement, and visual parity between the structure editor and room Viewfinder have not been exercised.

**Pass 25 outcome:** prop manipulation now has explicit WebGL Move / Rotate / Scale controls in the existing 3D structure editor, and the resulting authored transforms flow through Map-Map into the runtime preview.

- Follow-up: the room Viewfinder now prioritizes the staged in-memory `mapMapData` over the last recompiled `floor.mapMap` payload. This ensures WebGL transform edits appear in the live runtime preview before RECOMPILE.


## 36. Implementation pass 26 — direct UV-space brush painting in the existing WebGL material pipeline

- Authorities/01_WORLD/WORLD_INSTANCE.js — **1.7.47 → 1.7.48**.
  - Extended the existing Map-Map material-layer shader path to accept authored UV brush dabs. Each dab stores normalized u/v, UV radius, color, and opacity.
  - The runtime reconstructs a 1024×1024 CanvasTexture from the stored dabs and samples it in the existing material shader using the target mesh UV coordinates.
  - Paint textures are attached to the existing cloned material lifecycle and disposed with those clones. Shader cache signatures now change when layer fill properties or paint-dab counts change.
  - Paint-only layers can have zero base tint opacity while retaining active UV strokes. Validation limits each layer to 4,096 dabs and retains the existing 32-layer-per-target and 512-active-layer payload limits.
- Authorities/03_GEOMETRY/DUNGEON_MAP_DESIGNER.html
  - Added a Paint on 3D Model mode to the existing Structure Editor. Pointer rays intersect the actual 3D model; hit UV coordinates become brush dabs. Brush color, UV radius, and opacity are configurable.
  - A completed pointer stroke is appended to the selected material layer and applied through applyMapMapMaterialLayers(). The existing Viewfinder and structure editor continue to use the current World Instance and Three.js runtime.
  - Switching structure/material targets exits paint mode so a stroke cannot be written against a stale target ID.
  - Updated both temporary and Map-Map preview imports to the World Instance commit containing version 1.7.48.
- The XMAP format and Map-Map payload version remain unchanged. Authored UV stroke records persist in the existing mapMap.data.materialLayers field; generated CanvasTextures, shader programs, and GPU resources are runtime-only.

### Verification and limits

- World Instance module body passed syntax compilation after removing its two static imports and export declarations for the check.
- Designer script 2 passed syntax compilation. Designer script 1 reports the same generic Function-constructor parse error on both the source branch baseline and suite branch; this is a pre-existing check limitation, not a newly introduced error.
- Source inspection confirms direct 3D raycast UV capture, stroke persistence, layer validation, CanvasTexture reconstruction, shader UV sampling, resource disposal, and both preview imports pinned to the updated runtime.
- Browser/WebGL pointer painting, shader rendering, UV seam behavior, texture orientation, and XMAP round-trip have not been exercised.

**Pass 26 outcome:** the existing WebGL structure editor can author material paint strokes directly against 3D surface UVs, and the existing runtime material-layer system reconstructs those strokes without replacing the base material or adding a parallel renderer.

- Follow-up safety bound: World Instance also limits a material payload to 16,384 total UV paint dabs across all targets and layers, in addition to the per-layer and per-target limits.

- WebGL follow-up: paint-layer materials explicitly enable the mesh UV attribute, and shader program cache keys include the stable material target ID plus layer fill/stroke-count signature so paint variants do not alias across targets.
