## Detached Player Action Command and enemy-first targeting — Interface Authority 1.27.22

During the active Player turn, the Player Action Command menu is hidden until the Player clicks an eligible enemy model in the 3D world. That click selects the enemy, displays the existing Nocturne-inspired red reticle, updates Utility Box Combat Data, and reveals the Player's Action Command menu beside the click position. The menu is a detached contextual UI element: it is owned by the active Player turn and is not attached to the Player's party card or model.

The menu is populated from the active Player class's existing combat-action and class-ability registries, including their existing availability and disabled-state rules. Clicking an action submits it through the existing command route with the selected enemy participant ID when the action is single-enemy targeted. Multi-enemy actions retain their declared full target set. Actions that require a different target side continue through the existing target-selection route. Clicking another eligible enemy changes the selected target and repositions the menu beside that click. Escape closes the contextual menu without spending the Player action.

The menu does not own the acting participant, ability definitions, target legality, costs, effects, or Press Turn behavior. Interface Authority only presents the active Player's available commands and passes the selected participant ID into the existing action pipeline. Targeting and menu position are transient and are not persisted. Companion and other non-Player turn menus retain their existing actor-card positioning.

## Non-obstructive battle phase transition — Interface Authority 1.27.13

The transient Player / Companion / Enemy phase presentation retains its existing text, typography, alignment, spacing, divider, round label, and centered layout. The full-screen dim background and blur are removed; the overlay is transparent and does not intercept pointer input. Phase timing, transition lifecycle, and Turn Authority behavior are unchanged.

## Battle phase transition presentation — implementation

Interface Authority **1.27.10** exposes presentBattlePhaseTransition, cancelBattlePhaseTransition, and isBattleTransitionActive for CORE coordination. The transient overlay identifies **PLAYER PHASE**, **COMPANION PHASE**, **ENEMY PHASE**, or **ROUND END**, and remains visible for 360 ms by default. A reduced-motion preference removes the timed hold. It blocks pointer input while active; CORE also rejects routed commands until the presentation finishes.

The overlay is not included in Interface or Battle / Turn persistence. Press Turn rendering remains driven by the latest Turn Authority snapshot and updates immediately on icon consumption. The top-edge diamond glyphs remain unframed and hidden outside combat. Talk encounters bypass phase-transition presentation. Existing battle-entry and battle-end effects are not replaced. Automated repository syntax and regression suites passed; live in-game visual and accessibility verification remain outstanding.


## Battle phase transition presentation — architecture direction

The Interface presents a transient transition between committed Battle phases. Turn Authority remains the source of truth for phase, active actors, round, action availability, and Party / Enemy Press Turn pools.

- The destination phase and Press Turn state are committed before the transition is presented.
- The transition presentation is a temporary input / actor-execution gate coordinated by CORE. Interface reports completion; it does not advance phases, dispatch actors, consume or grant Press Turn icons, or decide combat outcomes.
- The existing Press Turn display remains the SMT Nocturne-like top-edge diamond-glyph presentation, without an enclosing rectangle, and remains hidden outside active combat. Its glyph state is rendered from the latest Turn Authority snapshot. Spent glyphs update immediately when an actor action begins; they do not wait for the next phase transition.
- Transition presentation state is ephemeral and is not included in Interface or Battle / Turn persistence. Existing encounter-start effects (including ambush and boss-entry effects) and encounter-end presentations remain distinct and must not be replaced by routine phase transitions.
- Reduced-motion/accessibility handling and exact transition visuals/durations are to be defined and verified during implementation. No visual treatment or duration is specified by this architecture note.

This is a presentation boundary, not a new combat-state owner.


## Character Select class and Discipline presentation — Interface Authority 1.27.18

- Character Select class catalogue summaries are reconciled against the six Player Class dossiers and current runtime behavior for class actions, discipline abilities, Companion panels, costs, requirements, chances, durations, and conditional states.
- Each skill entry shows its name, a compact cost label, and a description constrained to two visible lines. Hovering or keyboard-focusing the entry exposes the full description through the native tooltip.
- Discipline explanatory paragraphs and redundant skill-heading tags are omitted. Peer Discipline sections remain parallel; Hunter's Hound status is presented as its Companion panel, and Brawler retains its single Stance Discipline.
- Discipline headers use distinct restrained palette colors by Discipline type while retaining the game's dark, parchment, and muted-metal visual language.
- Dosa's Character Select summary now reflects the current Mirror balance change, Purify's all-MP / five-Light cost, cooldown, independent execution rolls and Bakaneko Coin trigger, and Osmose's current Light- and Dark-dominant effects.
- Soul Etcher's class actions now describe the current 75% Shoot follow-up, 40% Reverberate, caster-owned Absorb recovery and protection, Point's three-stack interaction and Organelle Bio Resilience, and Detonate's survivor / bonding rolls.
- Soul Etcher's Homunculus Arts summary now includes Crystallize's two-complete-Player-turn window, guaranteed facet and stack generation, cumulative Stun chance, triple-damage resolution, Process healing, Prime, and conditional Re-Genesis. Body Horror summaries reflect the current Split Off, clone-growth, and Heart behavior.
- Soul Etcher combat presentation routes Prime through its own Discipline skill; a separate Detonate Class Action Command becomes available on the first Player return after the Primed Companion phase, while Point remains unchanged. Re-Genesis shares that availability return when its HP and living-flesh-clone conditions are met. Crystallize expires on the third subsequent Player return; the casting turn does not count.
- Canonical class skill registration is aligned with Skill Pool **1.3.20** and Skill Ledger **1.0.51**.
- Source-level verification completed. Live browser visual verification and automated regression tests remain outstanding.

8a8b7e5529cbfa0c579a9a## Battle Log Book subcategories — current presentation specification

The top-level **Battle** Log Book section contains exactly two subtabs: **Party** and **Notifications**.

- **Party** contains all Player and Companion actions and reactions, including records whose event types identify `party.*`, `player.*`, or `companion.*`.
- **Notifications** contains everything else in the Battle section's Runtime notification stream.
- The Battle section's Gameplay combat event log is not a third subtab; it remains part of the Battle section's main presentation rather than being presented as a separate **Battle** subtab.
- Runtime persistence remains one file with its existing three segments. Party / Notifications is a presentation categorization over `Runtime_Notification_Party`; it does not split or rename that persistence segment.

**Implementation discrepancy:** Current Interface Authority source **1.27.18** still renders three Battle subtabs (**Battle**, **Party**, **Notifications**). The required two-subtab presentation above is the governing specification and remains to be reconciled in runtime code. Do not treat the existing third subtab as approved.



## Interact UI/UX cross-model persistence — Interface Authority 1.26.118

Interact UI/UX is responsible for the visual status and relevant contextual presentation state of interface elements. It reads all registered persistence-model context and determines what the interface should display according to each element's native model owner(s). The Interface Authority records its own presentation state and does not own or duplicate the Gameplay, World, Hostile, Runtime, or Battle data it displays.

The Interface Authority now exposes `getPersistenceState()`, `validatePersistenceState()`, `restorePersistenceState()`, and `subscribePersistence()`. The retained allowlist includes active panel, Brawler status tab, discipline-sidebar disclosure, Event Log minimized state, menu/map selection, Help category/topic, minimap opacity, Inventory category/sort, and Merchant category. Transient search text, hover/drag state, pending prompts, targeting/interaction mechanics, fusion selections, and open Service Panel state are excluded. The Service Panel remains hidden by default and is not reopened by restoration.

UI click/input/change events and explicit panel changes notify the persistence adapter. Owner-model commits trigger context refresh. Restored map selections are reconciled against the current map catalogue. If the saved Player class differs from the current Gameplay class, a class-specific Discipline panel falls back to Abilities.

Temperance is applied through the explicit allowlist and exclusion of transient interaction mechanics. Permanence is applied through session-scoped immutable UI records and explicit restoration. Exact restore requires matching owner context; transition restore can rebind presentation to current owner context and writes a new record. Automatic browser-reload restoration is not enabled.

Implementation files: `INTERACT_UIUX_STATE_BLOB_RECEPTACLE.js` **0.2.0** and `INTERACT_UIUX_BLOB_COMMIT_ADAPTER.js`. CORE_ENTRY **1.9.167** coordinates the cross-model reader. GitHub Actions run **197** passed source syntax checks, all six persistence-model Node suites, and all six Chromium IndexedDB integration tests, including Interact UI/UX exact restore. Live visual/gameplay transition verification remains outstanding.

## Test sandbox identification — Interface Authority 1.26.119

