# Creature Generation Pipeline

## Purpose and boundary

Produce approved Xanadu enemy assets from prose and structural dossiers. This is an offline authoring workflow. The game runtime consumes approved GLB assets; it does not call an LLM, diffusion model, or generator when spawning an enemy.

Canonical hostile Yōma identity, category, physical size, combat profile, assigned skills, and combat behavior remain governed by `Authorities/07_GAMEPLAY/COMBAT/Yoma/YOMA_ROSTER.js` and its gameplay authorities. The creature dossier remains the source of truth for anatomy and appearance.

## Production stages

### 1. Bone generation

The service interprets a dossier into a structured skeletal hierarchy. The result has one connected root, stable IDs, parent references, rest-pose endpoints, joint types, anatomical roles, and construction notes. Coordinates are creature-local, +Y up, +Z forward, +X creature-left, centered and normalized.

The service validates unique IDs, parent references, exactly one root, non-zero lengths, hierarchy connectivity, and cycles. An LLM is used only when configured; a deterministic fallback keeps the authoring workflow testable without credentials.

### 2. Physical anatomy construction

The browser builds procedural body masses, limbs, joints, plates, shells, tendrils, and other structures from the approved bone endpoints and anatomical roles. This first production implementation uses skeleton-constrained capsule/sphere/ellipsoid geometry with role-sensitive proportions and material groups. It is deliberately inspectable and deterministic rather than allowing an image model to invent topology.

### 3. Surface and texture generation

The authoring page creates procedural albedo, roughness, and normal maps, applies them to the generated anatomy, and previews the result in a live Three.js turntable room. The model can be orbited, zoomed, and inspected under studio lighting.

### 4. Texture-map transfer to proxies

The transfer workspace accepts a detailed source GLB and a lower-resolution proxy GLB. It samples the proxy UV surface, ray-projects samples onto the source mesh, reads source material color through source UVs, and bakes a target-resolution albedo texture into the proxy UV layout. Source/proxy orientation and scale must match. This is a geometric projection aid, not automatic semantic retopology or a substitute for manual seam cleanup.

### 5. Export and approval

The designer exports a textured GLB from the turntable workspace, reviews it, and registers only approved assets in the runtime catalogue. Runtime variation must remain bounded by the approved definition.

## Runtime integration

The existing Yōma generator and instance authority remain separate from this authoring service. Generated GLB assets are catalogue assets; combat identity and stats continue to come from the canonical roster. Existing scene-object instancing remains the runtime responsibility.

## Current implementation boundary

Implemented in this authoring service: dossier upload/API, validated skeleton generation, deterministic fallback, browser-side skeleton-constrained anatomy, procedural material maps, interactive 3D turntable, GLB export, and source-to-proxy albedo transfer.

Deferred: fully volumetric anatomy and marching-cubes extraction, diffusion-based texture synthesis, automatic retopology/UV unwrapping, semantic map transfer, asset approval UI/catalogue registration, and production deployment/authentication.
