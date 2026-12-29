# PLAYER CLASS DOSSIER — HUNTER

A marksman whose Mark coordinates damage from Charm Yōma and companions, supported by the Hound Companion and the Hunt discipline.

## Player abilities

These are shared Player capabilities, independent of class:

- **Inspect / Talk** — General Player ability.
- **Guard** — General Player ability.
- **Call / Dismiss** — General Player ability, available when at least one Charm is in Player inventory. Call summons the Yōma stored in a Charm into an empty Companion slot and costs 3 MP. Dismiss is the paired Player ability. Call does not consume Talismans or drain MP beyond its 3 MP cost. Charm durability is decremented once per battle in which that Charm is summoned; repeated summons in the same battle do not decrement it again. Finite Charms break after the battle in which their remaining charge reaches zero; Master Charms are permanent.

Call / Dismiss is not a class ability or subclass discipline skill. It remains independent of Dog's Companion recovery mechanics.

## Class abilities

### Mark
- **Cost:** 0.
- **Cooldown:** 2 turns.
- **Duration:** 2 turns.
- **Target:** One enemy.
- **Effect:** Charm Yōma and companions deal +1 damage to the marked enemy.

### Shot Correction
- **Availability:** Temporary Hunter class ability; appears only while Mark is active and Hound is available to take its Companion turn.
- **Cost:** 0.
- **Target:** The currently marked enemy.
- **Effect:** Hunter concentrates and queues one shot. It fires automatically at the start of Hound's next turn, before Hound acts. The shot uses Shoot's normal base damage and MIGHT contribution, receives Mark's +1 Companion damage bonus, and adds +1 Shot Correction damage. Normal Shoot is unchanged.

### Shoot
- **Cost:** 0.
- **Effect:** Deals 1 damage; cannot be blocked and never misses.

Mark, Shot Correction, Shoot, and Poach are Hunter class abilities. Shot Correction is conditionally available only while Mark remains active.

## Subclass disciplines

### Hunt discipline

The Hunter's **Hunt** discipline consists of **Bodyguard** and **Assault**. Poach is a Player Combat action, separate from the Discipline and Hound's form-dependent Companion abilities.

#### Bodyguard
- **Cost:** 2 Hunter MP.
- **Effect:** Takes the next blow intended for Hunter; the damage is transferred to Hound.

#### Assault
- **Cost:** 1 Hunter MP.
- **Target:** Hunter-indicated enemy.
- **Effect:** Deals 2 damage; deals +1 damage when Mark is active on that target.

### Hound Companion

The Hound is a large werebeast and technically a Yōma. It is a Hunter-controlled Companion with its own HP and MP, occupying one of the fixed Companion slots. Hound takes a player-commanded Companion turn and does not act autonomously. Its available combat abilities change with its current form. When its HP reaches 0, its portrait changes to a small human girl; in this human form it can only Guard and Eat until the Hunter chooses Revert. It silently scouts, stalks, clears obstacles, and goads targets into the Hunter's sights.

**Hound baseline:** 12 HP, 8 MP, 0 GP. Hound levels like a human Player and takes on human STATs. Hound does not evolve.

#### Two forms
- **Wolf form:** The Hound tab displays only the active wolf-head silhouette, filled red in proportion to Hound's HP, and indicates the form risk: Hound form cannot regenerate HP normally. Hound's commanded turn offers Guard, Roar, and Swipe; Eat is unavailable in wolf form.
- **Human form:** Reached automatically when Hound's HP reaches 0. The Hound tab switches to the human silhouette, with the HP gauge filling it as Hound recovers, and indicates the risk of death. Human-form Hound cannot attack and has only Guard and Eat available. Eat is exclusive to human form because wolf form cannot regenerate HP.
- **Revert:** Once the human-form HP gauge reaches at least 50% of Hound's maximum HP, Revert appears as an option on Hound's Companion turn. Revert is player-selected; reaching 50% does not force the transformation. The Hunter may continue using Eat until the gauge is full.
- **Full-gauge reward:** Reverting only after the human-form gauge reaches 100% grants Hound +2 damage and +1 HP regeneration for 2 Hound turns. Reverting between 50% and below 100% restores wolf form and its skill set without this bonus.

Hound is the Hunter's Companion. Its standard Companion slot displays its name and HP/MP vitals. The Hound Status tab displays only its active form silhouette and current HP/MP vitals; it does not list Hound's skills. Form-dependent abilities appear only in Hound's commanded combat menu. These values are synchronized with persistent Player state. Although Hound is technically a Yōma, it does not learn new Yōma skills like Dog. Hound has its own skill dynamic tied to its human-style leveling and STAT progression.

#### Eat
- **Success chance:** High (75%).
- **Target:** One living enemy.
- **Effect:** On success, deals 1 damage to the enemy and leeches up to 3 HP and 1 MP to Hound. The enemy is not consumed and remains eligible for normal combat loot.

#### Roar / Swipe
- Yōma abilities. Their definitions are in the Yōma Ability Ledger; this dossier does not duplicate or override those entries.

## Hound skill progression

Hound does not learn additional Yōma skills. Its skill dynamic is distinct from Dog's and follows Hound's own progression as it levels and takes on human STATs. Specific progression rules are not defined here.

## Runtime status

