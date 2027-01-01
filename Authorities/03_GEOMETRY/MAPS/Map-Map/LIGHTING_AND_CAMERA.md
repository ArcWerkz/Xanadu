# Map-Map Camera, Mount Points, and Lighting

## 3D editor navigation

Both the Prop Browser and Structure Editor expose camera presets directly above the viewport:

- Front, Back, Left, Right, Top, 3D perspective, and Fit. The axis-aligned presets use the perspective camera; they are not orthographic projection modes.
- Left-drag orbits around the current focus.
- Shift/Alt/Right/Middle-drag pans the camera target and camera together.
- Mouse wheel dollies toward and away from the focus.

Newly loaded models open in Front view. The controls remain available while the model is being edited. The 3D editor uses a capped device pixel ratio, on-demand rendering (no continuous idle render loop), soft shadow maps, a simple hemisphere/key/fill rig, and a receiving ground plane.

## Mount-point contract

The Structure Editor's generated envelope points are mount points. Their IDs retain the existing `v1`–`v26` form for compatibility with existing XMAP records. Each saved point includes its `kind: "mount"` marker and local-space coordinates.

A mounted prop stores:

- `structureId`: the structure record that owns the envelope.
- `mountPointId`: the selected mount point ID.
- `snapPointId`: retained as a legacy alias.
- `position`, `pin`, and optional transform offset/rotation/scale.

Drag the placement from the Prop Browser list (not the viewport, so left-drag remains free for orbit) into the Structure Editor. A drop must hit a visible mount point or land within the defined screen-space tolerance. The editor no longer silently attaches a prop to a distant point. Runtime validates that the referenced structure and mount point exist and that the transform values are finite and within supported scale bounds before applying the transform.

## Two-stage lighting workflow

### Object quick controls

Each placed object has a simple emitter control set:

- Enabled
- Color
- Intensity (0–10)
- Range (0.1–30 world units)

### Light Editor

The Light Editor edits the same XMAP `objects[placementKey].light` record directly:

- Emitter position offsets X/Y/Z
- Decay (0–4)
- Cast shadows toggle
- Shadow map resolution (256, 512, or 1024)
- Shadow bias (-0.01 to 0.01)
- Shadow softness (0–8)

Legacy warmth and position fields remain readable. Missing new fields use compatible defaults. The World Instance now also uses one map-bounded directional key light for coherent global shadowing. Runtime point lights receive the authored range, decay, emitter position, and shadow parameters. Per-object point-light shadow casting is opt-in because each point light requires six shadow views. A 512 map is the normal starting point; use 1024 only for a small number of important lights.

The World Instance enables PCF soft shadow mapping and sizes its directional shadow camera to the authored floor bounds. The Map-Map preview editors now enable soft shadows too, with a shadow-receiving ground plane and shadow-casting key light.

## Rendering scope and limitations

The current renderer uses ambient and hemisphere fill plus authored point lights, material AO where available, and the existing Map-Map ambient-occlusion floor treatment. These are real-time approximations, not path-traced global illumination.

HDRI/IBL and baked LightProbe workflows are not yet implemented. There is no authoritative HDRI asset manifest, PMREM cache/lifecycle, or probe-baking pipeline in the current Map-Map asset contract. The correct next step is to establish those asset and runtime contracts first, then add PMREM-based environment lighting and cached probes. The current UI does not pretend those capabilities are active.

## Verification status

- JavaScript syntax checks passed for both inline Map Designer scripts, the modified 3D editor and lighting functions, the mount-point helpers, the initial runtime light setup, and the complete `updateMapMapData` function.
- The full World Instance module parses after accounting for its static imports and exports.
- Browser interaction, real WebGL shadow output, visual camera framing, and end-to-end XMAP load/save/reload still require an actual browser/runtime session. They are not claimed as tested here.
