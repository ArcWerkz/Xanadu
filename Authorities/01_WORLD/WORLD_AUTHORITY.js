
"use strict";

/* =========================================================
   XANADU
   WORLD AUTHORITY

   Version: 1.16.3

   Responsibilities:
   - Own World Instance lifecycle.
   - Expose player state.
   - Expose movement and collision APIs.
   - Connect successful movement to Gameplay session data.
   - Coordinate random and manifestation encounter checks.
   - Lock exploration movement during battle.
   - Provide a stable access point for other authorities.
   - Expose the world root for controlled object attachment.
   - Preserve World Instance ownership of rendering,
     camera, movement input, and collision.

   Exclusions:
   - Does not select encounter participants.
   - Does not construct party participants.
   - Does not generate Yōma.
   - Does not own battle lifecycle.
   ========================================================= */

import createWorldInstance from "./WORLD_INSTANCE.js";

const AUTHORITY_ID = "WORLD";
const AUTHORITY_VERSION = "1.16.4";

const state = {
    status: "uninitialized",
    instance: null,
    error: null,
    gameplay: null,
    canvas: null,
    mapData: null,
    stepHandler: null,
    encounterStepModifier: null,

    battle: null,
    randomEncounter: null,
    manifestation: null,

    battleUnsubscribe: null,
    movementLocked: false,

    movementSteps: 0,
    randomEncountersTriggered: 0,
    manifestationsTriggered: 0,
    persistenceRevision: 0,
    persistenceSubscribers: new Set(),
    fieldObjectRecords: new Map(),
    runtimeRecords: new Map()
};

/* =========================================================
   VALIDATION
   ========================================================= */

function requireWorld() {
    if (!state.instance) {
        throw new Error(
            "[XANADU] World Instance is not available."
        );
    }

    return state.instance;
}

function validateNumber(value, name) {
    if (
        typeof value !== "number" ||
        !Number.isFinite(value)
    ) {
        throw new TypeError(
            `[XANADU] ${name} must be a finite number.`
        );
    }

    return value;
}

function isBattleActive() {
    if (!state.battle) return false;

    const battleState =
        typeof state.battle.getState === "function"
            ? state.battle.getState()
            : null;

    if (battleState) {
        return (
            battleState.phase !== "idle" &&
            battleState.phase !== "ended"
        );
    }

    const status =
        typeof state.battle.getStatus === "function"
            ? state.battle.getStatus()
            : null;

    return Boolean(status?.active);
}

/* =========================================================
   MOVEMENT LOCK
   ========================================================= */

function setMovementLocked(locked) {
    if (typeof locked !== "boolean") {
        throw new TypeError(
            "[XANADU] Movement lock value must be boolean."
        );
    }

    state.movementLocked = locked;

    if (state.instance) {
        state.instance.setMovementLocked(locked);
    }

    return state.movementLocked;
}

function isMovementLocked() {
    return state.movementLocked;
}

/* =========================================================
   BATTLE STATE INTEGRATION
   ========================================================= */

function handleBattleState(snapshot, eventType) {
    if (!snapshot) return;

    const shouldLock =
        snapshot.phase !== "idle" &&
        snapshot.phase !== "ended";

    setMovementLocked(shouldLock);

    console.info(
        "[XANADU] World movement lock updated.",
        {
            event: eventType,
            battlePhase: snapshot.phase,
            movementLocked: state.movementLocked
        }
    );
}

function connectBattleAuthority(battle) {
    if (!battle || typeof battle.subscribe !== "function") {
        throw new TypeError(
            "[XANADU] Battle Authority must expose subscribe()."
        );
    }

    if (
        typeof battle.getState !== "function" &&
        typeof battle.getStatus !== "function"
    ) {
        throw new TypeError(
            "[XANADU] Battle Authority must expose getState() or getStatus()."
        );
    }

    if (state.battleUnsubscribe) {
        state.battleUnsubscribe();
        state.battleUnsubscribe = null;
    }

    state.battle = battle;

    state.battleUnsubscribe = battle.subscribe(
        handleBattleState
    );

    setMovementLocked(isBattleActive());

    console.info(
        "[XANADU] World connected to Battle Authority.",
        {
            phase: battle.getState?.().phase ?? "unknown",
            movementLocked: state.movementLocked
        }
    );

    return true;
}

/* =========================================================
   ENCOUNTER AUTHORITY INTEGRATION
   ========================================================= */

