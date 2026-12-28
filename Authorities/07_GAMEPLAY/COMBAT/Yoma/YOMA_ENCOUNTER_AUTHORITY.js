
/*
 * XANADU — YŌMA ENCOUNTER AUTHORITY
 * File: AUTHORITIES/07_GAMEPLAY/COMBAT/Yoma/YOMA_ENCOUNTER_AUTHORITY.js
 * Version: 1.1.1
 *
 * Responsibilities:
 * - Track successful exploration movement steps.
 * - Randomly select encounter thresholds.
 * - Select ordinary Yōma from the random encounter pool.
 * - Initiate Battle Authority when a threshold is reached.
 *
 * Exclusions:
 * - No boss, miniboss, or Talker encounters.
 * - No map manifestations.
 * - No player-side model generation.
 * - No enemy model generation or formation positioning.
 * - No combat resolution or turn management.
 */

import {
    getYomaDefinition,
    getYomaCombatProfile
} from "./YOMA_ROSTER.js";

const AUTHORITY_ID = "YOMA_ENCOUNTER";
const AUTHORITY_VERSION = "1.4.2";

/*
 * Ordinary random encounter pool.
 *
 * Stalkers, bosses, and Talkers are excluded.
 * This pool is intentionally separate from the full Yōma roster.
 */

const RANDOM_ENCOUNTER_POOL = Object.freeze([
    "kappa",
    "yurei",
    "oni",
    "undead_pikeman",
    "wisp_colony",
    "worm_swarm"
]);

const DEFAULT_MIN_STEPS = 6;
const DEFAULT_MAX_STEPS = 18;

function isValidInteger(value) {
    return Number.isInteger(value) && Number.isFinite(value);
}

function isNonEmptyString(value) {
    return typeof value === "string" && value.trim().length > 0;
}

function randomInteger(min, max, random = Math.random) {
    return Math.floor(random() * (max - min + 1)) + min;
}