A persistent, non-interactive **TEST SANDBOX** indicator is rendered at the upper-right of the Interface Authority root. Its exact CSS offsets are `top: max(58px, calc(env(safe-area-inset-top, 0px) + 48px))` and `right: max(12px, env(safe-area-inset-right, 0px))`, placing it below the top safe area and inside the right safe area so it does not occupy the Press Turn display's upper-right region. It identifies the active published environment as **PERFORMANCE / GARBAGE-COLLECTION**. Because it is mounted outside the Main Menu section, it remains visible on both the Main Menu and gameplay screens, including menu sub-screens. Only the sandbox indicator's position changes; the Press Turn glyphs and Eye of Inspection are unchanged. It does not alter navigation, input, gameplay state, or the hidden-by-default Service Panel.

## Eye Scan default and target-specific action button — Interface Authority 1.26.113

The interaction button's default label and action are **INSPECT**. A full Eye Scan must complete before the button changes. On completion, the button changes to the action context assigned to that specific target; pressing it dispatches the committed target identity and selected action to CORE. The action list includes **ANALYZE**, and False Door action context is read from the World observation's current action field so nearby-candle association state selects ANALYZE or LOCKPICK. The action label is not a generic replacement for Inspect and is not selected merely because the Eye is being held.

Target-specific button contexts:
- False Wall — **DEMOLISH**.
- False Candle — **EXTINGUISH**.
- False Door with nearby False Candles — **ANALYZE**.
- False Door with no nearby False Candles — **LOCKPICK**.
- Booby-Trapped Chest — **DISARM** (not PRY).
- Booby-Trapped Door — **LOCKPICK**.
- Magically Sealed Door — **DISPEL**.
- NPCs and other eligible objects without a dedicated verb — **INTERACT**.

The button returns to its default **INSPECT** context when there is no committed Eye target. The completed scan continues to provide the acquired object's description and interaction instructions through the Event Log. The Eye's existing glyph, acquisition tick-ring, release/return lifecycle, and camera recenter behavior remain unchanged. The Eye remains unavailable during Combat and Talk; ordinary Inspect and existing door/key interactions remain intact.

False Door action selection is conditional on the acquired target's current association context: nearby False Candles select **ANALYZE**; no nearby False Candles select **LOCKPICK**. False Doors and False Candles retain their hinting outlines, with visibility limited to the Player's current room.

Interface Authority: **1.26.113**. Runtime implementation updated; source-level checks only, with no live browser or in-game interaction test performed.

## Service panel access — Interface Authority 1.26.111

The Service Panel remains hidden by default, with only the top-left gear glyph visible. Activating the gear reveals the header and service choices. Clicks within the header area keep it open; clicking anywhere outside the header area (except the gear control itself) closes the header and restores the gear-only state. Any gameplay movement input (W/A/S/D or the arrow keys) or emitted gameplay command also closes the header and restores the gear-only state. Selecting or otherwise interacting within the header leaves it open; the selected service pane opens beneath it. The service pane and its actions are otherwise unchanged.

Source-level interaction-path checks completed. No live browser/gameplay interaction test has been performed.

## Service panel access — Interface Authority 1.26.109

The service header is hidden by default. The only visible service-panel control is the gear glyph fixed in the top-left corner. Activating the gear reveals the header and service choices; selecting a service closes the header and opens the existing service pane. Activating the gear again closes the header. Existing service actions and panel content are unchanged.


## Service panel access — Interface Authority 1.26.108

The Service tray is hidden by default. A gear glyph in the top-left of the gameplay header toggles the service tray open and closed. Selecting a service closes the tray and opens that service's existing panel. Service actions, content, and the separate panel close control retain their existing behavior.

Interface Authority: **1.26.108**. Runtime UI implementation.

## Eye target acquisition and action routing — Interface Authority 1.26.103

The existing Eye glyph is unchanged. A separate radial tick-ring appears around it while the Player holds the Eye over an eligible registered target. Acquisition completes after 1,000 ms of continuous target lock; losing the target resets progress. Completion appends the target description and action instruction to the Event Log. Releasing after completion snaps the Eye back through the existing camera recenter lifecycle and changes the interaction button from INSPECT to the acquired target's action. The button routes the committed target identity to CORE.

Dedicated labels: Booby Trapped Chest — **DISARM**; Booby Trapped Door — **LOCKPICK**; False Candle — **EXTINGUISH**; False Door — **DEMOLISH**; Magically Sealed Door — **DISPEL**. Other eligible targets use **INTERACT**. False Doors and False Candles receive a separate outline. The Eye is unavailable during Combat and Talk; normal Inspect and door/key interaction remain available and unchanged.

Interface Authority: **1.26.103**. Runtime UI implementation.


## Historical design contract — superseded by runtime implementation above

The Eye interaction layer extends the existing free-floating Eye without changing its glyph, silhouette, resting position, cardinal readout, or established camera look/recenter behavior. A separate acquisition ring surrounds the Eye; its tick marks progressively fill while the held Eye remains aimed at an eligible registered target. Once acquisition completes, releasing the Eye commits the target, returns the Eye to its resting position, and changes the action button from **INSPECT** to the target-specific action. Pressing that button dispatches the target's interaction through CORE and the owning gameplay/world authority. The ring is separate UI and must not be drawn into or substituted for the existing Eye glyph.

Eligible targets are False Walls, False Candles, Booby Trapped Chests, Booby Trapped Doors, Magically Sealed Doors, all NPCs, and world objects other than ordinary walls, floors, and ordinary non-special candles. False Doors and False Candles receive an outline. The Event Log receives the acquired object's information and interaction instructions when acquisition completes. Ordinary Inspect behavior, Talk, doors, chests, and the existing Eye free-look must remain intact.

The committed action labels are **DISARM** (Booby Trapped Chest), **LOCKPICK** (Booby Trapped Door), **EXTINGUISH** (False Candle), **DEMOLISH** (False Door), and **DISPEL** (Magically Sealed Door). Targets without a dedicated verb use **INTERACT**. The Eye snaps back/recenters after release as it does under the existing look lifecycle.

Booby Trapped Chest is a special instance chest, not a normal loot chest. On Yes, it makes a Medium Chance reward roll and a separate Medium Chance 1-damage roll, then is destroyed after resolution. A successful reward roll selects one random reward: Tarot, Yōma Charm, or 2,000–5,000 Gold. On No, the Player turns 180 degrees and the interaction closes. This special reward table does not apply to ordinary chests, including normal chests spawned by a False Candle room event.

Booby Trapped Door presents Yes / No after LOCKPICK. Yes has a Medium Chance to open the door unharmed and a Medium Chance to damage the door, leaving it blocked. No turns the Player 180 degrees and closes the interaction.

Extinguishing a False Candle associated with a False Door contributes to that door's candle requirements. When no associated door exists, the room event has a Low Chance to spawn a normal chest, a Low Chance to draw a Stalker, and a Medium Chance to do nothing. These are the currently specified outcomes; no additional outcome is assigned here.

DISPEL on a Magically Sealed Door costs 1 MP per attempt. The attempt has a Medium Chance to open the door and disable its seal, a Low Chance to deal 1 damage to the Player and fail, and a Low Chance to charge 1 additional MP on success (2 MP total for that success). The additional-MP roll applies only to a successful attempt.

False Door / False Wall naming is intentionally retained as authored: the exact mapping between a False Door and the hidden entrance created by a False Wall remains unresolved. Do not silently merge them into one object state.

Interface Authority: **1.26.103**. Runtime implementation is recorded above.


## Format-specific map-selection previews — Interface Authority 1.26.103

The Main Menu map selector chooses its preview renderer from the selected catalogue entry's sidecarFormat. Every XMAP floor entry resolves the thumbnail by its parent archive's dungeon ID, not by the selected floor ID. The snapshot depicts the archive's one explicitly designated `previewFloor`, viewed from its authored `previewPlayer` position and facing. Interface retrieves the persisted WebP Blob from MAP_SNAPSHOT_CACHE.js; if no snapshot exists yet, it generates and caches the designated Preview Floor snapshot before drawing it into the preview canvas. It does not request a BMP for an XMAP floor. Legacy BMP and manifest-backed entries retain the existing decoded 2D logical-map canvas, including terrain, edge markings, placements, Player start, and transitions. No new legacy preview renderer or legacy asset requirement is introduced.

## Unlocked door Talk action — Interface Authority 1.26.96

When CORE begins a door Talk encounter, the Player command menu is titled **TALK // DOOR** and presents one action: **OPEN**. This is the same menu path for authored green-edge unlocked doors and red-edge doors unlocked with a matching key. Locked doors continue using the existing key prompt and key-only Inventory selection; the OPEN action is not offered until the door is unlocked. Interface Authority only renders and routes the command; CORE and World Authority own the interaction and door state.

<!-- Interface Authority version: 1.26.107 -->


## Press Turn display — Interface Authority 1.26.107

