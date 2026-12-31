## Battle phase gate — implementation

The runtime now follows the specified commit → present → release sequence. Turn Authority commits the next phase and its Press Turn state, publishes that snapshot immediately, and holds phase-entry callbacks. CORE starts the Interface transition, performs the phase-opening effects after presentation completes, and releases queued Player / Companion / Enemy / round-end callbacks. A phase signature prevents repeated transition or phase-entry work when the same phase publishes ordinary state changes such as Press Turn consumption.

The transient gate is not included in persistence snapshots. Turn restore cancels pending callbacks; round progression checks its gate generation so a restore cannot resume a stale round-end continuation. Battle persistence accepts compatible immediately previous owner versions and normalizes their participant registration data. Player, Dog, and Hound are explicitly registered with family, control, and owner data; Dog and Hound specify their fixed Companion slot. Other participant families are inferred by Battle Authority from the stable participant identity, side, category, and existing metadata. Registration order is assigned once at initial encounter setup or participant addition and remains immutable for the life of that participant.

Talk encounters retain their single Player-offering flow and do not show combat phase transitions. Existing encounter-start/end effects remain separate. Runtime versions: Battle Authority **1.1.5**, Turn Authority **1.3.21**, CORE_ENTRY **1.9.175**, Interface Authority **1.27.14**. Source syntax, Node regression, and the full browser IndexedDB integration suite passed. Live in-game visual verification remains outstanding.


## Committed phase transitions and actor execution gate — architecture direction

The next phase-flow revision uses a **commit-then-present-then-release** sequence:

1. The current action/phase completes under the existing Turn Authority rules.
2. Turn Authority commits the next phase, active actor set, round state, and corresponding Party / Enemy Press Turn pool.
3. CORE receives the committed phase-change result and starts the appropriate transient transition presentation.
4. While presentation is pending, player input and all phase-opening actor execution are gated. No Companion or Enemy action handler, Player phase-opening callback, or other phase-entry effect may run ahead of the presentation.
5. When the presentation completes, CORE releases the gate and dispatches the already-committed phase's normal opening callbacks and actor execution exactly once.

The presentation is a pacing and clarity boundary only. It does not own or modify phase state, actor selection, action availability, Press Turn icon counts, action consumption, or combat outcomes. Press Turn consumption remains attached to the beginning of each individual actor action and the Interface continues to render the latest Turn Authority snapshot, including immediate spent-glyph changes.

The transition gate is transient and is not persisted as a Battle or Turn field. Snapshot capture continues to represent the committed gameplay state. Restoration must restore the committed owner state without replaying phase callbacks or consuming actions; the transition lifecycle must then release safely and must not strand input or actor execution. Exact restore-time presentation handling is to be verified during implementation.

The gate applies to ordinary Player / Companion / Enemy phase handoffs. Encounter-start and encounter-end effects (including ambush, boss-entry, victory, defeat, escape, and chained encounter handoffs) retain their own lifecycle and must be audited for ordering rather than treated as ordinary phase transitions.

### Actor registration boundary

CORE coordinates registration and phase dispatch but does not become the owner of actor state. Battle's participant registry is the encounter-facing registration boundary; Turn Authority consumes the resulting eligible actor identities/order for phase execution. Registration must consistently describe stable identity, actor family, side, slot/order, control mode, active/living/eligible status, and a reference to the actor's existing authoritative state owner. Player-commanded special Companions and automatic Companion-turn actors remain distinguishable. Summoned Charm Yōma and hostile Yōma remain separate actor families/roles. Exact schema and compatibility behavior require source-level validation before implementation.


## Exploration deceptive-object interaction boundary

Eye hold-to-acquire and target-specific actions run only during exploration. The Eye remains unavailable during active battle and Talk phases. DISARM, LOCKPICK, EXTINGUISH, DEMOLISH, and DISPEL do not add or alter combat phases, participants, or turn flow.


## Exploration interaction boundary — design extension

The Eye's hold-to-acquire ring and object-specific action routing operate only during exploration. The Eye remains unavailable throughout active battle and Talk phases. The new DISARM, LOCKPICK, EXTINGUISH, DEMOLISH, and DISPEL interactions do not add or alter any combat phase, target, or action.


## Accessory inscription flow

Gameplay State rolls and stores the inscription family, prefix, and suffix when an accessory is purchased. CORE reads equipped inscriptions at damage resolution and turn boundaries: outgoing Player/Companion damage and incoming Player damage are modified centrally; Only heals at Player-turn entry; Hope heals each Companion at that Companion-turn entry and discounts Player action MP costs in the Player action wrapper. Companion kills arm For A Time for the next Player turn. All conditions are checked against current combat state. The Equipment service renders the Path of Exile-inspired six-slot silhouette (Head / Face top, two Rings centered beneath, Earring/Brooch/Amulet in the lower row). Hovering an accessory shows only its inscription phrase, never its effect text.

## Hunter Mark and Shot Correction flow

Mark applies a 2-turn condition to one living enemy. At Player-turn command construction, CORE exposes Shot Correction only while a living marked target and an available Hound are present. Selecting Shot Correction queues one target-specific shot and consumes the Player action; it does not fire immediately. At the start of Hound's next Companion turn, CORE revalidates that the target is alive and still marked, then fires before Hound's own action. The resolved hit uses Shoot's base 1 damage, MIGHT, Mark's +1 Companion damage bonus, and Shot Correction's additional +1 damage. If the target is defeated or Mark ends before Hound's turn, the queued shot is discarded. Normal Shoot is not modified.

## Mercenary action flow

Mercenary combat actions include Shoot, shared Guard, conditional elemental shots, and a loaded Grenade. Bullet Arts state is stored on the active Player battle participant and resets with the encounter. At 0 rounds, normal Shoot is available; at 1–4 rounds, Fire Shot and Ice Shot replace Shoot. Two consecutive successful shots of the same element load its grenade; four matching shots fully charge it. Incendiary Grenade deals 3 immediate damage plus 1 per turn for 2 turns; Stasis Grenade deals 4 immediate damage plus 1 MP drain per turn for 3 turns. Full charge doubles grenade damage. Launch empties all remaining rounds and locks Craft Bullet for the next 2 Player turns. Craft Bullet is shown only below the four-round capacity and outside the post-grenade lockout. Each elemental shot spends one round and updates the last-fired rifle color. Sedative can be used at any ammunition count; its success chance scales with current ammunition: Low 20% at 1 or fewer bullets, Medium 40% at 2, High 75% at 3 or more. A miss skips the next Player turn unless the rifle is blue; blue-rifle Sedative consumes one available bullet per attempt and never schedules the missed-turn penalty. Adrenaline normally consumes one Player turn to prepare; the subsequent normal cast requires no Bullet Arts ammunition and grants +1 Class Ability damage for 1 Player turn. Red rifle skips preparation, overrides cooldown, consumes one round per cast, and stacks +1 Class Ability damage per cast up to 4×. Only the red-rifle effect persists while bullets remain and ends immediately at zero bullets. Freeze is resolved in the enemy-turn pipeline and removes the enemy action for each of its two affected turns.

## Class-neutral Player targeting and action dispatch — implementation

Combat Target Validator and Player Combat Authority remain class-agnostic: they validate participant identity, side, living/targetable state, Player-turn ownership, and the submitted action contract without using a Player class as the targeting template. Interface targeting obtains action-specific target policy from the registered Skill Ledger rules and the active action command, not from a class identity.

The two input sequences are intentionally different while sharing the same targeting service:

- **Player Action Commands:** select an eligible enemy first; then show the available Commands for that selected target. Changing the target updates the contextual Command menu.
- **Discipline abilities:** choose the Discipline ability first; if its registered target rule requires a recipient, enter the shared targeting layer and select a valid target before submitting the action. Untargeted Discipline abilities proceed directly without opening targeting.
- Both routes use the same candidate enumeration, targetability checks, side validation, selection state, cancellation behavior, and final target validation. Target-specific command encoding is an adapter detail and must not change the target policy or validation rules.

Player Action Resolver dispatches every class-sourced action through the generic class-skill handler. The pipeline retains Dosa's existing executor only as a class-specific compatibility adapter; it is no longer the resolver's routing model or a prerequisite for initializing combat for another class. Player Class Combat Authority does not infer Dosa when class state is absent: action eligibility requires the actual active class identity. Class-specific catalogues and executors remain data/handler registrations behind the shared Player action contract.

Dosa's Embalm no longer opens a separate class-specific target-picker panel; it now enters the same target layer as other target-requiring Disciplines. Runtime versions for this pass: Interface Authority **1.27.25**, Player Action Pipeline **1.2.2**, Player Action Resolver **1.1.2**, Player Class Combat Authority **1.4.11**. The shared Combat Target Validator remains **1.0.0**. Source-level integration and browser interaction tests are required to verify every registered target-requiring Discipline and the two distinct UI sequences.

