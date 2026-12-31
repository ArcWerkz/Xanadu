# XANADU Audio Architecture

## Initial scope

The first milestone is intentionally small:

1. Unlock browser audio from a user gesture.
2. Play background music, with looping enabled by default.
3. Play one-shot sound effects.
4. Expose Master, Battle, World and SFX volume controls, plus a non-destructive Mute toggle.
5. Keep audio failures isolated from gameplay.

This document defines audio ownership and event conventions. Gameplay integration is now authorized for the current runtime stage. Gameplay code emits semantic events at committed boundaries; it must never create or manipulate Web Audio nodes directly.

## Ownership

- `AUDIO_AUTHORITY.js` owns browser audio lifecycle, decoding, playback and volume buses.
- `AUDIO_MANIFEST.js` maps stable cue identifiers to committed asset paths, grouped by gameplay area.
- `AUDIO_EVENT_ROUTER.js` maps semantic event names to audio cue requests without owning gameplay state or subscribing to gameplay systems.
- `Assets/Audio/` stores runtime media, organized first by gameplay area and then by media type.
- Gameplay authorities emit semantic events; they do not create or manipulate audio nodes.
- Audio assets describe presentation only. They must not become dependencies for gameplay resolution, timing, damage, status, or state transitions.

## Gameplay-area layout

```
Assets/Audio/
  FrontEnd/
    Music/
    SFX/
    Ambience/
  Player/
    Music/
    SFX/
      Movement/
        Footsteps/
      Combat/
        Attacks/
        Status/
        Abilities/
        Reactions/
      Equipment/
      Interaction/
    Ambience/
  Battle/
    Mob/
      Music/
      SFX/
      Ambience/
    Stalker/
      Music/
      SFX/
      Ambience/
    Boss/
      Music/
      SFX/
      Ambience/
    Victory/
      Music/
  Map/
    Music/
    SFX/
      Interactions/
    Ambience/
  Death/
    Music/
    SFX/
    Ambience/
```

The Player subfolders are organizational categories beneath Player/SFX. They do not create separate playback systems or gameplay ownership boundaries. Keep the existing Battle/Victory category distinct from Mob, Stalker and Boss.

### Area ownership

- **FrontEnd** — title screen, menus, settings, character selection and front-end UI.
- **Player** — player-character identity and feedback: footsteps, attacks, vocalizations, exertion, reactions, equipment handling and player-specific cues that follow the character across gameplay areas.
- **Battle** — encounter audio grouped by enemy category: **Mob**, **Stalker** and **Boss**. Each category contains Music, SFX and Ambience. Player-character sounds remain under Player. Victory presentation remains under Battle/Victory.
- **Map** — exploration music, world movement, interactions and environmental ambience. Player-owned footsteps remain under Player; map/environment-owned sounds remain under Map.
- **Death** — death/defeat transitions, defeat stingers and run-results presentation.

Player-specific sounds belong in Player even when triggered during Battle or Map. The owning gameplay system emits a semantic event; the audio routing layer selects the appropriate Player cue. Area-specific environmental and encounter sounds remain with Battle or Map.

Keep cue identifiers stable and area-scoped in the manifest. Shared sounds should be referenced deliberately rather than duplicated across folders.

## Area audio focus and transitions

Only one area ambience bed owns the ambience slot at a time. The active context order is:

1. FrontEnd while the front-end interface is active.
2. Map when exploration takes focus.
3. Battle (Mob, Stalker or Boss) while an encounter takes focus.
4. Victory or Death Results while the corresponding terminal presentation takes focus.
5. Returning from Battle or a result presentation restores Map focus.

An area transition is a true crossfade: the incoming loop begins at zero gain while the outgoing loop fades down on the same AudioContext clock. The default area profile uses a 1.1-second fade-in and fade-out. Do not issue a stop event before starting the incoming area cue; that would turn a crossfade into a fade-out followed by a fade-in.

Preparing or rebinding a Battle Map is not an exploration context transition. It must not request Map ambience. The Battle scene claims audio focus when the encounter begins. Likewise, loading the initial world behind the front-end must not displace FrontEnd ambience.

