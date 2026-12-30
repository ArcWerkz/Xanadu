# Xanadu Character Builder — Dossier

**Status:** Testable authoring prototype  
**Branch:** `Data/Hero`  
**Tool:** `Authorities/07_GAMEPLAY/CHARACTER_BUILDER.html`  
**Data contract:** `Authorities/07_GAMEPLAY/CHARACTER_CARD_SCHEMA.mjs`  
**Card schema:** `xanadu.character-card`  
**Schema version:** 0.2.0  
**Package extension:** `.xchar`

## Purpose and boundaries

The Character Builder authors a character card with three sections:

1. **Lore** — narrative identity, name, title, summary, biography, and traits.
2. **Identity / Build** — registered Player class, selected canonical class skills, numeric starting stats, optional resource overrides, equipment references, and Companion assignment.
3. **Presentation / Art** — embedded portrait and card presentation metadata.

A Character Card is authored identity and build data. It is not the live Player, a second Gameplay State record, a new gameplay authority, or a runtime-installed character. The prototype does not mutate gameplay state or register classes, skills, effects, items, or Companions.

## Data contract 0.2.0

The schema module owns the prototype's data contract and validation.

- `lore` contains name, title, summary, biography, and a string array of traits.
- `identityClassBuild.classId` is one of the six canonical Player class IDs.
- `identityClassBuild.skills` contains canonical Skill Pool IDs, their owning class / Discipline / combat-action source, and optional descriptive notes. Brawler's Pummel remains a Player Action Command and is displayed separately; it is not selectable as a class-sourced skill.
- `identityClassBuild.starting.level` is an integer.
- `identityClassBuild.starting.stats` stores numeric base WIT, SOUL, HUMANITY, and MIGHT. These are not effective stats and do not include equipment bonuses.
- `identityClassBuild.starting.resources.hp/mp` are optional explicit overrides. Null means the game must supply its own starting default; the builder does not invent class-specific defaults.
- `identityClassBuild.starting.equipment` stores item ID / quantity references. The current branch does not expose a canonical item catalogue lookup to this builder, so the prototype validates reference shape and quantity, not whether an item ID resolves.
- `identityClassBuild.companion` is disabled, a canonical profile reference, or a custom definition draft. Canonical Dog and Hunter's Hound are restricted to their owning classes. A custom draft is descriptive and is not compiled into executable Companion mechanics.
- `presentationArt` stores portrait data URL, focal position, accent, and notes.
- `compiler.runtimeReady` remains false. The package is an authoring source, not a runtime installation.

Unknown schema versions are rejected rather than silently reinterpreted. No migration from 0.1.0 is currently provided; export or retain the older source separately before attempting to use it with this prototype.

## Canonical catalogues and authority boundaries

The schema catalogue is a read-only authoring snapshot of:

- `PLAYER_CLASS_COMBAT_AUTHORITY.js` **1.4.11** — six registered Player classes, class ability and Discipline eligibility.
- `SKILL_POOL.js` **1.3.20** — canonical skill IDs and names.
- `SKILL_LEDGER.js` **1.0.51** — mechanical rule ownership remains outside the builder.
- `GAME_STATE_AUTHORITY.js` **1.5.16** — Player base stats and the existing separation of base and effective values.

The shared Skill Pool defines canonical identity and classification; it does not grant actor eligibility or define effects, costs, or execution. The builder therefore validates a skill reference against the selected class catalogue but does not treat a selected skill as an executable grant. Gameplay authorities remain responsible for runtime eligibility and behavior.

The prototype Companion catalogue contains only the established Dog / Dosa and Hunter's Hound / Hunter associations. It does not attempt to model generated Soul Etcher homunculi as starting Companions.

## Validation

The schema validator checks:

- supported schema ID and exact schema version;
- required character ID and name;
- typed lore fields;
- one of the six canonical Player classes;
- unique, canonical, class-eligible skill references and matching source ownership;
- starting level, four finite non-negative base stats, and optional non-negative HP / MP overrides;
- equipment reference shape, unique IDs, and positive integer quantities;
- canonical Companion profile ownership or custom-draft structure;
- portrait value type and six-digit accent color.

The validator does not resolve equipment IDs against an item registry, compile skill effects, verify external portrait assets, or establish runtime compatibility.

## Source and package formats

- **Editable source:** JSON, schema `xanadu.character-card`, version `0.2.0`.
- **Compiled package:** gzip-compressed JSON with the `.xchar` extension.
- **Import:** accepts editable JSON and gzip `.xchar` / `.gz` files for schema 0.2.0.
- **Export:** validated readable JSON or gzip package.
- **Portrait:** embedded as a data URL in the source and package; image input is limited to 8 MB by the UI.

The `.xchar` file remains a gzip container, not a bespoke binary schema.

## Prototype use

Open `Authorities/07_GAMEPLAY/CHARACTER_BUILDER.html` from the published GitHub Pages site or serve the repository over HTTP. Because the page imports `CHARACTER_CARD_SCHEMA.mjs` as an ES module, opening it directly as a local `file://` URL may be blocked by browser module security.

