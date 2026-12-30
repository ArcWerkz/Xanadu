## World Investigator syntax repair

Closed the `panel.innerHTML` single-quoted HTML template in `WORLD_INVESTIGATOR.js`. The missing terminator caused a JavaScript parse failure at line 85 and prevented the Performance source branch from loading. This is a syntax-only repair; no World Instance or World Authority version changed. Browser startup has not yet been verified.

## Performance-sandbox World Investigator

`WORLD_INVESTIGATOR.js` is a diagnostic utility installed by CORE after the runtime has started. It uses the existing World Instance scene, camera, and canvas for raycast picking. While active, it highlights selected visible objects and reports their stable observation ID or object name, transform, geometry/material information, userData, live Gameplay State and Battle Authority snapshots, parent/child object tree, registered observation metadata, authored placement/transition records at the selected tile, and explicit event/interaction metadata exposed by Map-Map records. Selection is observational: it does not invoke the selected object's gameplay action or mutate authored map data. F8 or the visible WORLD DEBUG toggle activates/deactivates the overlay.

The utility's relationship view reports only relationships present in the live object tree or explicit runtime/map metadata; it does not invent hidden script connections. The current implementation is source-level only. Live browser picking, object highlighting, UI behavior, and event-link coverage remain unverified. No World Instance or World Authority version was changed by this utility.

## Backdrop Paint and instanced presentational scenery — World Instance 1.7.37

- World Instance renders authored Backdrop Paint anchors in a dedicated `XANADU_PRESENTATIONAL_BACKDROP` group. Village, Mountains, Forest, Ruins, and Junk / Clutter presets are batched into one `THREE.InstancedMesh` per preset.
- Each anchor carries an independent vertical Height offset and world-Z Depth offset. Variation is deterministic from tile coordinates.
- Backdrop meshes are visual-only. They are not registered as collision, placement obstacles, material targets, interaction targets, navigation geometry, or gameplay objects.
- Dungeon Builder **1.7.12** validates and forwards the additive `backdrop` mapdata records. XMAP floor payload version and existing terrain/wall/object records remain unchanged.
- Source-level implementation only; live browser rendering, XMAP round-trip, and visual placement remain unverified.

## False Wall whole-section demolition — World Instance 1.7.36

False Wall target segments resolve physical wall meshes through the authored tile registry using supporting-line identity and projected segment overlap. DEMOLISH removes each complete registered physical wall mesh intersected by the target, rather than rebuilding or subtracting an aperture. Where the physical wall builder has split a logical run around a reserved door opening, only the registered physical mesh sections intersected by the False Wall target are removed; no door, frame, or replacement geometry is spawned.

Removed meshes are retained by False Wall ID and restored through the existing persistent-state restoration path. Their placement-obstacle registrations are removed while demolished and re-added on restoration. Axis-aligned wall construction retains the duplicate-span correction. Source-level checks only; live browser/gameplay geometry and collision verification remain outstanding.
---

## Modular World actuation throughput — World Instance 1.7.30

World Instance retains ownership of player position, orientation, collision, traversal, movement animation, and successful-step processing. Input is routed through the World-local `WORLD_ACTUATION.js` support module; this is not a new Authority and does not move player or world-state ownership.

The actuation gate separates three input paths:
- **Forward:** holding W / Up drives a continuous one-tile impulse stream. While a movement animation is active, the gate retains exactly one pending step at most (buffer +1); further Forward input does not accumulate additional queued steps. When the current animation completes, that step is dispatched through the existing World movement method and is validated against the then-current World state. Releasing Forward or losing window focus clears the pending step. A blocked step stops further attempts until the key is released and pressed again.
- **Turn:** A / Left and D / Right dispatch independent discrete quarter-turn commands. They do not use the Forward buffer.
- **Pop:** S / Down dispatches one discrete 180-degree turn command. It is not implemented as two quarter-turn commands and uses a deterministic half-turn animation direction.

The gate does not perform collision checks, update player coordinates, bypass movement locks, or own post-step effects. Existing World movement remains the only movement commit path; successful steps continue through the existing World Authority and CORE processing. Eye look, turn animation, battle locks, world replacement, and shutdown cancel or reject pending Forward input as appropriate.

Support module: `WORLD_ACTUATION.js` (**0.1.0**). World Authority source header: **1.16.3** (exported `AUTHORITY_VERSION`: **1.16.2**; see version discrepancy note below). The implementation is covered by `WORLD_ACTUATION.test.mjs`; live browser/gameplay verification is separate from the module-level regression tests.

---

67926f55f43809f79ea8d1251bea386005ce3d9e## False-item room-local glow outlines; chest lifecycle and Eye Scan targets — World Instance 1.7.21

