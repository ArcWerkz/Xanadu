# Hero Authoring Workspace Data

The Character Authoring Studio loads and saves the shared authoring package at character-authoring-package.json in this directory.

The package preserves custom classes, Heroes, Companions, creatures, pending skills, and pending conditions. It remains authoring data; publication into canonical gameplay authorities and implementation of executable handlers are separate explicit steps.


The Skill Chip Database uses its own IndexedDB editor and can restore or publish a complete backup at skill-chip-database.json. The XML chip format remains portable; the repository JSON backup preserves the full chip library.


At runtime, the pinned Hero authoring package and Skill Chip backup are registered as read-only catalogue assets. Registration preserves the authored data; it does not compile pending skills or conditions into executable behavior.
