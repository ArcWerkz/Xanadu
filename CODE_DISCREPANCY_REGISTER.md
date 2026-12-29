# Gameplay Code Discrepancy Register

Audit branch: `Performance/garbage-collection`
Audit date: 2026-12-28

This register separates confirmed implementation defects from registry drift and deliberately unavailable content. The gameplay dossiers describe intended/current player-facing rules; this file records places where source code does not currently meet those rules. No gameplay code was changed during this documentation audit.

## Confirmed runtime behavior defects

### 1. Cursed Pot charges ten times the specified Gold cost
- **Expected:** 100 Gold per combat-turn resolution, for at most two resolutions; the curse then triggers on the unpaid/turn-limit condition.
- **Actual:** 1,000 Gold per resolution.
- **Source:** `Authorities/07_GAMEPLAY/COMBAT/Companions/Charms/CHARM_YOMA_PROFILE.js:184-199`, especially `amount: 1000`.
- **Impact:** Cursed Pot drains 900 more Gold than specified on each payable turn.
- **Status:** Confirmed runtime defect; implementation not changed.

### 2. High Chance is inconsistently implemented as 65%
- **Canonical tiers:** Low 20%, Medium 40%, High 75%, Inevitable 100%.
- **Shared runtime constant:** `Authorities/00_CORE/CORE_ENTRY.js:181` defines `HIGH_CHANCE = 0.75`.
- **Actual exceptions:** `CORE_ENTRY.js:3410` gives Hound Eat a hard-coded 65% success chance; `CORE_ENTRY.js:3905` gives Fire Shot's Burn a hard-coded 65% chance.
- **Registry drift:** `Authorities/07_GAMEPLAY/COMBAT/SKILL_LEDGER.js` still stores 0.65 for Sedative's High ammunition tier (line 452), Fire Shot Burn (488), Hound Eat (678), Soul Etcher survivor bonding (1063), and Dog Great Hunt/reward rolls (1416-1418). CORE uses the 75% shared constant for some of those same mechanics, so the ledger and runtime are not consistently authoritative.
- **Impact:** Hound Eat and Fire Shot Burn underperform the High tier; Skill Ledger projections disagree with handlers for other High-tier mechanics.
- **Status:** Confirmed runtime/data discrepancy; implementation not changed.

## Source-of-truth / registry discrepancies

### 3. Purify's declared opposing-balance delta is wrong
- **Expected/runtime rule:** Gaining 2 Light removes 2 Dark.
- **Actual runtime:** `CORE_ENTRY.js` calls `gainDosaBalance("light", 2)`; `gainDosaBalance` subtracts the same amount from the opposing side (lines 3235-3242), so runtime applies Light +2 / Dark -2.
- **Registry:** `SKILL_LEDGER.js:332` declares `balance: { light: 2, dark: -1 }`.
- **Impact:** Ledger-driven descriptions, projections, or future consumers can report/apply the wrong delta; the current CORE command path applies the reciprocal -2 rule.
- **Status:** Registry defect; runtime behavior currently matches the reciprocal-balance rule.

### 4. Hunter Hound has conflicting Discipline ownership metadata
- **Runtime class registry:** `PLAYER_CLASS_COMBAT_AUTHORITY.js:33-53` registers `eat`, `roar`, and `swipe` under Hunter's `hound` Discipline group and executable set.
- **Actor catalogue:** `COMBAT_ACTORS.js:63` exposes Hunter's `hunt` Discipline only.
- **Presentation contract:** Hunter's Hound is a separate Companion panel; Hunt is the Player Discipline.
- **Impact:** Class catalogue, actor catalogue, and UI ownership do not describe the same model. Hound's CORE action handler exists, so this is registry/architecture drift rather than a confirmed player-facing action failure.
- **Status:** Confirmed metadata mismatch.

### 5. Player Action Pipeline retains a mandatory Dosa-specific executor
- **Source:** `PLAYER_ACTION_PIPELINE.js:11-37` imports and instantiates `createDosaSkillExecutor` for every Player action pipeline, then wires it as the resolver's Dosa skill route.
- **Impact:** The nominally shared Player action pipeline retains a Dosa-specific dependency. This is an architecture exception and increases coupling; the audit did not establish a current failure for non-Dosa classes.
- **Status:** Architecture debt; no behavior change made.

