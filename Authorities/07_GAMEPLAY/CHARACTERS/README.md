# Canonical Player Character Cards

Six additive authoring cards migrated from the Character Select screen on `Performance/garbage-collection`.

## Player schema

- `player`: Player identity and presentation copy.
- `build.starting`: Player Stats, level, resource overrides, and equipment references.
- `build.classId`: Player Class identity.
- `build.actionCommands`: class abilities, Player Combat actions, and explicitly registered Player Action Commands.
- `build.disciplines`: Discipline references and their registered skill IDs.
- `build.plusOnes`: Companion association; generated Homunculi are not starting Companions.

## Migration safeguards

- These files are authoring blueprints, not runtime Player state.
- All six retain the Character Select baseline of level 1 and base stats 1/1/1/1.
- HP and MP are null overrides so existing Gameplay State defaults remain authoritative.
- Starting equipment is empty because no canonical starting equipment assignment was established by the source screen.
- Dosa maps to Dog; Hunter maps to Hunter's Hound. Other cards have no starting Companion.
- Brawler's Pummel is kept as a Player Action Command, not misclassified as a Discipline skill. Stinger and Athletics remain Player Combat actions.
- Soul Etcher's generated Homunculi are not starting Companions.
- Cards keep `compiler.runtimeReady=false`; this migration does not make imported cards executable or alter saves.
- Combat costs, effects, targeting, eligibility, and execution remain owned by gameplay authorities.

## Provenance

Source branch: `Performance/garbage-collection`
Source Character Select authority: `INTERFACE` 1.27.27
Source class authority: `PLAYER_CLASS_COMBAT` 1.4.11
Source Gameplay State: `GAME_STATE` 1.5.16

This library is additive. No existing class definitions, runtime state, saves, or menu flow are modified.