World Instance uses one shared chest construction path for ordinary loot chests, Booby-Trapped Chests, and Stalker Mimic Chests. The in-game chest model scale is **0.5** of its previous size; the glow radius is reduced proportionally. This shared construction path applies the size reduction to every chest variant, including dynamically spawned normal chests and restored map-persistent chests.

A chest remains active while it still contains its reward or encounter: it floats, rotates, and keeps its type-specific glow (green for ordinary/special loot chests, purple for Stalker Mimic Chests). It does not fall or lose its glow merely because it has been inspected or targeted. Depletion is an explicit state transition:
- Ordinary loot chest: depleted when its opening transaction begins and its contents are awarded.
- Booby-Trapped Chest: each completed Yes resolution consumes the chest according to CORE's single-roll outcome. It depletes when a Stalker emerges or a reward is awarded; the specified destruction outcome destroys it. A failed encounter initialization is a runtime failure, not a fourth gameplay outcome, and must not be converted into the self-destruct result.
- Stalker Mimic Chest: remains active until its Stalker encounter successfully begins, then depletes as the Mimic is revealed.
- Depleted chest: glow and rotation stop; the chest descends to the floor and remains as an inert empty chest. A destroyed chest is removed from the world and its interaction/placement registrations.

The same depletion transition is used by ordinary chest opening, special chest resolution, Mimic activation, destruction, and persistent-state restoration. Depleted chests restore in their settled empty state; active chests restore with their floating/glowing behavior intact.

World Instance registers the Eye-observable world targets and exposes their stable identity and current object metadata to CORE. The default interaction button remains **INSPECT** until a full Eye Scan completes; Interface Authority then selects the action context for the acquired target. Every authored false/deceptive item is an Eye target: False Walls (both tile-wall and wall-segment targets), False Candles, False Doors, Booby-Trapped Chests, Booby-Trapped Doors, and Magically Sealed Doors. Ordinary walls, floors, and ordinary non-special candles are excluded. Existing ordinary loot chests, decorative Stalker Mimic Chests, torches, pillars, and Talker/NPC models remain eligible where registered. Eye ray selection must resolve registered false-item targets even when their target proxy overlaps the corresponding authored wall surface; unrelated nearer geometry remains an occluder.

All six false/deceptive item types receive a faint, feathered beige glowing outline while the Player is in the same room: False Walls (tile-wall and wall-segment targets), False Candles, False Doors, Booby-Trapped Chests, Booby-Trapped Doors, and Magically Sealed Doors. The glow uses a soft outer halo with a restrained beige contour; it is not an Eye Scan requirement and does not reveal ordinary walls, floors, ordinary candles, or other non-false objects. Each outline is hidden when the Player is outside that item's room and becomes visible again on room entry. World Instance resolves room membership from active map room tiles and refreshes visibility as the Player position changes. Target registration, outline rendering, and outline visibility remain separate concerns.

False Wall and False Door are distinct types. False Wall's **DEMOLISH** action removes the complete registered physical wall section intersected by its authored target. It does not create an aperture, rebuild geometry, or spawn a door or frame. Removed wall meshes are retained by False Wall ID so the existing persistent-state restoration path can put the complete sections back. The observation target is removed after demolition. False Door action context is supplied to the Eye observation from the active candle-association state. False Door action context depends on nearby False Candles: **ANALYZE** when candles are nearby, with the interaction explaining that a switch must be found elsewhere; **LOCKPICK** when no candles are nearby. False Door LOCKPICK has a Medium Chance (40%) to open and a Medium Chance (40%) to leave the door damaged and impassable.

False Candle **EXTINGUISH** activates its associated False Door switch. Associations are limited to 75 tiles and no more than one floor difference. Multiple candles assigned to a door create multiple required switches. When multiple doors and candles are present, weighted sorting determines how many candles are assigned as requirements for each door; no numeric weights are specified. Required switch sets are retained for the dungeon session, and extinguished state persists across floor transitions. A door opens when all of its assigned switches have been extinguished. An unlinked candle resolves its room event through CORE; a spawned chest is an ordinary chest, not a Booby-Trapped Chest.

Booby-Trapped Chests remain special instance chests and distinct from Mimic Chests and ordinary loot chests. Their DISARM outcomes are resolved by CORE. Booby-Trapped Doors and Magically Sealed Doors retain their own observation identities and state, separate from normal keyed doors. World Instance exposes the target lookup and world-state operations needed by CORE without merging these object types.

