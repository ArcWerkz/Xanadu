## 2026-12-30 — Direct Designer source refresh and catalogue-independent bridge import

The Performance Map Runtime Bridge now resolves the selected repository branch to its current commit SHA before refreshing the Authorities/03_GEOMETRY/MAPS/ listing. It reads the selected XMAP/BMP and any matching sidecar from that same immutable commit, and displays the source branch and commit in its diagnostics. A refresh re-resolves the branch head; an import does not mix files from different moving branch revisions.

Repository BMP import no longer fetches or requires catalogue.json. It reads the BMP directly, then checks for a same-basename .mapdata sidecar and, if absent, a same-basename .objects.json sidecar. If neither exists, the map remains importable with terrain and edge data only. XMAP import remains a direct archive read and does not require a catalogue or manifest. Both formats continue through the canonical Performance DUNGEON_BUILDER.js parsers and the existing isolated WORLD_INSTANCE.js preview renderer. Local-file import remains supported.

The extension filter and BMP basename extraction now use correctly escaped extension patterns. The bridge remains read-only: it does not edit Designer files, commit changes, or change the production CORE loading path. This is a developer validation/preview path, not a gameplay dependency.

Verification performed for this pass:
- Confirmed the bridge imports parseXmapBuffer, parseMapBitmap, parseMapDataText, and parseMapObjectData from the canonical Performance Dungeon Builder.
- Confirmed the bridge preview uses createWorldInstance({ previewOnly: true }).
- Confirmed the previous repository path fetched catalogue.json before either XMAP or BMP parsing and used a moving refs/heads raw URL.
- Confirmed the new path resolves the selected branch SHA, lists the MAPS folder at that SHA, and reads map/sidecar files from the same SHA.
- JavaScript syntax validation and live browser/API/WebGL testing are pending; no claim of successful browser preview is made.

## XMAP reader recovery and edge-reference compatibility

DUNGEON_BUILDER **1.7.16** now supplies both decoded BMP tiles and edges to XMAP mapdata validation. It also canonicalizes interior north/west edge references to the equivalent south/east bitmap edge, matching the BMP edge-channel storage convention.

The XMAP reader has a deliberately narrow recovery path for invalid door-deception overlays. If a door deception references a missing edge, the wrong edge type, or an edge run of the wrong length, the reader skips that deception only and leaves the underlying authored map data unchanged and retains all other valid floor data. The floor carries a structured `INVALID_DOOR_DECEPTION_SKIPPED` warning. CORE_ENTRY **1.9.205** emits each warning during XMAP directory discovery with archive and floor identity. Direct `parseMapDataText` / `parseMapObjectData` use remains strict by default, and XMAP encoding remains strict. No Designer-authored file is modified and no map-format version changed.

### Verification

- JavaScript syntax compilation of the complete DUNGEON_BUILDER module passed.
- The actual Designer `prison-tester1-map.xmap` archive (112,872 bytes; six floors) was decoded with the Performance parser. All six floor records loaded. One malformed single-segment False Door overlay was skipped and reported; the valid one-segment Magically Sealed Door on a west-facing authored edge was retained after edge canonicalization.
- A direct strict-mode regression check confirmed malformed False Door data is still rejected when the recovery option is not enabled.
- Browser startup, live GitHub raw-content fetch, and gameplay interaction remain unverified.

## XMAP reader edge-context compatibility repair

DUNGEON_BUILDER **1.7.15** fixes a cross-branch XMAP decode defect. `parseXmapBuffer` previously decoded the floor bitmap and called `parseMapDataText(record.mapdata, map.tiles)` without passing `map.edges`. Mapdata validation consequently received an empty edge list. False Door and Booby Trapped Door validation then calculated a door run without the authored red/green edge segments and rejected valid two-segment doors.

The XMAP reader now calls `parseMapDataText(record.mapdata, map.tiles, map.edges)`. This preserves strict validation while supplying the exact edge context required by the validator. Designer-authored archives and mapdata are not rewritten. No XMAP or mapdata format version changed.

Verification: source-level call-path inspection confirms the decoded bitmap edge list is now passed to the existing shared validator. Live browser startup, actual archive fetch, and full-map load verification remain outstanding.

## Designer MAPS folder access and production boundary

The Designer branch remains the sole authorship authority for authored map files. CORE's internal Dungeon Builder parser remains the production parser. CORE_ENTRY **1.9.202** accepts an independent `mapSource` module URL query parameter; `mapSource=Designer/map-suite` points catalogue, XMAP directory discovery, manifests, BMP files, and sidecars at the Designer branch's `Authorities/03_GEOMETRY/MAPS/` folder while the game code continues loading from its configured runtime branch. With no override, the map source follows the runtime source ref. This is read-only source selection, not a new map-loading route.

The bridge now includes a repository source dropdown for Designer and Performance MAPS folders. It lists XMAP and BMP files through the GitHub Contents API and reads selected source files and their supported sidecars for validation and isolated preview. Local XMAP and BMP imports remain available. The bridge does not write to either branch or alter authored map files.

