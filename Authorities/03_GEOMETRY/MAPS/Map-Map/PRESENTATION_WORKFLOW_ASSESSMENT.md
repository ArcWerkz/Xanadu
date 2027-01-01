# Map-Map Presentation Workflow Assessment

## Scope and decision

This assessment audits the Map-Map implementation on `Designer/map-suite` against three reference domains:

1. Substance Painter: object-aware material authoring, texture sets, non-destructive layers, masks, and geometry-driven generators.
2. Blender: object selection, transform spaces, pivots, snap bases/targets, surface-normal alignment, and precision transforms.
3. Blender Cycles: physically based light transport, direct/indirect sampling, environment illumination, bounce controls, denoising, and render passes.

The goal is to extend the existing Three.js/XMAP architecture rather than import a second editor or replace the runtime renderer. No new runtime dependency is introduced by this change.

## Current implementation audit

| Domain | Existing capability | Limitation / risk | Assessment |
|---|---|---|---|
| Object selection | Map-Map selects placements and structure records; a selected model is previewed in a dedicated viewport. | Selection is driven primarily by the adjacent lists and placement identity. There is no general scene outliner with arbitrary mesh/submesh selection. | Partial |
| Transform manipulation | Custom translate/rotate/scale gizmo with axis handles. | Still custom rather than Three.js TransformControls; no hierarchy-wide arbitrary mesh selection. | Improved: World/Local gizmo orientation, numeric position/rotation/scale, independently editable local pivot, and pivot-preserving rotate/scale. |
| Precision transforms | Axis-constrained drag operations. | No user-configurable snap increments. | Implemented fixed Ctrl increments: 0.25 world units, 15 degrees, and 0.1 scale factor. |
| Surface snapping | Raycaster selects mount points. | No grid/origin target, no persistent topology identity beyond selected snap record. | Improved: mount, vertex, edge, and face attachment; face normals align local +Y. Surface hits become persisted local-space snap records. |
| Mount points | Local-space points are persisted; attached props retain structure and point IDs. | Generated points are virtual envelope points. No user-authored pivot/base selection or per-point semantic type/normal is currently established. | Partial |
| Material editing | Object/material target selection, material overrides/layers, UV paint strokes, persistence, procedural local-height and local-normal-up masks, and optional roughness/metalness layer channels. | Still lacks full texture-set lifecycle, painted mask textures, curvature/normal/world-position generators, normal-map painting, and channel baking. | Improved: non-destructive height mask and PBR scalar channels now flow through the runtime layer shader. |
| Material isolation | Preview clones material instances and edits selected targets. | Shared material versus object-instance override semantics need explicit UI and tests to prevent accidental cross-object edits. | Needs verification |
| Lighting | Point, spot, and directional emitters; authored intensity/range, cone/penumbra, shadows, and procedural studio IBL. | No imported HDRI asset library, reflection/irradiance probes, lightmaps, or baked GI. | Improved: procedural environment texture is assigned to scene.environment with intensity/rotation and explicit disposal. |
| Render quality | Three.js raster renderer with PCF soft shadows, hemisphere/key/fill preview rig, and AO approximations. | This is not path tracing. No multi-bounce indirect transport, MIS, Light Tree, Cycles-style path controls, or denoising in the normal editor renderer. | Explicit limitation |
| Asset pipeline | XMAP references authored data and model assets; runtime creates GPU resources. | No audited automated glTF validation/optimization pipeline with texture compression, mesh compression, or reproducible asset reports. | Needs work |
| Verification | Source-level syntax/static checks have been performed in earlier work. | Actual browser interaction, visual output, save/reload, and runtime tests are still outstanding. | Not verified end-to-end |

## Implemented in the current continuation

