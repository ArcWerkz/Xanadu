## Deceptive chest rewards and exploration interaction transaction

CORE awards the special Booby Trapped Chest reward through the existing Inventory and Player Gold authorities. A successful Medium Chance reward check grants one Tarot, one Yōma Charm, or 2,000–5,000 Gold. The independent Medium Chance trap check removes 1 Player HP. The special instance chest is destroyed after Yes resolution; ordinary loot chest reward logic is unchanged. False Candle-spawned chests use ordinary chest behavior. No new persistent Gameplay State field or API was added; switch persistence is held by CORE for the active run.


## Exploration object interactions — transaction boundary

Eye observation descriptions remain read-only World data; the new action that follows acquisition is a separate CORE-dispatched transaction. Gameplay State remains authoritative for Player inventory and Gold changes. A successful special Booby Trapped Chest reward roll grants exactly one random reward category: Tarot, Yōma Charm, or 2,000–5,000 Gold. The special chest's reward table is not the normal loot-chest table. The reward and 1-damage chances are separate Medium Chance checks; the special chest is destroyed after the Yes resolution. Normal chests spawned by False Candle room events continue to use ordinary chest behavior. This is a design contract; no new Gameplay State API or serialized field is established here.


# GAME STATE AUTHORITY DOSSIER

## Scope and ownership

Gameplay State Authority owns persistent gameplay data and validated state transactions. It is the source of truth for Player, Dog, Hunter's Hound, Inventory, Equipment, learned abilities, conditions, merchant offers, session counters, and the event log.

The exported runtime version is **1.5.15**.

Gameplay State does not own world position or movement, rendering/interface presentation, battle participant state, turn order, or the effects of combat skills. Temporary encounter participants belong to Battle Authority; CORE and the combat authorities coordinate changes to persistent resources.

## Initial persistent state

The initial state currently defines:

- Player: Dosa, 11/11 HP, 5.1/5.1 MP, Level 1, 0 XP, 0 Gold, and WIT/SOUL/HUMANITY/MIGHT each at 1. SOUL contributes +1 MAX HP and +0.1 MAX MP at this baseline; WIT's first +1 MAX MP increment occurs at 2 WIT.
- Dog: 8/8 HP, 5/5 MP, 0 GP, Form 0, present, with no acquired Spellbook skills or equipped Condition.
- Hunter's Hound: 12/12 HP, 8/8 MP, 0 GP, wolf form.
- Empty Inventory, Equipment, learned-ability collection, and Condition collection.
- Session counters for movement steps, enemies killed, skills used, spells learned/cast, and chests opened.

All state reads return cloned data. Updates are validated, committed as a new state revision, and broadcast to subscribed authorities.

## Player progression

Player XP awards accumulate in persistent state. The next-level threshold is:

`Player Level + (Dog Form × lowest of WIT, SOUL, HUMANITY, and MIGHT)`

Awards can process multiple earned levels in one transaction, carry excess XP forward, and increase one randomly selected Player stat by a random 1–3 points per level. The detailed Player progression contract remains in `COMBAT/Player/Player.md`.

Dog GP is capped by the current form's progression table; awards that reach a cap advance Dog's form and resolve GP progression through the Gameplay State authority. Dog's persistent state records whether he is hibernating and his current HP. CORE updates his persistent HP during recovery: 25% MAX HP per Dog turn in combat, or 1 HP per successful world movement step outside combat. He revives when he reaches 50% MAX HP. Combat revival triggers a free Swipe; world revival has no automatic action.

## Inventory and Spellbooks

Gameplay State stores physical inventory records. It provides canonical key recognition through `getInventoryKeyType(item)`, using the declared key type or normalized exact key name. The carried key count and `hasKey()` use the same resolver. CORE also uses this resolver to validate the exact Inventory item selected for a locked door. After World Authority confirms that the selected key successfully changes the door from locked to unlocked/closed, CORE removes that exact Inventory record through `removeCollectionItem`; wrong keys and cancelled selections are retained. Every dungeon key is single-use and consumed on successful unlock. Unlocking does not open the door; the Player opens it separately through the door Talk menu's **OPEN** action.

