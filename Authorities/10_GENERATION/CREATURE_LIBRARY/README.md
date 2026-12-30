# Xanadu Creature Library

A consolidated creature reference collection. It separates **lore**, **gameplay logic**, and **procedural asset generation**, while cross-referencing them by creature identity.

## Start here

- `CREATURE_DATA_CROSS_REFERENCE.md` — domain definitions, source map, cross-reference matrix, known discrepancies and future record format.

## Three domains

### Lore — world identity and description
- `runtime/yoma/Yoma.md`
- `runtime/charm-yoma/CharmYomas.md`
- `runtime/dog/Dog.md`

### Logic — canonical game behavior
- `runtime/yoma/YOMA_ROSTER.js`
- `runtime/yoma/YOMA_ENCOUNTER_AUTHORITY.js`
- `runtime/yoma/YOMA_MANIFESTATION_AUTHORITY.js`
- `runtime/yoma/YOMA_INSTANCE_AUTHORITY.js`
- `runtime/yoma/YOMA_BATTLE_ADAPTER.js`
- `runtime/charm-yoma/CHARM_YOMA_PROFILE.js`
- `runtime/charm-yoma/CHARM_YOMA_AUTHORITY.js`
- `runtime/charm-yoma/CHARM_YOMA_PARTICIPANT_ADAPTER.js`
- `runtime/dog/DOG_COMBAT_AUTHORITY.js`

### Procedural — asset creation and visual construction
- `runtime/yoma/YOMA_GENERATOR.js` — existing hand-authored procedural runtime model builders.
- `docs/CREATURE_GENERATION_PIPELINE.md` — authoring-time dossier-to-asset pipeline.
- `docs/GENERATION_SERVICE_README.md` — local service setup/API.

## Creature groupings

- **Partners:** Dog and Hound belong to one shared classification. They are neither ordinary Companions nor Disciplines. Their identities and mechanics remain distinct: Dog is a loyal girl stricken with Lycanthropy; Hound is a Yōma who nearly died saving a child.

## Important distinction

The folders currently preserve source-mirror copies at their original logical paths; the three domains above are conceptual classifications, not a claim that every source file contains only one kind of information. Use the cross-reference document to distinguish mixed dossiers from authoritative runtime logic and visual-generation code.

## Provenance and safety

The library is a snapshot on `ACTOR/combat-creature-generator-v2`, cloned from `Performance/garbage-collection` at `8dcdbdb88a21c7cb2281326057c79cda99ec71a7`. Originals remain at their original repository paths. These copies do not auto-sync.

- Original gameplay authorities remain authoritative for runtime behavior.
- The generation pipeline is an authoring-time asset workflow, not a replacement for encounter or combat logic.
- Lore informs design but does not override gameplay values.
- Procedural output does not establish canonical creature identity, stats or skills.
- Unresolved contradictions are documented rather than silently reconciled.
