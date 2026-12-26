# GEOMETRY Runtime Dossier

## Scope and authority

Geometry Authority coordinates map parsing, structural planning, architecture construction, and material resources for the active World. It reports version **1.6.0**. The Dungeon Builder reports **1.5.3**; Architecture reports **1.0.0**.

Geometry Authority depends on Spatial Authority and the active World scene. It creates the Dungeon Builder and Architecture systems, initializes Material Authority/resources, and exposes map loading, dungeon loading, plan building, and world-rebinding operations.

## Map inputs and parser contracts

Dungeon Builder supports three related map data paths:

1. A legacy BMP map with an optional matching `.objects.json` sidecar.
2. A BMP map with an optional matching `.mapdata` sidecar.
3. A `.dungeon` manifest that lists an ordered set of floors, each referencing its BMP and selected sidecar format.

The BMP parser accepts the established uncompressed 24-bit BI_RGB format with odd pixel dimensions of at least 9 by 9. The image dimensions encode a logical map of `(pixelWidth - 1) / 2` by `(pixelHeight - 1) / 2` cells. Terrain and edge colors are parsed separately; unknown/transparent pixels and invalid map dimensions are rejected.

The current palette includes black, corridor gray, room brown, beige start-room terrain, light-pink Safe Room terrain (#F4B6D2), blue water, green unlocked edges, red locked edges, and yellow Yōma wall edges. Authored placements and transitions are stored in sidecars rather than inferred from visual presentation.

The JSON sidecar format is `XANADU_DUNGEON_OBJECTS_V1`; the plain-text mapdata format is `XANADU_MAPDATA_V1`; the plain-text dungeon manifest format is `XANADU_DUNGEON_V1`. Parsers validate dimensions, placement coordinates/types/slots/directions, Player start placement, transition records, manifest floor ordering, floor naming, and transition consistency.

### Obelisk Safe Room authoring

The Dungeon Map Designer includes a light-pink `safeRoom` terrain and a centered `obelisk` room marker rendered as a black upward-facing triangle. The Obelisk marker must occupy a Safe Room tile; a floor may contain only one Obelisk and must include another eligible ordinary room for same-floor relocation. Dungeon Builder validates the marker and terrain in both JSON and plain-text mapdata sidecars. Safe Room terrain uses the same World Instance material target as the beige Player start room. The Obelisk is instantiated by CORE as a Talk NPC; its current room suppresses enemy encounter checks and clears Conditions on entry. On failed Transmog, runtime moves the Obelisk and transfers Safe Room terrain/material assignment to another eligible room on the same floor.

## Structural map behavior

- A Player start position is separate metadata with tile coordinates and cardinal facing.
- Boss markers register a physical Boss Yōma model and a contact-triggered manifestation. Stalker Spawn and Stalker (Mimic Chest) markers are room-condition triggers: 11 successful steps inside the marked room arm an ambush warning, and the next successful step triggers the encounter. The Mimic Chest variant adds a non-interactive chest prop.
- Rusty Key, Silver Key, and Boss Key markers are assigned to successive Yōma spawns in their room.
- Consecutive red locked-edge segments are grouped into doors: one segment is single, two are double, and three or more are grand/triple. The matching key is checked by World Authority/Gameplay State and remains in Inventory after opening.
- Yellow Yōma wall-edge segments are grouped into continuous collinear Nurikabe runs. Gaps and changes in line/direction split runs.
- Dungeon manifests preserve explicit floor order and can mix JSON and mapdata sidecars across floors.
- Stair counterparts are derived from adjacent floor indexes and matching coordinates. Area Transitions use authored line geometry, facing, and optional destination map/floor/transition assignment.
- World Instance renders a purple, passable cylinder at every authored transition point: one point for each stair transition and both endpoints for each Area Transition. Each marker has a 0.8-unit diameter within its 1-unit tile and spans the 3.5-unit room height from floor to ceiling boundary. Markers remain visual-only and do not block movement. Runtime staircases occupy a 1×1×1 tile volume. Three graduated treads each use one-third of the tile's run, with paired banisters on both sides; UP remains blue and DN remains green. Stair assemblies are passable and do not alter transition pairing or activation.

Geometry validates and produces structural plans. World Instance constructs and owns the active world-space scene and objects; CORE coordinates map transition lifecycle and content registration.

## Architecture construction

`ARCHITECTURE.js` builds wall/floor groups from geometry descriptors and adds/removes generated groups from the supplied Three.js scene. Geometry Authority owns the architecture builder instance, not the World scene itself.

## Material pipeline

Material Authority coordinates Material Registry, Session Cache, and Material Processor.

- Material identity and source-set identity are separate.
- Diffuse is the required texture input; specular, ambient occlusion, and normal maps are optional.
- Material Blob stores validated image inputs and their source references.
- Material Resources resolves repository-relative texture assets and creates source sets.
- Material Processor loads/validates image resources, prepares texture maps, creates Three.js materials, and supplies fallback textures when source inputs are absent or invalid.
- Session Cache owns session resources and object URLs and disposes owned cached values on replacement, removal, clear, or shutdown.
- Rendering Authority applies the resulting materials to registered World meshes.

The current registry includes floor, start-room floor, wall, and pillar material identities. The floor and wall source sets have repository texture assets; start-room texture input remains unset and uses the standard floor fallback.

## Current boundaries

Geometry does not own combat, enemy selection, Yōma generation, Player progression, or UI/UX. The Map Designer's presentation and editing controls are excluded from this dossier; only the parser, data formats, validation, and runtime geometry contracts are recorded here.

## Source files

- `GEOMETRY_AUTHORITY.js`
- `DUNGEON_BUILDER.js`
- `ARCHITECTURE.js`
- `04_MATERIAL/MATERIAL_AUTHORITY.js`
- `04_MATERIAL/MATERIAL_REGISTRY.js`
- `04_MATERIAL/MATERIAL_BLOB.js`
- `04_MATERIAL/MATERIAL_PROCESSOR.js`
- `04_MATERIAL/MATERIAL_RESOURCES.js`
- `04_MATERIAL/SESSION_CACHE.js`
- Map data reference: `MAPS/README.md`

## Authored chest accessory loot

Map-authored Chest placements may specify an accessory type (`head_face`, `ring`, `earring`, `brooch`, or `amulet`) and rarity (`Common`, `Rare`, `Brilliant`, `Prismatic`, or `Ancestral`). Either setting may be `random`. The settings are retained in decoded map placements and passed to the World Instance chest interaction. Old sidecars without these optional properties remain valid.
