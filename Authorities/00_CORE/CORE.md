## Live Designer map-source retrieval — CORE_ENTRY 1.9.212

The runtime and authored-map source remain independent. CORE continues to receive the selected map-source branch and the source-index archive inventory from the published entry page, but all MAPS file requests now resolve against the **branch ref** itself rather than the immutable commit recorded in the index. Performance therefore reads the current contents of `Designer/map-suite/Authorities/03_GEOMETRY/MAPS/` when it starts, including updated XMAP archives and legacy map files, without requiring the source-index commit pointer to be refreshed for content changes.

The existing source-index remains responsible for branch selection and archive filename inventory; CORE retains the existing XMAP parser, registration ledger, archive cache, legacy BMP path, and Geometry/World construction flow. The immutable runtime-code commit remains unchanged. The jsDelivr fallback uses the same selected branch ref as the primary raw GitHub request, so fallback cannot silently return an older pinned map snapshot.

CORE_ENTRY: **1.9.212**. Static source routing verified; live browser fetch and rendered-world loading remain to be verified.

## Published source-index and immutable map loading — CORE_ENTRY 1.9.211

CORE keeps runtime code and authored map data on independent source revisions. The published entry page reads the repository's generated root `source-index.json`, which records each branch's immutable runtime commit, map-source branch and commit, and complete XMAP archive filename inventory. The Performance launch pairs `xanaduRef=Performance/garbage-collection` with `mapSource=Designer/map-suite`; both runtime code and map data are then loaded from the commits recorded in the source index.

CORE reads map files from the selected map-source branch's immutable commit, not from the runtime branch. The source-index XMAP filename inventory drives direct archive fetches from that commit; each archive is parsed by the existing Dungeon Builder parser and every floor is registered in the ordinary session map ledger. `catalogue.json` is now optional legacy BMP metadata only. If it is absent, malformed, or unavailable, XMAP retrieval and registration continue from the selected branch inventory. Legacy BMPs continue through catalogue metadata when present and the source-index BMP inventory otherwise.

The Performance branch's recorded runtime commit is the code revision immediately before the metadata-only source-index refresh commit; the index does not attempt to embed its own commit SHA. The source-index inventory is generated from each branch's recursive Git tree. The generator rejects truncated tree responses, records whether the MAPS directory exists, and records every matching descriptive `.xmap` and valid legacy `.bmp` filename. CORE validates both inventories, downloads listed XMAP archives from the pinned map-source commit (with an immutable jsDelivr fallback), and registers unlisted BMPs through the existing legacy parser with automatic sidecar detection. Catalogue entries retain explicit dungeon and sidecar metadata; duplicate map IDs are skipped. Missing, malformed, or incomplete source-index data fails explicitly rather than presenting a partial map inventory. A branch whose selected map source has no MAPS directory remains visible in the branch selector but is rejected before runtime import with a clear status message.

CORE retains parsed XMAP archives in the runtime asset registry. Dungeon/floor transition loading passes the registered archive into Geometry Authority, so it does not refetch the XMAP from the Performance code branch. Geometry receives the configured immutable Designer MAPS base for XMAP archive resolution and legacy `.dungeon` / `.bmp` / sidecar loading. Direct legacy BMP destination loads also use that same map-source base. The production parser and World/Geometry construction path remain unchanged; the optional Map Runtime Bridge is not involved.

This update does not change map format or require a catalogue entry for XMAP. Legacy BMP maps may be catalogue-registered or automatically discovered from the generated BMP inventory. No map-specific IDs, test-only maps, alternate renderer, or Main fallback are used. CORE_ENTRY: **1.9.208**. GEOMETRY_AUTHORITY: **1.6.11**. Static source checks are recorded; browser/gameplay loading remains to be verified.
## XMAP reader recovery diagnostics — CORE_ENTRY 1.9.205

CORE logs structured warnings returned by the Performance-side Dungeon Builder when an XMAP floor contains an invalid door-deception overlay that can be safely omitted without discarding the floor. Each warning includes the archive filename, floor ID, target, deception state, observed edge type, and observed segment count. The ordinary door edge and other valid floor data remain loaded. This is diagnostic reporting for the narrow XMAP recovery path; it does not weaken direct mapdata validation or change Designer-authored files.

## Independent authored-map source selection

CORE_ENTRY **1.9.208** separates the code/runtime source branch from the authored map source branch. The root entry page supplies `mapSource` as the selected map-source branch label and `mapSourceCommit` as its immutable 40-character commit SHA. CORE uses that commit for the `Authorities/03_GEOMETRY/MAPS/` catalogue, XMAP archives, dungeon manifests, BMP files, and sidecars. The Performance runtime pairs `Performance/garbage-collection` with `Designer/map-suite`; when another branch is selected, its source-index record supplies the corresponding map-source branch and commit.

The selected files are read-only inputs. CORE continues to parse them through the internal Dungeon Builder functions and follows the ordinary map ledger / map selection / world construction path. The Map Runtime Bridge is not involved in production loading and is not a required dependency. The map-source branch normalization strips leading/trailing slashes with valid JavaScript regular expressions. Source-level wiring only; live cross-branch fetch, CORS, catalogue parsing, and gameplay load have not yet been browser-verified.

## In-game World Investigator — CORE_ENTRY 1.9.201

CORE installs the Performance-sandbox World Investigator after runtime startup and supplies World Authority plus Gameplay State Authority. The utility is toggled with the on-screen **WORLD DEBUG · F8** control or F8. While active, primary-pointer selection and its subsequent click are intercepted before normal world input, raycast against the existing World Instance scene, and highlights the selected object without invoking its gameplay interaction. Its first pane reports object identity, transform, mesh/material data, user metadata, and live Gameplay State plus Battle Authority snapshots. Its second pane reports object-tree ancestry/children, registered observation metadata, authored placements/transitions at the selected tile, and explicit Map-Map event/interaction metadata when those records expose matching identifiers. It does not infer unrecorded event connections. The investigator is a diagnostic overlay; it does not replace the renderer or alter map persistence.

The investigator is available only in the Performance sandbox. Browser/in-game picking and visual behavior have not yet been tested; source syntax checks pass.

## Current World / Battle Map integration — CORE_ENTRY 1.9.196

CORE_ENTRY **1.9.196** validates Battle Map arrival against the authored room category. Standard encounters require `battleRoom`, Boss encounters require `bossRoom`, and Stalker encounters require the dedicated `stalkerRoom`. A Stalker encounter may include supporting non-Stalker enemies; the room requirement is based on the encounter category, not on every roster member being a Stalker.

During Stalker footprint initialization, CORE requests the nearest eligible walkable tile outside the active view through World Authority's `findNearestWalkableTileOutsideView(x, z)` API. World Authority validates and delegates the request to the World Instance implementation. World Instance **1.7.28** now exposes the existing resolver on its frozen instance API, satisfying the startup contract without changing the resolver algorithm or moving World ownership.

CORE also supplies structured World object references to Runtime records for the Log Book. Interface renders the referenced object name as a gold inline link and delegates the click to World Authority highlighting. This is a presentation interaction only; it does not change object state or persistence.

> Branch audit: [Gameplay Code Discrepancy Register](../../CODE_DISCREPANCY_REGISTER.md).

## Enemy defeat, model despawn, and paced death processing — implementation

CORE_ENTRY **1.9.192** records each hostile Yōma defeat and reward transaction, then removes that enemy from Battle Authority immediately. The Yōma Battle Adapter **1.3.5** reconciles both its active-instance registry and the Yōma Instance Authority's actual scene-instance records against the latest Battle snapshot; any missing, defeated, or non-enemy participant's matching battle model is removed without affecting surviving enemies. The adapter also rebuilds models from the current Battle snapshot when it starts during an already-active encounter.

Enemy defeat and reward log transactions are drained sequentially with a **120 ms per-enemy gap**. CORE holds Turn Authority's existing transient phase-entry gate while the queue drains; Companion and Enemy actor loops wait for pending death processing before advancing to the next actor, and battle resolution waits until all queued death transactions complete. Gold, XP, keys, and kill counters are applied when the defeat is recorded; their log messages and Dog Subsume completion are emitted in the paced per-enemy sequence. Round-end damage-over-time cleanup now avoids writing Conditions to an enemy after the central damage path has removed it, preventing a defeated enemy from interrupting the death/reward queue. No Battle or Turn persistence schema changes are introduced. Battle Authority remains **1.1.5** and Turn Authority remains **1.3.22**.


## Battle actor registration and phase transition gate — implementation

CORE_ENTRY **1.9.175** coordinates the Battle-facing actor registration contract and phase presentation without taking ownership of actor state. Player, Dog, and Hound registrations explicitly identify family, control mode, stable registration order, and owner; Dog and Hound also specify their fixed Companion slot. Battle Authority fills the same contract for other Companion, summoned Charm Yōma, hostile Yōma, and Talker participants from their existing identifiers and metadata.

Turn Authority **1.3.21** exposes a transient phase-entry callback gate. CORE detects a genuine phase signature change, holds phase-opening callbacks, and asks Interface Authority **1.27.14** to present the committed phase. Once presentation completes, CORE applies Player phase-opening effects and releases the queued actor callback. Ordinary Turn publications (including immediate Press Turn consumption updates) do not retrigger phase-entry work. CORE's command route rejects input during the transition.

Battle Authority **1.1.5** owns the normalized participant registration fields; actor stats and behavior remain in their existing authorities. Battle persistence remains a composite of Battle and Turn owner snapshots. The adapter now accepts compatible immediately prior owner versions and resets checkpoint phase tracking after restoration. Transition gate state is not persisted; Turn restoration cancels pending callbacks and stale round-end continuations. Talk encounters bypass combat transition presentation. Existing encounter lifecycle and chained encounter behavior remain separate.


## Battle actor coordination and committed phase presentation gate — architecture direction

CORE remains the coordinator between Battle, Turn, actor-specific authorities, and Interface; it does not absorb their state ownership.

