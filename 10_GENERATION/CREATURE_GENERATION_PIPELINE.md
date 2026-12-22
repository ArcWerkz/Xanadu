# Creature Generation Pipeline

## Status

Design proposal. This document records the intended architecture; it does not describe an implemented or tested system.

## Purpose

Provide Xanadu with a dedicated creature-generation pipeline that can author new creature designs and produce browser-ready enemy assets. The pipeline must remain compatible with Xanadu's WebGL and Three.js runtime.

The generator is independent of the rendering runtime. It produces validated anatomical specifications, skeletal definitions, and creature assets. Three.js consumes the resulting assets; it does not own or depend on the generation model.

## Production stages

### 1. Anatomical Interpreter

Input: a creature description or dossier.

The interpreter identifies anatomical structures and relationships, including:

- Body plan and symmetry.
- Head, torso, body segments, and appendages.
- Limb count, joint locations, and articulation relationships.
- Proportions and structural connections.
- Locomotion and movement requirements.
- Surface and material characteristics relevant to later geometry production.

The interpreter identifies reusable anatomical commonalities without forcing every creature into a predefined template. It may combine known structures or describe a new body plan.

Output: a normalized anatomical specification. This is an intermediate design description, not a finished rig and not a list of arbitrary final bone coordinates.

### 2. Anatomical Commonality Library

A reusable library of anatomical concepts and structural patterns informs interpretation and skeletal construction. Examples include bipedal, quadrupedal, arachnid, serpentine, amphibious, and spectral body plans.

These entries are composable references, not a closed catalogue of permitted creatures. A creature may use multiple commonalities or require a new structural definition.

### 3. Skeletal Generator

Input: the normalized anatomical specification.

The skeletal generator resolves the specification into a valid skeletal hierarchy, including:

- Bone identities and parent-child relationships.
- Joint positions and orientations.
- Bone lengths and proportions.
- Articulation and rigging constraints.
- Animation attachment points.

Output: a normalized skeletal definition. The skeleton is the structural contract passed to the geometry builder and must remain independent of the final mesh.

### 4. Creature Builder

Input: the skeletal definition and the creature's anatomical and surface specifications.

The builder produces the creature's geometry around the defined skeleton, including anatomical volumes, body mass, surface structures, and the rigging/weight data needed to deform the mesh.

Output: a rigged creature model suitable for processing by the Creature Wrapper.

### 5. Creature Wrapper

Input: the builder's model.

The wrapper prepares the model for the Xanadu browser runtime. Its responsibilities include:

- Marching-cubes surface extraction where the builder's volumetric or implicit representations require it.
- Surface refinement and mesh validation.
- Polygon reduction and geometry optimization.
- Normal and surface-quality refinement.
- Material and texture optimization.
- Level-of-detail generation and asset-budget enforcement.
- Preservation and validation of skeletal deformation and animation compatibility.

Marching cubes is a surface-generation method, not inherently a mesh optimization method. Surface extraction and performance optimization are separate operations. The wrapper balances visual quality against download size, memory use, geometry complexity, and WebGL rendering cost.

Output: a validated, browser-ready creature asset.

## Runtime integration

The runtime instancer consumes approved creature definitions and browser-ready assets. It creates individual enemy instances and applies only the variations permitted by the creature definition, preferably using deterministic seeds.

Runtime instancing should not require an LLM request for every spawn. Generation and expensive asset production occur outside the player's rendering loop. The browser client loads approved assets and performs bounded local instancing and variation.

The runtime target is Xanadu's existing WebGL and Three.js environment. Deliverable model assets should use browser-compatible formats such as glTF/GLB, with texture and animation payloads sized for web delivery.

## Authority boundaries

- The generation model interprets descriptions and proposes structured specifications; it does not directly create arbitrary live gameplay objects.
- The Anatomical Interpreter describes structure; the Skeletal Generator resolves a valid bone hierarchy.
- The skeleton is the contract between the skeletal generator and the builder.
- The Creature Builder produces geometry; the Creature Wrapper prepares and optimizes it for delivery.
- The runtime instancer consumes approved assets and definitions.
- Creature generation does not author or override combat rules. Enemy HP, damage, skills, classifications, and combat behavior remain governed by Xanadu's established gameplay authorities and canonical enemy data.

## Authoring and runtime modes

**Authoring mode:** A designer supplies a dossier or description. The pipeline interprets anatomy, generates a skeleton, builds and wraps the model, and presents the result for validation and approval before catalogue registration.

**Runtime mode:** The game loads an approved creature definition and asset, then creates controlled individual variations using the runtime instancer.

Both modes share the creature definition contract, but runtime mode cannot bypass authoring validation and approval.

## Validation requirements

Before an asset is approved, validate:

- Anatomical specification completeness and structural consistency.
- Skeletal hierarchy integrity and joint connectivity.
- Mesh-to-skeleton compatibility and deformation.
- Surface integrity after marching-cubes extraction, where used.
- Geometry, texture, memory, and download budgets.
- LOD behavior and visual quality at intended viewing distances.
- Compatibility with the browser's WebGL and Three.js runtime.
- Preservation of the creature's approved identity and permitted variation boundaries.

No implementation, performance target, polygon budget, model provider, or generation model has been selected by this design document. Those decisions require evaluation against the existing Xanadu runtime and representative creature assets.