function connectEncounterSystems({
    battle,
    randomEncounter,
    manifestation
} = {}) {
    if (!battle) {
        throw new Error(
            "[XANADU] Encounter integration requires Battle Authority."
        );
    }

    if (
        !randomEncounter ||
        typeof randomEncounter.recordMovementStep !== "function"
    ) {
        throw new TypeError(
            "[XANADU] Random Encounter Authority must expose recordMovementStep()."
        );
    }

    if (
        !manifestation ||
        typeof manifestation.checkPlayerContact !== "function"
    ) {
        throw new TypeError(
            "[XANADU] Manifestation Authority must expose checkPlayerContact()."
        );
    }

    connectBattleAuthority(battle);

    state.randomEncounter = randomEncounter;
    state.manifestation = manifestation;

    console.info(
        "[XANADU] Encounter systems connected to World Authority.",
        {
            randomEncounters: true,
            manifestations: true,
            battleMovementLock: true
        }
    );

    return getEncounterIntegrationStatus();
}

/* =========================================================
   MOVEMENT EVENT INTEGRATION
   ========================================================= */

function recordSuccessfulStep(playerState) {
    state.movementSteps++;

    /*
     * Record the successful exploration step.
     */

    if (
        !state.gameplay ||
        typeof state.gameplay.incrementSession !== "function"
    ) {
        console.warn(
            "[XANADU] Successful movement could not be recorded: Gameplay Authority unavailable."
        );
    } else {
        state.gameplay.incrementSession("steps", 1);
    }

    let encounterMultiplier = 1;
    if (typeof state.gameplay?.resolveSpellbookMovementStep === "function") {
        try {
            const conditionStep = state.gameplay.resolveSpellbookMovementStep();
            encounterMultiplier = conditionStep?.encounterMultiplier || 1;
            for (const effect of conditionStep?.effects || []) {
                if (effect.type === "damage") state.gameplay.addLog("Burned dealt " + effect.amount + " damage during movement.", "combat");
                if (effect.type === "mp") state.gameplay.addLog("Temperance restored " + effect.amount + " MP.", "system");
                if (effect.type === "expired") state.gameplay.addLog((effect.conditionId === "temperance" ? "Temperance" : "Burned") + " wore off.", "system");
            }
        } catch (error) {
            console.error("[XANADU] Spellbook Condition movement effect failed.", error);
        }
    }

    if (typeof state.encounterStepModifier === "function") {
        try {
            const modifier = state.encounterStepModifier(Object.freeze({ ...playerState }));
            if (typeof modifier === "number" && Number.isFinite(modifier) && modifier > 0) {
                encounterMultiplier *= modifier;
            }
        } catch (error) {
            console.error("[XANADU] Encounter step modifier failed.", error);
        }
    }

    if (typeof state.stepHandler === "function") {
        try {
            if (state.stepHandler(Object.freeze({ ...playerState })) === true) return;
        } catch (error) {
            console.error("[XANADU] Player step handler failed.", error);
        }
    }

    /*
     * Encounter checks require all encounter systems.
     */

    if (
        !state.randomEncounter ||
        !state.manifestation ||
        !state.battle
    ) {
        return;
    }

    /*
     * Do not process another encounter while battle
     * is initializing or active.
     */

    if (isBattleActive()) {
        return;
    }

    /*
     * First check the random encounter threshold.
     */

    try {
        state.randomEncounter.recordMovementStep(encounterMultiplier);

    } catch (error) {
        console.error(
            "[XANADU] Random encounter movement check failed:",
            error
        );
    }

    /*
     * A random encounter may have started synchronously.
     * If so, do not check manifestations on this step.
     */

    if (isBattleActive()) {
        state.randomEncountersTriggered++;
        return;
    }

    /*
     * Check map manifestations using dungeon grid
     * coordinates after successful movement.
     */

    try {
        const result =
            state.manifestation.checkPlayerContact({
                x: playerState.x,
                z: playerState.z
            });

        if (result) {
            state.manifestationsTriggered++;
        }

    } catch (error) {
        console.error(
            "[XANADU] Manifestation contact check failed:",
            error
        );
    }
}

/* =========================================================
   INITIALIZATION
   ========================================================= */

