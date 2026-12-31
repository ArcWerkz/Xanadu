# XANADU Audio Assets

Runtime audio is organized by **gameplay area**, with each area divided by media type:

- `FrontEnd/` — title screen, menus, settings and character selection.
- `Player/` — player-character vocalizations, exertion, reactions, equipment handling and identity cues.
- `Battle/` — combat music, combat effects and battle ambience.
- `Map/` — exploration, world movement, interactions and world ambience.
- `Death/` — death/defeat transitions and run-results presentation.

Each area contains:

- `Music/` — long-form tracks and musical transitions.
- `SFX/` — short one-shot effects.
- `Ambience/` — environmental loops.

Player-specific cues stay under Player even when triggered in a battle or on the map. The relevant gameplay system emits the event; audio routing selects the cue.

Only add files to `Authorities/09_AUDIO/AUDIO_MANIFEST.js` after the corresponding runtime asset is committed. Keep original production masters outside the runtime asset tree when practical; commit optimized runtime exports here.