- World/Local transform gizmo orientation, numeric position/rotation/scale fields, editable local pivot, and pivot-preserving rotation/scaling.
- Ctrl precision increments for translate/rotate/scale.
- Vertex, edge, face, and authored mount-point attachment targets. Surface hits are serialized as local-space snap records and validated through the existing attachment reference contract.
- Material-layer procedural local-height and local-normal-up masks, inversion, and roughness/metalness channel overrides in the runtime shader.
- Procedural studio equirectangular image-based lighting with enable/intensity/rotation controls and lifecycle cleanup.
- Point, spot, and directional object emitters; spot cone angle and penumbra.

## Implemented in this assessment

### Precision transform snapping

The custom gizmo now supports a temporary precision modifier:

- Hold **Ctrl** while translating: axis displacement snaps to 0.25 world-unit increments.
- Hold **Ctrl** while rotating: angular displacement snaps to 15-degree increments.
- Hold **Ctrl** while scaling: scale factor snaps to 0.1 increments.
- Release **Ctrl** for unconstrained continuous manipulation.

This modifier is intentionally transient and does not change the XMAP schema. It preserves existing freeform behavior and avoids adding settings that would be difficult to discover or persist.

This is increment snapping only. It must not be confused with vertex/edge/face snapping or surface-normal alignment.

## Recommended technical architecture

### 1. Object manipulation and snapping

Keep the existing custom gizmo for now because it is integrated with the current Map-Map editor lifecycle and saved transform records. Do not add Three.js TransformControls until the current custom gizmo's behavior and data contract are covered by interaction tests; running two gizmo systems together would create competing pointer handlers and transform ownership.

Next additions, in order:

1. Explicit World / Local transform space.
2. Numeric position, rotation, and scale fields with finite-value validation.
3. Explicit pivot editing, persisted separately from the object's transform.
4. Snap base selection: origin, pivot, selected vertex, or closest point.
5. Snap targets: grid, origin, vertex, edge, face, and authored mount point.
6. Optional face-normal alignment with a configurable up-axis and rotation offset.

For geometry picking, evaluate `three-mesh-bvh` only after profiling representative XANADU meshes. Its accelerated raycasting is useful for dense static geometry, but it adds a dependency and requires explicit geometry disposal/refit handling when source geometry changes. Use ordinary Three.js Raycaster for current small editor-only mount meshes.

A mount point should eventually carry a stable ID, local position, local normal, semantic type, and optional compatibility tags. The point's transform must be derived from the owning structure's world matrix; do not store camera-projected or world-space coordinates as the authoritative attachment position.

Keep object pivot and attachment mount point distinct:
- Pivot: controls how the selected object transforms.
- Mount point: defines a valid attachment location on a structure.

### 2. Substance-style material authoring

The current material-layer and UV-paint features are a foundation, not a Substance Painter equivalent.

Build the next layer system around explicit channel payloads and masks:

- Layer identity, enabled state, order, opacity, blend mode.
- Channel values: base color, roughness, metalness, normal, emissive, and AO where supported.
- Mask identity and source: painted texture, procedural generator, or constant.
- Non-destructive mask operations: invert, levels/remap, blur, and blend.
- Per-object material assignment with explicit choices: edit shared material, create an instance, or create an object-only override.

Geometry generators should be staged after the mask contract:
- Position mask from object/world bounds.
- Normal/orientation mask.
- Curvature mask only when a stable normal/curvature bake or geometry analysis path exists.
- Edge wear and dirt should be editable generator presets, not hardcoded material effects.

Do not promise curvature-driven edge wear until curvature data can be generated, persisted or reproducibly regenerated, and tested against the actual imported meshes. A shader approximation based only on screen-space derivatives is not equivalent to a baked mesh-curvature map.

### 3. Cycles-informed lighting

Cycles is a path tracer, not a larger collection of raster lights. Its important concepts are:

- Direct light sampling and multiple importance sampling.
- Environment importance sampling for HDRI/world illumination.
- Diffuse, glossy, transmission, transparent, and volume path classes.
- Separate bounce limits and contribution controls.
- Adaptive sampling and denoising.
- Light groups and render passes for compositing.
- Light Tree selection for scenes containing many emitters.

