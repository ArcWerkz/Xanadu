# Class / Skill Authoring System — Data Audit and Vocabulary Model

**Branch:** `Data/Hero`  
**Status:** Phase 1 — canonical vocabulary index  
**Vocabulary module:** `Authorities/07_GAMEPLAY/AUTHORING_VOCABULARY.mjs`

## Why this phase exists

XANADU already has a substantial combat vocabulary, but its authoring interfaces expose only fragments of it. This phase indexes the existing authorities before replacing the fragmented controls. It does not create a parallel skill registry or claim that every registered rule is executable.

## Current character and combat structure

The current registered Player class set is:

| Class | Class abilities / actions | Disciplines |
|---|---|---|
| Dosa | Lantern, Mirror | Occultism; Purification |
| Mercenary | Shoot, Conditional Grenade | Combat Stim; Bullet Arts |
| Hunter | Mark, Shot Correction, Shoot, Poach | Hound; Hunt |
| Brawler | Pummel, Stinger, Athletics | Stance |
| Gambler | Shoot, Coin Toss, Take Cover | Miser; 12 Chambers |
| Soul Etcher | Shoot, Absorb, Point, Detonate | Homunculus Arts; Body Horror |

This is not the entire actor ecosystem. Shared Player actions (Inspect, Guard, Call / Dismiss), Dog's companion actions, Hunter's Hound, Charm Yōma, hostile Yōma, spellbook skills, and conditions have distinct ownership and execution contexts. The builder must not accidentally turn these into Player class abilities.

## Existing authorities and their responsibilities

- **SKILL_POOL.js** owns canonical skill IDs, names, and broad identity categories. It explicitly does not own effects, resource costs, or execution.
- **SKILL_LEDGER.js** owns declarative costs, targets, effects, duration clocks, activation conditions, restrictions, and class/discipline ownership.
- **PLAYER_CLASS_COMBAT_AUTHORITY.js** owns the active Player class's ability, combat-action, and discipline access checks, including a separate executable allowlist.
- **SKILL_EXECUTION_AUTHORITY.js** validates and routes a subset of existing skill behaviors through legacy skill-specific resolution paths.
- **SPELLBOOK_CATALOGUE.js** maps spellbooks to spells and conditions; it is not the effect authority.
- **AUTHORING_CATALOGUE_SCHEMA.mjs** supports creature and custom-class drafts, but its custom skill definitions are currently identity records rather than full behavior packages.
- **SKILL_CHIP_DATABASE.html** is a separate local IndexedDB/XML workspace. Its simple target/effect fields do not represent the complete Skill Ledger vocabulary and it is not the canonical runtime authority.
- **CHARACTER_CARD_SCHEMA.mjs** contains a second static snapshot of class and skill identity for Character Card validation.

## Confirmed structural problems

1. **Repeated class catalogues.** Class membership is represented in the Skill Ledger hierarchy, Player Class Combat Authority, Character Card schema, and authoring catalogue. They can drift. The new vocabulary module derives the authoring view from the live Skill Pool and Skill Ledger instead of adding another editable copy.
2. **Identity is mistaken for behavior.** A Skill Pool record means a skill ID exists. A Ledger record means declarative rules exist. Neither alone proves a supported runtime handler exists.
3. **Legacy executor coupling.** The current Skill Execution Authority contains skill-specific routing and special-case behavior. The rework dossier already identifies the need for compiled behavior packages and handler dispatch, while retaining legacy paths until parity is proven.
4. **Trigger, activation criteria, applied conditions, and condition effects are conflated.** These need separate editors and separate validation rules.
5. **Authoring responsibilities are split.** Class authoring, Skill Chip XML, Skill Pool identity, Skill Ledger mechanics, spellbook mapping, and condition data are edited in different places with inconsistent option sets.
6. **The custom class model is too shallow.** It can reference skills and disciplines, but does not yet author a complete class card with progression, unlock rules, passive behavior, action groups, or validated behavior dependencies.
7. **Runtime readiness is not a single boolean.** Identity registration, rule completeness, successful compilation, and handler availability must be shown separately.

## Vocabulary index

`AUTHORING_VOCABULARY.mjs` joins the current authorities at read time and exposes:

- Player classes, class abilities, combat actions, passive effects, and disciplines.
- Canonical Skill Pool entries joined to their Skill Ledger rules.
- Owner and class-membership references.
- Rule completeness status, targets, costs, and effect type.
- Condition records as a distinct subset.
- Observed target types, resource keys, duration clocks, effect types, and trigger-related declarations.
- The initial instruction-handler families documented by `Skill_Rework_plans.md`, explicitly marked as requiring runtime handler audit.

The observed lists are evidence of vocabulary already present in the code. They are not automatically safe options for every new skill. Contextual filtering belongs in the wizard and compiler validation.

## Required authoring model

The guided suite should have a shared project context and two primary wizards:

### Skill / behavior wizard

1. Identity and ownership — canonical ID, display name, category, owning class/discipline/actor scope.
2. Intent — active ability, passive, reaction, condition, autonomous action, spell, summon, or utility.
3. Activation — manual availability criteria, resource and state prerequisites.
4. Trigger graph — source event, direction, target behavior, criteria, repeat policy, and cycle safety.
5. Targeting — actor sides, target cardinality, eligibility, and target filters.
6. Costs and timing — resources, commit point, cooldown, and the actual game duration clock.
7. Effects — one or more ordered instructions with typed parameters and failure behavior.
8. Conditions — applied condition references, stacking/replacement policy, duration clock, tick behavior, and removal rules.
9. Preview and validation — readable behavior summary, dependency resolution, warnings, and unsupported mechanics.
10. Save / compile / publish — distinguish draft, valid authoring record, compiled package, and runtime-supported status.

### Class wizard

1. Class identity and fantasy / role.
2. Class action groups and shared actions.
3. Disciplines and their skill collections.
4. Passive and reactive behavior references.
5. Stat and resource profile.
6. Unlock / progression / availability rules.
7. Compatibility and actor restrictions.
8. Character preview and class summary.
9. Validation and registration.

A Hero card should select a class and reference its authoritative class definition rather than duplicating the class's skills and discipline data.

## Non-negotiable constraints

- Preserve canonical IDs and existing runtime behavior during migration.
- Never label a rule executable just because it exists in the Skill Pool or Ledger.
- Never invent duration clocks; use the clocks already owned by Turn / Battle authorities.
- Never allow arbitrary strings to masquerade as effect handlers.
- Validate all trigger graph endpoints and detect direct/indirect cycles.
- Keep Player, Companion, hostile Yōma, and general actor ownership distinct.
- Keep existing legacy handlers in place until each migrated behavior passes parity tests.
- The wizard must show context-specific options and explain why an option is unavailable, rather than presenting one global list.

## Next implementation phase

Use this index to build the actual Class / Skill Workshop as a working authoring environment, not a launcher page. The wizard should keep a persistent editable draft, expose one coherent step flow, provide a live behavior summary, and save through the existing repository-backed authoring workflow. The first implementation should focus on complete class and skill cards while preserving existing runtime authorities; trigger graph compilation and new handler execution follow only after their contracts and tests are defined.
