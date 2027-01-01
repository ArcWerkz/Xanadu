# CHARM YŌMA DOSSIER

## Overview

A physical Charm stores one canonical friendly Yōma. Each Charm summons exactly one Yōma and occupies one Companion slot. All summoned Charm Yōma use Unit combat classification. Hunter's Hound is a separate Hunter-controlled Companion and is not part of the Charm catalogue. During its Companion slot, the Player can select Guard or resolve the Yōma's profile action; passive-only profiles can end their slot without an attack.

Every summoned Charm Yōma has an inherent, player-selectable **Guard** ability. Guard is not part of its profile skill list or the shared Skill Pool.

## Canonical Charm and summoned Yōma catalogue

| Physical Charm | Summoned Yōma | Size | Derived HP | Base damage | Registered profile skills |
|---|---|---:|---:|---:|---|
| Ominous Charm | Raven | Small | 5 | 2 | Needle Rain, Snipe |
| Spirited Charm | Prodigy Child | Unassigned | — | — | None |
| Melodious Charm | Sad Flute | Unassigned | — | — | None |
| Loyal Charm | Inugami | Medium | 7 | 3 | Gnash, Devour |
| Despicable Charm | Cursed Pot | Unassigned | — | — | None |
| Cantankerous Charm | Granny | Medium | 7 | 3 | None |
| Unassuming Charm | Spectre | Unassigned | — | — | None |
| Handsome Charm | Cursed Mirror | Small | 5 | 2 | None |

All eight summoned profiles have species `yoma` and combat category `unit`. For targetable profiles, stats are derived from the shared physical-size baseline plus the Unit modifier (+2 HP, +1 base damage): Small 3/1 becomes 5 HP/2 damage; Medium 5/2 becomes 7 HP/3 damage; Large 8/4 becomes 10 HP/5 damage; X-Large 12/3 becomes 14 HP/4 damage. Profiles without an assigned size have no combat stats and are non-targetable effect providers.

## Profile effects and current runtime status

The profile data is defined in `CHARM_YOMA_PROFILE.js`. The current runtime connects the following behavior:

| Summoned Yōma | Implemented behavior |
|---|---|
| Raven | During its Companion action, uses Needle Rain when at least two living enemies remain; otherwise it uses Snipe against one randomly selected living enemy. There is no additional passive random-damage tick. If Snipe is unavailable because Raven cannot pay its HP cost, it falls back to a basic attack. Both skills execute through Skill Execution, including HUMANITY, Mark, and Sad Flute modifiers. |
| Prodigy Child | At round end, restores 1 MP to the Player when Player MP is below maximum. |
| Sad Flute | While summoned, doubles outgoing damage from friendly Companions. |
| Inugami | Takes an automatic Companion action. Uses Gnash normally; selects Devour when its current enemy target is at 30% HP or less. |
| Cursed Pot | At each of its first two combat-turn resolutions, attempts to collect 1,000 Gold from the Player. Its curse triggers once immediately when a payment cannot be made, or when the second-turn limit is reached even if that payment succeeds. It curses a random living targetable battle participant other than itself for damage equal to half that target's current HP, rounded up. It departs after two combat-turn resolutions. |
| Granny | When hit by an enemy, retaliates against all living enemies for 2 damage each. |
| Spectre | While summoned in combat, reduces incoming damage to all combatants by 1. Outside combat, Inventory **Invoke** reduces random-encounter threshold progress to one quarter for the next six successful movement steps. Carrying Spectre alone has no field effect. |
| Cursed Mirror | Enemies preferentially target it; Player XP from enemy defeats is halved while it is alive; enemy Gold rewards are doubled while it is alive; when it is defeated, it deals damage equal to half the attacker's current HP to the attacker. |

The following proposed behavior is not implemented by the current runtime:
- Spectre's outside-combat stationary-party cloak. Its detection model, duration, and Stalker interaction are not yet specified. The Merchant must describe this as unimplemented rather than an active effect.

Profile effect declarations are audited against the runtime's supported effect and skill identifiers at startup. Unsupported declarations are written to the event log as unresolved effects; they do not silently execute or imply behavior.

