# XANADU Audio Architecture

## Initial scope

The first milestone is intentionally small:

1. Unlock browser audio from a user gesture.
2. Play background music, with looping enabled by default.
3. Play one-shot sound effects.
4. Expose master, music and SFX volume controls.
5. Keep audio failures isolated from gameplay.

This document defines the intended audio ownership and event conventions. It is a design reference, not authorization to integrate audio into gameplay. Do not add gameplay event hooks or playback logic until the reference has been reviewed and implementation is explicitly authorized.

## Ownership

- `AUDIO_AUTHORITY.js` owns browser audio lifecycle, decoding, playback and volume buses.
- `AUDIO_MANIFEST.js` maps stable cue identifiers to committed asset paths, grouped by gameplay area.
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
- `setVolume(bus, value)` — master, music, SFX or ambience
- `getStatus()`
- `shutdown()`

## Infrastructure boundary

The authority provides independent music, SFX and ambience buses. Music and ambience have separate active playback slots and stop/fade controls; SFX are independent one-shot sources and may overlap. Decoded assets are cached by URL, and cue resolution validates the requested media category. Player SFX may use nested manifest namespaces such as `player.sfx.movement.footsteps`.

No gameplay authority is wired to audio. This remains intentional.

## Integration sequence After the audio infrastructure is verified in a browser, integrate in controlled stages: first verify user-gesture initialization and music playback, then inspect movement/animation contact timing for footsteps, and subsequently connect Action Command and other semantic events. Gameplay hooks remain out of scope for this infrastructure pass.
