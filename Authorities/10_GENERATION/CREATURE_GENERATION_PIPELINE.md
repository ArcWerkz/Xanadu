# Creature Generation Pipeline

## Status

The production architecture is defined. The first executable service stage is implemented under `SERVICE/`: dossier text to a validated skeletal definition. Anatomy construction and skin/texture generation remain planned.

## Purpose

Provide Xanadu with a dedicated authoring pipeline for producing enemy creature assets from their prose and structural dossiers. The generator is a separate authoring service inside the Xanadu repository. It produces validated intermediate data and browser-ready assets; the Three.js game runtime consumes approved outputs.

Generation is an authoring operation, not a combat-time operation. The game does not call an LLM or diffusion model when spawning an enemy.

## Three production processes

### 1. Bone generation

Input: the creature's prose dossier and any explicit structural notes.

The LLM interprets the source material and produces a structured skeletal definition. It must preserve the dossier's body plan, silhouette-defining structures, appendage count, proportions, and locomotion. A bone is a rigging/structural element; it does not imply biological bones.

The result contains:
- A concise anatomy summary and body-plan classification.
- One root and a connected parent-child hierarchy.
- Stable bone IDs and display names.
- Rest-pose endpoints for each bone.
- Joint type, anatomical role, and construction notes.

Coordinates use a creature-local rest-pose space: +Y up, +Z forward, +X creature-left. The longest overall creature dimension is normalized to approximately 1.0, with the bounding-box center at the origin. The output is unitless; the anatomy builder can scale it later.

The service validates unique IDs, parent references, one root, non-zero bone lengths, and hierarchy cycles. Invalid output is rejected rather than passed downstream.

**Current implementation:** FastAPI service at `SERVICE/app/main.py`, with `POST /api/generation/bones`. It uses a configurable OpenAI-compatible chat-completions endpoint. Provider credentials and model selection are environment configuration, not source code.

### 2. Physical anatomy construction

Input: the approved bone definition and the anatomical specification.

This process constructs the actual creature body around the skeleton: torso and body masses, head, limbs, joints, plates, shells, carapace, tendrils, and other structures supported by the dossier. The construction method should be procedural and structurally constrained by the skeleton, not an image model guessing the creature's topology.

The output is an anatomical volume or implicit surface representation with enough structure to preserve the intended silhouette and support later surface extraction.

### 3. Skin and texture generation

Input: the anatomical volume/surface and the approved appearance details from the dossier.

This process extracts the polygon surface from the anatomy using marching cubes where the chosen volume representation requires it, then performs mesh cleanup and prepares UVs. A simple diffusion model generates texture imagery conditioned on the dossier and generated creature views. The texture output is baked or projected onto the extracted mesh.

Marching cubes creates surface geometry; it does not generate texture maps and is not inherently a mesh-optimization method. Surface extraction, mesh cleanup, and texture synthesis remain distinct operations.

Output: a textured creature mesh and its supporting files, packaged for Xanadu's WebGL/Three.js runtime, preferably as glTF/GLB.

## Service and API boundary

The authoring service lives inside this repository under `Authorities/10_GENERATION/SERVICE/`. The browser authoring interface and any game-side/backend caller use the same HTTP API and data contracts. The generation logic does not depend on the caller.

The service is a separate Python process from the browser game. It can be run locally during authoring and hosted beside the game later. Keep model credentials server-side; do not put LLM or diffusion API keys in browser code.

## Authority boundaries

- The dossier is the source of truth for creature anatomy and appearance.
- The LLM interprets prose and proposes structured skeletal data; validation decides whether that data is structurally acceptable.
- The anatomy builder owns physical geometry construction.
- Marching cubes extracts a surface from the generated anatomy; diffusion supplies texture imagery.
- The designer reviews and approves generated assets before they enter the enemy catalogue.
- Creature generation does not author or override enemy HP, damage, skills, classifications, or combat behavior. Those remain governed by Xanadu's gameplay authorities and canonical enemy data.

## Runtime integration

The game loads approved creature definitions and assets. Runtime instancing applies only bounded variation explicitly allowed by the approved definition. No LLM or diffusion request is required in the player's rendering loop.

## Deferred decisions

The LLM provider/model is configurable and has not been selected. The diffusion model and serving method have not been selected. The anatomy representation and construction algorithm have not been selected. Asset budgets, preview tooling, approval UI, authentication, and deployment configuration remain future work.
