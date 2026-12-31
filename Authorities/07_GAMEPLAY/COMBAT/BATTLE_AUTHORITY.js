
/*
 * XANADU — BATTLE AUTHORITY
 * File: AUTHORITIES/07_GAMEPLAY/COMBAT/BATTLE_AUTHORITY.js
 * Version: 1.1.5
 *
 * Generic battle lifecycle and participant registry.
 *
 * Responsibilities:
 * - Initialize and terminate battle sessions.
 * - Register logical participants on either side.
 * - Track battle state and results.
 * - Notify subscribers of state changes.
 *
 * Exclusions:
 * - No Yoma-specific imports or definitions.
 * - No player-side model generation or rendering.
 * - No camera or perspective changes.
 * - No encounter selection or spawning.
 * - No formation or positioning.
 * - No turn order, action resolution, damage, or effects.
 */

const AUTHORITY_ID = "BATTLE";
const AUTHORITY_VERSION = "1.1.5";

const VALID_PHASES = new Set([
    "idle",
    "initializing",
    "active",
    "victory",
    "defeat",
    "escaped",
    "ended"
]);

const VALID_SIDES = new Set([
    "party",
    "enemy"
]);

const VALID_SOURCES = new Set([
    "random",
    "manifestation",
    "scripted",
    "other"
]);

const VALID_ACTOR_FAMILIES = new Set([
    "player",
    "companion",
    "summoned_yoma",
    "hostile_yoma",
    "talker",
    "unknown"
]);

const VALID_CONTROL_MODES = new Set([
    "player",
    "player_commanded",
    "automatic",
    "ai",
    "none"
]);

function inferActorFamily(input) {
    const category = String(input.category || "").trim().toLowerCase();
    if (category === "talker") return "talker";
    if (input.id === "player" || category === "player") return "player";
    if (input.side === "enemy") return "hostile_yoma";
    if (input.side === "party" && (
        category === "charm" ||
        category === "charm_yoma" ||
        category === "summoned_yoma" ||
        input.metadata?.charmId ||
        input.metadata?.summonedYoma === true ||
        input.metadata?.charmYoma === true
    )) return "summoned_yoma";
    if (input.side === "party") return "companion";
    return "unknown";
}

function inferControlMode(input, actorFamily) {
    if (actorFamily === "player") return "player";
    if (actorFamily === "talker") return "none";
    if (input.side === "enemy") return "ai";
    if (actorFamily === "companion" && (
        input.id === "dog" ||
        input.id === "hound" ||
        input.metadata?.playerCommanded === true
    )) return "player_commanded";
    if (actorFamily === "companion" || actorFamily === "summoned_yoma") return "automatic";
    return "none";
}

function clone(value) {
    if (value === undefined) return undefined;

    if (typeof structuredClone === "function") {
        return structuredClone(value);
    }

    if (Array.isArray(value)) {
        return value.map(clone);
    }

    if (value && typeof value === "object") {
        const result = {};

        for (const [key, entry] of Object.entries(value)) {
            result[key] = clone(entry);
        }

        return result;
    }

    return value;
}

function isNonEmptyString(value) {
    return typeof value === "string" && value.trim().length > 0;
}

function isFiniteNumber(value) {
    return typeof value === "number" && Number.isFinite(value);
}