- CORE coordinates a common Battle registration path for Player, special commanded Companions, automatic Companion-turn actors, summoned Charm Yōma, and hostile Yōma. It must preserve each actor's existing authoritative state owner and behavior path.
- Battle owns active encounter membership and participant records. Turn Authority owns phase/round progression, active actor order, action availability, and Press Turn pools. Interface presents the resulting state and transition effects; it does not calculate combat turns or Press Turn math.
- A committed phase change is followed by a transient presentation gate. CORE starts the transition only after Turn Authority commits the destination phase and its Press Turn state. CORE withholds phase-opening callbacks, actor handlers, and input until presentation completion, then releases the committed phase exactly once.
- CORE must prevent callbacks or asynchronous presentation completion from releasing a stale or superseded phase. Encounter termination, retry, reset, and restore must cancel or settle any pending gate so no actor can execute after battle end and no input remains blocked.
- The gate is presentation-only and is not serialized into Battle or Turn persistence. Existing owner snapshots remain authoritative. Restore must not replay owner phase callbacks or spend/advance actions; the CORE presentation gate must be safely re-established or cleared against the restored committed phase.
- The current sequential Companion turn behavior remains: eligible Companion actors execute in their registered order, one action at a time. The registration work must not collapse the sequence into one shared Companion action.

This section records the agreed architecture direction. Exact registration fields, callback deferral points, cancellation tokens, and restore-time gate behavior must be derived from the current implementation before code changes.


000bd622c69444888f447805fa4c4bc1902aa86c## Interact UI/UX cross-model persistence coordination — CORE_ENTRY 1.9.164

CORE connects the separate Interact UI/UX persistence model through `INTERACT_UIUX_BLOB_COMMIT_ADAPTER.js`. It registers readers for Gameplay, World, Hostile, Runtime, and Battle. Each reader reads its native model and returns the relevant owner version/revision or context fingerprint and presentation summary; UI/UX stores those references/summaries with its own Interface presentation snapshot rather than duplicating owner payloads.

The reader registry supports additional persistence models through `window.XANADU_INTERACT_UIUX_PERSISTENCE.registerModelReader(modelId, reader, source)`. The optional `source` must expose `subscribe()` so its commits trigger UI/UX capture; without a source, the reader is still included in captures initiated by other models or explicit capture. Interface presentation changes and owner-model commits trigger capture. Runtime and Hostile persistence handlers publish commit notifications to the UI/UX reader; explicit Runtime exact restore and Hostile restore reconnect the UI/UX subscriptions to the active model handlers.

CORE exposes `window.XANADU_INTERACT_UIUX_PERSISTENCE` for status, latest event, blob reads, exact restore, reconciled transition restore, explicit capture, flush, and future reader registration. Exact restore requires matching owner context. Reconciled transition restore rebinds the saved presentation to current context and records the new context. Automatic reload restoration is not enabled.

The Interface Authority remains the owner of visual presentation; CORE only coordinates reads, capture, and transitions. Gameplay, World, Hostile, Runtime, and Battle remain authoritative for their respective data. CORE_ENTRY is **1.9.164**; UI/UX receptacle and handler are **0.1.0**. GitHub Actions run **197** passed the UI/UX Node and Chromium IndexedDB tests alongside the existing persistence-model suites.

## Single-file Runtime persistence integration — CORE_ENTRY 1.9.160

CORE_ENTRY connects the Runtime persistence model through the single Runtime handler in `RUNTIME_BLOB_COMMIT_ADAPTER.js`. The handler writes one session-scoped Runtime file with three separately addressable segments: `Runtime_Talk`, `Runtime_Inspect`, and `Runtime_Notification_Party`. Each segment has a contextual headless call; matching events append to only that segment's log. The three segments are not separate files or persistence models.

CORE routes Talk encounter lifecycle, player-turn, command, and offering events to Runtime_Talk; world/talker/combat Inspect results to Runtime_Inspect; and Dog Feed/Infuse plus Gameplay-observed inventory deltas to Runtime_Notification_Party. Gameplay remains the authoritative global inventory record. Runtime capture starts after Gameplay initialization and is reconnected after both explicit fresh-session reset paths. Capture errors are isolated from gameplay. The Runtime file uses immutable SHA-256 content-addressed blobs, session-scoped revision/event records, parent linkage, and IndexedDB. Explicit inspection and exact-restore access is exposed through `window.XANADU_RUNTIME_PERSISTENCE`; exact restore writes a new `restore-exact` revision that points the session to the selected immutable file snapshot. Automatic reload restoration and a visible Logs applet are not enabled.

Runtime source: `RUNTIME_STATE_BLOB_RECEPTACLE.js` 0.1.0; handler: `RUNTIME_BLOB_COMMIT_ADAPTER.js`; CORE_ENTRY: **1.9.160**. Node and Chromium IndexedDB regression coverage is registered in the shared persistence workflow and passed in GitHub Actions run **162**.

## Eye Scan action contexts and deceptive-object resolution — CORE_ENTRY 1.9.147

The interaction button defaults to **INSPECT**. A completed full Eye Scan changes that button to the action appropriate to the acquired target; the scan does not replace the default before completion. Interface Authority supplies the committed target and action, World Instance supplies target identity/state, and CORE dispatches the action to the owning world/gameplay operation. Ordinary Inspect, normal chest loot, matching-key door opening, and NPC Talk remain on their existing paths.

Target action mapping:
- False Wall — **DEMOLISH**; destroys the False Wall.
- False Candle — **EXTINGUISH**; activates its associated False Door switch.
- False Door with nearby False Candles — **ANALYZE**; reports that a switch must be found elsewhere.
- False Door with no nearby False Candles — **LOCKPICK**; base 40% open, 40% damaged/impassable, 20% unsuccessful. HUMANITY adjusts positive and negative outcome probabilities as defined above. The damaged state prevents another lockpick attempt.
- Booby-Trapped Chest — **DISARM**.
- Booby-Trapped Door — **LOCKPICK**.
- Magically Sealed Door — **DISPEL**; presents **Yes / No**. Yes costs 1 MP, has Medium Chance (40%) to open, and on success has a separate Low Chance (20%) to consume 1 additional MP. Failure causes no damage. No turns the Player 180 degrees and closes the interaction.
- NPCs and other eligible world objects without a dedicated action — **INTERACT**.

A Booby-Trapped Chest is a special instance chest, distinct from an ordinary loot chest and from a Mimic Chest. DISARM presents **Yes / No**. No turns the Player 180 degrees and closes the interaction. On Yes, one roll selects exactly one outcome: 0–40% begins a Stalker encounter (Medium Chance, 40%); 40–75% awards one random Tarot, one Spellbook, or 2,000–5,000 Gold (the next 35 percentage points); and 75–100% self-destructs the chest and deals 1 damage to the Player (the remaining 25 percentage points). These outcomes are mutually exclusive. The self-destruct is the catch-all for the portion of the roll not assigned to the Stalker or reward outcomes; it is not a separate overlapping Low Chance check. Every Yes resolution depletes or destroys the chest immediately, so a Booby-Trapped Chest never remains active after DISARM. A Stalker spawned by the chest manifests at the chest's world position, uses the existing enemy-defeat reward path, and drops its Gold when defeated. If encounter initialization fails, that failure does not convert the Stalker outcome into the self-destruct outcome; the chest remains available because no dossier-defined outcome completed. Ordinary chests, including those spawned by False Candle events, retain ordinary loot behavior.

Booby-Trapped Door LOCKPICK presents **Yes / No**. Yes has base 40% chance to open unharmed, 40% to damage the door and leave it impassable, and 20% to fail without opening. HUMANITY adjusts the positive open outcome and negative damaged outcome as defined above. No turns the Player 180 degrees and closes the interaction.

Magically Sealed Door DISPEL presents **Yes / No**. Yes spends 1 MP for a base Medium Chance (40%) to open the door; the failure outcome is negative for HUMANITY adjustment. A successful opening has a separate Low Chance (20%) to spend 1 additional MP. No turns the Player 180 degrees and closes the interaction. The current contract does not include a damage-on-failure outcome.

False Candle EXTINGUISH activates its assigned False Door switch. If no False Door is associated, it resolves the room event: Low Chance (20%) to spawn an ordinary chest, Low Chance (20%) to draw a Stalker, or Medium Chance (40%) for nothing, plus the remaining 20% unclear outcome. HUMANITY increases each positive world-event outcome by 0.01 percentage points per point and subtracts the combined increase evenly from negative outcomes; neutral outcomes are unchanged. False Door switch associations use a maximum 75-tile distance and maximum one-floor difference. Multiple candles assigned to one door are multiple required switches. When multiple doors and candles are present, weighted sorting determines the candle requirement per door; no numeric weights are specified here. Door state and extinguished-candle state persist across floor transitions within the active run.

False Door and False Wall remain distinct object types. A False Door with no nearby False Candles uses LOCKPICK as specified above; it is not routed through the False Wall DEMOLISH operation.

CORE_ENTRY version: **1.9.147**. Runtime behavior is implemented in CORE_ENTRY.js; source-level verification completed. No live browser or in-game interaction test has been performed.

## Soul Etcher combat updates — CORE_ENTRY 1.9.138

Crystallize remains active through two complete Player turns after its casting turn. Its boundary counter is initialized to three so the casting turn's return boundary is excluded: the first and second subsequent returns decrement the counter, and Crystallize expires on the third subsequent return, before that Player turn's action. The Player-turn round marker prevents bonus Player actions within the same turn from consuming duration. Expiration clears the existing Crystal facets, Enemy Crystal Stacks, and accumulated Stun buildup, then enters the existing one-Player-turn cooldown. The cooldown and all other Soul Etcher timing are unchanged. During the active window, each successful Player or Perfect Clone Shoot hit has a High Chance (75%) to fire one additional Shoot at the same target and an independent Medium Chance (40%) to Reverberate, making Shoot hit every living enemy. Follow-up hits apply normal Shoot damage and Crystallize hit effects but do not recursively roll either follow-up effect.