Translate these concepts into XANADU in stages:

**Real-time editor/runtime**
- Preserve rasterized rendering for interaction and gameplay.
- Add spot and area emitters only with a documented unit/intensity convention and tested shadow behavior.
- Add HDRI through an explicit environment asset record and a cached PMREM lifecycle. Dispose generated PMREM resources when the environment changes or the world shuts down.
- Add reflection probes and irradiance probes only after defining capture volumes, update policy, serialization, and invalidation rules.
- Avoid calling hemisphere fill or ambient AO “global illumination”; they are approximations.

**Optional presentation renderer**
- Prototype `three-gpu-pathtracer` as a separate, opt-in renderer. Check browser WebGPU availability, device limits, asset/material compatibility, progressive convergence, denoising quality, memory use, and renderer teardown.
- Keep it isolated from gameplay and default Map-Map editing until those checks pass.
- Treat its output as a presentation render, not as authoritative gameplay lighting.

### 4. Asset preparation

Introduce a reproducible GLB validation/optimization stage before adding automatic compression:

- Validate glTF structure and external resource references.
- Report missing textures, unsupported extensions, invalid material references, and mesh bounds.
- Measure triangle count, material count, texture dimensions, and estimated GPU memory.
- Only then add glTF Transform operations such as Meshopt/Draco geometry compression and KTX2/Basis texture compression.
- Preserve source assets and record generated output provenance; do not overwrite source models.

## Dependencies: adopt cautiously

| Candidate | Decision |
|---|---|
| Three.js TransformControls | Defer. Existing custom gizmo is already integrated; first add behavior tests and World/Local + pivot semantics. |
| three-mesh-bvh | Profile before adoption. Strong candidate for dense static mesh picking and surface snapping. |
| Babylon.js Editor | UX reference only; do not embed a second scene editor. |
| Chameleon.js | Research prototype only; assess UV painting and texture ownership before reuse. |
| three-gpu-pathtracer | Separate optional presentation-renderer experiment, not a gameplay dependency. |
| glTF Transform | Candidate for offline asset pipeline after validation/reporting requirements are defined. |

## Verification plan

The following tests are required before describing the workflow as production-ready:

1. Transform each axis in translate/rotate/scale modes; verify Ctrl increments and freeform behavior.
2. Verify transform persistence after recompile, XMAP save, reload, and runtime instantiation.
3. Verify pivot changes do not move the visible mesh unexpectedly and do not mutate mount-point coordinates.
4. Attach props to multiple mount points; verify stable IDs and local-space coordinates after structure transforms.
5. Test occluded and overlapping mount points; only visible/eligible targets should win.
6. Edit one material instance and verify unrelated objects using the shared material remain unchanged.
7. Add/reorder/disable material layers and verify deterministic compositing and XMAP round-trip.
8. Validate UV paint persistence and disposal when switching selected meshes.
9. Compare authored light values with runtime values; test shadow toggles and teardown for GPU resource leaks.
10. Test HDRI/PMREM and path-tracing only in isolated prototypes with explicit browser capability checks.

## Current verification statement

Source-level verification was run after the current implementation: both inline scripts in DUNGEON_MAP_DESIGNER.html parse; WORLD_INSTANCE.js parses after its static imports/exports are accounted for; static checks confirm World/Local gizmo orientation, numeric transforms, custom-pivot compensation, topology snap modes, surface-point persistence, height-mask shader wiring, roughness/metalness channel wiring, studio IBL lifecycle, and Point/Spot/Directional emitters. No browser/WebGL interaction test or GPU shader compilation has been run in this environment. Vertex/edge selection quality, face-normal orientation, pivot behavior, material appearance, light output/shadows, and XMAP save/reload/runtime behavior therefore remain pending actual browser verification.
