# Skill Rework Plans

**Project:** XANADU  
**Target branch:** `Data/Hero`  
**Document status:** Design dossier / implementation plan  
**Scope:** Skill, condition, class-scoped legacy references, behavior packages, compilation, runtime execution, and authoring/publishing integration.

---

## 1. Executive direction

A skill must become a recognized, packaged game behavior—not merely a name in a registry and a declarative record in a ledger.

The intended pipeline is:

```text
Authoring Cards
    │
    ▼
Class / Skill / Condition Reference Resolution
    │
    ▼
Behavior Compiler
    │
    ├── validation errors
    ├── dependency report
    └── normalized behavior package
             │
             ▼
      Compiled Behavior Registry
             │
             ▼
      Skill Execution Authority
             │
             ▼
      Existing authoritative game-state authorities
```

The card is the authoring and composition surface. The compiler turns its authored data and explicitly selected references into a validated package. The runtime resolves that package and interprets its approved instructions through game-owned handlers.

**A ledger entry alone must not be mistaken for an executable skill.** A skill becomes runtime-eligible only when its package compiles successfully and every required instruction has a supported runtime handler.

This document is a plan, not a claim that the compiler or package runtime already exists. The schema and APIs below are proposed contracts to implement and test.

## 2. Current implementation baseline

The following observations were verified against the `Data/Hero` branch while preparing this dossier.

### 2.1 `SKILL_POOL.js`

Current role:

- Owns canonical skill identity and category.
- Provides lookup and registration functions such as `getSkill`, `getAllSkills`, `getSkillsByCategory`, and `registerSkill`.
- Explicitly separates identity from costs and effects.
- Its shared-pool compatibility helpers do not grant actor eligibility.

Rework implication:

- Keep the Pool as the canonical identity authority.
- Do not turn it into an effect executor.
- Compiled package identity should refer back to the canonical Pool ID.
- Avoid creating a second competing source of truth for skill names or IDs.

### 2.2 `SKILL_LEDGER.js`

Current role:

- Stores declarative rules: ownership/classification, costs, targets, effects, durations, activation requirements, and restrictions.
- Exposes lookups such as `getSkillRules`, `getAllSkillRules`, and `validateSkillRule`.
- Reports `executionEnabled: false` in its module status.
- Explicitly states that it does not execute skills or mutate game state.

The ledger already distinguishes fully specified entries from incomplete entries using `rulesStatus`, including `effect_undefined`.

Rework implication:

- Preserve the Ledger as authored rule data and source material.
- Add compilation metadata or a separate compilation report; do not quietly redefine the Ledger as executable.
- A rule can be complete as data while still awaiting compilation or a handler.

### 2.3 `SKILL_EXECUTION_AUTHORITY.js`

Current behavior:

- Resolves canonical skill identity through `getSkill(skillId)`.
- Resolves declarative rules through `getSkillRules(skillId)`.
- Rejects missing definitions.
- Uses a hardcoded `EXECUTABLE_SKILLS` set and a skill-ID `switch`.
- The current allowlist contains: `gnash`, `swipe`, `devour`, `pester`, `split`, `snipe`, `needle_rain`, `subsume`, `roar`, `reflex`, and `shield`.
- Other registered skills return `skill_execution_not_implemented`.
- Existing handlers operate through the combat, battle, and game-state authorities.

Rework implication:

- The allowlist and switch are the principal execution bottleneck.
- Replace skill-ID dispatch for newly compiled behaviors with package resolution and instruction-handler dispatch.
- Retain legacy handlers during migration. Do not remove them until equivalent package behavior is verified.
- Keep state mutation inside the existing authoritative state boundaries.

### 2.4 Character-authoring publisher

`publish-character-authoring.mjs` currently publishes canonical Pool entries and declarative Ledger entries. It deliberately assigns `rulesStatus: "effect_undefined"` to newly authored skills/conditions and documents that a matching handler is still needed before the result can execute.

Rework implication:

- Publishing and compiling are separate lifecycle steps.
- Publishing should register canonical authored data.
- Compilation should validate and produce the runtime package.
- A successful publish must never be reported as successful compilation or runtime readiness.

## 3. Core design principles

