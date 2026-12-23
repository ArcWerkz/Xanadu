# PLAYER CLASS DOSSIER — GAMBLER

A risk-oriented combatant using deception, firearms, wagers, and chance-driven discipline abilities.

## Player abilities

These are shared Player capabilities, independent of class:

- **Inspect / Talk** — General Player ability.
- **Guard** — General Player ability.
- **Call / Dismiss** — General Player ability, available when at least one Charm is in Player inventory. Call summons the Yōma stored in a Charm into an empty Companion slot and costs 3 MP. Dismiss is the paired Player ability. Call does not consume Talismans or drain MP beyond its 3 MP cost. Charm durability is decremented once per battle in which that Charm is summoned; repeated summons in the same battle do not decrement it again. Finite Charms break after the battle in which their remaining charge reaches zero; Master Charms are permanent.

Call / Dismiss is not a class ability or subclass discipline skill. It is distinct from **NEW BARGAIN**.

## Class abilities

### Bluff
- **Success chance:** Low (20%) to convince one enemy to leave.
- **Failure:** Draws enemy aggro.

### Shoot
- **Cost:** 0.
- **Effect:** Deals 1 damage; cannot be blocked and never misses.

### Coin Toss
- **Cost:** 5 Gold and 1 MP.
- **Duration:** 2 turns.
- **Resolution:** 50/50 result.
  - **Heads:** Shoot gains +1 damage; each successful shot drains 1 HP.
  - **Tails:** Shoot deals 0 damage; Bluff chance becomes 50%.

## Subclass disciplines

### Miser

#### Haggle
- **Cost:** 1 HP and 1 Gold.
- **Duration:** 1 turn.
- **Effect:** Reduces the Gambler's Class Ability skill costs by 50%.

#### Extort
- **Cost:** 3 MP.
- **Target requirement:** Enemy at 30% HP or less.
- **Rewards:** Medium Chance to extort a Tarot or Gold, determined by the enemy's ledger and size; Low Chance to extort a Yōma Charm.

### 12 Chambers

#### 12 Chambers
- **Cost:** 0 MP.
- **Cooldown:** 3 turns.
- **Mechanism:** Uses a double-tumbler resolution. One tumbler represents the actual gun; the other is the ghost gun, which spins in the opposite direction. The tumblers must match for the effect to land. The ghost gun must also land identically to satisfy the bonus condition.
- **Explosion:** Deals damage equal to half of each target's current HP.

#### Recorded chamber outcomes
1. **Devil:** +1 damage; Gambler takes 1 damage per action, per turn, for 2 turns.
2. **Empress:** Enemies ignore Gambler for 1 turn.
3. **Tower:** Gambler takes 2 less damage for 2 turns.
4. **Judgement:** All enemies take 1 damage and 1 damage per action per turn for 3 turns.
5. **Hierophant:** Adds current HP value to MP without consuming HP.
6. **Fool:** Seals all abilities for 1 turn; next ability cast gains +3 damage.

Only these six chamber outcomes are currently recorded in this dossier; the remaining six are not specified here.

## Learned discipline skills

Additional skills may be learned into Miser or 12 Chambers for a class or individual Player. They remain abilities of their discipline.

## Runtime status

- **Shoot / Bluff / Coin Toss** — Connected.
- **Haggle / Extort / 12 Chambers** — Registered but not yet executable; current design rules are recorded above.

## Class boundaries and source references

- Inspect / Talk, Guard, and Call / Dismiss are shared Player abilities.
- Bluff, Shoot, and Coin Toss are Gambler class abilities as currently recorded.
- Haggle and Extort belong to Miser; 12 Chambers belongs to its namesake discipline.
- Learned Spellbook Spells remain separate Player Spell actions.
- See [Player.md](./Player.md) for shared Player rules, Spellbook data, stats, progression, and equipment.
