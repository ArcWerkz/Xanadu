# Miser — Gambler Discipline Dossier

Miser is a Gambler-only Discipline built around bargaining, Gold pressure, and extracting value from weakened enemies. Its active commands are **Haggle**, **Bribe**, and **Extort**, in that order. The Gambler class dossier remains the parent reference for class identity, Player Combat actions, Shoot, Coin Toss, and 12 Chambers.

## Command presentation

The Miser Discipline presents one horizontal action row:

1. **Haggle** — upturned hand.
2. **Bribe** — waving hand.
3. **Extort** — pointing finger.

Selecting Bribe opens a target-and-offer panel. Each eligible target receives three vertically stacked offer controls: **333 Gold**, **666 Gold**, and **999 Gold**. Each control displays the target category's base success chance. An offer is disabled when the Player's current Gold balance is below that amount. The panel submits the existing Bribe action; it does not own or alter the resolution rules.

## Haggle

- **Cost:** 1 Player HP and 1 Gold.
- **Duration:** 1 Player turn.
- **Turn use:** Does not consume the Player action.
- **Effect:** Halves Gambler Class Ability skill costs for the active turn.
- Haggle is a one-turn condition. It does not reduce Miser Discipline Ability costs; Bribe and Extort retain their own costs.

## Bribe

Bribe attempts to make one eligible enemy leave the current encounter in exchange for a selected Gold offer.

### Offers and base chances

| Gold offer | Unit | Swarm | Stalker |
|---:|---:|---:|---:|
| **333** | Medium — 40% | Low — 20% | 0% |
| **666** | High — 75% | Medium — 40% | Low — 20% |
| **999** | Inevitable — 100% | High — 75% | Low — 20% |

The table contains base chances. The effective chance is:

`base chance × (Player current HP ÷ Player maximum HP)`

The Player's HP ratio scales the chance; the target's HP does not. At full Player HP, the effective chance equals the listed base chance. Lower Player HP reduces it proportionally.

### Payment and resolution

- **Gold source:** The existing Player `player.gold` balance. Bribe does not use an Inventory item, Gold stack, or separate denomination record.
- **Allowed offers:** Exactly 333, 666, or 999 Gold. The selected offer must be fully affordable.
- **Payment:** The entire selected offer is deducted before the success roll and is spent on both success and failure.
- **Success:** The target participant is removed from the encounter. This is departure, not a defeat; it does not run the normal enemy-death reward path.
- **Failure:** The target remains in the encounter and the Gold remains spent.
- **Eligible targets:** Living, targetable enemy Yōma whose combat category is Unit, Swarm, or Stalker.
- **Excluded targets:** Bosses, other combat categories, defeated enemies, non-enemies, and untargetable participants.

### Runtime route

The Interface submits `ability.bribe:<targetId>:<goldOffer>`. CORE constructs a class-sourced Player Ability action with the target ID and selected offer. Player Combat Authority applies the normal Player-turn and target validation path; Player Action Validator delegates class-source validation to Player Class Combat Authority. That authority registers Bribe under Gambler → Miser as an executable Discipline Ability. Skill Pool registers its identity, and Skill Ledger records its ownership, Gold source, offer set, target, probability tiers, HP scaling, and failure-payment rule. CORE_ENTRY performs the payment, roll, encounter removal, and combat log resolution.

## Extort

- **Cost:** 3 MP.
- **Target:** A living enemy Yōma at 30% HP or less.
- **Standard reward:** Medium Chance (40%) to obtain a Tarot or Gold. When the target has eligible combat abilities, the standard reward is selected between a Tarot carrying one of those abilities and Gold using the existing enemy size/category reward formula.
- **Charm reward:** An independent Low Chance (20%) attempt to obtain an available Yōma Charm.
- Extort's target threshold, costs, reward calculations, and independent Charm roll are unchanged by Bribe.

## Ownership and boundaries

- Miser belongs only to the **Gambler** class.
- Bribe is not a shared Player ability and is not available to Dosa or other classes.
- Haggle, Bribe, and Extort remain Discipline Abilities, not Player Combat actions or Gambler Class Abilities.
- Haggle's Class Ability cost modifier does not discount Bribe or Extort.
- Extort remains unchanged by the Bribe addition and by the Miser interface reordering.

## Source path

- [Gambler class dossier](../../PLAYER_CLASS-GAMBLER.md) — parent class rules and runtime status.
- [Player dossier](../../Player.md) — shared Player actions, stats, and progression.
- [Player Class Combat Authority](../../PLAYER_CLASS_COMBAT_AUTHORITY.js) — class and Discipline ownership / executable registration.
- [Skill Pool](../../../SKILL_POOL.js) and [Skill Ledger](../../../SKILL_LEDGER.js) — skill identity and declared rules.
- [CORE Entry](../../../../../00_CORE/CORE_ENTRY.js) — command routing and Bribe resolution.
- [Interface Authority](../../../../../../08_INTERFACE/INTERFACE_AUTHORITY.js) — Miser controls and offer panel.