function initialize(context = {}) {
    if (
        state.status === "initialized" ||
        state.status === "started"
    ) {
        return state.instance;
    }

    if (state.status === "failed") {
        throw state.error;
    }

    try {
        const canvas =
            context.mounts?.world ||
            context.canvas ||
            document.getElementById(
                context.canvasId || "world-canvas"
            );

        if (!canvas) {
            throw new Error(
                "[XANADU] World canvas not found."
            );
        }

        const gameplay =
            context.getAuthority?.("gameplay") ||
            context.runtime?.getAuthority?.("gameplay") ||
            null;

        if (
            !gameplay ||
            typeof gameplay.incrementSession !== "function"
        ) {
            throw new Error(
                "[XANADU] Gameplay Authority is unavailable or does not expose incrementSession()."
            );
        }

        const mapData = context.getAsset?.("worldMap");

        if (
            !mapData ||
            mapData.format !== "XANADU_DUNGEON_MAP_V1" ||
            typeof mapData.id !== "string" ||
            !Array.isArray(mapData.tiles) ||
            mapData.tiles.length === 0
        ) {
            throw new Error(
                "[XANADU] A decoded world map asset is required before World Authority initialization."
            );
        }

        state.gameplay = gameplay;
        state.canvas = canvas;
        state.mapData = mapData;
        const instance = createWorldInstance({
            canvas,
            onStep: recordSuccessfulStep,
            mapData
        });

        const requiredMethods = [
            "getWorldRoot",
            "getPlayerState",
            "setCharacterProfile", "setCharacterCards", "setCharacterProfilePackage", "setLegacyCharacterForTesting", "getCharacterProfile", "getRuntimeCharacterProfile",
            "createStalkerFootprintDecal",
            "updateStalkerFootprintDecal",
            "removeStalkerFootprintDecal",
            "beginEyeLook", "registerObservationTarget", "removeObservationTarget", "setEyeLookOffset", "releaseEyeLook", "getEyeLookState", "getEyeObservation", "getObservationTarget", "highlightObservationTarget",
            "resetPlayerPosition",
            "setPlayerPosition",
            "getTransitions",
            "moveForward",
            "turn",
            "isWalkable",
            "findNearestWalkableTileOutsideView",
            "registerInspectableTarget",
            "updateInspectableTarget",
            "unlockDoor",
            "openDoor",
            "setChestEmpty",
            "getPersistentState",
            "restorePersistentState",
            "removeInspectableTarget",
            "setYomaEdgeBlocked",
            "isPlacementClear",
            "validateYomaFootprint",
            "inspect",
            "setMovementLocked",
            "isMovementLocked",
            "getFloorCount",
            "getMapInfo",
            "getMaterialTargets",
            "getMaterialTargetMeshes",
            "getMaterialTargetCounts",
            "shutdown"
        ];

        for (const method of requiredMethods) {
            if (typeof instance?.[method] !== "function") {
                throw new TypeError(
                    `[XANADU] World Instance is missing required method: ${method}`
                );
            }
        }

        state.instance = instance;

        state.movementLocked = false;
        instance.setMovementLocked(false);

        state.status = "initialized";
        state.error = null;

        console.info(
            "[XANADU] World Authority initialized.",
            {
                map: instance.getMapInfo(),
                floors: instance.getFloorCount(),
                player: instance.getPlayerState(),
                gameplayConnected: true,
                stepTracking: true,
                encounterSystemsConnected: false,
                movementLock: true,
                worldRootAccess: true
            }
        );

        return instance;

    } catch (error) {
        state.status = "failed";
        state.error = error;
        state.instance = null;
        state.gameplay = null;
        state.canvas = null;
        state.mapData = null;

        throw error;
    }
}

/* =========================================================
   START
   ========================================================= */

function start() {
    if (state.status === "started") {
        return state.instance;
    }

    if (state.status !== "initialized") {
        throw new Error(
            `[XANADU] Cannot start World Authority: ${state.status}`
        );
    }

    state.status = "started";

    console.info(
        "[XANADU] World Authority started.",
        {
            player: getPlayerState(),
            movementLocked: state.movementLocked
        }
    );

    return state.instance;
}

/* =========================================================
   WORLD ACCESS
   ========================================================= */

function getWorld() {
    return state.instance;
}

function getMapData() {
    return state.mapData;
}

function setStepHandler(handler) {
    if (handler !== null && typeof handler !== "function") {
        throw new TypeError("[XANADU] Step handler must be a function or null.");
    }
    state.stepHandler = handler;
    return Boolean(state.stepHandler);
}

function setEncounterStepModifier(handler) {
    if (handler !== null && typeof handler !== "function") {
        throw new TypeError("[XANADU] Encounter step modifier must be a function or null.");
    }
    state.encounterStepModifier = handler;
    return Boolean(state.encounterStepModifier);
}

