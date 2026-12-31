# Character Builder Changelog

## 0.1.0 — 2026-12-29
- Created first standalone Character Builder draft at `Authorities/07_GAMEPLAY/CHARACTER_BUILDER.html`.
- Implemented Lore, Identity / Class Build, and Presentation / Art sections.
- Added custom/canonical class identity, composed verb+noun skill records, starting configuration, and optional Companion configuration.
- Added card preview, structural validation, editable JSON export/import, and gzip-compressed `.xchar` export/import.
- Documented the card schema and current runtime integration limits in `CHARACTER_BUILDER_DOSSIER.md`.
- Static source review only; browser and runtime verification remain outstanding.
- Corrected generated class-ID behavior so it continues tracking class-name edits until the identifier is manually changed.

## 0.2.0 — 2026-12-29
- Reworked the existing Character Builder around a versioned structured character-card contract.
- Kept Brawler Pummel on the Player Action Command route rather than granting it as a class-sourced skill.
- Added canonical Player class selection and class-filtered Skill Pool references with source ownership.
- Replaced free-text starting stats with numeric base WIT, SOUL, HUMANITY, and MIGHT fields; separated optional HP / MP overrides.
- Added structured equipment ID / quantity references and class-bound canonical Companion references.
- Added descriptive custom Companion drafts without executable mechanics.
- Added strict schema validation, JSON and gzip `.xchar` import/export, and schema regression tests.
- Added `CHARACTER_CARD_SCHEMA.mjs` and `CHARACTER_CARD_SCHEMA.test.mjs`.
- Added a dedicated Data/Hero CI workflow; run **7** passed all 9 schema tests and the Chromium JSON / gzip .xchar round-trip test.
- Runtime integration remains unimplemented; `runtimeReady` remains false.

## 0.3.0 — 2026-12-29
- Added a linked Class & Creature Authoring tool alongside the existing Character Builder.
- Added shared Animal & Creature Catalogue schema 1.0.0 with initial animal and Yōma category records, world-role tags, and Companion eligibility.
- Added custom class definition authoring with canonical Skill Pool references, Disciplines, and Companion-eligible species references.
- Added catalogue add/edit/remove, validation, JSON import/export, and authoring-only runtime boundary.
- Added catalogue schema regression tests and Chromium browser workflow coverage.
- Kept custom class definitions separate from registered Player classes; Character Card schema remains 0.2.0 and no gameplay authority or runtime registration was changed.


## Movement Card 1.0.0 — 2026-12-31
- Added the independent `xanadu.character-movement` 1.0.0 authoring contract in `MOVEMENT_CARD_SCHEMA.mjs`.
- Added versioned references to authored movement assets, rig / joint-map compatibility, and named base movement profiles.
- Added source validation for clean version 4 `xanadu.movedata.character` exports and version 4 runtime movement caches.
- Explicitly rejects gameplay procedural modifier definitions, activation metadata, and preview state at any nesting level.
- Added schema regression tests and included them in the Data/Hero authoring CI workflow.
- Kept the existing Character Identity Card schema unchanged. Composite Character Profile, `.xmove` package serialization, authoring UI, and Performance consumption remain future work.
