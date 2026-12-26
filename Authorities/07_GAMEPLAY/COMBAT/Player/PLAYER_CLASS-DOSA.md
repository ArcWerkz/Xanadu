# PLAYER CLASS DOSSIER — DOSA

The Dosa is a Korean mystic in a foreign land where Yōma roam. After finding a wounded beast that had protected a small child, the Dosa felt compelled to help it. He infused the wounded Yōma beast with his own essence through mysticism, restoring it. The beast then insisted on forming a bond with the young Dosa. Having no medium and no understanding of Charms, the beast chose to hide its core within the Dosa's left eye.

The Dosa's bonded beast is identified in the interface and player-facing text as **Dog**.

The Dosa's **Mystic Arts** are organized into **Occultism** and **Purification**. Both disciplines are included automatically whenever Dosa is the selected Player class; neither requires a separate selection.

## Player abilities

These are shared Player capabilities, independent of class:

- **Inspect / Talk** — General Player ability.
- **Guard** — General Player ability.
- **Call / Dismiss** — General Player ability, available when at least one Charm is in Player inventory. Call summons the Yōma stored in a Charm into an empty Companion slot and costs 3 MP. Dismiss is the paired Player ability. Call does not consume Talismans or drain MP beyond its 3 MP cost. Charm durability is decremented once per battle in which that Charm is summoned; repeated summons in the same battle do not decrement it again. Finite Charms break after the battle in which their remaining charge reaches zero; Master Charms are permanent.

Call / Dismiss is not a class ability or Mystic Art. It remains independent of Dog's Discipline skills Brace and Hibernate.

## Action Commands

Dosa's Action Commands are class-contextual combat actions, not generic Player actions. Their charges initialize at the start of each battle and do not carry between encounters.

### Lantern
- **Charges:** 3 per battle.
- **Target:** One living enemy.
- **Immediate effect:** Deals 1 damage.
- **Burn:** Applies a 3-turn Burn. Each Burn tick deals 1 damage plus 1 damage for every point of HP Dog is missing from his MAX HP at the time the tick resolves.
- Dog's missing HP is read dynamically on each tick; the bonus is not snapshotted when Lantern is used.
- Dosa's MIGHT damage scaling applies to Lantern's immediate and Burn damage.

### Mirror
- **Charges:** 2 per battle.
- **Target:** Self / party protection.
- **Effect:** Arms the next incoming enemy hit against Dosa or Dog. That hit is split in half: Dosa/Dog receives half, and the attacker immediately receives the other half as reflected damage.
- Each successful hit Dog lands on an enemy advances reflection strength from x1 to x3, then x6.
- The reflected half is multiplied by the current reflection strength.
- Reflection strength resets after the x6 reflection resolves or when Mirror charges are exhausted. An armed Mirror still resolves if it consumed the final charge.
- Only the next incoming hit is affected; Mirror does not persist for the enemy turn.

The retired generic Dosa actions Burn and Shield are no longer registered or executable as Dosa class actions.

## Mystic Arts

Mystic Arts contains two disciplines. Each discipline is the organizational home for its own abilities and any additional skills learned into that discipline.

### Occultism

#### Embalm
- **Target:** Any living enemy without an active Embalm mark; there is no HP threshold.
- **Effect:** Applies a two-turn mark that deals 1 damage at each round end.
- If the marked enemy is killed by damage from any source while the mark is active, it leaves one Unstable Talisman immediately. Normal combat loot is unchanged.
- Embalm increases Dark balance by 2 and decreases Light by 1. The Unstable Talisman begins its five-successful-step expiry after the battle ends if unused. The former Stalker / Player-and-Dog recovery lottery is retired.
- **Feed Dog:** Inventory FEED DOG consumes the Unstable Talisman. It grants 1 GP, with a Medium Chance (40%) to grant 3 GP instead. If Dog is alive, it restores 3 HP; if Dog is Hibernating, it immediately awakens at 50% MAX HP.
- **In-game target command:** `occult.embalm.<participantId>`.

#### Fuse Tarot
- **Availability:** Outside battle.
- **Input:** Two regular Tarots.
- **Effect:** Consumes both inputs and creates one Lucky Tarot. It retains one of the two stored abilities, selected at random with equal 50/50 odds.

Tarot feeding remains a separate Dog interaction, not a Mystic Art: a regular Tarot restores 1 HP and grants 1 GP; a Lucky Tarot restores 2 HP and grants 3 GP. HP restoration is capped at Dog's maximum HP.

### Purification

#### Purify
- **Cost:** 2 MP and 1 Mirror charge.
- **Target:** One living enemy.
- **Effect:** Low Chance (20%) to instantly kill the target.
- **Failure:** Consumes one additional Mirror charge.
- **Balance:** Raises Light by 2 and lowers Dark by 1.
- **In-game target command:** purification.purify.<participantId>.