# Combat Flow

## Enemy-first Player Action Command targeting — Interface Authority 1.27.25

The active Player turn exposes no Player Action Command menu until the Player clicks an eligible enemy model in the 3D world. The click selects the target and opens the detached Action Command menu beside the click; the menu is owned by the active Player turn, not by a party member card or model. It is populated from the existing Player class combat-action and class-ability registries and preserves their availability rules.

Selecting a single-enemy action submits the selected enemy participant ID through the existing command route. Multi-enemy actions retain their full declared target set. Actions with a different target side continue through the existing target-selection route. Clicking another eligible enemy changes the current target and moves the menu beside the new click. Escape closes the contextual menu without spending the action. The Utility Box Combat Data preview follows the selected enemy.

This is an Interface interaction change only. The Interface does not take ownership of the active actor, ability definitions, target validation, execution, costs, effects, or Press Turn consumption. Those remain in the existing Combat, Skill, and Turn authorities.

## Enemy defeat, model despawn, and paced death processing — implementation

- CORE_ENTRY **1.9.192** records the defeated enemy's Unstable Talisman outcome, kill count, and reward transaction, then removes the enemy participant from Battle Authority. Enemy consumption through the same enemy-defeat route also removes the hostile participant. Round-end damage-over-time cleanup skips the removed participant rather than throwing during the same death transaction.
- Yōma Battle Adapter **1.3.5** reconciles both its registry and actual Yōma Instance Authority scene records against each Battle snapshot. A missing or defeated hostile participant causes only its matching encounter-scoped model to be removed from the World root; surviving enemy models remain registered. The adapter also reconciles an encounter that is already active when it starts.
- Defeat/reward log transactions are processed sequentially with a **120 ms gap per enemy**. The existing Turn Authority phase-entry gate is held while this queue is active. Companion and Enemy actor processing waits for pending death transactions before advancing to the next actor, and battle victory/defeat resolution waits for the queue to drain.
- Resource rewards and kill counters are applied when the defeat is recorded; the paced queue presents the defeat/reward messages and resolves Dog Subsume completion in enemy order. No Battle or Turn persistence schema change is made. Battle Authority **1.1.5** and Turn Authority **1.3.22** are unchanged.


### Dog Discipline and recovery flow

Brace is selected from Dog's Combat Action list during Dog's commanded turn; it is not a Discipline action. It costs 0 MP, has a 2-turn cooldown, and lasts 1 turn. Each positive damage instance Dog takes while active has a 40% chance to trigger a free Swipe if he survives. If that reactive Swipe deals damage, it has a 75% chance to trigger Great Hunt and a separate 75% chance to find a Mirror charge under Light dominance or a Lantern charge under Dark dominance at the next Player-turn start. Neutral balance gives no reward. The former Light healing and Dark Freeze effects are removed. Brace does not redirect aggro, reduce damage, or prevent fatal damage; fatal damage enters Hibernate at 0 HP. During combat, Dog cannot attack and recovers 25% MAX HP per Dog turn; reaching 50% MAX HP revives him and triggers an immediate free Swipe. If battle ends first, he recovers 1 HP per successful world movement step until he reaches 50% MAX HP and revives without an automatic action.


## Stalker forms, room progression, and follow-up

See the [canonical Stalker dossier](Stalker.md) for the complete form catalogue, appearance direction, room progression, ownership, and persistence contract. The implemented map-authored forms are Room Ambush (`stalkerSpawnMarker`) and Mimic Chest (`stalkerMimicChestMarker`). The Footsteps / Bakaneko form, including stale-blood-red grid-synchronized footprints and the Inspector Eye reveal, is specified in the dossier but is not yet implemented.

After a non-Talk battle ends, CORE checks whether the battle occurred in a room containing a Stalker marker. If so, it independently rolls Low Chance (20%) to begin a Stalker battle immediately. The follow-up does not recursively trigger another follow-up. This post-battle roll does not consume or reset the separate room-step ambush condition. On victory, Turn Authority clears the completed encounter's phase state before Battle Authority publishes the end event; if the Stalker follow-up starts immediately, it begins with a fresh Player phase and the completed turn cannot erase that phase.

## Battle lifecycle and phase order

`BATTLE_AUTHORITY` owns the active encounter and temporary participant records. `TURN_AUTHORITY` owns action order and phase transitions. Persistent Player, Dog, and Hunter Hound resources remain under `GAME_STATE_AUTHORITY`. Hunter Hound is also mirrored as a fixed-slot Companion participant during Hunter battles; its battle HP/MP synchronize back to the persistent Hound record.

The normal round sequence is:

1. Player phase.
2. Companion phase.
3. Enemy phase.
4. Round-end effects.
5. Next Player phase.

If the Player is defeated, the battle ends in defeat. If no living hostile Yōma remain, the battle ends in victory. Once a participant reaches 0 HP, it cannot be revived during the encounter unless a specific Companion recovery rule applies. Hunter's Hound at 0 HP enters human form, where Eat can restore Hound HP. Dog's Brace costs 0 MP, lasts 1 turn, and has a 40% reactive Swipe chance after positive damage if Dog survives. A damaging reactive Swipe has a 75% chance to trigger Great Hunt and a separate 75% chance to find a Mirror charge under Light dominance or a Lantern charge under Dark dominance, granted at the next Player-turn start. Neutral balance gives no reward. The former Light recovery and Dark Freeze effects are removed; Brace does not redirect aggro or intercept fatal damage. During combat, he recovers 25% MAX HP per Dog turn and immediately revives with a free Swipe at 50% MAX HP. If battle ends first, he recovers 1 HP per successful world movement step and revives at 50% MAX HP without an automatic action. Summoned Charm Yōma and explicitly destroyed Companions continue to follow their separate rules. Dog cannot be fed while at 0 HP.

A defeat displays a red skull and **YOU DIED** with **Retry** and **Return to Main Menu**. Retry reconstructs the encounter from its original opening participant snapshot, restores the Player and party to their opening battle vitals and conditions, and starts at round 1 in the Player phase; it does not continue from the fallen state. **Return to Main Menu** first presents an explicit **Yes / No** confirmation. No dismisses the confirmation and leaves the defeated session untouched. Yes resets the complete gameplay session to its initial state, including Player identity and class selection, clears encounter-local state, rearms map manifestations, and restores the authored starting position and facing. The interface then calls `window.refresh()` when supplied by the host, or performs a page reload as the equivalent full runtime refresh. The player is returned to the Main Menu and must begin a new run rather than continuing with the previous character.

The in-run **OPTIONS → RESET RUN** action is separate from the defeat-screen Main Menu route. It also requires Yes / No confirmation and can clear an active battle. Yes resets run-local Gameplay State, Battle Authority, encounter counters, manifestations, Charm registrations, cooldowns, companion-turn state, and other battle-local flags, then returns the Player to the current instance's authored starting position/facing. It keeps the current instance loaded and does not refresh/reload the browser. No preserves the current run unchanged. Reset also clears any active Talk encounter and its Interface presentation.

## Locked door interaction

1. Inspecting a closed locked door on either side returns the same door identity, class, required key type, and existing descriptive text.
2. CORE stores the pending door and presents the Yes/No prompt asking whether to use a key.
3. **Yes** opens Inventory filtered to dungeon keys. Selecting a key submits its Inventory index; Gameplay State resolves the selected item's canonical key type, including legacy records identified by exact item name.
4. A matching key unlocks the pending door through World Authority. Only after that unlock succeeds does CORE remove and destroy the selected key from Inventory. Every key is single-use. A wrong key leaves the door closed, remains in Inventory, and allows another selection.
5. **No** clears the pending door and turns the Player 180 degrees away from it. Canceling key selection clears the pending transaction without unlocking.
6. A movement attempt never checks for or consumes a key and cannot open a locked door.

## Talker encounter lifecycle

Talk encounters reuse Battle Authority participant/lifecycle records and Turn Authority's Player phase, but are explicitly marked encounterType: "talk".

1. Inspecting a registered Talker starts a Talk encounter and locks exploration movement through the existing battle/world integration. Inspecting again during the encounter repeats the exact stored offering and current mood. A specific Spellbook demand is repeated by its canonical display name and retains its `spellbookId` in encounter data.
2. Turn Authority enters the Player phase and delivers the Talker's current offering. The demand is stored on the map Talker record and does not reroll when the encounter is refused or the Old Hag relocates. Interface encounter data carries the exact demand label, demand type, canonical Spellbook ID when applicable, and current mood label. Nurikabe's demand pool is a randomly selected specific Spellbook, a regular Tarot, or a Yōma Charm; Lucky Tarot is not a valid demand.
3. The Player's active-turn command menu replaces ordinary combat abilities with the contextual Player Abilities **Give**, **Refuse**, and **Attack**. The Player turn is supplied to the Interface during Talk encounters so this menu remains visible.
4. **Give** opens the inventory. The selected entry is checked against the canonical ledger and the Talker's exact demand. A matching item consumes one unit and ends the encounter satisfied; a mismatch consumes nothing.
5. **Refuse** ends negatively. The Old Hag relocates to a different room on the same floor; Nurikabe remains at its marked wall edge.
6. **Attack** ends neutrally, producing the Talker's response to an attempted attack or skill. No attack or skill executor runs; no resource cost, damage, condition, or other combat effect is applied.
7. Talk mode suppresses Companion and Enemy turns and never resolves ordinary round-end effects.