function replaceWorld(mapData, playerPosition = null, persistentState = null) {
    if (state.status !== "started") {
        throw new Error("[XANADU] World replacement requires a started World Authority.");
    }
    if (!mapData || mapData.format !== "XANADU_DUNGEON_MAP_V1" ||
        typeof mapData.id !== "string" || !Array.isArray(mapData.tiles) ||
        mapData.tiles.length === 0 || !Array.isArray(mapData.edges)) {
        throw new TypeError("[XANADU] World replacement requires a validated dungeon map asset.");
    }

    const previousMap = state.mapData;
    const previousPosition = state.instance.getPlayerState();
    const previousProfile = state.instance.getRuntimeCharacterProfile();
    const previousLock = state.movementLocked;
    const destinationPosition = playerPosition ||
        (mapData.id === previousMap?.id ? previousPosition : null);

    state.instance.setMovementLocked(true);
    state.instance.shutdown();
    state.instance = null;

    try {
        const next = createWorldInstance({
            canvas: state.canvas,
            onStep: recordSuccessfulStep,
            mapData,
            playerPosition: destinationPosition
        });
        state.instance = next;
        if (previousProfile) next.setCharacterProfile(previousProfile);
        if (persistentState) next.restorePersistentState(persistentState);
        state.mapData = mapData;
        state.instance.setMovementLocked(previousLock);
        state.movementLocked = previousLock;
        if (previousMap?.id !== mapData.id) {
            state.fieldObjectRecords.clear();
            state.runtimeRecords.clear();
        }

        publishPersistentCommit("replaceWorld", { mapId: mapData.id });
        console.info("[XANADU] World Instance replaced.", {
            previousMap: previousMap?.id || null,
            currentMap: mapData.id,
            player: next.getPlayerState()
        });
        return Object.freeze({
            map: next.getMapInfo(),
            player: next.getPlayerState()
        });
    } catch (error) {
        try {
            state.instance = createWorldInstance({
                canvas: state.canvas,
                onStep: recordSuccessfulStep,
                mapData: previousMap,
                playerPosition: previousPosition
            });
            if (previousProfile) state.instance.setCharacterProfile(previousProfile);
            state.mapData = previousMap;
            state.instance.setMovementLocked(previousLock);
            state.movementLocked = previousLock;
        } catch (restoreError) {
            state.status = "failed";
            state.error = restoreError;
            state.instance = null;
            throw new AggregateError(
                [error, restoreError],
                "[XANADU] World replacement failed and the previous world could not be restored."
            );
        }
        throw error;
    }
}

function getWorldRoot() {
    return requireWorld().getWorldRoot();
}

function getPlayerState() {
    return requireWorld().getPlayerState();
}

function setCharacterProfile(profile) { return requireWorld().setCharacterProfile(profile); }
function setCharacterCards(inputs) { return requireWorld().setCharacterCards(inputs); }
function setCharacterProfilePackage(packageData) { return requireWorld().setCharacterProfilePackage(packageData); }
function setLegacyCharacterForTesting(identityCard) { return requireWorld().setLegacyCharacterForTesting(identityCard); }
function getCharacterProfile() { return requireWorld().getCharacterProfile(); }
function getRuntimeCharacterProfile() { return requireWorld().getRuntimeCharacterProfile(); }


function createStalkerFootprintDecal(id, x, z, direction = 0) {
    return requireWorld().createStalkerFootprintDecal(id, x, z, direction);
}

function updateStalkerFootprintDecal(id, x, z, direction = 0, onComplete = null) {
    return requireWorld().updateStalkerFootprintDecal(id, x, z, direction, onComplete);
}

function removeStalkerFootprintDecal(id) {
    return requireWorld().removeStalkerFootprintDecal(id);
}

function setPlayerPosition(position) {
    return requireWorld().setPlayerPosition(position);
}

function getWorldStatus() {
    return getStatus();
}

function resetSession() {
    const world = requireWorld();
    const player = world.resetPlayerPosition();
    setMovementLocked(false);
    state.movementSteps = 0;
    state.randomEncountersTriggered = 0;
    state.manifestationsTriggered = 0;
    return player;
}

/* =========================================================
   PLAYER MOVEMENT API
   ========================================================= */

function moveForward(distance = 1) {
    const world = requireWorld();

    validateNumber(distance, "Movement distance");

    if (state.movementLocked) {
        return false;
    }

    return world.moveForward(distance);
}

function turn(amount = 1) {
    const world = requireWorld();

    validateNumber(amount, "Turn amount");

    if (state.movementLocked) {
        return false;
    }

    return world.turn(amount);
}

function isWalkable(x, z) {
    const world = requireWorld();
    validateNumber(x, "Grid X");
    validateNumber(z, "Grid Z");
    return world.isWalkable(x, z);
}

function findNearestWalkableTileOutsideView(x, z) {
    const world = requireWorld();
    validateNumber(x, "Origin X");
    validateNumber(z, "Origin Z");
    return world.findNearestWalkableTileOutsideView(x, z);
}

function registerInspectableTarget(target) {
    return requireWorld().registerInspectableTarget(target);
}

function updateInspectableTarget(id, x, z) {
    return requireWorld().updateInspectableTarget(id, x, z);
}

function removeInspectableTarget(id) {
    return requireWorld().removeInspectableTarget(id);
}

