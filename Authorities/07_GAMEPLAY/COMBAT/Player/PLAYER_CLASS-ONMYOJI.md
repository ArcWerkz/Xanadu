# PLAYER CLASS DOSSIER — ONMYŌJI

The Onmyōji is a Player class with two class abilities and two subclass disciplines: **Occultism** and **Purification**. This dossier records the class in the current Player action and in-game command model.

## Player-facing configuration

- **Class abilities** appear under Player → **Abilities** and are attributed to the active class.
- **Occultism** and **Purification** are Onmyōji subclass disciplines. Their abilities are subclass abilities, not additional class abilities.
- Subclass access depends on the active subclass. Subclass abilities remain distinct from learned Spellbook Spells, inventory items, and companion commands.
- MIGHT governs Class Ability damage; SOUL governs Subclass Ability damage where applicable. Do not apply either scaling category to an effect unless its rule calls for damage scaling.

## Class abilities

### Burn

- **Cost:** 1 MP.
- **Cooldown:** 2 turns.
- **Target:** One enemy.
- **Effect:** Deals 1 damage immediately, then deals 1 damage per turn for 2 turns.

### Shield

- **Cost:** 0 MP.
- **Target:** The party.
- **Effect:** Restores 1 HP to the Player for 1 turn. For 2 turns, each living party member receives 1 less damage per incoming hit.

Both class abilities are connected through the shared Player action pipeline.

## Subclass disciplines

### Occultism

#### Embalm

- **Target requirement:** One enemy at 30% HP or less.
- **Effect:** Applies 1 damage at each round end until the target dies.
- **Burial Mound:** If the marked enemy dies from Embalm or any other damage source, its defeat leaves a persistent Burial Mound that is added to inventory after battle.
- **Loot:** Deliberately creating the corpse forfeits the enemy's normal combat loot. The Burial Mound is the separate ability-generated reward.
- **In-game target command:** `occult.embalm.<participantId>`.

#### Create Tarot

- **Availability:** Outside battle.
- **Input:** One Burial Mound.
- **Effect:** Consumes the Burial Mound and creates one Tarot containing one randomly selected, recorded Spell or Yōma ability belonging to that fallen enemy.
- Each Tarot contains exactly one ability.

#### Fuse Tarots

- **Availability:** Outside battle.
- **Input:** Two regular Tarots.
- **Effect:** Consumes both inputs and creates one Lucky Tarot. The Lucky Tarot retains one of the two stored abilities, selected at random with equal 50/50 odds.

#### Tarot feeding — related Doggo interaction

Tarot feeding is a separate Doggo interaction, not an additional Onmyōji class ability:

- A regular Tarot restores 1 HP and grants 1 GP.
- A Lucky Tarot restores 2 HP and grants 3 GP.
- HP restoration is capped at Doggo's maximum HP.

### Purification

#### Seal

- **Cost:** All current Player MP.
- **Cooldown:** 3 turns.
- **Target:** One eligible enemy.
- **Effect:** Medium Chance (40%) to instantly kill the target.
- **Restrictions:** Boss and Swarm Yōma are ineligible. Stalkers remain eligible.
- **Failure:** A missed attempt costs the Player 1 HP.
- **In-game target command:** `purification.seal.<participantId>`.

#### Osmose

- **Cost:** 1 HP.
- **Effect:** Exchanges 1 HP for 1 MP.

#### Transmog

- **Cost:** 1 MP.
- **Target:** One selected Spellbook in Player inventory.
- **Effect:** Consumes the selected Spellbook and creates one Talisman. The inventory selection determines the target when multiple Spellbooks are present.

#### Call

- **Cost:** 3 MP.
- **Target:** A Yōma stored in a Charm.
- **Requirement:** An empty Companion slot.
- **Effect:** Summons the Charm's stored Yōma into the empty Companion slot.
- **Resource rule:** Call does not consume Talismans and does not drain the Player's remaining MP beyond its 3 MP cost.
- **Charm durability:** A physical Charm loses one summoned-battle charge after a battle in which it was summoned. Repeated summons of that same Charm during one battle do not consume additional charges. A finite Charm breaks and is removed after the battle in which its remaining count reaches zero; a Master Charm does not lose durability.
- **In-game route:** Call is connected through the Charm inventory action, rather than the shared Player action pipeline.

## Runtime routing and availability

| Ability group | Current route | Status |
|---|---|---|
| Burn / Shield | Shared Player action pipeline | Connected |
| Osmose / Transmog | Legacy Purification command route | Connected |
| Embalm | Legacy Occultism command route | Connected |
| Create Tarot / Fuse Tarots | Inventory commands outside battle | Connected |
| Seal | Legacy Purification command route | Connected |
| Call | Charm inventory action | Connected |

Occultism and Purification commands remain identifiable as legacy direct-command routes until migrated. Their connection does not mean they already use the shared Player action pipeline. Direct command handlers that complete the Player turn must not also request turn completion from the shared pipeline.

## Class boundaries

- **Inspect** and **Guard** are Player-level abilities, independent of Onmyōji.
- **Burn** and **Shield** are Onmyōji class abilities.
- **Embalm, Create Tarot, Fuse Tarots, Seal, Osmose, Transmog, and Call** belong to the Onmyōji subclass disciplines.
- Learned Spellbook Spells are Player Spell actions, not Onmyōji class or subclass abilities.
- **Doggo BARGAIN** is a Doggo companion command, not an Onmyōji ability. Its HP, Talisman, and MP costs are documented in the Doggo dossier.

## Source boundaries

Shared Player rules, action categories, and stat progression are documented in [Player.md](./Player.md). Charm rarity, crafting, and durability are documented in [../Companions/Charms/CharmYomas.md]. The Skill Ledger supplies structured skill definitions; where an older entry conflicts with a later explicit design correction, the corrected rule in this dossier and the current Charm Yōma dossier governs.

Unspecified resolution details remain unspecified. This dossier does not infer new costs, durations, probabilities, or turn behavior.
