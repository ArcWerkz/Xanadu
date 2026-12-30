# Creature Workshop: Responsive Sculpting, 3D Pen, and Retopology

## Status

**Design specification — not yet implemented.**

This document defines the intended sculpting and geometry pipeline for the Creature Workshop. It is deliberately focused on responsiveness and a small, dependable toolset rather than reproducing the full feature set of a general-purpose sculpting application.

The design borrows the interaction philosophy of ZBrush: the artist should be able to shape a creature directly and continuously, with technical mesh processing kept out of the way until it is needed.

## Goals

1. Make viewport interaction and sculpt strokes feel immediate, including on dense creature surfaces.
2. Provide a virtual 3D pen for drawing and extruding geometry directly in 3D.
3. Keep high-detail authoring geometry separate from optimized production geometry.
4. Provide a practical retopology path from dense or irregular surfaces to clean, manageable meshes.
5. Preserve source work so retopology and optimization are reversible and repeatable.
6. Move expensive processing out of the interactive stroke and viewport path wherever practical.

## Non-goals

- Recreating ZBrush or implementing a large brush library.
- Requiring quad topology for every object or every stage.
- Running retopology, remeshing, or texture baking continuously while the artist draws.
- Treating triangle meshes as inherently defective. Triangles remain appropriate for rendering, irregular surfaces, and final GPU assets.
- Replacing the canonical creature, lore, procedural, or gameplay authorities with generated geometry.

## Core geometry model

A sculpted feature or creature should support three distinct representations:

| Representation | Role | Expected topology |
|---|---|---|
| Source | Original pen strokes, curves, primitives, and construction history | Curves and source primitives |
| High-detail | Dense sculpt and fused surface used to preserve shape and fine detail | Dense triangles or voxel-extracted surface |
| Production | Optimized mesh used by the creature, rig, and runtime | Primarily efficient triangles; optional quad control topology where useful |

These representations are related but should not be conflated. The source is retained for editing. The high-detail mesh is the detail authority for projection and baking. The production mesh is the efficient runtime asset.

A retopology operation must create a new result rather than silently overwrite the source or high-detail mesh.

## 3D Pen

### Interaction

The 3D Pen should let an artist draw directly in the viewport, using the current view and surface as the drawing context.

Required first-stage behaviour:

- Draw freehand strokes in 3D.
- Draw on a selected mesh surface using viewport raycasts.
- Draw in free space using a stable camera-facing or explicitly selected drawing plane.
- Set stroke radius / tube thickness.
- Add strokes to an existing feature or create a new feature.
- Undo and redo strokes.
- Select, move, rotate, scale, hide, and delete a stroke or feature.
- Keep stroke source data editable after mesh generation.

### Geometry generation

The initial implementation may generate rounded tube geometry from smoothed stroke paths. Stroke sampling should be distance-based rather than dependent on pointer-event frequency, so fast pointer movement does not create gaps or uneven density.

Do not rebuild a dense fused surface on every pointer event. During a stroke, update only the preview or lightweight stroke representation. On pointer release, finalize the stroke and build or refresh its geometry.

Where multiple strokes intersect, provide an explicit fuse / unify operation. Avoid forcing every stroke into a single expensive mesh during drawing.

### Surface attachment

Surface-drawn strokes should store points in the anchor mesh's local coordinate system so they follow rigid transforms. The initial implementation must clearly state that this does not provide skinning-weight attachment or automatic adherence when the underlying surface deforms.

A later binding system may attach points to triangles using barycentric coordinates or to a deforming surface through a suitable attachment representation. This must be designed separately; rigid parent-child attachment is not equivalent to deformation binding.

## Minimal sculpt toolset

The initial sculpting experience should remain intentionally small:

- **3D Pen:** create curves, tubes, ridges, and attached features.
- **Move:** push or pull the surface locally.
- **Smooth:** reduce local surface irregularity.
- **Clay:** add or build up surface volume.

Brush radius and strength are sufficient initial controls. Symmetry on the principal local axes is useful, but should not compromise stroke responsiveness.