Cursed Pot's Gold payment, one-time curse trigger, and two-resolution departure are handled by CORE at combat-turn resolution.

## Merchant acquisition, rarity, and durability

The General Merchant offers all eight canonical physical Charms. Each offer receives an independent random rarity assignment at Gameplay State startup; the assignment remains fixed for that runtime session.

| Rarity | Crafting cost | Durability |
|---|---|---|
| Apprentice | 2 regular Tarots | Breaks after being summoned in 3 battles |
| Novice | 5 regular Tarots | Breaks after being summoned in 7 battles |
| Herald | 3 Lucky Tarots | Breaks after being summoned in 10 battles |
| Master | 5 Lucky Tarots | Does not break |

A purchased physical Charm retains its rarity and remaining durability in Inventory. Inventory **CALL** and Soul Etcher **SUBSTITUTE** count as summons: repeated use of the same physical Charm within one encounter does not spend additional durability, and each marked Charm loses one use at battle completion. Inventory **Invoke** is available only for a Charm whose summoned Yōma profile defines an outside-combat effect; invoking consumes one durability use immediately, using the same durability accounting as a combat summon. A finite Charm at zero is removed from Inventory. Master Charms do not lose durability. Carrying a qualifying Charm without invoking it does not activate its outside-combat effect. Crafting consumes Tarots or Lucky Tarots, not Gold; this is separate from Call's in-battle cost.

A summoned Yōma is a battle participant, not a permanent party member. Battle cleanup removes the summoned participant; the physical Charm remains in Inventory unless its finite durability expires.

## Established interactions

### Companion turn and inherent ability — Guard
- Every summoned friendly Charm Yōma has Guard inherently.
- Profile-defined actions resolve automatically when the Player selects **END TURN**. There is no **ACT** ability. Raven chooses Needle Rain against multiple living enemies and Snipe when one enemy remains; Inugami uses Gnash and chooses Devour against a target at 30% HP or less. Passive profile effects remain active without manual activation.
- Guard is selectable only during that Yōma's own active Companion slot and consumes that slot's action.
- During the following Enemy turn, incoming damage to that Yōma is capped at 1 per hit. Guard expires at round end.
- Guard is not an autonomous action.

### Inventory — CALL
- Available to every Player class from a physical Charm Inventory context action.
- Opens a confirmation prompt before summoning.
- Summons the Yōma stored in that Charm into an empty Companion slot.
- Costs exactly 3 Player MP. No Talismans are required.

### Soul Etcher — Substitute
- Runtime connected: selects a targetable Charm Yōma by Charm ID and summons it as a temporary protector.
- For 2 turns, incoming damage directed at Soul Etcher is redirected to that Yōma.
- The temporary Yōma does not take a normal Companion action.
- It is removed when the duration ends or it is defeated. The physical Charm is not consumed; the summon counts toward its battle durability.
- If defeated before the duration ends, Soul Etcher takes 1 HP and 1 MP damage.

### Soul Etcher — Body Horror
- Can subsume a Charm Yōma or enemy Yōma at 30% of maximum HP or less.
- Restores 4 HP and 2 MP to Soul Etcher.
- The target becomes a corpse after 2 turns. Deliberate corpse creation forfeits normal combat loot.

### Hunter — Mark
- Marked enemies take +1 damage from Charm Yōma and Companions.
- Mark costs 0 and has a 2-turn cooldown.

### Mercenary — Combat Stim
- **Adrenaline** grants +1 damage to the Mercenary's Class Ability actions for the following Player turn; costs 0 MP and has a 2-turn cooldown.
- **Sedative** has a 40% chance to instantly subdue/defeat one eligible enemy and convert it into Tarot. Bosses and Stalkers are excluded; a miss forfeits the next Player turn.
- Panacea and Ironhide are retired from the current Mercenary Combat Stim design. Their legacy definitions remain in the shared Skill Ledger/Pool and are recorded as source cleanup discrepancies, not current abilities.

### Soul Etcher — Homunculus Arts
- Uses a Tarot's stored skill as a Yōma would.
- Costs 1 HP and destroys the Tarot after use.

## Hunter's Hound is a separate case