function inspect() { return requireWorld().inspect(); }
function beginEyeLook() { if (state.movementLocked) return false; return requireWorld().beginEyeLook(); }
function registerObservationTarget(target) { return requireWorld().registerObservationTarget(target); }
function removeObservationTarget(id) { return requireWorld().removeObservationTarget(id); }
function updateObservationTarget(id, x, z) { return requireWorld().updateObservationTarget(id, x, z); }
function setEyeLookOffset(yawDegrees, pitchDegrees) { if (state.movementLocked) return false; return requireWorld().setEyeLookOffset(yawDegrees, pitchDegrees); }
function releaseEyeLook() { return state.instance?.releaseEyeLook() || false; }
function getEyeLookState() { return requireWorld().getEyeLookState(); }
function getEyeObservation() { if (state.movementLocked) return Object.freeze({ available: false, message: "The Eye is unavailable during Combat." }); return requireWorld().getEyeObservation(); }
function getObjectReference(id) { const world = requireWorld(); const target = world.getObservationTarget(id) || (typeof id === "string" ? world.getObservationTarget("talker-eye-" + id) : null); return target && target.visible !== false ? Object.freeze({ id: target.id, type: target.type, label: target.label, x: target.x, z: target.z }) : null; }
function highlightObject(id) { return requireWorld().highlightObservationTarget(id); }

function unlockDoor(doorId, keyType) {
    const changed = requireWorld().unlockDoor(doorId, keyType);
    if (changed) publishPersistentCommit("unlockDoor", { doorId, keyType });
    return changed;
}

function openDoor(doorId) {
    const changed = requireWorld().openDoor(doorId);
    if (changed) publishPersistentCommit("openDoor", { doorId });
    return changed;
}
function setChestEmpty(id) {
    const changed = requireWorld().setChestEmpty(id);
    if (changed) publishPersistentCommit("setChestEmpty", { id });
    return changed;
}

function getPersistentState() {
    return requireWorld().getPersistentState();
}

function getState() {
    return Object.freeze({
        mapId: state.mapData?.id || null,
        mapData: state.mapData ? JSON.parse(JSON.stringify(state.mapData)) : null,
        world: getPersistentState(),
        fieldObjects: Object.freeze([...state.fieldObjectRecords.values()].map(record => Object.freeze({ ...record }))),
        runtimeRecords: Object.freeze([...state.runtimeRecords.entries()].map(([key, value]) => Object.freeze({ key, value: JSON.parse(JSON.stringify(value)) })))
    });
}

function getRevision() { return state.persistenceRevision; }

function subscribe(callback) {
    if (typeof callback !== "function") throw new TypeError("[XANADU] World persistence subscriber must be a function.");
    state.persistenceSubscribers.add(callback);
    return () => state.persistenceSubscribers.delete(callback);
}

function publishPersistentCommit(method, args = {}) {
    state.persistenceRevision += 1;
    const snapshot = getState();
    const operation = Object.freeze({ method, arguments: Object.freeze({ ...args }) });
    for (const callback of [...state.persistenceSubscribers]) {
        try { callback(snapshot, state.persistenceRevision, operation); }
        catch (error) { console.error("[XANADU] World persistence subscriber failed:", error); }
    }
    return snapshot;
}

function validateSnapshot(snapshot) {
    if (!snapshot || typeof snapshot !== "object" || snapshot.mapId !== state.mapData?.id ||
        !snapshot.mapData || snapshot.mapData.id !== state.mapData?.id ||
        !snapshot.world || typeof snapshot.world !== "object" || !Array.isArray(snapshot.fieldObjects) || !Array.isArray(snapshot.runtimeRecords)) {
        throw new TypeError("[XANADU] World snapshot is incompatible with the active map.");
    }
    const ids = new Set();
    for (const record of snapshot.fieldObjects) {
        if (!record || typeof record.id !== "string" || !record.id.trim() ||
            typeof record.kind !== "string" || !Number.isFinite(record.x) || !Number.isFinite(record.z) ||
            ids.has(record.id)) throw new TypeError("[XANADU] World field-object snapshot is invalid.");
        if (record.kind === "talker" &&
            (typeof record.talkerId !== "string" || record.encounterStart !== "talk")) {
            throw new TypeError("[XANADU] World Talker snapshot must retain identity and its NPC-conversation start trigger.");
        }
        ids.add(record.id);
    }
    return JSON.parse(JSON.stringify(snapshot));
}

