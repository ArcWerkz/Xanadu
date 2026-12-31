# XANADU Audio Assets

Runtime audio is organized by **gameplay area**, with each area divided by media type:

- `FrontEnd/` — title screen, menus, settings and character selection.
- `Battle/` — combat music, combat effects and battle ambience.
- `Map/` — exploration, footsteps, movement, interactions and world ambience.
- `Death/` — death/defeat transitions and run-results presentation.

Each area contains:

- `Music/` — long-form tracks and musical transitions.
- `SFX/` — short one-shot effects.
- `Ambience/` — environmental loops.

Only add files to `Authorities/09_AUDIO/AUDIO_MANIFEST.js` after the corresponding runtime asset is committed. Keep original production masters outside the runtime asset tree when practical; commit optimized runtime exports here.