Pound of Flesh created by Split Off starts at 30% of the Player's current MaxHP. When Pound of Flesh evolves into Organelle, naturally or through forced evolution, the Organelle's base starting HP is 60% of the Player's current MaxHP; the Pound's full current HP is added separately as temporary Bio Resilience. These percentages use MaxHP at the time of creation or evolution. Perfect Clone is unchanged. The 60% Organelle base applies to the flesh-clone evolution path and the existing non-Point Organelle creation path, not to Point's spontaneous Organelle spawn.

A successful Soul Etcher Absorb also applies the shared Guard condition to its caster: incoming damage is capped at 1 per hit during the following Enemy turn, and the protection expires at round end. On successful Absorb, the caster immediately restores HP equal to the selected Companion's remaining HP, capped at 50% of that Companion's MaxHP. The caster then recovers an additional 1 HP at the start of each of its next 2 action turns (Player turns for the Player; Companion turns for an Organelle), not by round count. The existing caster-only Guard protection remains unchanged. Failure still deals 2 damage to the caster and grants no recovery. Point now costs 1 Player HP and requires at least 2 current Player HP; its existing Companion attack and spontaneous Organelle spawn remain unchanged. Point-created Organelles retain their original 2-HP base plus the separate Bio Resilience bonus equal to 50% of current Player HP; they do not use the new flesh-clone starting HP rules. If an Organelle dies during the same combat round in which it was summoned, CORE transfers its maximum HP (the tracked Organelle peak HP) to the Player as temporary Bio Resilience. The bonus HP absorbs incoming damage before underlying Player HP and any unspent amount expires at the start of the next Player turn.

## Exploration Eye interactions and deceptive-object resolution — CORE_ENTRY 1.9.126

CORE resolves the target committed by the Interface after the Eye acquisition ring completes. Acquisition writes the live object description and action instructions to the Event Log. Dedicated actions are DISARM, LOCKPICK, EXTINGUISH, DEMOLISH, and DISPEL; other eligible targets use INTERACT. Normal chest loot, matching-key door opening, and Talker initiation remain routed through their existing gameplay paths.

Booby Trapped Chest is a special instance chest. DISARM presents Yes / No. Yes makes a Medium Chance reward check and a separate Medium Chance 1-damage check, then destroys the special chest. A successful reward check grants one random Tarot, Yōma Charm, or 2,000–5,000 Gold. No turns the Player 180 degrees and closes the prompt. Ordinary chests, including those spawned by False Candle events, retain normal loot rules.

Booby Trapped Door LOCKPICK presents Yes / No. Yes uses mutually exclusive outcome bands: Medium Chance to open unharmed, Medium Chance to damage and block the door, with the remaining band left as a non-success. No turns the Player 180 degrees.

Magically Sealed Door DISPEL costs 1 MP per attempt. Medium Chance opens and disables the seal; Low Chance deals 1 damage and fails; the remaining failure band leaves the seal intact. A successful attempt has a separate Low Chance to consume 1 additional MP.

False Candle EXTINGUISH resolves its linked door switches or, if unlinked, rolls the specified room event: Low Chance normal chest spawn, Low Chance Stalker draw, Medium Chance nothing. False Door DEMOLISH opens only after all assigned switches are extinguished, or immediately when no candle is associated. Multiple nearby doors receive a rolled switch requirement; more candles than doors raises the minimum requirement. Links honor 75 tiles and at most one floor difference, with switch state retained across floor transitions within the active run.

CORE_ENTRY: **1.9.137**. Runtime interaction and Soul Etcher round processing.


## Historical design contract — superseded by implementation above

CORE is the orchestration point for completed Eye interactions. Interface Authority owns the hold-to-acquire ring, Event Log presentation, and action label; World Instance supplies the Eye raycast/target identity; World Authority owns world-object registration and world state. CORE validates and dispatches the completed action to the owning world/gameplay transaction. The Eye glyph and existing camera look/recenter behavior are unchanged. Acquisition completes only after the held Eye remains over an eligible target until the separate tick-ring fills; releasing commits the target and returns the Eye to rest.

Dedicated action routing:
- Booby Trapped Chest — **DISARM**.
- Booby Trapped Door — **LOCKPICK**.
- False Candle — **EXTINGUISH**.
- False Door — **DEMOLISH**.
- Magically Sealed Door — **DISPEL**.
- Other eligible NPCs/world objects — **INTERACT**, unless their own action contract defines a dedicated verb.

The special Booby Trapped Chest is distinct from an ordinary loot chest. DISARM presents Yes / No. Yes makes a Medium Chance reward roll and a separate Medium Chance 1-damage roll; after resolution the special chest is destroyed. A successful reward roll selects one random reward from Tarot, Yōma Charm, or 2,000–5,000 Gold. No turns the Player 180 degrees and closes the interaction. This reward table must not replace or modify normal chest loot, including ordinary chests created by False Candle room events.

False Candle association and room-event rules:
- False Candles can be associated with False Doors within 75 tiles and no more than one floor difference.
- Multiple candles may be required for one door; all assigned candles must be extinguished. If multiple doors are in range, candle requirements are rolled per door association.
- With no associated door, extinguishing a False Candle rolls the specified room outcomes: Low Chance normal chest spawn, Low Chance Stalker draw, or Medium Chance nothing.
- If a False Door has no associated candles, DEMOLISH destroys the deceptive wall/door structure.
- The distinction between False Door and False Wall remains unresolved; CORE must not silently collapse the terms.

Booby Trapped Door LOCKPICK presents Yes / No. Yes has a Medium Chance to open unharmed and a Medium Chance to damage the door, leaving it blocked. No turns the Player 180 degrees and closes the interaction.

Magically Sealed Door DISPEL costs 1 MP per attempt. Medium Chance opens the door and disables the seal; Low Chance deals 1 Player damage and fails; Low Chance adds 1 MP to the cost on success (2 MP total).

CORE_ENTRY version: **1.9.125**. Runtime implementation is documented at the top of this dossier.


## XMAP room snapshot generation — CORE_ENTRY 1.9.111

At game launch, CORE retains the decoded XMAP archives in the runtime asset registry and runs the map snapshot cache before the player enters map selection. Every floor in every discovered XMAP archive is processed. Existing snapshots are reused when the floor-content fingerprint and snapshot renderer version match; changed map data or a changed snapshot version causes regeneration. Snapshot generation is isolated from the active World Instance and does not alter the selected starting map. Legacy BMP maps are not sent through this pipeline and retain the existing decoded 2D preview. Persistent snapshots are stored as WebP Blobs in IndexedDB.

## Gambler 12 Chambers loading and Commitment

CORE_ENTRY owns the six Sharpshooter event-loading triggers and Gambler's Commitment passive. At the start of every Gambler Player turn, Commitment attempts to load one randomly selected glyph into a vacant Sharpshooter chamber, with a 20% Low Chance to attempt a second independently selected glyph. The six event triggers remain independent: Companion damage loads Devil; a missed Player Ability or Skill loads Empress; Player HP regeneration loads Tower; a single incoming Player damage instance of at least 3 loads Judgement; casting a Spellbook Spell loads Hierophant; and spending all remaining MP loads Fool. Only Tower and Judgement reject a duplicate while that glyph is already loaded; Devil, Empress, Hierophant, and Fool may repeat. All rounds use random vacant chambers, occupied chambers are never overwritten, and a full cylinder rejects further loads. CORE_ENTRY version: **1.9.63**.

## Chest accessory rewards

CORE_ENTRY resolves an independent 20% accessory reward roll when a loot chest is opened. If a chest has either accessory property explicitly configured, the reward is guaranteed and any `random` property is resolved by Gameplay State. If both properties are `random`, the reward uses a 20% chance. Chest accessory rewards are added to Inventory with their rarity-based STAT bonus, random STAT, inscription, and slot-specific vitality bonuses. Existing Gold and Spellbook rolls are preserved. CORE_ENTRY version: **1.9.59**.

## Accessory inscription runtime

CORE_ENTRY resolves equipped accessory inscriptions during damage calculation and turn transitions. It applies Player and Companion outgoing-damage modifiers across both direct combat damage and Skill Execution Authority, Player incoming-damage reduction, Player-turn regeneration, Companion-turn regeneration, and the Hope MP-cost discount. The suffix conditions are evaluated against current Player HP, Companion presence/HP, combat round, and the immediately preceding Companion kill. CORE_ENTRY version: **1.9.42**.

## Mercenary runtime integration

CORE_ENTRY owns Hunter Mark duration and Shot Correction's delayed Hound-turn shot, as well as encounter-local Bullet Arts state on the active Player battle participant, including the four-round magazine, consecutive same-element shot streak, and retained rifle color. It routes Craft Bullet / Fire Shot / Ice Shot / conditional Grenade / Adrenaline / Sedative through the existing Player action pipeline, resolves Burn, Freeze, Incendiary damage-over-time, Stasis MP drain, and the two-Player-turn post-grenade Craft Bullet lockout. Adrenaline costs 0 MP and has a 2-turn cooldown. Outside the red-rifle state, Adrenaline consumes one Player turn to prepare, then grants +1 Class Ability damage for 1 Player turn; it does not require or consume Bullet Arts ammunition. Red rifle makes it instant-cast and overrides its cooldown; each red-rifle cast consumes one round and adds +1 Class Ability damage, stacking up to 4×. Only the red-rifle damage effect persists while bullets remain and ends immediately at zero bullets. Sedative can be used at any ammunition count; its success chance uses current ammunition tiers, while blue rifle consumes one available bullet per attempt and suppresses its missed-turn penalty. Interface Authority renders the four-round rifle/receptacle display only in the Bullet Arts Discipline tab, keeps Craft Bullet in that tab, and dynamically gates Player Combat actions: baseline Shoot/Guard, elemental shots while rounds remain, and the matching Grenade only after two consecutive successful same-element shots. Grenade launch empties all rounds. Combat Stim commands are confined to their Discipline tab. CORE_ENTRY version: 1.9.32; Interface Authority version: 1.26.20; Combat Actors version: 1.2.7; Player Class Combat Authority version: 1.2.4; Skill Ledger version: 1.0.11; Skill Pool version: 1.3.4.

