## 2026-12-28 — Add first Gameplay exact-state blob model

- Added `Authorities/07_GAMEPLAY/GAMEPLAY_STATE_BLOB_RECEPTACLE.js` **0.1.0**, a standalone Gameplay-only blob receptacle with IndexedDB storage, an in-memory model adapter, canonical SHA-256 payload identity, deduplicated immutable blobs, revision references, and operation/event records.
- Added blob integrity verification and staged exact snapshot restoration. Restoration requires an isolated Gameplay Authority factory and verifies the staged payload before applying it through the live Authority's normal restore interface.
- The model is not wired into `GAME_STATE_AUTHORITY.js`; Gameplay Authority remains **1.5.15**. No live commit capture, method-call instrumentation, applet, UI, or `index.html` changes were made.
- Updated `STATE_PERSISTENCE_BLOB_RECEPTACLE_DOSSIER.md` Section F.10 with implementation boundaries and remaining integration requirements.
- Source-level review only. No browser persistence, restoration, or performance benchmark has been run.

## 2026-12-28 — Implement HUMANITY favorable world-event modifier

- CORE_ENTRY advanced to **1.9.147**. HUMANITY now contributes +0.01 percentage points per point to each positive outcome in supported world-event tables.
- The aggregate positive increase is subtracted evenly from negative outcomes; neutral outcomes are unchanged. Adjustments are capped so negative outcomes cannot fall below zero.
- Wired the modifier into unlinked False Candle room events, False Door lockpicks, Booby-Trapped Door lockpicks, Booby-Trapped Chest disarm outcomes, and Magically Sealed Door dispels. Combat ability probabilities and unrelated random selections are unchanged.
- Updated CORE, Gameplay State, Glossary, and this changelog. Source-level verification only; no live browser or in-game event test performed.



## 2026-12-28 — Implement Player primary-stat runtime contributions

- CORE_ENTRY **1.9.146** replaces the legacy +0.10-per-point damage calculation with WIT +0.5 Spell damage and +0.5 Discipline damage, MIGHT +0.20 Discipline damage, MIGHT +0.25 Class Ability damage, and SOUL +0.25 Companion damage per point. WIT and MIGHT contributions stack for Discipline damage.
- CORE's shared damage pipeline applies MIGHT's +0.01% general damage reduction per point to damage received by the Player.
- Gameplay State Authority **1.5.15** starts the Player at 11/11 HP and 5.1/5.1 MP from the baseline SOUL contribution, applies SOUL / WIT resource gains as stats increase, includes equipped SOUL / WIT stat bonuses in effective maxima, and retains the existing random level-up resource gains and full restoration.
- Skill Execution Authority **1.1.11** applies SOUL Companion damage and MIGHT Player damage reduction to Yōma skill damage. HUMANITY ailment evasion applies at the current hostile Roar stagger application, at +3 percentage points per complete 5 HUMANITY.
- WIT Spell damage is wired in the shared stat resolver; no currently connected Player Spellbook Spell deals direct damage.
- HUMANITY's +0.01% favorable-event outcome modifier is not yet wired. Existing multi-outcome event tables do not specify which unfavorable outcome(s) surrender probability to the favorable result; no redistribution rule was invented.
- Updated CORE, Gameplay State, Combat, Player, Glossary, and this changelog. Source-level verification only; no live browser or in-game test performed.


## 2026-12-28 — Revise Player primary-stat contributions

- Replaced the legacy +0.10-per-point category-only damage formula in the current Player, Combat, Gameplay State, CORE, and six Player-class dossier specifications with the defined WIT, SOUL, HUMANITY, and MIGHT contributions.
- WIT now contributes +0.5 Spell damage and +0.5 Discipline damage per point, plus +1 MAX MP per complete 2 WIT.
- SOUL now contributes +1 MAX HP, +0.1 MAX MP, and +0.25 Companion damage per point.
- HUMANITY now contributes +3 percentage points to ailment evasion per 5 points and +0.01% to favorable event outcomes per point.
- MIGHT now contributes +0.25 Class Ability damage, +0.20 Discipline damage, and +0.01% general damage reduction per point.
- Documented additive stacking of WIT and MIGHT for Discipline damage, and distinguished stat-derived MAX HP / MAX MP from existing random per-level resource gains.
- Updated the root Glossary. All Player classes retain the documented baseline of 1 in each stat; no class-specific starting allocations were assigned.
- Documentation only. CORE_ENTRY and Skill Execution Authority still use the legacy +0.10-per-point damage calculation; runtime implementation is pending.


## 2026-12-28 — Room-local feathered glow for all false items

- Replaced the hard-edged hint boxes on False Candles and False Doors with a restrained beige multi-ring contour and soft radial glow.
- Added the same outline treatment to both False Wall target forms (tile-wall and wall-segment), Booby-Trapped Chests, Booby-Trapped Doors, and Magically Sealed Doors.
- Every false-item outline is visible only while the Player occupies the same room as its target; it hides on room exit and reappears on room entry. Ordinary walls, floors, candles, and non-false objects receive no hint outline.
- Eye target registration, scan timing, action verbs, and action resolution are unchanged.
- World Instance advanced to **1.7.21**. Source-level verification only; no live browser or in-game visual test was performed.

## 2026-12-28 — False-item Eye Scan visibility

- Completed the World Instance Eye-observation selection so registered false-item targets are not rejected merely because an unrelated mesh is encountered earlier in the raycast result.
- The Eye now selects the nearest registered observation target when it is unobstructed; visible solid mesh geometry remains an occluder. Co-planar false-wall target proxies are allowed a 0.12-world-unit surface tolerance so the authored wall surface does not hide its own deceptive target. Non-mesh helper outlines do not block acquisition.
- Explicitly documented all false-item Eye targets: tile False Walls, wall-segment False Walls, False Candles, False Doors, Booby-Trapped Chests, Booby-Trapped Doors, and Magically Sealed Doors. Ordinary walls, floors, and ordinary candles remain excluded.
- World Instance: **1.7.20**. Source-level verification only; no live browser or in-game scan test was performed.

## 2026-12-28 — Align deceptive-object runtime with Eye Scan dossiers

- Corrected Booby-Trapped Chest Stalker resolution: the Stalker now manifests at the chest's world position rather than at the Player's position.
- A failed Stalker encounter initialization no longer changes the selected 40% Stalker outcome into the 25% self-destruct outcome or deals the self-destruct damage. The chest remains available for retry because no defined outcome completed.
- Retained the dossier's single-roll 40% Stalker / 35% reward / 25% self-destruct distribution, reward contents, chest depletion on successful encounter/reward, and 1-damage self-destruction.
- Reconciled the World dossier's stale chest-depletion wording with CORE's outcome contract. False Wall, False Candle, False Door, Booby-Trapped Door, and Magically Sealed Door action routing was audited against their target-specific dossier contexts; no additional runtime changes were required.
- CORE_ENTRY: **1.9.145**. Source-level verification only; no live browser or in-game interaction test was performed.
