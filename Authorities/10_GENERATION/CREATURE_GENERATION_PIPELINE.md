# Creature Generation Pipeline

## Status

The first authoring stage is implemented under `SERVICE/`: dossier submission, LLM interpretation, a validated skeletal hierarchy, and an image preview projected from the generated bone endpoints. Physical anatomy construction and final skin/texture generation remain planned.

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

Input: the approved bone definition and the anatomical specification.

This process constructs the actual creature body around the skeleton: torso and body masses, head, limbs, joints, plates, shells, carapace, tendrils, and other structures supported by the dossier. Construction should be procedural and structurally constrained by the skeleton, not an image model guessing the creature's topology.

Output: an anatomical volume or implicit surface representation with enough structure to preserve the intended silhouette and support later surface extraction.

### 3. Skin and texture generation

Input: the anatomical volume/surface and approved appearance details from the dossier.

This process extracts the polygon surface from the anatomy using marching cubes where the chosen volume representation requires it, performs mesh cleanup, and prepares UVs. A simple diffusion model generates texture imagery conditioned on the dossier and generated creature views. Texture output is baked or projected onto the extracted mesh.

Marching cubes creates surface geometry; it does not generate texture maps and is not inherently a mesh-optimization method. Surface extraction, mesh cleanup, and texture synthesis are distinct operations.

Output: a textured creature mesh and supporting files, packaged for Xanadu's WebGL/Three.js runtime, preferably as glTF/GLB.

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

Physical anatomy construction, marching-cubes extraction, diffusion texture generation, GLB export, asset approval/catalogue integration, authentication, and production deployment remain unimplemented.
