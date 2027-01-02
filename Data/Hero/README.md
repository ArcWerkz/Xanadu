# XANADU Hero Authoring Suite

Open HERO_AUTHORING_SUITE.html as the unified entry point for Hero, class, Companion, creature, skill, movement, and Character Profile authoring. The suite retains the domain-specific editors as workspaces and provides one consistent navigation surface.

The Hero Workshop includes `CLASS_SKILL_FOUNDRY.html`, a guided class and skill authoring suite. It reads the canonical Skill Pool, Skill Ledger, and Player Class Hierarchy through `AUTHORING_VOCABULARY.mjs`. The tool separates combat actions, class abilities, passive effects, and discipline skills; audits conditions and observed mechanics; and saves new class/skill definitions as local authoring drafts. It does not register or compile new runtime mechanics.

## Runtime handoff

1. In Hero / Class / Creature Studio, create a Hero, save the complete roster workspace to the Hero repository, and export its validated Character Identity JSON from the roster.
2. In Locomotion Tuner, author movement and export the movement source JSON.
3. In Movement Card Builder, package the source as .xmove.
4. In Character Profile Builder, load the identity JSON and .xmove, validate the pair, build .xprofile, then publish it to Data/Hero/Packages/.
5. Refresh the Performance source index and load the published profile from Character Select. Performance validates the pair again before activation.

The pinned Performance runtime registers the saved Hero authoring package and Skill Chip backup as read-only catalogue assets. Custom classes, creature/Companion drafts, pending skill definitions, and conditions are not executable until canonical runtime authorities and handlers are implemented. The Character Profile bridge does not compile those drafts. The Skill Chip Database can restore and publish its IndexedDB workspace backup to Data/Hero/Authoring/.

---

# Hero Locomotion Tuner

A browser-based movement authoring and simulation toolkit for XANADU. It uses the procedural rig for body-mechanics inspection and an isolated instance of the actual XANADU World Instance for the in-game camera preview.

## Launch

Serve the repository root over HTTP (for example, `python -m http.server` from the repository root), then open `/Data/Hero/LOCOMOTION_TUNER.html`. WebGL and network access for the Three.js ES module are required. Opening the file directly with `file://` may block module imports. The utility's delegated interface interactions use jQuery 3.7.1; the CDN must also be reachable when launching the tuner.

## Camera-first workspace and pose authoring

- **The camera is the primary object and initializes independently.** Pitch, yaw, roll, and XYZ offset controls work while the dummy is disconnected.
- **The dummy is an optional visual gimbal.** It remains a stable reference object. Select **Connect dummy** to delegate camera orientation and position to the selected dummy mount; select **Disconnect dummy** to return to independent camera controls. Connection is opt-in, never a prerequisite for camera operation.
- The primary camera viewer occupies the main composition area. The dummy gimbal is a secondary viewer. If the World Instance preview cannot initialize, a standalone camera stage is rendered so camera controls and the authoring workspace remain available.
- The timeline sits directly below the camera and dummy preview panes. The right column contains camera, transport, and authoring controls.
- The timeline sits immediately beneath the camera and dummy preview panes and uses six After Effects-style impulse channels in a left sidebar (Walk, Jog, Turn Left, Turn Right, Turn Back, Idle).
- Each impulse channel expands into anatomical groups mapped to the dummy: Head, Torso / Shoulders, Core / Pelvis, Arms, and Legs / Footfall. Each body-part group can be expanded independently to expose only its relevant effect sliders and matching timeline lanes.
- Each effect has its own slider and glyph lane. Global mode applies the selected value across the whole animation. Time-scoped mode uses one glyph as a start point that continues to the end, or two glyphs as start and stop. Glyphs can be dragged to retime the effect. Effect values and timing are compiled into the base movement cache; gameplay modifier preview stacks remain excluded.
- **Dummy / Gimbal View** displays the articulated reference skeleton and joint handles. Click-drag a joint handle to pose it, or select a joint and use pitch/yaw/roll controls. Engaged limbs illuminate according to gait phase when movement playback is active.

### Anatomical mannequin rig v2