During active combat, the Interface displays individual Press Turn glyphs at the upper-right of the combat view. Party glyphs are blue and Enemy glyphs are red. Each glyph represents one available action from the corresponding shared pool; consumed glyphs remain visible in a subdued state for the current side turn. Bonus actions appear as additional glyphs. Turn Authority publishes a new pool snapshot immediately when a Player, Companion, or Enemy action consumes an icon, and the display renders that snapshot without waiting for phase progression. The display does not own or modify Press Turn state. It is hidden outside active combat and does not add a panel, labels, counters, or party-strip slots.

## Brawler combat interface

The Brawler Player Combat action menu presents exactly **Pummel**, **Stinger**, and **Athletics**. Pummel is the Player Action Command and is dispatched through the Player-sourced ability route; Stinger and Athletics are class-sourced actions. Pummel and Stinger are available in Neutral, Guard, and Killer; Athletics is available only in Neutral and is greyed out in Guard and Killer. Pummel replaces the shared Guard command for Brawler only; Player classes other than Brawler and Gambler retain Guard. These commands are not repeated in the general Abilities panel. Pugilism is a combat-action grouping, not a Discipline tab; Stinger is its only active action. Roundhouse, Blitz, and Wild Instinct are retired and preserved only in the Player WIP dossier. Pummel rolls 0–3 damage once per cast; a zero roll is a miss and causes 1 recoil damage. It costs 1 MP in Neutral, one Counter gauge charge in Guard, and no MP or Counter charge in Killer. A hit has a 20% chance to grant an additional Player action and switches Killer to Neutral. Damage inherits the active stance's outgoing modifier.

Neutral Pummel has a 40% chance to apply Concussed, reducing the affected enemy's outgoing damage by 1 per stack; the third stack ends the effect and resets its counter. Guard Pummel establishes Malice, which gains +1 Pummel damage per Guard turn and has a 20% chance to retaliate with Pummel when the Brawler is struck; Malice ends and resets on its third stack or when Guard is left. Killer Pummel has a 20% chance to prepare Controlled Breathing: the next Skill costs 0 MP, and if any of its hits miss, its cooldown is reduced to 0 turns.

The sole Brawler Discipline sidebar tab is **Stance**. Its three persistent stance indicators appear in one horizontal row: Shield (Guard) on the left, Fist (Neutral) in the center, and Dagger (Killer) on the right. The active stance glyph is white; inactive glyphs are grey. Directly beneath them, **Grit / Release / Grin** appear as three equal-width buttons in one horizontal row, aligned column-for-column with the indicators above: Grit under Shield, Release under Fist, and Grin under Dagger. The stance buttons must remain parallel in a single three-column row; they must not use the generic two-column command grid or wrap. Release is disabled in Neutral. Beneath the buttons, current beneficial effects appear in the left **Positive** column and harmful effects in the right **Negative** column. The live Counter gauge and stance-specific information follow below those two effect columns.

The Player Combat action menu presents exactly **Pummel**, **Stinger**, and **Athletics** for Brawler. These are separate from the Stance Discipline controls; none of the three Combat actions appears in the Discipline tab. Pummel is the Player Action Command and is dispatched through the Player-sourced ability route; Stinger and Athletics are class-sourced actions. Pummel and Stinger are available in Neutral, Guard, and Killer; Athletics is available only in Neutral and is greyed out in Guard and Killer. Pummel replaces the shared Guard command for Brawler only; Player classes other than Brawler and Gambler retain Guard. These commands are not repeated in the general Abilities panel. Pugilism is a combat-action grouping, not a Discipline tab; Stinger is its only active action. Roundhouse, Blitz, and Wild Instinct are retired and preserved only in the Player WIP dossier. Pummel rolls 0–3 damage once per cast; a zero roll is a miss and causes 1 recoil damage. It costs 1 MP in Neutral, one Counter gauge charge in Guard, and no MP or Counter charge in Killer. A hit has a 20% chance to grant an additional Player action and switches Killer to Neutral. Damage inherits the active stance's outgoing modifier.

Neutral Pummel has a 40% chance to apply Concussed, reducing the affected enemy's outgoing damage by 1 per stack; the third stack ends the effect and resets its counter. Guard Pummel establishes Malice, which gains +1 Pummel damage per Guard turn and has a 20% chance to retaliate with Pummel when the Brawler is struck; Malice ends and resets on its third stack or when Guard is left. Killer Pummel has a 20% chance to prepare Controlled Breathing: the next Skill costs 0 MP, and if any of its hits miss, its cooldown is reduced to 0 turns.

In Guard, every positive incoming hit from any source passes through a 3-point damage gate (3 or less becomes 1; above 3 applies total minus 3), and each damaging hit that gets through adds one stage. A full 3/3 gauge indicates that the full 6-damage Counter triggers automatically, targeting the incoming enemy source (or the default living enemy if the source is not an enemy), then returns Brawler to Neutral. When Release is used in Guard or Killer, it returns the Brawler to Neutral and clears every ongoing condition affecting the Brawler, regardless of source, without restoring HP or MP. Athletics is disabled outside Neutral in the Player Combat action menu; the Stance tab displays its active duration and Counter effects. Athletics lasts 2 turns. The first non-evaded enemy hit during one activation triggers Stage 1 Counter (2 damage); the second triggers a separate Counter (2 damage) with a 40% chance to become Stage 2 (4 damage). Later hits in that activation do not trigger Counters, and each Counter preserves Athletics' remaining duration.
## Accessory equipment presentation

The Equipment service uses a Path of Exile-inspired accessory silhouette: Head / Face centered at the top, two Ring slots aligned beneath with a clear gap, and Earring, Brooch, and Amulet aligned in the lower row. Every slot has a distinct glyph. Hovering an occupied slot or an accessory inventory card shows the inscription phrase only; effect descriptions are not included in the tooltip.

## Mercenary combat interface

The Combat Stim Discipline tab displays a skull glyph that changes color with the rifle: red for Fire/red rifle and blue for Ice/blue rifle (neutral gray before either elemental shot). The glyph updates with the current retained rifle element. The Bullet Arts Discipline tab alone presents Mercenary Bullet Arts state using a sniper-rifle silhouette and four recessed bullet receptacles. Filled slots use gold bullet glyphs. The rifle silhouette changes to red after Fire Shot and blue after Ice Shot, retaining the last-fired element even when the ammunition count reaches zero. The Bullet Arts tab contains only these rifle/bullet graphics and Craft Bullet. Player Combat actions contain no rifle or Discipline graphics. Mercenary's baseline Combat actions are Shoot and shared Guard; after at least one bullet is crafted, Fire Shot and Ice Shot become conditional Combat actions in place of normal Shoot. Two consecutive successful matching shots load the corresponding conditional Grenade, shown only while charged. Four matching shots display the full-charge Grenade. Firing it empties all remaining rounds and locks Craft Bullet for the next 2 Player turns. Craft Bullet is unavailable at the four-round capacity or during that lockout. Adrenaline and Sedative appear only in the Combat Stim Discipline tab and never in Player Combat actions. Red rifle makes Adrenaline instant-cast and overrides its cooldown; otherwise it requires one Player turn of preparation. Normal Adrenaline preparation and casting require no Bullet Arts ammunition; its +1 Class Ability damage lasts 1 Player turn. Red-rifle Adrenaline is instant, overrides cooldown, consumes one round per cast, and stacks +1 damage per cast up to 4× while rounds remain; its effect ends immediately at zero. Sedative is usable at any ammunition count; its chance is Low (20%) at 1 or fewer bullets, Medium (40%) at 2, and High (75%) at 3 or more. Blue rifle makes Sedative ignore its missed-turn penalty and consume one available bullet per attempt.

# INTERFACE AUTHORITY DOSSIER

## Scope

Interface Authority owns the browser-facing presentation and interaction layer. It presents gameplay data and routes player commands to the relevant gameplay authorities; it does not own gameplay state, combat rules, progression, world movement, or item transactions.

## Obelisk Talk encounter interface

When the active Talk target is the Obelisk, the Player command menu replaces Give / Refuse / Attack with **Craft**, **Fuse**, **Distill**, and **Transmog**. Craft is disabled below 500 Gold; Fuse is disabled below 1,100 Gold. Distill opens the Obelisk panel with one action per regular or Lucky Tarot in Inventory. Transmog opens the panel with valid Spellbook + Tarot pairs. Both inputs are validated and consumed by Gameplay State, not by the Interface. The panel reports the 20% Accessory / 40% unowned Spellbook / 40% failure outcome model and returns to Talk after successful Distill/Transmog. A failed Transmog closes the Talk encounter as CORE relocates the Obelisk. The Interface does not roll probabilities, award items, heal resources, clear Conditions, or move the Obelisk. See the [canonical Obelisk dossier](../07_GAMEPLAY/TALK/Obelisk.md). Interface Authority version: **1.26.62**.

## Map selection preview

