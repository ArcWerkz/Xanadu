# PLAYER CLASS DOSSIER — BRAWLER

A stance-based close-combatant whose class identity is built around managing defensive and offensive stance gauges.

## Player abilities

These are shared Player capabilities, independent of class:

- **Inspect / Talk** — General Player ability.
- **Guard** — General Player ability.
- **Call / Dismiss** — General Player ability, available when at least one Charm is in Player inventory. Call summons the Yōma stored in a Charm into an empty Companion slot and costs 3 MP. Dismiss is the paired Player ability. Call does not consume Talismans or drain MP beyond its 3 MP cost. Charm durability is decremented once per battle in which that Charm is summoned; repeated summons in the same battle do not decrement it again. Finite Charms break after the battle in which their remaining charge reaches zero; Master Charms are permanent.

Call / Dismiss is not a class ability or subclass discipline skill. It is distinct from **NEW BARGAIN**.

## Class abilities

### Guard Stance
- **Effect:** Takes 1 less damage from all sources and deals 1 less damage.
- **Gauge:** Accumulates 5 points of damage taken while in Guard Stance.

### Killer Stance
- **Effect:** Takes 2 more damage and deals 2 more damage.
- **Gauge:** Accumulates 10 points of damage dealt while in Killer Stance.

### Stance switching and gauge consumption
- Switching Stances consumes the points accumulated in the stance being left.
- **When Guard Stance points are consumed:** The first hit in Killer Stance deals double damage.
- **When Killer Stance points are consumed:** The Brawler deals 1 damage to an attacker whenever that attacker takes an action directly against the Brawler, whether or not the action hits.

## Subclass disciplines

### Berserk

#### Wild Instinct
- **Cost:** 4 MP.
- **Duration:** 2 turns.
- **Effect:** Hits affect all enemies, including the main target.
- **Self-damage:** At the end of the turn on which Wild Instinct is cast, the Brawler takes 1 HP damage.

### Pugilist

#### Stinger
- **Cost:** 2 MP.
- **Effect:** Fires four jabs at random enemies. Each jab has a Low Chance to hit and punctures enemy resistance. Each successful hit adds 1 damage.

#### Roundhouse
- **Cost:** 2 MP and 1 HP.
- **Effect:** Deals 2 damage to all enemies with a precise, head-severing swing.

#### Blitz
- **Cost:** 3 MP.
- **Effect:** Hits one enemy three times for 1 damage per hit. On the following turn, the target forfeits its turn if any Blitz hit lands.

## Learned discipline skills

Additional skills may be learned into Berserk or Pugilist for a class or individual Player. They remain abilities of the discipline in which they are learned.

## Runtime status

- **Roundhouse** — Connected; costs 2 MP and 1 HP, deals 2 damage to all living enemies.
- **Blitz** — Connected; costs 3 MP and can hit one enemy up to three times for 1 damage per hit. The target forfeits its following turn if any hit lands.
- **Guard Stance / Killer Stance** — Registered but not executable; gauge, switching, and consumption rules are specified above.
- **Wild Instinct** — Registered but not executable; 4 MP, 2-turn duration, and end-of-casting-turn self-damage are specified above.
- **Stinger** — Registered but not executable; four jabs, random targets, Low hit chance, resistance puncture, and +1 damage per landed hit are specified above.

## Class boundaries and source references

- Inspect / Talk, Guard, and Call / Dismiss are shared Player abilities. Guard (the Player ability) is distinct from Brawler's Guard Stance.
- Guard Stance and Killer Stance are Brawler class abilities.
- Wild Instinct, Stinger, Roundhouse, and Blitz belong to Berserk and Pugilist disciplines.
- Learned Spellbook Spells remain separate Player Spell actions.
- See [Player.md](./Player.md) for shared Player rules, Spellbook data, stats, progression, and equipment.