function normalizeParticipant(input) {
    if (!input || typeof input !== "object") {
        throw new TypeError("Battle participant must be an object.");
    }

    if (!isNonEmptyString(input.id)) {
        throw new TypeError("Battle participant requires a non-empty id.");
    }

    if (!isNonEmptyString(input.name)) {
        throw new TypeError("Battle participant requires a non-empty name.");
    }

    if (!VALID_SIDES.has(input.side)) {
        throw new TypeError(
            `Invalid participant side: ${String(input.side)}`
        );
    }

    const metadata = input.metadata && typeof input.metadata === "object"
        ? clone(input.metadata)
        : {};
    const actorFamily = input.actorFamily ?? inferActorFamily({ ...input, metadata });
    if (!VALID_ACTOR_FAMILIES.has(actorFamily)) {
        throw new TypeError("Invalid Battle actor family: " + String(actorFamily));
    }
    const controlMode = input.controlMode ?? inferControlMode({ ...input, metadata }, actorFamily);
    if (!VALID_CONTROL_MODES.has(controlMode)) {
        throw new TypeError("Invalid Battle actor control mode: " + String(controlMode));
    }
    const rawSlot = input.slot ?? metadata.companionSlot ?? metadata.slot ?? null;
    if (rawSlot !== null && (!Number.isInteger(rawSlot) || rawSlot < 1)) {
        throw new TypeError("Battle actor slot must be a positive integer or null.");
    }
    const registrationOrder = input.registrationOrder ?? null;
    if (registrationOrder !== null && (!Number.isInteger(registrationOrder) || registrationOrder < 0)) {
        throw new TypeError("Battle actor registrationOrder must be a non-negative integer or null.");
    }
    const ownerId = isNonEmptyString(input.ownerId) ? input.ownerId.trim() : input.id.trim();

    const participant = {
        id: input.id.trim(),
        name: input.name.trim(),
        side: input.side,
        category: isNonEmptyString(input.category)
            ? input.category.trim()
            : "unknown",
        actorFamily,
        controlMode,
        slot: rawSlot,
        registrationOrder,
        active: input.active !== false,
        eligibleToAct: input.eligibleToAct !== false,
        ownerId,
        sourceAuthority: isNonEmptyString(input.sourceAuthority)
            ? input.sourceAuthority.trim()
            : null,
        vitals: input.vitals && typeof input.vitals === "object"
            ? clone(input.vitals)
            : {},
        abilities: Array.isArray(input.abilities)
            ? clone(input.abilities)
            : [],
        conditions: Array.isArray(input.conditions)
            ? clone(input.conditions)
            : [],
        metadata
    };

    return participant;
}

function validateEncounter(input) {
    if (!input || typeof input !== "object") {
        throw new TypeError("Battle initialization requires an encounter.");
    }

    if (!isNonEmptyString(input.encounterId)) {
        throw new TypeError("Encounter requires a unique encounterId.");
    }

    const source = input.source ?? "other";

    if (!VALID_SOURCES.has(source)) {
        throw new TypeError(`Invalid encounter source: ${String(source)}`);
    }

    if (!Array.isArray(input.participants)) {
        throw new TypeError("Encounter participants must be an array.");
    }

    const participants = input.participants.map((participant, index) =>
        normalizeParticipant({
            ...participant,
            registrationOrder: participant.registrationOrder ?? index
        })
    );
    const ids = new Set();
    const orders = new Set();

    for (const participant of participants) {
        if (ids.has(participant.id)) {
            throw new Error(`Duplicate battle participant id: ${participant.id}`);
        }
        if (orders.has(participant.registrationOrder)) {
            throw new Error("Duplicate Battle participant registration order: " + participant.registrationOrder);
        }
        ids.add(participant.id);
        orders.add(participant.registrationOrder);
    }

    if (!participants.some(participant => participant.side === "party")) {
        throw new Error("Battle requires at least one party participant.");
    }

    if (!participants.some(participant => participant.side === "enemy")) {
        throw new Error("Battle requires at least one enemy participant.");
    }

    return {
        encounterId: input.encounterId.trim(),
        source,
        metadata: input.metadata && typeof input.metadata === "object"
            ? clone(input.metadata)
            : {},
        participants
    };
}

function createInitialState() {
    return {
        phase: "idle",
        encounterId: null,
        source: null,
        metadata: {},
        participants: new Map(),
        result: null,
        participantLog: [],
        startedAt: null,
        endedAt: null,
        revision: 0
    };
}

