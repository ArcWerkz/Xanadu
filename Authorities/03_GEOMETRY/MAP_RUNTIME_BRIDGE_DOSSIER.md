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
