
/*
 * XANADU — YŌMA BATTLE ADAPTER
 * File: AUTHORITIES/07_GAMEPLAY/COMBAT/Yoma/YOMA_BATTLE_ADAPTER.js
 * Version: 1.3.5
 *
 * Responsibilities:
 * - Listen for Battle Authority lifecycle events.
 * - Identify Yōma enemy participants.
 * - Calculate their enemy formation.
 * - Instantiate their models through Yōma Instance Authority.
 * - Despawn each generated model when its Battle participant dies or is removed.
 * - Clear remaining battle instances when battle ends.
 *
 * Exclusions:
 * - No player-side model generation.
 * - No party composition or restrictions.
 * - No camera or perspective changes.
 * - No random encounter selection.
 * - No enemy AI or combat resolution.
 */

import { getYomaDefinition } from "./YOMA_ROSTER.js";

const AUTHORITY_ID = "YOMA_BATTLE_ADAPTER";
const AUTHORITY_VERSION = "1.3.5";

function isNonEmptyString(value) {
    return typeof value === "string" && value.trim().length > 0;
}

function isFiniteNumber(value) {
    return typeof value === "number" && Number.isFinite(value);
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

export function createYomaBattleAdapter() {
    let context = null;

    let battleAuthority = null;
    let formationAuthority = null;
    let instanceAuthority = null;

    let unsubscribeBattle = null;

    let initialized = false;
    let started = false;
    let processing = false;

    let positionResolver = null;
    let formationOptionsResolver = null;

    let activeEncounterId = null;
    let activeInstances = new Map();

    let lastError = null;

    function getSnapshot() {
        return {
            id: AUTHORITY_ID,
            version: AUTHORITY_VERSION,
            initialized,
            started,
            processing,
            battleConnected: Boolean(battleAuthority),
            formationConnected: Boolean(formationAuthority),
            instanceConnected: Boolean(instanceAuthority),
            positionResolverConfigured:
                typeof positionResolver === "function",
            formationOptionsResolverConfigured:
                typeof formationOptionsResolver === "function",
            activeEncounterId,
            activeInstanceCount: activeInstances.size,
            activeInstances: Array.from(activeInstances.values())
                .map(record => ({ ...record })),
            lastError
        };
    }

    function requireStarted() {
        if (!started) {
            throw new Error(
                "Yōma Battle Adapter has not started."
            );
        }
    }

    function getYomaEnemies(snapshot) {
        if (!snapshot || !Array.isArray(snapshot.participants)) {
            return [];
        }

        return snapshot.participants
            .filter(participant =>
                participant.side === "enemy" &&
                isNonEmptyString(participant.metadata?.yomaId)
            )
            .map(participant => {
                const yomaId = participant.metadata.yomaId;
                const definition = getYomaDefinition(yomaId);

                if (!definition) {
                    throw new Error(
                        `Unknown Yōma participant: ${yomaId}`
                    );
                }

                return {
                    participantId: participant.id,
                    name: participant.name || definition.name,
                    yomaId,
                    size: definition.size ?? "Unknown",
                    scale: 1
                };
            });
    }

    function resolveInstancePosition(formationPosition, enemy, index, reservedFootprints = []) {
        if (typeof positionResolver !== "function") {
            throw new Error(
                "Yōma battle positioning requires a configured position resolver."
            );
        }

        const resolved = positionResolver(
            clone(formationPosition),
            clone(enemy),
            index,
            clone(reservedFootprints)
        );

        if (!resolved || typeof resolved !== "object") {
            throw new TypeError(
                "Position resolver must return a transform object."
            );
        }

        const position = resolved.position;

        if (
            !position ||
            !isFiniteNumber(position.x) ||
            !isFiniteNumber(position.y) ||
            !isFiniteNumber(position.z)
        ) {
            throw new TypeError(
                "Resolved Yōma position requires finite x, y, and z coordinates."
            );
        }

        const rotation = resolved.rotation ?? formationPosition.rotation;

        if (
            !rotation ||
            !isFiniteNumber(rotation.x) ||
            !isFiniteNumber(rotation.y) ||
            !isFiniteNumber(rotation.z)
        ) {
            throw new TypeError(
                "Resolved Yōma rotation requires finite x, y, and z coordinates."
            );
        }

        const scale = resolved.scale ?? formationPosition.scale ?? 1;

        if (!isFiniteNumber(scale) || scale <= 0) {
            throw new TypeError(
                "Resolved Yōma scale must be a positive number."
            );
        }

        return {
            position: { ...position },
            rotation: { ...rotation },
            scale,
            footprint: resolved.footprint ? clone(resolved.footprint) : null
        };
    }

    function removeActiveInstances() {
        if (!instanceAuthority) return;

        // The Instance Authority is the source of truth for scene objects.
        // Sweep every battle-scoped instance, not only IDs still present in
        // this adapter's local registry; this prevents duplicate or orphaned
        // models when a battle is restored or the World root is rebound.
        const instanceIds = new Set(activeInstances.keys());
        if (typeof instanceAuthority.getYomaInstanceRecords === "function") {
            for (const record of instanceAuthority.getYomaInstanceRecords()) {
                if (record.id.startsWith("battle-")) instanceIds.add(record.id);
            }
        }

        for (const instanceId of instanceIds) {
            try {
                instanceAuthority.removeYomaInstance(instanceId);
            } catch (error) {
                console.error(
                    `[XANADU] Could not remove Yōma instance ${instanceId}:`,
                    error
                );
            }
        }

        activeInstances.clear();
        activeEncounterId = null;
    }

    function instantiateBattleEnemies(snapshot) {
        requireStarted();

        if (processing) {
            throw new Error(
                "Yōma battle instantiation is already processing."
            );
        }

        if (!snapshot || snapshot.phase !== "active") {
            throw new Error(
                "Yōma models can only be instantiated for an active battle."
            );
        }

        if (!isNonEmptyString(snapshot.encounterId)) {
            throw new Error(
                "Battle snapshot requires an encounter ID."
            );
        }

        if (activeEncounterId === snapshot.encounterId) {
            return getSnapshot();
        }

        if (snapshot.metadata?.encounterType === "talk") {
            removeActiveInstances();
            activeEncounterId = snapshot.encounterId;
            lastError = null;
            return getSnapshot();
        }

        processing = true;

        try {
            removeActiveInstances();

            const enemies = getYomaEnemies(snapshot);

            if (enemies.length === 0) {
                throw new Error(
                    "Active battle contains no recognized Yōma enemies."
                );
            }

            if (enemies.length > 3) {
                throw new RangeError("Yōma battle formations are limited to three enemies.");
            }

            const formationEnemies = enemies.map(enemy => ({
                id: enemy.participantId,
                name: enemy.name,
                size: enemy.size,
                scale: enemy.scale
            }));
            const formationOptions = typeof formationOptionsResolver === "function"
                ? formationOptionsResolver(clone(snapshot), clone(enemies)) || {}
                : {};
            const formation = formationAuthority.calculate(formationEnemies, formationOptions);

            if (
                !formation ||
                !Array.isArray(formation.positions) ||
                formation.positions.length !== enemies.length
            ) {
                throw new Error(
                    "Battle Formation returned an invalid formation."
                );
            }

            // Validate every complete footprint before instantiating any model.
            const placements = [];
            const reservedFootprints = [];
            for (let index = 0; index < enemies.length; index += 1) {
                const enemy = enemies[index], formationPosition = formation.positions[index];
                const transform = resolveInstancePosition(formationPosition, enemy, index, reservedFootprints);
                placements.push({ enemy, formationPosition, transform });
                if (transform.footprint) reservedFootprints.push(transform.footprint);
            }
            const created = [];
            try {
                for (const { enemy, formationPosition, transform } of placements) {
                    const instanceId = `battle-${snapshot.encounterId}-${enemy.participantId}`;
                    instanceAuthority.createYomaInstance(enemy.yomaId, {
                        instanceId, position: transform.position,
                        rotation: transform.rotation, scale: transform.scale
                    });
                    const record = {
                        instanceId, participantId: enemy.participantId,
                        yomaId: enemy.yomaId, name: enemy.name, size: enemy.size,
                        footprintTiles: transform.footprint?.tiles ?? [],
                        formationSlot: clone(formationPosition.slot)
                    };
                    created.push(record);
                    activeInstances.set(instanceId, record);
                }
            } catch (error) {
                for (const record of created) {
                    try {
                        instanceAuthority.removeYomaInstance(
                            record.instanceId
                        );
                    } catch (cleanupError) {
                        console.error(
                            "[XANADU] Yōma instance rollback failed:",
                            cleanupError
                        );
                    }
                }

                activeInstances.clear();

                throw error;
            }

            activeEncounterId = snapshot.encounterId;
            lastError = null;

            console.info(
                "[XANADU] Yōma battle models instantiated.",
                getSnapshot()
            );

            return getSnapshot();
        } catch (error) {
            lastError = error.message;
            throw error;
        } finally {
            processing = false;
        }
    }

    function handleBattleEvent(snapshot, event) {
        if (!started || !snapshot) return;

        if (event === "battle-started") {
            try {
                instantiateBattleEnemies(snapshot);
            } catch (error) {
                lastError = error.message;

                console.error(
                    "[XANADU] Yōma battle initialization failed:",
                    error
                );
            }
        }

        // Reconcile both registries against the current encounter. Any
        // encounter-scoped model outside the active encounter is stale, and
        // any current-encounter model without a living hostile participant
        // must be removed. This catches orphaned scene objects even when the
        // adapter's local registry was reset or lost during a World rebind.
        const participants = new Map(
            (snapshot.participants || []).map(participant => [participant.id, participant])
        );
        const encounterPrefix = snapshot.phase === "active" && isNonEmptyString(snapshot.encounterId)
            ? `battle-${snapshot.encounterId}-`
            : null;
        const instanceRecords = typeof instanceAuthority.getYomaInstanceRecords === "function"
            ? instanceAuthority.getYomaInstanceRecords()
            : [];

        for (const instance of instanceRecords) {
            if (!instance.id.startsWith("battle-")) continue;
            if (!encounterPrefix || !instance.id.startsWith(encounterPrefix)) {
                try {
                    instanceAuthority.removeYomaInstance(instance.id);
                    activeInstances.delete(instance.id);
                } catch (error) {
                    console.error(
                        `[XANADU] Could not remove stale battle Yōma instance ${instance.id}:`,
                        error
                    );
                }
                continue;
            }
            const participantId = instance.id.slice(encounterPrefix.length);
            const participant = participants.get(participantId);
            if (participant?.side === "enemy" && Number(participant.vitals?.hp) > 0) continue;
            try {
                instanceAuthority.removeYomaInstance(instance.id);
                activeInstances.delete(instance.id);
            } catch (error) {
                console.error(
                    `[XANADU] Could not despawn orphaned Yōma instance ${instance.id}:`,
                    error
                );
            }
        }

        for (const [instanceId, record] of Array.from(activeInstances.entries())) {
            const participant = participants.get(record.participantId);
            if (participant?.side === "enemy" && Number(participant.vitals?.hp) > 0) continue;
            try {
                instanceAuthority.removeYomaInstance(instanceId);
                activeInstances.delete(instanceId);
            } catch (error) {
                console.error(
                    `[XANADU] Could not despawn defeated Yōma instance ${instanceId}:`,
                    error
                );
            }
        }

        if (event === "participant-updated" || event === "participant-removed") return;

        if (
            event === "battle-ended" ||
            event === "battle-reset"
        ) {
            removeActiveInstances();
            lastError = null;

            console.info(
                "[XANADU] Yōma battle instances cleared."
            );
        }
    }

    function setFormationOptionsResolver(resolver) {
        if (typeof resolver !== "function") throw new TypeError("Formation options resolver must be a function.");
        if (activeInstances.size > 0) throw new Error("Formation options resolver cannot change during an active Yōma battle.");
        formationOptionsResolver = resolver;
        return true;
    }

    function setPositionResolver(resolver) {
        if (typeof resolver !== "function") {
            throw new TypeError(
                "Position resolver must be a function."
            );
        }

        if (activeInstances.size > 0) {
            throw new Error(
                "Position resolver cannot change during an active Yōma battle."
            );
        }

        positionResolver = resolver;

        return true;
    }

    async function initialize(runtimeContext) {
        if (initialized) return getSnapshot();

        context = runtimeContext ?? null;

        if (!context || typeof context.getAuthority !== "function") {
            throw new Error(
                "Yōma Battle Adapter requires runtime authority access."
            );
        }

        battleAuthority = context.getAuthority("battle");
        formationAuthority = context.getAuthority("battle-formation");
        instanceAuthority = context.getAuthority("yoma-instance");

        if (!battleAuthority) {
            throw new Error("Battle Authority is unavailable.");
        }

        if (!formationAuthority) {
            throw new Error("Battle Formation Authority is unavailable.");
        }

        if (!instanceAuthority) {
            throw new Error("Yōma Instance Authority is unavailable.");
        }

        if (
            typeof battleAuthority.subscribe !== "function" ||
            typeof formationAuthority.calculate !== "function" ||
            typeof instanceAuthority.createYomaInstance !== "function" ||
            typeof instanceAuthority.removeYomaInstance !== "function" ||
            typeof instanceAuthority.getYomaInstanceRecords !== "function"
        ) {
            throw new Error(
                "A required Yōma battle dependency is missing its API."
            );
        }

        initialized = true;

        console.info(
            "[XANADU] Yōma Battle Adapter initialized."
        );

        return getSnapshot();
    }

    async function start() {
        if (!initialized) {
            throw new Error(
                "Yōma Battle Adapter must be initialized first."
            );
        }

        if (started) return getSnapshot();

        unsubscribeBattle = battleAuthority.subscribe(
            handleBattleEvent
        );

        started = true;

        // A restored or already-running encounter may predate this
        // subscription. Rebuild its models from the current authoritative
        // Battle snapshot instead of waiting for another battle-started event.
        const currentBattle = battleAuthority.getState();
        if (currentBattle?.phase === "active") {
            try {
                instantiateBattleEnemies(currentBattle);
            } catch (error) {
                lastError = error.message;
                console.error("[XANADU] Could not reconcile active Yōma battle on adapter start:", error);
            }
        }

        console.info(
            "[XANADU] Yōma Battle Adapter ready."
        );

        return getSnapshot();
    }

    async function shutdown() {
        if (!initialized && !started) return;

        if (typeof unsubscribeBattle === "function") {
            unsubscribeBattle();
            unsubscribeBattle = null;
        }

        removeActiveInstances();

        context = null;

        battleAuthority = null;
        formationAuthority = null;
        instanceAuthority = null;

        positionResolver = null;
        formationOptionsResolver = null;

        processing = false;
        started = false;
        initialized = false;

        lastError = null;

        console.info(
            "[XANADU] Yōma Battle Adapter shut down."
        );
    }

    return Object.freeze({
        id: AUTHORITY_ID,
        version: AUTHORITY_VERSION,

        initialize,
        start,
        shutdown,

        setPositionResolver,
        setFormationOptionsResolver,
        instantiateBattleEnemies,
        removeActiveInstances,

        getState: getSnapshot,
        getStatus: getSnapshot
    });
}

export const YOMA_BATTLE_ADAPTER =
    createYomaBattleAdapter();

export const initialize = (...args) =>
    YOMA_BATTLE_ADAPTER.initialize(...args);

export const start = (...args) =>
    YOMA_BATTLE_ADAPTER.start(...args);

export const shutdown = (...args) =>
    YOMA_BATTLE_ADAPTER.shutdown(...args);

export const setPositionResolver = (...args) =>
    YOMA_BATTLE_ADAPTER.setPositionResolver(...args);

export const setFormationOptionsResolver = (...args) =>
    YOMA_BATTLE_ADAPTER.setFormationOptionsResolver(...args);

export const instantiateBattleEnemies = (...args) =>
    YOMA_BATTLE_ADAPTER.instantiateBattleEnemies(...args);

export const removeActiveInstances = (...args) =>
    YOMA_BATTLE_ADAPTER.removeActiveInstances(...args);

export const getState = (...args) =>
    YOMA_BATTLE_ADAPTER.getState(...args);

export const getStatus = (...args) =>
    YOMA_BATTLE_ADAPTER.getStatus(...args);

export default YOMA_BATTLE_ADAPTER;