Nurikabe's marked edge remains a movement blocker until its exact requested item is accepted. On satisfaction, the Nurikabe model and its inspect targets are removed and the marked edges become traversable. Old Hag placement and relocation use actual wall, pillar, and chest geometry bounds; initial authored placement may be on valid floor terrain, while post-refusal relocation is restricted to a different brown room region.

During ordinary combat, Inspect reassesses the Player, every active party member, and every enemy. It describes each as fallen, near defeat, badly wounded, wounded, in good condition, or still standing; Hound in human form is identified as unable to fight normally. Recognizable active effects are added in plain player-facing language. The report contains no numerical values, internal status names, or technical design terminology and does not consume an action. During a Talk encounter, Inspect repeats the exact stored offering and current mood without rerolling the demand or changing the encounter.

## Player action lifecycle

The Player must own the active Player phase before a Player action can resolve.

1. The command/UI submits an action request.
2. Player combat authority verifies that the Player owns the active turn.
3. Target validation checks requested battle targets.
4. The Player action pipeline validates action type, source, active class/discipline access, and learned Spell eligibility.
5. The Player action resolver dispatches to the appropriate executor.
6. The executor applies the action's costs and effects and returns a resolution result.
7. The Player action is completed exactly once when the action contract says the turn is consumed.

A handler must not both advance the turn itself and ask the shared pipeline to complete the same action. Legacy direct command routes must remain explicitly identified until migrated.

## Player action routing

Keep these categories distinct:

- **Class Ability:** Uses the active class's ability list; MIGHT inherently contributes to its damage.
- **Discipline Ability:** Belongs to the selected Player class's discipline catalogue; SOUL inherently contributes to its damage. No separate discipline selection is required.
- **Spellbook Spell:** Player-sourced learned skill; WIT inherently contributes to its direct damage.
- **Item / Other:** Requires an explicit item/action executor.

The selected Player class determines eligibility for its class abilities and all of its registered disciplines. Character Select writes only the Player class; every discipline in that class loadout is included automatically, with no active-discipline selection or state. Catalogue membership alone does not grant use. A Spellbook Spell must be learned and have a connected execution handler. Dog-exclusive Spells are routed as Dog skills, not as Player Spellbook casts.

For each damage instance, the assigned primary stat is added to the base amount before existing outgoing modifiers: **Final Damage = Base Damage + (Relevant Stat × 0.10)**. CORE applies MIGHT to Player Class Ability damage and SOUL to Player Discipline Ability damage; CORE and Skill Execution Authority apply HUMANITY to Companion-origin attacks and skills. The category is carried through redirects, multi-hit/area hits, and supported damage-over-time ticks, so the contribution is applied once per hit/tick. WIT is reserved for Player Spell damage; none of the currently connected Player Spellbook Spells deals direct damage, so that category has no live damage-producing route yet.

### Gambler — Miser Bribe

Bribe is an executable Gambler → Miser Discipline Ability, not a shared Player ability or a Gambler Class Ability. The Miser row remains Haggle → Bribe → Extort. Bribe opens a target-and-offer panel and submits the selected target ID with one exact offer: 333, 666, or 999 Gold.

| Offer | Unit | Swarm | Stalker |
|---:|---:|---:|---:|
| 333 Gold | 40% | 20% | 0% |
| 666 Gold | 75% | 40% | 20% |
| 999 Gold | 100% | 75% | 20% |

These are base chances. CORE multiplies the selected base chance by Player current HP / maximum HP. The Player pays the full selected offer from the existing `player.gold` balance before the roll, on both success and failure. The offer must be fully affordable. Success removes a living, targetable Unit / Swarm / Stalker Yōma participant from the encounter; it is a departure, not a defeat or a normal kill-reward event. Bosses, other categories, non-enemies, defeated targets, and untargetable participants are rejected.

The UI's vertical offer buttons display the base chance and are disabled when the current Gold balance cannot cover the offer. CORE constructs a class-sourced Player Ability action; Player Combat Authority enforces the active Player turn and target contract; Player Action Validator delegates class validation to Player Class Combat Authority; the class authority confirms executable Miser ownership; CORE_ENTRY applies payment and resolution. Skill Pool and Skill Ledger provide the registered identity and declarative rule record. Haggle and Extort retain their existing behavior. See the [canonical Miser path dossier](Player/Classes/GAMBLER/miser.md).

## Dosa class and discipline routes

### Class abilities
- **Lantern:** 3 charges per battle; deals 1 immediate MIGHT-scaled damage and applies a 3-turn Burn. Each tick adds 1 damage per point of Dog's currently missing MAX HP, then applies MIGHT scaling.
- **Mirror:** 2 charges per battle; arms against the next incoming enemy hit to Dosa or Dog, splits that hit in half, and reflects the other half. Dog's successful hits advance reflection strength x1 → x3 → x6.

### Occultism
- **Embalm:** marks any living enemy without an active mark for 2 turns and applies 1 base damage plus SOUL at each round end. If any damage source defeats the enemy during the active mark, it leaves one Unstable Talisman; normal combat loot is unchanged.

### Shared Inventory — Fuse Tarots
- Available to every Player outside battle, not owned by Occultism or any other Discipline. Open **FUSE TAROTS** from Inventory and drag two different regular Tarots, each containing one stored skill, into the two slots. The preview shows both skills at equal 50/50 odds. **FUSE** submits the selected inventory indexes to CORE, consumes both inputs, and creates one Lucky Tarot with the randomly retained skill. Lucky Tarots cannot be inputs.

### Purification
- **Purify:** costs 2 MP and 1 Mirror charge for a 20% Low Chance to instantly kill one living enemy. A miss consumes one additional Mirror charge. It gains 2 Light and subtracts 2 Dark.
- **Osmose:** costs 1 HP and 1 MP, restores 1 Lantern and 1 Mirror charge, and applies the dominant-balance effects. Light dominance adds 2 Player HP, 1 Dog HP, and 1 Dog MP. Dark dominance gives a 40% chance to damage a random enemy for 1 at Enemy-turn start; Dog deals 1 more damage and takes 1 less.
- **Call / Dismiss:** shared Player abilities, not Dosa Purification skills. Call summons a Charm's Yōma into an empty Companion slot and costs exactly 3 MP; no Talismans are consumed and no additional MP is drained.

Occultism and Purification are available whenever Dosa is the selected Player class. Their command/turn integration remains on the legacy direct-command route where applicable. Fuse Tarots is a shared Inventory function and is not owned by a class or discipline. The Mystic Arts wheel visualizes persistent Light/Dark balance; it does not grant or revoke discipline access.

## Dosa balance cap and Dog Gnash

Dosa Light and Dark are opposing balances, each clamped from 0 to 5. Every gain adds its amount to one side and subtracts the same amount from the other, stopping at 0. Equal values are Neutral; the greater value dominates. CORE tracks consecutive Player turns at the cap. After either side remains at 5 for two complete Player turns, Dosa takes 1 damage at the following Player-turn start and both balances reset to 0. Falling below 5 or switching the capped side restarts the count.

Dog's Dosa-specific Gnash behavior consumes the dominant balance. Dark dominance consumes all Dark and gives a 20% chance of a second normal-damage hit without a second Dog HP cost. Light dominance consumes all Light and gives a 20% chance to restore 1 Player HP when the initial Gnash deals damage. Balanced or Neutral Gnash is unchanged and consumes no balance. Failed Gnash execution with fallback to Swipe does not consume balance.

## Connected Player combat routes

The current runtime connects these Player combat actions:

