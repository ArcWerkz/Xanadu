## Eye acquisition and action handoff — runtime implementation

The Eye's existing pointer-held free-look and movement lock remain unchanged. A separate acquisition ring fills over 1,000 ms while the held Eye remains on an eligible target. Release commits the target and returns the Eye to rest; the Interface exposes the target-specific action. Acquisition does not create a successful movement step or alter keyboard mappings.


## Eye acquisition and action handoff — design extension

The Eye retains its existing pointer-held free-look and movement lock. While the held Eye remains aimed at an eligible registered target, a separate tick-ring progressively fills. Releasing after completion commits the target and returns the Eye to its resting position; the Interface then exposes the target-specific action button. Pressing that button invokes the interaction. This is not a movement input and does not create a successful world step. The Eye glyph and existing keyboard mappings are unchanged.


## World-local Forward throughput gate — implemented

There is no standalone Movement Input Authority. Forward input is gated by World Instance through the World-local `WORLD_ACTUATION.js` support module (**0.1.0**); World retains ownership of player position, facing, collision, traversal, animation, and successful-step processing.

- Holding W / Arrow Up drives a continuous one-tile impulse stream.
- While a movement animation is active, exactly one additional Forward step may be buffered (buffer +1). Further input does not build a multi-step queue.
- When the current animation completes, the buffered step is dispatched through the existing World movement method and validated against the then-current World state.
- Releasing Forward or losing window focus clears the pending step. A blocked step stops further attempts until Forward is released and pressed again.
- A / Left and D / Right remain independent discrete quarter-turn commands. S / Down remains its own discrete 180-degree Pop command and does not use the Forward buffer.

The gate controls input acceptance, throughput, and the single pending-step buffer only. It does not validate walkability, move the Player, bypass locks, or own post-step effects. World remains the movement authority; successful steps continue through existing World Authority and CORE processing. Eye look, battle locks, World replacement, and shutdown cancel or reject pending Forward input as appropriate.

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

The in-game **OPTIONS** service-tray button exposes its entries directly as a dropdown. Its **CONTROLS** entry opens this mapping in the service pane; it does not create a second input layer or alter the underlying World Instance controls.


## Keyboard and Eye controls

World Instance installs the active keyboard listener. The current mapping is **W / Arrow Up** to move forward one tile, **S / Arrow Down** to turn 180 degrees, **A / Arrow Left** to turn left 90 degrees, and **D / Arrow Right** to turn right 90 degrees. There is no backward-step input. The Eye accepts pointer drag for constrained free-look; releasing it returns the camera to Player-forward view. Keyboard movement and turning are unavailable during movement interpolation, movement lock (including active battle), and while Eye look is engaged or returning. These controls are also listed in the in-game **OPTIONS → CONTROLS** reference. The OPTIONS tray button itself opens the dropdown; there is no nested Options-menu toggle.