# CORE Runtime Dossier

## Scope and authority

CORE is the runtime composition and orchestration layer. It registers the project's authorities, resolves their dependencies, supplies shared configuration and assets, starts them in dependency order, and coordinates cross-authority gameplay operations.

The CORE directory contains three distinct responsibilities:

- `BOOTSTRAP.js` — creates the browser runtime container and its authority, dependency, configuration, asset, and lifecycle registries. It exposes `window.XANADU_RUNTIME` and communicates startup state through `window.XANADU_BOOT`.
- `CORE_CONFIG.js` and `CORE_CONFIG_VALIDATOR.js` — provide immutable shared configuration and validate required project/spatial configuration before dependent systems start.
- `CORE_AUTHORITY.js` — validates configuration and owns the foundational Core lifecycle. It does not generate the world, initialize rendering, or start gameplay.
- `CORE_ENTRY.js` — registers and connects the concrete runtime authorities and coordinates cross-system operations.

## Runtime startup

The bootstrap resolves authority dependencies before initialization and starts registered authorities in dependency order. Runtime state, registered authorities, configuration, and assets are exposed through the runtime API. Shutdown is handled through the same lifecycle registry.

CORE Entry currently reports version **1.9.102**. It registers and connects Gameplay State, World, Spatial, Geometry, Rendering, Battle, Combat, Turn, skill execution, target validation, Yōma encounter/manifestation/instance systems, Charm Yōma, and the Player action authorities. Interface integration is outside this dossier's UI/UX scope.

## World and map integration

At startup, CORE loads `catalogue.json` from the pinned map-source commit and builds legacy BMP registrations from its explicit map, sidecar-format, and dungeon-membership entries. XMAP archive discovery is supplied separately by the generated root `source-index.json`; CORE fetches each listed archive from the same pinned map-source commit, parses it through Dungeon Builder, and registers its validated floors in the session `mapLedger`. No browser GitHub Contents API directory scan is used. CORE selects the requested map or a random registered map, fetches the selected map's declared dungeon manifest when applicable, validates manifest identity and floor membership, then loads the BMP and declared sidecar through Dungeon Builder and registers the loaded map as a runtime asset. The catalogue remains the discovery source of truth for legacy BMP entries; the generated source index is the discovery source for XMAP archive filenames.

For multi-floor dungeons, CORE resolves the active floor and destination transition. Stairs and cross-map Area Transitions use the shared active-world replacement path. A same-map Area Transition is a paired portal: contact with either authored endpoint tile, from any direction, immediately moves the Player to the opposite endpoint while preserving facing and the existing World/map state. It does not require a separate destination assignment. Cross-map Area Transitions retain their optional destination map/floor/arrival-transition assignment. Stair activation retains its authored facing requirement. Gameplay State and session encounter counters are not reset by ordinary map transitions.

CORE keeps a session-scoped map-persistence ledger keyed by map ID. Before leaving a location, it captures the active map's runtime data and World Instance state, including separately tracked unlocked-door and opened-door IDs, opened chests, remaining room key-loot queues, Boss manifestation activation/trigger state, Stalker marker progress, Talker positions/demands, and defeated Nurikabe barriers. Returning to a previously visited map restores that snapshot before map content becomes active. Runtime map-data changes such as Obelisk Safe Room relocation travel with the map snapshot. State remains isolated per map/floor; same-map portal pairs preserve their live instance without rebuilding it. This is in-session persistence across map transitions, not disk-save persistence. CORE_ENTRY **1.9.102**; World Authority **1.14.2**; World Instance **1.7.6**.

Player startup placement is resolved by World Instance: an authored Player Position takes precedence; otherwise the existing beige start-room terrain is used as a fallback; the legacy fixed coordinate and nearest-walkable fallback are last resorts. CORE does not spawn a Player Room object.

## Obelisk Talk NPC and Safe Room

CORE registers the third map-authored Talk NPC, the Obelisk, from a centered `obelisk` placement on light-pink `safeRoom` terrain. Inspection starts the shared Talk encounter lifecycle. The silent Obelisk presents Craft, Fuse, Distill, and Transmog. Craft costs 500 Gold for a random regular Tarot with a 20% failure chance that produces nothing. Fuse costs 1,100 Gold for a Lucky Tarot; its 20% failure outcome creates a regular Tarot instead. Both Gold costs are spent on failure. Distill consumes one regular or Lucky Tarot and restores up to 4 HP and 4 MP. Transmog consumes one physical Spellbook and one separate Tarot: 20% for a random Accessory, 40% for an unowned Spellbook, and 40% failure. Failure closes the Talk encounter and relocates the Obelisk to another eligible room on the same floor.

The Obelisk's current room suppresses random Yōma encounters and room Stalker manifestations. On room entry, CORE invokes Gameplay State's atomic Condition-clear transaction for all Player Conditions and Dog's equipped Spellbook Condition slot. On failed Transmog, CORE changes the previous room back to ordinary room terrain, marks the destination room as the new Safe Room, moves the Obelisk model and Inspect target, and refreshes World materials. Safe Room floor meshes use the same start-room material target as the beige Player start room. The canonical rules are in [Obelisk Talk NPC dossier](../07_GAMEPLAY/TALK/Obelisk.md). CORE_ENTRY version: **1.9.76**; Gameplay State: **1.5.12**; World Authority: **1.14.0**; World Instance: **1.7.4**; Dungeon Builder: **1.5.3**; Interface Authority: **1.26.62**.

## Gameplay and encounter orchestration

CORE connects battle lifecycle to Turn Authority and the combat execution systems. It coordinates Player actions, Companion actions, enemy turns, round effects, Spellbook Condition effects, battle completion, defeat/retry handling, rewards, enemy defeat bookkeeping, Charm durability resolution, and temporary combat participant cleanup. Its shared damage resolver adds the relevant primary stat to implemented Player Class Ability and Discipline Ability base damage before existing outgoing modifiers; Companion-origin damage receives HUMANITY once. The category is retained through redirects, multi-hit/area resolution, and supported damage-over-time ticks. WIT is the Player Spell category, but no currently connected Player Spellbook Spell deals direct damage. Confused remains dormant after field acquisition and is activated at the start of the next non-Talk combat encounter for its first 2 turns. Temperance is removed when an encounter begins while it is active. Dog's Brace is resolved by CORE during his Companion turn: it costs 0 MP, has a two-turn cooldown and one-turn duration, and applies a reactive stance. Each positive damage instance Dog takes while active has a 40% chance to trigger an immediate free Swipe if he survives. If that reactive Swipe deals damage, it has a 75% chance to trigger Great Hunt, followed by a separate 75% chance to find a Mirror charge under Light dominance or a Lantern charge under Dark dominance; the found charge is granted at the start of the next Player turn. Neutral balance yields no reward. The former Light healing and Dark Freeze effects are removed. Brace does not redirect aggro, reduce damage, or protect against fatal damage. Fatal damage sets Dog to 0 HP and enters automatic Hibernate. During combat, CORE restores 25% MAX HP per Dog turn; reaching 50% MAX HP immediately revives him and triggers a free Swipe. Outside combat, each successful world movement step restores 1 HP; reaching 50% MAX HP revives him without an automatic action. The Interface presents Brace in Dog's Combat Action list, plus a live Hibernation recovery display with Dog's current HP and the balance-colored wolf silhouette and the Form 5 Spellbook Transfer interface in Dog's Discipline. Fuse Tarots is routed from the shared Inventory interface for every Player; CORE validates two distinct regular Tarot inputs and resolves the 50/50 Lucky Tarot result outside battle. Hunter's Hound retains its existing defeat behavior; summoned Charm Yōma are temporary participants removed during battle cleanup, with physical Charm durability resolved separately. CORE resolves Charm Yōma profile actions, passive triggers, rewards, and defeat effects. Purify replaces the legacy Seal command; its current costs and balance effects are defined in the Dosa Purify/Osmose section below. Hunter Mark lasts 2 turns. Shot Correction is conditionally exposed while Mark is active, queues a shot against the marked enemy, and resolves before Hound's next commanded Companion action. The shot uses Shoot's base damage and MIGHT, adds Mark's +1 Companion bonus and a further +1 Shot Correction bonus; normal Shoot is unchanged. Detailed combat rules and authority boundaries are recorded in `../07_GAMEPLAY/COMBAT/Combat.md` and `CombatFlow.md`.

CORE also coordinates map-authored Talkers in a dedicated noncombat Talk mode. Talkers use the Battle and Turn lifecycle but do not receive ordinary combat profiles or execute enemy/Companion turns. Old Hag and Nurikabe retain their existing Talk rules; the Obelisk's independent shop and Safe Room rules are recorded in the [Obelisk dossier](../07_GAMEPLAY/TALK/Obelisk.md).

Room key markers are assigned to Yōma spawned in their room. Normal enemy defeat processing applies key, Gold, XP, progression, and kill/session rewards exactly once, while deferring their Event Log messages until the killing action has finished its narration. The defeat/consumption message and the action's killshot summary therefore precede key, Gold, XP, and level-up messages. Companion Subsume follow-up narration remains after the reward messages. Deliberate corpse-creating effects follow their documented loot restrictions.

