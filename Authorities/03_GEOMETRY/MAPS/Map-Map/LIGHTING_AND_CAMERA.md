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

## Current extended presentation controls

### Object transforms and snapping

The Structure Editor now exposes:

- World and Local gizmo orientation.
- Numeric position, Euler rotation (degrees), and scale entry.
- An independently editable local pivot, picked directly from the selected prop surface or entered numerically.
- Pivot-preserving rotation and scale manipulation.
- Ctrl precision increments: 0.25 world units for translation, 15 degrees for rotation, and 0.1 for scale factors.
- Attachment targets for authored mount points and mesh-surface vertex, edge, and face hits.
- Face attachment aligns the prop's local +Y axis to the hit surface normal.
- An already attached prop can be repositioned against the selected topology target; the final surface hit is committed as a new stable attachment record on pointer release.

Surface snap results are persisted as stable generated point records in the selected structure's local space. Their IDs are referenced by the same mountPointId/snapPointId contract, so runtime validation and XMAP serialization continue to use one attachment model. The source mesh topology is queried at the raycast hit; no mesh topology is copied into XMAP.

### Material layer masks and PBR channels

Material layers now support:
- Existing color and UV-paint contributions.
- Procedural local-height and local-normal-up masks with editable minimum/maximum range and inversion.
- Optional roughness and metalness overrides, each blended by layer opacity and the active mask.
- Existing layer order, blend mode, enable/disable, and opacity behavior.

Height masks use the selected mesh's local vertex Y coordinate; normal-up masks use the local vertex-normal Y component. They are not curvature maps, baked texture masks, or a replacement for Substance's full generator stack. Curvature, world-position, normal-direction generators, normal-map painting, texture-set baking, and mask painting remain future extensions.

### Environment illumination and emitter types

The World Instance now supports an authored procedural studio equirectangular environment texture, assigned as the Three.js scene environment. The editor exposes enable, intensity, and rotation controls. Standard/physical materials can use it for environment reflections and image-based illumination. The texture is owned by the World Instance and disposed on shutdown or when disabled.

Object emitters now support Point, Spot, Directional, and Rectangular Area types. Spot lights expose cone angle and penumbra. Rectangular area emitters expose width and height and use Three.js `RectAreaLightUniformsLib` for the supported physical-material LTC response; they are oriented toward the placement anchor and do not cast shadows in this renderer. Point and spot emitters use distance/decay falloff; directional emitters are not physically range-limited. Area emitters are genuine rectangular emitters, not a cluster of point lights.

The studio environment is a generated LDR presentation environment, not an imported HDRI, not a baked irradiance volume, and not path-traced global illumination. It is a practical image-based lighting foundation without adding a new external asset dependency.

## Rendering scope and limitations

The current renderer uses ambient and hemisphere fill, authored point/spot/directional lights, a procedural equirectangular studio environment for image-based illumination, material AO where available, and the existing Map-Map ambient-occlusion floor treatment. These are real-time approximations, not path-traced global illumination.

Imported HDRI asset management, baked irradiance/reflection probes, lightmap baking, Cycles-style multiple importance sampling, Light Tree selection, multi-bounce path transport, adaptive path sampling, and denoising are not implemented. Rectangular area emitters are supported through Three.js LTC lighting, but do not currently cast shadows. The optional path-traced presentation renderer remains a separate future experiment; gameplay and ordinary authoring continue to use the real-time renderer.

## Verification status

- JavaScript syntax checks passed for both inline Map Designer scripts, the modified 3D editor and lighting functions, the mount-point helpers, the initial runtime light setup, and the complete `updateMapMapData` function.
- The full World Instance module parses after accounting for its static imports and exports.
- Browser interaction, real WebGL shadow output, visual camera framing, and end-to-end XMAP load/save/reload still require an actual browser/runtime session. They are not claimed as tested here.
