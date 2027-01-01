# Map-Map

Map-Map is the 3D authoring utility integrated into the Dungeon Map Designer. It owns visual asset selection, object/model placement refinement, material and texture authoring, orientation and fine transforms, prop-to-structure attachment, and its separate lighting utility.

Map-Map is a distinct authoring surface and document set, not a replacement for the 2D Map Designer. Its code currently remains embedded in `Authorities/03_GEOMETRY/DUNGEON_MAP_DESIGNER.html`. This folder is the authoritative home for Map-Map design and implementation documentation.

## Documents

- [Map-Map implementation dossier](MAP_MAP_DOSSIER.md) — recovered implementation history, persistence contract, source locations, and verification limits.
- [Floor themes and asset folders](FLOOR_THEMES_AND_ASSETS.md) — five visual floor types, category slots, model folders, and per-type texture sets.
- [Room ownership integration](ROOM_OWNERSHIP_INTEGRATION.md) — automatic Room ID association for all placed objects and props.
- [Camera, mount points, and lighting](LIGHTING_AND_CAMERA.md) — viewport navigation, mount-point persistence, two-stage light authoring, runtime shadows, and rendering limitations.
- [Presentation workflow assessment](PRESENTATION_WORKFLOW_ASSESSMENT.md) — Substance-style materials, Blender-style snapping and transforms, Cycles-informed lighting, dependency decisions, and verification plan.

## Current source locations

- Editor and embedded Map-Map UI: `Authorities/03_GEOMETRY/DUNGEON_MAP_DESIGNER.html`
- XMAP parsing, validation, and encoding: `Authorities/03_GEOMETRY/DUNGEON_BUILDER.js`
- Runtime scene, material, lighting, and Map-Map consumption: `Authorities/01_WORLD/WORLD_INSTANCE.js`
- Base material definitions and texture inputs: `Authorities/03_GEOMETRY/04_MATERIAL/`
- Existing map archive directory: `Authorities/03_GEOMETRY/MAPS/`

## Current state

The `Designer/map-suite` branch contains the most complete Map-Map source and documentation found in the branch audit. It includes the versioned XMAP payload, Viewfinder, separate Three.js prop and structure editors with visible camera presets and orbit/pan/zoom navigation, editable mount points, material overrides/layers, UV painting, and two-stage object lighting with an advanced Light Editor. Runtime PointLights support authored range, decay, and opt-in soft shadow maps.

The five-type theme system and dedicated model/texture asset library described in the theme document are not yet implemented. Room IDs are also not yet part of the placement data contract. HDRI/IBL and baked LightProbe workflows remain future work pending an authoritative environment-asset and runtime-cache contract. JavaScript syntax checks pass, but browser/WebGL interaction, visual shadow output, and full XMAP round-trip tests remain outstanding as recorded in the implementation dossier.

## Ownership rules

- Map-Map authors visual configuration; the Map Designer owns the 2D floor layout and placement authoring.
- Authored configuration is stored in the XMAP floor's versioned `mapMap` payload; generated Three.js objects, textures, shaders, and GPU resources remain runtime-only.
- Model and texture files live in the MAPS asset library. XMAP stores stable asset references and authored settings, not duplicated model binaries.
- Room membership is inherited from the room containing an object's placement. Authors do not manually assign Room IDs.
- A visual floor type is a theme selector (1–5), not the existing battle-room terrain type such as `battleRoom`, `bossRoom`, or `stalkerRoom`.
