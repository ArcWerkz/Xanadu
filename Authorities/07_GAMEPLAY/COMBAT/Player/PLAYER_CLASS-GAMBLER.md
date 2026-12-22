# PLAYER CLASS DOSSIER — GAMBLER

Source: `Player.md` class specification and class ability runtime status.

A risk-oriented combatant using deception, firearms, wagers, and chamber effects.

## Class abilities

- **Bluff** — Low Chance (20%) to convince one enemy to leave. On failure, draws enemy aggro.
- **Shoot** — 0 cost; deals 1 damage, cannot be blocked, and does not miss.
- **Coin Toss** — Cost: 5 Gold and 1 MP; 50/50 result lasts 2 turns.
  - **Heads:** Shoot gains +1 damage; each successful shot drains 1 HP.
  - **Tails:** Shoot deals 0 damage; Bluff chance becomes 50%.

## Subclasses

### Miser

- **Haggle** — Cost: 1 HP and 1 Gold. Reduces skill costs by 50%. Rounding and duration unspecified.
- **Extort** — Cost: 3 MP. Against an enemy at 30% of maximum HP or less, takes its Gold or items and makes it leave. Failure costs Gambler 1 HP and 10 Gold.

### 12 Chambers

- **12 Chambers** — 0 MP; 3-turn cooldown. Lines up a single bullet in two rotating chambers; large explosion deals 50% HP to all enemies. HP basis and chamber selection unspecified.
  1. **Devil:** +1 damage; take 1 damage per action, per turn, for 2 turns.
  2. **Empress:** Enemies ignore Gambler for 1 turn.
  3. **Tower:** Reduce damage taken by 2 for 2 turns.
  4. **Judgement:** All enemies take 1 damage and 1 damage per action per turn for 3 turns.
  5. **Hierophant:** Adds current HP value to MP without consuming HP.
  6. **Fool:** Seals all abilities for 1 turn; next ability cast gains +3 damage.

## Runtime status

- **Shoot / Bluff / Coin Toss** — Connected.
- **Haggle / Extort / 12 Chambers** — Registered but not yet executable. Their listed costs/effects remain design specifications; see unresolved details below.

## Specification notes

- Six chamber outcomes are currently specified; the remaining six outcomes are not documented here.
- The exact HP basis for the 12 Chambers 50% explosion is unspecified.
- Haggle cost rounding and duration are unspecified. Extort reward selection/amount is unspecified.
- See `Player.md` for shared Player rules, Spellbook data, stats, progression, and equipment.
