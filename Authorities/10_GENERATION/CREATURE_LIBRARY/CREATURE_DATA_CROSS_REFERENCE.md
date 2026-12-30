# Creature Data Cross-Reference

This index separates creature knowledge into three linked domains. It is an organizing layer, not a new gameplay authority.

## The three domains

### 1. Lore — what the creature is in the world

Lore contains identity, folklore, narrative role, personality, ecology, visual motifs, behavior as described in-world, and unresolved fictional details.

Primary source material:
- `runtime/yoma/Yoma.md` — enemy Yōma dossier, Talkers, Hound context, world behavior and creature lore.
- `runtime/charm-yoma/CharmYomas.md` — summoned Charm Yōma identities, roles and known characterization gaps.
- `runtime/dog/Dog.md` — Dog's identity, relationship to the Player, forms and Partner framing.
- `runtime/yoma/Yoma.md` — Hound's Yōma identity and its defining act of protecting a child.

Lore is descriptive. It does not itself authorize a stat, chance, skill, trigger, or runtime effect.

### 2. Logic — what the game does

Logic contains canonical identities used by the game, stats, categories, skill assignments, action rules, encounter selection, participant lifecycle, persistence, and implemented effects.

Primary source material:
- `runtime/yoma/YOMA_ROSTER.js` — enemy Yōma gameplay roster.
- `runtime/yoma/YOMA_ENCOUNTER_AUTHORITY.js` — ordinary encounter selection.
- `runtime/yoma/YOMA_MANIFESTATION_AUTHORITY.js` — map-authored manifestations.
- `runtime/yoma/YOMA_INSTANCE_AUTHORITY.js` — world instance lifecycle.
- `runtime/yoma/YOMA_BATTLE_ADAPTER.js` — battle participant integration.
- `runtime/charm-yoma/CHARM_YOMA_PROFILE.js` — Charm summon profiles, stats and effect declarations.
- `runtime/charm-yoma/CHARM_YOMA_AUTHORITY.js` and `CHARM_YOMA_PARTICIPANT_ADAPTER.js` — Charm summon behavior and battle integration.
- `runtime/dog/DOG_COMBAT_AUTHORITY.js` — Dog's combat skill access and lifecycle.

When documentation and runtime disagree, record the discrepancy. Do not silently change runtime behavior to match prose. The relevant runtime authority and its tests determine what is currently implemented; design intent still requires explicit confirmation where unresolved.

### 3. Procedural — how a creature is built as an asset

Procedural data contains generation constraints and outputs: dossier inputs, skeletons, anatomy, geometry, UVs, materials, texture maps, transfer/baking, GLB export and visual inspection.

Primary source material:
- `docs/CREATURE_GENERATION_PIPELINE.md` — authoring pipeline and generation stages.
- `docs/GENERATION_SERVICE_README.md` — service/API setup.
- `runtime/yoma/YOMA_GENERATOR.js` — existing hand-authored procedural Three.js Yōma model builders and cache. This is an existing runtime visual implementation, not the new general-purpose dossier-to-creature pipeline.

Procedural appearance may be informed by lore, but it must not invent or mutate combat logic. Logic can impose visual constraints (for example, physical size or silhouette requirements), but the generator should not become the authority for gameplay stats.

## Cross-reference matrix

| Creature set | Lore | Logic | Procedural |
|---|---|---|---|
| Enemy Yōma | `runtime/yoma/Yoma.md` and `runtime/yoma/YOMA_ROSTER.js` descriptions | `runtime/yoma/YOMA_ROSTER.js`; encounter, manifestation, instance and battle authorities | `runtime/yoma/YOMA_GENERATOR.js`; see [Enemy Yōma — 1:1:1 Parity Register](ENEMY_YOMA_PARITY.md) for identity-by-identity coverage |
| Charm Yōma | `runtime/charm-yoma/CharmYomas.md` | `CHARM_YOMA_PROFILE.js`; Charm authority and participant adapter | Generation pipeline docs; individual visual specifications still need to be authored |
| **Partners (shared classification)** | Dog: `runtime/dog/Dog.md` — a loyal girl stricken with Lycanthropy. Hound: `runtime/yoma/Yoma.md` — a Yōma who risked his life to save a child and nearly died. | Dog: `runtime/dog/DOG_COMBAT_AUTHORITY.js`. Hound: its own Yōma/companion gameplay rules in the source authorities. Keep their mechanics and identities distinct. | Generation pipeline docs provide the shared authoring route; Dog- and Hound-specific visual specifications still need to be authored. |
| Talkers (Nurikabe, Yamauba/Old Hag) | `runtime/yoma/Yoma.md` | Map-authored Talker behavior described in dossier; do not treat as ordinary combat roster entries | No dedicated Talker procedural specification identified in this inventory |

## Known boundaries and discrepancies to preserve

- **Partners — Dog and Hound:** classify them together as **Partners**, not as ordinary Companions or Disciplines. “Partner” describes their exceptional relationship/role in the world; it does not imply they are the same kind of being or share one gameplay profile. Dog is a loyal girl stricken with Lycanthropy. Hound is a Yōma who risked his life to save a child and nearly died for it. Preserve their distinct identities, origins, forms, control models and mechanics.
- **Enemy Yōma vs Charm Yōma:** Charm summons are a separate catalogue and use their own profile/authority. Shared species terminology does not make the two rosters interchangeable.
- **Talkers:** Nurikabe and Yamauba are Talkers, not ordinary combat enemies. Their combat stats/category remain unspecified where the dossier says so.
- **Unspecified Charm profiles:** Prodigy Child, Sad Flute, Cursed Pot and Spectre have no assigned physical size in the current dossier/profile; do not invent derived stats or procedural scale from missing values.
- **Dissonance scope:** source descriptions have historically differed on whether the effect applies only to summoned Charm Yōma or all friendly Yōma Companions. Keep this as a tracked discrepancy unless the owning design is explicitly resolved.
- **Procedural authority:** the new generation pipeline is authoring-time. Existing Yōma runtime model builders remain separate until approved generated assets are deliberately integrated.
- **Lore-to-model mapping:** no complete per-creature visual brief/semantic anatomy mapping has been verified for every roster entry. That mapping is a follow-on curation task, not something to infer from combat stats alone.

## Record format for future cross-referencing

Each creature should eventually have one stable creature ID and three separately maintained records. Partners share a classification/grouping, but Dog and Hound retain separate creature IDs and records:

- **Lore record:** name/aliases, source tradition, narrative role, temperament, habitat, silhouette cues, motifs, explicit unknowns.
- **Logic record:** canonical ID, category, size, stats, skills/effects, triggers, lifecycle, runtime authority and tests.
- **Procedural record:** source lore record, target silhouette, skeleton schema, anatomy parts, proportions, material regions, texture channels/resolutions, UV/transfer rules, export target and validation status.

Use the stable creature ID to link the three records. Never use a display name alone as the join key, and never copy a value from one domain into another without recording its source and meaning.