The dummy is a poseable artist-mannequin reference built on a versioned hierarchical rig, not a set of independently spinning primitives.

- Proportion reference: an approximately eight-head figure (2.35 m reference height / 0.294 m head unit). The rig exports measured landmark heights from heel through ankle, knee, crotch, navel, chest, shoulder, chin, and crown; shoulder/pelvis widths, upper/lower arm, thigh, shank, and foot lengths are explicit proportion data.
- Trunk: pelvis root, lumbar segment, thoracic torso, cervical neck, and head.
- Shoulder girdle: independent left/right scapulae and clavicle geometry leading to ball-jointed shoulders, hinged elbows, wrists, and palm masses.
- Lower limbs: ball-jointed hips, roller/barrel-and-axle knee hinges, ankle hinge hardware, subtalar pivots, and toe hinges. Elbow and knee visuals use a transverse barrel, paired cheek plates, and an axle pin; their motion is constrained around the flexion axis instead of allowing a free ball rotation. Each forearm adds a separate long-axis swivel for pronation/supination, so elbow flexion and forearm rotation are not collapsed into one free-spinning joint.
- Each pose joint has per-axis rotational limits in degrees. Drag posing, sliders, stored tween keys, and procedural playback all pass through those limits. Elbow flexion uses the rig's negative-X convention; knee flexion uses positive X.
- The existing joint names (head, neck, torso, pelvis, shoulders, elbows, hips, knees, feet) remain present. New joints extend the map rather than renaming the legacy controls.
- `.plyrmv` remains a version 1 ZIP container, while its skeleton payload identifies `xanadu.humanoid-rig` version 2 and joint map 2.0.0. The payload carries explicit parent links, local pivots, limits, proportion metadata, and a legacy joint-name list.
- **Camera View** renders the active camera transform. The selected dummy mount only affects it while the explicit connection is enabled.
- Pause freezes the pose for inspection and manual placement. A manual pose remains a temporary override unless **Store tween key** is explicitly selected at the current timeline step; stored pose keys are evaluated by the step timeline.
- Low-level parameter mixer panels are hidden by default behind **Show internal movement parameters**.
- Camera recording captures time, timeline step, active position, orientation, connection state, heading, and movement mode. Saving creates a `.plyrmv` ZIP container with manifest, skeleton, locomotion, camera recording, and metadata JSON entries.
- The preview World Instance is shut down when the tuner page is left.

## Controls

- **Walk / Jog** start the selected gait cycle; **Stop** stops playback.
- Walk and jog cycle selectors choose cadence and stride profiles.
- **Turn left / Turn right / Turn back** issue discrete rotational impulses.
- Direct game-input buttons and W/A/S/D or arrow keys exercise the same movement preview.
- Analog X adds continuous turning input; analog Y modulates gait intensity.
- Condition presets and drag-and-drop modifier stacks are preview-only procedural simulations. They can affect the tuner viewport but are not part of authored movement data or any movement export.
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

Confirmed nodes and crossfade profiles compile into a versioned `xanadu.runtime.movement-cache` object. The cache records step units, cycle length, interpolation modes, crossfade settings, parameter tracks, and the Hero movement/camera/state dependency identifiers. Gameplay procedural modifier definitions, activation state, preview stacks, and evaluated modifier output are excluded.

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

Movement conditions are gameplay procedurals, not separate baked animation systems. Wounded, pressured, burdened, and future states are activated and evaluated by the gameplay/runtime layer, which can attenuate or amplify the same underlying movement channels. The tuner can simulate these effects for preview, but their definitions and runtime state never enter Movement Card or movement-cache exports.

## Scope and verification

This remains a tuner and preview tool; the exported movedata has not yet been connected to live gameplay. Source-level integration checks are not a substitute for opening the page in a browser and testing WebGL rendering, timeline playback, and the in-game preview.


## Movement Card boundary

The Movement Card is a separate first-class authoring card alongside Character Identity. Schema 1.0.0 is defined in `Authorities/07_GAMEPLAY/MOVEMENT_CARD_SCHEMA.mjs`; it declares compatibility with `xanadu.humanoid` joint map 2.0.0, versioned authored movement asset references, and named base movement profiles. It does not own gameplay procedurals. See `Authorities/07_GAMEPLAY/MOVEMENT_CARD_DOSSIER.md` for the contract and remaining implementation sequence.