Map-authored Boss markers create a physical generated Yōma model in the room and register a contact-triggered battle; the map model remains in exploration while combat uses the normal battle participant presentation. Stalker markers are condition-driven and do not create a Stalker model in exploration. Eleven successful movement steps inside the marked room arm a warning; the next successful step triggers the Stalker regardless of direction or room exit, including when that step lands on an authored transition tile. CORE evaluates the room-step trigger before transition routing. Safe Room suppression is based on the Player's current tile terrain, not on whether a connected room component contains any Safe Room tile; an adjacent ordinary room must not inherit Safe Room suppression through room-lookup connectivity. The optional Stalker (Mimic Chest) marker adds a non-interactive chest model and an uncanny Event Log hint on first room entry. After a non-Talk battle resolves in a room with a Stalker marker, CORE independently rolls Low Chance (20%) for an immediate Stalker follow-up. Follow-up battles do not recursively roll another follow-up. Turn Authority clears the completed encounter's phase state before Battle Authority publishes completion, allowing the follow-up to begin with a fresh Player phase.

## Gambler Miser Bribe runtime

CORE_ENTRY resolves Bribe as a Gambler class-sourced Discipline Ability. The Interface submits `ability.bribe:<targetId>:<goldOffer>`; CORE builds the Player action with the selected target and exact 333 / 666 / 999 Gold offer. Player Combat Authority enforces the active Player turn and target contract, Player Action Validator delegates class-source validation, and Player Class Combat Authority confirms that Bribe is an executable Gambler → Miser ability. Skill Pool registers its identity and Skill Ledger declares its owner, Gold source, target, offer tiers, HP scaling, and failure-payment rule.

CORE validates a living, targetable enemy Yōma with a Unit, Swarm, or Stalker combat category. Bosses and all other categories are rejected. The selected offer must be fully affordable and is deducted from the existing `player.gold` balance before the roll; it is spent on both success and failure. Base chances are 333 Gold: Unit 40% / Swarm 20% / Stalker 0%; 666 Gold: 75% / 40% / 20%; 999 Gold: 100% / 75% / 20%. CORE multiplies the base chance by Player current HP / maximum HP. Success removes the target from the encounter as a departure, not an enemy defeat; failure leaves the target present. Extort remains a separate Miser action and is unchanged. Bribe is not available to Dosa or other Player classes. See the [canonical Miser path dossier](../07_GAMEPLAY/COMBAT/Player/Classes/GAMBLER/miser.md). CORE_ENTRY version: **1.9.76**; Player Class Combat Authority version: **1.4.3**.

## Brawler combat integration

CORE_ENTRY owns the Brawler's Neutral, Guard, and Killer stance effects in the shared combat damage and turn-resolution paths. The Brawler Player Combat action list is Pummel, Stinger, and Athletics; Pummel replaces the Brawler's shared Guard command while other Player classes retain Guard. Pummel is dispatched as a Player-sourced ability so it passes the Player ability validator and reaches CORE's Pummel executor; Stinger and Athletics are class-sourced combat actions validated by the dedicated Brawler combat-action registry in Player Class Combat Authority. Grit, Release, and Grin are the only Brawler Stance Discipline abilities. Roundhouse, Blitz, and Wild Instinct are excluded from active combat catalogues; their retired design data is preserved in WIP_PLAYER_CLASSES.md.

Pummel is a Player Action Command available in Neutral, Guard, and Killer; stance does not gate its use. It makes one 0–3 damage roll per cast; a zero roll misses and causes 1 recoil damage. Neutral costs 1 MP, Guard consumes 1 Counter gauge charge, and Killer costs no resource. A hit retains the existing 20% bonus-Player-action chance, and a successful Killer hit returns to Neutral. Pummel damage continues through the shared damage resolver and inherits the active stance's outgoing modifier.

A successful Neutral Pummel has a 40% chance to apply Concussed to its target, reducing that enemy's outgoing damage by 1 per stack. The third stack ends the effect and resets its counter. A successful Guard Pummel establishes Malice; its Pummel damage bonus gains 1 per Guard turn, and being struck while Malice is active has a 20% chance to trigger a retaliatory Pummel. Malice ends and resets on its third stack or when Guard is left. A successful Killer Pummel has a 20% chance to prepare Controlled Breathing: the next Player Skill costs 0 MP, and if any hit from that Skill misses, CORE clears its cooldown.

Release is a registered Brawler Stance Discipline action available in Guard and Killer. It returns the Brawler to Neutral and clears every ongoing condition on the Brawler regardless of source, including Athletics and stance effects; it does not restore HP or MP. Guard's Counter automatically triggers when its gauge reaches 3/3; Release is the manual stance control used before full charge and clears ongoing conditions without triggering a Counter. The neutral stance and initialization markers are retained as state. Athletics is a Neutral-only Player Combat action: it consumes the Player action and lasts 2 turns, with a 20% complete-evade chance against each incoming enemy hit. The first non-evaded enemy hit during an Athletics activation triggers Stage 1 Counter for 2 damage. The second non-evaded enemy hit triggers a separate Counter: Stage 1 for 2 damage, with a Medium Chance (40%) to become Stage 2 for 4 damage. Each of these first two hits triggers exactly one Counter; later hits during the same activation do not trigger another. Counter release does not end or refresh Athletics; its remaining duration continues. The hit count resets on the next activation. CORE_ENTRY version: **1.9.55**. Guard applies a 3-point damage gate to every positive incoming hit from any source: hits of 3 damage or less become 1 applied damage; hits above 3 apply total damage minus 3. Each damaging hit that gets through the gate adds exactly 1 Counter gauge stage, up to 3/3. When the gauge reaches 3/3, the full 6-damage Counter triggers automatically against the incoming enemy source (or the default living enemy if the source is not an enemy), then returns the Brawler to Neutral and applies the 2-turn Guard cooldown. Guard maintenance costs 1 HP per turn; its outgoing attack penalty increases by 1 per active turn, while Counter damage is exempt. Killer adds 2 incoming damage, adds 0.01 outgoing damage per recorded enemy kill, and redirects a single hit reaching 5+ damage after its incoming modifier to MP before returning to Neutral.
## Charm Yōma field-effect coordination

CORE validates Inventory Invoke against the selected physical Charm's summoned Yōma profile and delegates immediate durability consumption to Gameplay State. Spectre's active six-step field effect supplies a 0.25 encounter-progress multiplier to World Authority on each successful movement step. CORE resolves Cursed Pot's 1,000-Gold payment at each of its first two combat-turn resolutions. Its curse triggers once immediately when a payment cannot be made, or when the second-turn limit is reached, even if that payment succeeds. Charm Yōma profile actions resolve through END TURN; ACT is not a player command.

## Door interaction

CORE coordinates the Player-facing door transaction while World Authority owns physical door state. Both red `locked` and green `unlocked` map-edge runs create physical doors and inspection targets. Green-edge doors begin unlocked/closed and enter the door Talk encounter directly on inspection. Red-edge doors begin locked/closed; inspection opens the existing key-use prompt and KEY-only Inventory. CORE validates the selected key through Gameplay State's canonical key resolver. A matching Rusty, Silver, or Boss Key is consumed, and World Authority changes that door to unlocked/closed; a wrong key remains in Inventory and does not change the door. Unlocking does not open the door. Once unlocked, either door type enters the same Talk encounter, titled **TALK // DOOR**, with **OPEN** as its sole action. CORE routes OPEN to World Authority's `openDoor(doorId)`, which hides the model and removes its movement obstacle. Unlocked and opened states are captured separately by the session-scoped per-map persistence ledger. Movement attempts never unlock or open doors automatically.

## Authority boundaries

CORE coordinates systems but does not replace their ownership:

- Gameplay State owns persistent Player, Dog, Hound, inventory, equipment, progression, conditions, and session records.
- World Authority and World Instance own active world and world-space state.
- Spatial Authority supplies Grid, Collision, and Movement services over the active World.
- Geometry Authority parses and builds map/geometry plans and manages material resources.
- Rendering Authority applies world materials.
- Battle Authority owns temporary battle participants and lifecycle.
- Turn Authority owns phase and action sequencing.
- Skill Pool and Skill Ledger define skill identity and declarative rules; execution authorities perform supported effects.
- Yōma roster/generator/instance/encounter/manifestation systems retain their respective responsibilities.

## Current boundaries

CORE Entry is the integration point for several cross-system operations, including map replacement, Talker flow, and some Player class/Spellbook action handlers. A skill's presence in a catalogue does not establish that it executes; use the runtime coverage in the combat dossiers. Unspecified mechanics remain unavailable rather than inferred.

This dossier records the implemented runtime architecture. It does not prescribe new authority boundaries or authorize a refactor.

## Player progression and Help presentation

Gameplay State owns Player level progression, primary stats, maximum HP/MP growth, and level-up restoration. Interface Authority presents the shared Player abilities and stat/progression reference under Main Menu → Help, and displays the four starting primary stats in the Character Select class header. See the Gameplay State and Player dossiers for the authoritative rules.


## Player stats and level-up behavior

The four Player primary stats begin at 1. Their current specification is:

| Stat | Contribution per point |
|---|---|
| **WIT** | +0.5 Spell damage; +0.5 Discipline damage; +1 MAX MP for every 2 WIT |
| **SOUL** | +1 MAX HP; +0.1 MAX MP; +0.25 Companion damage |
| **HUMANITY** | +3 percentage points to ailment evasion for every 5 HUMANITY; +0.01% to favorable event outcomes |
| **MIGHT** | +0.25 Class Ability damage; +0.20 Discipline damage; +0.01% general damage reduction |

Damage contributions are additive flat amounts per stat point. WIT and MIGHT both contribute to Discipline damage. WIT grants +1 MAX MP for each full 2-point increment; SOUL contributes +0.1 MAX MP per point. These stat-derived resource contributions are separate from the existing random per-level resource increases.

Gameplay State owns the level-up transaction. Each level randomly increases one primary stat by 1–3, independently adds either 1 or 3 maximum HP and either 1 or 2 maximum MP, then restores current HP and MP to their new maxima. CORE reports the HP/MP gains and restoration in the combat log. The existing XP threshold formula is unchanged.

