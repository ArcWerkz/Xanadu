# Creature Generation Pipeline

## Status

The authoring prototype now has two related paths under `SERVICE/`: a browser-only Three.js workshop for loading existing procedural Yōma and constructing/editing geometry, and a separate Python API for dossier/reference interpretation into validated skeletal hierarchies. The browser workshop includes primitive transforms, basic mesh editing, subdivision, Push/Pull/Clay sculpting, mesh-based Boolean Solid Union, separate BVH-based mesh-distance Organic Fuse, and GLB export. These are prototype authoring tools, not a completed production anatomy/retopology/texture pipeline.

## Purpose

Produce new Xanadu enemy creature assets from their prose and structural dossiers. The generator is an authoring service inside this repository. It creates inspectable intermediate outputs; the Three.js game runtime consumes approved assets.

Generation is not a combat-time operation. The game does not call an LLM or diffusion model when spawning an enemy.

## Three production processes

### 1. Bone generation

Input: the creature's prose dossier and optional structural notes.

The LLM interprets the source material and produces a structured skeletal definition. It preserves the dossier's body plan, silhouette-defining structures, appendage count, proportions, and locomotion. A bone is a structural rig element; it does not imply biological bones.

Output includes:
- Anatomy summary and body-plan classification.
- One root and a connected parent-child hierarchy.
- Stable bone IDs and display names.
- Rest-pose head/tail endpoints for every bone.
- Joint type, anatomical role, and construction notes.

Coordinates use creature-local rest-pose space: +Y up, +Z forward, +X creature-left. Coordinates are unitless, with the longest overall dimension normalized to approximately 1.0 and the bounding-box center at the origin.

The service validates unique IDs, parent references, exactly one root, non-zero bone lengths, and hierarchy cycles. Invalid output is rejected.

**Implemented:** FastAPI service, Gemini-compatible LLM adapter, browser dossier upload, JSON API, generated skeleton JSON, and a front/side PNG preview rendered directly from the bone coordinates. Outputs are saved per generation ID.

### 2. Physical anatomy construction

Input: an approved bone definition and anatomical specification, or an existing procedural Yōma loaded as a starting point.

The current browser workshop provides head display inspection modes (wireframe, wire-over-mesh, checkerboard, white matte, and black gloss) and a manual blockout path: add sphere, box, and cylinder primitives; select and transform them; adjust primitive resolution; edit vertex/edge/face handles; smooth or subdivide supported meshes; and sculpt with Push, Pull, and Clay brushes. Multiple closed construction meshes can be combined with Solid Union using their actual transformed triangle geometry. Organic Fuse now builds a mesh-derived signed-distance field using `three-mesh-bvh` closest-point queries against actual source triangles, combines fields with a smooth-min operation, and extracts the surface with Three.js Marching Cubes. Both operations retain editable source objects.

Solid Union performs triangle-mesh Boolean addition on the actual source geometries and their world transforms. Inputs and output are welded by position and checked for closed two-manifold edge incidence before the result can replace the previous fused surface. Organic Fuse uses `three-mesh-bvh` to build a BVH for each transformed, welded source mesh and query closest points on its actual triangles. A signed-distance estimate is derived from the closest face orientation, the source fields are combined with a smooth-min operation, and Marching Cubes extracts the result. The 32–128 Precision control sets the sampling grid; Blend distance is a separate world-space smooth-transition radius. Inputs are rejected when they have boundary, non-manifold, or inconsistent-winding edges. The generated result is welded and checked for the same edge conditions before replacing the previous result. This is a mesh-aware voxel approximation, not an exact triangle-level Boolean: sharp features smaller than the voxel size can soften, and closest-face sign estimates can be ambiguous around complex concavities or malformed geometry. Edge-incidence validation does not detect every self-intersection or numerical defect. Sculpting is direct vertex displacement, not volumetric remeshing. Edge/face operations are handle-based local edits, not full polygon-modeling tools. The rig-derived surface proxy is a segmented blockout. This stage is therefore a working authoring prototype rather than production anatomy construction.

Output: an editable Three.js scene that can be exported as binary GLB, including construction primitives and any generated fused surface. Production-quality watertight anatomy, robust topology, and retopology remain future work.

### 3. Skin and texture generation

Input: the anatomical surface and approved appearance details from the dossier.

The workshop currently exposes local file slots for base-color, normal, roughness, metallic, and ambient-occlusion maps and can assign maps to the selected material target. These controls do not yet provide texture painting, UV atlas packing, baking, or high-resolution map transfer. Solid Union and Organic Fuse generate geometry surfaces; neither operation generates texture maps.

