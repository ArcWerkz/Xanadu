# Onmyōji

## Class abilities

- **Burn** — Costs 1 MP; 2-turn cooldown. Deals 1 damage to one enemy, then deals 1 additional damage per turn for 2 turns.
- **Shield** — Restores 1 HP for 1 turn and reduces incoming damage by 1 for 2 turns.

## Subclasses

### Occultism

- **Embalm** — Targets an enemy at 30% HP or less. Deals 1 damage per turn. If the enemy dies to Embalm, a burial mound remains after battle. Normal combat loot is forfeited when Embalm deliberately creates the corpse.
- **Create Tarot** — Transforms a burial mound into a Tarot containing one Spell or Yōma ability belonging to the fallen enemy. A Tarot possesses only one ability.
- **Fuse Tarots** — Combines two Tarots into one Lucky Tarot. One of the two input skills is selected randomly for the Lucky Tarot. Consuming a regular Tarot grants Doggo 1 GP; consuming a Lucky Tarot grants Doggo 3 GP.

### Purification

- **Seal** — Consumes all current MP to attempt to instantly kill one enemy. Low success chance; 3-turn cooldown. The existing restrictions against Stalkers and Bosses remain, as does the 1 HP penalty on a miss. Exact success probability is not yet specified.
- **Osmose** — Exchanges 1 HP for 1 MP.
- **Transmog** — Converts one Spellbook into one Talisman. Costs 1 MP.
- **Call** — Summons the Yōma stored in a Charm into an empty Companion slot. Costs 3 Talismans and all current MP.

## Runtime boundary

Burn and Shield are class abilities under Player → Abilities, attributed to Onmyōji. Occultism and Purification are Onmyōji subclass disciplines. Existing Osmose and Transmog rules are retained; their definitions were not changed as part of this update.

The ledger is authoritative for costs, cooldowns, targets, effects, and restrictions. Where an exact probability or other resolution detail is not defined above, the runtime must not invent one.