The requested in-game Task / Asset / Art Inspector is a larger developer utility than the current World Investigator. Its implementation must be grounded in existing runtime task/queue APIs, asset registries, material authority and object metadata; no task scheduler or asset ownership should be invented as part of the UI. The current investigator is only its initial object-inspection foundation; asset browsing, task/job monitoring, art/material inspection, and source-file operations have not yet been implemented. Do not describe that broader tool as complete.

### Verification status

CORE source URL construction and bridge repository-source wiring have been updated at source level. Browser verification is still required for GitHub Contents API access, branch names containing slashes, raw file delivery, sidecar pairing, XMAP parsing, and runtime startup using the Designer map source. The bridge and source override have not been live-tested.
 
# Map Runtime Bridge and World Investigator Dossier

## Ownership

This utility belongs to `Performance/garbage-collection`. The Designer branch remains the map authoring and source-asset authority. This bridge imports and validates existing XMAP and legacy BMP/sidecar data, then previews it through the existing World Instance renderer. It does not create a new map format, alter imported files, or introduce another rendering architecture.

## Map Runtime Bridge

File: `Authorities/03_GEOMETRY/MAP_RUNTIME_BRIDGE.html`

- Imports one XMAP archive through the canonical `parseXmapBuffer` implementation in Dungeon Builder.
- Selects and previews any decoded XMAP floor.
- Imports legacy BMP with optional `.mapdata` or `.objects.json` sidecar through canonical Dungeon Builder parsers.
- Converts the decoded floor into the existing `XANADU_DUNGEON_MAP_V1` runtime map-data contract.
- Creates an isolated `createWorldInstance({ previewOnly: true })` using the existing World Instance / Three.js pipeline.
- Uses the authored Preview Player or Player start when available; otherwise chooses the first unoccupied walkable tile for a temporary preview position. The fallback is diagnostic only and does not modify the source.
- Disposes the isolated preview World Instance when cleared, replaced, or the page unloads.

The bridge does not save or commit maps. The imported source remains unchanged. Unsupported archive compression, malformed map data, missing walkable preview position, or runtime construction errors are reported in the status area.

## In-game World Investigator

File: `Authorities/01_WORLD/WORLD_INVESTIGATOR.js`

CORE installs the investigator after runtime startup with World Authority and Gameplay State Authority references. It provides a visible WORLD DEBUG toggle and F8 shortcut. While active, primary-pointer selection on the world canvas is intercepted before normal world input; the matching click event is also suppressed while active and raycast against the active World Instance's existing scene graph. A selected object is highlighted with a temporary Box3 helper.

The left pane displays object identity, UUID, type, world/local transforms, rotation, scale, geometry/material types, userData, and a live Gameplay State snapshot. The right pane displays object-tree ancestry and direct children, matching registered observation-target metadata, authored placements and transitions at the selected tile, and explicit Map-Map event/interaction links when their metadata exposes a matching object identifier/name.

Selection does not call gameplay interaction handlers, mutate map data, or persist changes. Highlight helpers are disposed when selection changes or the investigator closes. The relationship view explicitly states that connections not represented in runtime object metadata or map data cannot be inferred. The utility is diagnostic and limited to the Performance sandbox.

## Integration contract

1. Keep authored map creation and map storage on `Designer/map-suite`.
2. Keep import validation, runtime preview, diagnostics, and performance testing on `Performance/garbage-collection`.
3. Use existing Dungeon Builder parsers and World Instance construction. Do not create parallel map or renderer systems.
4. Test XMAP multi-floor selection, legacy BMP with each sidecar type, preview teardown/re-import, and malformed input handling.
5. Test investigator selection on ordinary meshes, grouped props, doors, transitions, and registered observation targets. Verify that selection blocks gameplay click handling while active and that normal input resumes when inactive.
6. Test the two panes against live state and authored Map-Map/event records. Unknown links must remain explicitly unknown.
7. Benchmark preview creation/teardown and repeated investigator selection before integration to `main`.

## Verification ledger

- Source syntax: `WORLD_INVESTIGATOR.js`, bridge module body, and CORE_ENTRY module body passed isolated JavaScript syntax compilation after static imports were removed for the check.
- Existing Designer copy: both inline scripts passed syntax compilation after the previously documented malformed Falsifier separator repair.
- No browser or in-game interaction test has been run in this implementation pass.
- No Authority or map-format version was changed. CORE_ENTRY advanced to **1.9.201** to record the investigator installation.

## In-game Developer Workbench boundary

The optional in-game Developer Workbench is separate from the map runtime bridge. It reads the runtime's registered map assets and Material Authority profiles, reports existing subsystem/persistence status, and inspects selected World objects' geometry and material/texture properties. It does not import maps, author maps, save assets, or replace the internal Dungeon Builder parser. The runtime does not currently expose a general-purpose task/job queue, so the Task Monitor reports existing subsystem state without manufacturing queue entries.

The external bridge remains an optional developer utility for repository/local map selection, canonical parsing, and isolated preview. The production game continues to use its internal parser and normal map-loading path.

### Map-source routing audit

CORE_ENTRY's .dungeon manifest request is also resolved against the selected MAPS_RAW_BASE. This closes the remaining relative path that could otherwise load a manifest from the runtime-code branch while the catalogue and map files came from the selected Designer branch.
