## Eye acquisition target boundary — runtime implementation

Eye acquisition remains camera-only and does not alter Player coordinates, Grid, Collision, Movement, or successful-step accounting. Interface holds the Eye over a registered World target for 1,000 ms, fills the separate tick-ring, and commits the target on release. False Candle / False Door switch links use a 75-tile maximum and at most one floor difference. Extinguished switch state is retained across floor transitions during the active run.


## Eye acquisition target boundary — design extension

The Eye's existing center-ray, line-of-sight, and camera-only movement boundary remain intact. The target registry is extended for exploration interactions: False Walls, False Candles, Booby Trapped Chests, Booby Trapped Doors, Magically Sealed Doors, all NPCs, and world objects other than ordinary walls, floors, and ordinary non-special candles. False Doors and False Candles are outlined. Holding the Eye on an eligible target fills a separate Interface tick-ring; releasing after completion commits the target and routes its interaction. This does not move the Player, create a movement step, or change grid/collision authority.

False Candle / False Door association uses a maximum 75-tile range and no more than one floor difference. Multiple candles may be required for one door; when multiple doors are in range, candle requirements are rolled per door. False Door and False Wall remain separate names pending clarification.


# SPATIAL Runtime Dossier

## Scope and authority

Spatial Authority composes the Grid, Collision, and Movement services over the active World. It provides dependent authorities with a consistent spatial API without creating a second world map or a separate Player position.

Spatial Authority reports version **1.1.0**.

## Grid

`GRID.js` defines the one-unit tile coordinate model:

- Tile size is 1 world unit.
- Coordinates are validated and normalized to integer tile coordinates using a small coordinate tolerance.
- Cardinal directions are north, east, south, and west, with shared direction vectors.
- Tile keys, coordinate conversion, cardinal adjacency, neighbor lookup, distance, and walkability queries are provided.
- Walkability is queried from the existing World; Grid does not generate or store a second floor map.

## Collision

`COLLISION.js` validates tile occupancy and cardinal movement transitions using Grid. It reports clear/blocked outcomes and explicit invalid-origin, invalid-destination, invalid-direction, or shutdown reasons. It does not move the Player or modify World geometry.

## Movement

`MOVEMENT.js` coordinates Grid and Collision to execute validated one-tile movement and cardinal turns. Forward/backward movement is one tile; left/right turns change heading without recording a movement step. Movement reports state and operation results but does not install keyboard listeners.

The World Instance remains responsible for its own input handling and Player/world position. It visually interpolates the rendered World over 120 ms after each accepted tile step, without changing the one-tile logical move, collision result, or step-event timing. Movement and turning input are held during that short visual translation. World Authority connects successful World movement to Gameplay session and encounter systems.

## Lifecycle and rebinding

Spatial Authority initializes from World Authority, creates Grid, Collision, and Movement, and exposes those systems to dependent authorities. When the active World Instance is replaced, `rebindWorld(world)` reconnects the spatial services to the replacement World. Shutdown releases the composed systems.

## Authority boundaries

Spatial does not construct the World Instance, generate geometry, maintain independent Player state, install keyboard listeners, render scenes, or implement combat/gameplay rules. The active World remains the source of truth for walkability and position.

## Source files

- `SPATIAL_AUTHORITY.js`
- `GRID.js`
- `COLLISION.js`
- `MOVEMENT.js`
- World ownership and transition behavior: `../01_WORLD/WORLD.md`

This dossier records the current one-tile spatial services; it does not introduce a new movement controller or input authority.


## Exploration Eye movement boundary

The Eye's constrained free-look is camera orientation only and does not alter Grid, Collision, Movement, Player coordinates, or successful-step accounting. World Instance rejects movement and turning while the Eye is held or returning to center. Spatial Authority remains unchanged and receives no Eye-specific movement operation. The cardinal letter beneath the Eye is a camera-heading readout, not a movement-facing indicator; the removed Compass dial has no Spatial Authority dependency.
