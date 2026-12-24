# VALIDATION AUTHORITY STATUS DOSSIER

## Current implementation

There is no standalone Validation Authority in this directory. The directory currently contains only its placeholder file.

Validation is implemented at the owning system boundaries:

- `CORE_CONFIG_VALIDATOR.js` validates foundational shared configuration.
- `DUNGEON_BUILDER.js` validates BMP data, sidecars, map placements, transitions, manifests, and dungeon floor consistency.
- `GAME_STATE_AUTHORITY.js` validates persistent gameplay state and state transactions.
- `PLAYER_ACTION_VALIDATOR.js` validates Player action requests and eligibility.
- `COMBAT_TARGET_VALIDATOR.js` validates battle participant targetability and side.
- `SKILL_LEDGER.js` validates declarative skill-rule records.

## Status

The validation directory does not currently contain executable validation code or a standalone authority. Validation remains distributed among the authorities that own the relevant data and operations. The presence of this directory placeholder does not mean a central validation subsystem is connected.
