# Combat Flow

## Battle lifecycle

`BATTLE_AUTHORITY` owns the active encounter and temporary participant records. `TURN_AUTHORITY` owns action order and phase transitions. Persistent Player and Doggo resources remain under `GAME_STATE_AUTHORITY`.

The normal round sequence is:

1. Player phase.
2. Companion phase.
3. Enemy phase.
4. Round-end effects.
5. Next Player phase.

If the Player is defeated, the battle ends in defeat. If no living hostile Yōma remain, the battle ends in victory.

## Player phase

The Player must be the active actor before a Player action can resolve.

Player action lifecycle:

1. The command/UI submits an action request.
2. `PLAYER_COMBAT_AUTHORITY` verifies that the Player owns the active turn.
3. `COMBAT_TARGET_VALIDATOR` validates submitted battle targets.
4. `PLAYER_ACTION_PIPELINE` validates action type, source, eligibility, and learned skill access.
5. `PLAYER_ACTION_RESOLVER` dispatches to the matching executor.
6. The executor applies effects and returns a resolution result.
7. If `turnConsumed` is true, `PLAYER_COMBAT_AUTHORITY` calls `TURN_AUTHORITY.completeAction("player")`.

### Action routes

- Onmyōji Burn and Shield use the dedicated Onmyōji executor inside the Player pipeline.
- Other connected base-class abilities use the class ability handler.
- Connected subclass abilities use the class action route after active subclass validation.
- Learned Player Spells use `actionType: "skill"`, `source: player`, and the Player Spell handler.
- Player Guard is a Player-sourced ability.
- Onmyōji Occultism/Purification commands (including Embalm, Create Tarot, Seal, Osmose, and Transmog) still use the legacy direct command route. They currently enforce the Player turn themselves and complete it directly; they have not yet been migrated into the common action pipeline.

## Companion phase

The Companion phase processes the configured companion slots in order. Doggo occupies the first slot when present; other friendly Unit/Charm Yōma occupy the remaining companion slot(s) according to their assigned companion slot metadata.

Each companion action is player-selected. Guard is an additional ability for Doggo and every friendly Charm Yōma:
- Guard is never selected autonomously.
- Selecting Guard consumes that actor's current Companion slot.
- Incoming damage to the guarding actor is capped at 1 per hit during the following Enemy phase.
- Guard expires at round end.

Doggo's action handler routes executable Yōma skills through `SKILL_EXECUTION_AUTHORITY`. A Doggo action consumes one action opportunity. Pester's bonus opportunities are handled by the existing Doggo turn state.

### Subsume exception

While Doggo has an active `subsume_active` condition:
- Doggo cannot take another action.
- Doggo is not targetable by hostile attacks.
- The latched enemy loses its action and takes 1 damage during each Enemy phase.
- The latch lasts for 2 Enemy phases.
- If the target dies, Doggo returns to maximum HP, becomes targetable, and receives a double-damage condition for his next Companion turn.
- If the latch expires without killing the target, Doggo and the target become available again without the death reward.

## Enemy phase

Enemy Yōma act in the order supplied by Battle Authority. The enemy turn handler:
- Reads each enemy's current participant state and assigned skill loadout.
- Chooses an eligible Yōma skill where one is available; otherwise it uses a basic attack.
- Resolves targets from the living party, respecting targetability and active taunt/compulsion conditions.
- Resolves Yōma skill effects through `SKILL_EXECUTION_AUTHORITY`.
- Records defeated enemies, consumed enemies, XP, and Gold through the core combat handlers.

### Forced targeting

- Entice and Enthrall can compel an affected enemy to attack its own side. It remains affected until death. If no other enemy is alive, Entice makes it attack itself; Enthrall makes it kill itself.
- A failed Bluff applies taunt to the targeted enemy so its next action is directed at the Player.
- Subsume prevents the latched enemy from taking its Enemy-phase action.

## Round-end effects

Round-end processing is invoked by `TURN_AUTHORITY`. Current effects include:
- Split clone duration.
- Burn damage-over-time and duration reduction.
- Shield's first-turn HP recovery and remaining duration.
- Guard expiry.
- Coin Toss duration.
- Inspired MP recovery and duration.
- Vigilance and Embolden expiry.
- Charm Yōma passives that are explicitly implemented in the core round handler.

Entice and Enthrall do not decrement at round end; target death ends them. Subsume duration decrements during the affected enemy's Enemy phase, not at round end.

## Action completion and Guard

Guard deliberately consumes the current actor's action:
- Player Guard completes the Player phase and signals the Companion phase.
- Doggo Guard consumes Doggo's current Companion action opportunity.
- A friendly Charm Yōma's Guard consumes that Yōma's own Companion slot.

Guard is a selected action, not an AI fallback or autonomous skill.

## Authority boundaries

- Player and Doggo persistent resources are written through Gameplay State Authority.
- Temporary participant vitals and conditions are written through Battle Authority.
- Turn Authority advances phases; executors do not independently advance the turn unless they are on a legacy direct command route.
- Skill Pool defines identity; Skill Ledger defines rules; execution authorities apply effects.
- Editors, catalogues, and UI command lists do not become gameplay authority.

## Known flow exceptions and incomplete routes

- Onmyōji Occultism/Purification commands remain outside the common Player action pipeline.
- General Player item/other actions do not yet have a complete executor.
- Subclass selection/progression is not implemented as a UI flow; the Player action authority reads `player.subclass`.
- Registered abilities without complete rules or execution handlers are rejected by the relevant Player eligibility authority.
- Spellbook Condition passives are stored but not yet applied through a complete passive-condition runtime.
