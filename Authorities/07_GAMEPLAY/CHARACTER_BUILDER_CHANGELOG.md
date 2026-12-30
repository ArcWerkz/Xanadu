# Character Builder Changelog

## 0.1.0 — 2026-12-29
- Created first standalone Character Builder draft at `Authorities/07_GAMEPLAY/CHARACTER_BUILDER.html`.
- Implemented Lore, Identity / Class Build, and Presentation / Art sections.
- Added custom/canonical class identity, composed verb+noun skill records, starting configuration, and optional Companion configuration.
- Added card preview, structural validation, editable JSON export/import, and gzip-compressed `.xchar` export/import.
- Documented the card schema and current runtime integration limits in `CHARACTER_BUILDER_DOSSIER.md`.
- Static source review only; browser and runtime verification remain outstanding.
- Corrected generated class-ID behavior so it continues tracking class-name edits until the identifier is manually changed.