1. **One canonical identity.** The Pool owns the stable ID. The Ledger owns authored rules. The compiled registry owns compiled package artifacts, not duplicate editable definitions.
2. **Cards compose; packages execute.** Cards are editable assets and references. A compiled package is the normalized runtime representation.
3. **Declarative, constrained behavior.** Do not execute arbitrary JavaScript authored in a card. Packages contain data and references to approved handlers.
4. **Class-scoped legacy references.** A legacy selector is resolved against the selected class, not against an unrestricted global pool.
5. **Explicit provenance.** Imported legacy values remain identifiable as imported. They must not silently overwrite local values.
6. **Compile before runtime.** Invalid, stale, unresolved, or unsupported packages are not executable.
7. **Deterministic validation.** Given the same source data and compiler version, compilation should produce the same normalized package and diagnostics.
8. **No authority bypass.** Handlers must use the existing game authorities for battle state, participants, and persistent resources.
9. **Backward-compatible migration.** Existing skill handlers remain available while skills are migrated and regression-tested.
10. **Small combat vocabulary.** Combat is intentionally simple and uses low integer values. The package model should not introduce an unnecessary general-purpose scripting language.

## 4. Proposed asset and data model

### 4.1 Authoring asset types

The card system should support referenceable assets with clear ownership:

- **Class card:** class identity, class-owned abilities/actions, disciplines, conditions, and other class metadata.
- **Skill card:** canonical skill identity, authored costs, target, activation criteria, triggers, effects, and references.
- **Condition card:** canonical condition identity, application/removal rules, duration clock, effects, and trigger relationships.
- **Companion / Creature card:** actor identity and assigned skills/conditions; it may reference shared behavior packages.
- **Hero card:** selects the authoritative class card and obtains class-owned fields from it rather than requiring duplicate entry.

A card may open in a modal/inspector for editing, but the modal is a presentation of the asset. It must not create a second independent copy of the data.

### 4.2 Class scope

The selected class is the context for class-owned legacy references.

Conceptually:

```js
{
  classRef: "brawler",
  legacy: {
    enabled: true,
    skillRef: "pummel",
    conditionRef: "concussed"
  }
}
```

Resolution rules:

- `classRef` identifies one specific class asset.
- `skillRef` is selected from the focused class's skill/action collection.
- `conditionRef` is selected from the focused class's condition collection.
- Selecting a class loads its source data into a read-only compilation scope.
- Legacy Skill and Legacy Condition may both be selected on the same card.
- Legacy references are optional. Empty references remain empty; they must not be auto-filled.
- If legacy import is disabled, referenced legacy data is not included in the compiled behavior.
- If legacy import is enabled, the selected source data is imported into the package with provenance.
- A missing or moved source reference produces a compile diagnostic; it must not silently resolve to a similarly named global entry.

The source class/card remains authoritative. A reference stores identity and provenance, not a copied editable definition.

### 4.3 Local and imported properties

A skill card may contain local properties and imported legacy properties at the same time.

Each normalized property should retain its origin:

```js
{
  key: "cost.mp",
  value: 1,
  provenance: {
    source: "legacy",
    classRef: "brawler",
    assetRef: "pummel",
    sourceVersion: "..."
  }
}
```

Recommended merge policy:

- Preserve local and imported values as distinct authored inputs.
- Define an explicit merge policy per field where composition is meaningful.
- Do not silently replace a local value with a legacy value.
- If both sources define a single-valued field and no merge policy exists, report a conflict and fail compilation.
- For list-like fields, preserve stable order and deduplicate only by canonical identity.
- The inspector should make source/provenance visible so imported values are not mistaken for locally authored values.

## 5. Proposed compiled behavior package

The compiled package is a versioned, normalized object consumed by the runtime. The following is illustrative and must be formalized as a schema before implementation:

```js
{
  packageType: "xanadu.behavior",
  packageVersion: "1.0.0",
  compilerVersion: "1.0.0",
  packageId: "skill:brawler:pummel",
  revision: "content-hash-or-revision",
  kind: "skill",

  identity: {
    id: "pummel",
    name: "Pummel",
    category: "class"
  },

  source: {
    classRef: "brawler",
    skillRef: "pummel",
    ledgerRef: "pummel",
    poolRef: "pummel"
  },

  requirements: {
    actor: "player",
    target: "single_enemy"
  },

  costs: {
    hp: 0,
    mp: 0
  },

  activation: {
    criteria: [],
    criteriaJoin: "and"
  },

  triggers: [],

  instructions: [
    {
      handler: "damage",
      args: { amount: 1 },
      priority: 1
    }
  ],

  dependencies: [],

  compilation: {
    status: "valid",
    diagnostics: []
  }
}
```