World Authority: **1.14.2**. World Instance: **1.7.36**. Runtime chest scale and shared depletion lifecycle, room-local hint visibility, observation action metadata, and whole-section False Wall demolition are implemented in WORLD_INSTANCE.js. False Wall targets resolve physical wall meshes from their authored profile/Smart Trace segments; DEMOLISH removes the complete registered physical wall sections intersected by the target. Removed meshes are restored from the False Wall ID's retained references when the matching persistent state is removed. Source-level checks only; no live browser or in-game test has been performed.

## Deceptive object registration and Eye target data — World Instance 1.7.14

World Instance loads the authored deceptions map-data collection and applies it to the matching chest placement, candle placement, door edge, or wall profile. Eligible Eye observations include ordinary loot chests, decorative Stalker mimic chests, torches, pillars, all registered Talker/NPC models, special False Candles, False Walls, False Doors, Booby Trapped Chests, Booby Trapped Doors, and Magically Sealed Doors. Ordinary candles are not registered as Eye targets. False Doors and False Candles receive a world-space outline.

Special door and chest states retain their underlying world identity and are exposed through observation metadata. World Instance provides target lookup, candle extinguishing, special chest destruction, normal chest spawning, door damage, door dispel/open, and false-door demolition operations. Persistent world state also retains destroyed special chests, damaged doors, and normal chests spawned by False Candle events. Normal chest/key-door state remains separate. False Wall is kept distinct from False Door.

False Candle / False Door links are resolved by CORE from the authored dungeon bundle: maximum 75-tile distance and maximum one-floor difference. Required switch sets are rolled once per dungeon session and retained while moving between floors. Extinguished candle state is retained across floor transitions for that session; a door opens when every assigned switch is extinguished. World Instance: **1.7.14**; World Authority remains **1.14.2**.


## Historical design contract — superseded by implementation above

World Instance owns the Eye's center-ray observation and target identity; World Authority owns stable world-object registration and world-state operations. CORE coordinates the interaction transaction and calls the owning gameplay authority. Interface Authority owns only the acquisition presentation, Event Log display, and action-button routing. The Eye's existing glyph remains unchanged; its acquisition tick-ring is a separate Interface element.

The eligible Eye target set includes False Walls, False Candles, Booby Trapped Chests, Booby Trapped Doors, Magically Sealed Doors, all NPCs, and world objects other than ordinary walls, floors, and ordinary non-special candles. False Doors and False Candles are outlined. Acquisition requires holding the Eye over the target until the separate ring fills; release commits the acquired target, returns the Eye to rest, and exposes its action. Existing Eye camera recentering, movement lock, and ordinary Inspect/Talk behavior remain separate.

False Candle / False Door association rules:
- A candle may act as a switch for a False Door when it is within 75 tiles and no more than one floor difference from the corresponding door.
- If there are more candles than doors, a door may require multiple candle switches. If multiple candles are in range of a door, every candle assigned to that door must be extinguished before it opens.
- If multiple doors are in range, candle requirements are rolled for the door associations; do not assume a fixed one-to-one mapping.
- If no candles are in range, DEMOLISH destroys the deceptive wall/door structure.
- The exact naming relationship between False Door and False Wall remains unresolved; preserve both terms until the design explicitly maps them.

A False Candle with no associated door resolves a room event when extinguished: Low Chance to spawn a normal chest in the room, Low Chance to draw a Stalker, or Medium Chance to do nothing. The spawned chest is an ordinary chest and uses ordinary chest behavior; it is not the special Booby Trapped Chest instance.

A Booby Trapped Chest is a special instance chest. Its DISARM prompt offers Yes / No. Yes resolves a Medium Chance reward roll and a separate Medium Chance chance to take 1 damage, then destroys the special chest. A successful reward roll grants one random Tarot, Yōma Charm, or 2,000–5,000 Gold. No turns the Player 180 degrees and closes the interaction. Ordinary loot chests retain their existing loot rules.

A Blocked Door is authored through the Falsifier on exactly 1 or 3 consecutive red edge segments. It is permanently impassable: keys, lockpicking, dispel, demolition, damage, and persisted unlocked/open states cannot bypass it. INTERACT logs exactly “The door won’t budge.” A Magically Sealed Door requires exactly 1 or 3 consecutive green edge segments. False Door and Booby Trapped Door are the lockpickable door states and require exactly 2 consecutive red or green edge segments.

A Booby Trapped Door uses LOCKPICK and a Yes / No prompt. Yes has a Medium Chance to open it unharmed and a Medium Chance to damage it, leaving it blocked. No turns the Player 180 degrees and closes the interaction.

A Magically Sealed Door uses DISPEL. Each attempt costs 1 MP. Medium Chance opens the door and disables the seal; Low Chance deals 1 damage and fails; Low Chance charges an additional 1 MP on success.

