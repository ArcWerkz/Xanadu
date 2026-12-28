
"use strict";

const AUTHORITY_ID = "TURN";
const AUTHORITY_VERSION = "1.3.9";

const TURN_PHASES = Object.freeze({
    IDLE: "idle",
    PLAYER: "player",
    DOG: "dog",
    ENEMY: "enemy",
    ROUND_END: "round_end"
});

function createTurnAuthority(dependencies = {}) {
    const state = {
        status: "uninitialized",
        error: null,
        battle: null,
        unsubscribeBattle: null,

        phase: TURN_PHASES.IDLE,
        round: 0,
        activeActorId: null,
        activeActorIds: [],
        actionRequired: false,
        playerBonusActions: 0,
        pressTurns: {
            party: { initial: 0, remaining: 0 },
            enemy: { initial: 0, remaining: 0 }
        },

        advancing: false,
        revision: 0
    };

    let callbacks = {
        onPlayerTurn: null,
        onPlayerTurnEnd: null,
        onDogTurn: null,
        onEnemyTurn: null,
        onRoundEnd: null,
        onPhaseChange: null
    };

    /* =====================================================
       INTERNAL HELPERS
       ===================================================== */

    function clone(value) {
        return JSON.parse(JSON.stringify(value));
    }

    function setError(error) {
        state.error = error instanceof Error
            ? error.message
            : String(error);
    }

    function clearError() {
        state.error = null;
    }

    function getBattleState() {
        if (!state.battle) return null;

        const snapshot = state.battle.getState();

        return snapshot && typeof snapshot === "object"
            ? snapshot
            : null;
    }

    function getParticipants(snapshot = getBattleState()) {
        if (!snapshot || !Array.isArray(snapshot.participants)) {
            return [];
        }

        return snapshot.participants;
    }

    function isAlive(participant) {
        if (!participant || !participant.vitals) return false;

        const hp = participant.vitals.hp;

        return (Number.isFinite(hp) && hp > 0) ||
            (participant.id === "dog" && (participant.conditions || []).some(condition => condition.type === "dog_hibernating")) ||
            (participant.id === "hound" && participant.metadata?.humanForm === true);
    }

    function getLivingParticipant(id) {
        return getParticipants().find(participant =>
            participant.id === id && isAlive(participant)
        ) || null;
    }

    function getLivingEnemies() {
        return getParticipants().filter(participant =>
            participant.side === "enemy" && isAlive(participant)
        );
    }

    function isBattleActive() {
        return getBattleState()?.phase === "active";
    }

    function isTalkEncounter(snapshot = getBattleState()) {
        return snapshot?.metadata?.encounterType === "talk";
    }

    function publish() {
        state.revision += 1;

        if (typeof callbacks.onPhaseChange === "function") {
            try {
                callbacks.onPhaseChange(getState());
            } catch (error) {
                setError(error);
            }
        }
    }

    function setPhase(
        phase,
        activeActorId = null,
        activeActorIds = [],
        actionRequired = false
    ) {
        state.phase = phase;
        state.activeActorId = activeActorId;
        state.activeActorIds = [...activeActorIds];
        state.actionRequired = Boolean(actionRequired);

        publish();
    }

    function resetTurnState() {
        state.phase = TURN_PHASES.IDLE;
        state.round = 0;
        state.activeActorId = null;
        state.activeActorIds = [];
        state.actionRequired = false;
        state.playerBonusActions = 0;
        state.pressTurns = {
            party: { initial: 0, remaining: 0 },
            enemy: { initial: 0, remaining: 0 }
        };
        state.advancing = false;

        publish();
    }

    function invokeCallback(callback, payload, label) {
        if (typeof callback !== "function") return null;

        try {
            const result = callback(payload);

            if (result && typeof result.then === "function") {
                result.catch(error => {
                    setError(error);
                    publish();

                    console.error(
                        `[XANADU] ${label} callback failed:`,
                        error
                    );
                });
            }

            return result;
        } catch (error) {
            setError(error);
            publish();

            console.error(
                `[XANADU] ${label} callback failed:`,
                error
            );

            return null;
        }
    }

    /* =====================================================
       PHASE ENTRY
       ===================================================== */

    function initializePressTurnPools() {
        const participants = getParticipants();
        const partyCount = participants.filter(participant =>
            participant.side === "party" && isAlive(participant)
        ).length;
        const enemyCount = participants.filter(participant =>
            participant.side === "enemy" && isAlive(participant)
        ).length;
        state.pressTurns = {
            party: { initial: partyCount, remaining: partyCount },
            enemy: { initial: enemyCount, remaining: enemyCount }
        };
    }

    function spendPressTurns(side, count = 1) {
        if (side !== "party" && side !== "enemy") return 0;
        const amount = Math.max(0, Math.floor(Number(count) || 0));
        const pool = state.pressTurns[side];
        const spent = Math.min(pool.remaining, amount);
        pool.remaining -= spent;
        publish();
        return spent;
    }

    function consumePressTurn(side, count = 1) {
        if (!isBattleActive() || isTalkEncounter()) return 0;
        return spendPressTurns(side, count);
    }

    function beginPlayerPhase() {
        if (!isBattleActive()) {
            resetTurnState();
            return false;
        }

        const player = getLivingParticipant("player");

        if (!player) {
            setError(
                "Cannot begin Player phase: living Player participant not found."
            );

            setPhase(TURN_PHASES.IDLE);
            return false;
        }

        clearError();
        if (!isTalkEncounter()) initializePressTurnPools();

        setPhase(
            TURN_PHASES.PLAYER,
            player.id,
            [player.id],
            true
        );

        if (isTalkEncounter() && typeof callbacks.onPlayerTurn === "function") {
            invokeCallback(
                callbacks.onPlayerTurn,
                {
                    round: state.round,
                    participant: clone(player),
                    participantId: player.id,
                    battle: clone(getBattleState())
                },
                "Talker offering"
            );
        }

        return true;
    }

    function beginDogPhase() {
        if (!isBattleActive()) {
            resetTurnState();
            return false;
        }

        const companions = getParticipants().filter(participant =>
            participant.side === "party" &&
            (participant.id === "dog" || participant.id === "hound" || participant.category === "unit" || participant.metadata?.soulEtcherClone === true) &&
            isAlive(participant)
        );

        if (isTalkEncounter()) {
            return beginPlayerPhase();
        }

        if (companions.length === 0) {
            return beginEnemyPhase();
        }

        // Companion icons are consumed individually as each living
        // Companion reaches its slot in the shared Party phase.

        const activeCompanion = companions.find(participant =>
            participant.id === "dog"
        ) || companions[0];

        setPhase(
            TURN_PHASES.DOG,
            activeCompanion.id,
            companions.map(participant => participant.id),
            true
        );

        invokeCallback(
            callbacks.onDogTurn,
            {
                round: state.round,
                participant: clone(activeCompanion),
                participantId: activeCompanion.id,
                participants: clone(companions),
                complete: () => completeAction(activeCompanion.id)
            },
            "Companion turn"
        );

        return true;
    }

    function beginEnemyPhase() {
        if (!isBattleActive()) {
            resetTurnState();
            return false;
        }

        const enemies = getLivingEnemies();

        if (enemies.length === 0) {
            if (typeof state.battle.finishBattle !== "function") {
                resetTurnState();
                return false;
            }

            // Clear the completed encounter before publishing its end.
            // A synchronous battle-ended listener may immediately start a
            // Stalker follow-up; that new battle must own the fresh turn state.
            resetTurnState();

            state.battle.finishBattle({
                outcome: "victory",
                reason: "All hostile Yōma defeated."
            });

            // A chained encounter is already active if the battle-ended
            // listener started one. Treat that handoff as a successful phase
            // transition instead of reporting a failed Player action.
            return isBattleActive();
        }

        const enemyIds = enemies.map(enemy => enemy.id);
        state.pressTurns.enemy = {
            initial: enemies.length,
            remaining: enemies.length
        };

        setPhase(
            TURN_PHASES.ENEMY,
            null,
            enemyIds,
            true
        );

        invokeCallback(
            callbacks.onEnemyTurn,
            {
                round: state.round,
                participants: clone(enemies),
                participantIds: [...enemyIds],
                complete: completeEnemyTurn
            },
            "Enemy turn"
        );

        return true;
    }

    async function finishRound() {
        if (!isBattleActive()) {
            resetTurnState();
            return false;
        }

        setPhase(TURN_PHASES.ROUND_END);

        if (typeof callbacks.onRoundEnd === "function") {
            try {
                await callbacks.onRoundEnd({
                    round: state.round,
                    battle: getBattleState()
                });
            } catch (error) {
                setError(error);
                publish();

                console.error(
                    "[XANADU] Round-end callback failed:",
                    error
                );
            }
        }

        if (!isBattleActive()) {
            resetTurnState();
            return false;
        }

        state.round += 1;
        return beginPlayerPhase();
    }

    /* =====================================================
       BATTLE OBSERVATION
       ===================================================== */

    function handleBattleUpdate(snapshot) {
        if (!snapshot || typeof snapshot !== "object") return;

        if (snapshot.phase !== "active") {
            if (state.phase !== TURN_PHASES.IDLE) {
                resetTurnState();
            }

            return;
        }

        if (
            state.phase === TURN_PHASES.IDLE &&
            !state.advancing
        ) {
            state.round = 1;
            beginPlayerPhase();
        }
    }

    /* =====================================================
       TURN COMPLETION
       ===================================================== */

    async function completeAction(actorId) {
        if (state.advancing) return false;
        if (!isBattleActive()) return false;

        if (
            state.phase !== TURN_PHASES.PLAYER &&
            state.phase !== TURN_PHASES.DOG
        ) {
            return false;
        }

        if (
            typeof actorId !== "string" ||
            actorId !== state.activeActorId
        ) {
            setError(
                `Invalid turn completion actor: ${actorId || "missing actor ID"}.`
            );

            return false;
        }

        // Player actions require a living Player. A Companion can be
        // defeated or removed by its own scheduled action (for example,
        // Organelle's failed Absorb or Perfect Clone destabilization); that
        // completed action must still
        // advance the phase rather than strand the encounter.
        if (state.phase === TURN_PHASES.PLAYER && !getLivingParticipant(actorId)) {
            setError(
                `Cannot complete action: ${actorId} is not an active living participant.`
            );

            return false;
        }

        state.advancing = true;

        try {
            clearError();

            if (state.phase === TURN_PHASES.PLAYER) {
                if (!isTalkEncounter()) spendPressTurns("party", 1);
                state.advancing = false;
                if (isTalkEncounter()) {
                    state.round += 1;
                    return beginPlayerPhase();
                }
                if (state.playerBonusActions > 0) {
                    state.playerBonusActions -= 1;
                    const player = getLivingParticipant("player");
                    if (player) {
                        setPhase(TURN_PHASES.PLAYER, player.id, [player.id], true);
                        return true;
                    }
                }
                invokeCallback(
                    callbacks.onPlayerTurnEnd,
                    {
                        round: state.round,
                        participant: clone(getLivingParticipant("player")),
                        participantId: "player",
                        battle: clone(getBattleState())
                    },
                    "Player turn-end"
                );
                const advanced = beginDogPhase();
                return advanced || !isBattleActive();
            }

            if (state.phase === TURN_PHASES.DOG) {
                state.advancing = false;
                const advanced = beginEnemyPhase();
                return advanced || !isBattleActive();
            }

            return false;

        } finally {
            state.advancing = false;
        }
    }

    async function completeEnemyTurn() {
        if (state.advancing) return false;
        if (!isBattleActive()) return false;
        if (state.phase !== TURN_PHASES.ENEMY) return false;

        state.advancing = true;

        try {
            clearError();
            state.pressTurns.enemy.remaining = 0;
            publish();
            return await finishRound();
        } finally {
            state.advancing = false;
        }
    }

    async function skipCurrentPhase(actorId = null) {
        if (state.phase === TURN_PHASES.PLAYER) {
            return completeAction(actorId);
        }

        if (state.phase === TURN_PHASES.DOG) {
            return completeAction(actorId);
        }

        if (state.phase === TURN_PHASES.ENEMY) {
            return completeEnemyTurn();
        }

        return false;
    }

    /* =====================================================
       INITIALIZATION
       ===================================================== */

    function initialize(context = {}) {
        if (
            state.status === "initialized" ||
            state.status === "started"
        ) {
            return getStatus();
        }

        if (state.status === "failed") {
            throw new Error(state.error);
        }

        try {
            const battle =
                dependencies.battleAuthority ||
                context.getAuthority?.("battle") ||
                context.runtime?.getAuthority?.("battle");

            if (!battle) {
                throw new Error(
                    "[XANADU] Battle Authority is unavailable."
                );
            }

            for (const method of ["getState", "subscribe"]) {
                if (typeof battle[method] !== "function") {
                    throw new Error(
                        `[XANADU] Battle Authority is missing ${method}().`
                    );
                }
            }

            state.battle = battle;

            if (typeof dependencies.onPlayerTurn === "function") {
                callbacks.onPlayerTurn = dependencies.onPlayerTurn;
            }

            if (typeof dependencies.onPlayerTurnEnd === "function") {
                callbacks.onPlayerTurnEnd = dependencies.onPlayerTurnEnd;
            }

            if (typeof dependencies.onDogTurn === "function") {
                callbacks.onDogTurn = dependencies.onDogTurn;
            }

            if (typeof dependencies.onEnemyTurn === "function") {
                callbacks.onEnemyTurn = dependencies.onEnemyTurn;
            }

            if (typeof dependencies.onRoundEnd === "function") {
                callbacks.onRoundEnd = dependencies.onRoundEnd;
            }

            if (typeof dependencies.onPhaseChange === "function") {
                callbacks.onPhaseChange = dependencies.onPhaseChange;
            }

            state.unsubscribeBattle = battle.subscribe(
                handleBattleUpdate
            );

            state.status = "initialized";
            state.error = null;

            return getStatus();

        } catch (error) {
            if (typeof state.unsubscribeBattle === "function") {
                state.unsubscribeBattle();
            }

            state.unsubscribeBattle = null;
            state.battle = null;

            state.status = "failed";
            setError(error);

            throw error;
        }
    }

    /* =====================================================
       START
       ===================================================== */

    function start() {
        if (state.status === "started") {
            return getStatus();
        }

        if (state.status !== "initialized") {
            throw new Error(
                `[XANADU] Cannot start Turn Authority: ${state.status}.`
            );
        }

        state.status = "started";

        if (isBattleActive()) {
            state.round = 1;
            beginPlayerPhase();
        }

        return getStatus();
    }

    /* =====================================================
       STATE API
       ===================================================== */

    function getState() {
        return Object.freeze({
            phase: state.phase,
            round: state.round,
            activeActorId: state.activeActorId,
            activeActorIds: Object.freeze([
                ...state.activeActorIds
            ]),
            actionRequired: state.actionRequired,
            playerBonusActions: state.playerBonusActions,
            pressTurns: Object.freeze({
                party: Object.freeze({ ...state.pressTurns.party }),
                enemy: Object.freeze({ ...state.pressTurns.enemy })
            }),
            advancing: state.advancing,
            error: state.error,
            revision: state.revision
        });
    }

    function getCurrentPhase() {
        return state.phase;
    }

    function getActiveActor() {
        if (!state.activeActorId) return null;

        const participant = getParticipants().find(
            item => item.id === state.activeActorId
        );

        return participant ? clone(participant) : null;
    }

    function getActiveParticipants() {
        const activeIds = new Set(state.activeActorIds);

        return getParticipants()
            .filter(participant => activeIds.has(participant.id))
            .map(clone);
    }

    function grantPlayerBonusAction(count = 1) {
        const amount = Math.max(0, Math.floor(Number(count) || 0));
        if (state.phase !== TURN_PHASES.PLAYER || !isBattleActive() || amount < 1) return false;
        state.playerBonusActions += amount;
        state.pressTurns.party.initial += amount;
        state.pressTurns.party.remaining += amount;
        publish();
        return true;
    }

    function isPlayerTurn() {
        return state.phase === TURN_PHASES.PLAYER;
    }

    function isDogTurn() {
        return state.phase === TURN_PHASES.DOG;
    }

    function isEnemyTurn() {
        return state.phase === TURN_PHASES.ENEMY;
    }

    function isRoundEnd() {
        return state.phase === TURN_PHASES.ROUND_END;
    }

    function getStatus() {
        return Object.freeze({
            id: AUTHORITY_ID,
            version: AUTHORITY_VERSION,
            status: state.status,
            ready:
                state.status === "initialized" ||
                state.status === "started",
            phase: state.phase,
            round: state.round,
            activeActorId: state.activeActorId,
            activeActorCount: state.activeActorIds.length,
            actionRequired: state.actionRequired,
            pressTurns: Object.freeze({
                party: Object.freeze({ ...state.pressTurns.party }),
                enemy: Object.freeze({ ...state.pressTurns.enemy })
            }),
            battleConnected: Boolean(state.battle),
            error: state.error
        });
    }

    /* =====================================================
       SHUTDOWN
       ===================================================== */

    function shutdown() {
        if (typeof state.unsubscribeBattle === "function") {
            state.unsubscribeBattle();
        }

        state.unsubscribeBattle = null;
        state.battle = null;

        callbacks = {
            onPlayerTurn: null,
            onPlayerTurnEnd: null,
            onDogTurn: null,
            onEnemyTurn: null,
            onRoundEnd: null,
            onPhaseChange: null
        };

        state.phase = TURN_PHASES.IDLE;
        state.round = 0;
        state.activeActorId = null;
        state.activeActorIds = [];
        state.actionRequired = false;
        state.playerBonusActions = 0;
        state.advancing = false;
        state.error = null;
        state.status = "uninitialized";
        state.revision += 1;
    }

    return Object.freeze({
        id: AUTHORITY_ID,
        version: AUTHORITY_VERSION,

        initialize,
        start,
        shutdown,
        getStatus,

        getState,
        getCurrentPhase,
        getActiveActor,
        getActiveParticipants,

        isPlayerTurn,
        grantPlayerBonusAction,
        consumePressTurn,
        isDogTurn,
        isEnemyTurn,
        isRoundEnd,

        completeAction,
        completeEnemyTurn,
        skipCurrentPhase
    });
}

export {
    TURN_PHASES,
    createTurnAuthority
};

export default createTurnAuthority;
