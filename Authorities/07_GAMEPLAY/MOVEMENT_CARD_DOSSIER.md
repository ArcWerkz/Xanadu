# XANADU Movement Card — Architecture Dossier

**Status:** Architecture contract; schema and regression tests implemented  
**Authoring branch:** `Data/Hero`  
**Runtime consumer:** `Performance/garbage-collection` (read-only)  
**Proposed schema:** `xanadu.character-movement`  
**Proposed package extension:** `.xmove`

## Purpose

A Movement Card is a first-class, reusable character-data card describing the authored base movement of a character. It is a sibling of the existing Character Identity Card, not a section embedded in it.

The Movement Card owns authored movement assets and their organization. It does not own gameplay state, event logic, modifier activation, or procedural effects.

## Non-negotiable modifier boundary

**Gameplay modifiers are never baked into a Movement Card or any Movement Card export.**

Modifiers are gameplay procedurals. Performance activates, weights, composes, and releases them from live gameplay conditions and events. Their definitions, parameters, activation sources, transition state, and evaluated effects belong to the procedural gameplay/runtime layer, not to character movement authoring data.

The existing Locomotion Tuner may expose temporary modifier simulation controls so an author can preview how a procedural effect changes a gait. Such preview controls are a simulation harness only:
- they may invoke or emulate the procedural modifier evaluator while the tuner is open;
- they must not serialize modifier definitions, active states, weights, or evaluated modifier output into a Movement Card, `.xmove`, `.plyrmv`, or compiled movement cache;
- a preview must not mutate the underlying authored base movement;
- exports must contain the clean base movement, independent of whichever preview modifiers were active.

The Movement Card may describe authored animation blending and transitions between base movement clips. That is distinct from gameplay modifier blending.

## Card responsibilities

A Movement Card may contain:

- stable card ID, schema version, display name, description, and authoring metadata;
- rig / skeleton compatibility identifier and required joint-map version;
- references to authored movement sources and their versions or content hashes;
- base movement cycles such as idle, walk, jog, and run;
- discrete turns and authored transitions;
- timeline units, cycle lengths, keyframe values, interpolation, and confirmed pose/tween data;
- authored crossfade profiles between base movement profiles;
- provenance and source-package metadata.

A Movement Card must not contain:

- gameplay modifier definitions (for example wounded, exhausted, pressured, burdened, or injured-leg);
- gameplay event subscriptions, activation conditions, source IDs, active weights, fade state, or procedural evaluator output;
- health, stamina, encumbrance, combat, terrain, or other live gameplay state;
- runtime actor instances, movement commands, or world-position authority;
- a copy of the Identity Card's lore, class, skills, equipment, or stats.

## Relationship to existing movement formats

The existing Hero Locomotion Tuner and movement formats remain the source of authored movement data:

- `.plyrmv` v1 is an existing ZIP recording container with `manifest.json`, `skeleton/humanoid.json`, `motion/locomotion.json`, `camera/recording.json`, and `metadata/version.json`.
- `xanadu.movedata.impulse` represents reusable parameter sections or movement actions.
- `xanadu.movedata.character` represents the complete Hero movement profile and confirmed runtime cache.
- `xanadu.runtime.movement-cache` represents the compiled step timeline.

These are not interchangeable. A Movement Card should be a manifest/organization layer over validated authored movement data, not a second implementation of the timeline or keyframe model. The package design should reference versioned movement assets and preserve their provenance. Camera recording is tuner/session data and must not be treated as required character locomotion content.

Before implementing the package compiler, inspect the current tuner serializer and establish a modifier-free export projection. Do not simply wrap the current full runtime cache if it contains procedural modifier definitions or preview state.

## Proposed Movement Card shape

The following is a conceptual contract, not yet an implemented schema:

```json
{
  "schema": "xanadu.character-movement",
  "schemaVersion": "1.0.0",
  "id": "movement.example",
  "name": "Example Movement",
  "rig": {
    "skeletonId": "xanadu.humanoid",
    "jointMapVersion": "2.0.0"
  },
  "assets": [
    {
      "id": "locomotion.base",
      "kind": "xanadu.movedata.character",
      "version": "1",
      "source": {
        "container": "plyrmv",
        "path": "motion/locomotion.json"
      }
    }
  ],
  "profiles": {
    "default": {
      "idle": { "assetId": "locomotion.base", "profile": "idle" },
      "walk": { "assetId": "locomotion.base", "profile": "walk" },
      "jog": { "assetId": "locomotion.base", "profile": "jog" }
    }
  },
  "compiler": {
    "runtimeReady": false
  }
}
```

The example is intentionally illustrative. Exact references and profile fields must be aligned with the current tuner serializer before schema implementation. No modifier field or modifier extension point is permitted in this contract.

## Identity and composite profile relationship

The current `xanadu.character-card` 0.2.0 remains unchanged during this first movement-card phase. It continues to represent identity/build authoring data. Do not silently rename or reinterpret existing `.xchar` packages.

A future Character Profile may bind an Identity Card and a Movement Card by stable IDs and pinned versions. That composite should validate references and rig compatibility, then publish a runtime-facing manifest. It must not copy or merge the two source cards into a mutable monolith.

