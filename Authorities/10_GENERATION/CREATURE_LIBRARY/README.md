# Xanadu Creature Library

Consolidated, non-destructive reference collection for creature data, creature runtime authorities, and generation documentation.

## Purpose

This folder gathers copies of the existing Yōma and Charm Yōma source materials beside the creature-generation pipeline. It is an authoring/reference library; it does not replace or relocate live runtime authorities.

## Runtime creature sources

- `runtime/yoma/YOMA_ROSTER.js` — canonical Yōma identities and gameplay definitions.
- `runtime/yoma/YOMA_GENERATOR.js` — procedural Three.js model builders and model cache.
- `runtime/yoma/YOMA_INSTANCE_AUTHORITY.js` — runtime scene instance lifecycle.
- `runtime/yoma/YOMA_ENCOUNTER_AUTHORITY.js` — encounter selection and formation templates.
- `runtime/yoma/YOMA_BATTLE_ADAPTER.js` — battle participant/model integration.
- `runtime/yoma/YOMA_MANIFESTATION_AUTHORITY.js` — manifestation lifecycle.
- `runtime/yoma/Yoma.md` — Yōma design and lore documentation.
- `runtime/charm-yoma/CHARM_YOMA_PROFILE.js` — Charm Yōma definitions.
- `runtime/charm-yoma/CHARM_YOMA_AUTHORITY.js` — Charm Yōma authority.
- `runtime/charm-yoma/CHARM_YOMA_PARTICIPANT_ADAPTER.js` — participant integration.
- `runtime/charm-yoma/CharmYomas.md` — Charm Yōma documentation.

## Generation documentation

- `docs/CREATURE_GENERATION_PIPELINE.md` — dossier-to-skeleton/anatomy/material/GLB pipeline specification.
- `docs/GENERATION_SERVICE_README.md` — local generation service setup and API reference.

## Source provenance

All copies are snapshots from `ACTOR/combat-creature-generator-v2`, cloned from `Performance/garbage-collection` at commit `8dcdbdb88a21c7cb2281326057c79cda99ec71a7`.

Original source files remain at their original paths. These copies do not auto-sync. When updating this library, compare each copy with its source and refresh deliberately.

## Authority boundary

- Treat the original `YOMA_ROSTER.js` as the gameplay identity/stat source of truth until a deliberate migration is designed.
- The copied procedural Yōma builder is not a replacement for the authoring-time creature pipeline.
- The generation service produces authoring assets; runtime combat continues to use existing runtime authorities.
- Editing these copies alone does not change the live game. Integrate approved outputs explicitly.

## Copy manifest

| Consolidated copy | Original source |
|---|---|
| `runtime/yoma/YOMA_BATTLE_ADAPTER.js` | `Authorities/07_GAMEPLAY/COMBAT/Yoma/YOMA_BATTLE_ADAPTER.js` |
| `runtime/yoma/YOMA_ENCOUNTER_AUTHORITY.js` | `Authorities/07_GAMEPLAY/COMBAT/Yoma/YOMA_ENCOUNTER_AUTHORITY.js` |
| `runtime/yoma/YOMA_GENERATOR.js` | `Authorities/07_GAMEPLAY/COMBAT/Yoma/YOMA_GENERATOR.js` |
| `runtime/yoma/YOMA_INSTANCE_AUTHORITY.js` | `Authorities/07_GAMEPLAY/COMBAT/Yoma/YOMA_INSTANCE_AUTHORITY.js` |
| `runtime/yoma/YOMA_MANIFESTATION_AUTHORITY.js` | `Authorities/07_GAMEPLAY/COMBAT/Yoma/YOMA_MANIFESTATION_AUTHORITY.js` |
| `runtime/yoma/YOMA_ROSTER.js` | `Authorities/07_GAMEPLAY/COMBAT/Yoma/YOMA_ROSTER.js` |
| `runtime/yoma/Yoma.md` | `Authorities/07_GAMEPLAY/COMBAT/Yoma/Yoma.md` |
| `runtime/charm-yoma/CHARM_YOMA_AUTHORITY.js` | `Authorities/07_GAMEPLAY/COMBAT/Companions/Charms/CHARM_YOMA_AUTHORITY.js` |
| `runtime/charm-yoma/CHARM_YOMA_PARTICIPANT_ADAPTER.js` | `Authorities/07_GAMEPLAY/COMBAT/Companions/Charms/CHARM_YOMA_PARTICIPANT_ADAPTER.js` |
| `runtime/charm-yoma/CHARM_YOMA_PROFILE.js` | `Authorities/07_GAMEPLAY/COMBAT/Companions/Charms/CHARM_YOMA_PROFILE.js` |
| `runtime/charm-yoma/CharmYomas.md` | `Authorities/07_GAMEPLAY/COMBAT/Companions/Charms/CharmYomas.md` |
| `docs/CREATURE_GENERATION_PIPELINE.md` | `Authorities/10_GENERATION/CREATURE_GENERATION_PIPELINE.md` |
| `docs/GENERATION_SERVICE_README.md` | `Authorities/10_GENERATION/SERVICE/README.md` |