**Runtime status:** CORE_ENTRY **1.9.146** applies WIT (+0.5 Spell / Discipline damage per point), MIGHT (+0.20 Discipline and +0.25 Class Ability damage per point), SOUL (+0.25 Companion damage per point), and MIGHT's +0.01% per-point Player damage reduction. Gameplay State Authority **1.5.15** applies SOUL-derived MAX HP / MAX MP and WIT-derived MAX MP, including level-up stat increases. Skill Execution Authority **1.1.11** applies SOUL Companion damage, MIGHT Player damage reduction, and HUMANITY ailment evasion to the current hostile Roar stagger application. No connected Player Spellbook Spell currently deals direct damage, so WIT's Spell damage route is ready but has no active direct-damage Spell to exercise it. HUMANITY's +0.01 percentage-point-per-point modifier is applied by CORE to positive outcomes in world-event tables. Each positive outcome receives the same increase; the combined increase is subtracted evenly from negative outcomes. Neutral outcomes are unchanged, and adjustments are capped so no negative outcome falls below zero. This applies to False Candle room events, False Door and Booby-Trapped Door lockpicks, Booby-Trapped Chest disarm outcomes, and Magically Sealed Door dispel outcomes.


## Main Menu Help reference architecture

Interface Authority presents Help as a browsable in-game reference modeled on the information architecture of Civilization VI's Civilopedia: major subject categories across the top, a category-specific topic index, and a focused article pane. Xanadu's categories are Getting Started, Player, Combat, Companions, Exploration, and Items & Equipment. Article content explains existing gameplay behavior and points to the relevant gameplay dossiers for authoritative detail; the Help library does not own or alter gameplay rules. Interface Authority version **1.25.22** contains this presentation and its category/topic navigation.


## Exploration Eye authority integration

CORE registers Interface Authority with an explicit dependency on World Authority. Interface obtains the stable World Authority API for Eye input and live observation queries. World Instance owns camera yaw/pitch and object raycasting; Interface owns the free-floating Eye control, its single cardinal-letter readout, and pointer gesture. The readout displays only N, E, S, or W beneath the Eye; there is no circular Compass dial or graduated bearing display. The Eye does not create movement steps or modify Player position/facing. The World battle movement lock releases and disables Eye look during active combat. The observation tooltip is visible only while a registered inspectable target is under the Eye's center ray. CORE_ENTRY version: 1.9.22.


## Options dropdown and run lifecycle

The **OPTIONS** service-tray button is the dropdown trigger; its five entries are exposed directly beneath the button. The Interface routes **Return to Main Menu** through `session.returnToMenu` and **Reset Run** through `session.resetRun`. Audio and Visual remain TBD placeholders; Controls is a read-only reference to the existing World Instance input mapping.

CORE handles both gameplay commands. Each first clears active Battle Authority state, then resets Gameplay State, World Authority position/session counters, encounter counters, map manifestations, Charm registrations, pending door interaction, and battle-local ability/companion state. **Reset Run** remains in the active instance and returns the Player to that instance's authored starting position/facing without a browser refresh or Main Menu transition. **Return to Main Menu** performs the same fresh-session cleanup, then the Interface refreshes/reloads the application into the Main Menu. Both routes are available during an active battle or Talk encounter; neither action is executed until the Player confirms Yes. CORE also clears the active Talk encounter and its Interface presentation as part of the reset. No leaves the current run unchanged.


## Mercenary Bullet Arts interface boundary

The Mercenary Bullet Arts presentation displays a vector sniper-rifle silhouette and four cartridge receptacles only in the Bullet Arts Discipline tab; no rifle or receptacle graphics appear in Player Combat actions. Filled state is derived from the active Player battle participant; CORE/combat authorities retain ownership of ammunition count and shot resolution. The interface does not create ammunition inventory items.


## Combat defeat narration and rewards

CORE records the target's defeat or consumption message immediately when the defeat is confirmed, before awarding keys, Gold, XP, or level-up notifications. The defeat record remains idempotent, so each enemy's message and rewards resolve only once.

## Gambler Take Cover follow-up effects

CORE_ENTRY resolves Gambler's Take Cover follow-ups inside the shared damage resolver and Player-phase transition. While the one-hit Take Cover condition is active, an evade while Take Cover is active (including a Vigilance evade on that same hit) queues Double Down; an actual positive HP damage result after a failed evade queues All In. The queued effect is activated immediately at the beginning of the next Player phase, before combat-turn UI publication and other Player-turn effects: All In applies the existing Tower reduction (2 less incoming damage for 2 turns), and Double Down applies the existing Judgement effect (1 immediate damage to each living enemy plus 1 damage per Player action for 3 turns). Each trigger has an independent two-Player-turn prevention window beginning when its effect activates. These are direct effect activations; they do not interact with Sharpshooter cylinder loading or consume ammunition. CORE_ENTRY version: **1.9.60**.


## Gambler Sharpshooter cylinder presentation bridge

CORE_ENTRY retains the authoritative six-slot Sharpshooter cylinder and its existing event-driven random vacant-slot loading. It publishes a read-only display projection of those six slot records to the Player battle participant's metadata as `gamblerCylinder`; each entry is either null or the loaded round's glyph and load round. CORE also prepares one random Gambler validator chamber and glyph whenever 12 Chambers becomes ready, publishing it as `gamblerValidator`. On activation, the prepared validator is consumed, the existing random Sharpshooter landing is resolved, and `gamblerLastLanding` publishes the actual landing chamber, glyph, and spin sequence for the Interface animation. The projections do not select or load Sharpshooter rounds, alter match/effect resolution, or consume ammunition. CORE_ENTRY version: **1.9.61**.


## Gambler 12 Chambers result reveal bridge

CORE retains the consumed validator glyph and its chamber index alongside the authoritative Sharpshooter landing record, publishing both as part of `gamblerLastLanding`. This preserves the exact prepared pick for the Interface's post-spin reveal without changing validator selection, Sharpshooter landing, match resolution, or effect execution. The Interface controls only reveal timing; CORE remains the source of both results. CORE_ENTRY version: **1.9.62**.


## Dosa and Dog runtime identity migration

The canonical Player class identity is **Dosa** (`dosa`) throughout class registration, Player action validation and resolution, class authority/executor imports, Skill Pool classification, Skill Ledger ownership, Gameplay State, and Interface class routing. The canonical Companion identity is **Dog** (`dog`) throughout actor registration, battle participants, turn phases, Gameplay State and its exported APIs, skill execution, CORE orchestration, and Interface presentation. The canonical modules are `Player/Classes/DOSA/DOSA_COMBAT_AUTHORITY.js`, `Player/Classes/DOSA/DOSA_SKILL_EXECUTOR.js`, and `Companions/DOG_COMBAT_AUTHORITY.js`. This migration changes names and identifiers only; it does not alter Dosa or Dog abilities, costs, progression, turn behavior, or combat effects. CORE_ENTRY also accepts the legacy launch query `?class=onmyoji` and normalizes it to the canonical `dosa` class before validation and initialization. New links should use `?class=dosa`. CORE_ENTRY version: **1.9.66**.


## Dosa Lantern and Mirror Action Commands

CORE initializes Dosa's encounter-local command state on the Player battle participant: 3 Lantern charges, 2 Mirror charges, no armed Mirror, and reflection strength x1. Lantern validates a living enemy target, spends one charge, deals 1 immediate MIGHT-scaled damage, and applies a three-round `dosa_lantern_burn`. Each tick calculates 1 base damage plus one damage per point of Dog's currently missing MAX HP, then applies MIGHT scaling. Mirror spends one charge and arms protection for the next incoming enemy hit against either Dosa or Dog. The resolved incoming damage is split in half; the other half is reflected immediately at the attacker. Each successful Dog hit against an enemy advances the reflection multiplier x1 → x3 → x6. The multiplier resets after the x6 reflection resolves or when Mirror charges are exhausted. Both actions route through Dosa Combat Authority and Dosa Skill Executor. Their canonical identities are registered in SKILL_POOL, their declarative rules are held in SKILL_LEDGER, and Combat Actors grants them to Dosa through its class ability catalogue. Combat Authority therefore recognizes both IDs during actor skill availability and validation; their charge display is read by Interface Authority. CORE_ENTRY version: **1.9.66**.


## Dosa balance caps and Dog Gnash

Dosa's persistent Light and Dark balances are opposing values, each clamped between 0 and 5. Every gain adds the gained amount to its named side and subtracts the same amount from the opposing side, clamped at 0. Equal Light and Dark values are Neutral; the greater value determines dominance. Lantern and Mirror each shift balance by 1; Embalm and Purify shift it by 2. CORE tracks consecutive Player-turn starts while one balance remains capped. After the balance has remained at 5 through two complete Player turns, CORE applies 1 damage to Dosa at the following Player-turn start and resets both Light and Dark to 0. Dropping below the cap or switching which balance is capped clears the streak. The cap timer is stored with `dosaBalance` in Player state.

When Dosa's Dog uses Gnash while Dark is dominant, Gnash consumes all Dark and has a Low Chance (20%) to perform a second hit against a living target. The second hit uses normal Gnash damage but does not charge Dog the HP cost a second time. When Light is dominant, Gnash consumes all Light; if the first hit deals damage, a Low Chance (20%) restores 1 Player HP, capped at maximum. Equal Light/Dark balance (Neutral) uses ordinary Gnash and consumes no balance. If the initial Gnash cannot execute and CORE falls back to Swipe, no balance is consumed. The rules are declared in Skill Ledger and resolved through CORE's Dog command path and Skill Execution Authority. CORE_ENTRY version: **1.9.79**. Dark Gnash combines the first and optional second hit into a new result object because Skill Execution Authority returns frozen results; CORE does not mutate the execution result.

## Dosa Purify, Osmose, and Light/Dark Balance

