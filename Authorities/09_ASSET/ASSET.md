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
