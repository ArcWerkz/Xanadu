# Xanadu Character Builder — Dossier

**Status:** First draft  
**Branch:** Data/Hero  
**Tool:** `Authorities/07_GAMEPLAY/CHARACTER_BUILDER.html`  
**Card schema:** `xanadu.character-card`  
**Schema version:** 0.1.0  
**Package extension:** `.xchar`

## Purpose

The Character Builder authors a self-contained character card in three major sections:

1. **Lore** — narrative identity, name, title, short description, biography, and traits.
2. **Identity / Class Build** — custom or canonical class identity, composed skills, starting configuration, and starting Companion configuration.
3. **Presentation / Art** — portrait artwork and card presentation metadata.

The builder is an authoring tool. It does not replace live gameplay state, class authorities, skill execution, Companion authorities, or Character Select.

## Skill construction

A skill draft is composed from a selected gameplay verb and noun/concept, with optional display name, category, notes, threshold, and cost. The initial vocabulary is a small starter set for authoring interaction; it is not yet a complete or authoritative machine-readable extraction of `GLOSSARY.md`.

The user-confirmed glossary example **Weakened** is represented with the definition: current HP at or below 50% of maximum HP. This is stored as a glossary reference on the skill draft. Other vocabulary entries remain provisional until mapped to canonical glossary entries and runtime effect definitions.

A composed skill is descriptive data only. A verb+noun pair does not automatically create an executable gameplay effect. Runtime execution requires an explicit mapping to supported gameplay authorities and registered effect handlers.

## Companion configuration

The card can optionally define a starting Companion record with source, name, type, role, starting HP/MP, abilities, and special behavior notes. The first draft does not create or mutate canonical Companion profiles. Existing canonical companions should be referenced rather than duplicated when the card is connected to runtime systems.

## Source and compiled formats

- **Editable source:** JSON, schema `xanadu.character-card`, version `0.1.0`.
- **Compiled package:** gzip-compressed JSON with the `.xchar` extension.
- **Import:** accepts editable JSON and gzip `.xchar` packages.
- **Validation:** checks required character/class identity, skill structure/unique identifiers, companion naming when enabled, and starting level.
- **Art:** portrait is embedded as a data URL in the editable JSON and therefore also in the compressed package.

The `.xchar` file is a gzip container, not a bespoke binary schema. This keeps the first package directly inspectable after decompression and avoids introducing a custom decoder before the data contract is settled.

## Current limits

- No runtime Character Select loader integration.
- No registration of custom classes or skills into gameplay authorities.
- No gameplay-effect compiler; skill definitions remain descriptive.
- Starter verb/noun options are provisional, not a complete glossary catalogue.
- No canonical companion picker populated from live profile registries.
- No art asset pipeline or external asset-reference packaging; portrait data is embedded.
- No browser automation or live game verification has been performed.

## Verification

- Source structure reviewed against current Player class, Skill Execution, Companion, and glossary documentation.
- Tool provides section navigation, card preview, skill composition/removal, companion configuration, source import/export, structural validation, and gzip package export/import.
- Static source inspection only. Browser interaction, file round-trip, and runtime compatibility remain unverified.

## Version history

### 0.1.0 — First authoring draft
- Added three-section Character Builder.
- Added custom/canonical class identity fields, verb+noun skill composition, starting configuration, and optional Companion details.
- Added card preview, structural validation, JSON source export/import, and gzip `.xchar` package export/import.
