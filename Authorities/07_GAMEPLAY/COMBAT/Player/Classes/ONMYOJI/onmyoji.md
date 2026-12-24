# Onmyōji

The Dosa class dossier contains its class abilities and Mystic Arts disciplines. Both Occultism and Purification are included whenever Dosa is the selected Player class; neither is selected separately. Command behavior is documented here with the class that owns it; no separate command files are required.

## Player abilities

These are shared Player capabilities, not Onmyōji class abilities:

- **Inspect / Talk** — General Player interaction ability shared by every class. During combat, Inspect reassesses the Player, active party, and every enemy in plain language without numerical values or technical status names. During Talk, it repeats the exact requested offering—including a named Spellbook when applicable—and the Talker's current mood.
- **Guard** — General Player combat ability.
- **Call / Dismiss** — Available when a Charm is in Player inventory. Call summons its stored Yōma into an empty Companion slot for exactly 3 MP; no Talismans are consumed and no additional MP is drained. Dismiss is the paired Player ability.

Call / Dismiss is distinct from Doggo's **BARGAIN**.

## Class abilities

- **Burn** — Costs 1 MP; 2-turn cooldown. Deals 1 damage to one enemy, then deals 1 additional damage per turn for 2 turns.
- **Shield** — Restores 1 HP for 1 turn. For 2 turns, reduces incoming damage by 1 for every living party member.

## Disciplines

### Occultism

- **Embalm** — Targets an enemy at 30% HP or less. Deals 1 damage per turn. If the enemy dies to Embalm, a burial mound remains after battle. Normal combat loot is forfeited when Embalm deliberately creates the corpse.
- **Create Tarot** — Transforms a burial mound into a Tarot containing one Spell or Yōma ability belonging to the fallen enemy. A Tarot possesses only one ability.
- **Fuse Tarots** — Combines two Tarots into one Lucky Tarot. The Lucky Tarot randomly retains one of the two input skills, with each skill having an equal chance of selection. Feeding a regular Tarot restores 1 HP and grants Doggo 1 GP; feeding a Lucky Tarot restores 2 HP and grants Doggo 3 GP. HP restoration is capped at Doggo's maximum HP.

### Purification

- **Seal** — Consumes all current MP to attempt to instantly kill one eligible enemy. Medium Chance (40%); 3-turn cooldown. Bosses and Swarms are excluded; Stalkers remain eligible. A failed attempt costs the Player 1 HP.
- **Osmose** — Exchanges 1 HP for 1 MP.
- **Transmog** — Converts one Spellbook into one Talisman. Costs 1 MP.

## Runtime boundary

Burn and Shield are class abilities under Player → Abilities, attributed to Onmyōji. Occultism and Purification are both disciplines within the Dosa class loadout. Both are available whenever Dosa is selected; there is no separate discipline selection. The commands and their rules are contained in this class dossier; the Skill Ledger remains authoritative for structured costs, cooldowns, targets, effects, and restrictions.

Doggo's **BARGAIN** is a separate Doggo companion command, documented in the Doggo dossier. It is not a Player class or discipline ability. **Call / Dismiss** are shared Player abilities and are available independently of class.

Where an exact resolution detail is not defined in this dossier or the Skill Ledger, the runtime must not invent one.