Gameplay State persists Dosa's Light and Dark balance values under Player state as `dosaBalance`; older saves receive neutral zero values when read. All balance gains are reciprocal: gaining an amount on one side subtracts the same amount from the other side, with both values clamped to 0–5. Lantern gains 1 Dark and removes 1 Light; Mirror gains 1 Light and removes 1 Dark; Embalm gains 2 Dark and removes 2 Light; Purify gains 2 Light and removes 2 Dark. Equal values are Neutral; the greater value is dominant. CORE_ENTRY version: **1.9.78**.

Purify is the Dosa Purification Discipline command. It requires an active battle, a living enemy, 2 MP, and at least 1 available Mirror charge. It spends one Mirror charge and 2 MP, then has a Low Chance (20%) to instantly defeat the selected enemy. A miss spends one additional available Mirror charge. A successful defeat uses the shared enemy-defeat/reward transaction, including any active Embalm mark. Purify has no legacy Seal cooldown, all-MP cost, HP threshold, or Boss/Swarm exclusion.

Osmose requires an active Dosa battle, 1 HP, and 1 MP. It spends both resources and restores one Lantern charge and one Mirror charge, capped at their battle-start maxima of 3 and 2. While Light dominates, Osmose additionally restores 2 Player HP, 1 Dog HP, and 1 Dog MP, capped at their maxima. While Dark dominates, Dog's outgoing damage gains 1 and incoming enemy damage is reduced by 1; independently, each Enemy turn has a Medium Chance (40%) to deal 1 damage to one randomly selected living enemy before enemy actions begin. Neutral balance grants neither dominance package. These effects are resolved in CORE's shared damage and Enemy-turn paths rather than through per-skill object logic. CORE_ENTRY version: **1.9.73**.


## Dog Embody and Form 5 Transfer

Dog's commanded action catalogue contains the Yōma Ledger versions of Gnash and Swipe plus Embody. CORE validates Embody against the canonical Dog actor skill access and applies it as a persistent battle condition. It can be activated only while Dosa's Light or Dark balance is dominant. The condition ends when its recorded dominance no longer matches current balance. At the start of each Dog turn, Light Embody restores 1 Dog HP; each Dog-origin damage instance gains additional damage equal to Player Humanity × 0.100. Dark Embody adds 1 damage to Dog-origin hits and costs Dog 1 HP at the start of each Dog turn. Dark's separate Osmose package (Dog +1 damage and -1 incoming enemy damage) remains active and stacks. Dog's Form 5 Transfer unlock is enforced in Gameplay State and exposed in Dog's Discipline; physical Spellbook selection and replacement rules remain unchanged. CORE_ENTRY version: **1.9.73**.


## Dosa Inventory actions — Fuse Tarots and Unstable Talisman

Fuse Tarots is a shared Inventory function, not a Dosa ability or Occultism Discipline entry. CORE accepts the Inventory fusion command for any Player class, only outside battle. It validates two different inventory indexes, requires both inputs to be regular Tarots with one stored skill each, consumes both inputs, and creates one Lucky Tarot containing one randomly selected input skill at equal 50/50 odds. Lucky Tarots are not valid inputs. The Interface exposes the same two-slot drag-and-drop flow to every Player class.

FEED DOG is attached only to Unstable Talismans and requires a Dosa run with Dog present. CORE rejects use during battle or a Talk encounter. Gameplay State validates the selected item category and Dog's state, consumes one Talisman, restores 3 HP to a living Dog or ends Hibernate and restores 50% MAX HP, and applies the caller-supplied GP award. CORE supplies 1 GP by default, with a Medium Chance (40%) to award 3 GP instead; Dog's current Form cap and evolution transaction apply. A defeated Dog who is not Hibernating cannot be fed. Unused Talismans expire after five successful movement steps following the battle.

The former Tarot FEED DOG action and the former Create Tarot / Burial Mound conversion route are absent. Transmog has no active CORE command handler or active Player catalogue entry; its former Spellbook-to-Talisman concept is retained only in the Player-class WIP reserve. CORE_ENTRY version: **1.9.73**.


## Dog Brace — reactive Light/Dark stance

CORE_ENTRY routes `dog.brace` from Dog's Combat Action list. Brace costs 0 MP, has a 2-turn cooldown, and applies a 1-turn condition. Each positive damage instance Dog takes while active has a Medium Chance (40%) to trigger an immediate free Swipe if Dog survives. A damaging reactive Swipe has a High Chance (75%) to trigger Great Hunt and a separate High Chance (75%) to find a Mirror charge under Light dominance or a Lantern charge under Dark dominance. The found charge is added at the start of the next Player turn; neutral balance yields no reward. The former Light healing and Dark Freeze effects are removed. These reactions are wired through both CORE's direct damage resolver and Skill Execution Authority's damage callback. Dog's former Guard action and Brace's previous aggro/fatal-survival behavior remain removed. CORE_ENTRY version at this branch audit: **1.9.175**.

## Shared Player Call — Skill Ledger correction

Call / Dismiss is a shared Player-level ability, not a Dosa Purification Discipline ability. The Charm Inventory route requires an empty Companion slot, summons the selected Charm Yōma, and consumes a base 3 MP without consuming Talismans or draining the Player's remaining MP. The Skill Ledger now records Call with Player ownership, `player_ability` classification, and `mp: 3`, with no Discipline assignment. Accessory MP-cost modifiers remain applied by the existing CORE cost helper. Skill Ledger version: **1.0.25**.


## Soul Etcher class Action Commands and Body Horror integration — CORE_ENTRY 1.9.136

CORE resolves Soul Etcher's Shoot, Absorb, and Point as class Action Commands through the existing class-ability validation and execution pipeline. They share the class Action Command route used by Dosa's Lantern and Mirror; no separate Soul Etcher combat-action category or dependency is registered. Absorb selects a random living Companion and applies its Medium Chance (40%) kill / caster regeneration or 2-damage failure result. On success, the caster also receives the shared Guard protection: incoming damage is capped at 1 per hit during the following Enemy turn, expiring at round end. Point spends 1 HP (requiring at least 2 current HP) and either commands all living Companions to deal 1 flat damage each or creates an Organelle that strikes for half current Player HP after cost and joins a Companion slot after the Player turn.

Body Horror's Split Off passive runs at Player-turn start when its one-Player-turn cooldown has expired, a Companion slot is available, and Soul Etcher has at least 2 HP; it subtracts 1 Player HP and creates Pound of Flesh. A successful cast sets the next eligible Player-turn round to the current round + 2, skipping the immediately following Player turn. Failed eligibility checks do not start or extend the cooldown. Charm Call and Split Off now use the same CORE vacant-Companion-slot resolver: both select the first available slot using the same participant `companionSlot` metadata, while Split Off retains its class-specific HP cost, passive trigger, and clone participant data. Split Off does not invoke or consume a Charm, MP, inventory, or a Player action. The Soul Etcher clone is registered as a normal Battle Authority party participant with `soulEtcherClone` and `companionSlot` metadata; the existing Interface Authority battle subscription immediately updates both the normal Companion slot and the mirrored Body Horror Discipline slot. Its action remains deferred until its scheduled Companion phase. Point's existing Soul Etcher-specific slot-selection behavior is unchanged. At the start of each flesh clone's own Companion turn, every Soul Etcher clone except Perfect Clone has an independent Medium Chance (40%) to recover 1 HP. This recovery is allowed to overheal; Organelle recovery also updates its recorded peak HP for Genetic Hardening. Pound of Flesh then resolves its passive Substantiate Medium Chance (40%) death check; only if it survives does it attempt Medium Chance (40%) Wild Growth. If growth fails, Pound of Flesh remains at its current HP and takes no attack action. Whenever Pound of Flesh evolves into Organelle—through natural Wild Growth or forced evolution from Point / Split Off—its entire current HP is carried over as temporary Bio Resilience above the Organelle's base 2 HP; the inherited bonus is removed by the existing Bio Resilience expiry clock. CORE also resolves Organelle Absorb and evolution, Genetic Hardening, Perfect Clone destabilization-first Companion turns, automatic Shoot, and expiry. Flesh clones follow normal Companion death handling: when HP reaches 0 they are immediately removed from Battle Authority, clearing both the actual Companion slot and mirrored Body Horror slot. Perfect Clone first has a Low Chance (20%) to destabilize and die instantly; if it survives, it has a High Chance (75%) to Shoot. Both rolls occur on its own Companion turn. Turn Authority 1.3.6 includes Soul Etcher clones in Companion-phase scheduling and permits a scheduled Companion action to complete phase advancement even when that Companion is defeated or removed by its own action. Player action completion still requires a living Player. The former Body Horror subsumption / deliberate corpse-creation handler and its pending condition are removed. The runtime uses the existing Battle Authority participant and two Companion slots; no separate companion inventory or authority was introduced.


## Soul Etcher Absorb — Companion removal

On a successful Absorb, CORE sets the selected living Companion to 0 HP and runs the existing Soul Etcher Companion-slot cleanup. This removes defeated ordinary Companions, summoned Yōma, and Soul Etcher clones through their established removal paths. On success, the caster immediately restores HP equal to the selected Companion's HP remaining immediately before it is killed, capped at 50% of that target's MaxHP. The immediate recovery is applied to the actual caster: Player casts synchronize authoritative Gameplay State and Battle Authority, while Organelle casts restore that Organelle and update its tracked peak HP. In addition, a 2-action-turn, 1-HP-per-turn regeneration condition is attached to the caster by caster ID and is only ticked for that same caster: Player casts recover the Player at the start of the next 2 Player turns, while Organelle casts recover that Organelle at the start of its next 2 Companion turns. These ticks are action-turn based, not round based. Each recovery tick decrements the condition by matching its caster ID rather than object identity, because Battle Authority returns cloned participant snapshots. The selected Companion receives no regeneration or failure penalty; it is only the kill target. The success log names both the caster and the target explicitly. When the Player casts Absorb, CORE also records the outcome on the Player battle participant metadata as `soulEtcherAbsorbResult` (`success` or `failure`); automatic Organelle casts do not change the Player's result marker.


