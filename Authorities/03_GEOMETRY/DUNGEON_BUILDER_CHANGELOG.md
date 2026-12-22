# Dungeon Builder Changelog

Component: `Authorities/03_GEOMETRY/DUNGEON_BUILDER.js`

## 2026-12-22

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