World Authority: **1.14.2**. World Instance: **1.7.14**. Runtime implementation is recorded above.


# WORLD Runtime Dossier

## Scope and ownership

World Authority is the stable API for the active World Instance. It exposes world/map state, Player movement and inspection, collision/walkability queries, world-root attachment, and integration points for encounters and Gameplay State.

World Authority reports runtime version **1.16.1**. The exported `AUTHORITY_VERSION` is authoritative. World Instance reports version **1.7.23**. World-local actuation throughput is provided by `WORLD_ACTUATION.js` **0.1.0**.

## Isolated map snapshot rendering

World Instance supports an opt-in previewOnly construction mode for XMAP snapshots and Designer previews. It builds Three.js world geometry from the designated floor on a detached canvas, applies shared Material Authority materials in the runtime cache path, and renders without registering global keyboard/resize listeners or starting the live exploration render loop. `renderSnapshot()` accepts a camera pose, renders one frame, and returns an encoded WebP Blob. Preview-only instances render authored encounter/object markers; the snapshot workflow attaches cloned Boss Yōma model geometry without sharing disposable mesh resources with the live world. Preview instances are shut down and their WebGL contexts released after capture; they never replace or move the active Player camera. The Preview Player supplies the camera tile and cardinal facing.

## World Instance

`WORLD_INSTANCE.js` owns the Three.js scene, camera, renderer, render loop, world geometry, world-space UV coordinates, material-target registration, exploration movement lock, and the underlying keyboard movement/turn handling.

A successful movement step records one Gameplay session step, resolves active Spellbook movement effects, applies the optional encounter-step modifier, and invokes the configured step callback before random-encounter and manifestation checks. The Player's logical tile and successful-step effects update immediately, while the rendered World translates between tile centers over 120 ms with a smooth ease-in/ease-out. Movement and turning input are ignored until that visual step completes; the destination is snapped exactly at the end. Direct position handoffs and session resets cancel any in-flight visual interpolation and snap to their authoritative destination. Encounter modifiers multiply together: Temperance advances threshold progress twice as fast, while Spectre's active field protection advances it at one quarter rate. Spectre's counter consumes one of its six steps on each successful movement step only. Blocked movement and turning do not record a step. Movement and turning are blocked while a battle is active.

### Floor, wall, and void rendering

Floor terrain never implies a wall. The World Instance renders floor surfaces as open platforms; it does not generate perimeter walls around exposed floor edges. Walls exist only when the map explicitly authors them in its independent wall layer (profile walls or line segments). Selecting any floor terrain type does not change this rule. Unauthored edges remain open, allowing sightlines across separate platforms and over platform edges.

Exposed floor edges receive vertical side faces extending from floor level to the configured void depth (default 2 world units). Internal edges shared by adjacent floor tiles remain hidden. Floor-to-void side faces use the selected void gradient; other exposed platform sides use the floor material. This is presentation geometry and does not change collision or traversal.

Smart Trace and authored line-segment wall endpoints are stored in the Dungeon Map Designer's tile-center coordinate space. Runtime translates both endpoint axes by +0.5 before geometry construction and door-opening matching, placing the wall centerline on the exact grid intersections and cell sides shown in the Designer. Profile-wall coordinates remain tile-relative and are not shifted.

Door edges (`locked` and `unlocked`) define architectural openings on the same grid-edge coordinate system as authored wall segments. Runtime reserves those intervals when constructing collinear wall runs, then builds two jambs and a header around each opening. The door panel is inset within that frame and sized from the configured wall height. Opening a door hides only the panel; the architectural frame remains.

Black map cells are explicit recessed voids, not black floor paint. Their lower surfaces render at the configured negative elevation (default 2 world units below floor level). Exposed floor-tile sides extend down to that elevation wherever no neighboring floor tile exists. Floor-to-void side faces use the selected void gradient; other exposed platform sides use the floor material. Void depth is independent of wall height, and the void is not enclosed by automatically generated perimeter walls.

World Instance exposes controlled access to the world root and material targets. Other authorities may attach their own objects through the world-root contract; they do not take ownership of the World Instance.

Authored map transitions render a diagnostic purple cylinder at each transition point. Stair transitions have one marker; Area Transitions show two distinct portal endpoint markers, with no connecting line. Each cylinder is 0.8 units in diameter inside its 1-unit tile and 3.5 units high, extending from floor level (Y=0) to the wall-height ceiling boundary (Y=3.5). Markers are visual-only and are not added to movement occupancy or placement obstacles. `getTransitionMarkers()` exposes the generated meshes for runtime inspection.

