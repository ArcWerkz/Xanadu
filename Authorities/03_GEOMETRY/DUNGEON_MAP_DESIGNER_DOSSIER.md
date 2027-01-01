## 2027-01-01 — Room Bounds and emitter-aware Map-Map lighting

- Added a dedicated **Room Bounds** Toolbox section with drag-to-draw, click-to-erase, and clear-all actions. Authored rectangles require at least 2×2 cells, cannot overlap, and must cover only room, start-room, or safe-room terrain.
- Room bounds now survive undo/redo, floor switching/cloning, resize pruning, BMP + mapdata sidecar import/export, XMAP encode/decode, and Temporary Preview. `roomBounds=x1|z1|x2|z2` is an additive `XANADU_MAPDATA_V1` record; Dungeon Builder validates the same terrain and overlap constraints.
- Dungeon Builder **1.7.19** validates the same terrain and overlap constraints. CORE already consumed `mapData.roomBounds` to assign explicit runtime room identities before its automatic connected-room fallback. World Instance **1.7.53** now applies emitter-type-specific light semantics, including directional shadow distance and advanced warmth/coolness.
- Map-Map quick Light controls now expose Range only for Point and Spot emitters. The Light Editor shows Spot cone/penumbra only for Spot, Width/Height only for Area, and shadow controls only for supported non-Area emitters. Decay is limited to Point/Spot.
- World Instance now applies distance/decay only to Point/Spot lights and guards the no-shadow Area-light path. Area emitters use Three.js `RectAreaLight` dimensions and do not expose range falloff or shadows.
- Verification: source-level cross-file consistency checks passed for Designer state, parser/serializer, Builder validation, CORE room lookup, and World Instance light application. Browser pointer interaction, rendered light appearance, and an XMAP fixture round-trip remain unverified.

## 2026-12-30 — Make backdrop data optional and non-blocking

- Backdrop sidecar data now defaults to an empty collection when absent or not an array; optional backdrop records that are malformed or duplicated are skipped rather than aborting map loading.
- Unknown backdrop presets retain a null geometry fallback, so unsupported scenery is omitted without blocking the map.
- World Instance now warns and skips malformed optional backdrop records instead of throwing and preventing the World from loading. Valid backdrop rendering and the existing editor tools remain unchanged.
- Source-level checks only; browser import/save/open and rendering tests remain outstanding. No Authority version changed.

## 2026-12-30 — Fix optional backdrop validation in JSON sidecars

- Corrected `validateLocalSidecar()` so it owns and validates its backdrop collection instead of referencing `backdropItems`, a local variable belonging to `parseLocalMapData()`.
- Missing `backdrops` is now treated as an empty collection, so maps that never used the Backdrop tool do not fail during sidecar validation.
- Present backdrop arrays retain the existing preset-derived geometry behavior and are checked for valid in-bounds coordinates, supported presets, finite height/depth ranges, and duplicate tiles.
- The mapdata parser continues to supply its separately parsed backdrop records; no backdrop tool behavior or persisted mapdata format was removed.
- Source-level verification only; browser BMP/sidecar and XMAP round-trip tests remain outstanding. No Authority version changed.

## 2026-12-30 — Repair designer module alignment and XMAP backdrop fidelity

- Removed immutable historical-commit URLs from the Designer's runtime Room View, Map-Map Viewfinder, and Temporary Preview imports. These imports now resolve the sibling WORLD_INSTANCE.js and MAP_SNAPSHOT_CACHE.js modules from the published Designer directory, keeping runtime modules aligned with the active published branch instead of mixing branch code with pinned older implementations.
- Corrected decodeLocalXmap() to carry restored.backdrops into each reconstructed floor. The encoder and parser already wrote and parsed backdrop records; the decoder had omitted the property, causing XMAP open/restore to silently discard it. BMP plus sidecar loading already preserved the same field.
- Corrected Temporary Preview map-data construction to pass the active floor's backdrop records into World Instance. Map-Map Viewfinder already passed them; Temporary Preview had silently omitted them.
- Backdrop geometry remains derived from the five known preset IDs. Unknown/legacy preset geometry resolves to null with a warning; valid coordinates and uniqueness remain enforced. No geometry field was added to the persisted mapdata format.
- Corrects the earlier entry above that stated XMAP decoding already retained backdrops: inspection of the actual return object showed that it did not.
- Source-level verification only. Browser module loading, Room View/Temporary Preview rendering, and XMAP save/open round-trip tests remain outstanding.

