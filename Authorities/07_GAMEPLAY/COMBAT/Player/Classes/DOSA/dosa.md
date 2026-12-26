# Dosa

The Dosa class dossier contains its class abilities and Mystic Arts disciplines. Both Occultism and Purification are included whenever Dosa is the selected Player class; neither is selected separately. Command behavior is documented here with the class that owns it; no separate command files are required.

## Player abilities

These are shared Player capabilities, not Dosa class abilities:

- **Inspect / Talk** — General Player interaction ability shared by every class. During combat, Inspect reassesses the Player, active party, and every enemy in plain language without numerical values or technical status names. During Talk, it repeats the exact requested offering—including a named Spellbook when applicable—and the Talker's current mood.
- **Guard** — General Player combat ability.
- **Call / Dismiss** — Available when a Charm is in Player inventory. Call summons its stored Yōma into an empty Companion slot for exactly 3 MP; no Talismans are consumed and no additional MP is drained. Dismiss is the paired Player ability.

Call / Dismiss is independent of Dog's Discipline skills Brace and Hibernate.

## Class abilities

- **Lantern** — 3 uses per battle. Deals 1 immediate damage and applies a 3-turn Burn; each tick deals 1 plus Dog's current missing MAX HP. MIGHT scaling applies to the immediate hit and each tick.
- **Mirror** — 2 uses per battle. Protects against the next incoming enemy hit against Dosa or Dog by splitting damage in half and reflecting the other half. Dog's successful hits advance reflection strength x1 → x3 → x6.

## Disciplines

### Occultism

- **Embalm** — Marks any living enemy for 2 turns and deals 1 damage at each round end. If any damage source kills the enemy during the mark, it leaves one Unstable Talisman; normal combat loot is unchanged. Embalm adds 2 Dark and removes 1 Light. Unused Talismans dissolve after 5 successful movement steps following battle.
- **Fuse Tarots** — Combines two Tarots into one Lucky Tarot. The Lucky Tarot randomly retains one of the two input skills, with each skill having an equal chance of selection. Feeding a regular Tarot restores 1 HP and grants Dog 1 GP; feeding a Lucky Tarot restores 2 HP and grants Dog 3 GP. HP restoration is capped at Dog's maximum HP.

### Purification

- **Purify** — Costs 2 MP and 1 Mirror charge for a Low Chance (20%) to instantly kill one living enemy. A miss consumes one additional Mirror charge. Adds 2 Light and removes 1 Dark.
- **Osmose** — Costs 1 HP and 1 MP; restores 1 Lantern and 1 Mirror charge. While Light dominates, additionally restores 2 Player HP, 1 Dog HP, and 1 Dog MP. While Dark dominates, a Medium Chance (40%) damages a random enemy for 1 at Enemy-turn start; Dog deals 1 more damage and takes 1 less damage.
- **Transmog** — Converts one Spellbook into one Talisman. Costs 1 MP.

## Runtime boundary

Lantern and Mirror are class Action Commands under Player → Abilities, attributed to Dosa. Occultism and Purification are both disciplines within the Dosa class loadout. Both are available whenever Dosa is selected; there is no separate discipline selection. The commands and their rules are contained in this class dossier; the Skill Ledger remains authoritative for structured costs, targets, effects, and restrictions.

Dog's **Brace** and **Hibernate** are Discipline skills shown only in Dog's Discipline tab. They are independent of shared Player **Call / Dismiss** abilities.

Where an exact resolution detail is not defined in this dossier or the Skill Ledger, the runtime must not invent one.