The map selector renders its selected map from the same `DUNGEON_BUILDER` parser functions used by runtime map loading. It reads the selected map's sidecar format and optional dungeon ID from the session `mapLedger`, fetches only that map's declared dungeon manifest, and parses the matching `.mapdata` or legacy `.objects.json` sidecar to display authored placements, Player start position, and transitions. It does not scan every dungeon manifest for each preview. The preview is a logical tile view rather than a scaled raw BMP; strict palette and sidecar validation remain shared with runtime loading. Map confirmation and launch behavior are unchanged. Interface Authority version: **1.26.87**.

## Main Menu Help reference

The Main Menu Help is a browsable reference library inspired by the information architecture of Civilization VI's Civilopedia. It uses three levels of navigation:

1. **Major categories** appear as tabs across the top.
2. **Topic entries** for the selected category appear in a navigation index.
3. **The article pane** presents the selected topic's explanation, grouped under short section headings.

The six categories are:

- **Getting Started** — Welcome, Character Select, Beginning a Run.
- **Player** — General Player Abilities, Player Stats, Level Up and Experience, Classes and Disciplines.
- **Combat** — Turn Order, Combat Action Types, Inspect and Guard, Defeat and Retry.
- **Companions** — The Companion Party, Calling and Dismissing Yōma, Dog, Hunter's Hound, Summoned Charm Yōma.
- **Exploration** — Movement and Encounters, World Maps and Transitions, Talk Encounters.
- **Items & Equipment** — Spellbooks, Yōma Charms, Tarots and Lucky Tarots, Inventory and Equipment.

The reference is available from the Main Menu before a run. Category and topic navigation replace the article in place. The Help screen uses a dedicated expanded menu-panel layout rather than the narrow default Main Menu panel. Category tabs remain in a horizontal strip across the top (with horizontal scrolling when needed); the selected category's entries stay in a vertically scrollable left sidebar; the selected article occupies the independently scrollable main pane. The Help panel and its navigation controls explicitly retain pointer interaction. The two-column sidebar/article structure is retained on narrow screens with compact sizing.

- Dosa Light and Dark are opposing balances, clamped from 0 to 5. Gaining an amount on one side subtracts the same amount from the other; equal values are Neutral. Remaining at either cap for two complete Player turns causes 1 damage at the following Player-turn start and resets both balances. Dog's Gnash consumes the dominant balance: Dark grants a 20% second hit; Light grants a 20% chance to restore 1 Player HP on a damaging hit.

## Dog recovery controls

- Dog's Discipline presents the balance-colored wolf silhouette with three red eyes overlaid: open while awake and closed while hibernating. It also presents the Form 5 **TRANSFER** interface and—while Dog is hibernating—a live recovery display. **BRACE** appears in Dog's Combat Action list, not the Discipline tab. Brace costs 0 MP, has a 2-turn cooldown and 1-turn duration. Positive damage taken while active has a 40% chance to trigger free Swipe if Dog survives. A damaging reactive Swipe has a 75% chance to trigger Great Hunt and a separate 75% chance to find a Mirror charge under Light dominance or a Lantern charge under Dark dominance, granted at the next Player-turn start. Neutral balance gives no reward. The former Light healing and Dark Freeze effects are removed. Brace does not redirect aggro or prevent fatal damage; Hibernate begins at 0 HP.
- Hibernation status includes Dog's current HP, the balance-colored wolf silhouette, and the remaining combat turns or successful world movement steps until Dog reaches 50% MAX HP. Combat revival triggers Swipe; world revival has no automatic action. No manual Awaken / Hidden Potential control is presented.
- Mystic Arts presents the Light/Dark balance wheel with **EMBALM** (left, 파), **OSMOSE** (center, ☯), and **PURIFY** (right, 봉). Its beige spiral field shifts toward purple as Dark dominates, gold as Light dominates, and grey when the balance is Neutral. Separate Light and Dark gauges display their current values. The tab explains reciprocal gains (Light removes the same amount from Dark; Dark removes the same amount from Light), equal-value Neutral, the 0–5 bounds, and the two-turn cap backlash. **FUSE TAROTS** is a shared Inventory function for every Player and opens its two-slot fusion interface.

## Hunter Combat actions and Hunt Collection

Hunter's Player Combat menu includes Mark, Shoot, and Poach as normal class actions. Shot Correction appears only while Mark is active and Hound is available; selecting it queues a shot that fires automatically at the start of Hound's next turn. The shot receives Mark's +1 Companion damage bonus and adds +1 damage; normal Shoot is unchanged.

## Hunter Hunt Collection

Hunter's HUNT Discipline tab contains Bodyguard and Assault, followed by a fixed 3×3 Collection grid. Each occupied slot displays a glyph keyed only to the Hide's source Yōma physical size (Small, Medium, Large, or X-Large); empty slots remain visible. Poach is not rendered in the Discipline tab: it is a Hunter Player Combat action. The Combat action is disabled when all nine Collection slots are occupied. Each Hide is sold individually through the existing Merchant Hide sale action; selling one frees a slot.

## Options service window

The header **OPTIONS** service opens the shared Service Panel window. Its content contains five peer tabs: **Return to Main Menu**, **Audio**, **Visual**, **Controls**, and **Reset Run**. Selecting a tab switches the content shown in the window without closing it. Return to Main Menu and Reset Run each display a Yes / No confirmation and continue to use CORE's existing session lifecycle commands. Audio and Visual remain TBD placeholders. Controls documents W/↑ forward movement, S/↓ 180° turn, A/← left 90° turn, D/→ right 90° turn, and Eye-drag free-look with release returning to Player-forward view.

## Content and authority rules

- Help articles explain established player-facing behavior; they do not create or modify gameplay rules.
- Player Stats Help defines additive category scaling: `Final Damage = Base Damage + (Relevant Stat × 0.10)`. The stat categories are WIT for Spells, SOUL for Discipline abilities, HUMANITY for Companion damage, and MIGHT for Player Class Abilities.
- CORE and Skill Execution apply the additive primary-stat contribution in the implemented Player Class Ability, Discipline Ability, and Companion damage routes. WIT remains the assigned stat for Player Spell damage; no currently connected Player Spellbook Spell deals direct damage.
- Gameplay dossiers remain the detailed source of truth for stats, progression, combat, Companions, items, movement, and encounters.
- Shared Player Abilities and Player Stats remain in Help rather than the Character Select lower-right information area.
- Character Select retains the four starting stats inline with the class name and class title, beneath PLAYER CLASS//01.
- Dosa Character Select presents exactly two Disciplines, **Mystic Arts** and **Dog**, matching the two peer tabs in the live Discipline sidebar. Occultism and Purification are shown as internal Mystic Arts branches, not separate Disciplines. Mystic Arts details include Embalm, Purify, Osmose, and the Light/Dark cap backlash; Dog details include Brace / Great Hunt, automatic Hibernate recovery, and Form 5 Spellbook Transfer.
- During a summoned Charm Yōma's Companion slot, **END TURN** resolves its profile-defined automatic action; there is no **ACT** ability. **GUARD** remains a selectable alternative and consumes that Yōma's slot. Passive traits remain active without manual activation. Inventory exposes **INVOKE** only for Charms whose summoned Yōma profile defines an outside-combat effect; Invoke consumes one durability use.
- During a Dosa run, the sidebar exposes separate **MYSTIC ARTS** and **DOG'S DISCIPLINE** tabs. Dog's Discipline presents the balance-colored wolf silhouette with the three-eye awake/Hibernating glyph, the live Hibernation display, and the Form 5 Transfer interface. Brace is presented in Dog's Combat Action list. Fuse Tarots is not part of a discipline; it is available from Inventory for every Player outside battle.
- The shared Inventory exposes Fuse Tarots outside battle, with two regular Tarot slots, a 50/50 Lucky Tarot preview, and a FUSE transaction. The Form 5 Spellbook Transfer interface remains in Dog's Discipline, including Condition selection and Yes/No replacement.
- Inspecting a locked red-edge door displays its description in a Yes/No key-use prompt. Yes opens Inventory restricted to KEY items, each with a **USE KEY** action; No is handled by CORE and turns the Player away from the door. The Interface does not validate key compatibility or change door state. CORE consumes a matching key and unlocks the door without opening it; wrong keys remain in Inventory. Inspecting an already-unlocked green-edge or key-unlocked red-edge door starts the shared Talk encounter. Its heading is **TALK // DOOR**, and its sole action is **OPEN**. The Interface only presents/routes that action; CORE and World Authority perform the state change.
- Article text is escaped before insertion into the Help article pane.
- Interface Authority version: **1.26.96**. The key-only door Inventory continues to classify legacy key records by canonical key name even when their category/type metadata is incomplete.

## Verification

Source-level JavaScript syntax checks and static interaction-path assertions passed for the revised Dog's Discipline panel, shared Inventory Fuse Tarots action, and existing locked-door prompt/key selection flow. The door interaction checks cover both-side door metadata, KEY-only Inventory, matching-key validation, key consumption on successful unlock, wrong-key rejection, separate unlock/open stages, and the Talk-menu OPEN action. Browser visual/interaction testing and in-game gameplay testing have not been performed.