## 2026-12-30 — Optional backdrop geometry validation and XMAP restoration

- Backdrop records now receive simple preset-derived geometry descriptors for Village, Mountains, Forest, Ruins, and Clutter. The descriptors are reconstructed from the existing preset IDs, so the XANADU_MAPDATA_V1 record format remains unchanged.
- Missing/unknown optional backdrop geometry now emits a warning and resolves to `null`; World Instance skips only that scenery instance. Invalid coordinates, offsets, and duplicate backdrop tiles remain hard validation errors.
- Confirmed the current XMAP decoder already carries parsed backdrop records into the staged floor; no XMAP restoration change was needed in this pass.
- Dungeon Builder advanced to **1.7.17**; World Instance advanced to **1.7.51**. Verification in this pass is source-level; browser load/render and XMAP round-trip tests remain outstanding.

## 2026-12-29 — Object-owned deceptive states and authored candle links

- Replaced the Falsifier-branded property workflow with an Object state section in the Properties panel. Selection mode now inspects and moves placed props/room markers, backdrop anchors, Player Position / Battle Player / Preview Player markers, transitions, door-edge runs, and wall profiles/segments; state is edited on the selected target.
- False Doors expose a manually authored linked-candle list and `all` / `sequence` mode. The door owns its requirements; selected candles are authored from the existing False Candle placements.

- In Sequence mode, the order in which the designer checks candles is the required activation order; the Properties panel displays the assigned sequence numbers. Uncheck and recheck a candle to reposition it in the sequence. In `all` mode, order is irrelevant.
- Designer mapdata and XMAP serialization now emit and restore `candleRequirement` records. The Builder parser consumes these records and validates the linked candle targets through the existing deception parser.
- Selection dragging now supports door edges and wall profiles/segments, preserving attached deception records. Object erasure now removes placements, transitions, door edges, wall profiles, and Smart Trace segments with their associated state records.
- Existing placement selection/movement, chest properties, Map-Map 3D object editing, and undo history remain in the same editor/runtime architecture. Source-level checks only; browser interaction and XMAP round-trip tests remain outstanding.

## 2026-12-29 — False Wall canvas feedback

- Added visible False Wall feedback for authored wall profiles and Smart Trace segments. Profile walls use the existing wall-highlight renderer; Smart Trace segments receive a highlighted line overlay.
- This is a presentation correction only; the same pass later integrated deceptive state editing into the selected-object Properties panel. No Authority version changed.
- Source inspection only; no browser visual/interaction test was performed.

## 2026-12-29 — Authored False Door candle requirements and runtime sequence handling

- Dungeon Builder advanced from **1.7.14** to **1.7.15**. False Door deception records may now own `candleRequirements: { mode: "all" | "sequence", candles: ["p:x,z,center,,candle", ...] }`.
- Builder validates that linked targets are authored False Candles, rejects duplicate candle references within a door, and rejects a candle linked to more than one door.
- CORE now consumes explicit door-owned links; proximity association and random requirement selection are removed. `all` mode accepts any activation order. `sequence` mode requires the listed order; an out-of-order activation clears the linked progress and visibly relights all linked candles.
- The Designer now exposes door-owned candle links in Object state properties and preserves them through mapdata/XMAP export and import. Selection mode supports placement, door-edge, wall-profile, and Smart Trace selection; movement and erasure carry or remove the associated state. Broader inspection/editing of every specialized object property remains outstanding.
- World Instance **1.7.50** and World Authority **1.16.5** provide the relight operation used by sequence reset.
- Source inspection only; no browser or gameplay test was performed.