Package rules:

- `packageType` distinguishes behavior packages from arbitrary data.
- `packageVersion` versions the package contract.
- `compilerVersion` records the compiler that generated it.
- `packageId` is stable and namespaced; it is not a replacement for the canonical skill ID.
- `revision` changes when relevant source inputs change.
- `source` records canonical Pool, Ledger, class, and referenced asset identities.
- `instructions` contain only approved handler IDs and validated arguments.
- `dependencies` record all referenced assets, handler contracts, and relevant source versions.
- Compilation diagnostics should be stored separately or in a non-runtime metadata section.
- The runtime should accept only a valid package with a supported package version and resolvable dependencies.

Do not place executable source strings, dynamic imports, or arbitrary function bodies in the package.

## 6. Compiler responsibilities

Create a dedicated behavior compiler rather than adding compilation concerns to the Pool or Ledger.

Suggested conceptual API:

```js
compileSkill({
  skillId,
  classRef,
  sourceCard,
  legacy: {
    enabled: true,
    skillRef: null,
    conditionRef: null
  }
});
```

Suggested result:

```js
{
  success: false,
  package: null,
  diagnostics: [
    {
      code: "LEGACY_SKILL_NOT_IN_CLASS",
      path: "legacy.skillRef",
      message: "The selected skill is not owned by the focused class."
    }
  ],
  dependencies: []
}
```

The compiler should perform these stages in order:

1. **Load identity:** resolve the skill's canonical Pool record.
2. **Load rules:** resolve the corresponding Ledger definition.
3. **Load class scope:** resolve the exact class card and its owned skill/condition collections.
4. **Resolve legacy refs:** resolve Legacy Skill and Legacy Condition within that class only.
5. **Import enabled data:** include only selected legacy data when the Use Legacy option is enabled.
6. **Merge authored values:** apply documented field-level merge rules and preserve provenance.
7. **Normalize:** standardize IDs, categories, targets, costs, duration units, activation criteria, trigger relationships, and instructions.
8. **Validate semantics:** ensure targets, costs, durations, conditions, actor requirements, and handler arguments are coherent.
9. **Resolve handlers:** ensure every instruction names a registered handler and passes that handler's argument schema.
10. **Resolve dependencies:** record referenced class/skill/condition assets and versions.
11. **Build package:** produce a deterministic immutable package.
12. **Return diagnostics:** never conceal unresolved references, conflicts, unsupported mechanics, or incomplete effects.

### 6.1 Compilation statuses

Use distinct statuses; do not collapse authoring completeness and runtime support into one boolean.

| Status | Meaning | Runtime allowed |
|---|---|---:|
| `draft` | Authored data is incomplete or not submitted for compilation | No |
| `invalid` | One or more blocking validation errors | No |
| `needs_handler` | Structure is valid, but an instruction has no registered runtime handler | No |
| `needs_dependency` | A referenced asset or version cannot be resolved | No |
| `valid` | Package passes validation and dependencies are resolved | Yes |
| `stale` | Source or compiler/handler dependency changed after compilation | No, until recompiled |

Warnings may coexist with `valid`; blocking errors may not.

### 6.2 Diagnostics

Diagnostics should be machine-readable and actionable:

- `code`: stable error/warning code.
- `severity`: error or warning.
- `path`: field path in the source card/package.
- `message`: concise explanation.
- `sourceRef`: optional source asset identity.
- `suggestion`: optional correction guidance.

Example codes:

- `SKILL_ID_NOT_IN_POOL`
- `SKILL_RULES_NOT_FOUND`
- `CLASS_REF_NOT_FOUND`
- `LEGACY_SKILL_NOT_IN_CLASS`
- `LEGACY_CONDITION_NOT_IN_CLASS`
- `LEGACY_IMPORT_DISABLED`
- `PROPERTY_SOURCE_CONFLICT`
- `UNKNOWN_HANDLER`
- `INVALID_HANDLER_ARGUMENT`
- `UNSUPPORTED_TARGET`
- `INVALID_DURATION_UNIT`
- `TRIGGER_TARGET_NOT_FOUND`
- `DEPENDENCY_VERSION_CHANGED`
- `EFFECT_UNDEFINED`

## 7. Runtime and handler model

