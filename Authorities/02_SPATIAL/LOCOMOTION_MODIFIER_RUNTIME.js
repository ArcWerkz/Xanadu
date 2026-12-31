"use strict";

/*
 * XANADU LOCOMOTION MODIFIER RUNTIME
 *
 * Owns event-driven activation and release of authored locomotion
 * modifiers. It does not own player health, world movement, or rendering.
 *
 * The runtime evaluates modifier weights on demand, so consumers can sample
 * the composed profile from their animation/update loop without this module
 * installing its own timer or frame listener.
 */

const AUTHORITY_VERSION = "1.0.0";
const CONTROL_KEYS = Object.freeze(["cadence", "stride", "impact", "sway", "stabilize"]);

const DEFAULT_DEFINITIONS = Object.freeze({
    wounded: Object.freeze({
        id: "wounded",
        label: "Wounded",
        description: "Protective movement after player health loss.",
        fadeInSeconds: 0.35,
        fadeOutSeconds: 0.55,
        controls: Object.freeze({ cadence: 0.78, stride: 1.12, impact: 0.72, sway: 0.78, stabilize: 0.72 })
    }),
    pressured: Object.freeze({
        id: "pressured",
        label: "Pressured",
        description: "Urgent movement under immediate threat.",
        fadeInSeconds: 0.2,
        fadeOutSeconds: 0.4,
        controls: Object.freeze({ cadence: 1.18, stride: 1.08, impact: 1.08, sway: 1.16, stabilize: 0.82 })
    }),
    exhausted: Object.freeze({
        id: "exhausted",
        label: "Exhausted",
        description: "Heavy, depleted movement.",
        fadeInSeconds: 0.6,
        fadeOutSeconds: 0.8,
        controls: Object.freeze({ cadence: 0.72, stride: 0.82, impact: 0.88, sway: 1.18, stabilize: 0.68 })
    }),
    injured_leg: Object.freeze({
        id: "injured_leg",
        label: "Injured leg",
        description: "Protective asymmetric gait.",
        fadeInSeconds: 0.35,
        fadeOutSeconds: 0.65,
        controls: Object.freeze({ cadence: 0.86, stride: 0.76, impact: 0.64, sway: 1.24, stabilize: 0.76 })
    })
});

function clone(value) {
    if (Array.isArray(value)) return value.map(clone);
    if (value && typeof value === "object") {
        const result = {};
        for (const [key, item] of Object.entries(value)) result[key] = clone(item);
        return result;
    }
    return value;
}

function clamp01(value) {
    return Math.max(0, Math.min(1, Number(value) || 0));
}

function validateDefinition(id, definition) {
    if (!definition || typeof definition !== "object" || definition.id !== id) {
        throw new TypeError("[XANADU] Locomotion modifier definition must match its ID.");
    }
    for (const key of CONTROL_KEYS) {
        const value = definition.controls?.[key] ?? 1;
        if (!Number.isFinite(value) || value < 0) {
            throw new TypeError("[XANADU] Modifier control " + key + " must be a non-negative number.");
        }
    }
    for (const key of ["fadeInSeconds", "fadeOutSeconds"]) {
        if (definition[key] !== undefined && (!Number.isFinite(definition[key]) || definition[key] < 0)) {
            throw new TypeError("[XANADU] Modifier " + key + " must be a non-negative number.");
        }
    }
}