## 2026-12-29 — Candle relight foundation

- World Instance advanced from **1.7.49** to **1.7.50** and now exposes `relightCandle(id)`, restoring the candle flame and light when the candle is currently extinguished.
- World Authority advanced from **1.16.4** to **1.16.5** and exposes the operation through its public API, publishing a persistent commit when the World state changes.
- This is the World-layer primitive required by the agreed out-of-order sequence reset behavior. It does **not** yet implement authored candle-to-door links, sequence tracking/reset, or Designer object-owned properties; those remain outstanding and must not be treated as complete.
- Source edits were applied on `Designer/map-suite`. No browser/runtime test was performed in this pass.
# Dungeon Map Designer — Official Dossier

**Authority:** `Authorities/03_GEOMETRY/DUNGEON_MAP_DESIGNER.html`  
**Owning Authority:** Geometry (`Authorities/03_GEOMETRY/GEOMETRY.md`)  
**Branch verified:** `Designer/map-suite` (based on `Performance/garbage-collection`)  
**Dossier status:** Current implementation record; update this document after every Designer implementation pass.  
**Last dossier update:** 2026-12-29

## 1. Purpose and authority

The Dungeon Map Designer is the authoring interface for Xanadu dungeon maps and multi-floor XMAP archives. Its HTML file is the executable source. Geometry.md and the Maps README define the wider geometry, map interchange, and runtime contracts. This dossier consolidates the Designer's current behavior, constraints, implementation history, and known verification limits; it does not supersede executable code or those authority documents.

**Change discipline**
- Implement the requested behavior in the Designer; do not treat a dossier update as implementation.
- After each implementation pass, update this dossier, Geometry.md where the Geometry authority contract changes, and CHANGELOG.md.
- Preserve existing IDs, action routing, map-data compatibility, undo behavior, and file contracts unless the task explicitly changes them.
- Do not change Authority versions or map-format versions for presentation-only changes. Record a version change only when the corresponding authority or format is actually versioned in code.
- Separate source-level checks from live browser verification. Never report an unperformed browser test as passed.

## 2. Workspace and layout

The Designer is a desktop-first, responsive workspace presented as the **Xanadu Map Authoring Suite**:
- Top application bar: editing and document actions, including undo, erase, object erase, Player Position rotation/removal, clear, and export actions.
- Left Toolbox: Terrain, Backdrop Paint, Walls, Edge Markings, Room Bounds, Room Markers, Selection, Objects, and Transitions (nine independently collapsible groups). Tool groups are independently collapsible; tool panels start closed to preserve map width.
- Central map viewport: checkerboard work surface and pixelated canvas, clipped to its viewport. Zoom and pan do not change map coordinates or authoring semantics.
- Properties: existing contextual object/property controls, independently collapsible from the Toolbox.
- Settings: one overlay sidebar over the map viewport. It contains independently collapsible DOCUMENT, FLOORS, and TRANSITIONS sections. Document dimensions, floor count/selection, and transition destination controls remain in their respective sections.
- Workspace footer: Import Map and Export Map controls.
- Narrow screens use a responsive fallback with vertical page scrolling.

### Canvas navigation
- Mouse wheel zooms toward the pointer.
- + / − zoom around viewport center; 100% sets actual pixel scale; FIT fits the full map.
- Middle mouse drag, or Space + left-drag, pans without painting.
- Toolbox, Properties, and Settings visibility are independently controlled.
- On-map red directional handles edit supported facing/mounting values; facing is not duplicated as a sidebar dropdown.

## 3. Settings panel contract

The Settings button opens and closes the Map Settings sidebar. The close control and Escape dismiss it. The sidebar's DOCUMENT, FLOORS, and TRANSITIONS sections use native disclosure behavior and can be expanded independently. Existing controls and their action handlers are preserved.

