# MOVEMENT INPUT STATUS DOSSIER

## Current implementation

There is no standalone Movement Input Authority in this directory. The directory currently contains only its placeholder file.

Keyboard movement and turning are currently handled by `WORLD_INSTANCE.js`, which owns the World Instance's input listeners and forwards valid movement through its own world/movement operations. `MOVEMENT.js` under Spatial provides validated one-tile movement and cardinal turning, but deliberately does not install keyboard listeners.

## Authority boundary

- World Instance owns the current browser input listener and applies movement/turn commands.
- Spatial Movement coordinates Grid and Collision for validated movement.
- World Authority exposes the stable movement API and connects successful steps to Gameplay session and encounter systems.

A separate input authority is not implemented. Do not treat the directory placeholder as evidence that a standalone input subsystem exists.