Hound is a large werebeast, technically a Yōma, but is directly controlled by Hunter rather than stored in a Charm. It has 12 HP, 8 MP, and 0 GP; cannot evolve; and levels like a human Player using human STATs.

Hound takes a player-commanded Companion turn:
- Wolf form: Guard, Roar, and Swipe.
- Human form: Guard and Eat; Revert becomes available at 50% HP.
- Eat is human-form only. At 75% success, it deals 1 damage to a living enemy and leeches up to 3 HP and 1 MP without consuming the target.
- Bodyguard, Assault, and Poach belong to Hunter's **Hunt** discipline, not Hound's skill set. They spend Hunter MP: Bodyguard costs 2 MP; Assault and Poach cost 1 MP each.
- Bodyguard redirects the next blow intended for Hunter to Hound. Assault deals 2 damage, or 3 while Mark is active. Poach has independent 40% Hide and 20% Spellbook rolls; either success instantly kills the target except Bosses and Stalkers. Failure forfeits Hunter's next Player turn.

Hound's control model must not be generalized to ordinary Charm Yōma.

## Field, world, and reaction event direction

The current runtime has specific hooks for successful movement-step encounter modifiers and direct combat reactions, but it does not yet expose one shared event dispatcher for all effect domains. Future procedural effects should remain separated by event context:

- **Field events:** successful movement steps, stationary intervals, encounter-threshold changes, and Stalker detection attempts.
- **World events:** room/floor entry, world-object interactions, and authored environmental state changes.
- **Combat reactions:** being hit, a participant being defeated, reward resolution, and Companion action completion.

Events should carry a stable event ID and actor/target context so one movement step or defeat cannot be counted twice by multiple effects. A profile declaration must name its event context and have a registered executor before it is considered implemented.

Spectre's stationary cloak is intentionally retained as an unresolved profile effect. Its activation threshold, duration, whether it suppresses ordinary encounters or only Stalker detection, and how Stalkers reacquire the party must be specified before implementation. The current Spectre Invoke effect is separate and remains a six-successful-step encounter-progress modifier.

## Remaining unspecified design details

- Visual appearance and personality for the individual summoned Yōma.
- Sizes and any future skills for Prodigy Child, Sad Flute, Cursed Pot, and Spectre.
- Spectre's outside-combat stationary-party cloak behavior.
- Whether additional progression or stat growth will be assigned to Charm Yōma.
- Any inventory capacity rule beyond the current one-Companion-slot cost per summoned Charm.

## Corpse and loot rule

When an ability deliberately creates a corpse from a Yōma, that target forfeits all normal combat loot it would otherwise drop. Ability-specific effects and rewards remain separate.


## Spellbook Condition interaction

While Dissonance is active, friendly Yōma Companions can have a 20% chance on their Companion turn to strike the Player for 1 damage. The Yōma dossier records Dog, Hunter's Hound, and summoned Charm Yōma in scope; the Skill Ledger target is `companion_yoma`. A triggered attack consumes that Companion's action; an untriggered roll leaves its normal action available. Dissonance lasts 2 turns.


## Source audit note — Dissonance scope

The current Skill Ledger assigns Dissonance to `companion_yoma`. This dossier's earlier description limited the effect to summoned Charm Yōma, while the Yōma dossier describes all friendly Yōma Companions, including Dog and Hunter's Hound. These statements are not reconciled; intended target scope requires confirmation before runtime or design changes.


## Source discrepancies — Cursed Pot and Dissonance

The runtime profile is the source of truth for the current Cursed Pot cost: **1,000 Gold** per combat-turn resolution, for at most two resolutions. The table above reflects this implemented behavior; the former 100-Gold statement was stale documentation. Dissonance scope is described in the Yōma dossier as friendly Yōma Companions broadly and is supported by CORE's Companion-turn check; the Skill Ledger labels its target `companion_yoma`. The current runtime predicate is the implemented behavior.


## Charm Yōma Press Turn action boundary

When a summoned Charm Yōma's scheduled Companion action begins, one icon is consumed from the shared Party Press Turn pool before its attack or skill resolves. Each Charm Yōma action consumes one icon regardless of the number of targets affected. Its action does not resolve if the Party pool has no remaining icon. The updated pool is published immediately; phase progression does not charge the same action again.
