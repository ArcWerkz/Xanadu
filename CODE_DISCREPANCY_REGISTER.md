# Gameplay Code Discrepancy Register

Audit branch: `Performance/garbage-collection`
Audit date: 2026-12-29

This register records differences between the current runtime, its declarative registries, and the documented feature contracts. Runtime behavior is recorded as the implemented truth; a dossier requirement that is not implemented is identified as missing functionality, not described as current behavior.

## Resolved in this pass

### Purify execution chain and declarative rules now agree
- **Runtime:** CORE implements the redesigned Purify costs and cooldown, independently pre-rolls the instant-kill and Yōma-backlash branches, records enemy defeats caused by either branch, and resolves the automatic Bakaneko Coin after all Enemy-round effects.
- **Skill Ledger:** Purify declares all-MP/all-5-Light cost, the 3-Player-turn cooldown, canonical 40%/20%/75% chance tiers, 50%-MAX-HP backlash, and the Coin's exact first-hit trigger, one-round protection window, restore timing, and non-inventory semantics.
- **Player and Dosa dossiers:** The Player, canonical Dosa, and Dosa path dossiers now describe the same execution chain and temporary Coin behavior.
- **Status:** Resolved in runtime and documentation. No separate Coin inventory or activation route exists. Coin protection resolves after every other round-end effect, so later round-end damage cannot bypass its 20%-MAX-HP restoration.

### High Chance is now consistently 75%
- **Canonical tiers:** Low 20%, Medium 40%, High 75%, Inevitable 100%.
- **Runtime:** `CORE_ENTRY.js` now uses the shared `HIGH_CHANCE` constant for Hunter's Hound Eat and Mercenary Fire Shot Burn.
- **Skill Ledger:** Sedative's 3–4 Bullet Arts tier, Fire Shot Burn, Hound Eat, and Dog Brace's Great Hunt/reward rolls now declare 0.75.
- **Independent probability retained:** Soul Etcher's survivor-to-Perfect-Clone bonding remains 65%; it is a separately specified roll, not a High-tier roll.
- **Status:** Resolved in runtime and registry. The shared chance denotations now match all identified High-tier handlers and declarations.

### False Wall demolition spatial matching — tile-registration correction, gameplay verification pending
- **Observed failure:** The prior correction still resolved wall candidates from invisible target geometry bounds against every registered wall mesh. It did not use the existing authored tile/door registration model, and its cut shape was not derived from the doorway aperture.
- **Runtime correction:** World Instance **1.7.34** registers each physical authored wall segment by midpoint tile and exact authored endpoints. False Wall target segments carry the same registration; demolition resolves the physical wall from that tile registry and exact endpoint pair. The prior all-wall transformed-bounds solver has been removed.
- **Door aperture reuse:** Real door construction and False Wall demolition share the same opening-profile dimensions. A door record on the target tile edge supplies its clear aperture; absent a physical door there, the canonical single-door profile is reused. The subtraction creates only the opening—no door panel, jambs, or header.
- **Additional root cause corrected:** Axis-aligned wall construction emitted a complete span in its cursor pass and then emitted the same span again through a no-door fallback. The duplicate physical mesh could remain visible after the matched mesh was cut. The redundant fallback is removed.
- **Mutation contract:** The opening remains floor-connected, full-thickness, and leaves the upper lintel. All target segments are resolved before mutation; transactional rollback and persistent restoration remain.
- **Status:** Source correction is present and documented. Automated geometry regression and live browser/gameplay collision verification have not been performed; do not mark the defect fully verified until those checks pass.


## Runtime / registry discrepancies still present

### Companion and Enemy phase completion could become stranded
- **Turn registry defect:** Companion phase completion captured the first companion ID at phase entry. When a later companion became active, the completion callback still submitted the first ID and Turn Authority rejected the stale actor.
- **Enemy execution defect:** An exception during an enemy skill or Split utility-turn cleanup escaped the per-enemy loop. The callback then exited without completing the Enemy phase.
- **Runtime correction:** Turn Authority now resolves Companion completion against the currently active actor. CORE catches automatic Companion execution failures, isolates individual Enemy action and cleanup failures, and completes either phase when recovery is required.
- **Status:** Corrected in Turn Authority 1.3.22 and CORE_ENTRY 1.9.180. Source-level verification only; live combat verification remains outstanding.

### 1. Hunter Hound has conflicting Discipline ownership metadata
- **Runtime class registry:** `PLAYER_CLASS_COMBAT_AUTHORITY.js` registers `eat`, `roar`, and `swipe` under Hunter's `hound` Discipline group and executable set.
- **Actor catalogue:** `COMBAT_ACTORS.js` exposes Hunter's `hunt` Discipline only.
- **Presentation:** Hound is exposed as a separate Companion panel; Hunt is the Player Discipline.
- **Status:** Metadata/architecture mismatch. The Hound CORE action handler exists; no player-facing action failure was established.

### 2. Player Action Pipeline retains a mandatory Dosa-specific executor
- **Runtime:** `PLAYER_ACTION_PIPELINE.js` imports and instantiates `createDosaSkillExecutor` for every Player action pipeline and wires it as the resolver's Dosa skill route.
- **Status:** Architecture coupling remains in runtime. The audit did not establish a current failure for non-Dosa classes.

