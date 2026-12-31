"use strict";

/*
 * XANADU AUDIO EVENT CATALOGUE
 *
 * Stable semantic event vocabulary derived from the World movement,
 * Player action, Battle/Turn, and Gameplay State dossiers.
 *
 * This catalogue defines event identity and timing semantics only.
 * It does not register playback routes, bind cue assets, subscribe to
 * gameplay authorities, or dispatch events.
 */

const EVENT = (id, domain, kind, timing, description) => Object.freeze({
    id,
    domain,
    kind,
    timing,
    description
});

export const AUDIO_EVENT_CATALOGUE_VERSION = "1.0.0";

export const AUDIO_EVENT_CATALOGUE = Object.freeze({
    world: Object.freeze({
        stepAccepted: EVENT(
            "world.player.step.accepted", "world", "sfx",
            "After World Authority accepts and commits a valid one-tile Player step.",
            "Logical movement succeeded. This is not a footfall/contact cue."
        ),
        turnCommitted: EVENT(
            "world.player.turn.committed", "world", "sfx",
            "After a valid stationary quarter-turn or 180-degree turn is committed.",
            "Discrete facing change; do not emit for rejected input or camera-only Eye movement."
        ),
        doorUnlocked: EVENT(
            "world.door.unlocked", "world", "sfx",
            "After World Authority commits a locked door becoming unlocked.",
            "A key or valid world action changed the door state; not emitted for a wrong key or failed attempt."
        ),
        doorOpened: EVENT(
            "world.door.opened", "world", "sfx",
            "After World Authority commits a door opening or a sealed/hidden door being released.",
            "One-shot world door movement cue; not emitted for blocked, damaged, or already-open doors."
        ),
        doorDamaged: EVENT(
            "world.door.damaged", "world", "sfx",
            "After World Authority commits a door becoming damaged and impassable.",
            "A discrete impact/crack cue; not emitted for failed lockpicks or repeat damage."
        ),
        chestOpened: EVENT(
            "world.chest.opened", "world", "sfx",
            "After World Authority commits a chest being depleted/opened.",
            "Covers successful loot opening and chest-triggered manifestation; not a generic interaction attempt."
        ),
        chestDestroyed: EVENT(
            "world.chest.destroyed", "world", "sfx",
            "After World Authority commits chest destruction.",
            "One-shot break/debris cue; not emitted for a failed destruction attempt."
        ),
        falseWallDestroyed: EVENT(
            "world.structure.false-wall.destroyed", "world", "sfx",
            "After World Authority removes a registered false wall.",
            "One-shot masonry/structure break cue."
        ),
        candleExtinguished: EVENT(
            "world.candle.extinguished", "world", "sfx",
            "After World Authority commits a candle being extinguished.",
            "Small one-shot wick/gust cue; not emitted for an already-extinguished candle."
        )
    }),

    player: Object.freeze({
        footfallContact: EVENT(
            "player.footfall.contact", "player", "sfx",
            "At the actual foot/ground contact marker in the movement animation.",
            "One-shot Player-owned footstep. Surface context may be supplied by the caller when available; never infer it in the audio layer."
        ),
        actionDeclared: EVENT(
            "player.action.declared", "player", "sfx",
            "After the selected Player action has passed the declaration/validation boundary and is submitted for execution.",
            "Optional declaration/effort cue. Must not be confused with command-menu opening or target selection."
        ),
        actionResolved: EVENT(
            "player.action.resolved", "player", "sfx",
            "After the Player action resolver returns a valid resolved result.",
            "Generic resolution event. Prefer a more specific ability/impact/status event when the sound represents a concrete effect."
        ),
        actionRejected: EVENT(
            "player.action.rejected", "player", "sfx",
            "When the action pipeline rejects an invalid or unavailable Player action.",
            "Optional UI/feedback cue; must not imply an action executed or a turn was consumed."
        ),
        abilityActivated: EVENT(
            "player.ability.activated", "player", "sfx",
            "When a Player ability's execution handler confirms activation.",
            "Discrete Player-owned ability cue; not emitted on menu selection."
        ),
        reactionHurt: EVENT(
            "player.reaction.hurt", "player", "sfx",
            "When the Player receives positive damage and the reaction is committed.",
            "Player vocalization/reaction one-shot."
        ),
        reactionDefeated: EVENT(
            "player.reaction.defeated", "player", "sfx",
            "When Player defeat is committed by the battle resolution path.",
            "Player-owned defeat vocalization/reaction."
        ),
        equipmentEquipped: EVENT(
            "player.equipment.equipped", "player", "sfx",
            "After the equipment transaction succeeds.",
            "Player equipment handling cue; do not emit for a failed or cancelled transaction."
        ),
        equipmentUnequipped: EVENT(
            "player.equipment.unequipped", "player", "sfx",
            "After the unequip transaction succeeds.",
            "Player equipment handling cue; do not emit for a failed or cancelled transaction."
        )
    }),

    battle: Object.freeze({
        encounterStarted: EVENT(
            "battle.encounter.started", "battle", "music",
            "When a standard Mob encounter is committed as active.",
            "Mob encounters currently have no sampled music route, so the scene controller fades exploration music out."
        ),
        stalkerEncounterStarted: EVENT(
            "battle.encounter.stalker.started", "battle", "music",
            "When a Stalker encounter is committed as active.",
            "Routes the registered Stalker theme; separate from ordinary phase transitions."
        ),
        bossEncounterStarted: EVENT(
            "battle.encounter.boss.started", "battle", "music",
            "When a Boss encounter is committed as active.",
            "Boss encounters currently have no sampled music route, so the scene controller fades exploration music out."
        ),
        ambushPresented: EVENT(
            "battle.encounter.ambush.presented", "battle", "sfx",
            "When the ambush presentation is actually presented.",
            "Distinct encounter-start presentation; not a generic Enemy phase event."
        ),
        bossEntryPresented: EVENT(
            "battle.encounter.boss-entry.presented", "battle", "sfx",
            "When the boss-entry presentation is actually presented.",
            "Distinct boss-entry stinger; only use for a dossier-defined boss entry."
        ),
        playerPhaseEntered: EVENT(
            "battle.phase.player.entered", "battle", "sfx",
            "After the Player phase has been committed, presented, and its phase-entry gate released.",
            "Phase event; not emitted on ordinary state publications within the same phase."
        ),
        companionPhaseEntered: EVENT(
            "battle.phase.companion.entered", "battle", "sfx",
            "After the Companion phase has been committed, presented, and its phase-entry gate released.",
            "One phase event per phase, not one per Companion actor."
        ),
        enemyPhaseEntered: EVENT(
            "battle.phase.enemy.entered", "battle", "sfx",
            "After the Enemy phase has been committed, presented, and its phase-entry gate released.",
            "One phase event per phase, not one per hostile actor."
        ),
        roundEndEntered: EVENT(
            "battle.phase.round-end.entered", "battle", "sfx",
            "When the committed Round End phase is released for its round-end callbacks.",
            "Distinct from individual condition/damage tick events."
        ),
        actorActionStarted: EVENT(
            "battle.actor.action.started", "battle", "sfx",
            "At the beginning of an eligible registered participant's actual action.",
            "Generic actor cue; actor family/identity may be supplied as event context."
        ),
        actionImpact: EVENT(
            "battle.action.impact", "battle", "sfx",
            "At the resolved impact/effect moment, after target and action execution rules determine that an impact occurred.",
            "Use per impact when multiple targets have independently resolved impacts. Never fire at command selection."
        ),
        actionMissed: EVENT(
            "battle.action.missed", "battle", "sfx",
            "When an executed action resolves with the missed outcome.",
            "Miss feedback; distinct from validation rejection."
        ),
        participantDamaged: EVENT(
            "battle.participant.damaged", "battle", "sfx",
            "After positive damage is applied to a registered battle participant.",
            "Damage reaction/impact context; avoid duplicating the same sound through both impact and damage routes without an explicit mix decision."
        ),
        participantHealed: EVENT(
            "battle.participant.healed", "battle", "sfx",
            "After a positive healing/resource restoration effect is committed.",
            "Discrete restoration cue; only for a successful applied effect."
        ),
        participantDefeated: EVENT(
            "battle.participant.defeated", "battle", "sfx",
            "When the participant's defeat is committed and recorded.",
            "One-shot defeat cue; do not emit repeatedly during paced presentation or duplicate defeat reports."
        ),
        statusApplied: EVENT(
            "battle.status.applied", "battle", "sfx",
            "When a condition/status is successfully applied to a participant.",
            "One-shot application cue. Burn's flame-billow/ignition belongs here."
        ),
        statusTick: EVENT(
            "battle.status.tick", "battle", "sfx",
            "When a periodic status effect actually applies its scheduled tick.",
            "Optional one-shot tick cue. Never use this as a substitute for a sustained loop."
        ),
        statusExpired: EVENT(
            "battle.status.expired", "battle", "sfx",
            "When a condition/status is removed at its authoritative expiry boundary.",
            "Discrete expiry cue; not emitted merely because a duration is displayed."
        ),
        statusResisted: EVENT(
            "battle.status.resisted", "battle", "sfx",
            "When an attempted condition/status application is authoritatively resisted.",
            "Optional resistance feedback; distinct from an action miss."
        ),
        victoryPresented: EVENT(
            "battle.encounter.victory.presented", "battle", "music",
            "When encounter victory is resolved and the victory/results presentation begins.",
            "Victory presentation lifecycle; reward details remain in the results screen."
        ),
        defeatPresented: EVENT(
            "battle.encounter.defeat.presented", "death", "music",
            "When encounter defeat is resolved and the defeat/run-results presentation begins.",
            "Defeat lifecycle; distinct from the Player hurt/defeated reaction."
        ),
        escapeResolved: EVENT(
            "battle.encounter.escape.resolved", "battle", "sfx",
            "When the escape outcome is committed.",
            "Escape resolution cue; do not emit on escape command selection."
        ),
        chainedEncounterStarted: EVENT(
            "battle.encounter.chain.started", "battle", "sfx",
            "When the next encounter in a chained handoff is committed as active.",
            "Distinct from ordinary phase entry and ordinary encounter start."
        )
    }),

    presentation: Object.freeze({
        menuNavigated: EVENT(
            "presentation.front-end.menu.navigated", "frontEnd", "sfx",
            "When keyboard, controller, or pointer navigation changes the active menu item.",
            "Short procedural-friendly navigation feedback; do not emit for every pointer movement."
        ),
        menuItemSelected: EVENT(
            "presentation.front-end.menu.item.selected", "frontEnd", "sfx",
            "When a menu item becomes the committed selection.",
            "Selection feedback is distinct from confirming or activating the item."
        ),
        menuConfirmed: EVENT(
            "presentation.front-end.menu.confirmed", "frontEnd", "sfx",
            "When a valid menu action is activated.",
            "Confirmation feedback; do not emit for disabled or rejected actions."
        ),
        menuBack: EVENT(
            "presentation.front-end.menu.back", "frontEnd", "sfx",
            "When a menu back/cancel navigation action is accepted.",
            "Back/cancel feedback; not emitted for ignored input."
        ),
        menuItemDisabled: EVENT(
            "presentation.front-end.menu.item.disabled", "frontEnd", "sfx",
            "When the user attempts to activate a visibly disabled menu item.",
            "Disabled feedback; do not emit merely because an item is disabled on screen."
        ),
        frontEndEntered: EVENT(
            "presentation.front-end.entered", "frontEnd", "music",
            "When the front-end scene becomes the active presentation.",
            "Candidate route for the registered front-end music."
        ),
        mapEntered: EVENT(
            "presentation.map.entered", "map", "music",
            "When a Map/World scene becomes active after its transition commits.",
            "Candidate route for exploration music; do not restart on every ordinary world state update."
        ),
        deathResultsEntered: EVENT(
            "presentation.death-results.entered", "death", "music",
            "When the defeat/run-results presentation is entered.",
            "Choose the appropriate registered Death track through route configuration; the event itself does not choose one."
        )
    })
});

export function getAudioEvent(eventId) {
    if (typeof eventId !== "string" || !eventId.trim()) return null;
    const target = eventId.trim();
    for (const group of Object.values(AUDIO_EVENT_CATALOGUE)) {
        for (const value of Object.values(group)) {
            if (value?.id === target) return value;
        }
    }
    return null;
}

export function getAudioEventIds() {
    return Object.freeze(
        Object.values(AUDIO_EVENT_CATALOGUE)
            .flatMap(group => Object.values(group).map(value => value.id))
    );
}

export default AUDIO_EVENT_CATALOGUE;
