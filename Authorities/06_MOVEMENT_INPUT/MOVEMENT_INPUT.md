# MOVEMENT INPUT STATUS DOSSIER

## Current implementation

There is no standalone Movement Input Authority in this directory. The directory currently contains only its placeholder file.

Keyboard movement and turning are currently handled by `WORLD_INSTANCE.js`, which owns the World Instance's input listeners and forwards valid movement through its own world/movement operations. After an accepted tile step, the Player's logical position and gameplay step resolve immediately; only the rendered World translation is interpolated over 120 ms. Directional input is ignored until that interpolation finishes. Turning remains immediate while stationary, and direct position handoffs/reset snap to the authoritative tile. `MOVEMENT.js` under Spatial provides validated one-tile movement and cardinal turning, but deliberately does not install keyboard listeners.

## Authority boundary

- World Instance owns the current browser input listener and applies movement/turn commands.
- Spatial Movement coordinates Grid and Collision for validated movement.
- World Authority exposes the stable movement API and connects successful steps to Gameplay session and encounter systems.

A separate input authority is not implemented. Do not treat the directory placeholder as evidence that a standalone input subsystem exists.


## Eye free-look input boundary

The free-floating Eye control receives pointer drag in Interface Authority at its existing HUD position. While held, keyboard movement/turn requests are rejected by World Instance; Eye movement does not count as a step or turn. On release, the Eye springs back to its resting screen position and the camera recenters over 260 ms; movement/turning becomes available when the return finishes. Active battle movement locking also releases the Eye. The cardinal letter beneath the Eye is read-only and does not accept input.