export function createYomaEncounterAuthority(options = {}) {
    const random = typeof options.random === "function"
        ? options.random
        : Math.random;

    let minimumSteps = DEFAULT_MIN_STEPS;
    let maximumSteps = DEFAULT_MAX_STEPS;

    let context = null;
    let battleAuthority = null;

    let initialized = false;
    let started = false;

    let movementSteps = 0;
    let currentThreshold = null;

    let encounterNumber = 0;
    let lastEncounter = null;
    let lastError = null;

    let partyProvider = null;
    let enemyMetadataProvider = null;
    let battleRoomProvider = null;

    const subscribers = new Set();

    function getSnapshot() {
        return {
            id: AUTHORITY_ID,
            version: AUTHORITY_VERSION,
            initialized,
            started,
            movementSteps,
            currentThreshold,
            remainingSteps: currentThreshold === null
                ? null
                : Math.max(0, currentThreshold - movementSteps),
            minimumSteps,
            maximumSteps,
            encounterNumber,
            lastEncounter: lastEncounter
                ? { ...lastEncounter, yomaIds: [...(lastEncounter.yomaIds || [])], yomaNames: [...(lastEncounter.yomaNames || [])] }
                : null,
            battleRoomProviderConfigured: typeof battleRoomProvider === "function",
            lastError
        };
    }

    function notify(event) {
        const snapshot = getSnapshot();

        for (const subscriber of subscribers) {
            try {
                subscriber(snapshot, event);
            } catch (error) {
                console.error(
                    "[XANADU] Yōma Encounter subscriber error:",
                    error
                );
            }
        }
    }

    function subscribe(callback) {
        if (typeof callback !== "function") {
            throw new TypeError("Subscriber must be a function.");
        }

        subscribers.add(callback);

        return () => subscribers.delete(callback);
    }

    function requireStarted() {
        if (!started) {
            throw new Error(
                "Yōma Encounter Authority has not started."
            );
        }
    }

    function validateSnapshot(snapshot) {
        if (!snapshot || typeof snapshot !== "object") throw new TypeError("Hostile encounter snapshot must be an object.");
        const fields = ["movementSteps", "currentThreshold", "minimumSteps", "maximumSteps", "encounterNumber"];
        for (const field of fields) {
            if (!Number.isInteger(snapshot[field]) || snapshot[field] < 0) throw new TypeError("Hostile encounter snapshot has an invalid " + field + ".");
        }
        if (snapshot.minimumSteps < 1 || snapshot.maximumSteps < snapshot.minimumSteps ||
            snapshot.currentThreshold < snapshot.minimumSteps || snapshot.currentThreshold > snapshot.maximumSteps ||
            snapshot.movementSteps > snapshot.currentThreshold) {
            throw new RangeError("Hostile encounter snapshot step counters are inconsistent.");
        }
        if (snapshot.lastEncounter !== null && snapshot.lastEncounter !== undefined) {
            const last = snapshot.lastEncounter;
            if (!last || typeof last !== "object" || !isNonEmptyString(last.encounterId) ||
                !Array.isArray(last.yomaIds) || !Array.isArray(last.yomaNames) ||
                last.yomaIds.length !== last.yomaNames.length ||
                last.yomaIds.some(id => !isNonEmptyString(id)) ||
                last.yomaNames.some(name => !isNonEmptyString(name))) {
                throw new TypeError("Hostile encounter snapshot last encounter is invalid.");
            }
            for (const id of last.yomaIds) if (!getYomaDefinition(id)) throw new Error("Unknown saved Yōma: " + id);
        }
        return {
            movementSteps: snapshot.movementSteps,
            currentThreshold: snapshot.currentThreshold,
            minimumSteps: snapshot.minimumSteps,
            maximumSteps: snapshot.maximumSteps,
            encounterNumber: snapshot.encounterNumber,
            lastEncounter: snapshot.lastEncounter ? {
                ...snapshot.lastEncounter,
                yomaIds: [...snapshot.lastEncounter.yomaIds],
                yomaNames: [...snapshot.lastEncounter.yomaNames]
            } : null
        };
    }

    function restoreSnapshot(snapshot) {
        requireStarted();
        const staged = validateSnapshot(snapshot);
        movementSteps = staged.movementSteps;
        currentThreshold = staged.currentThreshold;
        minimumSteps = staged.minimumSteps;
        maximumSteps = staged.maximumSteps;
        encounterNumber = staged.encounterNumber;
        lastEncounter = staged.lastEncounter;
        lastError = null;
        notify("hostile-snapshot-restored");
        return getSnapshot();
    }

    function selectThreshold() {
        currentThreshold = randomInteger(
            minimumSteps,
            maximumSteps,
            random
        );

        movementSteps = 0;

        notify("threshold-selected");

        return currentThreshold;
    }

    function selectRandomYoma() {
        const index = randomInteger(
            0,
            RANDOM_ENCOUNTER_POOL.length - 1,
            random
        );

        const yomaId = RANDOM_ENCOUNTER_POOL[index];
        const definition = getYomaDefinition(yomaId);

        if (!definition) {
            throw new Error(
                `Missing Yōma roster definition: ${yomaId}`
            );
        }

        return {
            id: yomaId,
            definition
        };
    }

    const SIZE_OCCUPANCY = Object.freeze({
        Small: Object.freeze({ width: 0.9, tiles: 1 }),
        Medium: Object.freeze({ width: 1.5, tiles: 4 }),
        Large: Object.freeze({ width: 2.4, tiles: 6 }),
        "X-Large": Object.freeze({ width: 3.8, tiles: 12 })
    });
    const SIZE_RANK = Object.freeze({ Small: 1, Medium: 2, Large: 3, "X-Large": 4 });

    const FORMATION_TEMPLATES = Object.freeze([
        Object.freeze({ id: 1, weight: 30, slots: Object.freeze(["Unit", "Unit", "Swarm"]), rows: Object.freeze([2, 1]) }),
        Object.freeze({ id: 2, weight: 40, slots: Object.freeze(["Swarm", "Swarm"]), rows: Object.freeze([2]) }),
        Object.freeze({ id: 3, weight: 50, slots: Object.freeze(["Unit", "Unit", "Unit"]), rows: Object.freeze([2, 1]) }),
        Object.freeze({ id: 4, weight: 70, slots: Object.freeze(["Swarm", "Unit"]), rows: Object.freeze([2]) }),
        Object.freeze({ id: 5, weight: 60, slots: Object.freeze(["Unit", "Unit"]), rows: Object.freeze([2]) }),
        Object.freeze({ id: 6, weight: 90, slots: Object.freeze(["Unit"]), rows: Object.freeze([1]) })
    ]);

    function selectRandomYomaGroup() {
        const room = typeof battleRoomProvider === "function" ? battleRoomProvider() : null;
        const maximumCount = 3;
        const eligibleByCategory = {
            Unit: RANDOM_ENCOUNTER_POOL.filter(id => {
                const definition = getYomaDefinition(id);
                return definition?.combatCategory === "Unit" && (SIZE_RANK[definition.size] || 99) <= (SIZE_RANK[room?.maxSize] || SIZE_RANK.Medium);
            }).map(id => ({ id, definition: getYomaDefinition(id) })),
            Swarm: RANDOM_ENCOUNTER_POOL.filter(id => {
                const definition = getYomaDefinition(id);
                return definition?.combatCategory === "Swarm" && (SIZE_RANK[definition.size] || 99) <= (SIZE_RANK[room?.maxSize] || SIZE_RANK.Medium);
            }).map(id => ({ id, definition: getYomaDefinition(id) }))
        };

        // Without usable room geometry, retain the single-Unit encounter fallback.
        if (!room || !Number.isFinite(room.perpendicularSpan) || !Number.isFinite(room.occupancyBudget) || !Number.isFinite(room.forwardDepth)) {
            const units = eligibleByCategory.Unit.length
                ? eligibleByCategory.Unit
                : RANDOM_ENCOUNTER_POOL.map(id => ({ id, definition: getYomaDefinition(id) })).filter(entry => entry.definition?.combatCategory === "Unit");
            const selected = units.length
                ? units[randomInteger(0, units.length - 1, random)]
                : selectRandomYoma();
            return { enemies: [selected], room: null, formationPattern: 6 };
        }

        const sizeDepth = { Small: 0.8, Medium: 1.3, Large: 2, "X-Large": 3 };
        const viableSelections = [];

        for (const template of FORMATION_TEMPLATES) {
            if (template.slots.length > maximumCount || template.rows.length > 2 || Math.max(...template.rows) > 2) continue;
            if (template.slots.some(category => !eligibleByCategory[category]?.length)) continue;

            const enemies = template.slots.map(category => {
                const candidates = eligibleByCategory[category];
                return candidates[randomInteger(0, candidates.length - 1, random)];
            });

            const rowWidths = [];
            const rowDepths = [];
            let occupancy = 0;
            let cursor = 0;
            for (const rowCount of template.rows) {
                let width = 0;
                let depth = 0;
                for (let column = 0; column < rowCount; column += 1) {
                    const enemy = enemies[cursor++];
                    const size = enemy.definition.size;
                    const footprint = SIZE_OCCUPANCY[size] || SIZE_OCCUPANCY.Medium;
                    width += footprint.width + (column ? 0.18 : 0);
                    depth = Math.max(depth, sizeDepth[size] || 1.3);
                    occupancy += footprint.tiles;
                }
                rowWidths.push(width);
                rowDepths.push(depth);
            }

            const maxWidth = Math.max(...rowWidths);
            const requiredDepth = rowDepths.reduce((sum, value) => sum + value, 0) + Math.max(0, rowDepths.length - 1) * 0.18 + 0.2;
            if (maxWidth > room.perpendicularSpan - 0.2) continue;
            if (requiredDepth > room.forwardDepth + 1e-8) continue;
            if (occupancy > room.occupancyBudget) continue;

            viableSelections.push({ template, enemies });
        }

        if (!viableSelections.length) {
            const units = eligibleByCategory.Unit;
            const fallback = units.length
                ? units[randomInteger(0, units.length - 1, random)]
                : selectRandomYoma();
            return { enemies: [fallback], room, formationPattern: 6 };
        }

        const totalWeight = viableSelections.reduce((sum, entry) => sum + entry.template.weight, 0);
        let roll = random() * totalWeight;
        let selected = viableSelections[viableSelections.length - 1];
        for (const entry of viableSelections) {
            roll -= entry.template.weight;
            if (roll < 0) {
                selected = entry;
                break;
            }
        }

        return {
            enemies: selected.enemies,
            room,
            formationPattern: selected.template.id
        };
    }

    function getPartyParticipants() {
        if (typeof partyProvider !== "function") {
            throw new Error(
                "Party participant provider has not been configured."
            );
        }

        const participants = partyProvider();

        if (!Array.isArray(participants)) {
            throw new TypeError(
                "Party participant provider must return an array."
            );
        }

        if (participants.length === 0) {
            throw new Error(
                "Random encounter requires at least one party participant."
            );
        }

        return participants;
    }

    function beginRandomEncounter() {
        requireStarted();

        if (!battleAuthority) {
            throw new Error(
                "Battle Authority is unavailable."
            );
        }

        if (typeof battleAuthority.beginBattle !== "function") {
            throw new Error(
                "Battle Authority does not expose beginBattle()."
            );
        }

        const partyParticipants = getPartyParticipants();
        const selection = selectRandomYomaGroup();
        const selectedYomas = selection.enemies;

        encounterNumber += 1;

        const encounterId =
            `yoma-random-${encounterNumber}`;

        const enemyMetadata = typeof enemyMetadataProvider === "function"
            ? enemyMetadataProvider() || {}
            : {};
        const enemyParticipants = selectedYomas.map((selectedYoma, index) => {
            const combatProfile = getYomaCombatProfile(selectedYoma.id);
            return {
                id: "enemy-" + encounterNumber + "-" + (index + 1) + "-" + selectedYoma.id,
                name: selectedYoma.definition.name,
                side: "enemy",
                category: "yoma",
                sourceAuthority: AUTHORITY_ID,
                vitals: combatProfile.vitals,
                abilities: combatProfile.abilities,
                conditions: [],
                metadata: {
                    yomaId: selectedYoma.id,
                    yomaCategory: selectedYoma.definition.category,
                    combatCategory: combatProfile.combatCategory,
                    yomaSize: combatProfile.size,
                    randomSkillSlots: combatProfile.randomSkillSlots,
                    encounterType: "random",
                    ...(index === 0 ? enemyMetadata : {})
                }
            };
        });

        const battleSnapshot = battleAuthority.beginBattle({
            encounterId,
            source: "random",
            metadata: {
                encounterType: "random-yoma",
                encounterNumber,
                yomaId: selectedYomas[0].id,
                formationPattern: selection.formationPattern,
                yomaIds: selectedYomas.map(entry => entry.id),
                battleRoomTileCount: selection.room?.tileCount ?? null
            },
            participants: [
                ...partyParticipants,
                ...enemyParticipants
            ]
        });

        lastEncounter = {
            encounterId,
            yomaId: selectedYomas[0].id,
            yomaName: selectedYomas[0].definition.name,
            yomaIds: selectedYomas.map(entry => entry.id),
            yomaNames: selectedYomas.map(entry => entry.definition.name),
            formationPattern: selection.formationPattern,
            encounterNumber,
            source: "random"
        };

        lastError = null;

        notify("random-encounter-started");

        return {
            encounter: { ...lastEncounter },
            battle: battleSnapshot
        };
    }

    /*
     * Called once for each successful player movement step.
     *
     * Turning, blocked movement, and other non-movement actions
     * must not call this method.
     */

    function recordMovementStep(stepMultiplier = 1) {
        requireStarted();

        if (battleAuthority?.getStatus?.().active) {
            return {
                triggered: false,
                reason: "battle-active",
                state: getSnapshot()
            };
        }

        if (typeof stepMultiplier !== "number" || !Number.isFinite(stepMultiplier) || stepMultiplier <= 0) {
            throw new RangeError("Movement step multiplier must be a positive finite number.");
        }
        movementSteps += stepMultiplier;

        notify("movement-step");

        if (movementSteps < currentThreshold) {
            return {
                triggered: false,
                reason: "threshold-not-reached",
                state: getSnapshot()
            };
        }

        try {
            const result = beginRandomEncounter();

            /*
             * Prepare the next threshold for the next
             * exploration cycle. Movement remains suspended
             * while Battle Authority is active.
             */

            selectThreshold();

            return {
                triggered: true,
                reason: "threshold-reached",
                result,
                state: getSnapshot()
            };
        } catch (error) {
            movementSteps = currentThreshold;
            lastError = error.message;

            notify("encounter-error");

            throw error;
        }
    }

    function setBattleRoomProvider(provider) {
        if (typeof provider !== "function") throw new TypeError("Battle Room provider must be a function.");
        battleRoomProvider = provider;
        return true;
    }

    function setEnemyMetadataProvider(provider) {
        if (typeof provider !== "function") throw new TypeError("Enemy metadata provider must be a function.");
        enemyMetadataProvider = provider;
        return true;
    }

    function setPartyProvider(provider) {
        if (typeof provider !== "function") {
            throw new TypeError(
                "Party provider must be a function."
            );
        }

        partyProvider = provider;

        return true;
    }

    function setStepRange(minimum, maximum) {
        if (
            !isValidInteger(minimum) ||
            !isValidInteger(maximum) ||
            minimum < 1 ||
            maximum < minimum
        ) {
            throw new RangeError(
                "Step range requires positive integers with maximum >= minimum."
            );
        }

        if (started && battleAuthority?.getStatus?.().active) {
            throw new Error(
                "Cannot change the encounter step range during battle."
            );
        }

        minimumSteps = minimum;
        maximumSteps = maximum;

        if (started) {
            selectThreshold();
        }

        return {
            minimumSteps,
            maximumSteps,
            currentThreshold
        };
    }

    function resetEncounterCounter() {
        requireStarted();

        movementSteps = 0;
        selectThreshold();

        lastError = null;

        notify("counter-reset");

        return getSnapshot();
    }

    async function initialize(runtimeContext) {
        if (initialized) return getSnapshot();

        context = runtimeContext ?? null;

        if (!context || typeof context.getAuthority !== "function") {
            throw new Error(
                "Yōma Encounter Authority requires runtime authority access."
            );
        }

        battleAuthority = context.getAuthority("battle");

        if (!battleAuthority) {
            throw new Error(
                "Battle Authority is not registered."
            );
        }

        initialized = true;

        console.info(
            "[XANADU] Yōma Encounter Authority initialized."
        );

        return getSnapshot();
    }

    async function start() {
        if (!initialized) {
            throw new Error(
                "Yōma Encounter Authority must be initialized first."
            );
        }

        if (started) return getSnapshot();

        started = true;

        selectThreshold();

        console.info(
            "[XANADU] Yōma Encounter Authority ready.",
            getSnapshot()
        );

        return getSnapshot();
    }

    async function shutdown() {
        if (!initialized && !started) return;

        subscribers.clear();

        context = null;
        battleAuthority = null;
        partyProvider = null;
        enemyMetadataProvider = null;
        battleRoomProvider = null;

        movementSteps = 0;
        currentThreshold = null;

        encounterNumber = 0;
        lastEncounter = null;
        lastError = null;

        started = false;
        initialized = false;

        console.info(
            "[XANADU] Yōma Encounter Authority shut down."
        );
    }

    return Object.freeze({
        id: AUTHORITY_ID,
        version: AUTHORITY_VERSION,

        initialize,
        start,
        shutdown,

        recordMovementStep,
        setPartyProvider,
        setEnemyMetadataProvider,
        setBattleRoomProvider,
        setStepRange,
        resetEncounterCounter,

        subscribe,

        validateSnapshot,
        restoreSnapshot,

        getState: getSnapshot,

        getRandomEncounterPool() {
            return [...RANDOM_ENCOUNTER_POOL];
        },

        getStatus() {
            return {
                id: AUTHORITY_ID,
                version: AUTHORITY_VERSION,
                initialized,
                started,
                movementSteps,
                currentThreshold,
                encounterNumber,
                poolSize: RANDOM_ENCOUNTER_POOL.length,
                battleAuthorityConnected: Boolean(battleAuthority),
                partyProviderConfigured: typeof partyProvider === "function"
            };
        }
    });
}

