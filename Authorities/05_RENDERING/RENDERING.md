## Deceptive-object outlines and Eye acquisition ring — runtime implementation

False Doors and False Candles receive a world-space outline. The Eye acquisition tick-ring is separate Interface UI and does not alter, replace, or render as part of the Eye glyph. Existing Eye geometry, cardinal readout, camera look limits, and recenter behavior remain unchanged.


## Deceptive-object visual states — design extension

False Doors and False Candles receive a visible outline so their special status is readable in exploration. The Eye's acquisition tick-ring is separate Interface UI and must not alter, replace, or be rendered as part of the existing Eye glyph. The existing Eye model, cardinal readout, camera look limits, and recenter behavior remain unchanged. No other object materials or rendering behavior are implied by this design entry.


# RENDERING Runtime Dossier

## Scope and authority

Rendering Authority connects Geometry's material systems to the active World scene and applies materials to the registered world meshes. It reports version **1.2.0**.

Rendering is a world-material application layer. It does not own the World Instance, create map geometry, define combat behavior, or own UI/UX presentation.

## Initialization and dependencies

Rendering Authority obtains Geometry Authority and its exposed systems through the runtime authority registry. It accesses the active World scene, camera, renderer, and Material Authority through the geometry/world integration contracts.

It maintains the material application state and the active geometry/world references. Startup applies the configured world materials to the registered mesh targets.

## Material groups

The current material groups are:

| Material ID | World target |
|---|---|
| `MAT-FLOOR-001` | Floor |
| `MAT-FLOOR-START-001` | Start-room floor |
| `MAT-WALL-001` | Wall |
| `MAT-PILLAR-001` | Pillar |

Rendering resolves each target mesh through World/Geometry material-target registration, loads the corresponding material through Material Authority, and applies it to the mesh. The Material Authority and Processor own material construction and texture loading; Rendering owns applying the prepared material to world targets.

## World replacement

When CORE replaces the active World, Rendering Authority rebinds to the new World/Geometry scene references and reapplies world materials to the replacement world's registered targets. Shared material resources remain managed by Geometry's material systems.

## Source boundaries

- `RENDERING_AUTHORITY.js`
- Material construction and resource lifecycle: `../03_GEOMETRY/GEOMETRY.md`
- World scene ownership: `../01_WORLD/WORLD.md`

This dossier excludes interface rendering, HUD layout, panels, and other UI/UX presentation.


## Exploration camera look

World Instance remains the owner of the camera and render loop. The free-floating Eye adds a bounded camera look offset (±30° horizontal, ±45° vertical) and a 260 ms ease back to Player-forward when released. Interface presents only the Eye and a single cardinal letter directly beneath it; the circular Compass background, graduations, ordinal labels, and numeric bearing have been removed. Rendering Authority consumes the World camera as supplied; it does not own or calculate Eye look.


## Stalker footprint decal

The existing Stalker marker produces a World-owned floor mesh textured from `Authorities/09_ASSET/STALKER/FOOTPRINT_DECAL.svg`. Rendering Authority does not own or animate it; World Instance loads and animates the decal alongside Player movement.
