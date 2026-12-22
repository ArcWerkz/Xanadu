# Dungeon Builder Changelog

Component: `Authorities/03_GEOMETRY/DUNGEON_BUILDER.js`

## 2026-12-22

### Version 1.1.0 — Dungeon map image decoding

- Added the `XANADU_DUNGEON_MAP_V1` image format decoder through the exported `parseMapImageData(imageData)` function.
- Added exact RGB palette decoding for black, corridor, room, water, unlocked door, locked door, and wall Yōma markers.
- Added validation for image data, minimum dimensions, odd pixel dimensions, opaque pixels, recognized terrain and edge colors, terrain/edge color misuse, and reserved black corner pixels.
- Decoded logical terrain cells into `tiles` records containing `x`, `z`, and `terrain`.
- Decoded edge markers into `edges` records containing `x`, `z`, `direction`, and `type`.
- Preserved terrain identity in floor descriptors produced by `buildPlan()`.
- Kept each encoded terrain pixel mapped to exactly one logical tile; no corridor expansion, contraction, smoothing, or neighbor-based footprint inference is performed by the image decoder.

### Current behavior and integration boundary

- `parseMapImageData()` accepts decoded canvas-style `ImageData`; it does not load or decode a PNG file or URL itself.
- `buildPlan()` currently accepts a nonempty array of floor-tile records. It does not accept the complete object returned by `parseMapImageData()`.
- The builder currently derives wall descriptors from neighboring tile occupancy.
- Parsed edge records (unlocked doors, locked doors, and wall Yōma) are returned as metadata but are not yet consumed by `buildPlan()` or `ARCHITECTURE.js`.
- The browser editor exports the v1 PNG format, but the export-to-runtime file loading and parsing path is not yet connected.
- Existing Architecture and Material Authority behavior was not changed as part of the map-image decoder work.