**2026-12-29 repair:** sidebar visibility is driven by explicit `aria-hidden` state. A shared `setDocumentSidebarOpen(open)` function synchronizes the body state, Settings button `aria-expanded`, and sidebar `aria-hidden`. CSS explicitly displays the hidden/visible states; native `details` sections retain closed/open control behavior. The overlay has explicit stacking and bounded independent scrolling.

**Verification status:** static source checks passed for sidebar placement, explicit visibility states, shared open/close handling, close-button and Escape routing, native disclosure styling, and preservation of existing settings control IDs. Live browser interaction has not yet been verified.

## 4. File menu and interchange

The File dropdown is positioned immediately left of Toolbox controls and provides:

| Action | Contract |
|---|---|
| Open Map | Decodes one XMAP archive, or one BMP with an optional matching `.mapdata` or `.objects.json` sidecar, into a staged candidate. A YES / NO dialog describes the replacement before the working document is changed. Supported sidecar data is restored, including placements, walls, authored room bounds, deceptive states, transitions, and backdrop paint records. |
| Export Map · XMAP | Exports the complete multi-floor dungeon as one ZIP-based XMAP archive. |
| Export Map · BMP | Exports the active floor BMP plus matching `.mapdata` sidecar. |
| Share Map | Creates an XMAP and uses the operating-system share sheet when Web Share file support exists; otherwise downloads the XMAP. Destinations such as email/Bluetooth depend on device share targets. |
| Inspect cached preview | Reads the existing Map Snapshot Cache through its read-only `getCachedXmapSnapshot()` API and displays the stored Preview Floor image. It does not write or prune cache records. |
| Cache working XMAP revision | Adds a complete XMAP Blob as a new immutable revision to the Designer's separate IndexedDB cache. A YES / NO prompt precedes the write; existing revisions are never replaced or deleted by this UI. |
| Restore latest cached XMAP | Reads the latest cached revision for the current map ID and stages it for replacement. A YES / NO prompt is required; the cached revision remains stored. |
| Git-commit | Uploads the current whole-dungeon XMAP as one file into `Authorities/03_GEOMETRY/MAPS/<id>.xmap` on a branch selected from the live GitHub branch list. The current suite branch is preselected when available; the target path remains fixed to the Maps directory. The Map-Map applet's four panes can each be popped out as movable, resizable in-application windows and docked back into the workspace. Requires a fine-grained GitHub token with Contents: Read and write for `ArcWerkz/Xanadu`; token is requested at action time and is not stored in browser storage or map data. Existing files are updated using their current blob SHA. |
| Import BMP | Stages raw BMP terrain and edge channels, then requires YES / NO confirmation before replacing the working document; deliberately ignores sidecars. |

Git-commit is one XMAP file per operation. It does not upload a loose BMP/sidecar pair or multiple files atomically. Network access and GitHub authorization are required. Branch enumeration and authenticated upload are source-inspected but not yet browser-tested.

**Cache safety boundary:** the Designer's working-document cache uses a separate IndexedDB database and append-only `add()` writes. The UI does not expose deletion or overwrite operations. The existing Map Snapshot Cache is accessed read-only; its current `generateXmapSnapshots()` routine prunes older records, so the Designer does not call it for cache writes.

**Interchange constraints**
- XMAP is the primary whole-dungeon package: one ZIP-based `.xmap` contains `dungeon.json`, ordered floors, BMP terrain, and complete per-floor mapdata.
- Legacy BMP with matching `.mapdata` or `.objects.json` sidecars remains supported.
- BMP terrain/edge channels cannot encode all authored data; sidecars preserve placements and extended map features, including explicit room bounds.
- Do not change palette, pixel dimensions, sidecar records, XMAP envelope, or compatibility behavior as a side effect of UI work.

## 5. Map and floor authoring

