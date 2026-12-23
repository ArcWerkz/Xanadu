# PLAYER CLASS DOSSIER — HUNTER

A marksman whose Mark coordinates damage from Charm Yōma and companions, supported by the Hound discipline.

## Player abilities

These are shared Player capabilities, independent of class:

- **Inspect / Talk** — General Player ability.
- **Guard** — General Player ability.
- **Call / Dismiss** — General Player ability, available when at least one Charm is in Player inventory. Call summons the Yōma stored in a Charm into an empty Companion slot and costs 3 MP. Dismiss is the paired Player ability. Call does not consume Talismans or drain MP beyond its 3 MP cost. Charm durability is decremented once per battle in which that Charm is summoned; repeated summons in the same battle do not decrement it again. Finite Charms break after the battle in which their remaining charge reaches zero; Master Charms are permanent.

Call / Dismiss is not a class ability or subclass discipline skill. It is distinct from **NEW BARGAIN**.

## Class abilities

### Mark
- **Cost:** 0.
- **Cooldown:** 2 turns.
- **Target:** One enemy.
- **Effect:** Charm Yōma and companions deal +1 damage to the marked enemy.

### Shoot
- **Cost:** 0.
- **Effect:** Deals 1 damage; cannot be blocked and never misses.

Both are Hunter class abilities.

## Subclass disciplines

### Hound

The Hound is a large werebeast and technically a Yōma. It is a Hunter-controlled Companion with its own HP and MP, occupying one of the fixed Companion slots. Unlike Dog, its abilities remain a skill set wielded by Hunter during the Player phase; Hound does not take an autonomous Companion action. It silently scouts, stalks, clears obstacles, and goads targets into the Hunter's sights.

**Hound baseline:** 12 HP, 8 MP, 0 GP. Hound levels like a human Player and takes on human STATs. Hound does not evolve.

Hound is the Hunter's Companion and second set of skills. Its HP/MP are represented in the party HUD and synchronized with persistent Player state. Although Hound is technically a Yōma, it does not learn new Yōma skills like Dog. Hound has its own skill dynamic tied to its human-style leveling and STAT progression.

#### Eat
- **Success chance:** High.
- **Target:** One weakened enemy.
- **Effect:** Consumes the target and restores 3 HP and 1 MP to Hound.

#### Bodyguard
- **Cost:** 2 MP.
- **Effect:** Takes the next blow intended for Hunter.

#### Assault
- **Cost:** 1 MP.
- **Target:** Hunter-indicated enemy.
- **Effect:** Deals 2 damage; deals +1 damage when Mark is active on that target.

#### Roar / Swipe
- Yōma abilities. Their definitions are in the Yōma Ability Ledger; this dossier does not duplicate or override those entries.

#### Poach
- **Cost:** 1 MP.
- **Resolution:** Instant.
- **Success chance:** Medium Chance to harvest an enemy Hide; Low Chance to also harvest a Spellbook.
- **Reward:** Each Hide can be sold to the Merchant for 10 Gold.
- **Failure:** Forfeits the Hunter's next turn.

## Hound skill progression

Hound does not learn additional Yōma skills. Its skill dynamic is distinct from Doggo's and follows Hound's own progression as it levels and takes on human STATs. Specific progression rules are not defined here.

## Runtime status

- **Shoot** — Connected as a base-class ability.
- **Mark** — Connected; marks one living enemy until it dies or another enemy is marked, has a 2-turn cooldown, and grants +1 damage to Charm Yōma and Companions attacking that target.
- **Eat** — Connected; targets a living enemy at 30% HP or less, has a 65% success chance, and consumes it on success to restore up to 3 Hound HP and 1 Hound MP.
- **Bodyguard** — Connected; costs 2 Hound MP and intercepts the next blow intended for Hunter, transferring the damage to Hound.
- **Assault** — Connected; costs 1 Hound MP and deals 2 damage to the selected enemy, or 3 damage while Mark is active on that target.
- **Roar** — Connected; costs 1 Hound HP and has a 20% chance to stagger all living enemies, causing them to lose their next action.
- **Swipe** — Connected; costs 1 Hound HP and deals 1 damage to all living enemies.
- **Poach** — Connected; costs 1 Hound MP and resolves instantly against a selected living enemy. The Hide roll (40%) and Spellbook roll (20%) are independent and can both succeed. Hide is added to Inventory and sells for 10 Gold. If neither reward is obtained, Hunter forfeits the next Player turn.
## Class boundaries and source references

- Inspect / Talk, Guard, and Call / Dismiss are shared Player abilities.
- Mark and Shoot are Hunter class abilities.
- Eat, Bodyguard, Assault, Roar, Swipe, and Poach belong to the Hound discipline.
- Hound occupies a fixed Companion slot and displays its own HP/MP; its Hound-discipline skills remain Hunter-controlled Player-phase actions.
- Learned Spellbook Spells remain separate Player Spell actions.
- See [Player.md](./Player.md) for shared Player rules, Spellbook data, stats, progression, and equipment. Consult the Yōma Ability Ledger for Roar and Swipe.
