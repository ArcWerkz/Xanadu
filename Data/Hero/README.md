# Hero Locomotion Tuner

A browser-based movement authoring and simulation toolkit for XANADU. It uses the procedural rig for body-mechanics inspection and an isolated instance of the actual XANADU World Instance for the in-game camera preview.

## Launch

Serve the repository root over HTTP (for example, `python -m http.server` from the repository root), then open `/Data/Hero/LOCOMOTION_TUNER.html`. WebGL and network access for the Three.js ES module are required. Opening the file directly with `file://` may block module imports.

## Dual preview and pose authoring

- **The dummy is the driver; the camera is the recorder.** The procedural articulated rig is the authoritative pose source. The camera is mounted to a selected body segment and inherits its world transform; it is not animated by a separate camera-bob approximation.
- **Dummy / Rig View** displays the articulated skeleton and joint handles. Click-drag a joint handle to pose it, or select a joint and use pitch/yaw/roll controls. Engaged limbs illuminate according to gait phase.
- **In-Game / Camera View** uses `createWorldInstance({ previewOnly: true })` with a small, static 3×17 corridor track. It renders through the World Instance's own scene, camera, and renderer. The wearable camera mount defaults to head/eye and can be changed to chest or either shoulder.
- Pause freezes the pose for inspection and manual placement. A manual pose remains a temporary override unless **Store tween key** is explicitly selected at the current timeline step; stored pose keys are evaluated by the step timeline.
- Low-level parameter mixer panels are hidden by default behind **Show internal movement parameters**. The normal workflow is visual posing, movement controls, and crossfading rather than exposing every implementation parameter.
- Camera recording captures time, timeline step, mount, position, orientation, heading, and movement mode. Saving creates a `.plyrmv` ZIP container with manifest, skeleton, locomotion, camera recording, and metadata JSON entries.
- Either preview pane can be disabled independently. The preview World Instance is shut down when the tuner page is left.
- Either pane can be disabled independently. The preview World Instance is shut down when the tuner page is left.

The static track follows the isolated-preview pattern used by `Authorities/03_GEOMETRY/DUNGEON_MAP_DESIGNER.html` and `MAP_SNAPSHOT_CACHE.js`; it does not create a second renderer or alter the live game world.

## Controls

- **Walk / Jog** start the selected gait cycle; **Stop** stops playback.
- Walk and jog cycle selectors choose cadence and stride profiles.
- **Turn left / Turn right / Turn back** issue discrete rotational impulses.
- Direct game-input buttons and W/A/S/D or arrow keys exercise the same movement preview.
- Analog X adds continuous turning input; analog Y modulates gait intensity.
- Condition presets apply Normal, Wounded, and Intense Pressure modifiers.
- Blend presets adjust head stabilization response.

## Timeline and tweening

The editor borrows its hierarchy from After Effects: parameter tracks expand into impulse lanes, and each lane contains editable key nodes. Its timeline behavior combines Blender-style frame/step scrubbing and playback range with After Effects-style keyframe interpolation and profile blending.

- The timeline is measured in **steps**, not seconds. Confirmed key nodes are positioned horizontally on each impulse lane against the step ruler.
- Set the walk-cycle length from 1 to 16 steps. The default is two alternating footfalls for one complete gait cycle.
- Scrub with the numeric playhead or timeline slider. Playback can loop the selected cycle or play to its end.
- Place a node at the current step, choose its value and interpolation, then explicitly confirm placement.
- Supported interpolation: Bezier/Smooth, Linear, Ease In, Ease Out, and Hold.
- Each scalar movement parameter is a track. Expand it to inspect Walk, Jog, Turn Left, Turn Right, Turn Back, and Idle lanes.
- A crossfade profile defines Profile A, Profile B, fade start step, fade length in steps, and easing curve. Timeline playback/scrubbing drives the blend; manual blend is available for direct comparison. Confirm the profile to commit it to the active runtime cache.

## PLYRMV recording container

`.plyrmv` is the custom Hero locomotion container. Version 1 is a ZIP archive using uncompressed ZIP entries for broad browser compatibility. It currently contains `manifest.json`, `skeleton/humanoid.json`, `motion/locomotion.json`, `camera/recording.json`, and `metadata/version.json`. The camera recording stores the wearable camera's sampled transforms, while motion data retains the editable profile, runtime cache, and explicit pose tween keys. This first version exports recordings; importing `.plyrmv` is a subsequent step.

## Runtime cache and undo

Confirmed nodes and crossfade profiles compile into a versioned `xanadu.runtime.movement-cache` object. The cache records step units, cycle length, interpolation modes, crossfade settings, parameter tracks, and the Hero movement/camera/state dependency identifiers.

Only the active compiled cache is retained. Undo stores lightweight edit operations (node additions/deletions, profile changes, cycle-length changes, and import batches), reverses the most recent operation, and recompiles the active cache. It does not retain a stack of full runtime cache snapshots.

JSON exports use:
- `xanadu.movedata.impulse` for a reusable parameter section or movement action.
- `xanadu.movedata.character` for the complete Hero movement profile and confirmed runtime cache.
- `xanadu.runtime.movement-cache` for the compiled step timeline.

The loader accepts the prior seconds-based node field as a legacy input and normalizes it to step positions; new exports use step-based keyframes.

## Mixer sections

1. Gait and cadence
2. Footfall and recoil
3. Hip and shoulder sway
4. Head stabilization
5. Rotational follow-through
6. Idle and balance

Each mixer section has a **Save impulse** export. Walk, jog, left-turn, right-turn, and back-turn also have dedicated exports.

## Authority boundaries

The gameplay reference is `Performance/garbage-collection`:
- `Authorities/01_WORLD/WORLD_INSTANCE.js` owns player state, movement animation, and the first-person camera.
- `Authorities/01_WORLD/WORLD_ACTUATION.js` owns the one-step forward input buffer and discrete turn requests.
- `Authorities/02_SPATIAL/MOVEMENT.js` coordinates validated one-tile movement with Grid and Collision; it does not own keyboard input or visual animation.

The simulator does not call gameplay movement commands, advance the logical player tile, or change the World Instance movement authority. It evaluates the visual locomotion profile against a static isolated preview. This keeps the current one-tile gameplay movement contract separate from the continuous body/camera motion being authored.

Movement conditions are modal modifiers, not separate animation systems. Wounded, pressured, burdened, and future states can attenuate or amplify the same underlying movement channels.

## Scope and verification

This remains a tuner and preview tool; the exported movedata has not yet been connected to live gameplay. Source-level integration checks are not a substitute for opening the page in a browser and testing WebGL rendering, timeline playback, and the in-game preview.