- Supports independent floor layers and a transition registry across floors.
- Floor role and Preview Floor/Preview Player author the persistent map-selection snapshot source. Exactly one floor is designated Preview Floor and has a walkable Preview Player camera marker for new XMAP exports.
- Preview rendering is temporary and is not persisted as a separate preview file.
- Stairs and Area Portal Pairs are represented by transition records. Stair counterparts are paired across adjacent floors at matching coordinates; Area Portal Pairs have two endpoints.
- Player Position, Battle Player, Preview Player, and stair facing use on-map directional handles where supported.
- Room terrain classifies walkable cells. Room Bounds optionally assigns explicit rectangular runtime room identities; without authored bounds, CORE retains automatic connected-room detection. Room Markers place Player/Preview/Battle Player positions, encounter markers, keys, and the Obelisk. Bounds are persisted as `roomBounds=x1|z1|x2|z2` mapdata records and are validated against room terrain.
- Existing object placement, wall profiles, Smart Trace, void geometry, deceptive states, and backdrop records remain part of the Designer's map authoring scope; their data contracts are specified in Geometry.md and the Maps README.

## 6. Map data and compatibility boundaries

The Designer edits a layered map model rather than treating the BMP as the complete document. Terrain and edge channels are encoded in BMP; object placements and extended features are carried by sidecars or XMAP mapdata. The Designer must preserve supported records across import, floor switching, undo/history, and export.

The Maps README is the detailed interchange/runtime companion. In particular, its XMAP archive, BMP requirements, room markers/door edges, floor transitions, and authored wall/void sections remain the detailed data contract. This dossier intentionally summarizes those details rather than creating a second divergent format specification.

## 7. Implementation history

### 2026-12-29 — File menu and BMP interchange
- Added File dropdown with Open Map, Export Map · XMAP, Export Map · BMP, Share Map, Git-commit, and Import BMP.
- Added BMP export with a matching mapdata sidecar; raw BMP import intentionally ignores sidecars.
- Added XMAP share-sheet/download behavior and a confirmed GitHub upload path targeting the Maps directory on the authorized branch.
- Static checks covered menu wiring, file routing, restoration of supported mapdata records, and fixed Git target. Live file-picker, share-sheet, and authenticated GitHub upload tests remain outstanding. The branch selector was subsequently added; live branch enumeration and authenticated upload remain untested.

### 2026-12-29 — Settings panel layout repair
- Moved the existing Map Settings sidebar out of the narrowable map-scroll viewport and made it a workspace overlay sized against the viewport.
- Preserved the existing controls and toggle behavior. No Authority or map-format version changed.

### 2026-12-29 — Settings panel visibility and disclosure repair
- Replaced transform/visibility-only panel state with explicit `aria-hidden` display control.
- Unified Settings toggle, close control, and Escape dismissal through one state setter.
- Restored native `details` disclosure behavior for collapsed settings sections and made overlay stacking/scroll bounds explicit.
- Static checks passed for panel placement, visibility state, close routing, disclosure styling, and preservation of control IDs. Live browser interaction remains unverified.
- Updated alongside this dossier: Geometry.md and CHANGELOG.md.

### 2026-12-29 — Separate authoring and runtime sandboxes
- Defined `Designer/map-suite` as the map-construction and authored-map storage sandbox, `Performance/garbage-collection` as the runtime bridge, import-validation, performance, and in-game diagnostics sandbox, and `main` as the integration destination.
- Specified that the runtime bridge must consume existing XMAP and legacy BMP/sidecar formats through the established World Instance path, without creating a parallel format or renderer.
- Specified a two-pane in-game investigator: object details on one side; world relationships and scripted-event connections on the other. Selection is observational and must highlight without triggering gameplay actions or changing authored data.
- Recorded that existing World Instance observation-target metadata/highlighting is reusable but does not cover every rendered object. Full picking requires an explicit runtime diagnostic interface.
- No runtime implementation or browser verification is claimed by this documentation pass.