function createLocomotionModifierRuntime(options = {}) {
    const gameState = options.gameStateAuthority || null;
    const definitions = clone(options.definitions || DEFAULT_DEFINITIONS);
    const instances = new Map();
    let unsubscribeGameState = null;
    let initialized = false;
    let revision = 0;

    for (const [id, definition] of Object.entries(definitions)) validateDefinition(id, definition);

    function getDefinition(id) {
        return definitions[id] ? clone(definitions[id]) : null;
    }

    function getDefinitions() {
        return clone(definitions);
    }

    // Editor-authored definitions replace defaults without changing
    // activation sources or any modifier's current transition.
    function setDefinitions(nextDefinitions) {
        if (!nextDefinitions || typeof nextDefinitions !== "object" || Array.isArray(nextDefinitions)) {
            throw new TypeError("[XANADU] Locomotion modifier definitions must be an object.");
        }
        for (const [id, definition] of Object.entries(nextDefinitions)) validateDefinition(id, definition);
        for (const [id, definition] of Object.entries(nextDefinitions)) definitions[id] = clone(definition);
        revision++;
        return getDefinitions();
    }

    function getOrCreate(id) {
        const definition = definitions[id];
        if (!definition) throw new Error("[XANADU] Unknown locomotion modifier: " + id);
        let instance = instances.get(id);
        if (!instance) {
            instance = {
                id,
                sources: new Set(),
                weight: 0,
                fromWeight: 0,
                targetWeight: 0,
                transitionStartedAt: Date.now(),
                transitionDuration: 0
            };
            instances.set(id, instance);
        }
        return instance;
    }

    function sampleInstance(instance, now = Date.now()) {
        const elapsed = Math.max(0, (now - instance.transitionStartedAt) / 1000);
        const duration = instance.transitionDuration;
        if (duration <= 0 || elapsed >= duration) {
            instance.weight = instance.targetWeight;
        } else {
            const t = clamp01(elapsed / duration);
            const eased = t * t * (3 - 2 * t);
            instance.weight = instance.fromWeight + (instance.targetWeight - instance.fromWeight) * eased;
        }
        if (instance.weight === 0 && instance.targetWeight === 0 && instance.sources.size === 0) {
            instances.delete(instance.id);
        }
        return instance.weight;
    }

    function transition(instance, target, duration) {
        const now = Date.now();
        sampleInstance(instance, now);
        instance.fromWeight = instance.weight;
        instance.targetWeight = target;
        instance.transitionStartedAt = now;
        instance.transitionDuration = Math.max(0, Number(duration) || 0);
        if (instance.transitionDuration === 0) instance.weight = target;
        revision++;
    }

    function activate(id, sourceId = "manual", settings = {}) {
        const definition = definitions[id];
        if (!definition) throw new Error("[XANADU] Unknown locomotion modifier: " + id);
        const source = String(sourceId || "manual");
        const instance = getOrCreate(id);
        const wasInactive = instance.sources.size === 0;
        instance.sources.add(source);
        if (wasInactive || instance.targetWeight === 0) {
            transition(instance, 1, settings.fadeSeconds ?? definition.fadeInSeconds ?? 0.35);
        }
        return getModifierState(id);
    }

    function release(id, sourceId = "manual", settings = {}) {
        const instance = instances.get(id);
        if (!instance) return getModifierState(id);
        instance.sources.delete(String(sourceId || "manual"));
        if (instance.sources.size === 0 && instance.targetWeight !== 0) {
            const definition = definitions[id];
            transition(instance, 0, settings.fadeSeconds ?? definition.fadeOutSeconds ?? 0.5);
        }
        return getModifierState(id);
    }

    function handleEvent(event = {}) {
        const type = String(event.type || "");
        const id = String(event.modifierId || "");
        const sourceId = String(event.sourceId || "game-event");
        if (type === "activate") return activate(id, sourceId, event);
        if (type === "release") return release(id, sourceId, event);
        throw new TypeError("[XANADU] Locomotion modifier event type must be activate or release.");
    }

    function getModifierState(id) {
        const instance = instances.get(id);
        if (!instance) return Object.freeze({ id, active: false, weight: 0, sources: [] });
        const weight = sampleInstance(instance);
        return Object.freeze({
            id,
            active: instance.sources.size > 0 || weight > 0,
            weight,
            targetWeight: instance.targetWeight,
            sources: Object.freeze([...instance.sources])
        });
    }

    function getActiveModifiers() {
        const result = [];
        for (const [id, instance] of instances) {
            const weight = sampleInstance(instance);
            if (weight <= 0 && instance.targetWeight <= 0) continue;
            result.push(Object.freeze({
                id,
                label: definitions[id].label || id,
                weight,
                targetWeight: instance.targetWeight,
                sources: Object.freeze([...instance.sources])
            }));
        }
        return Object.freeze(result);
    }

    function evaluate(baseMovement = {}) {
        const result = {
            cadence: Number.isFinite(baseMovement.cadence) ? baseMovement.cadence : 1,
            stride: Number.isFinite(baseMovement.stride) ? baseMovement.stride : 1,
            impact: Number.isFinite(baseMovement.impact) ? baseMovement.impact : 1,
            sway: Number.isFinite(baseMovement.sway) ? baseMovement.sway : 1,
            stabilize: Number.isFinite(baseMovement.stabilize) ? baseMovement.stabilize : 1
        };
        const active = [];
        for (const [id, instance] of instances) {
            const weight = sampleInstance(instance);
            if (weight <= 0) continue;
            const definition = definitions[id];
            active.push({ id, weight });
            for (const key of CONTROL_KEYS) {
                const target = definition.controls?.[key] ?? 1;
                result[key] *= 1 + (target - 1) * weight;
            }
        }
        return Object.freeze({
            movement: Object.freeze(result),
            modifiers: Object.freeze(active.map(item => Object.freeze(item))),
            revision
        });
    }

    function syncWoundedFromGameplay(snapshot) {
        if (!snapshot?.player) return;
        const player = typeof gameState?.getPlayerState === "function"
            ? gameState.getPlayerState()
            : snapshot.player;
        const hp = Number(player.hp);
        const maxHp = Number(player.maxHp);
        if (!Number.isFinite(hp) || !Number.isFinite(maxHp) || maxHp <= 0) return;
        if (hp < maxHp) activate("wounded", "gameplay:player-wounded");
        else release("wounded", "gameplay:player-wounded");
    }

    function initialize() {
        if (initialized) return getStatus();
        if (gameState) {
            if (typeof gameState.subscribe !== "function" || typeof gameState.getState !== "function") {
                throw new TypeError("[XANADU] Gameplay Authority must expose getState() and subscribe().");
            }
            unsubscribeGameState = gameState.subscribe(snapshot => syncWoundedFromGameplay(snapshot));
            syncWoundedFromGameplay(gameState.getState());
        }
        initialized = true;
        return getStatus();
    }

    function getStatus() {
        return Object.freeze({
            id: "LOCOMOTION_MODIFIER_RUNTIME",
            version: AUTHORITY_VERSION,
            initialized,
            gameplayConnected: Boolean(gameState),
            healthEventConnected: Boolean(unsubscribeGameState),
            definitions: Object.keys(definitions),
            activeModifiers: getActiveModifiers(),
            revision
        });
    }

    function shutdown() {
        if (unsubscribeGameState) unsubscribeGameState();
        unsubscribeGameState = null;
        instances.clear();
        initialized = false;
        revision++;
        return getStatus();
    }

    return Object.freeze({
        version: AUTHORITY_VERSION,
        initialize,
        activate,
        release,
        handleEvent,
        evaluate,
        getDefinition,
        getDefinitions,
        setDefinitions,
        getActiveModifiers,
        getModifierState,
        getStatus,
        shutdown
    });
}

export { DEFAULT_DEFINITIONS, createLocomotionModifierRuntime };
export default createLocomotionModifierRuntime;
