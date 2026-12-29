# ASSET AUTHORITY STATUS DOSSIER

## Current implementation

There is no standalone Asset Authority in this directory. The directory currently contains only its placeholder file; no independent asset catalogue, loader, or lifecycle authority is implemented here.

Current asset responsibilities are distributed among existing systems:

- CORE registers runtime assets and discovers/loads map assets.
- Geometry Material Resources resolves repository-relative material textures and builds material source sets.
- Material Authority and Material Processor validate/load texture resources and create materials.
- Yōma Generator owns reusable procedural model templates and their shared resources.
- Yōma Instance Authority creates and removes world-attached instances while preserving Generator ownership of shared templates.
- Rendering Authority applies prepared materials to active World meshes.

## Status

A separate Asset Authority is not implemented. The current distributed ownership above is the runtime behavior; no future asset-system architecture is inferred by this dossier.


## Stalker footprint decal asset

- **File:** `Authorities/09_ASSET/STALKER/FOOTPRINT_DECAL.svg`
- **Format:** Transparent-background SVG floor decal.
- **Appearance:** One paired set of bare human footprints, rendered in dark, dried, stale-blood crimson with worn, mottled edges.
- **Orientation:** The footprint pair is authored facing toward the top of its texture and can be rotated to match the direction of travel.
- **Runtime use:** World Instance loads this presentation SVG directly for the transient Stalker floor decal and owns its mesh/material lifecycle. It is not an environment material source set and does not alter the existing floor-material pipeline.
- **Scope:** The asset itself remains artwork only; placement, movement synchronization, and encounter progression are owned by World / CORE integration.
