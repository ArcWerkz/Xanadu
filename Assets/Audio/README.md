# XANADU Audio Assets

Runtime audio is organized by **gameplay area**, with each area divided by media type:

- `FrontEnd/` — title screen, menus, settings and character selection.
- `Player/` — player-character footsteps, attacks, vocalizations, exertion, reactions, equipment handling and identity cues.
- `Battle/` — encounter music, enemy effects and battle ambience, grouped by Mob, Stalker and Boss. Victory presentation remains in its own `Victory/` category.
- `Map/` — exploration, world movement, interactions and world ambience.
- `Death/` — death/defeat transitions and run-results presentation.

Each area contains:

- `Music/` — long-form tracks; music loops by default and looping intent is explicitly recorded in the manifest.
- `SFX/` — discrete one-shot effects. Ordinary SFX play once and do not loop.
- `Ambience/` — environmental or sustained audio layers, generally looped where appropriate.

## Player SFX organization

Player-owned sounds stay under `Player/SFX/` even when triggered in Battle or on the Map:

- `Movement/Footsteps/` — footfall one-shots; surface variants can be added when supported by movement context.
- `Combat/Attacks/` — Action Command attack and impact cues.
- `Combat/Status/` — status application and other status-related cues. For example, Burn application is a short flame-billow/ignition one-shot.
- `Combat/Abilities/` — discrete ability activation cues.
- `Combat/Reactions/` — player exertion, pain and response cues.
- `Equipment/` — weapon and equipment handling.
- `Interaction/` — player-owned interaction cues.

These folders are organizational only. They do not imply separate audio engines or require every category to be populated immediately.

## Sampled and procedural SFX

A committed sampled file is the preferred source for a cue. When the manifest has no sample for that cue, or the sample cannot be loaded, the Audio Authority uses the matching procedural one-shot if one exists. Adding a real file and registering it in the manifest automatically takes precedence over the procedural fallback. Procedural effects are generated at runtime and do not need placeholder files in these folders.

## Event and playback conventions

- Footsteps are one-shots synchronized to actual footfall/contact events, not arbitrary timers.
- Attack sounds are associated with the action's execution or impact event, not simply with command selection.
- Status application is a discrete one-shot. Any sustained status sound, if later required, is a separate explicitly looped cue.
- Player-specific sounds remain Player-owned regardless of the gameplay area in which they occur.
- Gameplay systems emit semantic events; audio routing resolves those events to cue identifiers. Gameplay logic must not depend on successful audio playback.

See `Authorities/09_AUDIO/AudioArchitecture.md` for the authoritative architecture and playback conventions.

Only add files to `Authorities/09_AUDIO/AUDIO_MANIFEST.js` after the corresponding runtime asset is committed. Keep original production masters outside the runtime asset tree when practical; commit optimized runtime exports here.