Area Transition endpoints are paired portal tiles. A successful movement step onto either endpoint immediately transports the Player to the other endpoint regardless of approach direction. The Player's current facing is preserved, and the local portal handoff does not rebuild the map or reset map-local state. Cross-map destination assignments remain supported. Stair tiles retain their existing facing-sensitive activation. If an Area Portal endpoint shares a tile with a stair, the Area Portal takes precedence on contact.

UP and DN staircases render as passable, tile-sized 1×1×1 assemblies. Each has three graduated steps, with each tread occupying one-third of the tile's run, plus banisters on both sides. UP remains blue and DN remains green; both models retain their existing colors and transition activation behavior. Each authored stair tile produces its own staircase and paired transition on the adjacent floor.

## World Authority responsibilities

World Authority:

- Initializes, starts, shuts down, and replaces the active World Instance.
- Exposes active map data through `getMapData()`.
- Exposes `getPersistentState()` and `restorePersistentState()` for map-local unlocked-door, opened-door, and opened-chest state during World Instance replacement.
- Exposes `unlockDoor(doorId, keyType)` and `openDoor(doorId)` as separate operations. Unlocking preserves the closed door model and collision; opening hides the model and removes its movement obstacle.
- Exposes Player/world state and movement, turning, and walkability operations.
- Connects successful movement to Gameplay session records and encounter checks, including the optional encounter-step modifier hook.
- Connects Battle Authority state to the exploration movement lock.
- Coordinates random encounter and map manifestation checks through their dedicated authorities.
- Registers, updates, removes, and inspects world inspectable targets.
- Separates door unlocking from opening: `unlockDoor(doorId, keyType)` changes a locked door to unlocked/closed after CORE validates and consumes the matching key; `openDoor(doorId)` opens an unlocked door after the Player selects OPEN in its Talk menu.
- Exposes Yōma-edge blocking, placement-clearance checks, creation of decorative Mimic Chest props, floor count, and material-target information.
- Exposes the current world root for controlled attachment by other authorities.

World Authority does not select battle participants, construct party participants, generate Yōma models, or own battle lifecycle.

## Player start placement

At fresh startup, an explicit authored Player Position takes priority. If absent, World Instance uses existing beige `startRoom` terrain and selects the available tile nearest the center of that room footprint, facing north. It does not spawn or instantiate a Player Room object. Only if no start-room terrain exists does it use the legacy fixed coordinate and nearest-walkable fallback.

Session reset returns the Player to the resolved initial position and facing. The in-run **Options → Reset Run** transaction calls World Authority's session reset after clearing Battle Authority and resetting Gameplay State; it cancels movement/Eye interpolation, restores the active instance's authored start position and facing, unlocks exploration movement, and clears World Authority's movement/encounter counters. It does not replace the active map or navigate to the Main Menu. The separate **Return to Main Menu** route performs the same world reset as part of a full fresh-session reset before the application refreshes/reloads.

## Active world replacement

`replaceWorld(mapData, playerPosition, persistentState)` replaces the active map/world while retaining World Authority as the stable access point. CORE coordinates the broader transition transaction: movement lock, outgoing map-state capture, old map-bound content cleanup, world replacement, dependent authority rebinding, destination state restoration, destination placement, and registration of destination map content.

CORE maintains a session map-persistence ledger keyed by map ID. Leaving a map captures its runtime map data, unlocked-door IDs, opened-door IDs, opened-chest IDs, remaining room key-drop queues, Boss manifestation activation/trigger state, Stalker room-step/ambush state, and map Talker state. Returning to that map restores those records before exploration resumes. This preserves both unlocked/closed and opened doors, opened/looted chests, consumed room-key markers, Stalker progress and mimic hints, Talker positions/demands, and defeated Nurikabe barriers. Runtime map edits such as Safe Room relocation are retained with the map data snapshot. State is isolated by map ID, so changes on one floor or location do not leak into another. Same-map portal pairs do not rebuild the World and therefore retain live state without a snapshot/restore cycle. Gameplay State and session encounter counters are not reset by ordinary map replacement. The ledger is session-scoped; it is not a disk-save implementation.

The World Map minimap consumes the active map data exposed by World Authority, not the startup map asset. Its synchronization is part of the separate interface implementation and is intentionally not detailed here.

## Obelisk Safe Room

World Instance creates the Obelisk's glowing stone and bone/wire altar model through World Authority. Its stone emissive material and point light pulse during the render loop. The model is attached to the active world and has a CORE-registered Inspect target.