The scene controller serializes context changes and discards queued intermediate scenes when a newer context has already claimed focus. The gameplay context that is actually presented owns the active area bed; map preparation and rendering do not independently claim audio focus.

## Playback behavior conventions

### Music

- Music is long-form playback and loops by default.
- Each music asset should explicitly declare its looping intent in the manifest. Current music tracks are loop-enabled.
- Music transitions and stopping are controlled by the audio authority, not by gameplay timers.

### SFX

- SFX are **one-shot playback by default**. A cue plays once and ends; it does not loop.
- One-shot SFX are appropriate for footsteps, attacks, impacts, status application, equipment handling, interactions and vocalizations.
- The existing one-shot SFX playback path is the intended model for these events. Do not add a separate playback engine for Player attacks.
- Persistent or repeating sound beds belong to Ambience or another explicitly loop-designated category, not to ordinary one-shot SFX.
- FrontEnd title/menu beds that should sit behind the interface rather than present themselves as a featured soundtrack belong under FrontEnd/Ambience and should use a restrained per-cue playback level.
- If a status effect needs both an application sound and a continuing sound, treat them as separate cues with separate event lifetimes. For example, Burn application can trigger a brief flame-billow/ignition one-shot; any sustained burning layer would be a separately specified loop and must not be inferred from the application cue.

### Player SFX event guidance

- **Footsteps:** one-shot cues triggered by actual footfall/contact events, not by an arbitrary frame timer. Surface-specific variants may be added when surface identity is available. Movement animation/contact timing should determine when each cue fires.
- **Attacks and Action Commands:** each action may reference one or more semantic audio cues. Trigger the sound at the appropriate execution or impact event, not merely when the player selects the command. Selection, declaration, execution and impact are distinct moments; the sound should match the moment it represents.
- **Status effects:** distinguish application, periodic/ongoing state, reaction and expiration. A Burn application sound is a one-shot flame burst; a continuing burn sound, if desired later, is a separate loop.
- **Abilities and reactions:** use one-shots for discrete activations, exertion, pain, and response sounds.
- **Equipment and interaction:** use one-shots for discrete handling and interaction events.

A gameplay event should identify what happened and relevant context; it should not directly manipulate Web Audio nodes. The audio layer maps that semantic event to a cue. Audio failure or missing assets must never block or alter the gameplay event.

## Browser constraints

- Browsers can suspend or block audio until a user gesture. Call `initializeFromGesture()` directly from a click, key or equivalent user interaction.
- Audio loading and playback are best-effort and must never gate gameplay.
- Short effects are decoded and cached; longer music should eventually use streaming if memory measurements justify it.
- Handle context suspension/resumption explicitly.
- Audio playback timing is not frame-perfect and must not be used for gameplay timing.

## Initial public API

- `initializeFromGesture()`
- `playMusic(key, options)`
- `stopMusic(options)`
- `playSFX(key, options)` — one-shot playback
- `playAmbience(key, options)` / `stopAmbience(options)` — independent ambience loop channel
- `setVolume(bus, value)` — master, battle, world or SFX
- `getStatus()`
- `shutdown()`

## Sampled and Procedural SFX

Sampled files and procedural synthesis are two providers behind the same SFX API. They do not create separate gameplay integrations.

### Source precedence

For every SFX cue request, the Audio Authority applies this order:

1. If the manifest contains a sampled asset for the cue, attempt to load and play that asset.
2. If no sampled asset is registered, or the registered asset fails to load/decode/play, attempt the procedural implementation registered for the same cue identifier.
3. If neither provider can satisfy the cue, return an unsuccessful playback result without interrupting gameplay.

A valid sampled asset always takes precedence over its procedural counterpart. Adding a real file to the manifest automatically replaces the procedural fallback for that cue; gameplay event names and routes do not need to change. A missing/empty manifest namespace is not an error and is a normal reason to use procedural audio.