## Exploration Eye HUD — Interface Authority 1.26.2

The Eye is presented as a free-floating control at its existing screen position, centered horizontally 152 px below the top of the interface. The circular Compass dial, graduated band, degree marks, ordinal labels, and bearing pointer have been removed. A single cardinal letter (N, E, S, or W) appears directly beneath the Eye and follows the camera's current heading, including temporary Eye look.

The Eye retains its existing pointer-drag free-look, ±30° horizontal and ±45° vertical limits, spring return, camera recentering, movement lock, three-tile observation ray, line-of-sight behavior, and Combat/Talk unavailability. Its observation tooltip is hidden by default and appears only while the Eye's center ray is over a registered inspectable object. It disappears immediately when no inspectable target is under the Eye. Current registered targets remain authored torches, loot chests, and locked doors.

The tooltip is view-based, not mouse-cursor-based. It updates from the live target description and does not write to the Event Log or Gameplay State. Existing forward Inspect and the World Map minimap remain separate and unchanged. The Eye remains an orientation/inspection instrument only; no objective, quest, destination, or enemy-tracking markers are provided.


## Options dropdown — Interface Authority 1.26.9

The **OPTIONS** service-tray button is itself the dropdown control. Pressing it exposes the five entries directly beneath that button: **Return to Main Menu**, **Audio: TBD**, **Visual: TBD**, **Controls**, and **Reset Run**. There is no second Options-menu button or nested entry list inside the Options panel. Selecting an entry closes the dropdown and opens its content in the service pane.

**Return to Main Menu** and **Reset Run** open Yes/No confirmation prompts. Return to Main Menu issues `session.returnToMenu`; after CORE resets the complete session, the Interface calls `window.refresh()` when available or reloads the page to return to the Main Menu. Reset Run issues `session.resetRun`; CORE clears active battle and run-local state, resets Gameplay State and encounter/world systems, and returns the Player to the current instance's authored starting position/facing without reloading or leaving that instance. Both are available during active combat. Choosing No preserves the current run. **Controls** opens the technical keyboard movement/turning and Eye free-look reference, including movement locks. **Audio** and **Visual** show TBD placeholders; no settings behavior is implied. The dropdown uses the existing service-tray palette, border, typography, and hover treatment.


## Mercenary Bullet Arts graphics — Interface Authority 1.26.10

The combat menu's Bullet Arts panel now uses inline vector graphics rather than CSS pseudo-element approximations. The rifle is a recognizable side-profile sniper silhouette with a stock, receiver, scope, grip, barrel, and supporting detail. Its neutral metal finish changes to red after Fire Shot or blue after Ice Shot and retains the last-fired state. Four individual recessed receptacles use separate cartridge-shaped SVG glyphs; loaded cartridges are rendered in illuminated brass/gold, while empty wells remain dark and outlined. The graphic is presentation-only and appears only in the Bullet Arts Discipline tab: the four-slot fill is read from encounter-local Bullet Arts state, and firing continues to consume one shared abstract bullet. The inline SVGs require no external image files or additional gameplay authority.

Source-level markup/CSS checks completed. Browser rendering and responsive visual inspection have not yet been performed.


## Player Discipline construction

The Player Discipline sidebar follows one class-independent construction process. Character Select selects the class; the selected class's Discipline catalogue determines the named tabs. Each Discipline is a peer tab in the same fixed sidebar. Dosa is the proof of concept: **MYSTIC ARTS** and **DOG'S DISCIPLINE** are separate tabs, while the Occultism/Purification wheel remains the designed content within Mystic Arts. Mercenary's **COMBAT STIM** and **BULLET ARTS** are likewise separate Disciplines, not sections grouped under one tab. Hunter's Hound status remains a Companion panel rather than a Player Discipline. Class differences change the number, names, and content of tabs, not the construction or placement of the Player interface.


## Player Discipline tabs — Interface Authority 1.26.41

The Discipline sidebar uses one class-independent construction process while allowing class-specific presentation groupings. Dosa remains the reference implementation: **MYSTIC ARTS** is one designed panel containing its Occultism/Purification wheel, while **DOG'S DISCIPLINE** is a separate tab. Hunter's **HOUND STATUS** remains a separate Companion panel, not a Discipline. Mercenary exposes **COMBAT STIM** and **BULLET ARTS** as separate tabs; Bullet Arts carries the rifle silhouette and four live receptacles only in its Discipline panel and contains Craft Bullet. The Player Combat menu contains no rifle or Discipline graphics. Combat Stim commands remain confined to the Combat Stim tab. Brawler exposes one **STANCE** tab for Guard / Neutral / Killer status, Grit / Release / Grin controls, and the live Counter gauge; Pummel, Stinger, and Athletics appear in the Player Combat action menu. Athletics is Neutral-only. Pugilism remains a skill grouping, not a separate sidebar tab. Gambler and Soul Etcher retain their own Discipline tabs. Gambler's Player Combat menu presents Take Cover in place of shared Guard. The Miser tab presents three glyph buttons in one horizontal row, ordered Haggle → Bribe → Extort: an upturned hand for Haggle, a waving hand for Bribe, and a pointing finger for Extort. Selecting Bribe opens a dedicated offer panel. For each eligible Unit, Swarm, or Stalker, it presents three vertically stacked cost buttons (333 / 666 / 999 Gold), each showing its cost and base success chance; an offer is disabled when the Player's current balance is insufficient. Selecting an offer submits the existing Bribe action; this changes the selection flow, not Bribe mechanics. The offer controls display base chances: 333 Gold (Unit 40% / Swarm 20% / Stalker 0%), 666 Gold (75% / 40% / 20%), and 999 Gold (100% / 75% / 20%). The effective chance is further scaled by the Player's current HP / maximum HP; the panel displays the base chance, not the scaled result. The [canonical Miser path dossier](../07_GAMEPLAY/COMBAT/Player/Classes/GAMBLER/miser.md) records the discipline's complete rules and runtime path. Class-specific content changes; the fixed Player sidebar construction does not.

Source-level inspection completed for catalogue-to-tab routing and class fallback. Browser visual/interaction and live gameplay testing were not performed.


## Gambler 12 Chambers paired cylinders — Interface Authority 1.26.45

The 12 Chambers Discipline presents two front-facing six-chamber cylinders, each reduced to two-thirds of the prior display size. The Sharpshooter cylinder sits lower-left and displays the actual event-loaded glyphs in their authoritative slots; empty chambers remain vacant. The Gambler validator cylinder sits upper-right. When 12 Chambers is ready, CORE prepares one random validator glyph in one random chamber and publishes its state to the Interface; the loaded bullet displays only a **?** glyph, concealing the validator outcome from the Player. The question-mark bullet is the only activation control. Clicking the bullet invokes the existing 12 Chambers action. CORE consumes the prepared validator, resolves the existing random Sharpshooter chamber after three counterclockwise revolutions, and publishes the actual landing index and glyph. The Sharpshooter cylinder animates three revolutions and settles with the actual landing chamber aligned at the top and highlighted. The Gambler validator remains a **?** throughout the three-revolution animation. CORE carries the consumed validator glyph and chamber index with the authoritative landing record; when the Sharpshooter cylinder's animation ends, the Interface reveals that exact glyph in the Gambler cylinder and updates its accessible label and result status. If the spin has not completed, the pick remains concealed. A mismatch or empty landing remains a mismatch; a match invokes the established chamber effect and explosion. Both displays are read-only apart from the Gambler bullet's action command: the Interface does not generate validator glyphs, select landings, load or consume Sharpshooter rounds, or resolve combat effects.


### Post-spin validator reveal — Interface Authority 1.26.46

The Gambler cylinder retains the loaded question-mark bullet after activation. The Sharpshooter cylinder's three-revolution animation is the reveal gate: only its matching `animationend` event changes the Gambler bullet to the exact validator glyph supplied in CORE's landing record. The result remains concealed during the spin, including in accessible labels and title text. The Interface does not infer or reroll either cylinder result.


### Sharpshooter cylinder mechanical rotation — Interface Authority 1.26.47

The Sharpshooter cylinder rotates as a chamber face around a stationary central axle pin. The six chamber openings and loaded rounds rotate together beneath the fixed pin. The three counterclockwise revolutions use a 2.8-second motion profile: sustained rotation followed by progressively tighter deceleration and a precise final alignment to the CORE-selected landing chamber. The final landing and validator reveal remain synchronized to the cylinder animation's completion event. Reduced-motion preferences shorten the visual spin while preserving completion behavior.


