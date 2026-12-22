# PLAYER CLASS DOSSIER — HUNTER

Source: `Player.md` class specification and class ability runtime status.

A marksman whose Mark coordinates damage from Charm Yōma and companions.

## Class abilities

- **Mark** — 0 cost; 2-turn cooldown. Marks one enemy; Charm Yōma and companions deal +1 damage to it.
- **Shoot** — 0 cost; deals 1 damage, cannot be blocked, and does not miss.

## Subclass: Hound

The Hound is a large werebeast and technically a Yōma. Unlike Doggo, it is completely under Hunter's control, trusts its master, and functions as a skill set wielded by the Hunter. It silently scouts, stalks, clears obstacles, and goads targets into the Hunter's sights.

**Hound baseline:** 12 HP, 0 MP, 0 GP; cannot evolve; levels like a human Player using werebeast progression.

- **Bodyguard** — Cost: 2 MP. Takes the next blow intended for Hunter. Exact interception resolution and which actor pays the MP cost are unspecified.
- **Assault** — Cost: 1 MP. Attacks a Hunter-indicated target for 2 damage; +1 damage while Mark is active on that target. Which actor pays the MP cost is unspecified.
- **Roar / Swipe** — Identified as Yōma skills; effects and costs unspecified.
- **Poach** — Harvests enemy hides or bits for sale to the Merchant for Gold; has a 20% chance to poach a Spellbook. Harvest timing and material values are unspecified.

## Runtime status

- **Shoot** — Connected as a base-class ability.
- **Mark** — Registered but not yet executable. +1 damage from Charm Yōma/companions and 2-turn cooldown are defined; active mark duration is unspecified.
- **Bodyguard / Assault** — Registered but not yet executable. Hound has 0 MP baseline while these abilities list costs of 2 MP and 1 MP; the payer is unresolved.
- **Roar / Swipe** — Effects and costs unspecified.
- **Poach** — Registered but not yet executable. 20% Spellbook chance is defined; harvest timing and material values are unspecified.

## Specification notes

- Do not silently charge Hunter for Hound abilities or assign Hound a new MP pool.
- See `Player.md` for shared Player rules, Spellbook data, stats, progression, and equipment.