### 7.1 Package execution

The execution authority should receive a canonical skill request, resolve the compiled package by identity/revision, validate actor eligibility and battle state, validate target and costs, and then interpret its instructions.

Conceptual runtime flow:

```text
executeSkill(actorId, skillId, targetId)
  ├─ validate request and battle phase
  ├─ resolve Pool identity
  ├─ resolve current compiled package
  ├─ reject invalid / stale / unsupported package
  ├─ validate actor eligibility
  ├─ validate target and activation criteria
  ├─ validate costs
  ├─ apply costs at the defined commit point
  ├─ dispatch ordered instructions to registered handlers
  ├─ collect structured results
  └─ return execution result
```

The exact cost-commit and rollback semantics must be specified before migrating multi-step effects. A failed validation must not spend resources. A handler failure must not leave partially mutated state unless the behavior explicitly defines partial resolution and the runtime can report it consistently.

### 7.2 Handler registry

Use a closed registry of approved handlers. Each handler should define:

- Stable handler ID.
- Handler contract/version.
- Argument validator/schema.
- Supported actor and target shapes.
- Required authority dependencies.
- Execution function.
- Structured success/failure result.
- Whether it can mutate state and which authority owns that state.

Initial handler families to evaluate (not a claim that all are implemented):

| Handler | Purpose |
|---|---|
| `damage` | Apply a fixed or rule-derived integer damage amount |
| `damage_over_time` | Apply damage on a specified clock for a duration |
| `apply_condition` | Apply a canonical condition to a valid target |
| `remove_condition` | Remove a condition under defined rules |
| `restore_resource` | Restore HP/MP/GP through the owning authority |
| `spend_resource` | Spend a validated resource cost |
| `modify_incoming_damage` | Apply a bounded defensive modifier |
| `modify_outgoing_damage` | Apply a bounded offensive modifier |
| `summon_actor` | Create an eligible participant through battle authority |
| `trigger_skill` | Invoke a referenced behavior with cycle protection |
| `random_chance` | Resolve a declared probability through the game's random source |
| `set_actor_state` | Set a specifically approved actor state |
| `queue_action` | Queue a defined future action through the turn/action authority |

Only add a handler when its semantics, state owner, validation, and tests are defined. A free-form `effect.type` string is not sufficient evidence that an effect can execute.

### 7.3 Keep authorities in their lanes

- Skill Pool: identity and categories.
- Skill Ledger: declarative rules and authored mechanics.
- Behavior Compiler: resolve, normalize, validate, and package.
- Compiled Behavior Registry: immutable compiled artifacts and dependency/revision status.
- Skill Execution Authority: request validation and package dispatch.
- Handler modules: implement bounded operations through the appropriate authority.
- Combat/Battle/Game State authorities: remain owners of their respective state.

The execution authority should not become a second battle-state database.

### 7.4 Result contract

Return structured results rather than relying on exceptions for ordinary gameplay failures.

Suggested shape:

```js
{
  success: true,
  authority: "SKILL_EXECUTION",
  actorId: "player",
  skillId: "pummel",
  packageId: "skill:brawler:pummel",
  packageRevision: "...",
  effects: [
    { handler: "damage", success: true, targetId: "enemy_1", amount: 1 }
  ],
  costsApplied: { mp: 0, hp: 0 }
}
```

Failure results should include a stable `reason`, optional `diagnostics`, and indicate whether any costs or effects were applied.

## 8. Trigger relationships and conditions

Trigger relationships must be represented separately from activation criteria and applied effects.

- **Activation criteria:** what must be true before this behavior can be used or activated.
- **Trigger relationship:** what other behavior causes this behavior to activate, or what this behavior activates.
- **Applied condition:** a condition created or changed by an instruction.
- **Condition effect:** what an active condition does while it remains active.

Support explicit relationships such as:

- Skill → Condition
- Condition → Skill
- Condition → Condition
- Skill → Skill

A relationship should identify direction, source asset, target asset, event/trigger type, and any bounded conditions.

Example:

```js
{
  direction: "activates",
  source: { kind: "skill", id: "pummel" },
  target: { kind: "condition", id: "concussed" },
  event: "skill_hit",
  criteria: []
}
```

Do not conflate an AND/OR criteria join with trigger direction. Criteria combine tests; trigger relationships define the activation graph.

Runtime safeguards:

- Validate both endpoints at compile time.
- Detect direct and indirect trigger cycles.
- Define maximum trigger depth or another deterministic cycle guard.
- Define whether repeated triggers are allowed within one resolution.
- Ensure a triggered skill still passes actor, target, cost, and availability rules unless an explicit trusted internal invocation mode is designed.
- Use the game's actual turn/round clock for timed conditions; do not invent a clock to make a duration appear to work.

## 9. Existing skill migration

Do not migrate every skill in one pass. Use representative behaviors to prove the package model.

### 9.1 Preserve the existing 11 execution paths

The current hardcoded executor supports the 11 IDs listed in section 2.3. These are the first compatibility set.

For each existing handler:

1. Capture its current inputs, validations, state mutations, and return shape.
2. Add characterization tests before changing dispatch.
3. Define the equivalent package instructions.
4. Implement or reuse handlers with equivalent semantics.
5. Run old and new paths against the same controlled scenarios.
6. Compare resulting battle/game state and structured outcomes.
7. Switch that skill to package execution only after parity is demonstrated.
8. Keep a temporary compatibility route for any unconverted behavior.

### 9.2 Representative migration order

Recommended order by complexity, subject to inspection of the actual current handler bodies:

1. A simple fixed-damage skill.
2. A self/defensive skill.
3. A single-target conditional or resource-cost skill.
4. A duration/condition skill.
5. A multi-target skill.
6. A summon/participant mutation skill.
7. A skill with random outcomes or multi-step resolution.

The first package should prove the entire pipeline, not just package serialization.

### 9.3 Existing class skills

The class rules already contain mechanics beyond the current 11-ID executor allowlist. These should not be assumed executable merely because they have Pool and Ledger entries.

Audit each canonical skill and classify it as:

- Fully defined and package-ready.
- Defined but requires one or more new handlers.
- Incomplete/undefined effect.
- Passive or trigger-driven behavior.
- Field-only behavior.
- Non-skill asset (discipline/class/condition/consumable/action category requiring explicit treatment).

Do not turn disciplines, conditions, passive effects, or metadata records into active skills by assumption.

## 10. Authoring and publishing integration

The authoring interface should show the distinction between:

- **Saved / published:** canonical identity and declarative source are registered.
- **Compiled:** package has been generated and validated.
- **Executable:** runtime supports the package and all dependencies are current.

Recommended authoring behavior:

- Saving a card preserves the draft even if it cannot compile.
- Publishing updates canonical Pool/Ledger source through the established publisher path.
- Compile action returns errors at their exact card fields.
- A valid package is registered in the compiled registry.
- Editing any dependency marks affected packages stale.
- Recompile updates the package revision and dependency manifest.
- A missing handler is shown as a specific implementation gap, not a generic save failure.
- The UI must not mark a skill executable merely because a publish operation succeeded.

Legacy controls:

- Legacy Ref selects the exact class asset.
- Legacy Skill lists only skills/actions owned by that class.
- Legacy Condition lists only conditions owned by that class.
- Class selection establishes the scope before the other selectors are populated.
- Both Legacy Skill and Legacy Condition may be selected.
- Use Legacy determines whether the selected source data participates in compilation.
- Clearing a selector must remain possible.
- The UI should display the resolved source class and source asset so the user can verify the reference.

## 11. Dependency and stale-package handling

A compiled package depends on more than the skill's own record. Track at least:

- Canonical Pool identity/revision.
- Ledger rule revision.
- Class asset revision.
- Legacy skill and condition revisions, when used.
- Handler IDs and handler contract versions.
- Compiler version.
- Package schema version.

When any dependency changes:

1. Mark dependent packages stale.
2. Prevent stale packages from executing.
3. Preserve the last compiled artifact for inspection/debugging.
4. Offer/re-run compilation.
5. Replace the active package only after successful compilation.
6. Keep a diagnostic explaining which dependency changed.

Do not use timestamps alone as the only integrity mechanism. Prefer canonical content hashes or repository revision identifiers where practical.

## 12. Validation and test plan

### 12.1 Compiler unit tests