Brush behaviour should be consistent across pointer speeds. Interpolate samples along the pointer path and apply distance-spaced dabs. The viewport should retain camera responsiveness and avoid expensive full-mesh operations during active strokes.

## Retopology pipeline

Retopology is a deliberate authoring operation, not a background mutation of the source.

### Stage A — prepare

- Choose the source or high-detail mesh to retopologize.
- Preserve the original object and its transforms.
- Allow the artist to specify a target polygon / triangle budget or a quality preset.
- Check for empty geometry, invalid bounds, and unsupported attributes before processing.

### Stage B — generate

The first practical implementation should prioritize a robust reduced production mesh:

1. Create or derive a surface suitable for remeshing.
2. Generate a lower-density surface at the chosen target resolution.
3. Reduce excess polygons while preserving the silhouette as much as possible.
4. Recalculate normals and bounds.
5. Generate or transfer UVs only through an explicit UV workflow.

Voxel remeshing is useful for unifying intersecting pen strokes and creating a consistent surface, but its output is generally triangle-based and resolution-dependent. Polygon decimation is useful for reducing density but does not create animation-friendly quad edge loops.

### Stage C — quad topology

Quad-oriented retopology is a separate capability and should not be represented as solved by triangle reduction or voxel remeshing.

A future quad path should support artist-guided flow around important anatomy: eyes, mouth, joints, shoulders, hips, and appendage roots. Automatic quad remeshing may be offered as a starting point, but must be reviewed before deformation or animation use.

The workshop should distinguish clearly between:
- **Decimation:** fewer polygons, usually still triangles.
- **Voxel remesh:** a new, more uniform surface, usually triangles.
- **Quad retopology:** a deliberate edge-flow mesh suitable for further modeling and deformation.

## Detail preservation and map transfer

When a production mesh is generated from a high-detail source, preserve the visual detail through projection or baking where supported.

Planned outputs:
- Tangent-space normal map.
- Ambient-occlusion map.
- Optional displacement / height map.
- Base-colour and material maps from the separate texture-authoring workflow.

Map baking requires valid source and target meshes, compatible transforms, UVs on the target, suitable ray distances, and a defined tangent basis. It should be a separate operation with visible status and error reporting. Do not claim that detail has been preserved until a bake has completed successfully.

## Offloading expensive geometry

The system should reduce the cost of high-detail geometry without destroying it.

### Interactive viewport policy

- Keep the currently edited object responsive.
- Use a lightweight preview mesh or proxy during active drawing and expensive edits.
- Avoid rebuilding unrelated objects.
- Avoid recalculating fusion, remeshing, UVs, or maps on every pointer event.
- Defer expensive work until stroke completion or explicit user action.
- Keep camera navigation and selection responsive while background work is queued, where the browser execution model permits it.

### High-detail source management

High-detail meshes should be independently selectable and manageable. The artist should be able to:
- Hide or show high-detail sources.
- Toggle production / high-detail display.
- Unload high-detail geometry from the active scene when not needed, while retaining a recoverable source representation.
- Rebuild a production mesh from retained source data.
- See clear indicators for which representation is currently displayed and exported.

Hiding a mesh is not the same as offloading it from memory. The UI and documentation must not describe visibility toggles as memory offloading.

### Processing boundaries

Browser-side Web Workers may be used for CPU-heavy geometry processing if the chosen geometry algorithms and data transfer model support it. Workers cannot directly manipulate the live Three.js scene; they should receive transferable geometry data and return results for application on the main thread.

GPU rendering should remain focused on display. Do not assume that moving a calculation to the GPU is automatically faster or simpler; measure the actual bottleneck first.

If a required remeshing or baking operation exceeds practical browser limits, it may be exposed as an optional external processing service. The core viewport and basic sculpting must not depend on that service.

## UI and workflow

The sculpting tools should live in the existing Authoring workspace and follow its panel and tab conventions.

A proposed workflow:

1. Load or block out a creature using the existing primitives and meta objects.
2. Use the 3D Pen to draw and extrude anatomical details.
3. Refine with Move, Smooth, and Clay.
4. Keep source strokes and high-detail geometry editable.
5. Run remesh / retopology explicitly.
6. Inspect the production mesh and its topology.
7. Transfer detail maps from high-detail to production mesh when supported.
8. Export the selected production representation for runtime use.

The artist must be able to continue editing the high-detail source after producing a production mesh. Rebuilding production geometry should be an explicit action.

## Performance acceptance criteria

Responsiveness is the primary success criterion. Measure it rather than relying on subjective claims.

Minimum acceptance targets for a representative workstation and documented test mesh:

- Pointer movement and camera navigation remain responsive during ordinary sculpting.
- Stroke geometry does not visibly gap during fast drags.
- No full-scene rebuild occurs for each pointer event.
- A completed stroke finalizes without freezing the viewport for an extended period.
- Expensive remesh / bake operations expose progress or a clear busy state and do not silently fail.
- The artist can hide or unload high-detail display geometry without losing its recoverable source.
- Undo and redo restore both geometry and relevant selection state predictably.

Record mesh size, stroke count, frame rate, and operation duration in performance tests. Establish concrete timing thresholds after measuring the current workshop on representative hardware; do not invent universal frame-rate guarantees.

## Implementation sequence

### Phase 1 — responsive 3D Pen
- Add viewport freehand drawing and surface drawing.
- Store editable stroke source data.
- Add tube radius, stroke undo / redo, and feature transforms.
- Generate geometry on stroke completion rather than per pointer event.
- Validate selection, deletion, export, and anchor behaviour.

### Phase 2 — geometry separation
- Formalize source, high-detail, and production object roles.
- Add visibility and display switching.
- Add explicit fuse / remesh operations.
- Preserve source data across rebuilds.

### Phase 3 — practical retopology
- Add target-resolution controls.
- Add voxel remesh and triangle decimation as clearly labelled operations.
- Add topology statistics and before / after comparison.
- Preserve the high-detail source.

### Phase 4 — detail transfer
- Add production UV preparation.
- Add normal and ambient-occlusion baking / projection.
- Validate maps on the production mesh.

### Phase 5 — quad retopology exploration
- Evaluate an appropriate algorithm or external processing dependency.
- Prototype artist-guided topology around deformation-critical anatomy.
- Do not promote automatic quad output to production status without deformation tests.

## Current workshop relationship

The existing workshop already has a 2D Meta Curves canvas, surface-anchored tube strokes, Marching Cubes meta objects and fusion, direct vertex-displacement sculpting, basic UV inspection, and GLB export. These are useful foundations, but they do not yet constitute the 3D Pen and retopology pipeline described here.

In particular:
- The current Meta Curves surface strokes are generated as tube geometry and follow rigid anchor transforms; they are not deform-bound to a skinned surface.
- Current Marching Cubes output is a dense triangle surface, not quad retopology.
- Current Push / Pull / Clay operations directly displace vertices and are not a full volumetric sculpting system.
- Current UV controls do not provide production UV packing or detail-map baking.
- Current visibility controls, where present, must not be described as unloading geometry from memory.

Implementation must preserve these distinctions in the UI and documentation.

## Head display inspection modes

The workshop provides a viewport display selector for:

- **Wireframe:** edge-only inspection.
- **Wire-over-mesh:** shaded surface with a wire overlay.
- **Checkerboard:** neutral checker material for visual inspection of UV scale and surface continuity.
- **White Matte:** rough white material to remove original colour and material response from the inspection.
- **Black Gloss:** dark, highly glossy material for reading highlights and curvature.
- **Default:** restore the original scene materials.

These modes are presentation states, not destructive material edits. They must not modify source texture files or claim to validate UV distortion automatically. The implementation should preserve original materials and restore them when Default is selected.

## Related documentation

- [Creature Generation Pipeline](CREATURE_GENERATION_PIPELINE.md)
- [Creature Generator Service README](SERVICE/README.md)