### 12 Chambers dice-pip round glyphs — Interface Authority 1.26.48
- Both cylinder faces now render round identity as dice-style pips: Devil 3, Empress 4, Tower 5, Judgement 2, Hierophant 6, and Fool 0 (blank face).
- The Gambler's concealed validator remains a question mark until the Sharpshooter spin completes; the reveal then uses the matching pip face. Gameplay state and resolution are unchanged.


## Dosa and Dog identity routing — Interface Authority 1.26.52

The Interface recognizes the Player class ID `dosa` and Companion actor/state ID `dog`. The Mystic Arts and Dog's Discipline panels, Dog's battle status, command routing, Companion turn controls, Tarot/Spellbook interactions, and recovery presentation consume the canonical names.

The Dosa Player Combat menu presents **Lantern** and **Mirror** instead of shared Guard. It displays each command's remaining encounter charges (3 Lantern / 2 Mirror at battle start), disables exhausted commands, and disables Mirror while its next-hit protection is already armed. These counters are read from the active Player battle participant; the Interface does not create or spend charges. The Mystic Arts wheel reads persistent Player Light/Dark balance from Gameplay State and only presents it; CORE owns all balance changes and dominance effects. Every gain shifts the opposing value down by the same amount, and equal values display Neutral. Purify and Osmose are direct Purification commands, with their availability reflected by Mirror charges and Player resources. Interface Authority version: **1.26.65**.


## Dosa Help and shared Inventory actions — Interface Authority 1.26.59

The Dosa Help catalogue mirrors the active Discipline catalogue: Occultism lists Embalm; Purification lists Purify and Osmose. Fuse Tarots is not listed as a Dosa ability because it is a shared Inventory function available to every Player outside battle. Its two-slot fusion UI accepts two distinct regular Tarots with one stored skill each and previews equal 50/50 retention. Transmog is absent from active Help, Inventory context actions, and Discipline presentation; its former concept is WIP-only. FEED DOG appears only on Unstable Talisman inventory items for an eligible Dosa run with Dog present. Tarot and Lucky Tarot items may expose INFUSE INTO DOG separately when Dog's Form 10 Infuse capability is present.


### Dog silhouette eye placement

The Dog silhouette overlays three red eyes. The left and right eyes are positioned 3 px lower than their previous placement; the center eye retains its original position. The same offsets apply to the open/awake and closed/hibernating glyphs. Interface Authority version: **1.26.68**.


## Soul Etcher Body Horror graphics and Action Commands — Interface Authority 1.26.74

The Soul Etcher Body Horror Discipline panel places a custom anatomical Heart SVG to the left of two clone-growth slots. The Heart fill is proportional to current Player HP / MAX HP and is greyed out and disabled when no living clones are present. Clicking it invokes the registered Body Horror Heart discipline action: spend 1 Player HP, restore 1 HP to each living clone, and consume the Player action. The two slots mirror actual Companion slots and show custom stage glyphs for Pound of Flesh, Organelle, and Perfect Clone, with live HP fill gauges, current HP, Organelle growth progress, and Perfect Clone Genetic Hardening. Battle Authority participant-added updates refresh the party strip and Discipline panel immediately, so Split Off's Pound of Flesh occupies both its real Companion slot and mirrored clone slot at Player-turn start; its action remains deferred until Companion phase. When a clone reaches 0 HP, Battle Authority removes it immediately and the subscription refresh clears both mirrored slot displays. Non-clone Companions are shown as occupying the relevant slot. The shared Player Combat Action Commands list renders Soul Etcher Shoot, Absorb, and Point through the same class-ability loop used for Dosa Lantern and Mirror. Absorb is disabled without a living Companion; Point is disabled when Player HP is below its 3-HP requirement. Split Off is not shown as a command; its automatic HP loss is reflected in the Heart. Browser visual and pointer testing have not been performed.





## Soul Etcher Heart result and health feedback — Interface Authority 1.26.75

The Body Horror Heart displays a black `+` in its upper-left corner after a successful Player-cast Absorb and a white `−` after a failed Player-cast Absorb. No result glyph is displayed before the Player has cast Absorb. Every Player HP decrease triggers a brief white `−` flash; every Player HP increase triggers a brief black `+` flash. A health-change flash temporarily takes precedence over the stored Absorb result marker, then the latest Absorb result is shown again. Result metadata is written only for Player-cast Absorb; automatic Organelle casts do not alter the Player's marker. The Interface detects health changes from Battle Authority Player participant snapshots, so the feedback is independent of the source of damage or healing. Source-level checks only; no browser visual or in-game animation test was performed.


## Character Select viewport layout — Interface Authority 1.26.78

Character Select uses a viewport-fitted panel rather than a vertically scrollable information card. Its class selector, class identity and starting-stat header, class abilities / Player Combat actions, and every Discipline description are arranged inside the visible window. The card and child columns use compact responsive type and spacing, with no internal vertical scrolling. The class overview and Discipline loadout remain visible together; the class selector reflows to three columns on narrower screens.

The Character Select navigation is a fixed two-column footer. RETURN TO MAIN MENU is anchored at bottom-left; CONTINUE TO MAP SELECT is anchored at bottom-right. Both controls retain their existing data-menu-action routing, so this is a presentation/layout change and does not create a new selection transaction or alter map confirmation.

The Soul Etcher class reference includes the complete Homunculus Arts loadout: three-shard Player Crystal Facets, Enemy Crystal Stacks / Stun buildup, Crystallize / Process, Point's Player-facet clearing interaction, and Prime; Detonate is a separate Class Action Command; Point remains independent while Primed. Only successful Player or Perfect Clone Shoot hits generate Player facets; generation is Low Chance (20%) per successful hit while Crystallize is inactive and guaranteed while active. Enemy Crystal Stacks and their Stun buildup expire two turns after their latest application. Prime costs 1 MP without consuming the Player turn, preserves normal Companion actions while granting all living Companions +1 damage on their next Companion turn, and causes a Primed Companion killed before Detonate to deal 1 damage to its attacker. Detonate becomes available as a separate Class Action Command on the first Player return after the Primed Companion phase and uses Player facets consumed + surviving Primed Companions. Point retains its independent command and behavior. The live crystal counter labels the resource PLAYER FACETS. Body Horror remains separately listed. The class card describes the approved rules rather than the former Tarot-only summary.

Source update: Interface Authority 1.26.78. Source-level inspection only; no browser viewport, touch-device, or in-game visual test has been performed.

## Soul Etcher Discipline description presentation — Interface Authority 1.26.79

Character Select omits the introductory description paragraph from both Soul Etcher Discipline entries (Homunculus Arts and Body Horror). Their Discipline names and complete ability descriptions remain visible. Other Player classes retain their Discipline description paragraphs. This is a presentation-only change; in-combat Discipline panels and gameplay behavior are unchanged. Source-level verification only; no browser visual test was performed.


## Soul Etcher in-game Discipline presentation — Interface Authority 1.26.80

The in-game Homunculus Arts and Body Horror Discipline tabs no longer render their explanatory paragraph blocks. Homunculus Arts retains the live three-shard crystal display and Crystallize / Process and Prime controls; Detonate is presented separately in the Player Action Command menu when ready. Body Horror retains the live Heart and two clone-growth slots. No gameplay behavior, controls, or other classes are changed. Source-level verification only; no live in-game visual test has been performed.


## Soul Etcher Body Horror vertical layout — Interface Authority 1.26.81

The in-game Body Horror Discipline now presents the Heart as a large, centered glyph. Player health is overlaid on the Heart as a two-decimal normalized value (current HP divided by maximum HP; 1.00 represents full health), with no HP label. The two clone-growth slots are arranged side-by-side beneath the Heart, connected to it by a branching pair of visible wires. Existing Heart interaction, health-change / Absorb markers, clone stage details, and live slot occupancy remain intact. Source-level verification only; no live in-game visual test has been performed.


## Soul Etcher anatomical Heart glyph — Interface Authority 1.26.82

The Body Horror Heart is enlarged from its previous 156 px glyph to a 212 px glyph in a 224 px interaction area. Its SVG now depicts a more recognizable anatomical human heart, including the major vessels, ventricular contours, septum, and coronary vessels. The existing proportional health fill, normalized decimal Player-health overlay, disabled state, and Absorb / health-change feedback markers are retained. The two clone slots remain beneath the Heart with their branching wire connection. Source-level verification only; no live in-game visual test has been performed.


## Soul Etcher Heart glyph revision — Interface Authority 1.26.83

The Body Horror Heart glyph has been redrawn as a larger, more clearly anatomical heart with an aortic arch, pulmonary trunk and branches, vena cava, broad myocardium, ventricular separation, and coronary surface detail. The 272 px glyph sits in a 284 px interaction area, making the Heart visibly wider than either individual clone slot. The SVG contains no HP readout; the normalized two-decimal HP value is a separate HTML text element over the Heart. Health gain / loss feedback is likewise a separate + / − indicator. The live proportional health fill, disabled state, Heart action, and clone-slot wiring remain intact. Source-level verification only; no live in-game visual test has been performed.