Spellbook READ:
- Validates the selected inventory item and canonical Spellbook ID.
- Builds the available outcomes from unlearned Player-eligible Spells and unacquired Conditions.
- Excludes Dog-exclusive Spells from Player learning.
- Selects one available outcome at random.
- Consumes the physical Spellbook only when a valid outcome exists; if no outcomes remain, it rejects the action and retains the book.

A Condition result activates immediately on the Player while remaining recorded in the acquired Condition collection. Defined movement-step and combat-turn counters advance in their respective contexts; expiry removes the Condition so it can be acquired again. Confused remains dormant after field acquisition, activates at the start of the next combat encounter, and expires after the first 2 combat turns. Temperance restores 1 MP and advances the randomized encounter movement threshold twice as fast on each of 4 successful movement steps; it expires after the fourth step or immediately when an encounter begins while it is active. Dog's Form 13 Transfer transaction accepts a physical Spellbook without READ acquisition. Gameplay State exposes eligible Condition choices; Melancholy returns both Befuddled and Confused for explicit selection. If the slot is occupied, the transaction pauses for Yes/No confirmation. Yes consumes the incoming Spellbook and replaces/destroys the old equipped Spellbook; No changes neither item. The transaction remains connected and is exposed through the Form 13 Transfer interface in Dog's Discipline. The previous direct move of an acquired Condition is removed.

Dog Spellbook learning records acquired skills in persistent Dog state and exposes them through the existing commanded-skill access path. Skill execution remains subject to the Combat/Skill Execution authorities.

## Charm acquisition and durability

At Gameplay State startup, each canonical Spellbook receives a session-fixed random rarity and Gold price. Each canonical Yōma Charm offer receives a session-fixed random rarity, Tarot type/crafting cost, and durability value. Session reset reinitializes these merchant offer values.

Buying a Charm validates the offer and available Tarot category/quantity, consumes the required Tarots, and adds one physical Charm item with its rarity and remaining summoned-battle count.

A Charm is marked against the current encounter when summoned. Repeated summons of the same physical Charm in one encounter do not add additional uses. At battle completion, each marked Charm loses one durability use; a finite Charm at zero is removed. Master Charms have no finite durability. For a profile with an outside-combat effect, Inventory Invoke consumes one durability use immediately through the same physical Charm durability counter; finite Charms are removed when that use exhausts them. Invoke is not available for profiles without an outside-combat effect.

## Accessories and equipment

Gameplay State currently supports the legacy Old Hag accessory purchase route:

- Purchase costs a flat **500 Gold**.
- The created item is Common rarity with a randomly selected Player STAT bonus.
- The STAT bonus is the slot base bonus plus the current Common rarity bonus.
- Brooch grants +1 MAX HP.
- Amulet randomly grants +1 MAX HP or +1 MAX MP.
- Equipment supports two Ring positions and one position for each other defined accessory slot.
- Equipping moves the item from Inventory to Equipment; unequipping returns it to Inventory. Equipped STAT and vitality bonuses are calculated from current equipment.

Accessory records retain their slot, rarity, rolled STAT and bonus, fixed vitality bonus, and inscription family/prefix/suffix/display phrase. New accessories receive an inscription when generated; legacy accessories without inscription data are backfilled when first equipped. Gameplay State owns the item data and equip/unequip transactions. It does not resolve inscription effects: CORE and the combat execution authorities evaluate active inscriptions, while Interface Authority presents the slot glyphs and inscription-only hover text.

Chest loot can independently award an accessory. Map-authored chests may constrain the accessory slot and rarity; unspecified values roll randomly. Chest-generated accessories use the same item factory and receive the same random STAT, inscription, slot bonuses, and configured rarity bonus as other accessories. The chest reward API is exposed as `addChestAccessory(slot, rarity)` on the authority object and as a named export. The Old Hag six-offer stock composition, sale labels/discounts, and slot-and-rarity pricing remain unimplemented by the current shop purchase path.

