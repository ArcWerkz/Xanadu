[Stalker forms, room progression, and encounter behavior are specified in the canonical Stalker dossier](Stalker.md). The dossier separates the implemented Room Ambush and Mimic Chest forms from the specified-but-unimplemented Footsteps / Bakaneko form.\n\n## Enemy defeat and model persistence — implementation

- CORE_ENTRY **1.9.192** removes each defeated hostile participant from Battle Authority after capturing its defeat/reward data. Kill counters and resource rewards are applied once; duplicate defeat reports remain idempotent. Round-end damage-over-time cleanup no longer attempts to update a participant after its defeat handler has removed it.
- Yōma Battle Adapter **1.3.5** reconciles the adapter registry and actual Yōma Instance Authority scene records against every Battle snapshot. Missing or defeated enemies are despawned by exact encounter/participant instance ID; surviving enemy models are retained. An already-active encounter is also reconciled when the adapter starts.
- Enemy defeat/reward log transactions are paced sequentially with a **120 ms per-enemy gap**. The existing Turn phase-entry gate holds phase progression until queued death processing finishes; Companion and Enemy actor loops wait before advancing to the next actor. Battle resolution is deferred until the queue is empty.
- Battle Authority remains **1.1.5**; Turn Authority remains **1.3.22**. No persistence schema change.

## Battle actor registration and phase presentation — implementation

Implemented on this branch:

- Battle Authority **1.1.5** normalizes every registered participant with actorFamily, controlMode, slot, active, eligibleToAct, and ownerId, while retaining sourceAuthority as the owning-authority reference. Defaults classify Player, player-commanded Dog/Hound, automatic Companions, summoned Charm Yōma, hostile Yōma, and Talkers without moving their stats, skills, or effects. Registration order is assigned once and remains immutable; slot may be null where a Companion's slot is resolved by existing runtime slot allocation.
- Turn Authority **1.3.21** applies the registration's active / eligible flags when selecting living turn participants. Its transient phase-entry gate defers phase-opening callbacks, including round-end callbacks, until CORE releases the committed phase. The gate is excluded from persistence snapshots and is cancelled on reset, shutdown, or restoration.
- CORE_ENTRY **1.9.175** keeps Press Turn snapshot publication immediate, detects actual phase changes separately from ordinary Turn state publications, presents the transition, then runs phase-opening effects and releases queued actor callbacks. Command input is rejected while the presentation is active.
- Interface Authority **1.27.14** presents the existing Player, Companion, Enemy, and Round End text in its existing centered layout without a dim full-screen background or backdrop blur. The overlay is transparent, non-obstructive, and transient; reduced-motion preference removes the timed hold. It does not alter Press Turn glyph state or gameplay.
- The composite Battle persistence adapter accepts the immediately preceding compatible Battle / Turn owner versions (**1.1.4 / 1.1.3 / 1.3.19**) and normalizes their participant records during validation. Restore resets checkpoint phase tracking and Turn restore cancels any in-flight transient gate. No blob schema change is introduced.

The Party / Enemy Press Turn pools, icon consumption at the beginning of each actor action, sequential Companion order, and hidden-outside-combat diamond-glyph display remain unchanged. Live in-game visual verification remains outstanding.


## Battle phase transitions, actor registration, and Press Turn authority — architecture direction

The Battle / Turn / Interface boundary is being clarified before runtime changes.

- **Battle Authority** remains the owner of the active encounter and its registered participants, participant identity, encounter membership, participant log, and battle-local participant state. Hostile continues to own hostile-world entities and encounter initiation; Gameplay continues to own persistent Player and Companion progression/resources.
- **Turn Authority** remains the sole owner of phase, round, active actor selection, action availability, and Party / Enemy Press Turn pools. Press Turn icons are charged when an individual participant action begins, not merely because a phase advances. One action consumes one icon regardless of target count; the existing consumption and spent-glyph rules remain unchanged.
- **Actor registration** must provide a consistent Battle-facing identity and participation record for every actor that can enter the encounter: Player, special commanded Companions, automatic Companion-turn actors, summoned Charm Yōma, and hostile Yōma. The registration contract must make identity, side, ordering/slot, control mode, eligibility, and the authoritative owner/reference discoverable. It must not move actor stats, skills, effects, or persistent progression out of their existing owners. Exact field names and migration are subject to the source audit; this section does not authorize a duplicate actor-state store.
- **Phase transition presentation** is a transient presentation gate between committed Battle phases. Turn Authority commits the destination phase and its Press Turn state first. CORE then holds phase-opening actor execution and player input until the transition presentation reports completion. The presentation gate cannot advance/rewind phases, grant/spend icons, select actors, or resolve actions.
- Transition presentation state is not Battle participant state and is not part of the Battle / Turn persistence payload. Restoring a committed phase must not replay phase callbacks or leave the encounter permanently gated; restore/re-entry behavior must be handled explicitly by the implementation.
- Existing battle-intro, ambush, boss-entry, victory, defeat, escape, and chained-encounter presentations remain distinct lifecycle events. Phase transitions must not replace or silently suppress those effects.

This is an architecture direction for the next implementation pass, not a claim that the registration contract or transition gate is already implemented. The existing combat rules and action costs remain authoritative unless separately changed.


## Exploration deceptive-object interaction boundary

The Eye acquisition ring and deceptive-object actions are exploration-only. The Eye remains unavailable during active battle and Talk phases; DISARM, LOCKPICK, EXTINGUISH, DEMOLISH, and DISPEL do not create combat actions or alter battle targeting, turn order, or combat resolution.


## Exploration interaction boundary — design extension

The Eye acquisition ring and deceptive-object interactions are exploration-only. The Eye remains unavailable during active battle and Talk phases; DISARM, LOCKPICK, EXTINGUISH, DEMOLISH, and DISPEL are not combat actions. Combat targeting, turn order, and battle action flow are unchanged.


## Accessory inscription combat effects

Equipped accessories resolve their generated inscription only while its suffix condition is active. Player-family inscriptions: Only restores 1 Player HP at the start of each Player turn; Eternally reduces incoming Player damage by 1 per hit; Madly adds 2 Player damage. Companion-family inscriptions: Remembrance adds 1 Companion damage and subtracts 1 Player damage; Dream adds 2 Companion damage and 1 Player damage; Hope restores 1 HP to each living Companion at the start of its turn and reduces Player MP costs by 1. Suffixes govern activation: Yours is at or below 50% Player HP; For You means all Companions are dead or desummoned; With You means combat rounds 1–2; Of The Day means strictly below 50% Player HP; For A Time means the Player turn immediately after a Companion kill; For Now means a Companion is exactly at 50% HP. Multiple active matching inscriptions stack. Unequipping removes the effect immediately.

## Hunter Mark and Shot Correction

Mark is a Hunter class ability with a 2-turn duration and 2-turn cooldown. While Mark is active, Charm Yōma and Companions deal +1 damage to the marked enemy. Shot Correction is a separate temporary Hunter class ability available only during that Mark window. The Hunter selects the marked enemy and spends the Player action concentrating; the shot then resolves automatically at the start of Hound's next Companion turn, before Hound acts. It uses Shoot's 1 base damage and MIGHT contribution, receives Mark's +1 Companion bonus, and adds +1 Shot Correction damage. The ordinary Shoot action remains unchanged.

## Mercenary Bullet Arts and Combat Stim

Mercenary's baseline Player Combat actions are Shoot and shared Guard. Fire Shot and Ice Shot become available only after at least one Bullet has been crafted; each consumes one round and replaces normal Shoot while rounds remain. Two consecutive successful shots of the same element load its conditional Grenade; four matching shots fully charge it. Incendiary Grenade deals 3 immediate damage plus 1 damage per turn for 2 turns. Stasis Grenade deals 4 immediate damage plus 1 MP drain per turn for 3 turns. Full charge doubles grenade damage. Grenade launch is free, affects all living enemies, clears all remaining ammunition, and makes Craft Bullet unavailable for the next 2 Player turns. Craft Bullet consumes the Player turn, crafts one round with a 40% chance to craft two, and is unavailable at capacity or during the post-grenade lockout. Fire Shot deals 2 damage and has a 75% chance to apply 1 Burn damage per turn for 2 turns. Ice Shot deals 1 damage and has a 40% chance to Freeze for 2 turns, causing the target to lose its actions. Combat Stim contains Adrenaline (0 MP; normally takes one Player turn to prepare; the normal cast requires no ammunition, grants +1 Class Ability damage for 1 Player turn, and has a 2-turn cooldown; red rifle makes it instant-cast, overrides cooldown, consumes one round per cast, and stacks +1 damage per cast up to 4× while rounds remain; red-rifle effect ends at zero bullets) and Sedative (0 MP; usable at any ammunition count; Low/Medium/High success chance of 20%/40%/75% based on current bullet count; a miss forfeits the next Player turn unless the rifle is blue; blue-rifle use consumes 1 available bullet and removes the miss penalty; Bosses and Stalkers excluded); both appear only in the Combat Stim Discipline tab. Bullet Arts contains only its rifle/bullet presentation and Craft Bullet command in its Discipline tab; the rifle and receptacle graphics never appear in Player Combat actions.

