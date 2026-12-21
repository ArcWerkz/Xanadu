
/**
 * TURN_AUTHORITY.js
 * Version: 1.0.0
 *
 * Owns turn order and round progression during combat.
 *
 * Turn sequence:
 *   1. Player
 *   2. Doggo (if present and able to act)
 *   3. Enemy group (if enemies remain)
 *   4. End of round
 *   5. Next round
 *
 * Responsibilities:
 *   - Track the current round and phase.
 *   - Determine which party actor has control.
 *   - Track the enemy group as one turn phase.
 *   - Advance phases when an action or group turn is complete.
 *   - Skip unavailable actors and empty enemy groups.
 *   - Reset turn state when battle ends.
 *
 * Exclusions:
 *   - Skill execution and resource costs.
 *   - Damage and death resolution.
 *   - Enemy AI and action selection.
 *   - Condition and damage-over-time calculations.
 *
 * Those responsibilities remain with their respective systems.
 */

export function createTurnAuthority(dependencies = {}) {
  const {
    battleAuthority,
    onEnemyTurn = null,
    onRoundEnd = null,
    onPhaseChange = null
  } = dependencies;

  let initialized = false;
  let started = false;
  let unsubscribeBattle = null;
  let advancing = false;

  const listeners = new Set();

  const state = {
    phase: "idle",
    round: 0,
    activeActorId: null,
    activeActorIds: [],
    actionRequired: false,
    error: null,
    revision: 0
  };

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function commit(eventType = "turn-state-changed") {
    state.revision += 1;

    const snapshot = getState();

    for (const listener of listeners) {
      try {
        listener(snapshot, eventType);
      } catch (error) {
        console.error("[TURN_AUTHORITY] Listener error:", error);
      }
    }

    return snapshot;
  }

  function getBattleState() {
    return battleAuthority.getState();
  }

  function getParticipants(side = null) {
    return battleAuthority.getParticipants(side);
  }

  function isAlive(participant) {
    if (!participant) return false;

    const hp = participant.vitals?.hp;

    return hp === undefined || hp > 0;
  }

  function getPlayer() {
    return getParticipants("party").find(
      participant => participant.id === "player"
    ) || null;
  }

  function getDoggo() {
    return getParticipants("party").find(
      participant => participant.id === "doggo"
    ) || null;
  }

  function getEnemies() {
    return getParticipants("enemy").filter(isAlive);
  }

  function canPlayerAct() {
    return isAlive(getPlayer());
  }

  function canDoggoAct() {
    return isAlive(getDoggo());
  }

  function setPhase(phase, actorIds = []) {
    state.phase = phase;
    state.activeActorIds = [...actorIds];
    state.activeActorId = actorIds.length === 1
      ? actorIds[0]
      : null;

    state.actionRequired = phase !== "idle";

    commit("turn-phase-changed");

    if (typeof onPhaseChange === "function") {
      onPhaseChange(getState());
    }
  }

  function reset() {
    state.phase = "idle";
    state.round = 0;
    state.activeActorId = null;
    state.activeActorIds = [];
    state.actionRequired = false;
    state.error = null;

    advancing = false;

    commit("turn-reset");
  }

  function beginBattleTurns() {
    if (!started) return false;

    const battle = getBattleState();

    if (battle.phase !== "active") {
      return false;
    }

    if (state.phase !== "idle") {
      return false;
    }

    state.round = 1;
    state.error = null;

    beginPlayerPhase();

    return true;
  }

  function beginPlayerPhase() {
    if (!canPlayerAct()) {
      state.error = "player_unavailable";
      setPhase("idle");
      return false;
    }

    setPhase("player", ["player"]);

    return true;
  }

  function beginDoggoPhase() {
    if (!canDoggoAct()) {
      return beginEnemyPhase();
    }

    setPhase("doggo", ["doggo"]);

    return true;
  }

  function beginEnemyPhase() {
    const enemies = getEnemies();

    if (enemies.length === 0) {
      return finishRound();
    }

    const enemyIds = enemies.map(enemy => enemy.id);

    setPhase("enemy", enemyIds);

    if (typeof onEnemyTurn === "function") {
      try {
        onEnemyTurn({
          round: state.round,
          enemies: clone(enemies),
          complete: completeAction
        });
      } catch (error) {
        state.error = error.message || "enemy_turn_callback_failed";
        commit("turn-error");
      }
    }

    return true;
  }

  async function finishRound() {
    setPhase("round_end");

    if (typeof onRoundEnd === "function") {
      try {
        await onRoundEnd({
          round: state.round,
          battle: getBattleState()
        });
      } catch (error) {
        state.error = error.message || "round_end_callback_failed";
        commit("turn-error");

        return false;
      }
    }

    const battle = getBattleState();

    if (battle.phase !== "active") {
      reset();
      return false;
    }

    state.round += 1;

    return beginPlayerPhase();
  }

  async function completeAction(actorId = null) {
    if (!started) {
      return { success: false, reason: "authority_not_started" };
    }

    if (advancing) {
      return { success: false, reason: "turn_advancement_in_progress" };
    }

    if (!state.actionRequired) {
      return { success: false, reason: "no_active_turn" };
    }

    if (actorId && !state.activeActorIds.includes(actorId)) {
      return { success: false, reason: "actor_does_not_own_turn" };
    }

    advancing = true;

    try {
      switch (state.phase) {
        case "player":
          beginDoggoPhase();
          break;

        case "doggo":
          beginEnemyPhase();
          break;

        case "enemy":
          await finishRound();
          break;

        default:
          return {
            success: false,
            reason: "invalid_turn_phase"
          };
      }

      return {
        success: true,
        state: getState()
      };
    } finally {
      advancing = false;
    }
  }

  function skipCurrentPhase(reason = "phase_skipped") {
    if (!state.actionRequired) {
      return {
        success: false,
        reason: "no_active_turn"
      };
    }

    return completeAction().then(result => ({
      ...result,
      skipped: true,
      skipReason: reason
    }));
  }

  function handleBattleChange(snapshot) {
    if (!snapshot) return;

    if (snapshot.phase === "active") {
      if (state.phase === "idle") {
        beginBattleTurns();
      }

      return;
    }

    if (
      snapshot.phase === "victory" ||
      snapshot.phase === "defeat" ||
      snapshot.phase === "escaped" ||
      snapshot.phase === "ended"
    ) {
      reset();
    }
  }

  function initialize() {
    if (initialized) return true;

    if (!battleAuthority) {
      throw new Error(
        "[TURN_AUTHORITY] Missing battleAuthority dependency."
      );
    }

    const requiredMethods = [
      "getState",
      "getParticipants",
      "subscribe"
    ];

    for (const method of requiredMethods) {
      if (typeof battleAuthority[method] !== "function") {
        throw new Error(
          `[TURN_AUTHORITY] battleAuthority.${method}() is required.`
        );
      }
    }

    initialized = true;

    return true;
  }

  function start() {
    if (!initialized) {
      throw new Error(
        "[TURN_AUTHORITY] Initialize before starting."
      );
    }

    if (started) return true;

    started = true;

    unsubscribeBattle = battleAuthority.subscribe(
      snapshot => handleBattleChange(snapshot)
    );

    handleBattleChange(getBattleState());

    return true;
  }

  function shutdown() {
    if (typeof unsubscribeBattle === "function") {
      unsubscribeBattle();
      unsubscribeBattle = null;
    }

    reset();

    started = false;
    initialized = false;

    return true;
  }

  function subscribe(callback) {
    if (typeof callback !== "function") {
      throw new TypeError(
        "[TURN_AUTHORITY] Subscriber must be a function."
      );
    }

    listeners.add(callback);

    return () => listeners.delete(callback);
  }

  function getState() {
    return clone(state);
  }

  function getCurrentPhase() {
    return state.phase;
  }

  function getCurrentActor() {
    if (!state.activeActorId) return null;

    return battleAuthority.getParticipant(
      state.activeActorId
    );
  }

  function getCurrentActors() {
    return state.activeActorIds
      .map(id => battleAuthority.getParticipant(id))
      .filter(Boolean);
  }

  function isPlayerTurn() {
    return state.phase === "player";
  }

  function isDoggoTurn() {
    return state.phase === "doggo";
  }

  function isEnemyTurn() {
    return state.phase === "enemy";
  }

  function isRoundEnd() {
    return state.phase === "round_end";
  }

  function getStatus() {
    return {
      initialized,
      started,
      phase: state.phase,
      round: state.round,
      activeActorId: state.activeActorId,
      activeActorIds: [...state.activeActorIds],
      actionRequired: state.actionRequired,
      revision: state.revision,
      error: state.error
    };
  }

  return Object.freeze({
    initialize,
    start,
    shutdown,

    subscribe,
    getState,
    getStatus,

    getCurrentPhase,
    getCurrentActor,
    getCurrentActors,

    isPlayerTurn,
    isDoggoTurn,
    isEnemyTurn,
    isRoundEnd,

    completeAction,
    skipCurrentPhase,

    reset
  });
}

export default createTurnAuthority;