#### Osmose
- **Cost:** 1 HP and 1 MP.
- **Effect:** Restores 1 Lantern charge and 1 Mirror charge, up to their per-battle maximums.
- **Light dominant:** Additionally restores 2 Player HP, 1 Dog HP, and 1 Dog MP.
- **Dark dominant:** At the start of each Enemy turn, Medium Chance (40%) to deal 1 damage to a random living enemy. While Dark dominates, Dog deals 1 additional damage and takes 1 less damage.

#### Transmog
- **Cost:** 1 MP.
- **Target:** One selected Spellbook in Player inventory.
- **Effect:** Consumes the selected Spellbook and creates one Talisman.


## Learned Mystic Arts

Additional skills may be learned and added to a particular discipline for a class or individual Player. A learned Mystic Art remains part of that discipline; it does not become one of the Dosa's defining class abilities.

## Runtime identity

- Canonical Player class ID: `dosa`.
- Combat authority: `DOSA_COMBAT`, implemented by `Authorities/07_GAMEPLAY/COMBAT/Player/Classes/DOSA/DOSA_COMBAT_AUTHORITY.js`.
- Class skill executor: `DOSA_SKILL_EXECUTOR`, implemented beside the combat authority.
- Registered Dosa Action Commands: `lantern` and `mirror`; both are canonical entries in SKILL_POOL and SKILL_LEDGER and are available through Combat Authority's actor skill-access validation.
- Encounter charge state is held on the active Player battle participant and initializes to 3 Lantern charges and 2 Mirror charges per battle.

## Runtime routing

| Ability | Current route / status |
|---|---|
| Lantern / Mirror | Dosa class action pipeline and Dosa Skill Executor; registered, validated, routed, and executed |
| Embalm | Occultism command route; two-turn mark, 1 damage per turn, any-source lethal Unstable Talisman drop |
| Fuse Tarot | Inventory command outside battle; connected |
| Purify | Purification command route; 2 MP + 1 Mirror charge, 20% instant-kill chance, miss consumes another Mirror charge |
| Osmose / Transmog | Osmose restores Dosa Action Command charges and applies balance effects; Transmog retains its existing Spellbook conversion route |
| Brace / Hibernate | Dog's Discipline tab; Brace is activated, Hibernate is automatic |
| Call / Dismiss | General Player ability; Charm inventory availability |

Legacy direct-command handlers that complete the Player turn must not also request turn completion from the shared Player action pipeline.

## Class boundaries and source references

- Inspect / Talk, Guard, and Call / Dismiss are Player abilities shared across classes.
- Lantern and Mirror are Dosa's class Action Commands. Burn and Shield are retired as Dosa action IDs.
- Embalm, Fuse Tarot, Purify, Osmose, and Transmog are Mystic Arts belonging to Occultism or Purification.
- Learned Spellbook Spells are separate Player Spell actions.
- Brace and Hibernate belong to Dog's Discipline tab and are not Player Purification actions. They do not alter Call / Dismiss.
- MIGHT governs the Dosa's Class Ability damage, including Lantern; SOUL governs damage from Occultism and Purification Discipline Abilities.
- Shared Player rules and stat progression are documented in [Player.md](./Player.md). Charm rarity, crafting, and durability are documented in [CharmYomas.md](../Companions/Charms/CharmYomas.md). The Skill Ledger supplies structured skill definitions.

Unspecified resolution details remain unspecified; this dossier does not infer additional costs, durations, probabilities, or turn behavior.

## Shared Player stats and progression

All Player classes use the same four primary stats. Each begins at **1**.

- **WIT — Player Spell damage.**
- **SOUL — Player Discipline Ability damage.**
- **HUMANITY — Companion attacks and abilities.**
- **MIGHT — Player Class Ability damage.**

Each stat inherently contributes to damage in its assigned category using the additive formula: **Final Damage = Base Damage + (Relevant Stat × 0.10)**. This is not a multiplier of base damage. Only the matching stat contributes; unrelated damage categories receive no contribution. The bonus is applied once per damage instance before existing outgoing modifiers.

On each level-up, the Player receives all of the following:
- One randomly selected primary stat increases by **1–3**.
- Maximum HP increases by either **1 or 3**.
- Maximum MP independently increases by either **1 or 2**.
- Current HP and current MP are both restored to their respective new maximums.

The HP and MP gains are independent of the primary-stat increase. The existing XP threshold remains **Player Level + (Dog Form × the lowest primary stat)**. These rules apply to every Player class.

## Shared Player Discipline interface construction

This class uses the shared Player interface process: Character Select selects the class, and each Player Discipline defined for this class receives its own peer tab in the fixed Discipline sidebar. The number and contents of tabs are class data, not a class-specific interface construction. Dosa is the proof of concept: Mystic Arts and Dog's Discipline are separate tabs; Occultism and Purification remain composed inside Mystic Arts. See [Player.md](./Player.md) and [INTERFACE.md](../../../08_INTERFACE/INTERFACE.md) for the shared contract.