# Combat Authority and Rules

### Dog combat integration

Brace costs 0 MP, has a 2-turn cooldown and 1-turn duration. Each positive damage instance Dog takes while active has a 40% chance to trigger a free Swipe if he survives. If that reactive Swipe deals damage, it has a 75% chance to trigger Great Hunt, followed by a separate 75% chance to find a Mirror charge under Light dominance or a Lantern charge under Dark dominance. The charge is added at the start of the next Player turn; neutral balance gives no reward. The former Light healing and Dark Freeze effects are removed. Brace does not redirect aggro, reduce damage, or prevent fatal damage; fatal damage enters Hibernate at 0 HP. During combat, Dog cannot attack and recovers 25% MAX HP per Dog turn; reaching 50% MAX HP immediately revives him and triggers a free Swipe. If battle ends first, he recovers 1 HP per successful world movement step and revives at 50% MAX HP without an automatic action.


## Purpose and authority

This document defines the shared combat model and authority boundaries. The Player dossier is the canonical detailed catalogue for Player class abilities, discipline abilities, and Spellbook Spells. The Yōma dossier defines hostile Yōma and Hunter's Hound. The Charm Yōma dossier defines stored/summoned friendly Yōma.

| Authority | Responsibility |
|---|---|
| `TURN_AUTHORITY` | Player, Companion, Enemy, and round sequencing. |
| `PLAYER_COMBAT_AUTHORITY` | Player-turn gate, action handoff, and Player action completion. |
| `PLAYER_ACTION_PIPELINE` | Player action validation and routing. |
| `PLAYER_ACTION_VALIDATOR` | Action type, source, class/discipline access, and learned-skill eligibility. |
| `PLAYER_ACTION_RESOLVER` | Dispatches a validated action to its registered executor. |
| `PLAYER_CLASS_COMBAT_AUTHORITY` | Current Player class and its discipline eligibility. |
| `Dosa_COMBAT_AUTHORITY` / `Dosa_SKILL_EXECUTOR` | Dosa class action validation and execution. |
| `COMBAT_AUTHORITY` / `COMBAT_ACTORS` | Combat actor identities, skill access, and actor setup. |
| `SKILL_EXECUTION_AUTHORITY` | Executable Yōma/Companion skill effects. |
| `BATTLE_AUTHORITY` | Temporary encounter participants, vitals, conditions, and battle state. |
| `GAME_STATE_AUTHORITY` | Persistent Player/Dog/Hound resources, inventory, acquired skills, and progression. |
| `COMBAT_TARGET_VALIDATOR` | Structural validation of requested combat targets. |
| `SKILL_POOL` | Skill identity and classification catalogue. |
| `SKILL_LEDGER` | Declarative skill costs, targets, effects, durations, and restrictions. |

A catalogue entry is not evidence of runtime execution. An action is available only when its eligibility validation and execution handler are both connected. The Player dossier distinguishes defined gameplay behavior from implementation status.

## Defeat, healing, and retry

A combat participant whose HP reaches 0 is defeated unless a specific Companion recovery rule applies. Hunter's Hound at 0 HP changes to human form, where Eat can restore Hound HP. Brace costs 0 MP, has a 2-turn cooldown and 1-turn duration. Its reactive Swipe and delayed Great Hunt reward do not alter incoming targeting or damage. Fatal damage enters Hibernate at 0 HP. During combat, Dog cannot attack and recovers 25% MAX HP per Dog turn; reaching 50% MAX HP immediately revives him and triggers a free Swipe. If battle ends first, he recovers 1 HP per successful world movement step and revives at 50% MAX HP without an automatic action. Dog cannot be fed while at 0 HP. Summoned Charm Yōma and hostile Yōma retain their normal defeat rules.

When the Player's battle ends in defeat, the interface displays a red skull and **YOU DIED**, with **Retry** and **Return to Main Menu**. Retry restores the encounter's original opening participant snapshot, including the Player's starting vitals and battle conditions, and returns to round 1 in the Player phase. **Return to Main Menu** opens a **Yes / No** confirmation. No leaves the defeated session unchanged. Yes resets the complete gameplay session to its initial state, including Player identity/class selection, progression, resources, inventory, equipment, conditions, and session counters; it also resets battle-local state, encounter counters, and triggered map manifestations, and restores the authored starting world position and facing. The interface calls `window.refresh()` when the host provides it, otherwise it reloads the page, returning to the Main Menu rather than resuming the same run.

During an active run, the header **OPTIONS** button opens a direct-entry dropdown. **RESET RUN** also requires Yes / No confirmation. Yes clears the active battle and run-local state, resets Gameplay State and encounter/manifestation/Charm/ability state, and returns the Player to the current instance's authored starting position and facing. It does not reload the browser or return to the Main Menu. No changes nothing. Both reset routes can be invoked during combat or a Talk encounter; Battle Authority is reset before the remaining run state is restored, and the active Talk encounter/presentation is cleared.

## Action categories

| Category | Source | Distinction |
|---|---|---|
| Class Ability | Current Player class | Uses class ability rules; MIGHT inherently contributes to its damage. |
| Discipline Ability | Selected Player class's discipline catalogue | WIT and MIGHT contribute to its damage. |
| Spellbook Spell | Player | Learned Spellbook skill; WIT governs Spell damage. |
| Yōma Skill | Acting Yōma | Uses that Yōma's own skill catalogue and execution rules. |
| Item / Other | Item or action-specific | Must have an explicit execution route. |

Class abilities, discipline abilities, and Spellbook Spells are separate categories. Do not make a Spell a class ability merely because both appear in the Player's ABILITIES menu.

## Probability tiers

- Low Chance: 20%.
- Medium Chance: 40%.
- High Chance: 75%.
- Inevitable: 100%.

These probabilities determine success of a named skill effect. They do not randomly select which skill an actor uses. A skill's target, probability, and effect are separate parts of its rule.

## Player damage and stat scaling

| Stat | Contributions |
|---|---|
| WIT | +0.5 Spell damage and +0.5 Discipline damage per point; +1 MAX MP for every 2 WIT |
| SOUL | +1 MAX HP, +0.1 MAX MP, and +0.25 Companion damage per point |
| HUMANITY | +3 percentage points to ailment evasion for every 5 points; +0.01% to favorable event outcomes per point |
| MIGHT | +0.25 Class Ability damage, +0.20 Discipline damage, and +0.01% general damage reduction per point |

All four stats begin at 1. Damage additions are flat and cumulative; WIT and MIGHT both contribute to Discipline damage. WIT grants +1 MAX MP per complete 2-point increment; SOUL adds +0.1 MAX MP per point. Stat-derived MAX HP and MAX MP are separate from random per-level resource gains. The previous +0.10-per-point damage formula is superseded.

**Runtime status:** CORE_ENTRY **1.9.175**, Skill Execution Authority **1.1.11**, and Gameplay State Authority **1.5.15** now apply the documented damage contributions, stat-derived Player MAX HP / MAX MP, MIGHT damage reduction, and HUMANITY ailment evasion for the current hostile Roar stagger application. WIT Spell damage is wired but no connected Player Spellbook Spell currently deals direct damage. HUMANITY's favorable-event modifier remains pending because mutually exclusive multi-outcome redistribution is not specified.


## Player class and discipline catalogue

The canonical full descriptions and all unresolved parameters are in `Player/Player.md`.

