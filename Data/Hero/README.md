# Hero Locomotion Tuner

Standalone browser toolkit for tuning XANADU's camera-driven locomotion model.

## Launch

Open `Data/Hero/LOCOMOTION_TUNER.html` in a modern browser with WebGL enabled and network access for the Three.js module import.

The preview uses a procedural, faceless anatomical proxy. The proxy is a visualization aid; the player camera is modeled as the head node. The rig stays at the origin on a treadmill-style track in a black-and-white checker room.

## Controls

- **Walk / Jog** start the selected gait cycle.
- **Stop** stops gait playback without resetting the tuning values.
- Walk and jog cycle selectors choose the active cadence/stride profile.
- **Turn left / Turn right / Turn back** issue discrete rotational impulses.
- Direct game-input buttons and W/A/S/D or arrow keys exercise the same movement triggers.
- Analog X adds continuous turning input; analog Y starts/stops locomotion and modulates gait intensity.
- Condition presets apply modifiers for Normal, Wounded, and Intense Pressure.
- Blend presets adjust head stabilization response.

## Mixer sections

1. Gait and cadence
2. Footfall and recoil
3. Hip and shoulder sway
4. Head stabilization
5. Rotational follow-through
6. Idle and balance

Each mixer section has a **Save impulse** export. Walk, jog, left-turn, right-turn, and back-turn have dedicated exports as well. **Save character movedata** packages the complete parameter set, selected cycles, and condition modifiers. JSON can be loaded back into the tuner.

## Data intent

Exports use versioned schemas:
- `xanadu.movedata.impulse` for a reusable section or action impulse.
- `xanadu.movedata.character` for a complete character movement profile.

Movement conditions are modal modifiers, not separate animation systems. This allows future wounded, pressured, burdened, or other states to attenuate or amplify the same underlying movement inputs.

## Scope

This is a tuner and preview tool only. It does not change the live player movement authority or connect to runtime gameplay. Its JSON exports establish the initial data shape for later integration.

## Timeline editor

The editor uses an After Effects-style hierarchy: each scalar movement parameter is a track, each track expands into Walk, Jog, Turn Left, Turn Right, Turn Back, and Idle impulse lanes, and each lane contains confirmed key nodes. Set the playhead time, choose a track and impulse, enter a value, place the node, then explicitly confirm it.

Confirmed nodes compile into a revisioned runtime movement cache using the `xanadu.runtime.movement-cache` schema and declared Hero locomotion/camera/state dependencies. The selected impulse is evaluated at the timeline playhead and its interpolated parameter values drive the shared procedural rig, so both preview panes show the same resulting motion.

Deleting a node rebuilds the active cache from the remaining confirmed nodes. Undo removes the newest runtime cache revision and restores the preceding compiled node set, rather than only undoing an editor marker.

## Dual preview

- **Dummy / Rig View** shows the procedural anatomical proxy in the checkerboard room.
- **In-Game / Camera View** follows the proxy head camera and shows the same scene from the player-facing camera.
- Each view can be independently enabled or disabled. Both are driven by the same rig, movement state, and active runtime cache.
