# XANADU Audio Architecture

## Initial scope

The first milestone is intentionally small:

1. Unlock browser audio from a user gesture.
2. Play and loop one background music asset.
3. Play one-shot sound effects.
4. Expose master, music and SFX volume controls.
5. Keep audio failures isolated from gameplay.

## Ownership

- `AUDIO_AUTHORITY.js` owns browser audio lifecycle, decoding, playback and volume buses.
- `AUDIO_MANIFEST.js` maps stable cue identifiers to committed asset paths, grouped by gameplay area.
- `Assets/Audio/` stores runtime media, organized first by gameplay area and then by media type.
- Gameplay authorities emit semantic events; they do not create or manipulate audio nodes.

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
  Map/
    Music/
    SFX/
    Ambience/
  Death/
    Music/
    SFX/
    Ambience/
```

### Area ownership

- **FrontEnd** — title screen, menus, settings, character selection and front-end UI.
- **Player** — player-character identity and feedback: vocalizations, exertion, reactions, equipment handling and player-specific cues that follow the character across gameplay areas.
- **Battle** — encounter audio grouped by enemy category: **Mob**, **Stalker** and **Boss**. Each category contains Music, SFX and Ambience. Player-character sounds remain under Player.
- **Map** — exploration music, world movement, interactions and environmental ambience.
- **Death** — death/defeat transitions, defeat stingers and run-results presentation.

Player-specific sounds belong in Player even when triggered during Battle or Map. The owning gameplay system emits a semantic event; the audio routing layer selects the appropriate Player cue. Area-specific environmental and encounter sounds remain with Battle or Map.

Keep cue identifiers stable and area-scoped in the manifest. Shared sounds should be referenced deliberately rather than duplicated across folders.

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
- `playSFX(key, options)`
- `setVolume(bus, value)`
- `getStatus()`
- `shutdown()`

## Integration sequence

No gameplay authority is wired to audio in this scaffold. First integrate a user-gesture music test, then connect Map movement cues after movement/animation contact timing is inspected. Expand the other areas as their events and assets become available.