During ordinary combat, **Inspect** reads the live encounter and describes the Player, every active party member, and every enemy. It conveys condition as fallen, near defeat, badly wounded, wounded, in good condition, or still standing; Hound in human form is identified as unable to fight normally. It then adds recognizable active effects in plain player-facing language. The report exposes no numerical values, internal status names, or technical design terminology and never consumes an action. During a Talk encounter, Inspect repeats the Talker's exact stored offering and current mood. A requested Spellbook is identified by its specific name. Inspect does not reroll the demand or change the encounter.

The Player has a standalone **Guard** ability, available independently of class. It consumes the Player action and caps incoming damage at 1 per hit during the following Enemy turn; it expires at round end. Shared Player interactions are **Inspect / Talk** and **Call / Dismiss**. Call is available when a Charm is in Player inventory, summons its stored Yōma into an empty Companion slot, and costs exactly 3 MP; it does not consume Talismans or drain additional MP. Call / Dismiss are not class abilities. Dog's Brace is a Dog Combat Action; Hibernate is automatic at 0 HP. Dog's Discipline presents Hibernation state/recovery and Form 5 Spellbook Transfer. Neither is a Player Purification action. Hibernate now supplies Dog's defined combat and post-battle recovery.

### Dosa
- **Lantern:** 3 uses per battle; deals 1 immediate damage and applies a 3-turn Burn. Each tick deals 1 plus Dog's current missing MAX HP; MIGHT scaling applies to the immediate hit and each tick.
- **Mirror:** 2 uses per battle; protects against the next incoming enemy hit against Dosa or Dog by splitting damage in half and reflecting the other half. Dog's successful hits advance reflection strength x1 → x3 → x6. Casting gains 1 Light and subtracts 1 Dark.
- **Occultism — Embalm:** Marks any living enemy for 2 turns and deals 1 damage at each round end. If any source kills the enemy during the mark, it leaves an Unstable Talisman; normal combat loot is unchanged. Embalm gains 2 Dark and subtracts 2 Light.
- **Occultism — Fuse Tarots:** Dosa-exclusive Occultism action that opens a compact two-slot interface outside battle. It opens the existing **FUSE TAROTS** interface unchanged; drag two different regular Tarots from Inventory into the fusion slots; the preview shows both possible Lucky Tarot skills at equal 50/50 odds. **FUSE** consumes both inputs and creates one Lucky Tarot containing the randomly selected skill.
- **Purification — Purify:** Costs 2 MP and 1 Mirror charge for a 20% Low Chance to instantly kill one living enemy. A miss consumes one additional Mirror charge. Gains 2 Light and subtracts 2 Dark.
- **Purification — Osmose:** Costs 1 HP and 1 MP; restores 1 Lantern and 1 Mirror charge. While Light dominates, additionally restores 2 Player HP, 1 Dog HP, and 1 Dog MP. While Dark dominates, Medium Chance (40%) deals 1 damage to a random enemy at Enemy-turn start; Dog deals 1 more damage and takes 1 less damage.
- **Transmog:** Retired from the active Dosa class catalogue; retained as a non-executable WIP concept. The Obelisk's separate NPC Transmog service is not a Dosa class ability.

### Dog commanded actions and Embody
- **Gnash** and **Swipe** use their Yōma Ledger definitions and remain Dog's innate commanded attacks.
- **Embody** is a Dog command action. It requires Light or Dark to dominate and remains active until that dominance shifts. Light restores 1 Dog HP per Dog turn and adds Player Humanity × 0.100 damage. Dark adds 1 damage and costs Dog 1 HP per Dog turn. The separate Dark-dominant Osmose bonus (Dog +1 damage / -1 incoming damage) remains active and stacks with Dark Embody.
- Dog's Spellbook **Transfer** unlocks at Form 5 and remains in Dog's Discipline. Brace is a Dog Combat Action; Hibernate is automatic and its recovery/status display is in Dog's Discipline.

### Mercenary
- **Shoot:** 0 cost; 1 damage; cannot be blocked and does not miss. Normal Shoot is hidden while Bullet Arts rounds remain; it returns when the magazine is empty.
- **Conditional Grenade:** Two consecutive successful Fire Shots load an Incendiary Grenade; two consecutive successful Ice Shots load a Stasis Grenade. Incendiary deals 3 immediate damage and 1 per turn for 2 turns. Stasis deals 4 immediate damage and drains 1 MP per turn for 3 turns. Four matching shots fully charge the grenade and double its damage. Launch costs 0 MP, affects all living enemies, empties the magazine, and locks Craft Bullet for the next 2 Player turns.
- **Combat Stim — Adrenaline:** 0 MP; normally spends one Player turn preparing, then casts without requiring or consuming ammunition for +1 Class Ability damage for 1 Player turn; 2-turn cooldown. Red rifle makes it instant, overrides cooldown, spends one round per cast, and stacks +1 damage per cast up to 4× while rounds remain. The red-rifle effect ends at zero bullets.
- **Combat Stim — Sedative:** 0 MP; Low (20%) at 1 or fewer bullets, Medium (40%) at 2, High (75%) at 3 or more. A miss forfeits the next Player turn unless the rifle is blue; blue-rifle use consumes 1 bullet and removes the miss penalty. Bosses and Stalkers are excluded.
- **Bullet Arts — Craft Bullet:** Sacrifices the Player turn; crafts 1 abstract round with a 40% chance to craft 2; maximum capacity 4; hidden at capacity.
- **Bullet Arts — Ruby / Fire Shot:** 1 Bullet; 2 damage; 75% chance to inflict 1 Burn damage per turn for 2 turns.
- **Bullet Arts — Sapphire / Ice Shot:** 1 Bullet; 1 damage; 40% chance to Freeze the target for 2 turns, causing it to lose its actions.
- Fire Shot and Ice Shot are Combat actions only while at least one round remains; each consumes one shared round and replaces normal Shoot. They are not displayed as commands in the Bullet Arts Discipline tab. At zero rounds, normal Shoot returns. The rifle display retains red/blue color based on the last elemental shot fired and is shown only in the Bullet Arts Discipline tab.

### Hunter
- **Mark:** 0 cost; 2-turn cooldown and 2-turn duration; marked enemies take +1 damage from Charm Yōma and Companions.
- **Shot Correction:** Temporary 0-cost Hunter class ability while Mark is active. Queues a shot against the marked enemy and fires at the start of Hound's next turn, before Hound acts. It uses Shoot's base damage and MIGHT, receives Mark's +1 Companion bonus, and adds +1 damage. Normal Shoot is unchanged.
- **Shoot:** 0 cost; 1 damage; cannot be blocked and does not miss.
- **Hound:** Hunter-controlled werebeast Companion occupying one fixed party slot, with 12 HP, 8 MP, and 0 GP; cannot evolve and levels like a human Player using human STATs. Hound takes a player-commanded Companion turn. Wolf form exposes Guard, Roar, and Swipe; Eat is unavailable because wolf form cannot regenerate HP. At 0 HP, Hound changes to a small human girl; human form exposes Guard and Eat, with Revert available on Hound's turn at 50% maximum HP. Eat is human-form only; it has a 75% success chance to deal 1 damage to any living enemy and leech up to 3 HP and 1 MP without consuming the target. Reverting at full HP grants +2 damage and +1 HP regeneration for 2 Hound turns. The Hunter's Hunt discipline contains Bodyguard and Assault; Poach is a Player Combat action, not a Discipline command or Hound skill. Bodyguard costs 2 Hunter MP and intercepts the next blow intended for Hunter, transferring damage to Hound. Assault costs 1 Hunter MP and deals 2 damage to Hunter's indicated target, or 3 while Mark is active. Roar and Swipe use the Yōma Ability Ledger. Poach costs 1 Hunter MP and has a Medium Chance (40%) to instantly kill a target other than a Boss or Stalker. A failed attempt forfeits the next Player turn. After a kill, Medium Chance (40%) independently grants a Hide and Low Chance (20%) independently grants a Tarot. Hides retain the source Yōma's physical size and occupy one of nine slots in the Hunt Collection; each Hide sells to the Merchant for 10 Gold. At 9/9, Poach is unavailable until a Hide is sold.