Procedural SFX are generated through the existing Web Audio context and SFX bus. They are short one-shots, do not create a second audio engine, and do not own gameplay state. The initial procedural library includes menu navigation/selection/confirmation/back/disabled feedback, a generic footfall, and generic attack, Burn application, ability, and hurt effects. These are functional placeholders intended for iteration, not final sound-design assets.

### Front-end menu events

The scene controller registers the following semantic routes to procedural-first menu cues:

| Semantic event | Cue |
|---|---|
| `presentation.front-end.menu.navigated` | Menu navigation |
| `presentation.front-end.menu.item.selected` | Menu selection |
| `presentation.front-end.menu.confirmed` | Menu confirmation |
| `presentation.front-end.menu.back` | Back/cancel |
| `presentation.front-end.menu.item.disabled` | Disabled-item feedback |

The front-end Interface Authority now dispatches these events at menu interaction boundaries. Focus and pointer entry into a different menu control emit navigation feedback; clicks on non-action selection controls emit selection feedback; activating a menu action emits confirmation, while BACK emits the dedicated back cue. Disabled-item feedback is attempted from pointer-down on disabled menu controls. Audio dispatch is fire-and-forget and cannot block the menu action path.

These hooks cover the in-game front-end menu and its subpages. The separate HTML branch-loader screen in `index.html` remains outside the Interface Authority and is not yet wired to these menu routes.

## Audio Event Router

`AUDIO_EVENT_ROUTER.js` is the boundary between semantic game events and playback requests. It has no imports from CORE, combat, movement, player, map or other gameplay authorities, and it registers no global listeners. CORE explicitly dispatches semantic event names at committed scene, encounter and Player-action boundaries.

The router exposes:

- `registerRoute(eventName, definition)` — register or replace an event mapping.
- `unregisterRoute(eventName)` and `clearRoutes()` — remove mappings.
- `dispatch(eventName)` — request playback or stopping through the Audio Authority.
- `getRoutes()` — inspect the current in-memory mappings.

A route definition contains a media `kind` (`music`, `sfx` or `ambience`), a cue identifier for play operations, an optional `operation` (`play` by default, or `stop` for music/ambience), and playback `options`. Example registration:

```js
registerRoute("player.footstep", {
    kind: "sfx",
    cue: "player.sfx.movement.footsteps.stone"
});

await dispatch("player.footstep");
```

Routes are in-memory configuration and are not pre-populated with placeholder assets. Missing routes and failed playback return a non-throwing result; they do not change gameplay state. The router does not infer event timing, select footfall animation frames, or decide when attacks/statuses occur.

## Infrastructure boundary

The authority provides independent Master, Battle, World and SFX volume controls. Master is the final output gain; Battle and World are category gains for music, ambience and SFX (cue keys beginning with `battle.` use Battle; other gameplay-area cues use World); SFX is the shared one-shot effects gain. Mute attenuates the master output without changing stored slider values. Music and ambience have separate active playback slots and stop/fade controls; SFX are independent one-shot sources and may overlap. Decoded assets are cached by URL, and cue resolution validates the requested media category. Player SFX may use nested manifest namespaces such as `player.sfx.movement.footsteps`.

CORE currently connects scene and encounter transitions plus Player ability and damage feedback. The router remains infrastructure only: it does not subscribe to or modify gameplay systems.

## Integration sequence\n\nThe current runtime integration connects FrontEnd ambience, Map music, Stalker encounter music, Victory music, Death results music, Player ability activation and Player damage reactions. Mob and Boss encounters now route to their own looping category tracks. Footsteps remain routed but are not emitted from logical tile steps; they await a genuine movement-animation contact marker. Player attack, status, equipment, interaction and enemy-specific SFX remain subsequent integration stages.


## Semantic Audio Event Catalogue

`AUDIO_EVENT_CATALOGUE.js` defines stable event identifiers and their semantic timing. It is derived from the current Movement Input / World boundary, Player action contract and pipeline, Battle / Turn phase flow, and Gameplay State transaction ownership. The catalogue is descriptive infrastructure: it does not dispatch events, register routes, select assets, or add gameplay listeners.

### Event timing and ownership

