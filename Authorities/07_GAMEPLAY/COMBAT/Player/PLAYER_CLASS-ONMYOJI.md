# PLAYER CLASS DOSSIER — ONMYŌJI

Source: `Player.md` class specification and class ability runtime status, with the latest Onmyōji design clarification supplied by the user.

## Class abilities

- **Burn** — Costs 1 MP; 2-turn cooldown. Deals 1 damage to one enemy, then deals 1 additional damage per turn for 2 turns.
- **Shield** — Restores 1 HP to the Player for 1 turn and reduces incoming damage by 1 per hit for the entire party for 2 turns.

## Subclasses

### Occultism

- **Embalm** — Can target an enemy at 30% HP or less. Applies 1 damage per turn. If the enemy dies to Embalm or any other damage source, a Burial Mound remains after battle. Using Embalm still forfeits the enemy's normal combat loot.
- **Create Tarot** — Transforms a Burial Mound into a Tarot containing one Spell or Yōma ability belonging to the fallen enemy. Each Tarot holds exactly one ability.
- **Fuse Tarots** — Combines two regular Tarots into one Lucky Tarot. The Lucky Tarot retains one of the two stored skills, selected at random with equal 50/50 odds. Feeding a regular Tarot to Doggo restores 1 HP and grants 1 GP; feeding a Lucky Tarot restores 2 HP and grants 3 GP. HP restoration is capped at Doggo's maximum HP.

### Purification

- **Seal** — Consumes all current MP to attempt an instant kill against one eligible enemy. Medium Chance (40%). 3-turn cooldown. Boss and Swarm Yōma are excluded; Stalkers remain eligible. A miss costs the Player 1 HP.
- **Osmose** — Exchanges 1 HP for 1 MP.
- **Transmog** — Costs 1 MP and converts the selected Spellbook into one Talisman. Multiple Spellbooks are supported; the selected inventory item is the target.
- **Call** — Summons the Yōma stored in a Charm into an empty Companion slot. Cost: 3 Talismans plus all current MP.

## Runtime status

- **Burn / Shield** — Connected through the Onmyōji class action pipeline.
- **Osmose / Transmog** — Connected.
- **Embalm** — Connected through `occult.embalm.<participantId>`; applies 1 damage at each round end until the enemy dies. Burial Mound is added to inventory after battle. Embalm still forfeits normal combat loot; the updated design only broadens which damage sources can trigger the Burial Mound.
- **Create Tarot / Fuse Tarots** — Connected outside battle. Create Tarot consumes one Burial Mound; Fuse Tarots consumes two regular Tarots and selects one stored skill at random.
- **Seal** — Connected through the legacy Purification command route. Uses Medium Chance (40%), consumes all current MP, has a 3-turn cooldown, excludes Boss and Swarm Yōma (Stalkers remain eligible), and costs the Player 1 HP on a miss.
- **Call** — Connected through the Charm inventory action; summons the Charm's Yōma into an empty Companion slot for 3 Talismans and all current Player MP.
- **Doggo BARGAIN** — Replaces Doggo's former CALL command. When Doggo has 0 HP, the Player pays 50% of current HP, 1 Talisman, and 1 MP to revive Doggo at 50% maximum HP and full MP.
- Spellbook READ acquisition and Doggo's Form 13 Condition-slot assignment are connected; Condition passive execution remains incomplete.

## Specification notes

- Seal consumes all current MP, has a 3-turn cooldown, and uses Medium Chance (40%). Boss and Swarm Yōma are excluded; Stalkers remain eligible. A miss costs the Player 1 HP.
- The dossier, Skill Ledger, and runtime all use the same Medium Chance (40%) Seal success probability.
- Embalm still forfeits normal combat loot. It leaves a Burial Mound after battle if the weakened enemy dies from Embalm or any other damage source.
- See `Player.md` for shared Player rules, Spellbook data, stats, progression, and equipment.
