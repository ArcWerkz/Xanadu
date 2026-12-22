# Dungeon Builder Changelog

Component: `Authorities/03_GEOMETRY/DUNGEON_BUILDER.js`

## 2026-12-22

### Version 1.3.2 — Nurikabe wall runs

- Connected yellow wall-Yōma edge markers to the existing Nurikabe model through Yōma Instance Authority.
- Consecutive collinear markers on the same wall line are grouped into one Nurikabe instance; gaps, turns, and separate wall lines produce separate instances.
- Each instance is centered on its complete marked run, rotated to face the wall interior, and scaled horizontally to span the run length. A two-edge run produces one two-tile-wide Nurikabe.
- Removed wall-Yōma markers from the unimplemented-placement warnings. Door markers remain structural metadata.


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
- Door and wall Yōma edge records are decoded into `plan.placements`; their gameplay entities/behaviors are not instantiated by Architecture.
- Existing Architecture and Material Authority texture behavior remains unchanged.
- No map is selected or built automatically during runtime startup. The game or a later caller must request a map by ID.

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
7. **Check placements.** Door and wall Yōma edge markings plus object sidecar placements appear in `result.plan.placements`. They are decoded and positioned, but their gameplay entities and behaviors are not instantiated yet.

### Important checks

- The file must be a Windows BMP, 24-bit, uncompressed BI_RGB.
- Keep the exported dimensions and exact palette colors. Do not resize, recolor, optimize, or resave it through an editor that may alter pixel values.
- The pixel dimensions must be odd and at least 9 × 9; the logical map dimensions are half the pixel dimensions minus the edge/corner encoding.
- The map ID must match the filename exactly, excluding `.bmp`.
- The map must be deployed at the same repository path before the hosted game can fetch it.
- No map is loaded automatically at startup. A runtime caller still needs to request its ID after Geometry Authority initialization.
- A successful decode/build does not yet create door or Yōma gameplay objects. That is a separate integration step.