- `world.player.step.accepted` means World accepted and committed a logical tile step. It is not a footstep.
- `player.footfall.contact` is reserved for the actual foot/ground contact marker in the movement animation. It remains Player-owned and may carry surface context when the animation/world system has it.
- Player action command selection, target selection, declaration, execution, and impact are separate moments. Audio must not play an attack/impact cue merely because the command was selected. `player.action.declared` is an optional declaration cue; `battle.action.impact` belongs at the resolved impact moment.
- Player Action Pipeline outcomes distinguish resolved, rejected, error, and the resolved outcomes success/failed/missed/partial. Rejection is not a miss and does not imply that a turn was consumed.
- Battle phase events are emitted only after Turn Authority commits the phase, CORE completes the transition presentation, and the phase-entry gate releases. Repeated snapshots inside one phase are not new phase events. Companion phase entry is one phase event, not one event per Companion actor.
- Encounter start/end, ambush, boss entry, victory, defeat, escape, and chained encounter handoffs remain separate lifecycle events. They must not be collapsed into ordinary phase changes.
- Status application, periodic tick, resistance, and expiry are distinct events. A Burn application can map to a one-shot ignition cue. Any sustained burn layer must be a separate explicitly looped ambience/cue with its own start/stop lifetime; it is never inferred from the application event.
- Participant damage/impact/defeat events are emitted at their authoritative committed result boundaries. Avoid duplicate playback when both a generic impact and a damage event describe the same hit; route configuration decides which event owns the audible layer.

### Route convention

The event ID is the stable semantic contract. Route configuration separately maps an event ID to a manifest cue and media operation. The catalogue deliberately contains no cue paths because most Player, Battle, and Map effects have not yet been supplied. Missing cue assets do not justify inventing identifiers or routing a placeholder.

Suggested route shape remains:

```js
registerRoute("player.footfall.contact", {
    kind: "sfx",
    cue: "player.sfx.movement.footsteps.<surface>"
});
```

The surface suffix is only used when the caller can provide a grounded surface identity and a matching cue is registered. Otherwise route to a generic authored footstep cue once one exists. Do not guess a surface from the map name.

### Integration boundary

The catalogue remains descriptive and does not subscribe to gameplay. The runtime currently dispatches scene and encounter events from CORE, and Player ability/damage events from their committed action and participant-state boundaries. The generic footfall route is registered, but it is deliberately not triggered by `world.player.step.accepted`: that event represents a logical tile move, not a foot/ground contact. Wire it when the movement animation exposes an actual contact marker. Music scene transitions use committed lifecycle boundaries, never polling or repeated state snapshots.


## Initial Scene Music Routing — implementation

`AUDIO_SCENE_CONTROLLER.js` provides the first concrete scene routes using only registered assets:

| Scene event | Route | Playback |
|---|---|---|
| `presentation.front-end.entered` | `frontEnd.ambience.plightOfTheNomad` | Looping FrontEnd ambience bed; restrained cue level |
| `presentation.map.entered` | `map.music.theLurkingBeast` | Looping music |
| `battle.encounter.started` | Stop current music and FrontEnd ambience | Mob encounter; no Mob track is registered yet |\n| `battle.encounter.stalker.started` | `battle.stalker.music.trueForm` | Looping Stalker encounter music |\n| `battle.encounter.boss.started` | Stop current music | Boss encounter; no Boss track is registered yet |\n| `battle.encounter.victory.presented` | `battle.victory.music.fateOfTheNovice` | Looping Victory/results music |\n| `presentation.death-results.entered` | `death.music.pathToObscurity` | Looping Run Results music |\n| `battle.encounter.defeat.presented` | `death.music.bitterWinds` | Alternate defeat music, available through the controller's explicit track option |

The FrontEnd ambience route starts after the launcher's LOAD gesture. Its playback gain is intentionally restrained so the menu remains the primary presentation. The FrontEnd ambience is faded out when transitioning to Map or Battle. `index.html` creates and resumes the Web Audio context synchronously inside that click handler. CORE adopts that context after the selected runtime module loads. This preserves browser autoplay requirements without making audio initialization a gameplay-authority dependency. If Web Audio is unavailable or initialization fails, the runtime continues silently.