### Brawler
- **Stance discipline:** Neutral, Guard, and Killer are stance states presented in one Stance Discipline view. Neutral is the default; Grit activates Guard, Grin activates Killer, and Release returns to Neutral from Guard or Killer while clearing all ongoing conditions on the Brawler regardless of source. Release is greyed out in Neutral.
- **Neutral:** No stance damage bonus or penalty. Athletics is a Neutral-only activated Player Combat action; it consumes the Player action and lasts 2 turns. Each incoming enemy hit has a Low Chance (20%) to be completely evaded. The first non-evaded enemy hit during an Athletics activation triggers Stage 1 Counter for 2 damage. The second non-evaded enemy hit triggers a separate Counter: Stage 1 for 2 damage, with a Medium Chance (40%) to become Stage 2 for 4 damage. Each of the first two hits triggers its own Counter; later hits during that activation do not trigger another. Athletics remains active for its remaining duration. It is not automatically active at battle start.
- **Guard:** Every positive incoming hit from any source passes through a 3-point damage gate: 3 damage or less becomes 1 applied damage; damage above 3 has 3 subtracted (applied damage = total − 3). Each damaging hit that gets through the gate adds exactly 1 stage to the Counter gauge, up to 3/3; the amount of damage does not change the increment. When the gauge reaches 3/3, the full 6-damage Counter triggers automatically against the incoming enemy source (or the default living enemy if the source is not an enemy), then returns Brawler to Neutral and applies a 2-turn Guard cooldown. Guard costs 1 HP per turn to maintain. Outgoing attacks deal 1 less damage, with the penalty increasing by another 1 for each turn Guard remains active; Counter damage is exempt. Counter stages deal 2 / 4 / 6 damage. The automatic Counter removes Guard stance, Athletics, and Malice; other unrelated ongoing conditions remain. Release remains the manual stance control for returning to Neutral from Guard or Killer and clearing ongoing conditions.
- **Killer:** Brawler takes 2 additional damage from all sources and gains +0.01 outgoing damage per enemy recorded in the Status Kills tracker. A single hit reaching 5+ damage after Killer's incoming penalty is redirected to MP instead of HP and returns Brawler to Neutral.
- **Pummel — Player Action Command:** Available in every stance; stance never restricts the command. One random 0–3 damage roll per cast; 0 is a miss and causes 1 recoil damage. Costs 1 MP in Neutral, one Counter gauge charge in Guard, and no MP or charge in Killer. A hit has a 20% chance to grant an additional Player action; a hit in Killer returns Brawler to Neutral. Pummel inherits the active stance's outgoing modifier. Neutral Pummel has a 40% chance to apply Concussed, reducing the target's outgoing damage by 1 per stack; the third stack ends the effect and resets its counter. Guard Pummel establishes Malice, which gains +1 Pummel damage per Guard turn and has a 20% chance to retaliate with Pummel when struck; Malice ends on its third stack or when Guard is left. Killer Pummel has a 20% chance to prepare Controlled Breathing: the next Skill costs 0 MP, and if any hit misses its cooldown is cleared.
- **Pugilism — Stinger:** Costs 1 MP; fires four rapid jabs at random living enemies. Each jab has a 20% hit chance and a 40% chance to deal double damage when it lands. Base damage starts at 1 and increases by 1 after each successful hit; resistance is pierced.
- **Action presentation and runtime routing:** The Brawler Combat action list is Pummel, Stinger, and Athletics. Pummel is dispatched through the Player-sourced ability route; Stinger and Athletics are class-sourced combat actions validated through the dedicated Brawler combat-action registry. Grit, Release, and Grin are the executable abilities in the single Stance Discipline. Pummel replaces shared Guard for Brawler; Take Cover replaces shared Guard for Gambler; classes other than Brawler and Gambler retain shared Guard. Roundhouse, Blitz, and Wild Instinct are retired and preserved only in WIP_PLAYER_CLASSES.md. Pugilism is a combat-action grouping, not a Discipline tab; Athletics is also a combat action, not a Discipline. The Skill Ledger now separates the three Stance controls from the three Player Combat actions. The Stance Discipline displays Shield (Guard), Fist (Neutral), and Dagger (Killer) from left to right; active is white and inactive is grey. Grit, Release, and Grin appear left-to-right in that order, with Release greyed out in Neutral. Athletics is greyed out outside Neutral in the Player Combat action menu; the Stance tab reports its active duration and Counter behavior. Positive effects appear in the left column and negative effects in the right column beneath the stance displays.

### Gambler
- **Take Cover:** Executable Gambler Player Combat action replacing shared Guard. Costs 0 MP, has a 40% chance to evade the next positive incoming Player damage instance including DOT, and has a 1-turn cooldown. It is consumed on the attempt whether the evade succeeds or fails. Whenever Gambler actually takes positive damage, whether or not Take Cover was active, CORE automatically applies Coin Toss Tails' secondary escape effect without a cast or extra Player action and puts the normal Coin Toss skill on a 1-turn cooldown. This is separate from Brawler Guard Stance.
- **All In / Double Down:** Take Cover's active window remains its existing single eligible incoming damage instance and is consumed on that attempt whether its evade roll succeeds or fails. Actual positive HP damage during that window queues All In; an evade during that window (including a Vigilance evade on that same hit) queues Double Down. The queued effect activates immediately at the next Player-phase entry, before combat-turn UI publication and other Player-turn effects. All In activates Tower (incoming damage −2 for 2 turns), while Double Down activates Judgement (1 immediate damage to all living enemies, then 1 damage per Player action for 3 turns). Each trigger has an independent 2-turn prevention window after activation. These are direct effect activations and do not load Sharpshooter ammunition; existing 12 Chambers loading triggers are unchanged.
- **Shoot:** 0 cost; 1 damage; cannot be blocked and does not miss.
- **Coin Toss:** 5 Gold and 1 MP; 50/50 result for 2 turns. Heads gives Shoot +1 damage and drains 1 Player HP per successful shot. Tails retains its 50% secondary escape chance and does not impose a Shoot damage penalty.
- **Miser — Haggle:** 1 HP and 1 Gold; halves Gambler Class Ability costs for 1 turn.
- **Miser — Bribe:** Executable Gambler-only Discipline Ability. Select 333, 666, or 999 Gold directly from `player.gold`; the full offer is spent whether the attempt succeeds or fails. Tiers: 333 (Unit 40%, Swarm 20%, Stalker 0%); 666 (Unit 75%, Swarm 40%, Stalker 20%); 999 (Unit 100%, Swarm 75%, Stalker 20%). CORE scales chance by Player current HP / maximum HP. Only living, targetable Unit / Swarm / Stalker enemies are eligible; Bosses and other categories are rejected. Success removes the target from the encounter as a departure, not a defeat. See the [Miser path dossier](Player/Classes/GAMBLER/miser.md).
- **Miser — Extort:** 3 MP; targets a living Yōma at 30% HP or less. A 40% roll selects 50/50 between a Tarot carrying one of its actual combat-assigned abilities and Gold using the existing formula (5 × size rank × combat-category multiplier). An independent 20% roll can also award a Yōma Charm.
- **12 Chambers:** 0 MP; 3-turn cooldown. Uses two six-round Army Action revolvers. Gambler's empty right-handed cylinder rotates clockwise once on activation and locks a random chamber with a random glyph as validator. His dead wife's left-handed Sharpshooter ghost cylinder starts empty and passively loads one round into a randomly selected vacant chamber for each qualifying combat event: Devil—Companion takes damage; Empress—Player misses an enemy with an Ability or Skill; Tower—Player regenerates HP; Judgement—Player takes at least 3 damage in one instance; Hierophant—Player casts a Spellbook spell; Fool—Player spends all remaining MP. Glyphs are not tied to chamber numbers; repeated events can load the same glyph into additional vacant chambers. Occupied chambers are never overwritten. The Sharpshooter cylinder spins counterclockwise for three revolutions and stops on a random chamber, which may be empty. Matching glyphs trigger the corresponding effect and an explosion dealing half each living enemy's current HP; mismatch does nothing. Devil grants +1 damage and deals 1 Player damage per action for 2 turns; Empress causes enemies to ignore Gambler for 1 turn; Tower reduces incoming damage by 2 for 2 turns; Judgement deals 1 immediate damage to all enemies and 1 damage per Player action for 3 turns; Hierophant restores MP equal to current HP without consuming HP, increases maximum MP by any overflow beyond the previous maximum, and grants one immediate additional Player action; Fool seals abilities for 1 turn and gives the next Ability or Skill cast +3 damage.

