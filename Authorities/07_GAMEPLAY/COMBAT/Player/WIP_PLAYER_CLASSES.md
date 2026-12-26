# WIP PLAYER CLASSES — DISCIPLINE AND ABILITY RESERVE

This dossier holds Player-class abilities and discipline concepts removed from an active class loadout but retained for possible future class design. Entries here are design records only; they are not registered, selectable, or executable in the current Player runtime.

## Brawler — retired Berserk concept

### Wild Instinct
- **Former discipline:** Berserk.
- **Former cost:** 4 MP and 1 HP.
- **Former duration:** 2 turns.
- **Former effect:** For the duration, the user's hits affect all enemies, including the primary target.
- **Former self-cost timing:** 1 HP was paid at the end of the casting turn.
- **Status:** Removed from the active Brawler class catalogue, Combat Actors loadout, Interface Character Select discipline data, and CORE combat executor. Preserved here as a WIP Player-class concept; no current class owns or exposes it.

## Brawler — retired Pugilism concepts

### Roundhouse
- **Former grouping:** Pugilism.
- **Former cost:** 2 MP and 1 HP.
- **Former effect:** Deal 2 damage to every living enemy.
- **Status:** Retired from the active Brawler combat-action catalogue and runtime. Preserved as a non-executable design record.

### Blitz
- **Former grouping:** Pugilism.
- **Former cost:** 2 MP.
- **Former effect:** Make up to three strikes against one selected enemy. Each strike has a 40% hit chance and deals 1 base damage. Any landed strike causes the living target to forfeit its next Enemy-phase action.
- **Status:** Retired from the active Brawler combat-action catalogue and runtime. Preserved as a non-executable design record.

## Gambler — moved from active class catalogue

### Bluff
- **Former class ability:** Gambler.
- **Former effect:** Low Chance (20%) to convince one living enemy to leave the encounter; failure draws enemy aggro.
- **Former Tails interaction:** Coin Toss Tails raised Bluff's success chance to 50%.
- **Status:** Removed from the active Gambler class ability catalogue. Preserved here as WIP; it is not selectable or executable.

## Unassigned Player-class concept

### Tarot Invocation
- **Former association:** Soul Etcher — Homunculus Arts.
- **Former cost:** 1 Player HP.
- **Former target:** One selected Tarot containing a stored Yōma skill.
- **Former effect:** Creates a temporary Homunculus actor using the Tarot's source Yōma profile, executes the stored Yōma skill against the selected enemy, then destroys one Tarot use.
- **Former runtime:** This was previously registered as the `homunculus_arts` Discipline ability and exposed as USE HOMUNCULUS ARTS from Tarot inventory entries.
- **Status:** Removed from the active Soul Etcher Discipline, Skill Pool, Skill Ledger, Combat Actors / Player Class Combat Authority registries, CORE executor, and Inventory action UI at the user's direction. Preserved here as a WIP Player-class concept only; it is not selectable or executable. The active Homunculus Arts Discipline now consists of the crystal, Crystallize / Process, Point's Crystal interaction, and Prime / Detonate.

## Unassigned Player-class concept

### Bargain
- **Former association:** Dosa/Dog command design.
- **Status:** Removed from the active command set and retained here as a WIP Player-class concept at the user's direction. It is not registered, selectable, or executable.
- **Mechanics:** Not specified in this reserve entry. Do not infer costs, targets, success chances, or effects; retain the concept name until it is deliberately assigned and defined.

## Unassigned Player-class concept

### Transmog
- **Former association:** Dosa Purification / Mystic Arts.
- **Former cost:** 1 MP.
- **Former target:** One selected Spellbook in Player Inventory.
- **Former effect:** Consumes the selected Spellbook and creates one Talisman.
- **Status:** Removed from active Player runtime at the user's direction and retained here as a WIP Player-class concept. It is not registered, selectable, or executable. No Player class currently owns it. The Obelisk's separate Talk-NPC Transmog service is not this class concept and does not change its WIP-only status; see the [Obelisk dossier](../../TALK/Obelisk.md).

## Status boundary

- This dossier is a design reserve, not a runtime catalogue.
- An entry must be deliberately assigned to a Player class and implemented before it can appear in Character Select, a Discipline tab, or a combat action menu.