The tuner runtime cache and complete character movement export now omit procedural modifier definitions and activation metadata. Legacy movement imports may contain a `modifiers` field; it is ignored rather than imported into movement data. Modifier preview controls remain available in the tuner and are isolated from exported base movement.


## Locomotion Tuner workspace

The desktop workspace uses a compact composition-viewer / timeline arrangement. Camera tuning is in the camera-view toolbar; dummy pose utilities are above the dummy viewer. The common header owns character save/load and shared export tools. The profile controls and cycle length share a fixed 120px strip immediately above the timeline tracks.

The timeline sidebar is split into **Impulse** and **Anatomy** groups. Each impulse has its own Save and Tune actions; anatomical tracks expose their relevant tuning controls. Impulse and anatomy tracks are distinct timeline targets.

Procedural modifier definitions remain reusable gameplay concepts. In the tuner they can be dragged from the modifier library onto an impulse or anatomy track at the playhead. The resulting attachment has a preview-only time span and influence; it is evaluated only for its attached impulse/time context. Detaching or editing an attachment changes only the tuner preview. Attachments, definitions, activation state, and evaluated modifier output are excluded from movement-cache, `.xmove`, `.plyrmv`, and character exports. Runtime gameplay remains responsible for activating procedural modifiers from live game conditions.


## Dual-card character creation workflow

The authoring sequence is now exposed as three connected tools:

1. **Character Identity:** open `Authorities/07_GAMEPLAY/CHARACTER_BUILDER.html`, author lore/class/build/skills/equipment/presentation, validate, then export `.xchar` (or JSON for inspection).
2. **Movement:** open `Data/Hero/LOCOMOTION_TUNER.html`, author the gait, discrete turns, anatomy response and step timeline, then use **Save character** to export the clean version-4 `xanadu.movedata.character` JSON.
3. **Movement Card:** open `Data/Hero/MOVEMENT_CARD_BUILDER.html`, load that JSON, assign a stable card ID/name, validate, and export `.xmove`. The package contains the Movement Card manifest plus its referenced source payload; tuner camera-session recording is excluded.
4. **Character Profile:** open `Data/Hero/CHARACTER_PROFILE_BUILDER.html`, load the `.xchar` and `.xmove`, select the movement profile, validate both, and export `.xprofile`.

The `.xprofile` package binds the two source cards by ID and selected movement profile. It deliberately remains `runtimeReady:false` on the authoring side. Performance performs its own runtime validation and creates an immutable runtime-facing profile; it does not write to these authoring files.

### Current testing bridge

Performance now exposes `setCharacterProfilePackage(packageData)` on the World Instance API. It accepts the parsed `.xprofile` package, requires both cards, validates the Movement Card source and rig declaration, and maps the tuner movement parameters into the current first-person camera response. `setLegacyCharacterForTesting(identityCard)` explicitly pairs a legacy identity with a generated temporary movement card for migration tests; it is not a one-card runtime fallback.

The legacy bridge preserves the current World Instance's 380 ms step animation and 230 / 360 ms turn timings. A newly authored Movement Card uses the tuner cadence to derive step timing and its stride / hip / shoulder / head-trail parameters to shape camera response. Full pelvis, torso and limb articulation still requires the runtime character-body rig; those authoring values are retained in the profile rather than falsely represented as camera-only effects.

Gameplay procedural modifiers remain outside all cards and packages.


### Performance test entry

Performance's Character Select now exposes **LOAD .XPROFILE** and **USE LEGACY TEST PAIR**. Loading a `.xprofile` validates and activates the actual Character + Movement Card pair. Selecting a legacy Player class or pressing the legacy test action loads that class's existing Character Identity Card and explicitly generates its temporary Movement Card through the migration adapter. The Continue action remains unavailable until one of those two paired inputs has validated.

This is the intended first test loop: author both cards here, bind them with Character Profile Builder, then load the resulting `.xprofile` in Performance. The legacy option exists only to keep the six current classes testable during migration.