### Soul Etcher
- **Class Action Commands — Shoot / Absorb / Point / Detonate:** Shoot uses the existing 1-base-damage Shoot action. Absorb randomly selects one living Companion and has a Medium Chance (40%) to kill it; success grants the caster +1 HP at the start of each of its next 2 turns, while failure deals 2 damage to the caster. It costs 0 MP and has no weakened-enemy modifier. Point costs 2 Player HP and requires at least 3 Player HP; each living Companion deals exactly 1 damage to the selected enemy during the Player's turn. If no living Companions remain, Point generates an Organelle, which strikes for half the Player's current HP after the cost and enters a Companion slot after the Player turn.
- **Homunculus Arts:** The Discipline shows a three-facet Player crystal above Crystallize / Process and Prime / Detonate controls. Only successful Soul Etcher Player Shoot or automated Perfect Clone Shoot hits generate Player facets: Low Chance (20%) while Crystallize is inactive and guaranteed during its two-round active window, which expires on the second return to Player control. The same generation event applies Enemy Crystal Stacks to the struck enemy, capped at three; Enemy Crystal Stacks and their accumulated Stun chance expire two turns after their latest application. During active Crystallize, every successful hit adds 10 percentage points to the struck enemy's cumulative Stun chance; a successful Stun resets that buildup. When all three Player facets are filled, the next Shoot deals triple damage, then clears all enemy Crystal Stacks, accumulated Stun chances, and Player facets and starts Crystallize's one-Player-turn cooldown. If the second Player return ends the two-round window first, the same stacks/facets are cleared and cooldown begins without a triple-damage shot. Process instantly kills one enemy with 3 Enemy Crystal Stacks, consumes those enemy stacks, and heals Soul Etcher and every living Companion by 3 HP, respecting defined maximum HP. Point targeting an enemy with 3 Enemy Crystal Stacks clears the Player's accumulated facets but preserves the enemy's Stacks, then applies its existing Companion slot-order effect. Prime costs 1 MP without consuming the Player turn and grants all living Companions +1 damage for their next Companion turn only while preserving their normal actions; a Primed Companion killed before Detonate deals 1 damage to its attacker. On the first Player return after the Primed Companions complete that turn, the separate Detonate Class Action Command becomes available. Detonate requires at least one Player facet and hits every living enemy for Player facets consumed + Primed Companions that survived without dying while Primed. A Companion that died while Primed is excluded even if restored before Detonate. It consumes the facets; Point remains an independent Action Command with its normal behavior throughout the Prime sequence; each eligible survivor independently has a 20% survival chance and each survivor a 65% chance to become a Perfect Clone.
- **Body Horror Heart:** The Discipline UI shows an anatomical Heart tracking Player HP beside two clone-growth slots. Clicking the Heart spends 1 Player HP, restores 1 HP to every living clone, and consumes the Player action. The Heart is greyed out when no living clones are present and disabled if Soul Etcher has fewer than 2 HP to pay the transfer.
- **Split Off:** Passive at Player-turn start after its cooldown expires. If Soul Etcher has at least 2 HP, it sheds 1 Player HP and creates a 1-HP Pound of Flesh when a Companion slot is free; if both slots are occupied, it force-evolves the next eligible flesh clone in slot order by one stage. It is not an Action Command.
- **Pound of Flesh:** Occupies a Companion slot for 2 turns. At the start of its own Companion turn, it has a Medium Chance (40%) to die to Substantiate. If it survives, it immediately makes a High Chance (75%) Wild Growth attempt to evolve into Organelle; failure leaves it at 1 HP with no attack action. Pound has no Basic Attack.
- **Organelle:** Starts at 2 HP with no MAX HP cap; evolution from Pound of Flesh extends expiry by 1 turn. Medium Chance (40%) to draw enemy aggression; on its Companion turn, High Chance (75%) to cast Absorb if another living Companion exists. On its next scheduled Companion turn after becoming an Organelle, it makes one High Chance (75%) attempt to evolve into Perfect Clone regardless of HP gained.
- **Perfect Clone:** 5 HP and no expiry. Genetic Hardening adds 1 damage for each Organelle HP above 3 at evolution. Low Chance (20%) automatic Shoot at Player-turn start.
- **Runtime path:** CORE_ENTRY 1.9.98, Skill Pool 1.3.16, Skill Ledger 1.0.33, Combat Actors 1.4.11, Player Class Combat Authority 1.4.7, Turn Authority 1.3.6, Interface Authority 1.26.78. The former low-health subsumption and deliberate corpse-creation behavior is retired.

## Current executable coverage

The Player runtime connects the following class-specific actions:
- Player: Call / Dismiss remain shared Charm inventory actions.
- Dosa: Lantern and Mirror are canonical Dosa class skills and Action Commands, registered in SKILL_POOL and SKILL_LEDGER, and available through the Player's class ability catalogue with per-battle charges. Purify, Osmose, and Embalm remain direct CORE command routes; Seal and Create Tarot are retired. Transmog is WIP-only and has no active Dosa class route. Dosa Light/Dark balance is persistent in Gameplay State and drives the Osmose dominance effects. Both values are opposing and clamped from 0 to 5: each gain adds its amount to one side and subtracts the same amount from the other, stopping at 0; equal values are Neutral. Lantern gains 1 Dark / removes 1 Light; Mirror gains 1 Light / removes 1 Dark; Embalm gains 2 Dark / removes 2 Light; Purify gains 2 Light / removes 2 Dark. Fuse Tarots is a shared Inventory function available to every Player, not a Dosa-only Discipline action.
- Mercenary: baseline Combat actions are Shoot and shared Guard. Fire Shot and Ice Shot appear only while ammunition remains; the matching conditional Grenade appears after two consecutive successful shots of the same element and is fully charged after four. Grenade launch clears the magazine and locks Craft Bullet for 2 Player turns. Combat Stim (Adrenaline, Sedative) is Discipline-tab only. Bullet Arts tab contains the rifle/bullet graphics and Craft Bullet only.
- Hunter: Shoot, Mark, conditional Shot Correction, and Poach; Hunt discipline (Bodyguard, Assault); Hound Companion abilities (Guard, Eat, Roar, Swipe, Revert), with Eat limited to human form.
- Brawler: Pummel, Stinger, and Athletics are Player Combat actions; Roundhouse and Blitz are retired. The Stance Discipline tab owns Neutral / Guard / Killer status and Grit / Release / Grin controls; Release returns to Neutral and clears all ongoing Brawler conditions. Athletics is Neutral-only; Pugilism is not a separate tab.
- Gambler: Shoot, Coin Toss; Miser (Haggle, Bribe, Extort); 12 Chambers. Take Cover is its Player Combat action in place of shared Guard. Bluff is WIP-only.
- Soul Etcher: Shoot, Absorb, and Point class Action Commands, presented in the same Player Combat menu as Dosa Lantern and Mirror; Homunculus Arts and the Body Horror Heart / clone-growth Discipline.
- Player Spellbook Spells: Entice, Embolden, Enthrall, Vigilance, Inspired, Restore, Renew.
- Dog: Subsume through the Yōma Skill Execution Authority, only in Dosa runs.

Stinger resolves four independent 20% hit rolls. Its base damage starts at 1 and rises by 1 after each landed jab; each landed jab independently has a 40% double-damage roll and pierces enemy resistance. Extort selects 50/50 between a Tarot imprinted with one of the target's actual combat-assigned abilities and Gold calculated by the shared enemy size/category formula; its Charm roll is independent. 12 Chambers' specified cylinder model uses Gambler's one-revolution clockwise validator cylinder and the Sharpshooter's passively loaded, three-revolution opposite-spinning ghost cylinder. Only a matching final glyph triggers the chamber effect and half-current-HP explosion. All six chamber outcomes are defined. 