## Obelisk economy and Condition cleansing

Gameplay State owns the Obelisk's persistent inventory and resource transactions; CORE owns Talk command routing and narration.

- `obeliskCraftTarot()`: spends 500 Gold. An 80% success creates one regular Tarot carrying a random canonical Yōma skill; a 20% failure produces nothing. Gold is spent on failure.
- `obeliskFuseTarot()`: spends 1,100 Gold. An 80% success creates one Lucky Tarot carrying a random canonical Yōma skill; a 20% failure creates a regular Tarot instead. Gold is spent on failure.
- `obeliskDistillTarot(inventoryIndex)`: consumes one regular or Lucky Tarot and restores up to 4 HP and 4 MP, respecting maximums including equipped accessory vitality bonuses.
- `obeliskTransmog(spellbookIndex, tarotIndex)`: consumes one physical Spellbook and one separate regular/Lucky Tarot on every attempt. The mutually exclusive outcomes are 20% random Accessory, 40% random Spellbook not already owned, and 40% failure. If no unowned Spellbook remains, the Spellbook result is unavailable and resolves as failure.
- `clearAllConditions()`: atomically removes the Player's persistent Condition collection and Dog's equipped Spellbook Condition slot, returning the removed records for CORE narration. It does not clear unrelated battle-participant conditions; Safe Room entry cannot occur during an active battle.

The Obelisk Transmog is a world-NPC transaction, not a Player class ability. It does not restore the retired Dosa Transmog runtime action. See the [canonical Obelisk dossier](TALK/Obelisk.md).

## Session and lifecycle operations

Gameplay State exposes validated state/player/Dog updates, inventory collection operations, merchant purchase operations, accessory equip/unequip, session counter updates, log writes, subscriptions, and reset operations. Gameplay State implements the Dog Spellbook equip transaction, including multi-Condition selection, replacement confirmation, physical Spellbook consumption, and slot replacement. The Form 5 Transfer presentation, drag/drop selection, multi-Condition choice, and Yes/No replacement dialog are connected through Interface Authority and CORE; Gameplay State remains the transaction owner.

A full session reset restores the initial gameplay data and then rerolls session-fixed Spellbook and Charm merchant offer values. CORE invokes this operation as part of both **Return to Main Menu** and **Reset Run**. The former continues with an application refresh/reload into the Main Menu; the latter keeps the active instance loaded and pairs this Gameplay State reset with Battle Authority, World Authority, encounter, manifestation, Charm, and battle-local cleanup. Reset Run returns the Player to the active instance's authored starting position/facing. Ordinary map transitions do not reset Gameplay State or session counters.

## Authority boundaries

- Persistent resources and records: Gameplay State.
- Temporary battle participants and encounter snapshots: Battle Authority.
- Turn sequencing: Turn Authority.
- Skill identity and declarative rules: Skill Pool and Skill Ledger.
- Skill execution and battle effects: CORE/combat execution authorities.
- World position, map state, and movement: World Authority/World Instance.

This dossier records current implemented state ownership and transactions. Spellbook Condition effects are connected through the Gameplay State, World, CORE, and combat execution paths; unrelated catalogued items and skills may still remain without handlers.

## Player level-up transaction

Gameplay State owns Player progression. Each gained level:
- Randomly increases one of WIT, SOUL, HUMANITY, or MIGHT by 1–3.
- Randomly increases maximum HP by either 1 or 3.
- Independently increases maximum MP by either 1 or 2.
- Restores current HP and MP to the new maximums.

Multiple levels gained from one XP award apply the complete transaction once per level. The XP threshold remains Player Level + (Dog Form × the lowest current primary stat). The award result reports each primary-stat increase and each level's HP/MP gains.


## Player primary stats and level-up transaction

The four shared Player primary stats begin at 1 and provide these contributions:

