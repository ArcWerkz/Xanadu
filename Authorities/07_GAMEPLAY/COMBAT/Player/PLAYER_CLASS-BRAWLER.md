# PLAYER CLASS DOSSIER — BRAWLER

Source: `Player.md` class specification and class ability runtime status.

A stance-based close-combatant.

## Stances

- **Guard Stance** — Takes 1 less damage from all sources and deals 1 less damage. Activation/switching rules unspecified.
- **Killer Stance** — Takes 2 more damage and deals 2 more damage. Activation/switching rules unspecified.

## Subclasses

### Berserk

- **Wild Instinct** — Cost: 4 MP. For 2 turns, hits affect all enemies, including the main target, but deal 1 HP damage back to Brawler. Exact hit/self-damage timing unspecified.

### Pugilist

- **Stinger** — Fires 4 jabs at random enemies; each has a 20% hit chance and adds +1 damage per successful hit. Base damage and roll scope unspecified.
- **Roundhouse** — Cost: 2 MP and 1 HP. Deals 2 damage to all enemies with a precise, head-severing swing.
- **Blitz** — Cost: 3 MP. Hits one enemy 3 times for 1 damage each and prevents it acting for 1 turn. Prevention timing unspecified.

## Runtime status

- **Roundhouse** — Connected; costs 2 MP and 1 HP, deals 2 damage to all living enemies.
- **Blitz** — Connected; costs 3 MP, hits one enemy up to three times for 1 damage per hit and prevents its next Enemy-phase action for 1 turn.
- **Guard Stance / Killer Stance** — Registered but not executable; activation and switching rules unspecified.
- **Wild Instinct** — Registered but not executable; 4 MP and 2-turn duration defined, exact timing of 1-HP self-damage unspecified.
- **Stinger** — Registered but not executable; four jabs and 20% hit chance defined, base damage and hit-roll scope unspecified.

## Specification notes

- Do not infer stance activation/switching rules or fill in the missing Stinger/Wild Instinct resolution details.
- See `Player.md` for shared Player rules, Spellbook data, stats, progression, and equipment.