The Map route is requested after `activateMapContent()` completes. That boundary covers initial world activation, committed map/floor transitions, and exploration restoration after Battle. The Battle route is requested only for non-Talk encounters when Battle Authority reports the encounter active. Talk encounters do not silence exploration music. Returning to exploration activates the Map route again.

Scene transitions are serialized by the scene controller so a delayed FrontEnd ambience load cannot overtake the Map request. Repeated activation of the same scene does not restart the current track. Music replacement fades the previous track out while the new track fades in; the FrontEnd ambience uses its own loop slot and is faded out on leaving the FrontEnd. Gameplay never waits for music asset loading or playback.

### Scope and remaining work

The runtime now routes FrontEnd, Map, Stalker, Mob, Boss, Victory and Death-result scene transitions, plus procedural Player ability and hurt feedback. The registered generic footstep cue is waiting on the real animation contact event; it is not falsely tied to logical movement. Sampled Player/Battle SFX, status/equipment/interaction cues, and Mob/Boss music remain pending until matching assets and authoritative event boundaries are available. Browser playback and transition audibility still require live runtime verification.


## Ambience folder profiles — current convention

All long-form scene beds, including tracks historically called music, are stored and routed as Ambience. They occupy the single ambience playback slot, remain subordinate to foreground UI/gameplay, and share one restrained presentation profile. The shared profile is declared once in AUDIO_MANIFEST.js (volume 0.18, fade-in 1.1 seconds, fade-out 1.1 seconds) and attached to each ambience cue through ambienceCue(). The Audio Authority reads that profile from the resolved manifest entry; scene routes identify the cue without duplicating playback tuning. Explicit route options may override profile values.

The runtime signatures are playAmbience(key, options = {}) and stopAmbience(options = {}). playAmbience resolves the cue, applies its manifest profile, loops according to the cue loop flag, and stores the profile with active playback so stopAmbience() uses the cue's fade-out setting. playMusic/stopMusic remain available for future foreground music, but current scene beds do not use that channel.

Current scene ambience cues: FrontEnd, Map, Mob, Stalker, Boss, Victory, and both Death/Run Results variants. This profile mechanism does not change the sampled/procedural SFX fallback contract.


## World interaction SFX — initial implementation

World/environment-owned interaction sounds are organized under `Assets/Audio/Map/SFX/Interactions/`. Player-owned sounds remain under Player, even when the Player triggers the interaction.

The Audio Event Catalogue defines these committed events:

| Semantic event | Meaning | Procedural fallback |
|---|---|---|
| `world.door.unlocked` | A valid key or world action unlocks a door | Short metallic latch/key turn |
| `world.door.opened` | A door opens, including a hidden/sealed door released by a world action | Low wooden/stone creak and movement |
| `world.door.damaged` | A door becomes damaged and impassable | Sharp impact/crack |
| `world.chest.opened` | A chest is depleted/opened after a successful outcome | Chest latch and lid movement |
| `world.chest.destroyed` | A chest is destroyed | Impact and debris |
| `world.structure.false-wall.destroyed` | A false wall is removed | Heavy masonry break |
| `world.candle.extinguished` | A lit candle is extinguished | Short wick/gust |

CORE subscribes to World Authority's committed persistence operations and dispatches the matching semantic event. It does not dispatch on button presses, failed interactions, restore operations, or repeated state reads. World Authority remains the sole owner of object state; audio dispatch is fire-and-forget and cannot gate the state change.

The Map interaction cue namespaces are reserved in the manifest. They currently have no sampled `src`, so the matching procedural one-shots are used. When a sample is supplied, add its path to the matching manifest cue and pinned asset inventory; sampled playback automatically takes precedence without changing the event ID or World integration.

Unlock and open are intentionally separate events. A keyed door can therefore produce a brief latch sound followed by the opening sound. A successful chest reward/mimic outcome emits the chest-open cue; failed outcomes do not. Hidden doors released by candle links use the same door-open event as ordinary doors.