function restoreSnapshot(snapshot, metadata = {}) {
    const staged = validateSnapshot(snapshot);
    if (!requireWorld().restorePersistentState(staged.world)) {
        throw new Error("[XANADU] World owner rejected the staged persistent state.");
    }
    const previousSafeTiles = (state.mapData?.tiles || []).filter(tile => tile.terrain === "safeRoom");
    if (previousSafeTiles.length) requireWorld().setSafeRoomTiles(previousSafeTiles, false);
    state.mapData = Object.freeze(staged.mapData);
    const safeTiles = staged.mapData.tiles.filter(tile => tile.terrain === "safeRoom");
    if (safeTiles.length) requireWorld().setSafeRoomTiles(safeTiles, true);
    state.fieldObjectRecords = new Map(staged.fieldObjects.map(record => [record.id, Object.freeze({ ...record })]));
    for (const record of state.fieldObjectRecords.values()) {
        if (record.kind === "talker") requireWorld().updateObservationTarget("talker-eye-" + record.id, record.x, record.z);
    }
    state.runtimeRecords = new Map(staged.runtimeRecords.map(record => [record.key, record.value]));
    publishPersistentCommit("restoreSnapshot", { sourceBlobToken: metadata.sourceBlobToken || null });
    return getState();
}

function restorePersistentState(persistentState) {
    const restored = requireWorld().restorePersistentState(persistentState);
    if (restored) publishPersistentCommit("restorePersistentState");
    return restored;
}

function registerFieldObject(record) {
    if (!record || typeof record.id !== "string" || !record.id.trim() ||
        typeof record.kind !== "string" || !Number.isFinite(record.x) || !Number.isFinite(record.z)) {
        throw new TypeError("[XANADU] World field-object registration requires an ID, kind, and tile position.");
    }
    const stored = Object.freeze({
        id: record.id, kind: record.kind, x: record.x, z: record.z,
        ...(typeof record.talkerId === "string" ? { talkerId: record.talkerId } : {}),
        ...(typeof record.encounterStart === "string" ? { encounterStart: record.encounterStart } : {}),
        ...(record.metadata && typeof record.metadata === "object" ? { metadata: JSON.parse(JSON.stringify(record.metadata)) } : {})
    });
    state.fieldObjectRecords.set(stored.id, stored);
    publishPersistentCommit("registerFieldObject", { id: stored.id, kind: stored.kind });
    return stored;
}

function updateFieldObject(id, position) {
    const current = state.fieldObjectRecords.get(id);
    if (!current || !position || !Number.isFinite(position.x) || !Number.isFinite(position.z)) return false;
    const updated = { ...current, x: position.x, z: position.z };
    if (current.metadata?.transform?.position) {
        updated.metadata = {
            ...current.metadata,
            transform: {
                ...current.metadata.transform,
                position: {
                    ...current.metadata.transform.position,
                    x: position.x + 0.5,
                    z: position.z + 0.5
                }
            }
        };
    }
    state.fieldObjectRecords.set(id, Object.freeze(updated));
    if (current.kind === "talker") requireWorld().updateObservationTarget("talker-eye-" + id, position.x, position.z);
    publishPersistentCommit("updateFieldObject", { id });
    return true;
}

function removeFieldObject(id) {
    const removed = state.fieldObjectRecords.delete(id);
    if (removed) publishPersistentCommit("removeFieldObject", { id });
    return removed;
}

function setWorldRuntimeRecord(key, value) {
    if (typeof key !== "string" || !key.trim()) throw new TypeError("[XANADU] World runtime record key is required.");
    const stored = JSON.parse(JSON.stringify(value));
    state.runtimeRecords.set(key, stored);
    publishPersistentCommit("setWorldRuntimeRecord", { key });
    return true;
}

function getWorldRuntimeRecord(key) {
    if (typeof key !== "string") return null;
    const value = state.runtimeRecords.get(key);
    return value === undefined ? null : JSON.parse(JSON.stringify(value));
}

function setYomaEdgeBlocked(x, z, direction, blocked = true) {
    const changed = requireWorld().setYomaEdgeBlocked(x, z, direction, blocked);
    if (changed) publishPersistentCommit("setYomaEdgeBlocked", { x, z, direction, blocked });
    return changed;
}

function extinguishCandle(id) {
    const changed = requireWorld().extinguishCandle(id);
    if (changed) publishPersistentCommit("extinguishCandle", { id });
    return changed;
}

function destroyFalseWall(id) {
    const changed = requireWorld().destroyFalseWall(id);
    if (changed) publishPersistentCommit("destroyFalseWall", { id });
    return changed;
}

function destroyChest(id) {
    const changed = requireWorld().destroyChest(id);
    if (changed) publishPersistentCommit("destroyChest", { id });
    return changed;
}

function setDoorDamaged(id) {
    const changed = requireWorld().setDoorDamaged(id);
    if (changed) publishPersistentCommit("setDoorDamaged", { id });
    return changed;
}