The planned skin/texture process still requires mesh cleanup, production UV preparation, texture synthesis or authoring, and map baking/projection. Surface extraction, topology cleanup, UV preparation, and texture synthesis remain distinct operations.

Output target: a reviewed textured creature mesh and supporting files, packaged for Xanadu's WebGL/Three.js runtime, preferably as glTF/GLB.

## Service and API boundary

The authoring service lives under `Authorities/10_GENERATION/SERVICE/`. The browser authoring page and any game-side/backend caller use the same HTTP API and data contracts. The service is a separate Python process from the browser game and can be run locally during authoring or hosted beside the game later.

- Browser page: `GET /`
- Health: `GET /health`
- Upload dossier: `POST /api/generation/bones/upload` (multipart .md/.txt)
- JSON caller: `POST /api/generation/bones`
- Fetch saved generation: `GET /api/generation/bones/{generation_id}`
- Preview image: `GET /api/generation/bones/{generation_id}/preview.png`
- Skeleton JSON: `GET /api/generation/bones/{generation_id}/skeleton.json`

The preview is a technical front/side projection of the actual bone endpoints. It is not a diffusion image and cannot invent structures independently of the generated skeleton.

## Model selection and data handling

The starter configuration uses Google's Gemini Helium model through the Gemini OpenAI-compatible endpoint. Google's pricing page lists Standard input/output as free on the Free tier, subject to model availability, project eligibility, and rate limits. Google states that Free-tier content may be used to improve its products. The service keeps the key server-side in a local `.env`; do not commit credentials. Do not submit confidential material through the Free tier unless its data terms are acceptable.

The model and provider remain configurable through environment variables.

## Authority boundaries

- For canonical hostile Yōma, use `Authorities/07_GAMEPLAY/COMBAT/Yoma/YOMA_ROSTER.js` for machine-readable identity, category, physical size, combat profile, assigned skills, and visual description, with `Yoma/Yoma.md` as the consolidated design dossier.
- The dossier is the source of truth for anatomy and appearance.
- The LLM interprets prose and proposes skeletal data; validation decides whether it is structurally acceptable.
- The anatomy builder owns physical geometry construction.
- Marching cubes extracts a surface from generated anatomy; diffusion supplies texture imagery.
- The designer reviews and approves generated assets before catalogue registration.
- Creature generation does not author or override enemy HP, damage, skills, classifications, or combat behavior. Those remain governed by Xanadu's gameplay authorities and canonical enemy data.

## Runtime integration

The game loads approved creature definitions and assets. Runtime instancing applies only bounded variation explicitly allowed by the approved definition. No LLM or diffusion request is required in the player's rendering loop.

## Deferred work

Further work: robust volumetric sculpting and remeshing, exact surface fusion, production topology/retopology, UV atlas packing, texture painting and map baking/transfer, diffusion texture generation, asset approval/catalogue integration, authentication, and production deployment. GLB export is present in the browser workshop, but its full runtime behavior still needs browser verification. Sculpt deformation stacks can be saved separately as a versioned `xanadu-sculpt-layers.json` sidecar and loaded back onto matching scene meshes by name and vertex count; the layer package is not embedded in GLB.


## Fusion modes and solid-surface checks
The workshop now exposes two distinct operations:

- **Solid Union** loads `three-bvh-csg` 0.0.19 on demand and performs Boolean addition on the actual source mesh geometries with their world transforms applied. The package declares a Three.js peer requirement of `>=0.179.0`, matching this workshop's Three.js 0.180.0. Input meshes must pass a closed two-manifold edge-incidence check. The result is welded, normals and UVs are regenerated, and the output is checked before it can replace the prior fused surface. If the Boolean operation or validation fails, the previous output and all source meshes are preserved.
- **Organic Fuse** uses `three-mesh-bvh` closest-point queries on actual source triangles to build signed-distance estimates. A smooth-min operation creates the adjustable organic transition, and Marching Cubes extracts the result. Precision controls the 32–128 sampling grid; Blend distance is an independent world-space transition radius. This preserves source contours away from the blend region more faithfully than the former bounding-sphere metaball approximation, but remains a voxel surface extraction rather than an exact triangle Boolean or shrinkwrap.

The Boolean library labels itself experimental and warns that numerical corner cases can still yield non-manifold results. The workshop's edge-incidence validation catches open and over-shared edges but cannot certify the absence of self-intersections, flipped regions, or every geometric defect. A passing result is a useful closed-edge check, not a production-grade proof of solid validity. Browser execution of the external module and representative geometry cases still requires runtime verification.