export function createBattleAuthority() {
    let state = createInitialState();
    let initialEncounter = null;
    let beforeBattleStartHandler = null;
    let context = null;
    let initialized = false;
    let started = false;

    const subscribers = new Set();

    function getParticipantArray() {
        return Array.from(state.participants.values())
            .sort((a, b) => (a.registrationOrder ?? Number.MAX_SAFE_INTEGER) - (b.registrationOrder ?? Number.MAX_SAFE_INTEGER))
            .map(clone);
    }

    function getNextRegistrationOrder() {
        let highest = -1;
        for (const participant of state.participants.values()) {
            if (Number.isInteger(participant.registrationOrder)) {
                highest = Math.max(highest, participant.registrationOrder);
            }
        }
        return highest + 1;
    }

    function getSnapshot() {
        const participants = Array.from(state.participants.values());
        let partyCount = 0;
        let enemyCount = 0;

        for (const participant of participants) {
            if (participant.side === "party") partyCount += 1;
            else if (participant.side === "enemy") enemyCount += 1;
        }

        participants.sort((a, b) =>
            (a.registrationOrder ?? Number.MAX_SAFE_INTEGER) -
            (b.registrationOrder ?? Number.MAX_SAFE_INTEGER)
        );

        return {
            id: AUTHORITY_ID,
            version: AUTHORITY_VERSION,
            initialized,
            started,
            phase: state.phase,
            encounterId: state.encounterId,
            source: state.source,
            metadata: clone(state.metadata),
            participants: participants.map(clone),
            participantCount: participants.length,
            partyCount,
            enemyCount,
            result: clone(state.result),
            participantLog: clone(state.participantLog),
            startedAt: state.startedAt,
            endedAt: state.endedAt,
            revision: state.revision
        };
    }

    function notify(eventType) {
        if (subscribers.size === 0) return;
        const snapshot = getSnapshot();

        for (const subscriber of subscribers) {
            try {
                subscriber(snapshot, eventType);
            } catch (error) {
                console.error(
                    "[XANADU] Battle subscriber error:",
                    error
                );
            }
        }
    }

    function commit(eventType) {
        state.revision += 1;
        notify(eventType);
    }

    function requireStarted() {
        if (!started) {
            throw new Error("Battle Authority has not started.");
        }
    }

    function requireActiveBattle() {
        requireStarted();

        if (state.phase !== "active") {
            throw new Error(
                `Battle operation requires active phase; current phase is "${state.phase}".`
            );
        }
    }

    function beginBattle(encounterInput) {
        requireStarted();

        if (state.phase !== "idle" && state.phase !== "ended") {
            throw new Error(
                `Cannot begin a battle while phase is "${state.phase}".`
            );
        }

        const encounter = validateEncounter(encounterInput);
        if (beforeBattleStartHandler) {
            beforeBattleStartHandler(clone(encounter));
        }
        initialEncounter = clone(encounter);

        state = {
            ...createInitialState(),
            phase: "initializing",
            encounterId: encounter.encounterId,
            source: encounter.source,
            metadata: encounter.metadata,
            participants: new Map(
                encounter.participants.map(participant => [
                    participant.id,
                    participant
                ])
            ),
            revision: state.revision
        };

        commit("battle-initializing");

        state.phase = "active";
        state.startedAt = Date.now();

        commit("battle-started");

        return getSnapshot();
    }

    function addParticipant(input) {
        requireActiveBattle();

        const participant = normalizeParticipant({
            ...input,
            registrationOrder: input.registrationOrder ?? getNextRegistrationOrder()
        });

        if (state.participants.has(participant.id)) {
            throw new Error(`Participant already exists: ${participant.id}`);
        }
        for (const existing of state.participants.values()) {
            if (existing.registrationOrder === participant.registrationOrder) {
                throw new Error("Battle participant registration order is already assigned: " + participant.registrationOrder);
            }
        }

        state.participants.set(participant.id, participant);

        commit("participant-added");

        return clone(participant);
    }

    function removeParticipant(participantId) {
        requireActiveBattle();

        if (!isNonEmptyString(participantId)) {
            throw new TypeError("A participant id is required.");
        }

        const participant = state.participants.get(participantId);

        if (!participant) {
            return false;
        }

        state.participants.delete(participantId);

        commit("participant-removed");

        return true;
    }

    function updateParticipant(participantId, updates) {
        requireActiveBattle();

        if (!isNonEmptyString(participantId)) {
            throw new TypeError("A participant id is required.");
        }

        if (!updates || typeof updates !== "object") {
            throw new TypeError("Participant updates must be an object.");
        }

        const current = state.participants.get(participantId);

        if (!current) {
            throw new Error(`Unknown participant: ${participantId}`);
        }

        const safeUpdates = clone(updates);
        const dogRecoveringFromHibernate = participantId === "dog" &&
            (current.conditions || []).some(condition => condition.type === "dog_hibernating") &&
            Number(safeUpdates.vitals?.hp) > 0;
        if (safeUpdates.vitals && current.vitals && Number(current.vitals.hp) <= 0 && !dogRecoveringFromHibernate) {
            safeUpdates.vitals = { ...current.vitals, ...safeUpdates.vitals, hp: 0 };
        }
        const updated = normalizeParticipant({
            ...current,
            ...safeUpdates,
            id: current.id,
            registrationOrder: current.registrationOrder
        });

        state.participants.set(participantId, updated);

        commit("participant-updated");

        return clone(updated);
    }


    function getPersistenceSnapshot() {
        return {
            phase: state.phase, encounterId: state.encounterId, source: state.source,
            metadata: clone(state.metadata), participants: getParticipantArray(),
            result: clone(state.result), participantLog: clone(state.participantLog),
            initialEncounter: clone(initialEncounter),
            startedAt: state.startedAt, endedAt: state.endedAt
        };
    }

    function validateSnapshot(input) {
        if (!input || typeof input !== "object" || !VALID_PHASES.has(input.phase)) {
            throw new TypeError("Invalid Battle persistence snapshot phase.");
        }
        const idle = input.phase === "idle";
        if (!idle && !isNonEmptyString(input.encounterId)) throw new TypeError("Battle persistence snapshot requires an encounter ID.");
        const source = input.source ?? "other";
        if (!idle && !VALID_SOURCES.has(source)) throw new TypeError("Invalid Battle source in persistence snapshot.");
        const participants = Array.isArray(input.participants)
            ? input.participants.map((participant, index) => normalizeParticipant({
                ...participant,
                registrationOrder: participant.registrationOrder ?? index
            }))
            : [];
        const ids = new Set();
        const orders = new Set();
        for (const participant of participants) {
            if (ids.has(participant.id)) throw new Error("Duplicate Battle participant ID: " + participant.id);
            if (orders.has(participant.registrationOrder)) throw new Error("Duplicate Battle participant registration order: " + participant.registrationOrder);
            ids.add(participant.id);
            orders.add(participant.registrationOrder);
        }
        if (input.phase === "active" &&
            (!participants.some(item => item.side === "party") || !participants.some(item => item.side === "enemy"))) {
            throw new Error("An active Battle snapshot requires party and enemy participants.");
        }
        if (!Array.isArray(input.participantLog)) throw new TypeError("Battle Participant Log must be an array.");
        const initial = input.initialEncounter == null ? null : validateEncounter(input.initialEncounter);
        if (!idle && (!initial || initial.encounterId !== input.encounterId)) {
            throw new TypeError("Battle persistence snapshot requires the matching initial encounter setup.");
        }
        const result = input.result == null ? null : clone(input.result);
        if (result && !["victory", "defeat", "escaped"].includes(result.outcome)) throw new TypeError("Invalid Battle result.");
        return {
            phase: input.phase, encounterId: idle ? null : input.encounterId.trim(),
            source: idle ? null : source,
            metadata: input.metadata && typeof input.metadata === "object" ? clone(input.metadata) : {},
            participants, result, participantLog: clone(input.participantLog), initialEncounter: initial,
            startedAt: input.startedAt ?? null, endedAt: input.endedAt ?? null
        };
    }

    function restoreSnapshot(input, options = {}) {
        requireStarted();
        const validated = validateSnapshot(input);
        const previousRevision = state.revision;
        state = {
            ...validated,
            participants: new Map(validated.participants.map(item => [item.id, clone(item)])),
            revision: previousRevision
        };
        initialEncounter = clone(validated.initialEncounter);
        if (options.silent === true) state.revision += 1;
        else commit("battle-restored");
        return getPersistenceSnapshot();
    }

    function addParticipantLog(message, category = "combat", metadata = {}) {
        requireActiveBattle();
        if (!isNonEmptyString(message)) throw new TypeError("Participant Log message is required.");
        const entry = {
            id: "battle-log-" + (state.participantLog.length + 1) + "-" + Date.now().toString(36),
            message: message.trim(), category: isNonEmptyString(category) ? category.trim() : "combat",
            metadata: metadata && typeof metadata === "object" ? clone(metadata) : {}, createdAt: Date.now()
        };
        state.participantLog.push(entry);
        commit("participant-log-added");
        return clone(entry);
    }

    function getRevision() { return state.revision; }

    function getParticipant(participantId) {
        const participant = state.participants.get(participantId);
        return participant ? clone(participant) : null;
    }

    function getParticipants(side = null) {
        if (side !== null && !VALID_SIDES.has(side)) {
            throw new TypeError(`Invalid participant side: ${String(side)}`);
        }

        return getParticipantArray().filter(participant =>
            side === null || participant.side === side
        );
    }

    function finishBattle(result) {
        requireActiveBattle();

        if (!result || typeof result !== "object") {
            throw new TypeError("Battle result must be an object.");
        }

        const outcome = result.outcome;

        if (!["victory", "defeat", "escaped"].includes(outcome)) {
            throw new TypeError(
                "Battle outcome must be victory, defeat, or escaped."
            );
        }

        state.phase = outcome;
        state.result = {
            outcome,
            reason: isNonEmptyString(result.reason)
                ? result.reason.trim()
                : null,
            metadata: result.metadata && typeof result.metadata === "object"
                ? clone(result.metadata)
                : {}
        };
        state.endedAt = Date.now();

        commit("battle-finished");

        state.phase = "ended";

        commit("battle-ended");

        return getSnapshot();
    }

    function retryBattle() {
        requireStarted();
        if (state.phase !== "ended" || state.result?.outcome !== "defeat") throw new Error("Retry is available only after a battle defeat.");
        if (!initialEncounter) throw new Error("The original battle setup is unavailable for retry.");
        return beginBattle(clone(initialEncounter));
    }

    function resetBattle() {
        requireStarted();

        if (state.phase !== "ended" && state.phase !== "idle") {
            throw new Error(
                "An active battle must be finished before it can be reset."
            );
        }

        const previousRevision = state.revision;
        state = createInitialState();
        state.revision = previousRevision;

        commit("battle-reset");

        return getSnapshot();
    }

    function setBeforeBattleStartHandler(handler) {
        if (handler !== null && typeof handler !== "function") {
            throw new TypeError("Before-battle-start handler must be a function or null.");
        }
        if (state.phase !== "idle" && state.phase !== "ended") {
            throw new Error("Before-battle-start handler cannot change during a battle.");
        }
        beforeBattleStartHandler = handler;
        return Boolean(beforeBattleStartHandler);
    }

    function subscribe(callback) {
        if (typeof callback !== "function") {
            throw new TypeError("Subscriber must be a function.");
        }

        subscribers.add(callback);

        return () => subscribers.delete(callback);
    }

    async function initialize(runtimeContext) {
        if (initialized) return getSnapshot();

        context = runtimeContext ?? null;
        initialized = true;

        console.info("[XANADU] Battle Authority initialized.");

        return getSnapshot();
    }

    async function start() {
        if (!initialized) {
            throw new Error(
                "Battle Authority must be initialized before starting."
            );
        }

        if (started) return getSnapshot();

        started = true;

        console.info("[XANADU] Battle Authority ready.");

        return getSnapshot();
    }

    async function shutdown() {
        if (!initialized && !started) return;

        state = createInitialState();
        subscribers.clear();

        started = false;
        initialized = false;
        context = null;
        beforeBattleStartHandler = null;

        console.info("[XANADU] Battle Authority shut down.");
    }

    return Object.freeze({
        id: AUTHORITY_ID,
        version: AUTHORITY_VERSION,

        initialize,
        start,
        shutdown,

        beginBattle,
        retryBattle,
        addParticipant,
        removeParticipant,
        updateParticipant,
        getParticipant,
        getParticipants,
        finishBattle,
        resetBattle,
        setBeforeBattleStartHandler,
        getPersistenceSnapshot,
        validateSnapshot,
        restoreSnapshot,
        addParticipantLog,
        getRevision,

        subscribe,

        getState: getSnapshot,

        getStatus() {
            return {
                id: AUTHORITY_ID,
                version: AUTHORITY_VERSION,
                initialized,
                started,
                phase: state.phase,
                active: state.phase === "active",
                encounterId: state.encounterId,
                participantCount: state.participants.size,
                revision: state.revision
            };
        }
    });
}