Safe Room floor tiles use the same `MAT-FLOOR-START-001` material target as `startRoom`, while their map terrain remains `safeRoom`. World Authority exposes `createObelisk()` and `setSafeRoom()`; the latter updates active map terrain and moves floor meshes between the ordinary floor and start-room material target groups. CORE refreshes Rendering Authority after the Obelisk relocates. The active map data therefore reflects the current Safe Room for the minimap and later room lookups.

CORE's step handler runs before random encounter and manifestation checks. While the Player is in the Obelisk's current room, the handler suppresses both systems. Entering the room clears persistent Player Conditions and Dog's Spellbook Condition slot. The safe-room state moves with the Obelisk after a failed Transmog. See the [Obelisk dossier](../07_GAMEPLAY/TALK/Obelisk.md).

## Encounter integration

Successful movement steps first resolve active exploration Conditions through Gameplay State and invoke CORE's authored step handler. CORE resolves Stalker room-step conditions before ordinary random encounter and manifestation checks. Eleven successful steps inside a marked room arm a Stalker ambush; the next successful step triggers it. Bosses remain contact-triggered map manifestations with physical map models. Ordinary movement then feeds the random Yōma encounter authority and checks active Boss manifestations. Temperance restores 1 MP per movement step and advances the randomized encounter movement threshold by 2 for that step. Random encounter selection, manifestation selection, battle participant construction, enemy model generation, and combat resolution remain owned by their respective systems.

World Authority locks exploration movement during battle and unlocks it when the battle lifecycle ends. It does not own enemy AI or combat turns.

## Inspection and placement

World Authority provides a stable inspection target registry and delegates each target's inspection description. It also exposes checks for object placement clearance and Yōma wall-edge blockers. Talker and map-object records are coordinated by CORE and the relevant gameplay/geometry authorities. World Instance can place a non-interactive Mimic Chest prop through World Authority; it uses the established chest model but is not registered as a loot chest or inspectable target.

## Door interaction

Both red `locked` edge runs and green `unlocked` edge runs instantiate physical, blocking, inspectable door models. One edge segment creates a single door, two create a double door, and three or more create a grand door. Green-edge doors begin unlocked and closed. Red-edge doors begin locked and closed and require the matching Rusty, Silver, or Boss Key. Inspect targets are registered on both sides and report door identity, width class, key requirement, and current unlocked/opened state. For a locked door, CORE presents the key-use prompt and opens KEY-only Inventory. A matching key is consumed and changes the door to unlocked/closed; a wrong key is retained and leaves the door locked. Both authored green doors and key-unlocked red doors then use the same Talk encounter, titled **TALK // DOOR**, with **OPEN** as its action. Opening hides the model and removes its movement obstacle. Walking into a closed door never unlocks or opens it. Door unlocked and opened states are persisted separately in the session-scoped per-map ledger.

## Source boundaries

- World Authority: `WORLD_AUTHORITY.js`
- World implementation: `WORLD_INSTANCE.js`
- World-local actuation throughput: `WORLD_ACTUATION.js`
- Map parsing/plans: `../03_GEOMETRY/GEOMETRY.md`
- Movement services: `../02_SPATIAL/SPATIAL.md`
- Encounter rules and Yōma roster: `../07_GAMEPLAY/COMBAT/Yoma/Yoma.md`

This dossier describes current source behavior and the session-scoped map persistence contract.


## Main Menu Help — Exploration reference

The Main Menu Help library includes an Exploration category with separate articles for Movement and Encounters, World Maps and Transitions, and Talk Encounters. These articles summarize successful movement-step recording, encounter-threshold behavior, map transitions, map-local persistence limits, and Talker interactions. They are explanatory references only; World Authority retains ownership of movement, maps, inspection, and encounter integration.


## Exploration Eye HUD and observation — current design

The HUD presents the Eye as a free-floating control at its existing screen position. The former circular Compass background, graduated band, degree marks, ordinal labels, and numeric bearing display are removed. A single cardinal letter (N, E, S, or W) appears directly beneath the Eye and follows camera heading independently of Player movement facing.

Dragging the Eye provides constrained free-look without moving or turning the Player: horizontal offset is limited to ±30 degrees and vertical offset to ±45 degrees. Releasing returns the Eye to its resting screen position while the camera recenters on Player-forward over 260 ms. Movement and turning remain unavailable while the Eye is held or returning.

The Eye observes registered objects within three tiles through a center-screen raycast that respects line of sight. Its tooltip is hidden unless a registered inspectable target is currently under the Eye; it displays that target's live description and disappears when no target is under view. Current registrations cover authored torches, loot chests, and locked doors. These observations do not append to the Event Log. The Eye and its cardinal readout are unavailable during active Combat/Talk encounters. This view-based observation is distinct from the existing World Inspect operation, which searches registered inspectable targets directly ahead of the Player (up to two tiles) and retains its existing interaction behavior.