- **Dosa class:** Lantern and Mirror through the Dosa class Action Command pipeline; both are registered, validated, routed, and executed with per-battle charges.
- **Dosa legacy disciplines:** Purify, Osmose, and Embalm remain direct command routes; Create Tarot, Transmog, and Seal are retired. They validate the Dosa class and Player turn where applicable and complete the turn themselves. Purify consumes 2 MP and Mirror charges through the Dosa battle participant; Osmose exchanges 1 HP and 1 MP for Lantern/Mirror charge restoration and balance-dependent effects. **Fuse Tarots** is a shared Inventory function for all Player classes; it consumes two regular Tarot cards and creates a Lucky Tarot with one randomly retained skill. Shared Player Call / Dismiss remains an inventory action; Call summons a stored Charm Yōma and consumes exactly 3 MP, with no Talisman cost.
- **Other class abilities and Player Combat actions:** Mercenary Shoot and its conditional Grenade; Hunter Shoot, Mark, and conditional Shot Correction; Gambler Shoot and Coin Toss, with Take Cover replacing shared Guard; Soul Etcher Shoot, Absorb, and Point as class Action Commands. Bluff is WIP-only. Take Cover is routed through the Player ability validator/executor; its shared damage-resolution hook covers direct and DOT damage, including the Gambler Devil per-action tick. Brawler Grit, Release, and Grin are Stance Discipline controls; Release returns to Neutral and clears all ongoing Brawler conditions. In Guard, every positive incoming hit from any source passes through a 3-point damage gate (3 or less becomes 1; above 3 applies total minus 3); each damaging hit that gets through adds one Counter gauge stage. At 3/3, the full 6-damage Counter triggers automatically against the incoming enemy source (or the default living enemy if the source is not an enemy), then returns Brawler to Neutral and starts a 2-turn Guard cooldown.
- **Discipline abilities and controls:** Mercenary Combat Stim — Adrenaline and Sedative — and Bullet Arts — Craft Bullet, Fire Shot, and Ice Shot; Hunter Hunt — Bodyguard and Assault; Brawler Stance Discipline — Neutral / Guard / Killer status and Grit / Release / Grin controls; Gambler Haggle, Bribe, Extort, and 12 Chambers are executable. Bribe is registered and validated as a Gambler Miser Discipline Ability by Player Class Combat Authority, routed as a class-sourced action, and executed in CORE; it reads and deducts the selected offer from the existing `player.gold` value; Soul Etcher Homunculus Arts and Body Horror Heart / clone-growth controls. Body Horror's Heart button is a Discipline control; it transfers 1 Player HP to every living clone and consumes the Player action. Split Off is an automatic Player-turn-start passive that, after its cooldown expires, creates Pound of Flesh in a free Companion slot or force-evolves the next eligible flesh clone in slot order when both slots are occupied; it is not an Action Command. All clone actions and evolution attempts occur on the clone's own scheduled Companion turn. Pound first makes its 40% Substantiate survival check, then attempts 75% High Chance Wild Growth if it survives; a failed attempt leaves it alive without an attack action. Organelle makes its one 75% High Chance Perfect Clone evolution attempt on its next scheduled Companion turn after becoming an Organelle, and that attempt takes priority over Absorb; Perfect Clone first rolls its 20% Low Chance destabilization on its Companion turn; success removes it immediately and ends its turn, while survival proceeds to a 75% High Chance automatic Shoot roll. Each clone receives at most one turn action/attempt, and the normal turn scheduler advances afterward. The lifecycle is resolved by CORE and scheduled in the Companion phase by Turn Authority. Companion phase completion remains valid if its active Companion is defeated or removed by its own action; this prevents self-sacrificing clone actions from blocking the Enemy phase and next Player turn. Clone death cleanup removes the Battle Authority participant immediately, while the turn scheduler still completes the already-scheduled Companion action. Split Off creates Pound of Flesh at Player-turn start and immediately publishes it into both the actual Companion slot and mirrored Body Horror clone slot; it cannot act until the scheduled Companion phase. Flesh clones follow normal Companion death rules: reaching 0 HP removes the participant immediately and clears both slot displays; no dead clone remains registered until Round End. Point's no-companion Organelle is created during the Player action and enters the Companion roster for the Companion phase immediately after the Player turn; its normal Organelle behavior then applies. Brawler Player Combat actions are Pummel, Stinger, and Athletics; Pummel is the Player Action Command, tagged Player-sourced by the command router, passes the Player ability validator's Brawler-only check, and reaches the registered Player ability executor. Stinger and Athletics are class-sourced combat actions validated by the dedicated Brawler combat-action registry in Player Class Combat Authority and reach the shared class-ability executor. Release is a Stance Discipline ability registered in the discipline and executable catalogues. Pummel and Stinger are available in every stance; Athletics is Neutral-only and its interface control is disabled outside Neutral. Roundhouse and Blitz are retired. Pummel replaces the shared Guard command for Brawler only; Gambler uses Take Cover instead of shared Guard. Pummel rolls 0–3 damage once per cast (0 misses and causes 1 recoil), costs 1 MP in Neutral or one Counter gauge charge in Guard, and costs no resource in Killer. A hit has a 20% chance to grant an additional Player action and switches Killer to Neutral. Its damage inherits Guard's escalating outgoing penalty or Killer's kill-count bonus. Neutral Pummel can apply 40% Concussed stacks to reduce enemy outgoing damage; Guard Pummel establishes Malice, adding 1 Pummel damage per Guard turn and a 20% retaliation chance when struck; Killer Pummel can prepare Controlled Breathing, making the next Skill cost 0 MP and clearing its cooldown if any hit misses. The Stance tab displays Shield / Fist / Dagger from left to right (Guard / Neutral / Killer), with active white and inactive grey states. Grit / Release / Grin appear left-to-right; Release is disabled in Neutral. Athletics is disabled outside Neutral in the Player Combat action menu; the Stance tab displays its active duration and Counter behavior. Pummel and active-stance effects appear beneath the stance displays, with positive effects in the left column and negative effects in the right. Pugilism is only a combat-action grouping and does not have a separate tab; Athletics is also a combat action, not a Discipline. The canonical Skill Ledger separates the Stance controls (Grit, Release, Grin) from Pummel, Stinger, and Athletics. Hound uses its separate form-dependent Companion actions.
- **Gambler Take Cover follow-ups:** Take Cover's existing active window is one eligible incoming damage instance and is consumed whether its evade roll succeeds or fails. Actual positive HP damage during that window queues All In (Tower); an evade during that window queues Double Down (Judgement), including a Vigilance evade on that same hit. The corresponding existing effect activates immediately at the next Player-phase entry, before combat-turn UI publication and other Player-turn effects. Each trigger has an independent 2-turn prevention window after activation. These follow-ups do not load or consume Sharpshooter rounds; the ordinary 12 Chambers loading triggers remain in place.
- **12 Chambers:** Gambler's empty right-handed cylinder rotates clockwise once and locks a random glyph validator when called. The Sharpshooter's empty left-handed ghost cylinder loads each qualifying event's glyph into one randomly selected vacant chamber; glyphs are not tied to chamber numbers, repeated triggers can fill additional vacant chambers, and occupied chambers are never overwritten. It then spins three counterclockwise revolutions and stops on a random chamber (which may be empty). Matching final glyphs fire the chamber effect and half-current-HP explosion; mismatch does nothing. All six triggers and outcomes are connected in runtime.
- **Hierophant:** Restores MP equal to current HP without consuming HP. MP restored beyond the previous maximum increases maximum MP by the overflow amount. When it matches, Turn Authority also grants one additional immediate Player action. Completing the action that triggered Hierophant keeps the Player phase active once; the following completed Player action advances normal turn order.
- **Player Spellbook Spells:** Entice, Embolden, Enthrall, Vigilance, Inspired, Restore, and Renew.
- **Dog command actions:** Gnash and Swipe execute the Yōma Ledger definitions. Embody is a commanded Companion action that activates the current Light or Dark attunement until dominance shifts; Light restores 1 HP per Dog turn and adds Player Humanity × 0.100 damage, while Dark adds 1 damage and costs 1 Dog HP per Dog turn. The separate Dark-dominant Osmose bonus remains active and stacks.
- **Dog Spell:** Subsume through the Yōma Skill Execution Authority; its damage ticks receive HUMANITY.
- **Dog Transfer:** Physical Spellbook Transfer unlocks at Form 5 and remains in Dog's Discipline; Condition selection and replacement confirmation are unchanged.

Targeted class actions that need a friendly recipient default to Player when no ally is selected; participant-specific targets remain supported. Soul Etcher Point uses the selected/default living enemy; Absorb selects a living Companion randomly.

Other enemy-targeted class actions use the selected/default enemy target route. A registered ability not listed as connected remains unavailable.

### Embalm and Unstable Talisman lifecycle
- Embalm marks any living enemy without an active mark using `occult.embalm.<participantId>`.
- The mark lasts 2 turns and deals 1 damage at each round end, with SOUL scaling.
- Any source that defeats the marked enemy during those 2 turns creates one Unstable Talisman at defeat resolution. Normal combat loot is not forfeited.
- **FEED DOG** is available only on an Unstable Talisman during a Dosa run when Dog is present. It is an outside-battle Inventory action and is unavailable during a Talk encounter. Feeding a living Dog restores 3 HP; feeding a Hibernating Dog ends Hibernate and restores 50% MAX HP. A defeated Dog who is not Hibernating cannot be fed.
- Feeding grants 1 GP, with a Medium Chance (40%) to grant 3 GP instead. The award uses Dog's current Form GP cap and evolution transaction; overflow does not carry into the next Form.
- An unused Talisman dissolves after 5 successful movement steps after battle. Burial Mound storage and Create Tarot conversion are removed.