### Stalker Bakaneko Eye reveal remains unavailable
- **Implemented:** The existing `stalkerSpawnMarker` is the sole map placement that drives both room-ambush progression and the paired stale-blood-red floor decal. CORE starts the decal behind the Player on the first successful in-room movement step, advances it along the recorded cardinal path only when the Player moves, and dispatches the existing Stalker manifestation after the 12th-step approach completes. The decal is a transient World mesh; no separate footprint marker or placement type exists.
- **Outstanding design contract:** Inspector Eye acquisition of the footprint trail must reveal a calmly grooming Bakaneko on the decal's current endpoint tile.
- **Runtime truth:** There is no Eye observation target for the footprint decal and no Bakaneko model/reveal path yet.
- **Status:** Stalker marker footprint presentation is implemented. Eye inspection and Bakaneko reveal remain unavailable in runtime.

## Missing or unavailable execution routes

The following dossier/catalogue contracts are not currently implemented end-to-end. Their runtime status below takes precedence over any presentation in a catalogue or design description.

### 4. Player Spell allowlist is narrower than the Spellbook catalogue
- **Runtime:** `PLAYER_ACTION_VALIDATOR.js` permits Entice, Embolden, Enthrall, Vigilance, Inspired, Restore, and Renew through the Player Spell route.
- **Unavailable:** Quickstep, Shadewalk, Falcon, Samsara, Subjugation, Instigate, and Inspire. Quickstep has a ledger effect but is absent from the validator; several others have undefined duration, formula, chance, or effect.
- **Dog-only:** Safeguard is registered in the Skill Ledger but has no connected execution handler. Dog-exclusive Subsume is connected separately.
- **Status:** Unavailable in runtime; catalogue/READ registration does not make these spells executable.

### 5. Old Hag accessory storefront does not implement its dossier contract
- **Documented contract:** Six-offer stock, guaranteed rarity composition, sale labels, and slot/rarity pricing.
- **Runtime truth:** The current shop does not implement those stock and pricing rules.
- **Status:** Missing functionality; the dossier contract is not current runtime behavior.

### 6. Dog Form 1 and Form 15 abilities are not implemented
- **Missing:** Scratch Fleas (Form 1) and Shares Burden of Life (Form 15).
- **Runtime truth:** No corresponding CORE/Gameplay State handlers are present.
- **Status:** Design-defined but unavailable in runtime.

### 7. World-object inline links in runtime logs — resolved
- **Runtime:** CORE attaches structured `worldReferences` to relevant Runtime event results. Interface renders the referenced object-name span as a gold inline link and delegates click handling to World Authority `highlightObject(id)`. World Instance draws and manages the presentation-only outline.
- **Scope:** The link/highlight does not change object state, interaction behavior, or persistence. There is no separate manual Mark Object command.
- **Status:** End-to-end source wiring is present. Live visual verification remains separate.

### 8. Battle Log Book still exposes an extra Battle subtab
- **Required specification:** The top-level Battle section contains exactly two subtabs: **Party** (all Player and Companion actions/reactions) and **Notifications** (everything else).
- **Runtime truth:** Interface Authority **1.27.19** still renders three subtabs: Battle, Party, and Notifications. The current Battle subtab filters Gameplay combat log entries; Party and Notifications filter the shared `Runtime_Notification_Party` segment.
- **Persistence boundary:** Runtime remains one file with three segments. Party / Notifications is presentation-only and does not split the Runtime persistence segment.
- **Status:** Documentation now reflects the required two-subtab contract. Runtime UI correction remains outstanding. DIAG is present as a top-level Log Book tab.

### 9. World Authority source header and exported version disagree
- **Runtime source:** `WORLD_AUTHORITY.js` file header reports **1.16.3**, while its exported `AUTHORITY_VERSION` constant is **1.16.2**.
- **Runtime Instance:** `WORLD_INSTANCE.js` is **1.7.30** and exposes the required `findNearestWalkableTileOutsideView` method. False Wall authored-segment target geometry and demolition were corrected in 1.7.30.
- **Status:** Documentation records both World Authority values; the source version mismatch remains unresolved and has not been silently normalized.

## Audited runtime behavior that is not a discrepancy

- **Cursed Pot:** Runtime profile charges **1,000 Gold** per combat-turn resolution, for at most two resolutions, and then applies its curse/departure rules. `CharmYomas.md` now records this runtime value; the former 100-Gold dossier statement was stale.
- **Dog Brace:** Runtime and Skill Ledger now both use 40% Medium for reactive Swipe and 75% High for Great Hunt and the reward roll.
- **Dog Form 5 Transfer:** Gameplay State owns the transaction; CORE and Interface expose transfer selection, multi-Condition choice, and Yes/No replacement confirmation.
- **Battle phase indicator:** Interface Authority 1.27.13 removes the dim background/blur while preserving the text layout; no combat phase behavior changed.
- **Soul Etcher survivor bonding:** The 65% bonding roll remains an independent explicit probability, not a High-tier chance.

## Audit boundary

This is a source/dossier audit, not a live in-game visual or playtest certification. The chance corrections were verified by source inspection; no live browser or in-game combat test is claimed. Remaining entries describe current runtime limitations or registry drift and have not been implemented in this pass.