| Stat | Contribution per point |
|---|---|
| **WIT** | +0.5 Spell damage; +0.5 Discipline damage; +1 MAX MP for every 2 WIT |
| **SOUL** | +1 MAX HP; +0.1 MAX MP; +0.25 Companion damage |
| **HUMANITY** | +3 percentage points to ailment evasion for every 5 HUMANITY; +0.01% to favorable event outcomes |
| **MIGHT** | +0.25 Class Ability damage; +0.20 Discipline damage; +0.01% general damage reduction |

Damage contributions are additive flat amounts. WIT and MIGHT contributions combine for Discipline damage. WIT's MAX MP contribution is granted for each complete 2-point increment; SOUL contributes 0.1 MAX MP per point. Stat-derived MAX HP and MAX MP are separate from the random resource increases granted by level-up.

Each level-up performs one progression transaction: randomly increase one primary stat by 1–3; independently increase maximum HP by either 1 or 3 and maximum MP by either 1 or 2; then restore current HP and MP to the new maxima. The existing XP threshold formula remains Player Level + (Dog Form × the lowest primary stat). This transaction is shared by all Player classes.

**Runtime status:** Gameplay State Authority **1.5.14** applies SOUL-derived MAX HP (+1 per SOUL) and MAX MP (+0.1 per SOUL), plus WIT-derived MAX MP (+1 per complete 2 WIT). Stat increases during level-up update these maxima before the existing random +1/+3 HP and +1/+2 MP gains; the existing full resource restoration remains. Equipped SOUL/WIT accessory stat bonuses also contribute to effective Player maxima. CORE_ENTRY and Skill Execution apply the documented damage and mitigation routes. HUMANITY's +0.01 percentage-point-per-point favorable world-event modifier is implemented in CORE; it adds equally to each positive outcome and subtracts the combined increase evenly from negative outcomes, leaving neutral outcomes unchanged.


## Main Menu Help — progression and item reference

The Main Menu Help library presents Player progression and physical item rules as browsable reference articles. Player articles explain the shared primary stats, the per-level random stat/maximum HP/maximum MP increases, full HP/MP restoration, and the existing XP threshold formula. Items & Equipment articles summarize Spellbook READ and Condition acquisition, Charm crafting and durability, Tarot creation/fusion, and Inventory/Equipment movement. This presentation does not change Gameplay State ownership or transaction behavior.


## Exploration Eye observation data

Eye observations are read-only descriptions supplied by registered World objects. The Interface tooltip is hidden unless the Eye's center ray currently intersects a registered inspectable target; while visible, it displays the target's live description and disappears when the target is no longer under view. Observations do not mutate Gameplay State, add Event Log entries, create discovery flags, or reveal objectives. Current World registrations describe torches, loot chests, and locked doors; object state is read dynamically from each target's description provider. The single cardinal letter beneath the Eye is presentation-only camera orientation and does not create or persist Gameplay State.


## Dosa and Dog runtime identifiers

Gameplay State's canonical Player class value is `dosa`; Dog's persistent state is stored under `dog`. The exported companion API uses `getDogState`, `updateDog`, `awardDogGp`, `getDogGpCap`, `feedDogTarot`, `infuseDogTarot`, `learnDogSpellbookSkill`, and the corresponding Dog Spellbook transfer functions. These are naming migrations of the existing state and transactions; progression, validation, Tarot behavior, and other gameplay effects are unchanged. Gameplay State Authority version: **1.5.8**.

## Condition duration boundary

Gameplay State stores acquired Player Conditions and equipped Spellbook data; it does not own the active combat turn clock. CORE advances timed combat effects at their declared phase boundary: positive Player effects on Player returns, negative Player conditions after the Player completes a turn, and negative Yōma conditions on Yōma turns. Movement-step Conditions such as Temperance retain their exploration-step clock. Expiry removes the acquired Condition through the existing Gameplay State transaction. Runtime clock execution is in CORE_ENTRY **1.9.127** and Turn Authority **1.3.7**; declarative duration units are in Skill Ledger **1.0.41**.