Xanadu deliberately excludes objective, quest, and destination markers and automatic enemy tracking/radar. The existing World Map minimap remains separate. The purple cylinders at authored stairs and Area Transitions are in-world diagnostic transition markers, not navigation or objective markers.


## Exploration Eye runtime — World Instance 1.7.0 / World Authority 1.11.0

World Instance retains ownership of the first-person camera and exposes constrained exploration look to Interface Authority. Horizontal offset is limited to ±30 degrees and vertical offset to ±45 degrees. The offset changes camera orientation only; Player grid coordinates and cardinal movement facing are unchanged. Movement and turning are rejected while the Eye is held and during its 260 ms return animation. Release eases both offsets to zero, restoring Player-forward view. Position handoff/reset clears Eye offsets.

World Instance owns a center-screen observation raycast and observation-target registry. The ray is limited to three world units (three tiles), and the first visible world surface blocks observations behind it. Current registrations cover authored torches, loot chests, and locked doors. Each target supplies a live description callback so changes such as an opened chest are reflected without writing to Gameplay State or the Event Log. Other authorities can register/unregister their own Object3D targets through World Authority's observation API. Only registered objects are described; proximity alone does not reveal an object.

Battle movement locking releases and disables Eye look. Existing forward Inspect registration and behavior are unchanged. No objective/quest/destination markers or automatic enemy tracking are provided.


## Runtime log object-reference bridge — implemented end-to-end

World Authority exposes `getObjectReference(id)` and `highlightObject(id)`. Reference lookup resolves stable observation-target IDs, including the `talker-eye-` registration form used for World-owned Talkers. World Instance draws a gold Box3 outline around the referenced live object; only one highlight is retained, and replacing or unregistering a target disposes/clears the previous helper. Unknown or non-visible targets are rejected.

CORE attaches structured `worldReferences` to relevant Runtime event results before persistence. Interface renders only the referenced object-name span as a gold clickable link within the surrounding sentence and delegates clicks to World Authority `highlightObject(id)`. This applies to registered World-handled objects and interaction points, including doors and false objects. No prose parsing or manual Mark Object command exists. The link/highlight is presentation-only and does not change object behavior, interaction rules, or persistence.

Current World Instance version: **1.7.30**. World Authority source header: **1.16.3**; exported `AUTHORITY_VERSION`: **1.16.2**. The source header/export mismatch is retained as an explicit version discrepancy; neither value is silently normalized in this dossier.


## Off-screen walkable tile resolver API — World Instance 1.7.28

World Instance exposes `findNearestWalkableTileOutsideView(originX, originZ)` directly on its frozen instance API. The method already owns the camera-frustum and walkability checks; this export makes the implementation available to World Authority, which validates the required method during initialization and delegates the Stalker footprint tile query to it. The method returns the nearest eligible floor tile as `{ x, z }`, or `null` when no candidate exists. No selection logic, collision behavior, or World Authority contract is changed.

## Stalker footprint decal presentation

World Instance owns the floor-level paired-footprint decal produced by the existing Stalker marker. It loads `Authorities/09_ASSET/STALKER/FOOTPRINT_DECAL.svg` onto a horizontal **1 × 1 world-unit plane**, matching one floor tile. The transparent artwork is scaled to approximate the foot dimensions of a bipedal person about **5 ft 11 in (1.80 m)** tall; the transparent plane remains tile-sized for alignment and resolution.

Each decal has an invisible **1 × 0.02 × 1 world-unit resolver volume** attached to it. World Instance derives the tile snap from the resolver's world-space bounds, centers the decal on that tile, and moves the resolver with the decal during its eased 380 ms animation. Resolver geometry and material are disposed with the decal.

World Authority exposes the narrow lifecycle and tile-selection API:
- `createStalkerFootprintDecal(id, x, z, direction)`
- `updateStalkerFootprintDecal(id, x, z, direction, onComplete)`
- `removeStalkerFootprintDecal(id)`
- `findNearestWalkableTileOutsideView(x, z)`

CORE selects the nearest walkable, unoccupied floor tile where the complete 1 × 1 tile bounds are outside the active camera frustum when the existing `stalkerSpawnMarker` first activates. It no longer assumes the tile directly behind the Player is usable. The decal then advances along the recorded route on successful in-room Player movement and is removed when the Stalker manifestation begins. There is no separate footprint marker placement. The decal is presentation-only and is not part of World persistence.


## False Wall target geometry and demolition — original World Instance 1.7.30 implementation (superseded)