export const YOMA_ENCOUNTER_AUTHORITY =
    createYomaEncounterAuthority();

export const initialize = (...args) =>
    YOMA_ENCOUNTER_AUTHORITY.initialize(...args);

export const start = (...args) =>
    YOMA_ENCOUNTER_AUTHORITY.start(...args);

export const shutdown = (...args) =>
    YOMA_ENCOUNTER_AUTHORITY.shutdown(...args);

export const recordMovementStep = (...args) =>
    YOMA_ENCOUNTER_AUTHORITY.recordMovementStep(...args);

export const setPartyProvider = (...args) =>
    YOMA_ENCOUNTER_AUTHORITY.setPartyProvider(...args);

export const setEnemyMetadataProvider = (...args) =>
    YOMA_ENCOUNTER_AUTHORITY.setEnemyMetadataProvider(...args);

export const setStepRange = (...args) =>
    YOMA_ENCOUNTER_AUTHORITY.setStepRange(...args);

export const resetEncounterCounter = (...args) =>
    YOMA_ENCOUNTER_AUTHORITY.resetEncounterCounter(...args);

export const subscribe = (...args) =>
    YOMA_ENCOUNTER_AUTHORITY.subscribe(...args);

export const validateSnapshot = (...args) =>
    YOMA_ENCOUNTER_AUTHORITY.validateSnapshot(...args);

export const restoreSnapshot = (...args) =>
    YOMA_ENCOUNTER_AUTHORITY.restoreSnapshot(...args);

export const getState = (...args) =>
    YOMA_ENCOUNTER_AUTHORITY.getState(...args);

export const getStatus = (...args) =>
    YOMA_ENCOUNTER_AUTHORITY.getStatus(...args);

export default YOMA_ENCOUNTER_AUTHORITY;
