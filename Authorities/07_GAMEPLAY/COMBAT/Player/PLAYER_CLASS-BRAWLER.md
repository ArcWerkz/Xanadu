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

- **Guard Stance / Killer Stance** — Connected as Brawler class abilities. Stance damage modifiers, gauge accumulation, gauge consumption on switching, Guard-to-Killer first-hit double damage, and Killer-to-Guard direct-attacker counter damage are implemented.
- **Wild Instinct** — Connected; costs 4 MP, makes hits affect all enemies for 2 turns, and costs 1 HP at the end of the casting action.
- **Stinger** — Connected; costs 2 MP and fires four jabs. Each jab independently selects a random living enemy and has a 20% hit chance. Each landed jab deals 2 damage and pierces resistance.
- **Roundhouse** — Connected; costs 2 MP and 1 HP, deals 2 damage to all living enemies.
- **Blitz** — Connected; costs 3 MP and can hit one enemy up to three times for 1 damage per hit. If any hit lands, the target loses its next Enemy-phase action.
## Class boundaries and source references

- Inspect / Talk, Guard, and Call / Dismiss are shared Player abilities. Guard (the Player ability) is distinct from Brawler's Guard Stance.
- Guard Stance and Killer Stance are Brawler class abilities.
- Wild Instinct, Stinger, Roundhouse, and Blitz belong to Berserk and Pugilist disciplines.
- Learned Spellbook Spells remain separate Player Spell actions.
- See [Player.md](./Player.md) for shared Player rules, Spellbook data, stats, progression, and equipment.

## Shared Player stats and progression

All Player classes use the same four primary stats. Each begins at **1**.

- **WIT — Spell damage:** Governs damage dealt by Player Spells. It does not automatically increase every Spell; an individual Spell must use WIT scaling in its own definition.
- **SOUL — Discipline damage:** Governs damage dealt by Discipline abilities where their definitions call for SOUL scaling.
- **HUMANITY — Companion damage:** Governs damage dealt by Player Companions where their ability definitions call for HUMANITY scaling.
- **MIGHT — Class Ability damage:** Governs damage dealt by Player Class Abilities where their definitions call for MIGHT scaling.

These are damage-scaling categories, not universal flat damage bonuses. A stat only affects an ability when that ability's rules explicitly apply the corresponding scaling. A stat increase therefore does not add damage to unrelated attacks or effects.

On each level-up, the Player receives all of the following:
- One randomly selected primary stat increases by **1–3**.
- Maximum HP increases by either **1 or 3**.
- Maximum MP independently increases by either **1 or 2**.
- Current HP and current MP are both restored to their respective new maximums.

The HP and MP gains are independent of the primary-stat increase. The existing XP threshold remains **Player Level + (Dog Form × the lowest primary stat)**. These rules apply to every Player class.