1. Enter a character name and lore.
2. Select a canonical Player class.
3. Add class-eligible skills from the filtered list.
4. Set numeric starting stats and optional HP / MP overrides.
5. Add equipment ID references if needed.
6. Assign the class-compatible canonical Companion or create a descriptive custom Companion draft.
7. Validate, then export JSON or compile `.xchar`.
8. Import the exported file to test round-trip editing.

## Verification and current limits

- Node regression tests are in `CHARACTER_CARD_SCHEMA.test.mjs`.
- The browser UI is a standalone ES-module page and does not require changes to the root `index.html`.
- No Character Select loader or runtime installation path exists in this prototype.
- No item registry picker / resolution, custom class registration, gameplay-effect compiler, Companion definition compiler, package migration, or external art pipeline exists.
- No live gameplay state is changed by this tool.
- GitHub Actions workflow `.github/workflows/character-card-prototype-tests.yml` run **7** passed the schema syntax checks, all **9** Node schema regression tests, and the Chromium browser test covering class selection, validation, JSON export, gzip package compilation, and package import round-trip. Live Character Select / gameplay integration remains unimplemented and unverified.

## Version history

### 0.2.0 — Structured prototype
- Replaced free-text class identity with the six registered Player classes.
- Added canonical class-eligible skill references with source ownership and notes.
- Replaced free-text stats with numeric WIT, SOUL, HUMANITY, and MIGHT base values.
- Structured starting resource overrides and equipment ID / quantity references.
- Added class-bound canonical Dog / Hunter's Hound references and non-executable custom Companion drafts.
- Added shared schema module, strict validation, JSON / gzip package handling, and regression tests.
- Retained runtime readiness as false; no gameplay authority or Character Select integration is claimed.

### 0.1.0 — First authoring draft
- Added three-section Character Builder.
- Added custom/canonical class identity fields, verb+noun skill composition, starting configuration, and optional Companion details.
- Added card preview, structural validation, JSON source export/import, and gzip package export/import.

## Class and Creature Authoring extension — catalogue schema 1.0.0

The Character Builder remains the character-card editor. Its header links to the companion tool:

- `Authorities/07_GAMEPLAY/CLASS_CREATURE_AUTHORING.html` — custom class and shared creature catalogue editor.
- `Authorities/07_GAMEPLAY/AUTHORING_CATALOGUE_SCHEMA.mjs` — catalogue definitions and validation.
- `Authorities/07_GAMEPLAY/AUTHORING_CATALOGUE_SCHEMA.test.mjs` — catalogue regression tests.
- `Authorities/07_GAMEPLAY/CLASS_CREATURE_AUTHORING.browser.test.mjs` — browser workflow test.

### Shared Animal & Creature Catalogue

The catalogue schema is `xanadu.authoring-catalogue`, version `1.0.0`. It contains one `creatures` collection. Each record has a unique ID, display name, kind (`animal` or `creature`), description, descriptive world-role tags, and a Boolean `companionEligible` property. An animal can therefore be used as world wildlife, an enemy, a mount, or a Companion candidate without creating separate species records.

The initial reference catalogue includes Dog, Cat, Wolf, Fox, Deer, Horse, Bear, Boar, Raven, Owl, Snake, Rabbit, and a broad Yōma category entry. These are authoring catalogue seeds only; no new runtime actors, creature stats, AI, encounters, models, or Companion mechanics are asserted. Creators can add, edit, remove, import, and export entries. Removing a creature also clears its references from custom class Companion-species lists in the current session.

### Custom class definitions

Custom class records contain a unique ID, name, description, canonical Skill Pool ID references for class abilities and combat actions, Discipline definitions with canonical Skill Pool ID references, optional Companion-eligible species IDs, and `runtimeReady:false`.

The validator checks IDs, duplicate records, known canonical skill references, Discipline structure, and that Companion species references resolve to catalogue entries marked eligible. The authoring UI supports add, edit, remove, import, and export of the shared catalogue. Custom classes are not registered with Player Class Combat and do not define executable effects, costs, progression, or actor routing.

### Character integration boundary

Existing character cards continue to author character identity, starting build, and canonical class selection. The new tool authors custom class definitions separately. Automatic binding of a custom class definition into a Character Card, Character Select, or gameplay runtime is not implemented. The two tools are linked for navigation, but exports remain authoring sources pending an explicit integration design.

### Verification

The CI workflow now runs both schema suites and both Chromium browser suites. The added browser test covers creating a custom creature, creating a custom class with canonical skill references and an eligible Companion species, exporting the catalogue, and importing it again. The new catalogue schema is separate from Character Card schema 0.2.0; no existing `.xchar` schema version was silently changed.

### Extension history

- **Catalogue 1.0.0:** introduced shared animal/creature records, Companion eligibility, custom class definition drafts, validation, import/export, UI, and regression/browser tests.
