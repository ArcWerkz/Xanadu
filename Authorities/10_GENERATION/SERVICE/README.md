# Xanadu Creature Generator

A small Python authoring service inside the Xanadu repository. Submit a creature dossier, generate a validated bone hierarchy, and inspect a two-view image preview drawn from the generated bone coordinates.

## Recommended model: Gemini Helium

The default provider is Google Gemini through its OpenAI-compatible API:
- Model: `gemini-helium`
- API base: `https://generativelanguage.googleapis.com/v1beta/openai`
- Key setup: [Google AI Studio API keys](https://aistudio.google.com/apikey)

Google currently lists Gemini Helium Standard input and output tokens as free of charge on the Free tier. The free tier has usage limits and is not guaranteed to be available to every account/project. Check the quota and eligibility shown in your AI Studio account.

**Data-use warning:** Google states that content submitted on the Free tier may be used to improve its products. Do not submit confidential or sensitive material through a Free-tier key unless you are comfortable with those terms. Google's Paid tier says submitted content is not used to improve its products.

Gemini's OpenAI-compatible interface lets this service use the existing provider adapter. The model can be changed through `LLM_MODEL`; another compatible provider can be configured through `LLM_BASE_URL` and `GEMINI_API_KEY` (or `LLM_API_KEY`).

## Creature component snap-out / snap-in workflow

The main viewport keeps the full creature assembly available for proportion and composition checks. Each of the five component panes (Head, Torso, Left Arm, Right Arm and Legs) has a **Snap out** control. When a component has an assigned meta object, snapping it out frames that object in the main 3D viewport for focused orbit, pan, zoom, transform and sculpt work. **Snap in · Assembly** restores the previous assembly camera and returns assigned parts to their assembly positions. Dissection offsets are used while a component is snapped out; the component remains part of the same scene and is not detached or duplicated. X and Z mirror controls remain available in the assembly dock when snapped back in.

## Setup

Requirements: Python 3.11+.

From this directory:

```bash
python -m venv .venv
```

Activate the virtual environment, then:

```bash
pip install -r requirements.txt
```

Copy `.env.example` to `.env`, then paste your Google AI Studio key into `GEMINI_API_KEY`.

Start the service:

```bash
uvicorn app.main:app --reload --host 127.0.0.1 --port 8001
```

Open the Creature Workshop at:

`http://127.0.0.1:8001/`

The original bone-only form remains available at `http://127.0.0.1:8001/bones`.

Health check: `http://127.0.0.1:8001/health`

Interactive API documentation: `http://127.0.0.1:8001/docs`

## Browser-only procedural creature preview

The GitHub Pages workshop can load the existing runtime Yōma geometry directly, without starting the Python API or configuring an AI key. The browser imports:

- `../CREATURE_LIBRARY/runtime/yoma/YOMA_ROSTER.js` for canonical creature definitions.
- `../CREATURE_LIBRARY/runtime/yoma/YOMA_GENERATOR.js` for the same procedural model builders used by the game.

Choose an implemented Yōma from **Existing procedural creature** and select **Load runtime creature**. The Workshop displays a cloned instance of the cached procedural template in its Three.js turntable and can export that model as a binary GLB. The generator's cached template is not modified; geometry and materials are cloned for the authoring view.

This path currently covers the 13 registered Yōma builders, including the two Talkers. It previews existing procedural creatures; it does not yet invent a new creature from a reference image or expose all procedural parameters as editable controls. The AI-assisted reference-to-skeleton workflow below remains separate and still requires the Python API.

## Creature Workshop (alpha)

The GitHub Pages workshop is a browser-based 3D creature authoring environment built around a Three.js turntable viewport. It supports loading existing procedural Yōma, inspecting and extending a creature with editable geometry, and exporting authoring results.

### Workspace layout

The workspace uses compact, draggable tool modules inspired by desktop creative applications. The Creature Source and Material / Texture modules are collapsible and can be repositioned with the other toolboxes. Tool modules reorder by dragging their grip; the toolbox row wraps and flexes to available width. Source and texture modules also have native resize handles, subject to their CSS layout bounds.

- **Creature Source** — choose an available runtime Yōma builder and load its procedural creature into the viewport.
- **Primitives** — add sphere, box, and cylinder staging meshes; these remain construction props for the fusion workflow.
- **Meta Objects** — add independent Meta Sphere, Meta Box, and Meta Cylinder surfaces.
- **Meta Curves** — use an independent 3D egg-head viewport with perspective orbit and front/back/left/right/top/bottom orthographic presets plus XYZ world-axis controls. Enable **Draw on head** to lay down additive clay directly on the egg. Strokes fuse into a continuous metaball/Marching Cubes surface as they touch or overlap, with **Clay width** setting each new stroke's deposited volume. The live preview shows the blended volume while drawing; Build creates one sculptable Meta Mesh in the main workspace and preserves editable stroke paths for rebuilding. The viewport starts compact and can be resized vertically from its lower edge. The legacy creature-mesh anchor workflow remains available separately.
- **Transform** — select and move, rotate, or scale construction primitives and meta objects; X, Y, and Z scale values can be edited independently.
- **Mesh** — toggle wireframe guides; inspect vertex and face counts; edit vertices, edges, or faces across the selected mesh surface; vertex handles retain compact visible nodes with larger transparent pick targets for easier selection, and the active point highlights while its transform gizmo is attached; smooth indexed geometry, subdivide, and build a surface proxy when a rig is available.
- **Sculpt** — use Push, Pull, and Clay brush modes on the fused surface. Select a meta object and enter **Meta Sculpt** to use the same cursor brush directly on that object. Brush radius and strength are adjustable. Strokes use evenly spaced interpolated brush stamps, so fast drags remain continuous and deformation is less dependent on pointer-event frequency; the soft falloff accumulates smoothly along the stroke.
- **Symmetry** — toggle X, Y, and Z mirror axes; sculpt strokes are reflected across enabled local axes.
- **Surface** — run **Solid Union** for a Manifold-3D WebAssembly Boolean addition, or **Organic Fuse** to build a mesh-derived signed-distance union. Organic Fuse uses `three-mesh-bvh` nearest-triangle queries on the actual transformed source meshes, then passes the sampled distance values to a WebAssembly smooth-min kernel (compiled at runtime from a small WAT module with WABT) before extracting a welded surface with Three.js Marching Cubes. BVH remains responsible for geometric nearest-triangle queries; WASM accelerates the per-voxel multi-source field combination. The WASM kernel processes each grid slice in a batch rather than crossing the JS/WASM boundary for every source-distance operation. **Precision** controls the sampling grid; **Blend distance** is an independent world-space transition radius. Inputs must be consistently wound, closed two-manifold meshes. Sources remain editable and are hidden while the fused result is displayed; Clear restores their previous visibility. The output is checked for boundary, non-manifold, and inconsistent-winding edges, but this edge check cannot prove the absence of every self-intersection or distance-sign ambiguity. Use **Smooth Surface** after fusion to apply Taubin smoothing to the indexed result; Smooth passes and Smooth strength control the refinement, while detected boundary vertices are held fixed. This smoothing edits only the generated fused mesh, not its source objects.
- **Material / Texture** — assign local base-color, normal, roughness, metallic, and ambient-occlusion map files to the current target.
- **UV Editor** — open the docked UV extractor/editor independently from the header button; inspect existing UV triangles and apply/reset U/V scale and offset on the current target.
- **File controls** — export rig JSON or a binary GLB, or start a new authoring session.

### Head display modes

The Mesh toolbar includes **Head Display** inspection modes. The selected mode is applied to mesh objects in the current creature / authoring scene:

- **Wireframe** — show mesh edges without the normal shaded surface.
- **Wire-over-mesh** — retain the shaded surface and draw a wire overlay.
- **Checkerboard** — apply a neutral checker material to inspect surface continuity and UV scale.
- **White Matte** — use a neutral, rough white material to inspect form and lighting without the original colour maps.
- **Black Gloss** — use a dark, highly glossy material to inspect highlights and surface curvature.
- **Default** — restore the materials that were present before entering an inspection mode.

These are viewport inspection modes; they do not rewrite source textures or bake new maps. Checkerboard display is a material preview, not a UV validation or distortion analysis tool. The current implementation applies the selected mode across mesh objects in the scene and authoring groups, explicitly replaces texture maps for solid inspection modes, and retains cloned original materials for restoration during the session. The status line reports how many meshes were updated.

### Interactive 3D Meta Curves workspace
- The Meta Curves tab remains in the Authoring sidebar and now hosts its own independent Three.js 3D viewport.
- Generate egg head creates a real tapered egg-shaped mesh in that viewport.
- Draw Curve and Straight Stroke raycast onto the egg surface; strokes are built from sampled 3D surface points.
- Erase Stroke removes the nearest stroke near the clicked surface location. Undo Stroke and Clear 2D operate on the 3D stroke set (legacy control IDs remain for compatibility).
- Camera presets: Front, Back, Left, Right, Top, Bottom (orthographic), and Perspective.
- XYZ world-axis buttons align the view to world X, Y, or Z. OrbitControls supports free orbit, pan, and zoom.
- The 3D workspace is independent of the main creature viewport. Built curve meshes are created in the main scene's Meta Objects group for selection, sculpting, UV editing, and export.
- The egg is a construction anchor, not a deforming head rig. Curves are sampled onto its surface at draw time and do not automatically follow later egg reshaping.

### Meta Curve workflow

1. Open **Authoring → Meta Curves** and generate the egg head.
2. Enable **Draw on head** and lay down strokes directly on the 3D surface. Touching and overlapping strokes fuse automatically in the live clay preview.
3. Adjust **Clay width** to set the volume of subsequently drawn strokes. Undo or clear strokes as needed.
4. Choose **Build single Meta Mesh** to create one continuous additive clay surface in the main workspace. Select it to transform, sculpt, UV-edit, fuse, or export it. The original 3D stroke paths remain in the Meta Curves workspace for rebuilding.
5. The separate **Pick head anchor** workflow remains available for rounded tube-like features attached to an existing creature head. The original 2D profile canvas remains available for non-surface-attached curves and shape stamps.

### Primitive and mesh workflow

1. Load a procedural creature or add a construction primitive.
2. Select a staging primitive or meta object in the viewport.
3. Use Transform to position, rotate, and scale it.
4. Set the side/resolution value when creating a primitive. Changing resolution with a primitive selected rebuilds that primitive's geometry while retaining its transform and material.
5. Use vertex, edge, or face edit mode to move the corresponding handles. Edge and face handles move their associated source vertices.
6. Apply Smooth or one subdivision step to refine supported geometry. Subdivision is capped at three levels.
7. Use Push, Pull, or Clay on a fused surface, or enter Meta Sculpt to edit a selected meta object with the cursor brush. Enable X, Y, or Z symmetry to mirror the stroke.
8. Optionally fuse construction volumes into a separate generated surface. Clear the fused result to rebuild it from the still-editable source primitives.
9. Toggle Wire Selected for the active construction primitive, or Wire All to show/hide mesh-edge overlays across the current rig and construction meshes. Overlays follow transforms and are rebuilt after supported geometry edits.
10. Export the current authoring scene as GLB.

Mesh statistics are read from the selected geometry's actual position and index buffers. Geometry edits update normals, bounds, and displayed counts.

### Current implementation notes and limits

- Primitive staging meshes, independent meta objects, and fused surfaces are separate scene objects. Fusion does not destroy or replace its source objects.
- Meta Sphere, Meta Box, and Meta Cylinder are individual Marching Cubes surfaces. The recent-meta shelf stores the five most recently used meta-shape types for one-click duplication.
- Vertex mode places a handle at every unique surface position; coincident triangle-corner positions share one handle so a single edit moves the full welded position set.
- Symmetry is a sculpt-brush mirror across the selected object's local X, Y, and/or Z axis.
- Organic Fuse now uses `three-mesh-bvh` 0.10.1 closest-point queries against the actual transformed source triangles. It builds a signed-distance estimate from consistently oriented closest faces, combines source fields with a smooth-min operation, and extracts the result with Marching Cubes. Precision is a 32–128 grid control (default 96); Blend distance is a separate world-space transition radius. This is mesh-aware volumetric fusion, not an exact triangle Boolean or adaptive remesher.
- Organic Fuse rejects sources with boundary, non-manifold, or inconsistent-winding edges. The extracted surface is welded and checked for the same edge conditions before replacing the previous result. Passing this check does not prove the absence of self-intersections or every signed-distance ambiguity, particularly around complex concavities. Source meshes remain editable and their prior visibility is restored by Clear.
- Vertex, edge, and face editing are direct geometry-position edits. Edge/face operations are local handle-based translations, not a complete polygon-modeling or edge-loop system.
- Vertex handles merge coincident positions for editing, but the underlying mesh may still contain split or duplicated vertices at UV and normal boundaries.
- Smoothing requires indexed geometry. It is a simple Laplacian pass, not a production smoothing or remeshing system.
- Subdivision is limited to three levels to keep the prototype manageable.
- Wireframe guides are generated from the current mesh topology and are viewport overlays; they do not modify source geometry or export as UV data. They are useful topology references, but are not UV islands, seams, or a generated UV layout.
- Push, Pull, and the main-workspace Clay brush directly displace mesh vertices. Meta Curves' standalone 3D egg workflow is different: it accumulates overlapping metaball deposits into a blended Marching Cubes surface. This is a practical volumetric-clay approximation, not an exact signed-distance sculpting or adaptive voxel-remeshing system.
- Texture-map controls accept local files and apply the selected map to the current material target. They are not a texture-painting, baking, UV-atlas, or map-transfer pipeline.
- The UV panel visualizes existing UV attributes and edits their scale/offset. It does not generate missing UVs, unwrap meshes, pack islands, or edit individual UV vertices/seams yet.
- GLB export includes the current scene geometry, including construction primitives and any generated fused surface. Review the exported asset in a separate viewer before treating it as production-ready.
- The workshop now uses a bounded freeform workspace grid. The primitive shelf, meta shelf, authoring sidebar, and viewport are movable modules; nested authoring, generation, and component panels can be floated, resized, reordered, or sub-docked into another module. Drag a module header to move it, use Float to detach it, and Lock to prevent accidental movement. The four editor tool groups are collected in the openable/closable Editor Rack; the System Layer Tray is independently movable and resizable. Docking uses grid reflow rather than fixed preset layouts. Layout persistence across reloads is not yet implemented.
- The workshop source has been checked for matching DOM IDs and event wiring. Browser/runtime verification of all tools and export paths remains necessary; this document does not claim that such testing has passed.

### Browser Pages deployment and generation API

GitHub Pages serves the static workshop UI only; it does not run the FastAPI generation endpoints. When opening this UI from a `github.io` URL, set **Generation service URL** to the origin of a separately running instance of this Python service. Configure that service with `GENERATOR_CORS_ORIGINS` including the exact GitHub Pages origin (for example, `https://arcwerkz.github.io`) before using image or dossier generation. The browser then posts generation requests to that API origin. No backend URL is assumed or hard-coded.

The reference-to-skeleton workflow remains separate from browser-only procedural creature loading and 3D authoring. Upload a PNG, JPEG, or WebP reference (maximum 8 MB) to `POST /api/generation/bones/image`; the service sends the image and design notes to the configured vision-capable model and validates the returned skeleton using the same hierarchy rules as text generation. Text-only briefs are submitted through the existing dossier upload endpoint.

## Submit a dossier

The browser page accepts Markdown (`.md`) or text (`.txt`) dossiers. It sends the file to:

`POST /api/generation/bones/upload`

Optional form fields: `creature_name`, `structural_notes`, and `max_bones`.

The JSON API remains available for backend callers:

`POST /api/generation/bones`

Example JSON body:

```json
{
  "creature_name": "Tsuchigumo",
  "dossier_text": "Paste at least 40 characters of dossier prose here.",
  "structural_notes": "Optional structural constraints.",
  "max_bones": 64
}
```

## Generated outputs

Each successful generation is saved under `generated/<generation_id>/`:
- `skeleton.json` — validated bone hierarchy and anatomy summary.
- `preview.png` — front and side orthographic projections rendered from the actual bone endpoints.

The API response includes:
- `generation_id`
- `skeleton` — full structured result
- `preview_url` — image endpoint
- `skeleton_url` — downloadable JSON endpoint

Retrieve a generation with `GET /api/generation/bones/{generation_id}`. Retrieve its image or JSON directly using the returned URLs.

The preview is a technical projection of the generated skeleton, not a diffusion-generated concept illustration. It cannot invent anatomy independently of the bone data.

## Coordinate convention

+Y is up, +Z is forward, +X is creature-left. Coordinates are unitless in creature-local rest-pose space. The longest dimension is normalized to approximately 1.0 and the bounding-box center is at the origin.

## Meta Curves head guide

The **Generate egg head** action draws a shaded, standalone egg-shaped reference directly inside the Meta Curves 2D drawing canvas. It does not add geometry to the main 3D workspace. Freehand strokes, lines, and shape stamps can be drawn over the guide and built into a single Meta Curve mesh using the existing 2D profile workflow. The guide is a visual drawing reference; it is not itself a 3D mesh and 2D strokes are not automatically wrapped onto its surface. For true surface-attached curves on a 3D head, use **Pick head anchor** on a mesh in the viewport and then **Draw on head**.


## Current boundary

Implemented in this stage: browser creature workshop; Meta Curve profile drawing, procedural Kappa head-anchor generation, head-surface anchored facial curve generation, and single-object mesh generation; runtime procedural Yōma loading; editable sphere, box, and cylinder primitives; transform gizmos and independent XYZ scale controls; configurable primitive resolution and mesh statistics; vertex, edge, and face handle editing; basic smoothing and subdivision; Push, Pull, and Clay sculpt brushes; Manifold-3D WebAssembly Boolean Solid Union and separate Organic Fuse Marching Cubes generation; rig JSON and binary GLB export; collapsible, draggable tool modules; and resizable Creature Source and Material / Texture panels. The UV Editor includes a basic spherical auto-unwrap with a back seam and UV scale / offset editing; Marching Cubes surfaces retain generated UVs or receive the same fallback unwrap when needed. Organic Fuse uses three-mesh-bvh mesh-distance queries and a smooth-min blend; Precision controls the 32–128 sampling grid and Blend distance is an independent world-space control. Solid Union is a separate Manifold-3D WebAssembly triangle-mesh Boolean operation. The separate generation service supports image and dossier input, Gemini-compatible vision/text interpretation, skeletal validation, front/side bone previews, and rig JSON output. The rig-derived surface proxy remains a segmented blockout.

Not implemented or not yet production-ready: manual seam painting, advanced angle-based UV unwrapping, UV island packing, UV distortion/overlap validation, true volumetric sculpting/remeshing, exact SDF fusion, robust polygon/edge-loop modeling, texture painting, map baking/transfer, diffusion texture generation, unified production topology, asset approval/catalogue integration, authentication, and production deployment. The workshop's source wiring has been statically checked, but full browser interaction and export verification remain outstanding. Keep the service local/private until authentication and deployment hardening are added.


## Browser IDE companion

The repository editor is available at `/ide` on the same hosted service. It is a browser-based companion for browsing and editing text files in the Xanadu repository.

### Connect GitHub

1. Create a **fine-grained personal access token** in GitHub Settings → Developer settings → Personal access tokens.
2. Restrict the token to the `ArcWerkz/Xanadu` repository.
3. Grant **Contents: Read and write** permission. No other repository permissions are required.
4. Open `/ide`, paste the token into the connection field, and connect.

The token is held only in the active page's memory. It is not sent to the generator backend, written to local storage, or committed to the repository. The browser sends GitHub API requests directly to `api.github.com`. Disconnecting or reloading the page clears the in-memory token; connect again when needed.

### Editing

- Browse repository directories and open text files.
- Edit the selected file in the browser.
- Save creates a GitHub commit directly on `main`.
- The editor uses the file's current Git blob SHA when saving; if another change has replaced that file, GitHub rejects the stale update rather than silently overwriting it.
- Create new text files in a selected repository directory.

This first version is a lightweight repository editor, not a full local IDE or terminal. It does not execute code, install packages, or deploy the service. Deployment remains a separate operation.


### Editor guidance

The IDE keeps secondary instructions contextual: hover a control or move keyboard focus to it to reveal its tooltip. The tooltip closes when the pointer leaves the control or focus moves elsewhere. Repository entries identify their full path on hover/focus; connection, file creation, and save controls explain their action without leaving permanent instructional copy in the workspace.


### Five-pane creature assembly and dissection workspace

The main viewport includes Assembly and Dissect display states with five component drop targets: Head, Torso, Left Arm, Right Arm, and Legs. Meta objects can be stored from the viewport on the Meta shelf and dragged back into a component slot. X and Z mirror toggles control sculpt-brush symmetry across those local axes; disabling X allows independently detailed left/right accents. The five slots are an initial authoring organization and do not impose a high-density sculpt or complex limb-rig requirement.


## General surface sculpting

The general Sculpt toolbox is distinct from the head Meta Curves workspace. It edits the selected mesh surface directly.

- **Layered Clay** applies additive clay displacement in successive passes. **New Layer +** creates a separate per-mesh deformation layer. Select the active layer, toggle its visibility, and adjust its opacity; the displayed surface is recomposed from the base geometry and visible layer deltas. Clay, push, pull, smooth, and applied curve deformations are recorded into the active layer. Layer data is stored on the mesh during the current editing session. **Save Layers** exports a portable `xanadu-sculpt-layers.json` package; **Load Layers** restores matching mesh stacks by mesh name and vertex count. Keep the package with its matching creature asset. Meshes that do not match are skipped. This sidecar is separate from GLB and is not automatically embedded in or restored from GLB. Dedicated layer rename/delete/reorder controls are not yet implemented.
- **Smooth Brush** blends neighboring surface vertices locally while dragging. Its adjacency is reconstructed from triangle connectivity and coincident vertices, including triangle-soup surfaces.
- **Curve Guide** draws a visible path directly on the selected surface. Choose **Raised**, **Pinch**, **Crease**, or **Seam**, then apply the profile to deform the target geometry. Curve width uses the sculpt radius and depth uses sculpt strength.
- Curve guides can be accumulated, undone, or cleared before applying. Applying commits the displacement to the selected mesh.

The curve profile is a surface-normal displacement approximation driven by distance to the drawn path. It is not yet a topology-aware edge loop, true material seam, or non-destructive modifier. The head Meta Curves tool remains a separate feature-geometry workflow.


### Fusion modes and topology validation
- **Solid Union** uses `manifold-3d` 4.0.0, a WebAssembly geometry engine loaded on demand from esm.sh with its WASM binary resolved from jsDelivr. Initialization is cached and deferred until the first union, so the viewport does not wait for the geometry engine at startup.
- Each source is transformed into world space, position-welded, and checked for closed, consistently wound two-manifold edge incidence. The input triangle winding is normalized using signed volume before it is passed to Manifold. The WASM engine performs sequential Boolean addition and returns an indexed mesh; the workshop transforms it back into rig-local space, regenerates normals and spherical UVs, and validates closed oriented edge incidence before replacing an existing fused surface.
- Manifold owns the Boolean solid representation and guarantees manifold output for valid accepted inputs. The workshop retains additional validation and preserves the previous fused result and editable source meshes on failure. Its edge-incidence check does not certify the absence of every geometric defect outside the engine's guarantees. WASM objects are explicitly deleted after each operation to release native memory.
- **Organic Fuse** uses `three-mesh-bvh` 0.10.1 to query closest points on actual source triangles, combines signed-distance estimates with a smooth-min blend, and extracts a welded Marching Cubes surface. Precision controls the 32–128 sampling grid; Blend distance controls the world-space transition. It preserves source contours away from the blend region more faithfully than the previous bounding-sphere metaball method, but voxel sampling can soften features smaller than the grid spacing and it is not a triangle-accurate shrinkwrap or Boolean operation.


### Organic Fuse seam-sign correction
Organic Fuse now determines inside/outside with BVH-accelerated ray-parity intersections instead of the nearest triangle's face normal. Nearest-face normals are ambiguous around sharp edges, concave transitions, and intersecting source surfaces, and could flip signed-distance samples across seams. The parity test uses a fixed oblique ray and deduplicates near-identical hit distances before assigning the sign; closest-point BVH queries still provide the distance magnitude, and the WASM smooth-min kernel still combines the source fields. The Organic Fuse builder is asynchronous so its dynamic imports and frame-yielding sampling loop execute legally. This is a more robust closed-mesh sign test, not a substitute for source meshes being closed, consistently wound two-manifolds. Browser/runtime validation is still required.


### Sculpt seam continuity
All four sculpt brushes now group coincident positions into shared logical vertices before deformation. This addresses a general seam failure in flat-shaded and non-indexed meshes: separate copies of the same spatial vertex were previously displaced using different face normals, pulling triangle edges apart. Push, Pull, and Clay now apply one averaged displacement to every coincident copy; Smooth builds adjacency between the grouped vertices and writes the same resulting position to each copy. The existing geometry/index layout and UV attributes are retained. This prevents cracks caused by duplicated seam vertices; it does not repair pre-existing gaps, overlapping shells, or non-coincident topology. Browser/runtime validation remains necessary.


### Adaptive Clay topology (initial implementation)
The Sculpt toolbar includes **Dynamic Topology**, a density selector (Coarse / Medium / Fine), a pending-topology indicator, and a manual **Commit Topology** action. After a Clay stroke, the workshop measures the longest triangle edge against the brush-radius density target. If more resolution is needed, it marks a topology commit as pending without changing the mesh. Commit Topology then subdivides the current mesh once (each triangle becomes four), subject to a 180,000-face safety cap. This is an initial adaptive-resolution workflow, not yet localized dynamic topology: subdivision currently affects the entire selected mesh, not only the brush footprint, and the pending state is a commit request rather than a separate virtual mesh preview.

Subdivision changes vertex correspondence. To prevent stale sculpt deltas from being applied to unrelated vertices, the currently visible sculpt is baked into a new layer-stack base; existing layer names are retained but their previous deltas are flattened. The mesh surface is retained, but individual pre-commit layer contributions cannot be independently edited after a topology commit. Browser/runtime and performance validation remain outstanding.


### Fluid, content-aware workspace
The workspace retains its adaptive desktop/tablet/mobile grid, with a fluid track-weight resizing model: dragging primary-panel boundaries continuously redistributes adjacent grid tracks rather than snapping at each pointer movement. Primary modules have visible grab regions on all four edges; horizontal boundaries redistribute available width while protecting the viewport from taking the largest share of shrinkage, and vertical edges alter each panel's row occupancy. Nested modules receive independent four-edge resizing. Panel chrome is reduced to compact close/minimize, dock/float, and lock symbols; the close symbol minimizes to a narrow restorable strip rather than destroying the module. Panel containers establish sizing contexts so typography and controls can respond to available width. This is an initial implementation; persistent custom layouts and full content-specific reflow still require further refinement and browser interaction testing.
## Adaptive grid-constrained workspace
The primary workspace uses a 12-column × 8-row logical CSS Grid on desktop. The Primitive, Meta Objects, and Authoring shelves begin at two columns each, while the main viewport occupies the remaining six. Tablet layouts reduce to six columns; compact layouts use a two-column flow with the viewport spanning the full width. Primary panel resize grips adjust grid column/row spans in cell increments rather than changing arbitrary pixel widths. Horizontal resizing redistributes the remaining width to the viewport, while vertical resizing changes the selected panel's row span. Keyboard arrow keys are supported when a resize grip is focused. Floating panels remain independent of the primary grid. This is an initial grid-resize implementation; it does not yet persist custom layouts between sessions, and drag-to-reorder/docking remains a separate freeform interaction. Browser visual and interaction validation is still required.