## Soul Etcher Homunculus Arts runtime — CORE_ENTRY 1.9.127; Turn Authority 1.3.7; Skill Pool 1.3.16; Skill Ledger 1.0.41; Combat Actors 1.4.11; Player Class Combat Authority 1.4.7; Interface Authority 1.26.78

CORE registers Crystallize, Process, and the shared Prime / Detonate control as executable Soul Etcher Homunculus Arts Discipline abilities through the existing Player class action validation and execution pipeline; Skill Ledger **1.0.41** records their declarative costs, targets, durations, and effects, with explicit duration clocks distinguishing positive effects that expire on Player returns, negative Player conditions that tick after the Player turn, negative Yōma conditions that tick on Yōma turns, and utility effects such as Split Off that tick after the affected clone's own turn. Subsume maintains independent Player-return and Yōma-turn durations. Crystallize costs 2 MP and opens a Shoot-stack application window that remains active through two complete Player turns after casting. It expires on the third subsequent return to Player control, before that Player turn's action; it does not expire during the preceding round-end processing. It then enters a one-Player-turn cooldown. Shoot hits by Soul Etcher and automated Perfect Clone Shoot add up to three Crystal stacks to the struck enemy while the window is active. Each successful hit also independently rolls a 75% additional Shoot against the original target and a 40% Reverberate that hits every living enemy; follow-up hits apply normal Crystallize hit effects without recursively triggering follow-ups. If the window expires naturally, all Enemy Crystal Stacks, accumulated Stun buildup, and Player Crystal Facets are cleared. Process is exposed when an enemy has three stacks, kills the selected fully crystallized enemy, consumes its stacks, and restores 3 HP to the Player and each living Companion, respecting defined maximum HP.

The three-shard crystal tracks successful Soul Etcher Shoot and Perfect Clone Shoot hits. Each shard remains active through the Player turn after its creation and expires at the end of that following Player turn. Point consumes a fully stacked target's Crystal and checks living Companions in slot order: skip Perfect Clones, force the next flesh-clone evolution, or kill the first non-flesh Companion without a bonus; if both living Companion slots contain Perfect Clones, restore 1 Player HP. Point costs 1 HP (requires at least 2 current HP) and retains its normal attack / no-Companion behavior.

Prime consumes the Player turn, marks all living Companions as armed, and suppresses their actions during Companion phase except Perfect Clone Shoot. The state persists until Detonate. Detonate consumes all active shards and deals (shards consumed + living Companions at detonation) damage to every living enemy. Each armed Companion independently has a 20% survival chance; survivors independently have a 75% chance to become Perfect Clones. The Interface Authority renders the three shard facets and the two-state Discipline controls. Runtime versions: CORE_ENTRY **1.9.98**; Interface Authority **1.26.78**; Combat Actors **1.4.11**; Player Class Combat Authority **1.4.7**; Skill Pool **1.3.16**; Skill Ledger **1.0.33**. Source integration and documentation are recorded; no browser or in-game test is claimed.


## Character Select presentation contract — Interface Authority 1.26.78

Character Select is an Interface Authority presentation of the selected Player class catalogue. It displays class identity, starting stats, class abilities / Player Combat actions, and all Disciplines belonging to that class; Disciplines are not independently selected. Soul Etcher's Homunculus Arts entry includes the three-shard crystal / Crystallize / Process / Point / Prime-Detonate rules. Tarot Invocation is WIP-only and is not registered or executable. The Character Select layout is viewport-fitted without an internal vertical scroll region. Its footer anchors RETURN TO MAIN MENU bottom-left and CONTINUE TO MAP SELECT bottom-right. This is presentation only; it does not change CORE class selection, action validation, or gameplay authority.


CORE_ENTRY **1.9.102** coordinates Player-facing door interaction. Red locked-edge doors and green unlocked-edge doors both instantiate inspectable physical door models. A matching key is consumed to change a red door from locked to unlocked/closed; the Player then uses the door's Talk menu **OPEN** action. Authored green unlocked doors enter the same Talk menu directly on inspection. Unlocking preserves the closed model and collision; opening hides the model and removes the physical door obstacle. Unlocked and opened states are retained separately by the session-scoped per-map persistence ledger.

## Combat duration clock execution — CORE_ENTRY 1.9.127; Turn Authority 1.3.7; Skill Ledger 1.0.41

Combat duration is resolved by the clock declared for each effect, not by one universal round-end decrement. Positive timed Player effects use Player returns: their duration advances when the Player phase begins. Negative conditions on the Player use Player turns: their duration advances after the Player completes the turn. Negative conditions on Yōma use Yōma turns / the Yōma round-resolution path. Utility lifetimes such as hostile Split Off copies use the affected copy's own completed turn. Cooldowns, damage-over-time schedules, and Companion lifetimes remain separate unless their own rule explicitly assigns one of these clocks.

CORE routes Player turn completion through Turn Authority's `onPlayerTurnEnd` callback. Player-return effects and positive Spellbook effects declared `player_rounds` are advanced at Player-phase entry; Player Spellbook Conditions declared `player_turns` are advanced at Player-turn completion. Hostile Split Off copies decrement after their own enemy action and are removed when their utility-turn count reaches zero. Dog's Subsume restraint and the enemy latch are independent: the Dog-side restraint advances on Player returns, while the target-side negative condition advances on Yōma turns. Dog's targetability is restored only when its restraint is removed.

Exceptions remain explicit: Enemy Crystal Stacks and accumulated Stun buildup expire after their separately defined two-turn interval; Crystallize remains active through two complete Player turns after casting and expires at the third subsequent return before the Player acts. This clock contract does not convert cooldowns into effect durations or change the documented duration counts.


## Log Book model injection and World references — CORE_ENTRY 1.9.167

CORE injects the three Runtime segments and the current World persistence snapshot into the Interface Log Book. Runtime remains one persistence file with three segments; Interface is only a presentation consumer. CORE's Runtime recording wrappers add a structured `worldReferences` array to event results when a result identifies a World object through `talkerInstanceId`, `targetId`, or `target.id`. Each reference is resolved by World Authority and stored as the stable World observation-target ID and display label. Interface renders the label as an inline gold link and delegates highlighting to World Authority 1.16.1. CORE does not parse event prose or create a parallel object registry.

CORE connects Runtime and World commit notifications to Log Book section refresh. UI/UX **Refresh UI** is a live read/re-render of current in-memory owner state; it does not reload, reset, restart, or restore an older persistence snapshot.

## Developer Workbench integration — CORE_ENTRY 1.9.203

CORE_ENTRY passes the live runtime, Geometry Authority, and Rendering Authority into the optional World Investigator installation. The resulting in-game Developer Workbench is opened through the existing WORLD DEBUG toggle or F8 and has three views: World Investigator, Asset Manager, and Task Monitor.

The Asset Manager reads runtime-registered map assets (map ledger, catalogue, active world map, and XMAP archive registry) and the existing Material Authority profile registry. The Task Monitor reports available world, gameplay, battle, rendering, material-application, and persistence status. It does not present a fabricated job queue: the current runtime does not expose a general-purpose task/job queue API.

This is read-only diagnostics. It does not replace the internal map parser, change ordinary map loading, edit assets, or write authored map data. Browser and live-game verification remain outstanding.

### Map-source URL audit correction

The selected MAP_SOURCE_REF now governs the dungeon manifest (.dungeon) fetch as well as the catalogue, BMP/sidecar, XMAP manifest, and XMAP archive fetches. The prior relative import.meta.url manifest path would have bypassed the selected Designer MAPS source; it has been replaced with a URL resolved against MAPS_RAW_BASE. CORE_ENTRY remains 1.9.203.


### XMAP archive filename and identity contract

XMAP discovery accepts descriptive filenames made of two or more alphanumeric segments separated by hyphens and ending in `.xmap` (for example, `mapsize-test.xmap` or `prison-tester1-map.xmap`). The filename is an archive label and is not required to equal the dungeon ID stored in `dungeon.json`. CORE parses the archive and uses its validated internal payload ID as the authoritative dungeon identity. A second archive declaring the same internal ID is rejected; floor IDs continue through the normal map-ledger collision checks.


### Explicit MAPS source verification and requested-map loading — CORE_ENTRY 1.9.209

CORE reports the runtime branch, map-source branch, immutable map-source commit, exact `Authorities/03_GEOMETRY/MAPS/` directory, catalogue URL, XMAP inventory, requested map ID, selected map ID, and selected archive URL in the browser console. The runtime map ledger also exposes `sourceBranch`, `sourceCommit`, and `sourceDirectory` alongside its catalogue URL. Catalogue, XMAP, dungeon manifest, BMP, and legacy sidecar requests use `cache: "no-store"` so a load makes an explicit network request to the pinned source rather than relying on a stale browser cache. The immutable commit remains the authority; no Performance-local MAPS fallback or branch-alias fetch is used.

A map can be forced by adding its exact registered ID to the entry-page URL, for example `?map=dungeon-map-floor-001`. The existing map selector validates that ID against the catalogue plus parsed XMAP archive floors and fails with a clear error if it is absent. For `mapsize-test.xmap`, valid floor IDs are `dungeon-map-floor-001` through `dungeon-map-floor-007`; floor 004 is the preview floor and floors 005–007 are battle maps. Without `?map=...`, existing random map selection remains unchanged. Source-level checks only; browser network and rendered-world verification remain outstanding.


## Automatic legacy BMP inventory — CORE_ENTRY 1.9.210

The generated `source-index.json` now includes every valid hyphenated BMP filename in the pinned MAPS directory, in addition to the XMAP archive list. The entry page validates and passes this inventory to CORE as `legacyBmpMaps`. CORE adds BMPs absent from `catalogue.json` to the normal map ledger as standalone legacy maps and uses the existing automatic sidecar path to load a matching `.mapdata` or `.objects.json` file when present. Existing catalogue entries remain authoritative for explicit dungeon membership and sidecar declarations. Duplicate IDs are skipped, not registered twice. No map files are copied or modified.