The composite profile is a later step; it is not required to introduce and validate the Movement Card independently.

## Branch and authority boundaries

### Data/Hero

Owns:
- Movement Card authoring and validation;
- locomotion source assets and authoring metadata;
- base movement profile compilation;
- preview-only procedural simulation, isolated from export;
- publishing/versioning movement data.

### Performance/garbage-collection

May:
- read published Movement Card data and validated base movement assets;
- resolve the selected movement profile for a runtime actor;
- evaluate animation playback and authored transitions;
- apply live gameplay procedural modifiers to the evaluated base movement.

Must not:
- write back to Data/Hero;
- import or depend on the Hero authoring UI;
- persist runtime modifier state into authored movement assets;
- require the authoring branch to be present at runtime.

## Export and validation invariants

A Movement Card export is valid only when:
1. its schema and version are recognized;
2. its ID and asset references are unique and well-formed;
3. referenced movement assets exist and match declared versions / hashes;
4. rig and joint-map compatibility are declared and internally consistent;
5. base movement profiles reference supported authored movement data;
6. no gameplay modifier data or procedural runtime state is present;
7. the source remains marked `runtimeReady: false` until a separate publication/compiler path explicitly validates it.

The compiler must reject modifier-bearing input rather than silently stripping it. This catches accidental leakage from tuner preview state into authoring exports.

## Implementation sequence

1. Audit the current Locomotion Tuner serialization paths and identify every place modifier definitions or preview state enter `xanadu.movedata.character` and `xanadu.runtime.movement-cache`.
2. Separate clean authored base movement serialization from preview-only procedural modifier simulation. Keep the current preview experience available without contaminating exports.
3. Add a Movement Card schema module and regression tests against the actual existing movement payloads.
4. Add import/export for a `.xmove` package that references validated movement assets and excludes tuner camera-session data unless explicitly requested as a separate recording.
5. Add a Movement Card authoring surface that builds on the existing tuner rather than duplicating it.
6. Later, define the composite Character Profile binding Identity and Movement by pinned versions.
7. Only after the published contract is stable, implement the read-only Performance consumer.

## Current implementation status

Implemented on `Data/Hero`:
- `MOVEMENT_CARD_SCHEMA.mjs` defines `xanadu.character-movement` 1.0.0, pins compatibility to `xanadu.humanoid` joint map 2.0.0, and validates versioned asset references, base movement profile bindings, import normalization, and strict modifier exclusion.
- `MOVEMENT_CARD_SCHEMA.test.mjs` covers valid cards, dangling references, rig/compiler requirements, clean tuner movement source payloads, and rejection of gameplay procedural modifier data.
- The authoring CI workflow runs the new schema syntax and regression tests.
- The Locomotion Tuner exports clean base movement version 4 without modifier definitions or activation metadata; modifier preview remains editor-only.
- The Hero dummy now uses the versioned `xanadu.humanoid-rig` v2 hierarchy: lumbar/thoracic trunk, scapula/clavicle shoulder girdle, elbow/wrist chain, hip/knee/ankle chain, subtalar and toe pivots, and per-joint rotational limits. Elbow and knee pivots are represented as one-axis barrel/cheek/axle hinges rather than unconstrained ball joints; shoulders and hips retain multi-axis articulation. The elbow chain adds a separate forearm long-axis swivel for pronation/supination. The `.plyrmv` v1 ZIP container is retained; its `skeleton/humanoid.json` payload identifies rig version 2.0.0 and includes legacy joint names for migration.

Not yet implemented: `.xmove` package serialization / asset bundling, the Movement Card authoring UI, source-asset existence and content-hash resolution, composite Character Profile, and the read-only Performance consumer. The schema's source URI is a reference contract; it does not yet prove that a referenced file exists. Browser and CI results must be checked independently before claiming full verification.


## Authoring tools now connected

The authoring path is available in the Hero workspace:

- `Data/Hero/LOCOMOTION_TUNER.html` exports the clean version-4 `xanadu.movedata.character` source using **Save character**.
- `Data/Hero/MOVEMENT_CARD_BUILDER.html` validates that source and packages it with a Movement Card manifest as a JSON `.xmove` package. The package embeds the referenced source payload; it excludes camera-session recording.
- `Data/Hero/CHARACTER_PROFILE_BUILDER.html` loads the `.xchar` Identity Card and `.xmove` Movement Card, validates each contract and the selected profile binding, and exports a JSON `.xprofile` authoring package.
- `Authorities/07_GAMEPLAY/CHARACTER_BUILDER.html` remains the Identity Card authoring surface and links into the paired-card workflow.

The `.xprofile` remains authoring data with `runtimeReady:false`. Performance has a pinned runtime validation snapshot for Character Card 0.2.0, Character Card 0.4.0, and Movement Card 1.0.0. It resolves the two inputs into an immutable runtime profile only after validating both cards and the movement source.

The Performance World Authority exposes `setCharacterProfilePackage(packageData)` for loading the parsed package. `setLegacyCharacterForTesting(identityCard)` creates an explicit temporary Movement Card from the existing world movement constants so the current six legacy identities can be tested while authored Movement Cards are being created. The legacy bridge is a test migration path, not a single-card fallback.
