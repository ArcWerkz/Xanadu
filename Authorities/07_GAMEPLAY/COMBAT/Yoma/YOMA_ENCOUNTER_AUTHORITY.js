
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
const AUTHORITY_VERSION = "1.3.0";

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

    function selectRandomYomaGroup() {
        const room = typeof battleRoomProvider === "function" ? battleRoomProvider() : null;
        if (!room || !Number.isFinite(room.perpendicularSpan) || !Number.isFinite(room.occupancyBudget)) {
            return { enemies: [selectRandomYoma()], room: null };
        }
        const maximumRank = SIZE_RANK[room.maxSize] || SIZE_RANK.Medium;
        const eligible = RANDOM_ENCOUNTER_POOL.map(id => ({ id, definition: getYomaDefinition(id) }))
            .filter(entry => entry.definition && (SIZE_RANK[entry.definition.size] || 99) <= maximumRank);
        if (!eligible.length) return { enemies: [selectRandomYoma()], room };
        const sizes = [...new Set(eligible.map(entry => entry.definition.size))];
        const chosenSize = sizes[randomInteger(0, sizes.length - 1, random)];
        const candidates = eligible.filter(entry => entry.definition.size === chosenSize);
        const footprint = SIZE_OCCUPANCY[chosenSize] || SIZE_OCCUPANCY.Medium;
        const columns = Math.floor((room.perpendicularSpan - 0.2 + 0.18) / (footprint.width + 0.18));
        const occupancyCount = Math.floor(room.occupancyBudget / footprint.tiles);
        const count = Math.max(1, Math.min(6, columns, occupancyCount));
        const enemies = Array.from({ length: count }, () => candidates[randomInteger(0, candidates.length - 1, random)]);
        return { enemies, room };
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

export const getState = (...args) =>
    YOMA_ENCOUNTER_AUTHORITY.getState(...args);

export const getStatus = (...args) =>
    YOMA_ENCOUNTER_AUTHORITY.getStatus(...args);

export default YOMA_ENCOUNTER_AUTHORITY;