- Valid minimal skill compiles.
- Missing Pool identity fails.
- Missing Ledger rule fails.
- Missing class fails when a class-scoped reference is required.
- Legacy Skill outside selected class fails.
- Legacy Condition outside selected class fails.
- Both legacy refs resolve independently within the same class.
- Use Legacy disabled excludes imported values.
- Empty legacy selectors remain valid when optional.
- Local/imported property conflicts are reported.
- Unsupported handler fails with `needs_handler`.
- Invalid handler arguments fail.
- Invalid target/cost/duration/trigger references fail.
- Compilation is deterministic.
- A source change changes package revision and marks dependents stale.

### 12.2 Runtime unit tests

- Valid package executes through the registered handler.
- Unknown package fails safely.
- Invalid/stale package cannot execute.
- Actor eligibility remains enforced.
- Target-side and target-alive checks remain enforced.
- Insufficient resource prevents cost application.
- Successful cost application occurs exactly once.
- Handler failure returns a structured failure.
- State mutations occur only through owning authorities.
- Trigger cycles cannot recurse indefinitely.
- Random outcomes use the approved random source.
- Integer damage/resource rules remain within intended game semantics.

### 12.3 Regression tests

- All 11 current executor skills retain their current behavior during migration.
- Existing class and Yōma eligibility rules remain intact.
- Player and Dog persistent resources remain owned by Game State Authority.
- Temporary participants remain owned by Battle Authority.
- Existing duration clocks and turn semantics remain unchanged.
- Existing condition application/removal behavior is not silently altered.
- Authoring publisher still validates generated Pool/Ledger JavaScript before writing.
- A publish-only skill remains non-executable until compilation and handler support are complete.

### 12.4 End-to-end acceptance test

A user creates a skill card, assigns it to a class, optionally selects a Legacy Skill and Legacy Condition from that class, enables legacy import, authors a supported effect, compiles it, assigns it to an eligible actor, and uses it in a battle.

Acceptance requires:

- The correct class scope is used.
- Only selected and enabled legacy data is imported.
- Provenance is inspectable.
- The compiler emits a valid package and dependency manifest.
- The runtime resolves that package without a skill-ID-specific switch.
- The approved handler applies the intended effect through the owning authority.
- The result is visible in battle state.
- Changing a source dependency marks the package stale and blocks stale execution.

## 13. Implementation sequence

### Phase 0 — Baseline and contracts

- Inventory Pool, Ledger, executor, publisher, class authoring schema, and relevant tests.
- Record current behavior for all existing execution handlers.
- Agree the package schema, handler contract, status lifecycle, and merge rules.
- Do not change runtime behavior in this phase.

**Exit condition:** schema and migration contracts are documented and testable.

### Phase 1 — Class-scoped reference resolver

- Implement class asset lookup.
- Resolve Legacy Ref to one specific class.
- Populate Legacy Skill and Legacy Condition from that class only.
- Support both selectors simultaneously and optional empty values.
- Preserve source identity/version and provenance.
- Add tests for wrong-class and missing references.

**Exit condition:** no global fallback can satisfy a class-scoped legacy selector.

### Phase 2 — Behavior compiler

- Implement canonical package normalization.
- Validate source identity, rules, references, targets, costs, conditions, triggers, and dependencies.
- Add diagnostics and compilation statuses.
- Produce deterministic immutable package output.
- Do not execute packages yet.

**Exit condition:** compiler tests pass and generated packages are stable.

### Phase 3 — Compiled registry

- Add package registration, lookup, revision tracking, and stale dependency handling.
- Keep authored Pool/Ledger records separate from compiled artifacts.
- Expose status APIs for the authoring UI.

**Exit condition:** valid packages can be registered and invalid/stale packages are rejected.

### Phase 4 — Handler registry and runtime dispatch

- Define handler contracts and validators.
- Implement the smallest handler set needed for one representative skill.
- Add package execution to Skill Execution Authority.
- Preserve existing ID-based handlers as compatibility fallback during migration.
- Prove authority ownership and failure semantics.

**Exit condition:** one skill executes from a compiled package with parity against its prior behavior.

### Phase 5 — Migrate existing skills

- Migrate in complexity tiers.
- Add regression coverage per skill.
- Remove a legacy switch case only after package parity is verified.
- Keep a migration report identifying remaining legacy-only skills.

**Exit condition:** all intended executable skills run from packages; remaining unsupported skills are explicitly classified.

### Phase 6 — Authoring UI and publish workflow

- Connect card authoring to class-scoped resolution and compilation.
- Display publish, compile, and executable states separately.
- Surface field-level diagnostics and dependency staleness.
- Ensure saved drafts survive failed compilation.