Embalm now marks any living target for 2 turns and applies 1 damage at each round end. Any-source lethal damage during the mark creates one Unstable Talisman, while normal loot remains unchanged. The Unstable Talisman can trigger a Stalker ambush, restore 2 HP and 2 MP to Player and Dog, or have no effect; it expires after 5 successful movement steps after battle if unused. Burial Mound storage and Create Tarot are retired. Fuse Tarots is opened from the Occultism button alongside Embalm; the compact **FUSE TAROTS** interface retains the existing two-slot workflow: two regular Tarots are dragged from Inventory into separate slots, both are consumed, and one Lucky Tarot is produced with a random 50/50 choice between the stored skills.

Abilities with incomplete rules remain registered but unavailable. See the Player dossier for the exact unresolved parameter list. This runtime list is not a claim that every catalogue entry executes.

## Spellbook Spells and Conditions

The Player dossier and individual Spellbook pages are canonical for the Spellbook catalogue. Important execution distinctions:
- Learned Player Spells use Spell action routing, not Class Ability routing.
- Dog-exclusive Safeguard and Subsume are not Player-cast Spells. Subsume is connected through Dog's Yōma skill execution; Safeguard remains registered but has no execution handler.
- READ acquisition does not imply a Spell execution handler exists.
- Spellbook Conditions acquired by READ activate on the Player according to their defined timing. Dog's Form 5 Transfer transaction remains in Gameplay State/CORE, including Condition selection and Yes/No replacement. The Form 5 Transfer interface remains available in Dog's Discipline; only Fuse Tarots was moved to Mystic Arts → Occultism. A hibernating Dog remains at 0 HP after battle and recovers 1 HP per successful world movement step until he reaches 50% MAX HP and revives; Hunter's Hound retains its separate defeat behavior. Summoned Charm Yōma and explicitly destroyed Companions continue to follow their separate rules.
- Silenced prevents Player Spells and discipline Skills for 2 turns. Befuddled separately prevents Player Class Abilities for 2 turns. Dissonance does not prevent spellcasting.

## Source metadata notes

The Skill Pool source comment header currently identifies version 1.3.2, while its exported `MODULE_VERSION` is 1.3.0. The runtime module value is the effective reported version; the header discrepancy is recorded for a future code-maintenance pass and was not changed during this dossier audit.

## Talker encounters

Talkers use the existing Battle and Turn Authorities as a dedicated noncombat encounter mode. A Talk encounter has a Player phase and a Talker offering; it does not enter Companion, Enemy, or round-effect phases. Talkers have no combat profile, assigned combat skills, damage, or targetable combat behavior.

- During a Talk encounter, the Player's active-turn command menu replaces ordinary combat abilities with the contextual Player Abilities **Give**, **Refuse**, and **Attack**. During an Old Hag encounter, **Shop** is added as a fourth action. Companion turns remain suppressed.
- **Shop** is available only when the active Talker is the Old Hag. It opens her accessory storefront without ending the encounter; returning from the shop restores the Old Hag's Talk options. Nurikabe does not receive a Shop action.
- **Attack** ends the encounter neutrally and produces the Talker's response to an attempted attack or skill; no attack/skill executes and no cost, damage, condition, or other combat effect is applied.
- **Give** opens the Player inventory. The selected item is checked against the canonical skill, Spellbook, or Charm ledger before consumption. Only the exact requested item is consumed.
- Nurikabe may demand a randomly selected specific Spellbook, a regular Tarot, or a Yōma Charm. Lucky Tarot is excluded from its demand pool; Lucky Tarot remains a separate item for other systems.
- **Inspect** repeats the Talker's exact stored offering and current mood without changing the encounter. A specific Spellbook demand is identified by name; the canonical Spellbook ID remains attached to the demand data.
- **Refuse** ends the encounter negatively. A refused Old Hag relocates to a different valid room on the same floor without changing her demand. A refused Nurikabe remains in place and continues blocking its marked edge.
- An attack or active skill attempt ends the encounter neutrally. No combat action, cost, damage, or effect is resolved. The Old Hag is impressed by the Player's viciousness; Nurikabe is intimidated.
- A satisfied Old Hag accepts the item and delivers ominous, antagonizing commentary. A satisfied Nurikabe rejoices, crumbles, and releases its movement-blocking edges.
- An unavailable requested item is not consumed. Returning from the inventory without the requested item resolves as a negative encounter.

Talker identities, demands, and world placement belong to the map Talker integration. Their dialogue and response handling do not make them ordinary enemy Yōma.

## Yōma and Companion distinctions

- Hostile enemy Yōma use the enemy roster, combat category, size, and assigned skills in `Yoma/Yoma.md`.
- Dog is a distinct friendly Companion with his own progression and action rules, exclusive to Dosa runs. He is not added to the party or Companion phase for any other Player class.
- Hunter's Hound is a Hunter-controlled Yōma Companion with its own HP/MP, represented as a Battle participant in a fixed Companion slot. Hound takes a player-commanded Companion turn; wolf form exposes Guard, Roar, and Swipe, while human form at 0 HP exposes Guard and Eat until Revert is unlocked at 50% HP. Eat is human-form only. Bodyguard and Assault belong to the Hunter's Hunt discipline; Poach is a Player Combat action.
- Charm Yōma are stored in Charms and become friendly Companions when summoned. Their profile actions and passive effects resolve through CORE and Skill Execution; Raven and Inugami have automatic profile actions, while all Charm Yōma retain player-selectable Guard.
- Guard is available both as a standalone Player ability and as an inherent Companion ability for Dog, Hunter's Hound, and every friendly summoned Charm Yōma. The Player selects Guard during the Player turn; a Companion selects its inherent Guard during its own turn. It is never autonomously chosen.

## Spellbook Condition effects

READ activates the acquired Condition on the Player while retaining it in the acquired collection. Defined movement-step and combat-turn counters decrement in their own contexts; expiry removes the Condition so a later READ can acquire it again. Confused remains dormant after field acquisition, activates at the start of the next non-Talk combat encounter, and lasts 2 combat turns; READ during combat activates it immediately for its 2-turn duration. Temperance restores 1 MP and advances the randomized encounter movement threshold twice as fast per successful movement step for 4 steps; the first encounter ends it immediately. Befuddled and Silenced are enforced during Player action validation. Stalwart, Frenzied, and Curse Word are applied in both the CORE and Skill Execution damage paths. Dissonance resolves on Yōma Companion turns.

Form 5 Transfer remains a Gameplay State/CORE transaction and a player-facing interface in Dog's Discipline. It equips a physical Spellbook without READ acquisition, supports explicit multi-Condition selection, and requires Yes/No confirmation when replacing an occupied slot. Fuse Tarots is separate and appears in Mystic Arts → Occultism.

## Damage and condition resolution

Damage resolution must preserve each effect's stated scope:
1. Determine the attack/effect and its valid target.
2. Apply the source's relevant outgoing modifiers.
3. Apply target-side reductions and protections.
4. Resolve the final damage to current battle vitals.
5. Synchronize persistent resources where the actor has persistent HP.

The relevant primary-stat contribution is added to base damage before outgoing modifiers and is applied once per damage instance. Per-hit effects (such as Guard's cap and Vigilance's dodge) are resolved independently for each hit. Do not collapse multi-hit attacks into a single aggregate hit. CORE carries the category through redirects and multi-target effects; supported damage-over-time ticks use the originating ability category.

Condition durations are owned by combat turn/round processing. Target-bound conditions such as Entice and Enthrall end when their affected enemy dies, not through a fixed duration counter.



## Charm Yōma action and field-effect rules

Summoned Charm Yōma do not have an ACT ability. Their profile-defined action resolves when the Player selects END TURN; inherent Guard remains a selectable alternative. Passive traits remain active continuously while the Yōma is present, unless the profile explicitly defines another trigger. Outside combat, a Charm profile may expose Inventory INVOKE; it consumes one durability use immediately and activates only that profile's defined field effect. Cursed Pot attempts to collect 100 Gold per combat-turn resolution for up to two turns. Its random-target curse triggers once when a payment cannot be made or when the second-turn limit is reached, even if that payment succeeds. Spectre's Inventory Invoke applies quarter encounter-threshold progress for six successful movement steps.

## Documentation and implementation boundary

The Player, Yōma, and Charm Yōma dossiers define intended gameplay behavior. Combat and Combat Flow define authority responsibilities and sequencing. The Skill Pool and Skill Ledger are catalogues, not executors. If a defined ability lacks complete parameters or a runtime handler, keep it unavailable rather than inventing behavior. Update the relevant dossier and changelog before changing implementation.

