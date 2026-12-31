
"use strict";

const AUTHORITY_ID = "TURN";
const AUTHORITY_VERSION = "1.3.25";

const TURN_STAGES = Object.freeze({
    IDLE: "idle",
    TURN_PROMPT: "turn_prompt",
    ACTION_SELECTION: "action_selection",
    ACTION_DECLARATION: "action_declaration",
    ACTION_EXECUTION: "action_execution",
    ACTION_RESOLUTION: "action_resolution",
    ROUND_END: "round_end",
    RESULTS: "results"
});

const TURN_PHASES = Object.freeze({
    IDLE: "idle",
    PLAYER: "player",
    DOG: "dog",
    ENEMY: "enemy",
    ROUND_END: "round_end",
    LOSS: "loss"
});

function createTurnAuthority(dependencies = {}) {
    const state = {
        status: "uninitialized",
        error: null,
        battle: null,
        unsubscribeBattle: null,

        phase: TURN_PHASES.IDLE,
        stage: TURN_STAGES.IDLE,
        currentAction: null,
        actionSequence: 0,
        round: 0,
        activeActorId: null,
        activeActorIds: [],
        actionRequired: false,
        playerBonusActions: 0,
        playerActionConsumed: false,
        pressTurns: {
            party: { total: 0, remaining: 0, spent: 0, bonus: 0, glyphs: [] },
            enemy: { total: 0, remaining: 0, spent: 0, bonus: 0, glyphs: [] }
        },

        advancing: false,
        endingBattle: false,
        revision: 0
    };

    const subscribers = new Set();
    let phaseEntryGateToken = 0;
    let phaseEntryHeld = false;
    const pendingPhaseCallbacks = [];

    let callbacks = {
        onPlayerTurn: null,
        onPlayerTurnEnd: null,
        onDogTurn: null,
        onEnemyTurn: null,
        onRoundEnd: null,
        onPhaseChange: null,
        onActorPrompt: null,
        onActionDeclaration: null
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
        if (!participant || !participant.vitals ||
            participant.active === false || participant.eligibleToAct === false) return false;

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

    function isEnemyAlive(participant) {
        return participant?.side === "enemy" &&
            Number.isFinite(participant.vitals?.hp) &&
            participant.vitals.hp > 0;
    }

    function getLivingEnemies() {
        return getParticipants().filter(isEnemyAlive);
    }

    function getLivingSideCount(side) {
        return getParticipants().filter(participant =>
            participant.side === side &&
            (side === "enemy" ? isEnemyAlive(participant) : isAlive(participant))
        ).length;
    }

    function getLivingActorIds(side) {
        return getParticipants().filter(participant =>
            participant.side === side &&
            (side === "enemy" ? isEnemyAlive(participant) : isAlive(participant))
        ).map(participant => participant.id);
    }

    function resetPressTurnPool(side, count = 0, actorIds = null) {
        const total = Math.max(0, Math.floor(Number(count) || 0));
        const ids = Array.isArray(actorIds) ? actorIds : getLivingActorIds(side).slice(0, total);
        const glyphs = ids.slice(0, total).map(actorId => ({ actorId, spent: false, bonus: false }));
        state.pressTurns[side] = { total: glyphs.length, remaining: glyphs.length, spent: 0, bonus: 0, glyphs };
    }

    function clearPressTurnPools() {
        resetPressTurnPool("party", 0, []);
        resetPressTurnPool("enemy", 0, []);
    }

    function reconcilePartyPressTurns(companionIds) {
        const pool = state.pressTurns.party;
        const spentGlyphs = pool.glyphs.filter(glyph => glyph.spent);
        const remainingIds = Array.isArray(companionIds) ? companionIds : [];
        const remainingGlyphs = remainingIds.map(actorId => {
            const existing = pool.glyphs.find(glyph => glyph.actorId === actorId && !glyph.spent);
            return existing || { actorId, spent: false, bonus: false };
        });
        const bonusGlyphs = pool.glyphs.filter(glyph => glyph.bonus && !glyph.spent &&
            !remainingIds.includes(glyph.actorId));
        pool.glyphs = [...spentGlyphs, ...remainingGlyphs, ...bonusGlyphs];
        pool.spent = spentGlyphs.length;
        pool.remaining = pool.glyphs.length - pool.spent;
        pool.total = pool.glyphs.length;
        pool.bonus = pool.glyphs.filter(glyph => glyph.bonus).length;
    }

    function addPressTurnActions(side, count = 1, actorId = null) {
        const pool = state.pressTurns[side];
        const amount = Math.max(0, Math.floor(Number(count) || 0));
        if (!pool || amount < 1 || typeof actorId !== "string" || !actorId.trim()) return false;
        for (let index = 0; index < amount; index += 1) {
            pool.glyphs.push({ actorId, spent: false, bonus: true });
        }
        pool.total += amount;
        pool.remaining += amount;
        pool.bonus += amount;
        return true;
    }

    function consumePressTurnActionInternal(side, actorId) {
        const pool = state.pressTurns[side];
        if (!pool || pool.remaining < 1 || typeof actorId !== "string") return false;
        const glyph = pool.glyphs.find(item => item.actorId === actorId && !item.spent);
        if (!glyph) return false;
        glyph.spent = true;
        pool.remaining -= 1;
        pool.spent += 1;
        return true;
    }

    function consumePressTurnAction(side, actorId = null) {
        if (!isBattleActive() || typeof actorId !== "string" || !actorId.trim()) return false;
        if (side === "party") {
            if (state.phase === TURN_PHASES.PLAYER) {
                if (actorId !== "player" || state.playerActionConsumed) return false;
            } else if (state.phase === TURN_PHASES.DOG) {
                if (!state.activeActorIds.includes(actorId)) return false;
            } else return false;
        }
        if (side === "enemy" && (state.phase !== TURN_PHASES.ENEMY || !state.activeActorIds.includes(actorId))) return false;
        const consumed = consumePressTurnActionInternal(side, actorId);
        if (consumed) {
            if (side === "party" && state.phase === TURN_PHASES.PLAYER && actorId === "player") {
                state.playerActionConsumed = true;
            }
            publish();
        }
        return consumed;
    }

    function refundPressTurnAction(side, actorId = null) {
        if (side !== "party" || state.phase !== TURN_PHASES.PLAYER ||
            actorId !== "player" || !state.playerActionConsumed || !isBattleActive()) return false;
        const pool = state.pressTurns.party;
        const glyph = pool.glyphs.find(item => item.actorId === actorId && item.spent);
        if (!glyph) return false;
        glyph.spent = false;
        pool.remaining += 1;
        pool.spent = Math.max(0, pool.spent - 1);
        state.playerActionConsumed = false;
        publish();
        return true;
    }

    function setActiveActor(actorId) {
        if (!isBattleActive() || typeof actorId !== "string" || !actorId.trim()) return false;
        if (!state.activeActorIds.includes(actorId)) return false;
        if (state.activeActorId === actorId) return true;
        state.activeActorId = actorId;
        state.stage = TURN_STAGES.TURN_PROMPT;
        state.currentAction = null;
        state.actionSequence += 1;
        publish();
        return true;
    }

    function setActionStage(stage) {
        if (!Object.values(TURN_STAGES).includes(stage)) return false;
        state.stage = stage;
        if (stage !== TURN_STAGES.ACTION_DECLARATION && stage !== TURN_STAGES.ACTION_EXECUTION && stage !== TURN_STAGES.ACTION_RESOLUTION) {
            state.currentAction = null;
        }
        publish();
        return true;
    }

    async function presentActorPrompt(participant = getActiveActor()) {
        if (!participant || !isBattleActive() || participant.id !== state.activeActorId) return false;
        const sequence = ++state.actionSequence;
        state.stage = TURN_STAGES.TURN_PROMPT;
        state.currentAction = null;
        publish();
        if (typeof callbacks.onActorPrompt === "function") {
            try {
                await callbacks.onActorPrompt({
                    round: state.round,
                    phase: state.phase,
                    stage: TURN_STAGES.TURN_PROMPT,
                    actorName: participant.name || participant.id,
                    participant: clone(participant),
                    participantId: participant.id
                });
            } catch (error) {
                console.warn("[XANADU] Actor turn prompt presentation failed:", error);
            }
        }
        if (sequence !== state.actionSequence || !isBattleActive()) return false;
        state.stage = TURN_STAGES.ACTION_SELECTION;
        publish();
        return true;
    }

    async function runDeclaredAction(actorId, action = {}, executor) {
        if (typeof executor !== "function") throw new TypeError("Declared combat action requires an executor.");
        if (!isBattleActive() || actorId !== state.activeActorId) throw new Error("Declared combat action does not belong to the active actor.");
        if (state.stage !== TURN_STAGES.ACTION_SELECTION) throw new Error("Combat action cannot be declared outside the action-selection stage.");
        const participant = getParticipants().find(item => item.id === actorId);
        if (!participant) throw new Error("Declared combat action actor is unavailable.");
        const sequence = ++state.actionSequence;
        const actionId = String(action.actionId || action.id || "action");
        const actionName = String(action.actionName || action.name || actionId.replace(/[_-]+/g, " ").replace(/\b\w/g, letter => letter.toUpperCase()));
        state.currentAction = {
            actorId,
            actorName: participant.name || actorId,
            side: participant.side || null,
            actionId,
            actionName,
            targetName: action.targetName ? String(action.targetName) : null
        };
        state.stage = TURN_STAGES.ACTION_DECLARATION;
        publish();
        if (typeof callbacks.onActionDeclaration === "function") {
            try {
                await callbacks.onActionDeclaration({
                    ...state.currentAction,
                    round: state.round,
                    phase: state.phase,
                    stage: TURN_STAGES.ACTION_DECLARATION
                });
            } catch (error) {
                console.warn("[XANADU] Combat action declaration presentation failed:", error);
            }
        }
        if (sequence !== state.actionSequence || !isBattleActive() || state.activeActorId !== actorId) return null;
        state.stage = TURN_STAGES.ACTION_EXECUTION;
        publish();
        try {
            const result = await executor();
            if (sequence === state.actionSequence && isBattleActive()) {
                if (result === false || result?.turnConsumed === false) {
                    state.stage = TURN_STAGES.ACTION_SELECTION;
                    state.currentAction = null;
                } else {
                    state.stage = TURN_STAGES.ACTION_RESOLUTION;
                }
                publish();
            }
            return result;
        } catch (error) {
            if (sequence === state.actionSequence && isBattleActive()) {
                state.stage = TURN_STAGES.ACTION_SELECTION;
                state.currentAction = null;
                publish();
            }
            throw error;
        }
    }

    function grantCompanionBonusAction(count = 1, actorId = state.activeActorId) {
        if (state.phase !== TURN_PHASES.DOG || !isBattleActive()) return false;
        const granted = addPressTurnActions("party", count, actorId);
        if (granted) publish();
        return granted;
    }

    function isBattleActive() {
        return getBattleState()?.phase === "active";
    }

    function isTalkEncounter(snapshot = getBattleState()) {
        return snapshot?.metadata?.encounterType === "talk";
    }

    function notifySubscribers(snapshot = getState()) {
        for (const subscriber of subscribers) {
            try { subscriber(snapshot, state.revision); }
            catch (error) { console.error("[XANADU] Turn subscriber error:", error); }
        }
    }

    function publish() {
        state.revision += 1;
        const snapshot = getState();
        // Persistence subscribers observe the exact phase-opening state before
        // interface/gameplay callbacks can immediately consume or advance it.
        notifySubscribers(snapshot);
        if (typeof callbacks.onPhaseChange === "function") {
            try { callbacks.onPhaseChange(snapshot); } catch (error) { setError(error); }
        }
    }

    function setPhase(
        phase,
        activeActorId = null,
        activeActorIds = [],
        actionRequired = false
    ) {
        state.phase = phase;
        state.stage = phase === TURN_PHASES.IDLE ? TURN_STAGES.IDLE :
            phase === TURN_PHASES.ROUND_END ? TURN_STAGES.ROUND_END :
            phase === TURN_PHASES.LOSS ? TURN_STAGES.RESULTS : TURN_STAGES.TURN_PROMPT;
        state.currentAction = null;
        state.actionSequence += 1;
        state.activeActorId = activeActorId;
        state.activeActorIds = [...activeActorIds];
        state.actionRequired = Boolean(actionRequired);

        publish();
    }

    function resetTurnState() {
        cancelPhaseEntry();
        state.phase = TURN_PHASES.IDLE;
        state.stage = TURN_STAGES.IDLE;
        state.currentAction = null;
        state.actionSequence += 1;
        state.round = 0;
        state.activeActorId = null;
        state.activeActorIds = [];
        state.actionRequired = false;
        state.playerBonusActions = 0;
        state.playerActionConsumed = false;
        clearPressTurnPools();
        state.advancing = false;
        state.endingBattle = false;

        publish();
    }

    function invokeCallbackNow(callback, payload, label) {
        if (typeof callback !== "function") return null;
        try {
            const result = callback(payload);
            if (result && typeof result.then === "function") {
                result.catch(error => {
                    setError(error);
                    publish();
                    console.error(`[XANADU] ${label} callback failed:`, error);
                });
            }
            return result;
        } catch (error) {
            setError(error);
            publish();
            console.error(`[XANADU] ${label} callback failed:`, error);
            return null;
        }
    }

    function invokeCallback(callback, payload, label) {
        if (typeof callback !== "function") return null;
        if (!phaseEntryHeld) return invokeCallbackNow(callback, payload, label);
        return new Promise(resolve => pendingPhaseCallbacks.push({ callback, payload, label, resolve }));
    }

    function holdPhaseEntry() {
        phaseEntryGateToken += 1;
        phaseEntryHeld = true;
        return phaseEntryGateToken;
    }

    function isPhaseEntryHeld(token = null) {
        return phaseEntryHeld && (token === null || token === phaseEntryGateToken);
    }

    function releasePhaseEntry(token) {
        if (!isPhaseEntryHeld(token)) return false;
        phaseEntryHeld = false;
        const pending = pendingPhaseCallbacks.splice(0);
        for (const entry of pending) {
            Promise.resolve(invokeCallbackNow(entry.callback, entry.payload, entry.label))
                .then(entry.resolve, entry.resolve);
        }
        return true;
    }

    function cancelPhaseEntry(token = null) {
        if (token !== null && token !== phaseEntryGateToken) return false;
        phaseEntryGateToken += 1;
        phaseEntryHeld = false;
        const pending = pendingPhaseCallbacks.splice(0);
        for (const entry of pending) entry.resolve(null);
        return true;
    }

    /* =====================================================
       PHASE ENTRY
       ===================================================== */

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

        if (isTalkEncounter()) {
            clearPressTurnPools();
        } else {
            resetPressTurnPool("party", getLivingSideCount("party"));
            resetPressTurnPool("enemy", getLivingSideCount("enemy"));
        }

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

        reconcilePartyPressTurns(companions.map(participant => participant.id));

        if (companions.length === 0) {
            return beginEnemyPhase();
        }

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
                // The active companion changes as the ordered slots resolve.
                // Resolve against the current actor, not the first companion captured at phase entry.
                complete: () => completeAction(state.activeActorId)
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

        resetPressTurnPool("enemy", enemies.length);
        const enemyIds = enemies.map(enemy => enemy.id);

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
        const roundEndGateToken = phaseEntryGateToken;

        if (typeof callbacks.onRoundEnd === "function") {
            try {
                await invokeCallback(
                    callbacks.onRoundEnd,
                    { round: state.round, battle: getBattleState() },
                    "Round-end"
                );
            } catch (error) {
                setError(error);
                publish();
                console.error("[XANADU] Round-end callback failed:", error);
            }
        }

        if (roundEndGateToken !== phaseEntryGateToken) return false;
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

    function reconcileEnemyPressTurns(livingEnemies) {
        const pool = state.pressTurns.enemy;
        const aliveIds = new Set(livingEnemies.map(participant => participant.id));
        const glyphs = pool.glyphs.filter(glyph => aliveIds.has(glyph.actorId));
        for (const participant of livingEnemies) {
            if (!glyphs.some(glyph => glyph.actorId === participant.id)) {
                glyphs.push({ actorId: participant.id, spent: false, bonus: false });
            }
        }
        pool.glyphs = glyphs;
        pool.total = glyphs.length;
        pool.spent = glyphs.reduce((count, glyph) => count + (glyph.spent ? 1 : 0), 0);
        pool.remaining = pool.total - pool.spent;
        pool.bonus = glyphs.reduce((count, glyph) => count + (glyph.bonus ? 1 : 0), 0);

        if (state.phase === TURN_PHASES.ENEMY) {
            state.activeActorIds = state.activeActorIds.filter(id => aliveIds.has(id));
            if (state.activeActorId && !aliveIds.has(state.activeActorId)) {
                state.activeActorId = state.activeActorIds[0] || null;
            }
        }
    }

    function enterLossState() {
        if (state.phase === TURN_PHASES.LOSS && state.stage === TURN_STAGES.RESULTS) return false;
        cancelPhaseEntry();
        state.phase = TURN_PHASES.LOSS;
        state.stage = TURN_STAGES.RESULTS;
        state.currentAction = null;
        state.actionSequence += 1;
        state.activeActorId = null;
        state.activeActorIds = [];
        state.actionRequired = false;
        state.playerBonusActions = 0;
        state.playerActionConsumed = false;
        clearPressTurnPools();
        state.advancing = false;
        state.endingBattle = false;
        clearError();
        publish();
        return true;
    }

    function handleBattleUpdate(snapshot, eventType = "") {
        if (!snapshot || typeof snapshot !== "object") return;

        if (snapshot.result?.outcome === "defeat" &&
            (snapshot.phase === "defeat" || snapshot.phase === "ended")) {
            enterLossState();
            return;
        }

        if (snapshot.phase !== "active") {
            if (state.phase !== TURN_PHASES.IDLE) resetTurnState();
            return;
        }

        // Participant vitals are authoritative. Reconcile enemy Press Turn
        // glyphs on each vitals/removal update instead of waiting for the
        // next enemy phase to discover that an actor has died.
        if (snapshot.metadata?.encounterType !== "talk" &&
            (eventType === "participant-updated" || eventType === "participant-removed")) {
            const livingEnemies = (snapshot.participants || []).filter(isEnemyAlive);
            reconcileEnemyPressTurns(livingEnemies);

            // CORE owns encounter resolution so pending rewards and terminal
            // effects drain before Battle Authority is allowed to finish.
            publish();
        }

        if (state.phase === TURN_PHASES.IDLE && !state.advancing) {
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

        if (state.phase === TURN_PHASES.PLAYER && !isTalkEncounter()) {
            if (!state.playerActionConsumed) {
                setError("Player action completion rejected: its Party Press Turn icon was not consumed at action start.");
                publish();
                return false;
            }
            state.playerActionConsumed = false;
        }

        state.advancing = true;

        try {
            clearError();

            if (state.phase === TURN_PHASES.PLAYER) {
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
                        await presentActorPrompt(player);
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
            if (typeof dependencies.onActorPrompt === "function") {
                callbacks.onActorPrompt = dependencies.onActorPrompt;
            }
            if (typeof dependencies.onActionDeclaration === "function") {
                callbacks.onActionDeclaration = dependencies.onActionDeclaration;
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
            stage: state.stage,
            currentAction: state.currentAction ? Object.freeze({ ...state.currentAction }) : null,
            round: state.round,
            activeActorId: state.activeActorId,
            activeActorIds: Object.freeze([
                ...state.activeActorIds
            ]),
            actionRequired: state.actionRequired,
            playerBonusActions: state.playerBonusActions,
            playerActionConsumed: state.playerActionConsumed,
            pressTurns: Object.freeze({
                party: Object.freeze({ ...state.pressTurns.party, glyphs: Object.freeze(state.pressTurns.party.glyphs.map(glyph => Object.freeze({ ...glyph }))) }),
                enemy: Object.freeze({ ...state.pressTurns.enemy, glyphs: Object.freeze(state.pressTurns.enemy.glyphs.map(glyph => Object.freeze({ ...glyph }))) })
            }),
            advancing: state.advancing,
            endingBattle: state.endingBattle,
            error: state.error,
            revision: state.revision
        });
    }


    function getPersistenceSnapshot() {
        return {
            phase: state.phase, round: state.round, activeActorId: state.activeActorId,
            activeActorIds: [...state.activeActorIds], actionRequired: state.actionRequired,
            playerBonusActions: state.playerBonusActions, playerActionConsumed: state.playerActionConsumed,
            pressTurns: { party: { ...state.pressTurns.party, glyphs: state.pressTurns.party.glyphs.map(glyph => ({ ...glyph })) }, enemy: { ...state.pressTurns.enemy, glyphs: state.pressTurns.enemy.glyphs.map(glyph => ({ ...glyph })) } }
        };
    }

    function validateSnapshot(input) {
        if (!input || typeof input !== "object" || !Object.values(TURN_PHASES).includes(input.phase)) {
            throw new TypeError("Invalid Turn persistence snapshot phase.");
        }
        if (!Number.isInteger(input.round) || input.round < 0) throw new TypeError("Invalid Turn round.");
        if (!Array.isArray(input.activeActorIds) ||
            (input.activeActorId !== null && typeof input.activeActorId !== "string")) {
            throw new TypeError("Invalid Turn active actor registry.");
        }
        if (input.activeActorIds.some(id => typeof id !== "string" || !id.trim())) throw new TypeError("Invalid Turn active actor ID.");
        const pools = {};
        for (const side of ["party", "enemy"]) {
            const pool = input.pressTurns?.[side];
            if (!pool || ["total", "remaining", "spent", "bonus"].some(key => !Number.isInteger(pool[key]) || pool[key] < 0)) {
                throw new TypeError("Invalid " + side + " Press Turn pool.");
            }
            if (pool.remaining + pool.spent !== pool.total) throw new TypeError("Inconsistent " + side + " Press Turn pool.");
            const legacyIds = getLivingActorIds(side);
            const glyphs = Array.isArray(pool.glyphs) ? pool.glyphs.map(glyph => {
                if (!glyph || typeof glyph.actorId !== "string" || !glyph.actorId.trim() ||
                    typeof glyph.spent !== "boolean" || typeof glyph.bonus !== "boolean") {
                    throw new TypeError("Invalid " + side + " Press Turn actor registration.");
                }
                return { actorId: glyph.actorId, spent: glyph.spent, bonus: glyph.bonus };
            }) : legacyIds.slice(0, pool.total).map((actorId, index) => ({
                actorId, spent: index < pool.spent, bonus: index >= pool.total - pool.bonus
            }));
            if (glyphs.length !== pool.total ||
                glyphs.filter(glyph => glyph.spent).length !== pool.spent ||
                glyphs.filter(glyph => !glyph.spent).length !== pool.remaining ||
                glyphs.filter(glyph => glyph.bonus).length !== pool.bonus) {
                throw new TypeError("Inconsistent " + side + " Press Turn actor registrations.");
            }
            pools[side] = { total: pool.total, remaining: pool.remaining, spent: pool.spent, bonus: pool.bonus, glyphs };
        }
        return {
            phase: input.phase, round: input.round, activeActorId: input.activeActorId,
            activeActorIds: [...input.activeActorIds], actionRequired: Boolean(input.actionRequired),
            playerBonusActions: Number.isInteger(input.playerBonusActions) && input.playerBonusActions >= 0 ? input.playerBonusActions : 0,
            playerActionConsumed: Boolean(input.playerActionConsumed), pressTurns: pools
        };
    }

    function restoreSnapshot(input) {
        const value = validateSnapshot(input);
        cancelPhaseEntry();
        Object.assign(state, {
            phase: value.phase,
            stage: value.phase === TURN_PHASES.IDLE ? TURN_STAGES.IDLE :
                value.phase === TURN_PHASES.ROUND_END ? TURN_STAGES.ROUND_END :
                value.phase === TURN_PHASES.LOSS ? TURN_STAGES.RESULTS : TURN_STAGES.TURN_PROMPT,
            currentAction: null,
            actionSequence: state.actionSequence + 1,
            round: value.round, activeActorId: value.activeActorId,
            activeActorIds: [...value.activeActorIds], actionRequired: value.actionRequired,
            playerBonusActions: value.playerBonusActions, playerActionConsumed: value.playerActionConsumed,
            pressTurns: { party: { ...value.pressTurns.party, glyphs: value.pressTurns.party.glyphs.map(glyph => ({ ...glyph })) }, enemy: { ...value.pressTurns.enemy, glyphs: value.pressTurns.enemy.glyphs.map(glyph => ({ ...glyph })) } },
            advancing: false, endingBattle: false, error: null
        });
        state.revision += 1;
        return getPersistenceSnapshot();
    }

    function subscribe(callback) {
        if (typeof callback !== "function") throw new TypeError("Turn subscriber must be a function.");
        subscribers.add(callback);
        return () => subscribers.delete(callback);
    }

    function getRevision() { return state.revision; }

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
        addPressTurnActions("party", amount, "player");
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
            stage: state.stage,
            round: state.round,
            activeActorId: state.activeActorId,
            activeActorCount: state.activeActorIds.length,
            actionRequired: state.actionRequired,
            battleConnected: Boolean(state.battle),
            error: state.error
        });
    }

    /* =====================================================
       SHUTDOWN
       ===================================================== */

    function shutdown() {
        cancelPhaseEntry();
        if (typeof state.unsubscribeBattle === "function") {
            state.unsubscribeBattle();
        }

        state.unsubscribeBattle = null;
        state.battle = null;

        subscribers.clear();
        callbacks = {
            onPlayerTurn: null,
            onPlayerTurnEnd: null,
            onDogTurn: null,
            onEnemyTurn: null,
            onRoundEnd: null,
            onPhaseChange: null,
            onActorPrompt: null,
            onActionDeclaration: null
        };

        state.phase = TURN_PHASES.IDLE;
        state.stage = TURN_STAGES.IDLE;
        state.currentAction = null;
        state.actionSequence += 1;
        state.round = 0;
        state.activeActorId = null;
        state.activeActorIds = [];
        state.actionRequired = false;
        state.playerBonusActions = 0;
        state.playerActionConsumed = false;
        clearPressTurnPools();
        state.advancing = false;
        state.endingBattle = false;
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
        getPersistenceSnapshot,
        validateSnapshot,
        restoreSnapshot,
        subscribe,
        getRevision,
        getCurrentPhase,
        getActiveActor,
        getActiveParticipants,
        setActiveActor,
        setActionStage,
        presentActorPrompt,
        runDeclaredAction,

        isPlayerTurn,
        isBattleActive,
        grantPlayerBonusAction,
        grantCompanionBonusAction,
        consumePressTurnAction,
        refundPressTurnAction,
        isDogTurn,
        isEnemyTurn,
        isRoundEnd,

        completeAction,
        completeEnemyTurn,
        skipCurrentPhase,
        holdPhaseEntry,
        releasePhaseEntry,
        cancelPhaseEntry,
        isPhaseEntryHeld
    });
}

export {
    TURN_PHASES,
    TURN_STAGES,
    createTurnAuthority
};

export default createTurnAuthority;