## Missing or deliberately unavailable execution routes

These entries are present in catalogues/ledgers or dossiers but are not currently executable. Some are intentionally unavailable because their rules are incomplete; they are listed so they are not mistaken for working features.

### 6. Player Spell allowlist is narrower than the Spellbook catalogue
- **Source:** `PLAYER_ACTION_VALIDATOR.js:16-19` permits only Entice, Embolden, Enthrall, Vigilance, Inspired, Restore, and Renew through the Player Spell route.
- **Unavailable:** Quickstep, Shadewalk, Falcon, Samsara, Subjugation, Instigate, and Inspire. Quickstep has a ledger effect but is absent from the validator; several others have undefined duration, formula, chance, or effect.
- **Dog-only:** Safeguard is registered in the Skill Ledger but has no connected execution handler. Dog-exclusive Subsume is connected separately.
- **Impact:** READ acquisition or catalogue registration does not make these Spells executable.
- **Status:** Known unavailable content; do not present as functional. Implement only after missing rules are specified.

### 7. Old Hag accessory storefront is behind its dossier contract
- **Specification:** Six-offer stock with guaranteed rarity composition, sale labels, and slot/rarity pricing.
- **Runtime status:** The current shop predates that specification and does not implement the six-offer stock/pricing rules.
- **Source:** `Authorities/07_GAMEPLAY/COMBAT/Player/Accessories.md`, Runtime implementation status.
- **Impact:** Shop stock, rarity guarantees, and prices do not follow the current accessory dossier.
- **Status:** Confirmed missing functionality.

### 8. Dog Form 1 and Form 15 abilities are not implemented
- **Missing:** Scratch Fleas (Form 1) and Shares Burden of Life (Form 15).
- **Source:** `Authorities/07_GAMEPLAY/COMBAT/Companions/Dog.md`, Runtime implementation status.
- **Impact:** The documented progression abilities do not execute; no corresponding CORE/Gameplay State handlers are present.
- **Status:** Design-defined but unimplemented.

### 9. World-object inline links in runtime logs are not connected
- **Expected:** When runtime text references a World-handled object, its name is a gold clickable link; clicking highlights that exact object without changing behavior.
- **Current state:** World Authority exposes object-reference lookup/highlighting, but Runtime event records do not yet carry standardized `worldReferences` IDs and Interface inline-link rendering is not implemented.
- **Source:** `Authorities/01_WORLD/WORLD.md` (World object reference bridge status) and `Authorities/08_INTERFACE/INTERFACE.md` (World object reference bridge status).
- **Impact:** The requested Log Book object-link behavior does not function yet; the World-side API alone is insufficient.
- **Status:** Partial prerequisite only; end-to-end feature missing.

## Audited but not classified as runtime defects

- **Dosa Discipline grouping:** Actor/class catalogues store Occultism and Purification separately; Interface presents them together under Mystic Arts. The visible design is intentional, but the catalogue abstraction is not normalized.
- **Legacy Mercenary handlers/data:** Retired handler branches and old ledger/skill data remain in source but are not exposed by the active class catalogue. Treat as dead/legacy code, not active gameplay.
- **Dog Brace:** Runtime handler uses the shared 40% Medium tier and shared 75% High tier for Great Hunt/reward. The stale 65% Skill Ledger values are covered under item 2.
- **Dog Form 5 Transfer:** Gameplay State owns the transaction; CORE and Interface expose the transfer UI, selection, multi-Condition choice, and replacement confirmation. The prior dossier statement that its UI remained outstanding was stale and has been corrected.
- **Battle phase indicator:** Interface Authority 1.27.13 now keeps the existing text layout and removes the dim background/blur; no combat phase behavior changed.

## Audit boundary

This is a source/dossier audit, not a live in-game visual or playtest certification. Findings are based on the named source paths and the branch state above. Fixes to gameplay code require a separate implementation pass; this audit intentionally changes documentation only.