## Map-authored encounters, key loot, and locked doors

Map-authored Boss and Stalker room markers register Yōma manifestations at their authored tile positions. Random encounters and map manifestations can receive one queued room key as enemy metadata. Core awards the assigned key on normal enemy defeat; deliberate corpse creation that forfeits normal combat loot suppresses the key drop as well. When an encounter ends and a Stalker follow-up starts synchronously, Turn Authority clears the completed phase before battle completion is published, so the new encounter receives its own Player phase.

Gameplay State owns key inventory and exposes canonical key recognition by declared type or exact normalized item name. World Instance constructs blocking doors from consecutive red edge markers and registers Inspect targets on both sides. Inspecting a closed door presents its description and a Yes/No prompt. Yes opens Inventory in key-only selection mode; CORE validates the selected key and calls World Authority to unlock that specific door. Single, double, and triple door widths require Rusty, Silver, and Boss Keys respectively. A wrong key leaves the door closed and remains in Inventory. After a matching key successfully opens its door, that exact key is removed from Inventory and destroyed. All keys are single-use. No turns the Player 180 degrees away from the door. Movement attempts do not unlock doors.

## Player stat effects and level-up growth

- **WIT** adds +0.5 Spell damage and +0.5 Discipline damage per point, plus +1 MAX MP for every 2 WIT.
- **SOUL** adds +1 MAX HP, +0.1 MAX MP, and +0.25 Companion damage per point.
- **HUMANITY** adds 3 percentage points of ailment evasion for every 5 points and +0.01% to favorable event outcomes per point.
- **MIGHT** adds +0.25 Class Ability damage, +0.20 Discipline damage, and +0.01% general damage reduction per point.

Each stat inherently contributes to damage in its assigned category using the additive formula above. No stat contributes to unrelated damage categories; enemy and environmental damage do not receive Player stat bonuses.

All four stats begin at 1. Each Player level randomly increases one stat by 1–3. Each level also randomly increases maximum HP by either 1 or 3 and maximum MP by either 1 or 2; both resources are fully restored to their new maximums on level-up. The XP threshold is Player Level + (Dog Form × the lowest primary stat). Gameplay State owns the progression transaction; see the Player dossier for the full rule.


## Shared Player stats and progression

All four Player primary stats begin at 1 and contribute to Player performance:

| Stat | Contribution per point |
|---|---|
| **WIT** | +0.5 Spell damage; +0.5 Discipline damage; +1 MAX MP for every 2 WIT |
| **SOUL** | +1 MAX HP; +0.1 MAX MP; +0.25 Companion damage |
| **HUMANITY** | +3 percentage points to ailment evasion for every 5 HUMANITY; +0.01% to favorable event outcomes |
| **MIGHT** | +0.25 Class Ability damage; +0.20 Discipline damage; +0.01% general damage reduction |

Damage additions are flat and cumulative. WIT and MIGHT both contribute to Discipline damage. WIT grants +1 MAX MP per complete 2 points; SOUL adds +0.1 MAX MP per point. The stat-derived resource contributions are separate from the random resource gains on level-up.

Each Player level-up randomly increases one primary stat by 1–3, independently increases maximum HP by either 1 or 3 and maximum MP by either 1 or 2, then fully restores current HP and MP to their new maximums. The existing XP threshold formula remains Player Level + (Dog Form × the lowest primary stat). All classes use the same progression transaction.

**Runtime status:** CORE and Skill Execution Authority still apply the legacy +0.10-per-point damage formula. The contributions above are the current stat specification; runtime conversion is pending.


## Main Menu Help — Combat reference

The Civilopedia-style Help library includes a Combat category with separate entries for Turn Order, Combat Action Types, Inspect and Guard, and Defeat and Retry. These entries are player-facing summaries of the established combat rules in this dossier and CombatFlow.md. They do not create new action types, effects, or eligibility.

## Future Companion recovery — planned

A future map-based recovery method for other defeated persistent Companions remains unspecified. Dog is an explicit exception: his automatic Hibernate recovery is implemented (25% MAX HP per Dog turn in combat; 1 HP per successful world movement step outside combat; revival at 50% MAX HP). Hunter's Hound retains its separate human-form recovery behavior.


## Exploration Eye restriction

The Eye is an exploration-only HUD control. It is hidden and cannot be grabbed during an active battle phase, including Talk encounters. The World battle movement lock also rejects Eye look input and initiates return-to-rest if combat begins while the Eye is held. Its cardinal-letter readout is orientation only. No combat targeting, enemy radar, or enemy marker behavior is attached to the Eye.


## Mercenary Bullet Arts presentation contract

The Bullet Arts Discipline tab's rifle and four cartridge receptacles are Interface Authority vector presentation only. They are not rendered in the Player Combat action menu. CORE and combat gameplay continue to own/resolve the encounter-local Bullet Arts count and elemental shot effects; no ammunition item or inventory transaction is created by the graphic.


## Source-to-dossier audit — 2026-12-24

The current Player class/Discipline ownership catalogues are in `COMBAT_ACTORS.js` and `PLAYER_CLASS_COMBAT_AUTHORITY.js`; executable class and Discipline action sets are declared separately in the latter. A registered catalogue entry is not proof of an executable runtime route. The Player Action Validator additionally gates Player Spell actions through its explicit executable Spell set and the Skill Ledger.

Open discrepancies identified in this audit:
- **Retired Mercenary skills remain registered:** Panacea, Ironhide, Phosphorous, Salpeter, and Diamond Rain persist in the shared Skill Ledger/Pool, although they are absent from the current Mercenary class and Discipline catalogues and are superseded by Combat Stim/Bullet Arts.
- **Quickstep:** the Skill Ledger defines a 4-tile forward warp, but the Player Action Validator does not include `quick_step` in its executable Spell set. The spell is therefore not executable despite having a recorded effect.
- **Hunter Hound ownership:** Hound actions appear as a `hound` Discipline group in Player Class Combat Authority, while the Player interface catalogue exposes Hunt as Hunter's Discipline and Hound as a separate Companion panel.
- **Dissonance scope:** aligned in the current dossiers as friendly Yōma Companions broadly. CORE's Companion-turn predicate covers Yōma-origin party participants, Unit-category party participants, and Hunter's Hound; the Skill Ledger target is `companion_yoma`.

These are audit findings, not new gameplay rules. Resolve the design/source authority first, then update the relevant runtime and dossiers together.


## Additional source discrepancies — 2026-12-24

- **Brace:** Connected reactive stance. 0 MP, 2-turn cooldown, 1-turn duration. Each positive damage instance taken by Dog has a 40% chance to trigger a free Swipe if he survives. A damaging reactive Swipe has a 75% chance to trigger Great Hunt and a separate 75% chance to find a Mirror charge under Light dominance or a Lantern charge under Dark dominance at the next Player-turn start. Neutral balance gives no reward. No aggro redirection, damage reduction, or fatal-hit protection. Fatal damage enters Hibernate at 0 HP.
- **Cursed Pot:** dossier design is 100 Gold per combat-turn resolution. `CORE_ENTRY.js` still charges 1,000 Gold per resolution. The two-resolution/one-time-curse lifecycle remains otherwise documented.
- **Mercenary registry drift:** current runtime handles Craft Bullet, Fire Shot, Ice Shot, and Sedative in `CORE_ENTRY.js` and lists them as executable in Player Class Combat Authority, but the Skill Ledger/Skill Pool still retain retired Mercenary definitions and do not provide corresponding current definitions for all four actions.
- **Legacy handler residue:** `CORE_ENTRY.js` still contains branches for retired Mercenary actions. Current class validation no longer lists those actions, so they are legacy code paths rather than current class abilities.
- **Player action pipeline:** `PLAYER_ACTION_PIPELINE.js` still requires and initializes the Dosa executor for every class in addition to the shared class authority. The Player design describes one common class process; this executor dependency remains an Dosa-specific architectural exception.

- **Dosa catalogue normalization:** `COMBAT_ACTORS.js` and `PLAYER_CLASS_COMBAT_AUTHORITY.js` store Occultism and Purification as two separate discipline groups, while Interface Authority special-cases Dosa and combines both into one MYSTIC ARTS tab. The visible Dosa layout matches the established design, but the catalogue abstraction is not yet normalized to the same class-independent tab model used by other classes.


