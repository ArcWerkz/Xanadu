# Hero Runtime Packages

This directory contains published Character Profile packages consumed by the Performance runtime.

## Contract

- One .xprofile JSON package per published character profile.
- Each package must use schema xanadu.character-profile-package, version 1.0.0.
- A package must contain both a validated Character Identity Card and a Movement Card package with its embedded source asset.
- The Performance runtime validates the package again through CHARACTER_PROFILE_RUNTIME.mjs before activation.
- Filenames are inventory entries, not runtime identities. The package's own id, card IDs, and movement profile binding are validated separately.
- Authoring-only class, creature, Companion, skill, and condition drafts are not executable merely because they are present in a source authoring package.

The Performance source index pins this directory to an immutable Data/Hero commit, discovers all .xprofile files, and exposes the inventory to Character Select. Publishing a package updates Data/Hero; the source index must refresh before the new package appears in Performance.
