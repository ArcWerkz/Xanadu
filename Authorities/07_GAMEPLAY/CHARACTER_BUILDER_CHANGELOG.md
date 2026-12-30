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