## Defeat narration and reward ordering

CORE records each enemy defeat or consumption once and applies the existing key, Gold, XP, progression, and kill/session changes without duplicating reward transactions. Reward messages are queued until the resolving Player, Companion, Enemy, or round-effect action has emitted its completion narration. The Event Log order is the defeat/consumption notice, the killing action's narration, applicable key and Gold messages, XP and level-up messages, then any associated Dog Subsume follow-up. Multi-target actions resolve all their kill narration before the queued reward messages are released. Reward amounts, modifiers, loot-forfeiture rules, and progression calculations are unchanged.


### Gnash result handling

Skill Execution Authority returns immutable execution results. Dosa's Dark Gnash follow-up composes a new aggregate result containing both hit records; it does not mutate the original result. The second hit remains free of a second Dog HP cost.


## Character Select loadout reference

The Character Select card is generated from the class catalogue and presents the selected class's starting stats, class abilities / Player Combat actions, and complete Discipline loadout. Soul Etcher's Homunculus Arts description includes the three-shard crystal system: Crystallize / Process, Point's Crystal interaction, and Prime / Detonate. Character Select is informational apart from selecting the Player class; it does not add a separate Discipline-selection step. Its responsive card is fitted to the viewport without internal scrolling, with Return to Main Menu bottom-left and Continue to Map Select bottom-right. Interface Authority owns this layout; combat authority and turn scheduling are unchanged.

## Combat duration clocks — runtime contract

Timed combat effects use their declared clock:

- **Positive timed Player effects:** advance at Player-phase entry, measured in returns to Player control. A two-round effect remains active on the first return and expires on the second.
- **Negative conditions on the Player:** advance after the Player completes a turn. They do not consume duration merely because a Companion or Yōma acted.
- **Negative conditions on Yōma:** advance on Yōma turns / the Yōma round-resolution path, independently of Player-turn conditions.
- **Utility lifetimes:** advance after the affected unit completes its own turn. Hostile Split Off copies use this rule and no longer decrement at round end.
- **Cooldowns, damage-over-time schedules, and Companion lifetimes:** remain distinct clocks and retain their own execution rules.

Turn Authority **1.3.7** exposes the Player turn-end callback; CORE_ENTRY **1.9.127** executes the clock-specific countdowns. Skill Ledger **1.0.41** declares the intended duration units. Dog's Subsume uses two independent clocks: Dog's restraint advances on Player returns and the target's negative latch advances on Yōma turns. Enemy Crystal Stacks retain their explicit two-turn expiry; Soul Etcher Crystallize retains its two-Player-return window, expiring on the second return before the Player acts.


## Press Turn pool consumption — Turn Authority 1.3.15

Each completed participant action consumes one full icon from that participant's side's shared Press Turn pool. This applies equally to the Player and every Party Companion, and to every Enemy. Skipped or interrupted scheduled actions also consume the scheduled participant's full icon when they advance that participant's turn. The pool snapshot is published immediately after each consumption so the Interface updates the spent glyph state without waiting for the next phase transition. Half-icons, partial attenuation, and weakness / critical bonuses are not part of this interim rule.


## Press Turn action-resolution boundary

A Press Turn icon is spent by its participant's resolved action, not by phase or round progression. Player Combat Authority reserves one Party icon when a validated Player action begins, before hit, miss, dodge, or other outcome resolution. Turn Authority publishes the changed pool immediately; the subsequent action-completion call advances the phase without charging a second icon. Actions that resolve without consuming the Player turn refund the reservation. Direct Player command routes that complete through Turn Authority retain one fallback charge at action completion. Companion and Enemy icons are consumed by their individual action handlers; phase transitions do not independently spend icons.

## Press Turn action-start consumption — Turn Authority 1.3.17

A Press Turn icon is consumed at the beginning of the participant's action, not by turn or phase progression. A validated Player action consumes one Party icon before hit, miss, dodge, or other action outcomes are resolved. A Companion consumes one Party icon when its individual action handler begins that action. An Enemy consumes one Enemy icon when its individual action handler begins that action. One action consumes one icon regardless of the number of targets affected. Turn Authority publishes the changed pool immediately after consumption, and the Interface renders the updated spent glyphs from that snapshot without waiting for phase progression. Turn progression does not independently consume an icon for an action that has already been charged. An action cannot resolve when its side has no remaining icon. Missing or defeated participants do not consume an icon because they have no action. Outcome penalties and additional consumption for miss, dodge, block, null, absorb, or reflect are not defined by this rule.


## Actor-registered Press Turn glyphs and participant-state presentation — specification

Each displayed Party or Enemy Press Turn glyph is registered to one stable Battle participant / actor ID. Glyph ownership is explicit; the display must not infer ownership from icon index, side totals, or the current participant order. Spending an icon preserves the association for that glyph until its lifecycle ends. Bonus icons must also be associated with the actor to which the additional action belongs.

A participant's glyph is removed from the display when that participant is dead or removed from the active Battle participant registry. The visible glyph state is derived from the corresponding registered participant's current Battle state:

- **Active actor:** faint, feathery beige outline while that participant's action is in progress.
- **Wounded actor:** slow flashing / pulsing feathery beige outline when current HP is **50% or less of maximum HP**. This is a numeric HP threshold, not a separate condition flag.
- **Ailment:** slowly pulsing yellow glyph in place of its ordinary Party / Enemy color.
- **Normal:** retain the existing Party blue or Enemy red glyph color.

The state treatments are presentation-only. They do not change participant eligibility, action order, Press Turn availability or consumption, HP, conditions, or combat resolution. Participant identity and icon associations remain owned by Battle / Turn state; Interface renders the latest published state. The existing unframed diamond-glyph layout and hidden-outside-combat behavior remain in force.

This is a specification update. Runtime registration, state publication, rendering, persistence compatibility, and regression coverage remain to be implemented and verified.


### Press Turn ailment classification
- Yellow glyph pulse applies to damage-over-time conditions (Burn, generic damage-over-time, Lantern Burn, Grenade Burn, and Phosphorous Burn) and disabling conditions (Freeze, Mercenary Freeze/Stasis, Roar Stagger, Soul Etcher Stun, Stagger, Concussed, Sedative, Abilities Sealed, and Subsume Latched).
- The classification affects glyph presentation only; it does not add, remove, or modify the underlying condition.


## Actor-registered Press Turn glyphs — runtime implementation

- Turn Authority **1.3.21** stores each Party / Enemy glyph as an actorId-bound record, including spent and bonus glyphs. Consumption requires the corresponding actor ID; refunds, bonus grants, persistence snapshots, validation, and restoration retain the association.
- CORE_ENTRY **1.9.175** updates the active actor before Companion and Enemy execution. Actor changes refresh the Interface snapshot but do not trigger a new phase-transition overlay; transition identity is phase + round, not actor identity.
- Interface Authority **1.27.14** renders the active actor's faint feathered beige outline on an independent masked layer behind the actor-registered diamond glyph. The layer remains visible through the glyph's Ailment fill animation and spent / bonus treatments. Wounded is derived from HP at or below 50% of maximum HP and receives a slow beige outline pulse; yellow ailment pulse covers all DoT and disabling conditions enumerated in the Interface dossier. Dead, inactive, ineligible, or removed participants are omitted from glyph rendering.
- These visual states do not modify action order, availability, condition effects, or combat outcomes.


## Verification status
- Runtime versions for this implementation: Battle Authority **1.1.5**, Turn Authority **1.3.21**, CORE_ENTRY **1.9.175**, Interface Authority **1.27.14**.
- Actor-linked Turn snapshot regression coverage is included in the Battle persistence Node suite; GitHub Actions run **52451973065** passed the model Node suites and Chromium IndexedDB integration suites before this visual-layer correction. The independent outline layer has been source-checked for actor binding, mask sizing, and coexistence with ailment / wounded animation. Live in-game visual verification remains outstanding.

- Interface Authority **1.27.14** additionally classifies all active DoT conditions by their condition type / damage-per-turn metadata and includes the complete disabling set: Freeze, Mercenary Freeze/Stasis, Roar Stagger, Soul Etcher Stun, Hidden Potential Stun, Stun, Stagger, Concussed, Sedative, Abilities Sealed, and Subsume Latched/Active.