### 2026-12-29 — Audit of the Performance sandbox Designer copy
- Compared the Performance copy with the current Designer source. The Performance file is 1,520 lines / approximately 243 KB; the Designer source is 2,031 lines / approximately 287 KB. The Performance copy is missing later editor capabilities and is not a safe wholesale replacement for the Designer branch.
- Confirmed a blocking syntax defect in the Performance copy: a literal backslash-n token between the Falsifier Apply and Clear event-handler registrations. Its first inline script fails isolated JavaScript syntax compilation; its second inline script parses.
- The Performance World Instance already exposes `getWorldRoot()`, `getObservationTargets()`, `getObservationTarget(id)`, and `highlightObservationTarget(id)`. These APIs provide a foundation for diagnostics, but observation targets alone do not provide general picking or a complete inventory of rendered objects.
- The bridge should therefore be a separate Performance-side utility, reusing the older copy only for compatible import/interchange logic. It must not replace the current Designer or create a parallel renderer. Full in-game picking, object metadata, relationship traversal, and scripted-event connections require explicit runtime diagnostic interfaces and verification.
- No Performance runtime code was changed in this audit. No browser test was performed.

## 8. Verification ledger and known limitations

| Area | Current evidence |
|---|---|
| Settings sidebar structure/state | Static source checks passed; browser interaction not yet tested. |
| File menu action wiring | Static source checks recorded in Geometry.md; browser file-picker/share-sheet testing outstanding. |
| GitHub XMAP upload | Code path and destination documented; authenticated end-to-end upload not yet tested. |
| XMAP round-trip | Existing archive contract documented in Maps README; do not infer a new round-trip test from static checks. |
| Canvas pointer/gesture behavior | Source-level checks only unless a specific browser test is recorded. |
| Runtime Authority versions | World Instance **1.7.49**; World Authority **1.16.4** for transition-footprint reservation; no XMAP or Map-Map payload version change. |

When a test is performed, record its environment, exact operation, result, and any failure. Keep unverified behavior explicitly marked.

## 9. Canonical files

- Executable Designer: `Authorities/03_GEOMETRY/DUNGEON_MAP_DESIGNER.html`
- Geometry authority and Designer change notes: `Authorities/03_GEOMETRY/GEOMETRY.md`
- Map interchange and runtime authoring contract: `Authorities/03_GEOMETRY/MAPS/README.md`
- Repository changelog: `CHANGELOG.md`
- This dossier: `Authorities/03_GEOMETRY/DUNGEON_MAP_DESIGNER_DOSSIER.md`



### 2026-12-29 — Map Authoring Suite branch-aware Git commit
- Created the authorized working branch `Designer/map-suite` from `Performance/garbage-collection`.
- Replaced the Git-commit action's hardcoded branch with a branch list fetched from the GitHub repository API after the user supplies a fine-grained token.
- Added an explicit YES / NO confirmation dialog that displays the selected branch and exact `Authorities/03_GEOMETRY/MAPS/<id>.xmap` destination before writing.
- The token is used only for the request and is not saved. Branch enumeration is paginated (up to 2,000 branches). Existing-file SHA lookup and create/update behavior remain intact. Cancelling does not write repository data.
- Source inspection confirms branch enumeration, selected-branch validation, selected-branch destination lookup, and the same selected branch in the Contents API payload. Authenticated network execution and upload remain unverified.


### 2026-12-29 — Map Authoring Suite detachable preview windows
- Renamed the document and application header to **Xanadu — Map Authoring Suite**.
- Added POPOUT / DOCK controls to the Map-Map Room View, Prop Browser, Structure Editor, and Object Lighting / Ambient panes.
- Detached panes remain the original DOM nodes, retaining their controls and active preview/editor instances. They can be dragged by their title bars, resized, and docked back. Closing Map-Map restores all panes to the grid.
- This is an in-app window system, not separate OS/browser windows. Source inspection only; browser drag, resize, and WebGL interaction remain unverified.


### 2026-12-29 — Confirmed import, immutable working cache, and restore
- Open Map and raw BMP import now decode into a candidate and show a YES / NO replacement prompt before `applyOpenedMap()` changes the working document. Cancelling leaves the current document and undo history untouched.
- Added read-only inspection of the existing Map Snapshot Cache through its current `getCachedXmapSnapshot()` API.
- Added a separate `xanadu-map-authoring-cache` IndexedDB store. Cache Working XMAP adds an immutable revision only after explicit YES confirmation; Restore Latest Cached XMAP stages and validates the latest revision and requires a second explicit confirmation before replacing the working document.
- Existing cached revisions are never overwritten or deleted by the Designer UI. The existing Map Snapshot Cache write routine is not used because it prunes prior records.
- Static source checks only; browser IndexedDB, file picker, import confirmation, and restore behavior remain unverified.