**Exit condition:** users can author, publish, compile, inspect, and execute a supported skill without manually editing authority source.

## 14. Non-goals and safeguards

- No arbitrary JavaScript execution from card data.
- No dynamic code generation or eval-based skill scripts.
- No duplicate editable copies of class/skill/condition source assets.
- No global lookup fallback for class-scoped legacy references.
- No silent local-versus-legacy overwrite.
- No automatic assumption that every Ledger entry is executable.
- No automatic conversion of every passive, discipline, condition, or action into a skill.
- No rewriting of turn scheduling or condition clocks as part of the initial compiler work.
- No direct mutation of authoritative battle/game state from UI cards or compiler code.
- No large-scale removal of existing handlers before parity tests pass.

## 15. Decisions to lock before implementation

These decisions are called out because they affect schema and runtime compatibility:

1. **Package persistence:** generated on demand, committed as generated artifacts, or stored in a runtime registry/cache? Recommendation: deterministic compilation with a registry/cache first; only persist artifacts if startup/performance needs justify it.
2. **Package identity:** recommendation is a namespaced package ID plus canonical skill ID and content revision.
3. **Merge behavior:** field-level policy required; conflicting scalar values should fail compilation rather than silently choose a winner.
4. **Trigger execution:** define event names, order, re-entry policy, and cycle limits before implementing trigger handlers.
5. **Randomness:** handler must receive the game's approved random source; do not call unseeded randomness from arbitrary handler code.
6. **Atomicity:** define whether a multi-instruction skill is atomic or may partially resolve. Recommendation: validate all instructions and costs before mutation; where full rollback is impractical, each handler must have explicit failure semantics.
7. **Passive behavior:** determine whether passives compile into the same package format with a different `kind`, or into a separate passive package subtype. Do not force them through active-skill invocation.
8. **Field behaviors:** decide whether field skills use the same package runtime with a domain capability or a separate field executor sharing the compiler and handler registry.

## 16. Definition of done

The skill rework is complete when:

- A card can define a skill using canonical identity and declarative rules.
- A selected class establishes the scope for Legacy Skill and Legacy Condition.
- Both legacy references can be used together, independently, and optionally.
- Imported data is controlled by Use Legacy and retains provenance.
- Compilation validates the full behavior and emits a versioned package.
- The package registry can resolve valid current packages and reject invalid/stale ones.
- Skill Execution Authority dispatches package instructions through registered handlers rather than relying on a growing skill-ID allowlist for migrated skills.
- Handlers mutate state only through authoritative game systems.
- Existing skill behavior is preserved by regression tests.
- Publishing, compiling, and runtime execution are visibly distinct states.
- Unsupported mechanics are reported explicitly rather than appearing to work.

---

## Appendix A — Current authority boundaries

| Module | Owns | Must not own |
|---|---|---|
| `SKILL_POOL.js` | Canonical skill identity and category | Costs, effects, battle mutation |
| `SKILL_LEDGER.js` | Declarative rules and authored mechanics | Runtime execution/state mutation |
| Behavior Compiler (planned) | Resolution, normalization, validation, package generation | Battle/game state mutation |
| Compiled Behavior Registry (planned) | Compiled artifacts, revisions, dependency status | Editable source-of-truth definitions |
| `SKILL_EXECUTION_AUTHORITY.js` | Execution request validation and dispatch | Duplicate battle/game state |
| Registered handlers (planned) | Bounded behavior operations | Unrestricted state ownership |
| Battle/Game State authorities | Their existing state domains | Skill authoring and compilation |

## Appendix B — Terminology

- **Canonical skill:** Pool identity record.
- **Rule definition:** Ledger record describing a skill's declarative mechanics.
- **Authoring card:** Editable asset used to create or compose a behavior.
- **Legacy reference:** A class-scoped link to an existing class skill or condition.
- **Compilation scope:** Read-only source context loaded for a compilation.
- **Behavior package:** Normalized, versioned, validated runtime object.
- **Handler:** Approved implementation of one bounded behavior instruction.
- **Dependency manifest:** Exact source assets and handler contracts required by a package.
- **Stale package:** A previously valid package whose source or runtime dependencies have changed.
- **Trigger relationship:** Directed relationship that causes one skill/condition behavior to activate another.
- **Activation criteria:** Conditions that must be satisfied for a behavior to be usable or activated.