### Dog Tarot Inventory actions
- Tarot cards are no longer fed to Dog. **FEED DOG** is available only on Unstable Talismans; it restores 3 HP to a living Dog or awakens a Hibernating Dog at 50% MAX HP, and grants 1 GP with a 40% chance to grant 3 GP instead.
- **INFUSE INTO DOG** unlocks at Form 10. In a Dosa run, when Dog is present, alive, and has Infuse, the selected Tarot or Lucky Tarot is consumed and its stored canonical Yōma skill is added to Dog's acquired commanded skills. Gnash, Swipe, and already acquired skills are rejected. Infuse does not grant HP or GP.
- **Transmog** is not an active action or Inventory route. Its former Spellbook-to-Talisman concept is retained only in [WIP_PLAYER_CLASSES.md](./Player/WIP_PLAYER_CLASSES.md).

### Hunter Hound Companion lifecycle
- Hound is a Hunter-controlled Companion represented in a fixed Companion slot and as a Battle Authority participant during Hunter battles.
- Hound baseline vitals are 12 HP, 8 MP, and 0 GP. Its persistent vitals remain under Player state and are mirrored to/from the battle participant; it shares the Player's human-level/STAT progression and cannot evolve.
- Hound takes a player-commanded Companion turn in slot order; it does not act autonomously.
- Wolf form exposes Guard, Roar, and Swipe. Eat is unavailable in wolf form because Hound cannot regenerate HP normally.
- Human form begins at 0 Hound HP and exposes only Guard and Eat. Its portrait is a small girl's head silhouette filled according to the recovering HP gauge. Eat is human-form only; it has a 75% success chance against any living enemy, deals 1 damage on success, and leeches up to 3 Hound HP and 1 Hound MP without consuming the target.
- Revert appears on Hound's turn at 50% maximum HP and remains a player choice. Reverting at full HP grants +2 damage and +1 HP regeneration for 2 Hound turns.
- Roar and Swipe use the Yōma Ability Ledger's costs/effects; Roar can suppress the next enemy action, while Swipe deals 1 damage to all enemies.
- Hunter's Hunt discipline contains Bodyguard and Assault. Poach is a Hunter Player Combat action costing 1 MP: it has a Medium Chance (40%) to instantly kill a non-Boss, non-Stalker target; failure forfeits the next Player turn. A successful kill independently rolls Medium Chance (40%) for a Hide and Low Chance (20%) for a Tarot. Hides are stored individually with source Yōma size in a 3×3 Hunt Collection; at 9/9, Poach is unavailable until a Hide is sold to the Merchant for 10 Gold.

## Companion phase

The Companion phase processes assigned friendly Companion actors in slot order. Companion-origin attacks and executable skills receive the Player's HUMANITY contribution once per damage instance. Dog is an Dosa-exclusive Companion; non-Dosa runs do not add him to the party or Companion phase. Hunter Hound occupies a fixed Companion slot and takes a player-commanded Hound turn. Wolf form offers Guard, Roar, and Swipe; human form at 0 HP offers Guard and Eat, with Revert unlocked at 50% HP. Eat is human-form only. Bodyguard and Assault are Hunter Hunt discipline actions, not Hound actions. Poach is a Hunter Player Combat action. Summoned Charm Yōma remain available to every Player class and retain their own state and skill access.

The Player has a standalone Guard ability, separate from class abilities and Yōma skills. It consumes the Player action and caps incoming damage at 1 per hit during the following Enemy turn, expiring at round end.

Dog and Hunter's Hound actions are player-directed. A summoned Charm Yōma resolves its profile-defined automatic action when the Player selects END TURN; there is no ACT ability. The Player may instead select its inherent Guard. Passive profile effects remain active without manual activation. Every summoned friendly Charm Yōma has Guard as an inherent Companion ability, not a Yōma skill:
- Guard is selectable only during the acting Companion's own turn and is never selected autonomously.
- Selecting Guard consumes that Companion's current slot/action.
- Incoming damage to the guarding Companion is capped at 1 per hit during the following enemy turn.
- Guard expires at round end.
- Charm Yōma Guard is an actionable turn command. END TURN resolves the profile action: Raven uses Needle Rain against multiple living enemies or Snipe against one; Inugami uses Gnash or conditional Devour. Other Charm Yōma maintain their passive effects and end their slot without an attack.