export const BATTLE_AUTHORITY = createBattleAuthority();

export const initialize = (...args) =>
    BATTLE_AUTHORITY.initialize(...args);

export const start = (...args) =>
    BATTLE_AUTHORITY.start(...args);

export const shutdown = (...args) =>
    BATTLE_AUTHORITY.shutdown(...args);

export const beginBattle = (...args) =>
    BATTLE_AUTHORITY.beginBattle(...args);

export const addParticipant = (...args) =>
    BATTLE_AUTHORITY.addParticipant(...args);

export const removeParticipant = (...args) =>
    BATTLE_AUTHORITY.removeParticipant(...args);

export const updateParticipant = (...args) =>
    BATTLE_AUTHORITY.updateParticipant(...args);

export const getParticipant = (...args) =>
    BATTLE_AUTHORITY.getParticipant(...args);

export const getParticipants = (...args) =>
    BATTLE_AUTHORITY.getParticipants(...args);

export const finishBattle = (...args) =>
    BATTLE_AUTHORITY.finishBattle(...args);

export const resetBattle = (...args) =>
    BATTLE_AUTHORITY.resetBattle(...args);

export const subscribe = (...args) =>
    BATTLE_AUTHORITY.subscribe(...args);

export const getState = (...args) =>
    BATTLE_AUTHORITY.getState(...args);

export const getStatus = (...args) =>
    BATTLE_AUTHORITY.getStatus(...args);

export default BATTLE_AUTHORITY;