- **Shoot** — Connected as a base-class ability.
- **Mark** — Connected; marks one living enemy for 2 turns, has a 2-turn cooldown, and grants +1 damage to Charm Yōma and Companions attacking that target.
- **Shot Correction** — Connected; appears only while Mark is active and Hound is available. Queues a shot against the marked target for the start of Hound's next turn; the shot receives Mark's +1 Companion bonus and adds +1 damage beyond Shoot's base damage and MIGHT.
- **Eat** — Connected; human-form Hound only. Has a 75% success chance against any living enemy. On success it deals 1 damage and leeches up to 3 Hound HP and 1 Hound MP; the target is not consumed.
- **Hound forms** — Connected; reaching 0 HP changes Hound to human form. Human form exposes only Guard and Eat; Revert appears on Hound's turn at 50% HP. Reverting at full HP grants +2 damage and +1 HP regeneration for 2 Hound turns.
- **Bodyguard** — Hunter Hunt discipline action; costs 2 MP and intercepts the next blow intended for Hunter, transferring the damage to Hound.
- **Assault** — Hunter Hunt discipline action; costs 1 MP and deals 2 damage to the selected enemy, or 3 damage while Mark is active on that target.
- **Roar** — Connected; costs 1 Hound HP and has a 20% chance to stagger all living enemies, causing them to lose their next action.
- **Swipe** — Connected; costs 1 Hound HP and deals 1 damage to all living enemies.
- **Poach** — Hunter Combat action; costs 1 MP and has a Medium Chance (40%) to instantly kill a target other than a Boss or Stalker. A failed attempt forfeits the next Player turn. On a kill, an independent Medium Chance (40%) grants a Hide and a Low Chance (20%) grants a Tarot. Hides retain source Yōma size and occupy one of nine Hunt Collection slots; each sells to the Merchant for 10 Gold.
## Class boundaries and source references

- Inspect / Talk, Guard, and Call / Dismiss are shared Player abilities.
- Mark, Shot Correction, Shoot, and Poach are Hunter class abilities / Combat actions. Shot Correction is only available while Mark is active.
- Bodyguard and Assault belong to the Hunter's Hunt discipline.
- Eat, Roar, Swipe, Guard, and Revert are Hound's form-dependent Companion abilities.
- Hound occupies a fixed Companion slot with the same name and HP/MP presentation as other Companions, and takes a Hunter-commanded Companion turn. The Hunter's HUNT discipline tab lists Bodyguard and Assault; Poach appears as a Player Combat action. The HOUND tab shows only Hound's active form silhouette, HP/MP vitals, and the active form's risk; it does not list Hound's skills. Hound's form-dependent abilities appear only in its combat turn menu; human form exposes Guard and Eat, plus Revert once the 50% HP threshold is reached.
- Learned Spellbook Spells remain separate Player Spell actions.
- See [Player.md](./Player.md) for shared Player rules, Spellbook data, stats, progression, and equipment. Consult the Yōma Ability Ledger for Roar and Swipe.

## Shared Player stats and progression

All Player classes use the same four primary stats. Each begins at **1**. These contributions apply to every class; class starting-stat allocations have not been assigned.

| Stat | Contribution per point |
|---|---|
| **WIT** | +0.5 Spell damage; +0.5 Discipline damage; +1 MAX MP for every 2 WIT |
| **SOUL** | +1 MAX HP; +0.1 MAX MP; +0.25 Companion damage |
| **HUMANITY** | +3 percentage points to ailment evasion for every 5 HUMANITY; +0.01% to favorable event outcomes |
| **MIGHT** | +0.25 Class Ability damage; +0.20 Discipline damage; +0.01% general damage reduction |

Stat damage contributions are additive flat amounts per stat point, not the former +0.10-per-point formula. Where multiple stats contribute to one category, their contributions are added together: Discipline damage receives both WIT and MIGHT. MAX MP contributions from WIT and SOUL are cumulative; WIT grants each full 2-point increment, while SOUL grants 0.1 MAX MP per point. The existing random per-level MAX HP / MAX MP gains and full resource restoration remain separate progression effects.

On each level-up, the Player receives all of the following:
- One randomly selected primary stat increases by **1–3**.
- Maximum HP increases by either **1 or 3**.
- Maximum MP independently increases by either **1 or 2**.
- Current HP and current MP are both restored to their respective new maximums.

The existing XP threshold remains **Player Level + (Dog Form × the lowest primary stat)**. These progression rules apply to every Player class.

## Shared Player Discipline interface construction

This class uses the shared Player interface process: Character Select selects the class, and each Player Discipline defined for this class receives its own peer tab in the fixed Discipline sidebar. The number and contents of tabs are class data, not a class-specific interface construction. Dosa is the proof of concept: Mystic Arts and Dog's Discipline are separate tabs; Occultism and Purification remain composed inside Mystic Arts. Hunter's Hound status is a separate Companion panel, not a Player Discipline tab. Character Select summaries are maintained in Interface Authority **1.27.9**; this dossier remains the detailed gameplay reference. Active canonical skill identities and structured class rules are registered in Skill Pool **1.3.19** and Skill Ledger **1.0.45**. See [Player.md](./Player.md) and [INTERFACE.md](../../../08_INTERFACE/INTERFACE.md) for the shared contract.

## Duration clock clarification

Hunter's positive timed effects, including Mark and the full-gauge Hound reward, are measured in Player returns where declared as Player-round effects. Mark's target-bound damage bonus and Shot Correction's queued Hound-turn shot retain their existing target/phase rules. Hound's own Companion actions remain distinct from the Player-return duration clock. Runtime clock contract: CORE_ENTRY **1.9.127**, Turn Authority **1.3.7**, Skill Ledger **1.0.45**.