## Soul Etcher responsive Heart SVG — Interface Authority 1.26.84

The Body Horror Heart SVG now renders at the full width of a responsive interaction container, up to 360 px, using its native 6:7 aspect ratio. The container flexes down to the available panel width rather than forcing a fixed 284 px square; the SVG itself scales to fill that container. The separate normalized HP text and + / − feedback indicators, Heart interaction, and clone-slot wiring are unchanged. Source-level verification only; no live in-game visual test has been performed.


## Soul Etcher anatomical Heart image — Interface Authority 1.26.85

Removed the custom-drawn Heart SVG and replaced it with a high-resolution anatomical heart PNG from NIH BioArt (NIAID; Ryan Kissinger), served through Wikimedia Commons. The source image is 1,207 × 1,694 pixels and is identified as public domain in the United States. The image renders at its natural portrait aspect ratio, up to 360 px wide, with the interaction container taking the image's intrinsic height rather than imposing a square or fixed aspect ratio. The normalized two-decimal Player-health readout is a separate HTML text element over the image; + / − feedback remains separate HTML text. Clone slots and branching wires are unchanged. Source-level verification only; no live in-game image-load or visual test has been performed.


## Soul Etcher Heart image scale consistency — Interface Authority 1.26.86

The Body Horror Heart image uses the same 230 px maximum artwork width as the Homunculus Arts three-shard crystal graphic. The portrait image retains its intrinsic aspect ratio, so its height follows the source image rather than being forced to the crystal graphic's 150 px height. The Heart interaction area uses the same 230 px width cap; the normalized health readout and feedback remain separate HTML elements. This replaces the previous 360 px sizing target. Source-level verification only; no browser visual or in-game rendering test has been performed.


## Map selection preview lookup optimization — Interface Authority 1.26.87

Map preview uses the selected map's `mapLedger` entry to resolve its optional dungeon manifest directly. It validates the manifest ID and floor membership, then honors the manifest sidecar format or the catalogue's standalone sidecar format. It no longer fetches every registered dungeon manifest sequentially for each preview. Source-level verification only; no browser preview test was performed.


## Soul Etcher Body Horror Heart artwork enlargement — Interface Authority 1.26.88

The anatomical Heart artwork and its interactive hit area now render up to 360 px wide, restoring the previously established larger presentation rather than constraining the image to the 230 px crystal-artwork width. The image retains its intrinsic portrait aspect ratio. The normalized Player-health readout, health-change feedback, Heart action, and clone-slot layout are unchanged. This affects only Soul Etcher's Body Horror Discipline tab; Homunculus Arts crystal sizing and all other Player classes remain unchanged. Source-level verification only; no browser visual or in-game rendering test has been performed.

## Soul Etcher Discipline SVG construction parity — Interface Authority 1.26.89

Homunculus Arts and Body Horror now use the same centered, content-sized graphic wrapper construction (`xan-homunculus-crystal-display`): a flex column, centered alignment, and 5 px internal gap. Both primary graphics are inline SVGs rather than mixed SVG/PNG formats. The Body Horror anatomical Heart is restored as an inline SVG with its native 180 × 210 viewBox, preserving its portrait proportions; it is hosted by the interactive Heart command so the normalized Player-HP overlay, Absorb result marker, disabled state, and action routing remain intact. The Heart graphic uses the same 230 px maximum width as the Homunculus crystal. Clone wiring and slot presentation are unchanged. Source-level verification only; no browser visual or in-game rendering test has been performed.


## Soul Etcher polygonal Heart glyph — Interface Authority 1.26.90

Replaced the anatomical Body Horror Heart artwork with a polygonal heart built from SVG polygons, mirroring the same `createSoulEtcherSvg("polygon", { points, fill, stroke, "stroke-width", "stroke-linejoin" })` construction used by the Homunculus Arts green crystal. The angular heart silhouette and internal facets use the existing active red palette and disabled grey palette. The interactive Heart control, normalized Player-HP overlay, Absorb / health-change result markers, responsive sizing, and clone-slot wiring are unchanged. Source-level verification only; no browser visual or in-game rendering test has been performed.


## Soul Etcher live Heart meter and HP transfer control — Interface Authority 1.26.91

The Body Horror polygonal Heart is rendered as a background image whose clipped red blood fill rises and falls with the Player's current HP / maximum HP ratio. The white mechanical-counter readout displays current HP as current / maximum and is itself the only clickable Heart control; it transfers 1 Player HP to each living clone through the existing ability.body_horror_heart route. The readout has no border, frame, panel, or button surface. The Heart remains visible with no living clones, while the readout is disabled when transfer is unavailable. Absorb / health-change feedback markers and clone-slot wiring remain intact. Source-level verification only; no browser visual or in-game rendering test has been performed.

## Soul Etcher Body Horror inline Heart rendering — Interface Authority 1.26.92

Changed the Body Horror Heart to follow the Homunculus Arts crystal's actual SVG rendering pattern: the Heart is now a styled inline SVG child of the centered Discipline graphic wrapper, rather than an SVG serialized into a CSS background image. Its SVG width is constrained to the same 230 px maximum and remains responsive, with its native 180:210 viewBox ratio determining height. The clipped red blood fill, polygon facets, white unframed current / maximum HP command overlay, result markers, Heart action route, and clone-slot wiring are preserved. Source-level verification only; browser visual and in-game rendering tests remain outstanding.


## Soul Etcher normalized Heart HP readout — Interface Authority 1.26.93

The Body Horror Heart's white mechanical-counter readout now displays the normalized Player HP ratio as a two-decimal value from 0.00 to 1.00, where 1.00 represents 100% HP. The displayed value and clipped red blood fill use the same clamped current-HP / maximum-HP ratio, so both track proportionally together. A missing or non-positive maximum HP resolves to 0.00. The readout remains the unframed clickable Heart transfer control; its accessible label retains the actual current and maximum HP values and percentage.


## Soul Etcher Heart six-decimal HP readout — Interface Authority 1.26.94

The Body Horror Heart's normalized HP readout now carries six decimal places of precision. The primary counter displays the first four decimal places (for example, 0.4625); a smaller superscript micro value displays the remaining two digits (46), representing the same six-decimal ratio (0.462546). Both portions are formatted from the same clamped current-HP / maximum-HP ratio that drives the blood fill. The micro value is part of the same unframed clickable Heart transfer control; the accessible label continues to announce actual HP and percentage.

XMAP map-selection thumbnails are keyed by the archive ID, not the individual floor ID. When a map is selected, the Interface resolves the archive's designated `previewFloor` snapshot and generates it on demand if the persistent cache is empty. Every floor entry in the same XMAP uses that archive thumbnail; the camera pose comes from that floor's `previewPlayer` marker.


## Service Panel availability in the Main Menu — Interface Authority 1.26.112

The Service Panel gear and opened header remain available while the Main Menu is active. The Main Menu no longer applies its header-hiding rule to the Service Panel. The gear opens the header and the selected service pane above the Main Menu; service navigation and existing service actions remain usable. Gameplay movement dismissal remains disabled while the Main Menu is active, so navigating menu controls does not unexpectedly close the Service Panel. Source-level verification only; no live browser or menu interaction test has been performed.

## World object references in runtime log text — Log Book specification

When runtime-displayed log text references an object or interaction point handled by World, that object's name is presented as a **gold clickable link** inside the sentence. The rest of the sentence remains in its normal text styling. This includes World-handled objects such as false objects and doors.

Clicking the gold text highlights the exact referenced object in the world. This is a presentation-only interaction: it does not alter the object's state, behavior, interaction rules, or persistence ownership.

There is no separate manual Mark Object function. The inline World-object reference itself is the affordance for highlighting. World remains the owner of the object; Runtime remains the owner of its applicable log segment; Interface/UI/UX only renders the reference and presents the highlight interaction.

This section records the approved Log Book behavior and is not an implementation claim.


## World object reference bridge status — 2026-12-28

World Authority **1.16.0** now exposes stable-ID reference lookup and presentation-only object highlighting. Interface can consume these through `getObjectReference(id)` and `highlightObject(id)` once the Log Book renderer is wired. Structured Runtime reference fields and inline link rendering remain outstanding; this World-side API does not claim the Log Book is implemented.


## Log Book — Interface Authority 1.27.1

The Log Book is a separate presentation window opened by its own scroll glyph beside the Service Panel gear. It is independent of the Service Panel and contains Runtime, UI/UX, Gameplay, and World tabs. Runtime has separate Talk, Inspect, and Notification/Party subtabs. The window reads owner-provided sections; it does not create a duplicate event store or take ownership of their records.