- Follow-up source correction: each confirmation now uses an action-specific YES label (replace, add cache revision, or restore), and opening the temporary Preview Floor again restores its original dialog title after cached-preview inspection.

- Documentation reconciliation: the older Geometry file-menu summary now matches the branch-selectable Git commit and staged import/cache workflows; the Maps README now correctly records that Toolbox groups start collapsed.

- Updated the root Map-Map dossier's working-branch metadata to `Designer/map-suite` and recorded the integrated suite additions; historical source-branch references remain as historical implementation records.


### WebGL prop transforms — Pass 25

The Structure Editor's existing Three.js 0.180.0 scene now includes Move / Rotate / Scale gizmo handles for the selected attached prop. Raycast handle manipulation updates the 3D model live and persists a JSON transform (offset, Euler rotation, scale) alongside—not in place of—the structure ID, snap-point ID, and singular pin. The Viewfinder applies these authored transforms to the matching runtime placement. Renderer resources remain transient and are disposed with the editor. Browser interaction and visual parity remain unverified.

- Follow-up: the Viewfinder now consumes staged `mapMapData` before the last recompiled floor payload, so prop transform edits are visible in the runtime preview prior to RECOMPILE.


### WebGL surface painting — Pass 26

The Structure Editor's existing Three.js 0.180.0 model viewport now has Paint on 3D Model mode with brush color, UV radius, and opacity. Pointer rays intersect the selected 3D structure mesh; UV coordinates are appended as brush dabs to a dedicated paint-only material layer. The World Instance's existing material shader samples a runtime-generated CanvasTexture reconstructed from those XMAP-persisted UV strokes. The base Material Authority profile remains intact. Paint data is stored under the existing Map-Map material-layer payload; CanvasTexture/GPU resources are transient and disposed with the material clones.

World Instance advanced from **1.7.47** to **1.7.48**. The XMAP and Map-Map payload versions are unchanged. Browser/WebGL interaction, UV seam/texture orientation, and XMAP round-trip remain unverified.


### 2026-12-29 — Reserve transition footprints during authoring

- Added floor-aware 1×1 tile footprint checks for authored transitions. New UP/DN stair pairs require a clear footprint on both adjacent floors; Area Portal endpoints cannot overlap existing objects or transitions.
- New room-marker and object placements are rejected on transition tiles. Moving an object onto a transition footprint is rejected. Moving a stair pair checks both floors, and moving an Area Portal Pair checks both proposed endpoints.
- World Instance also rejects runtime-spawned normal and Stalker Mimic chests on transition tiles, alongside the existing actor-placement footprint checks.
- Existing imported records are preserved; no map-format field or migration was added. World Instance independently derives runtime footprint colliders and keeps those tiles passable to the Player.
- The Designer's Map-Map Trap / Trigger Zones remain a separate per-event-instance tile-footprint feature; their gameplay event effects are not implemented by this pass.
- Static source checks only. Live pointer interaction, legacy-overlap handling, actor placement, and stair/portal traversal remain unverified in a browser.

### 2026-12-29 — Repair blocking inline JavaScript syntax errors
- Corrected a literal `\\n` token embedded between the Falsifier Apply and Clear event-listener statements; it was parsed as invalid JavaScript rather than a line break.
- Removed a duplicated fragment of the raw-BMP import handler that remained after the handler's `finally` block and introduced a second unmatched `catch`.
- Both inline JavaScript blocks now pass isolated JavaScript syntax compilation. This restores the possibility of the main editor initialization and event wiring executing; it does not establish that every tool action works correctly.
- Live browser verification remains outstanding. No Authority version, map-format version, dependencies, or map-data contracts changed.