False Wall targets are assembled from the same authored segment endpoints and orientation used to construct the physical wall. The former DEMOLISH implementation attempted a local-axis geometric cutout; that behavior is superseded by World Instance 1.7.36, which removes complete registered physical wall sections. Removing a deceptive observation target also clears its associated room hint outline and glow.

The Falsifier action mapping remains in CORE: False Wall → DEMOLISH, False Door → ANALYZE/LOCKPICK or linked False Candle switch resolution, False Candle → EXTINGUISH, Booby-Trapped Chest → DISARM, Booby-Trapped Door → LOCKPICK, and Magically Sealed Door → DISPEL. No action semantics or probabilities were changed in this pass. Source-level verification only; live in-game Eye targeting, demolition, and deceptive-object interaction tests remain outstanding.


## Atomic False Wall demolition — original World Instance 1.7.31 implementation (superseded)

The former cutout transaction grouped target-segment cuts and rebuilt wall geometry with rollback. This implementation is no longer active. World Instance 1.7.36 instead removes complete registered physical wall sections and restores the removed meshes through the existing persistent-state path.

Current World Instance at the time of the False Wall implementation note: **1.7.36**. The later Map-Map implementation advanced World Instance to **1.7.43**; the False Wall behavior described above remains the relevant historical behavior. Source-level verification only; live Eye targeting, demolition, collision, and restoration tests remain outstanding.


## Map-Map runtime configuration — World Instance 1.7.43

World Instance consumes authored Map-Map configuration from the optional version-1 `mapMap` payload carried by the XMAP map asset. Authored configuration is reconstructed into runtime scene resources; Three.js objects, GPU buffers, uploaded textures, shader state, and renderer caches are not persisted in XMAP.

### Lighting and preview updates

- Enabled per-placement Map-Map Light settings create runtime point lights using validated authored color, intensity, warmth/coolness tint, and X/Z offsets.
- Candleholder X/Y/Z offsets reposition the existing candle emitter; they do not move the candle mesh or change candle persistence/deception state.
- The isolated Map-Map Viewfinder can receive transient preview configuration separately from the base map asset. Preview overrides do not mutate gameplay World Authority state or the authored map asset.
- `updateMapMapData(payload)` updates tracked Map-Map point lights and Candleholder emitter positions in an existing preview instance. Disabled lights are removed, newly enabled lights are created, and setting changes update existing emitters without rebuilding room geometry.
- Preview shutdown disposes tracked Map-Map light resources.

### Material assignments

World Instance registers floor tiles, authored wall meshes, and pillars as stable material targets keyed by authored mesh name. Duplicate or unnamed target IDs are rejected. Version-1 `<material-overrides>` XML assigns a material profile to a target ID through the existing Material Authority and Material Resources pipeline. Clearing an override restores the target's metadata material fallback. Malformed XML and duplicate target assignments are rejected; stale target IDs and unknown material profiles are warned and skipped.

The XML is authored configuration stored in `mapMap.data.materialOverridesXml` inside the existing version-1 Map-Map payload in `dungeon.json`. It is not a separate ZIP entry or renderer-resource cache.

### Authoring handle

The Map Designer exposes a draggable crosshair on the main map canvas for a selected placement with an enabled Map-Map light; centered Candle placements expose the Candleholder emitter handle. In Select mode, dragging changes only emitter X/Z offsets, not the source object's placement or rotation. One undo snapshot is recorded at drag start. The handle is on the main canvas, not inside the screenshot-only Viewfinder; close the Map-Map modal to expose the canvas.

### Current limits and verification

Ambient AO power remains authored data only; no surface-attenuation or shadow pipeline is implemented. Zone footprints, full prop/model editing, snap-point editing, and other unconnected Map-Map panes remain outside the implemented behavior described here. Source-level checks have been performed for the implementation paths. Browser pointer interaction, WebGL appearance, texture-load behavior, and XMAP round-trip tests have not been run.

Current World Instance version: **1.7.43**. World Authority source header/export version discrepancy remains separately documented above and has not been normalized by this Map-Map work.

## Developer Workbench

The optional World Investigator is expanded into the **Xanadu Developer Workbench**, opened through the existing WORLD DEBUG toggle or F8. Its views are World Investigator, Asset Manager, and Task Monitor.

World Investigator retains selected-object metadata, game-state, and represented relationship inspection, and now includes read-only geometry, material, texture, and render-flag details. Asset Manager reads existing runtime map registrations and Material Authority profile registrations. Task Monitor reports live subsystem and persistence status.

The workbench is diagnostic and read-only: it does not edit geometry/materials, mutate gameplay, or write authored map data. The runtime currently exposes no general-purpose task/job queue contract, so no synthetic task queue is shown. Source-level implementation is present; browser and live-game verification remain outstanding.