Dog's Form 1 Scratch Fleas passive has a 20% chance to waste Dog's entire Companion turn grooming, consuming the whole Dog slot including Pester bonus actions. When triggered, it restores 1 MP (capped at 5) and independently rolls a 20% chance to restore 1 HP (capped at Dog's maximum HP). The HP roll is independent of the MP restoration; its overall chance per Dog turn is 4%.



### Charm Yōma field invocation and Cursed Pot
- A Charm with a profile-defined outside-combat effect exposes **INVOKE** in its Inventory action list. Invocation consumes one durability use immediately; merely carrying the Charm does not activate the effect. Charms without an outside-combat effect expose no Invoke action.
- Spectre's Invoke reduces random-encounter threshold progress to 25% for six successful movement steps. The six-step counter advances on successful movement only; the encounter modifier composes multiplicatively with other movement-condition modifiers.
- Cursed Pot attempts to collect 100 Gold from the Player at each of its first two combat-turn resolutions. Its curse triggers once immediately if a payment cannot be made, or when the second-turn limit is reached even if the second payment succeeds. The curse targets a random living targetable battle participant other than itself and deals half that target's current HP rounded up. Cursed Pot departs after two resolutions.

### Dog and Subsume
Subsume is Dog-exclusive:
- Dog latches onto one eligible enemy for 2 enemy turns.
- While latched, Dog cannot act and is not targetable by hostile attacks.
- The target takes 1 damage during each of its Enemy-phase turns and loses that action.
- If the target dies during Subsume, Dog returns to maximum HP, becomes targetable, and deals double damage during his next Companion turn.
- If Subsume expires without killing the target, Dog and the target become available again; no death reward is granted.

Dog's other skill costs, bonus actions, and progression remain defined in the Dog/Player records and Skill Ledger. Do not generalize Dog's rules to Charm Yōma.

### Dog's Discipline: Hibernation and Spellbook Transfer

Brace is a 0-MP Dog Combat Action selected during Dog's commanded turn, not from Dog's Discipline tab. It has a 2-turn cooldown and a 1-turn duration. Each positive damage instance taken by Dog while active has a 40% chance to trigger an immediate free Swipe if he survives. A damaging reactive Swipe has a 75% chance to trigger Great Hunt and a separate 75% chance to find a Mirror charge under Light dominance or a Lantern charge under Dark dominance at the next Player-turn start. Neutral balance gives no reward. The former Light healing and Dark Freeze effects are removed. It does not redirect aggro, reduce incoming damage, or prevent fatal damage; fatal damage enters Hibernate at 0 HP.

Hibernate is automatic. Dog enters Hibernate when he reaches 0 HP, regardless of whether Brace is active. During combat, he cannot attack and recovers 25% MAX HP per Dog turn. At 50% MAX HP he immediately revives and uses Swipe without its normal HP cost. If battle ends before revival, he recovers 1 HP per successful world movement step and revives at 50% MAX HP without an automatic action.

The former manual Dosa Purification Awaken / Hidden Potential recovery route is retired.

## Enemy phase

Enemy Yōma act in the order supplied by Battle Authority. For each enemy:
1. Check whether it is alive and whether a target-bound or action-prevention effect suppresses its action.
2. Resolve forced targeting and taunt/compulsion effects.
3. Select an eligible assigned Yōma skill according to its own combat rules, or use its defined basic attack behavior.
4. Validate the target and resolve the skill.
5. Apply damage, status, resource, and defeat effects.
6. Record enemy defeat/consumption and its associated progression/reward consequences.

The AI must not choose Companion Guard as an action. Probability tiers govern skill effect success, not random skill selection.

### Forced targeting and action suppression
- **Entice:** Affected enemy attacks members of its own side until it dies; if no other targets are present, it attacks itself.
- **Enthrall:** Affected enemy attacks its allies until it dies; if no other targets are alive, it kills itself.
- **Bluff:** WIP-only; removed from the active Gambler class ability catalogue.
- **Subsume:** Prevents the latched enemy's action during each of its affected Enemy phases.

Entice and Enthrall are target-bound until death; do not apply an invented fixed duration.

## Spellbook Conditions

READ activates the acquired Condition on the Player while retaining it in Gameplay State's acquired Condition collection. Defined durations decrement in their specified context; expiry removes the Condition so it can be acquired again. Burned tracks its 3 exploration steps and 3 combat turns independently. Confused remains dormant after field acquisition, activates at the start of the next non-Talk combat encounter, and lasts 2 combat turns. If READ occurs during combat, it activates immediately for its 2-turn duration. Temperance restores 1 MP and advances the randomized encounter movement threshold twice as fast on each of 4 successful movement steps; it expires after the fourth step or immediately when an encounter begins while active.

Dosa's sidebar tab is **MYSTIC ARTS**. The balance wheel presents Embalm, Osmose, and Purify left-to-right. Fuse Tarots is available from the shared Inventory interface to all Player classes and retains the equal 50/50 Lucky Tarot result. Dog's separate **DOG'S DISCIPLINE** tab presents the balance-colored wolf silhouette, the live Hibernation recovery display, and the Form 5 Transfer interface. Brace is in Dog's Combat Action list. Dog's combat turn menu presents Gnash, Swipe, and Embody as commanded actions. Transfer remains in Dog's Discipline; Fuse Tarots is a shared Inventory function and is not part of Dog's tab or Mystic Arts.

- **Burned:** 1 damage per successful exploration step for 3 steps and 1 damage at round end for 3 combat turns.
- **Befuddled:** rejects Player Class Ability actions for 2 turns.
- **Confused:** Medium Chance (40%) to redirect a Player attack to a living friendly Yōma during combat for 2 turns. Field acquisition waits dormant until the next combat encounter; READ during combat activates it immediately.
- **Stalwart:** reduces incoming Player damage by 1 for 3 turns.
- **Frenzied:** doubles Player outgoing and incoming damage for 3 turns.
- **Dissonance:** each Yōma Companion has a 20% chance on its Companion turn to strike the Player for 1 damage; lasts 2 turns.
- **Temperance:** restores 1 Player MP and advances the randomized encounter movement threshold twice as fast on each of 4 successful movement steps; the first encounter ends the effect immediately.
- **Curse Word:** directs ordinary enemy targeting to the Player and halves incoming damage for 2 turns.
- **Silenced:** rejects Spell and Discipline Skill actions for 2 turns.

Dog's equipped Condition uses the same effect handlers and remaining duration as a Player-acquired Condition, but contributes only while Dog is present.

## Round-end and duration handling

Round-end effects are processed by the turn/round authority. Each effect must use its own specified timing:
- Burn damage-over-time: 2 turns for Dosa Burn; Spellbook Burned Condition has its own distinct 3-turn combat effect.
- Shield: 1-turn healing and 2-turn incoming damage reduction.
- Guard: expires at round end after its following enemy-turn protection.
- Adrenaline: Mercenary-only Combat Stim; normal use prepares for one Player turn, then grants +1 Class Ability damage for 1 Player turn. Costs 0 MP and has a 2-turn cooldown. Red rifle makes it instant, overrides cooldown, and applies its ammunition-bound stacking effect.
- Adrenaline: normally costs 0 MP and takes one Player turn to prepare; its subsequent cast requires no Bullet Arts ammunition and grants +1 Class Ability damage for 1 Player turn. It has a 2-turn cooldown. Red rifle makes it instant-cast, overrides cooldown, spends one round per cast, and stacks +1 damage per cast up to 4× while rounds remain. Only the red-rifle effect ends at zero bullets.
- Embolden: +1 damage for friendly Companions during their next turn.
- Inspired: +1 MP per turn and +1 damage for the same 2 turns.
- Coin Toss: Heads/Tails result lasts 2 turns during ordinary manual use. Whenever Gambler actually takes positive damage, whether or not Take Cover was active, CORE automatically applies Tails' secondary escape effect without a cast or extra Player action and puts the normal Coin Toss skill on a 1-turn cooldown. The cooldown blocks Coin Toss on the next Player turn.
- 12 Chambers Devil: +1 outgoing damage and 1 self-damage after each Player action for 2 turns.
- 12 Chambers Judgement: 1 immediate damage to all enemies, then 1 damage to each marked enemy after each Player action for 3 turns.
- 12 Chambers Empress / Tower / Fool: use their defined 1-turn / 2-turn / 1-turn effects.
- Mark: 2-turn cooldown and 2-turn duration; its +1 damage bonus applies to Charm Yōma and Companions.
- Entice/Enthrall: persist until target death.
- Subsume: duration decrements on the affected enemy's Enemy-phase turns, not at generic round end.
- Spellbook Conditions follow the dedicated rules above. Other effects must follow their individual Player, Yōma, or Charm Yōma rule; do not assign a default duration.

## Combat invariants

- Each action consumes at most one actor action/slot; a result must not complete the same turn twice.
- Hierophant may grant one immediate additional Player action without advancing to the Companion phase; the next completed Player action resumes normal sequencing.
- Player Guard consumes the Player action. Dog, Hound, or friendly Charm Yōma Guard consumes only that actor's own Companion slot.
- Companion Guard is selected by the Player during the acting Companion's turn, never AI-chosen.
- Every incoming hit is independently subject to applicable per-hit effects.
- A multi-hit action resolves its hits separately; do not collapse them if a rule depends on hit count.
- Class Ability damage receives MIGHT; Discipline Ability damage receives SOUL; Player Spell damage receives WIT; Companion attacks and skills receive HUMANITY. The additive contribution is applied once per hit/tick before existing outgoing modifiers.
- An ability that deliberately creates or consumes an enemy as a corpse forfeits that enemy's normal combat loot. Ability-specific rewards remain separate.
- Do not invent missing costs, target rules, probabilities, cooldowns, duration, damage bases, or resource payers.

## Authority boundaries and unfinished integration

- Gameplay State Authority owns persistent resources and progression.
- Battle Authority owns encounter participants, temporary vitals, and conditions.
- Turn Authority owns phase and action sequencing.
- Player action executors apply their effects but must not duplicate turn advancement.
- Skill Pool and Skill Ledger describe skills; they do not execute them.
- The Player, Yōma, and Charm Yōma dossiers are the design reference for gameplay behavior.
- A defined ability is not considered implemented until its runtime validation, execution, cost, effects, and turn behavior are connected and verified.

## Future Companion recovery — planned

The intended replacement for automatic post-combat recovery is a special recovery room placed on the world map. This is a future design direction, not an implemented feature. The room's placement, access, identity, and recovery rules remain to be designed. Until then, a defeated persistent Companion stays defeated after battle.


## Exploration Eye during combat

The exploration Eye and its cardinal-letter readout are unavailable throughout active battle phases. The Eye provides no combat targeting or hostile tracking. Battle lifecycle and combat action flow are unchanged.


### Mercenary Bullet Arts interface refresh

During the Player phase, Interface Authority draws a vector sniper-rifle side profile and four cartridge wells from the Player participant's encounter-local Bullet Arts condition. Loaded rounds appear as gold cartridges; spent/empty wells remain dark. The rifle retains the most recently fired Fire (red) or Ice (blue) state. This rendering does not change the action lifecycle or ammunition rules.


## Player Discipline construction and route audit — 2026-12-24

All Player classes use the same interface construction: Character Select selects the class, and each class-catalogued Player Discipline receives its own peer tab in the fixed sidebar. Dosa is the proof of concept: Mystic Arts and Dog's Discipline are separate tabs, with Occultism/Purification composed within Mystic Arts. Hunter's Hound status is a Companion panel; Hunt is the Player Discipline. Runtime route ownership remains separate from presentation: `COMBAT_ACTORS.js` supplies the interface-facing class/Discipline catalogue, while `PLAYER_CLASS_COMBAT_AUTHORITY.js` validates class and Discipline ownership and executable action availability.

The current source audit also flags unresolved catalogue drift: Hunter Hound is included as a `hound` Discipline group in Player Class Combat Authority despite being a Companion panel in the Player design; retired Mercenary skill definitions remain in the shared Skill Ledger/Pool; and Quickstep has a ledger effect but no executable Player Spell route. See the Player and Combat dossiers for the complete discrepancy register.


## Source discrepancies — 2026-12-24

Current CORE, Skill Execution, Skill Ledger, and Interface implement Brace's 0-MP / 1-turn / 2-turn cooldown stance, 40% reactive Swipe, and two-stage Great Hunt reward. Dog Guard, Light healing, Dark Swipe Freeze, and aggro/fatal-survival handling are retired. Cursed Pot payment remains 100 Gold per resolution.


## Defeat reward narration flow

Enemy defeat and consumption bookkeeping remains idempotent. CORE applies the established reward values and progression at the point the enemy is defeated, but queues the corresponding Event Log messages. The action-resolution boundary flushes the queue only after its killshot/action narration has been emitted. This applies to Player actions (including instant kills, elemental shots, grenades, Poach, Sedative, and Purify), Companion attacks and Devour, enemy self-defeat/friendly-fire outcomes, and round-end damage effects. For multi-enemy actions, all defeat/action narration is emitted before the reward batch. Key and Gold messages precede XP and level-up messages; Dog Subsume follow-up narration remains after the rewards. Defeat counters, reward amounts, modifiers, loot restrictions, and once-only protection are preserved.


### Audit discrepancies — outside the Tarot changes

- **Dog Brace:** Resolved and revised. Runtime now implements the 40% reactive Swipe and two-stage Great Hunt reward chances; Dog Guard, the previous Light healing/Dark Freeze effects, and the former fatal-survival/aggro behavior are removed.
- **Call / Skill Ledger:** Resolved in this pass. Call is a shared Player ability with a 3 MP base cost, no Talisman cost, and no Dosa/Purification ownership.


### Dark Gnash result aggregation

The initial Gnash and any successful Low Chance second hit are recorded together in a newly composed result object. Skill Execution results remain immutable; CORE does not assign to the `targets` property. The second hit uses normal damage without a second HP cost.


### Soul Etcher Homunculus Arts runtime
- Crystallize, Process, and Prime / Detonate are registered Discipline abilities routed through Player Class Combat validation and CORE execution; CORE and Skill Execution Authority apply the Primed Companion damage / death effects across direct and skill-based damage paths. Skill Pool supplies canonical IDs; Skill Ledger records their declarative rules.
- Crystallize costs 2 MP. Its application window lasts two rounds measured by returns to Player control: it remains active at the first return and expires at the second return. During the window, every successful Player Shoot and automated Perfect Clone Shoot hit generates a Player Crystal Facet and adds one Enemy Crystal Stack to the struck living enemy, each capped at three; generation is guaranteed while active. Outside the window, successful Shoot hits have a Low Chance (20%) to generate a facet and apply an Enemy Crystal Stack. Enemy Crystal Stacks and their accumulated Stun buildup expire two turns after their latest application. During active Crystallize, every successful hit adds 10 percentage points to that enemy's cumulative Stun chance; the chance is rolled on each hit and resets after a successful Stun.
- Each successful Soul Etcher Shoot or automated Perfect Clone Shoot hit is the only source of Player Crystal Facets. Three filled facets make the next Shoot deal triple damage; that shot clears all enemy Crystal Stacks, accumulated Stun chances, and Player facets, closes Crystallize, and starts its one-Player-turn cooldown. If the second Player return ends the two-round window before capacity, the same clearing and cooldown occur without the triple-damage shot. Detonate consumes the Player facets still active at resolution.
- Process validates a selected living enemy with three stacks, sets it to 0 HP, consumes its Crystal condition, records the enemy defeat, and restores 3 HP to Soul Etcher and each living Companion. Defined maximum HP values are respected.
- Point checks for a selected enemy with three Enemy Crystal Stacks before its normal Companion attack. The interaction clears the Player's accumulated Crystal Facets but preserves the enemy's Crystal Stacks. It then checks living Companions in slot order, skips Perfect Clones, forces the next flesh clone's next evolution stage, or immediately kills the first non-flesh Companion without an evolution bonus. If both living slots contain Perfect Clones, the Player instead recovers 1 HP. The subsequent Point attack uses the post-interaction living Companion roster; if the interaction kills the only non-flesh Companion, Point does not count that defeated Companion as an attacker.
- Prime costs 2 MP and does not consume the Player action. It arms all living Companions to retain their normal actions and deal +1 damage on their next Companion turn only. A Primed Companion killed before Detonate deals 1 damage to its attacker. At the start of the next Player turn after the Primed Companion phase, the same Discipline control becomes Detonate. Detonate requires at least one Player Crystal Facet, targets all living enemies, and deals Player facets consumed + surviving Primed Companions damage to each enemy. It consumes all remaining Player facets; only Companions that survived their Primed turn without dying while Primed count; a Companion that died while Primed is excluded even if restored before Detonate. Each eligible Companion independently rolls 20% survival, then each survivor independently rolls 75% bonding into Perfect Clone.
- The Discipline tab renders the three crystal facets and the two shared broken-circle / black-hand controls. No separate combat authority or Companion-slot system is introduced.

### Soul Etcher Body Horror runtime
- CORE resolves Split Off at Player-turn start after its cooldown expires. With at least 2 Player HP, it sheds 1 HP and creates Pound of Flesh in a free Companion slot; if both slots are occupied, it force-evolves the next eligible flesh clone in slot order by one stage. The passive HP loss is mirrored to Player vitals and the Heart display. No clone growth or action is resolved at Player-turn start.
- Turn Authority includes Soul Etcher clone participants in Companion-phase scheduling and allows the scheduled Companion phase to complete when its active actor is defeated or removed by its own action. On its own Companion turn, Pound of Flesh first makes its 40% Substantiate survival check; if it survives, it immediately makes a 75% High Chance Wild Growth attempt. A failed Wild Growth leaves it at 1 HP with no attack action. Organelle makes one 75% High Chance Perfect Clone evolution attempt on its next scheduled Companion turn after becoming an Organelle, regardless of HP gained; evolution takes priority over Absorb for that turn. If evolution fails, normal Organelle behavior resumes on later turns; otherwise it may automatically Absorb. Perfect Clone first rolls 20% destabilization on its own Companion turn and is immediately removed on success; if it survives, it makes a 75% automatic Shoot roll. Each clone takes at most one turn action/attempt.
- Point's fallback Organelle is created during Point, strikes for half current Player HP after cost, and is present in the Companion roster for the Companion phase immediately after the Player turn. It follows normal Organelle behavior from that phase onward; its first round does not consume its expiry duration.
- The two Body Horror growth slots mirror actual Companion slots and show custom SVG stage glyphs, live HP fill gauges, current HP, Organelle growth progress, and Perfect Clone Genetic Hardening. The Heart SVG fill tracks current Player HP and is disabled/greyed when no living clones exist.
- Source-level syntax and targeted action-path checks passed. Browser rendering, pointer interaction, and live combat remain untested.


### Character Select presentation boundary
Character Select presents the chosen class's complete Discipline loadout and starting-stat profile; the Player selects a class, not an individual Discipline. Soul Etcher's Homunculus Arts summary includes the crystal / Crystallize / Process / Point / Prime-Detonate systems. Tarot Invocation is WIP-only and does not enter the active turn/action flow. The viewport-fitted Character Select layout has no internal vertical scrolling and anchors Return to Main Menu bottom-left and Continue to Map Select bottom-right. This interface change does not alter Player / Companion / Enemy phase order, action scheduling, or the Homunculus Arts round windows.

## Duration resolution boundaries

Duration countdowns are attached to the relevant phase boundary rather than treated as one generic round-end operation. At Player-phase entry, CORE advances positive timed Player effects measured in Player rounds/returns. At Player-turn completion, Turn Authority invokes CORE's Player turn-end resolver for negative Player conditions. Negative conditions on Yōma advance on the Yōma turn / round-resolution path. Utility effects such as hostile Split Off advance after the affected copy completes its own turn. Cooldowns and damage-over-time effects retain their separately defined triggers.

The Player turn-end hook is part of Turn Authority **1.3.7**; CORE_ENTRY **1.9.127** consumes it; Skill Ledger **1.0.41** declares each effect's duration unit. Dog's Subsume restraint is Player-return timed, while the target latch is Yōma-turn timed. Enemy Crystal Stacks retain their separate two-turn expiry, and Crystallize expires on the second return to Player control, before that Player turn's action.


### Press Turn participant-action consumption — Turn Authority 1.3.15

Every action that advances a participant's turn consumes exactly one full icon from the shared pool for that participant's side. Player and Companion actions consume Party icons; Enemy actions consume Enemy icons. Scheduled actions that are skipped or interrupted still consume their full icon when their turn is advanced. Turn Authority publishes the updated pool snapshot immediately after each consumption, allowing the Interface to render the depleted icon at once. No half-icon or partial attenuation behavior is active in this interim implementation.


## Press Turn action-resolution boundary

A Press Turn icon is spent by its participant's resolved action, not by phase or round progression. Player Combat Authority reserves one Party icon when a validated Player action begins, before hit, miss, dodge, or other outcome resolution. Turn Authority publishes the changed pool immediately; the subsequent action-completion call advances the phase without charging a second icon. Actions that resolve without consuming the Player turn refund the reservation. Direct Player command routes that complete through Turn Authority retain one fallback charge at action completion. Companion and Enemy icons are consumed by their individual action handlers; phase transitions do not independently spend icons.

## Press Turn action-start consumption — Turn Authority 1.3.17

A Press Turn icon is consumed at the beginning of the participant's action, not by turn or phase progression. A validated Player action consumes one Party icon before hit, miss, dodge, or other action outcomes are resolved. A Companion consumes one Party icon when its individual action handler begins that action. An Enemy consumes one Enemy icon when its individual action handler begins that action. One action consumes one icon regardless of the number of targets affected. Turn Authority publishes the changed pool immediately after consumption, and the Interface renders the updated spent glyphs from that snapshot without waiting for phase progression. Turn progression does not independently consume an icon for an action that has already been charged. An action cannot resolve when its side has no remaining icon. Missing or defeated participants do not consume an icon because they have no action. Outcome penalties and additional consumption for miss, dodge, block, null, absorb, or reflect are not defined by this rule.


## Actor-registered Press Turn glyphs — architecture direction

Turn Authority's Party and Enemy Press Turn state must carry an explicit actor ID association for every glyph, including spent and bonus glyphs. The actor association is stable for the lifetime of that glyph and must be preserved by state snapshots and persistence. A glyph must never be assigned to an actor by display position or by reconstructing ownership from the pool's aggregate counts.

Battle Authority remains the source of participant identity, current vitals, conditions, and active / removed / defeated state. Turn Authority remains the source of action sequencing, active actor identity, and per-glyph action registration / consumption. CORE coordinates actor execution and publishes the actor currently executing so the active highlight follows the actual participant through sequential Companion and Enemy actions. Interface remains presentation-only and reads the published Turn and Battle snapshots.

When a participant is dead or removed from the active Battle registry, that participant's glyph is removed from presentation and must not remain as an orphaned action. An action's glyph remains associated with its actor when spent. Bonus action registration must identify the actor receiving the additional action rather than create an unowned side-level glyph.

Actor-state presentation rules:

- Active actor: faint feathery beige outline.
- Wounded: slow flashing feathery beige outline at HP **50% or less of maximum HP**; no separate Wounded condition flag is required.
- Ailment: slow yellow pulse replacing the usual side color.
- Otherwise: normal side color (Party blue / Enemy red).

These are visual states only and cannot grant, remove, or consume actions, change eligibility, or affect combat outcomes. Existing phase gating, action-start consumption, registration ordering, and hidden-outside-combat behavior remain intact.

This section records the required architecture and behavior; runtime changes and tests are not yet complete.


### Press Turn ailment classification
- Yellow glyph pulse applies to damage-over-time conditions (Burn, generic damage-over-time, Lantern Burn, Grenade Burn, and Phosphorous Burn) and disabling conditions (Freeze, Mercenary Freeze/Stasis, Roar Stagger, Soul Etcher Stun, Stagger, Concussed, Sedative, Abilities Sealed, and Subsume Latched).
- The classification affects glyph presentation only; it does not add, remove, or modify the underlying condition.


## Actor-registered Press Turn execution — runtime implementation

- Turn Authority **1.3.21** owns actor-linked glyph records and the active actor ID. Party and Enemy pools register each living participant by stable Battle participant ID. A consumed glyph is associated with the actor whose action consumed it; bonus glyphs are registered to the actor receiving the extra action.
- CORE_ENTRY **1.9.175** sets the executing Companion / Enemy as active before its scheduled action. Actor-only state publications refresh the Interface but do not replay phase-transition presentation; the presentation key is phase + round.
- Interface Authority **1.27.14** derives wounded from HP ≤50% max HP and ailment from DoT / disabling conditions, suppresses glyphs for dead, inactive, ineligible, or removed participants, and renders active / wounded beige outlines independently from glyph fill animations. Actor state remains owned by Battle; Turn owns sequencing and glyph association; Interface only renders.


## Current runtime versions
Battle Authority **1.1.5** · Turn Authority **1.3.25** · Player Combat Authority **1.2.2** · Gameplay State Authority **1.5.18** · CORE_ENTRY **1.9.218** · Interface Authority **1.27.32**.

The Battle/Turn Node suite covers actor-linked glyph consumption, action sequencing, the dedicated loss/results state, restoration, and centralized terminal resolution. GitHub Actions run **52909929130** passed all model Node regression suites and all six Chromium IndexedDB integration suites, including Battle and Interact UI/UX. Live in-game visual verification remains outstanding.

- Interface Authority **1.27.14** treats active DoT metadata and the full disabling-condition set as yellow-pulse ailments; zero-duration conditions do not pulse.


## Manually commanded Companion targeting — implementation

Interface Authority **1.27.26** applies the shared targeting interaction to Player, Dog, and Hunter Hound turns. Automatic Companion actors remain excluded. Combat Commands use target-first selection: clicking an eligible enemy opens the active Companion's contextual command list. Companion Discipline skills are classified from Skill Ledger metadata and remain available before target selection; selecting a target-requiring Discipline opens the same shared targeting layer. Untargeted Discipline skills execute directly.

Dog and Hound target IDs are carried through their existing command routes into CORE execution. Hound's target-requiring Eat receives the selected enemy rather than silently choosing the first living enemy; Dog's selected target is passed to Skill Execution. Existing all-enemy and untargeted skill behavior is retained. Pending targeting is bound to the active manually commanded actor and is cancelled when that actor changes; automatic Companion turns cannot enter either manual selection flow.

CORE_ENTRY **1.9.198** implements explicit Dog/Hound target forwarding. Skill Ledger **1.0.51** remains the classification and target-rule source. Source-level syntax and live pointer/combat interaction verification remain required.


## Explicit combat action state machine — Turn Authority 1.3.24

Combat retains its broad round order — Player, Companion, Enemy, then Round End — but each actor now advances through a separate action-stage state machine. Broad phase ownership and per-action sequencing are distinct dimensions; the action stage does not replace the existing phase or Press Turn model.

The ordered stages are:

1. **Turn Prompt** — identify the actor whose turn or scheduled action is opening.
2. **Action Selection** — wait for that actor's chosen command, or select the scheduled automatic Companion / Enemy action.
3. **Action Declaration** — present the actor and action name onscreen before any action effects execute.
4. **Action Execution** — execute the selected action and consume its Press Turn at the execution boundary.
5. **Action Resolution** — publish the completed result before the next actor prompt or phase transition.

The same sequence applies to the Player, every manually commanded Companion, every automatic Companion action, and every Enemy action. Defensive actions are included: Guard, Brace, Take Cover, Shield, Reflex, and equivalent actions are declared just like attacks and skills. The declaration is supplied by the shared Turn Authority boundary; individual skills do not need custom announcement code.

An actor prompt is presented before a Companion or Enemy action is selected or automatically dispatched. The Player's phase transition serves as the Player turn prompt; bonus Player actions receive a fresh prompt as well. The Interface Authority renders the prompt and declaration overlays, while Turn Authority owns the current stage, active actor, and declared-action metadata.

Status ticks, passive effects, round-end processing, and actions prevented by a disabling condition are not deliberate actions and do not receive action declarations. A skipped scheduled action still follows the existing Press Turn consumption rules. Talk encounters retain their separate Player offering flow.

The declaration is a real execution gate: the action executor is not called until the declaration presentation completes. This creates a consistent pause between actors and prevents an action from resolving before its actor/action announcement. Press Turn consumption for deliberate Player, Companion, and Enemy actions occurs after declaration and immediately as execution begins. Target validation, target-selection ownership, action executors, bonus-action registration, defeat/reward narration, and battle-ending interruption remain with their existing authorities.

The stage is transient runtime state rather than a resumable in-flight operation. Restoring a saved active turn returns it to Turn Prompt so the actor can be presented again; an interrupted declaration or executor is never resumed from the middle of an action.


## Terminal encounter resolution and loss results

CORE is the single owner of encounter outcome resolution. Turn Authority reconciles Press Turn participants but does not finish a battle merely because the last Enemy participant was removed. CORE waits for enemy death processing and pending reward transactions to drain, then applies terminal durability/expiry effects and resolves the outcome exactly once.

Defeat is represented as a dedicated Turn Authority terminal phase, `loss`, with the `results` stage. It clears the active actor, action, and Press Turn pools and cannot advance back into the ordinary Player / Companion / Enemy loop. The Battle Authority's ended result remains available while the result screen is shown.

Enemy rewards are applied to authoritative gameplay state as enemies are defeated, but individual XP, Gold, and loot reward messages are not reported during combat. CORE captures the pre-encounter inventory, Gold, and Player progression baseline, then builds one consolidated reward record after death processing and pending reward transactions have drained.

Victory opens the Combat Results screen before returning to exploration. It reports encounter XP, Gold, level progression, and acquired loot. The battle-map context remains in place until the Player chooses Continue; that action restores the saved exploration map and position, releases the movement lock, clears combat targeting and actor commands, resets the interaction button to Inspect, and permits the existing post-victory Stalker follow-up check.

Loss opens the Run Results screen. It reports the session-wide runtime counters and chronicle, Player progression and resources, Dog state, equipment, the cumulative session loot-acquisition ledger (including chest, enemy, Obelisk, and merchant acquisitions), and loot currently held in inventory, in addition to the final encounter's reward totals. The Player may return to the world, retry the encounter from its original pre-encounter snapshot, or return to the Main Menu. All temporary Soul Etcher clone participants are removed before the Battle Authority is finished; they cannot remain in a Companion slot or retain a command menu after the encounter. Terminal handling clears the active Companion turn and Interface command selection for every outcome.

The world restore retains its battle context until the exploration world has been rebound and movement has been successfully unlocked. If there was no map replacement context, the terminal return still releases the movement lock for scripted encounters that stayed on the current map.