function dispelDoor(id) {
    const changed = requireWorld().dispelDoor(id);
    if (changed) publishPersistentCommit("dispelDoor", { id });
    return changed;
}

function demolishDoor(id) {
    const changed = requireWorld().demolishDoor(id);
    if (changed) publishPersistentCommit("demolishDoor", { id });
    return changed;
}

function spawnNormalChest(x, z, id) {
    const changed = requireWorld().spawnNormalChest(x, z, id);
    if (changed) publishPersistentCommit("spawnNormalChest", { x, z, id });
    return changed;
}

function isPlacementClear(object) {
    return requireWorld().isPlacementClear(object);
}

function validateYomaFootprint(center, width, depth, yaw, reservedFootprints = []) {
    return requireWorld().validateYomaFootprint(center, width, depth, yaw, reservedFootprints);
}

function createMimicChest(x, z, id) {
    const created = requireWorld().createMimicChest(x, z, id);
    if (created) publishPersistentCommit("createMimicChest", { x, z, id });
    return created;
}

function createObelisk(x, z, id) {
    return requireWorld().createObelisk(x, z, id);
}

function updateObeliskPlacement(oldX, oldZ, newX, newZ) {
    if (![oldX, oldZ, newX, newZ].every(Number.isInteger)) throw new TypeError("[XANADU] Obelisk placement updates require integer tile coordinates.");
    const current = state.mapData;
    if (!current || !Array.isArray(current.placements)) return false;
    let updated = false;
    const placements = current.placements.map(placement => {
        if (!updated && placement.type === "obelisk" && placement.x === oldX && placement.z === oldZ) {
            updated = true;
            return Object.freeze({ ...placement, x: newX, z: newZ });
        }
        return placement;
    });
    if (updated) {
        state.mapData = Object.freeze({ ...current, placements: Object.freeze(placements) });
        const obelisk = [...state.fieldObjectRecords.values()].find(record => record.kind === "obelisk" && record.x === oldX && record.z === oldZ);
        if (obelisk) state.fieldObjectRecords.set(obelisk.id, Object.freeze({ ...obelisk, x: newX, z: newZ }));
        publishPersistentCommit("updateObeliskPlacement", { oldX, oldZ, newX, newZ });
    }
    return updated;
}

function setSafeRoom(tiles, safe = true) {
    if (!Array.isArray(tiles) || typeof safe !== "boolean") throw new TypeError("[XANADU] Safe-room updates require tile coordinates and a boolean state.");
    const current = state.mapData;
    if (!current || !Array.isArray(current.tiles)) throw new Error("[XANADU] Safe-room updates require an authored map.");
    const keys = new Set(tiles.filter(tile => tile && Number.isInteger(tile.x) && Number.isInteger(tile.z)).map(tile => tile.x + "," + tile.z));
    const nextTiles = current.tiles.map(tile => {
        if (!keys.has(tile.x + "," + tile.z)) return tile;
        return Object.freeze({ ...tile, terrain: safe ? "safeRoom" : "room" });
    });
    const changed = requireWorld().setSafeRoomTiles(tiles, safe);
    state.mapData = Object.freeze({ ...current, tiles: Object.freeze(nextTiles) });
    if (changed) publishPersistentCommit("setSafeRoom", { safe });
    return changed;
}

/* =========================================================
   ENCOUNTER INTEGRATION STATUS
   ========================================================= */

function getEncounterIntegrationStatus() {
    return Object.freeze({
        battleConnected: Boolean(state.battle),
        randomEncounterConnected: Boolean(state.randomEncounter),
        manifestationConnected: Boolean(state.manifestation),
        battleSubscriptionActive: Boolean(state.battleUnsubscribe),
        movementLocked: state.movementLocked,
        successfulMovementSteps: state.movementSteps,
        randomEncounterTriggers: state.randomEncountersTriggered,
        manifestationTriggers: state.manifestationsTriggered
    });
}

/* =========================================================
   WORLD GEOMETRY AND MATERIAL ACCESS
   ========================================================= */

function getFloorCount() {
    return requireWorld().getFloorCount();
}

function getMaterialTargets() {
    return requireWorld().getMaterialTargets();
}

function getMaterialTargetMeshes(materialId) {
    return requireWorld().getMaterialTargetMeshes(materialId);
}

function getMaterialTargetCounts() {
    return requireWorld().getMaterialTargetCounts();
}

/* =========================================================
   STATUS
   ========================================================= */

