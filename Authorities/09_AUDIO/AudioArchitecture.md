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
- `AUDIO_MANIFEST.js` maps stable cue identifiers to committed asset paths.
- `Assets/Audio/` stores source media, separately from runtime code.
- Gameplay authorities emit semantic events; they do not create or manipulate audio nodes.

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

## Initial asset layout

```
Assets/Audio/
  Music/
    Exploration/
    Combat/
    Results/
  SFX/
    Footsteps/
      Player/
      Companions/
      Creatures/
    Movement/
    Combat/
    Interactions/
    Interface/
  Ambience/
    Interior/
    Exterior/
    Weather/
```

No gameplay authority is wired to audio in this scaffold. The first integration should be initiated from an explicit user gesture, followed by a test music cue. Footfall integration follows after the movement/animation contact timing is inspected.