- Runtime entries are injected from the three segments of the single Runtime persistence file. CORE adds structured `worldReferences` IDs to Runtime event results when an event refers to a World observation target. Interface resolves the IDs through World and renders the corresponding object label as a gold inline link; surrounding event text remains ordinary log text. Clicking the link delegates to World Authority **1.16.1** and World Instance **1.7.22** through `highlightObject(id)`.
- UI/UX displays the retained UI/UX persistence event history, current persistence status, and latest event. Its **Refresh UI** action rereads current live Gameplay, World, and Runtime authority state and rebuilds the presentation without reloading the page, resetting the session/run, or restoring an older snapshot.
- Gameplay displays the canonical Gameplay Event Log and includes a message-speed control. This affects only cosmetic message reveal pacing, not combat, turn timing, or gameplay state. The speed value is retained in the Interact UI/UX presentation snapshot.
- World displays the World persistence model's current field-object and runtime-record sections. Active field-object names are also rendered as gold inline links and delegate highlighting to World Authority; unavailable or hidden objects remain ordinary text.

The scroll glyph/window is independent of the Service Panel. The Service Panel remains hidden by default and the header remains hidden by default. Log Book open state is transient and is not retained as a persistent UI setting.

Chromium integration test passed in GitHub Actions run **250**, verifying the Log Book DOM, all tabs/subtabs, Runtime and World field-object links, World-link click delegation, message-speed persistence, UI/UX history rendering, and Refresh UI. GitHub Actions run **252** additionally verified that Refresh UI rereads the latest Runtime segment without changing Gameplay session state or reloading the page. Full live-game visual/transition verification remains outstanding.


## Log Book glyph

- Authority version 1.27.2 uses a distinct open-book line graphic for the Log Book control. It no longer shares the Event Log's stacked-lines glyph (`▤`).


## Battle and Map Log Book sections — Interface Authority 1.27.3

The former combined Gameplay Log Book tab is split into **Battle** and **Map**. Both read the canonical Gameplay Authority event log without duplicating or relocating its data: entries with type `combat` appear only in Battle; all non-combat entries appear only in Map. The Event Log continues to display the complete Gameplay event sequence. The cosmetic message-speed control is available in both sections and affects presentation animation only.


## Diagnostics tab — Interface Authority 1.27.5

The Log Book includes a **DIAG** tab for lightweight in-game recovery and capture.

- **Capture FPS** starts a requestAnimationFrame-based frame-rate measurement. The live FPS readout appears beside the Log Book glyph while capture is active; stopping capture removes it.
- **Download Logs (.ZIP)** exports the current Gameplay Event Log, all three Runtime history segments, and UI/UX history as separate JSON files in a ZIP archive. It does not export or mutate World/gameplay state.
- **Refresh Logs** re-reads the latest available Gameplay, World, Battle, Runtime, and UI/UX authority state and rebuilds the cached views. It preserves persisted histories and uses their latest available records as the refreshed starting data. It does not clear persisted histories, reset gameplay, change World state, or interrupt running services.

Diagnostics is a presentation/debug surface; it does not own or mutate the persistence sources it reads.


## Diagnostics tab — current implementation

The Log Book includes a top-level **DIAG** tab. It provides Capture FPS, Download Logs (.ZIP), and Refresh Logs. Capture FPS uses a requestAnimationFrame measurement and shows a live readout beside the Log Book glyph while active. Download Logs exports the available Gameplay, Runtime, and UI/UX histories as separate JSON files in a ZIP archive. Refresh Logs rereads current authority state and rebuilds cached views without clearing histories, resetting gameplay, changing World state, or interrupting running services.

Diagnostics is a presentation/debug surface; it does not own or mutate the persistence sources it reads. Interface Authority source version: **1.27.18**.

## Actor-state Press Turn glyph presentation — specification

The existing top-edge, unframed diamond Press Turn display remains hidden outside active combat. Each glyph is rendered from its explicit actor ID association in the latest Turn snapshot and the matching participant state from Battle. Interface must not infer glyph ownership from its position in a side's row or from aggregate Press Turn counts.

- **Active actor:** show a faint, feathery beige outline around that actor's glyph while their action is in progress.
- **Wounded:** show a slowly flashing / pulsing feathery beige outline when the actor's HP is **50% or less of maximum HP**. Wounded is determined directly from the HP ratio, not a separate status condition.
- **Ailment:** slowly pulse the glyph yellow, replacing its normal Party blue or Enemy red color.
- **Dead or removed:** do not render that participant's glyph.
- **Normal:** retain the existing side color and spent / bonus visual treatment.

These treatments may coexist where applicable: the ailment pulse controls glyph color, while active / wounded states control the beige outline; the wounded outline uses the slower pulse treatment. Spent / bonus state remains visible and does not sever actor association.

All animation is decorative and must not alter Turn / Battle state, action availability, or combat behavior. This is a specification update only; implementation and visual / accessibility verification remain outstanding.


### Press Turn runtime presentation
- Glyphs are rendered from actor-registered Press Turn records; a missing, dead, or inactive participant suppresses its glyph.
- Active actor receives a faint feathery beige outline. HP at or below 50% of maximum receives a slow beige outline pulse. Damage-over-time and disabling conditions receive a slow yellow glyph pulse in place of the Party blue / Enemy red glyph color.
- When both wounded and ailment apply, yellow controls glyph color while beige controls the outline. Spent and bonus state remains per actor record.


## Actor-registered Press Turn glyph presentation — runtime implementation

- Interface Authority **1.27.14** renders each glyph from its registered Battle participant ID and the latest Turn snapshot. Missing, dead, inactive, or ineligible participants have no glyph.
- The active actor receives a faint, feathered beige outline rendered on an independent masked layer behind the diamond glyph. HP at or below 50% max HP adds a slow beige outline pulse. DoT and disabling conditions replace the normal Party blue / Enemy red glyph color with a slow yellow pulse. Active and wounded outlines remain visible independently of the glyph fill and ailment animation, including when the active participant is wounded or afflicted.
- Active DoT classification uses explicit damage-over-time condition types, `_burn` condition types, positive per-turn / per-round damage metadata, or the `damageOverTime` flag. Disabling classification includes Freeze, Mercenary Freeze/Stasis, Roar Stagger, Soul Etcher Stun, Hidden Potential Stun, Stun, Stagger, Concussed, Sedative, Abilities Sealed, and Subsume Latched/Active.
- Glyph presentation is cosmetic and does not modify combat rules. The unframed top-edge diamond layout remains hidden outside combat.


## Verification status
Interface Authority **1.27.14** contains actor-registered glyph rendering and an independent feathered beige outline layer for active / wounded states. Source-level checks confirm the active outline is not implemented through the glyph's animated filter and therefore is not suppressed by wounded or ailment animation. Live in-game visual appearance remains unverified.

- Interface Authority **1.27.14** retains the existing DoT and disabling-condition classification. Only active conditions pulse. Active and wounded beige outlines render independently of these yellow glyph-fill animations.


## Utility Box — Interface Authority 1.27.20

The former standalone Event Log panel is now presented inside the **Utility Box**, a compact resizable interface container in the existing Event Log position beneath the Map UI. Utility Box has two sibling tabs:

- **Event Log** — retains the existing general information feed and its existing event presentation.
- **Combat Data** — displays the currently selected living enemy's name, HP, MP when applicable, Affliction, and Status (Normal, Weakened, or Critical). Affliction lists only condition records explicitly identified as ailments. Status is read from explicit enemy metadata or critical / weakened condition types; the Interface does not infer Critical from an invented HP threshold.

The Utility Box retains the existing drag, resize, minimize, restore, and presentation-persistence behavior of the Event Log. Its active tab is transient presentation state. The Log Book remains a separate interface and is unchanged.

Interface Authority exposes setCombatDataTarget(participantId) for the targeting owner to supply or clear the currently selected enemy. The Dosa Embalm action now opens an eligible-enemy picker; choosing an enemy sets Combat Data attribution, switches Utility Box to Combat Data, and submits `occult.embalm.<participantId>`. The picker eligibility filter matches CORE: living enemies without an active Embalm mark. The general world-space targeting system and target attribution for other actions remain outside this pass.

Source-level verification only. Live browser layout, interaction, and target-selection integration remain outstanding.


## Enemy selection — Interface Authority 1.27.20

Dosa Embalm now enters a target-selection step rather than submitting a bare command. The picker lists living enemy participants that do not have an active Embalm mark. Selecting an entry attributes the selected participant to Combat Data, switches Utility Box to the Combat Data tab, and submits the existing `occult.embalm.<participantId>` command route. Cancel clears the pending selection and Combat Data target. Battle snapshot updates clear stale/dead selected targets and close a pending Embalm picker when no eligible targets remain.

This is the first action-specific use of the target-selection contract. It does not introduce world-space enemy hit-testing, anatomical targeting, or a universal target picker for all skills. Those remain subsequent targeting work. Source-level verification only; no live browser or in-game interaction test was performed.