function getStatus() {
    return Object.freeze({
        id: AUTHORITY_ID,
        version: AUTHORITY_VERSION,
        status: state.status,

        ready:
            state.status === "initialized" ||
            state.status === "started",

        gameplayConnected: Boolean(state.gameplay),
        worldRootAvailable: Boolean(state.instance),
        movementLocked: state.movementLocked,

        encounterIntegration:
            getEncounterIntegrationStatus(),

        error: state.error
            ? state.error.message
            : null
    });
}

/* =========================================================
   SHUTDOWN
   ========================================================= */

function shutdown() {
    if (state.battleUnsubscribe) {
        state.battleUnsubscribe();
        state.battleUnsubscribe = null;
    }

    if (state.instance) {
        state.instance.shutdown();
        state.instance = null;
    }

    state.gameplay = null;
    state.canvas = null;
    state.mapData = null;
    state.stepHandler = null;

    state.battle = null;
    state.randomEncounter = null;
    state.manifestation = null;

    state.movementLocked = false;

    state.movementSteps = 0;
    state.randomEncountersTriggered = 0;
    state.manifestationsTriggered = 0;

    state.status = "uninitialized";
    state.error = null;

    console.info(
        "[XANADU] World Authority shut down."
    );
}

/* =========================================================
   AUTHORITY EXPORT
   ========================================================= */

export const WORLD_AUTHORITY = Object.freeze({
    id: AUTHORITY_ID,
    version: AUTHORITY_VERSION,

    initialize,
    start,

    getWorld,
    getMapData,
    setStepHandler,
    setEncounterStepModifier,
    replaceWorld,
    getWorldRoot,
    getPlayerState,
    setCharacterProfile,
    setCharacterCards,
    setCharacterProfilePackage,
    setLegacyCharacterForTesting,
    getCharacterProfile,
    getRuntimeCharacterProfile,
    createStalkerFootprintDecal,
    updateStalkerFootprintDecal,
    removeStalkerFootprintDecal,
    setPlayerPosition,
    getWorldStatus,

    moveForward,
    turn,
    isWalkable,
    findNearestWalkableTileOutsideView,
    registerInspectableTarget,
    updateInspectableTarget,
    removeInspectableTarget,
    inspect,
    beginEyeLook, registerObservationTarget, updateObservationTarget, removeObservationTarget, setEyeLookOffset, releaseEyeLook, getEyeLookState, getEyeObservation, getObjectReference, highlightObject,
    unlockDoor,
    openDoor,
    setChestEmpty,
    getPersistentState,
    restorePersistentState,
    getState,
    getRevision,
    subscribe,
    validateSnapshot,
    restoreSnapshot,
    registerFieldObject,
    updateFieldObject,
    removeFieldObject,
    setWorldRuntimeRecord,
    getWorldRuntimeRecord,
    setYomaEdgeBlocked,
    extinguishCandle,
    destroyFalseWall,
    destroyChest,
    setDoorDamaged,
    dispelDoor,
    demolishDoor,
    spawnNormalChest,
    isPlacementClear,
    validateYomaFootprint,
    createMimicChest,
    createObelisk,
    setSafeRoom,
    updateObeliskPlacement,

    setMovementLocked,
    isMovementLocked,

    connectBattleAuthority,
    connectEncounterSystems,
    getEncounterIntegrationStatus,

    getFloorCount,
    getMaterialTargets,
    getMaterialTargetMeshes,
    getMaterialTargetCounts,

    resetSession,
    getStatus,
    shutdown
});

export {
    initialize,
    start,

    getWorld,
    getMapData,
    setStepHandler,
    setEncounterStepModifier,
    replaceWorld,
    getWorldRoot,
    getPlayerState,
    setCharacterProfile,
    setCharacterCards,
    setCharacterProfilePackage,
    setLegacyCharacterForTesting,
    getCharacterProfile,
    getRuntimeCharacterProfile,
    createStalkerFootprintDecal,
    updateStalkerFootprintDecal,
    removeStalkerFootprintDecal,
    setPlayerPosition,
    getWorldStatus,

    moveForward,
    turn,
    isWalkable,
    findNearestWalkableTileOutsideView,
    registerInspectableTarget,
    updateInspectableTarget,
    removeInspectableTarget,
    inspect,
    beginEyeLook, registerObservationTarget, removeObservationTarget, setEyeLookOffset, releaseEyeLook, getEyeLookState, getEyeObservation,
    setYomaEdgeBlocked,
    isPlacementClear,
    validateYomaFootprint,

    setMovementLocked,
    isMovementLocked,

    connectBattleAuthority,
    connectEncounterSystems,
    getEncounterIntegrationStatus,

    getFloorCount,
    getMaterialTargets,
    getMaterialTargetMeshes,
    getMaterialTargetCounts,

    resetSession,
    getStatus,
    shutdown
};

export default WORLD_AUTHORITY;
