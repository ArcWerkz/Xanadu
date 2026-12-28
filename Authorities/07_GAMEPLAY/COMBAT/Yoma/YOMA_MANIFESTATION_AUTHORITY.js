
/*
 * XANADU — YŌMA MANIFESTATION AUTHORITY
 * File: AUTHORITIES/07_GAMEPLAY/COMBAT/Yoma/YOMA_MANIFESTATION_AUTHORITY.js
 * Version: 1.2.0
 *
 * Responsibilities:
 * - Register stronger Yōma at dungeon map locations.
 * - Track dimensional manifestations.
 * - Detect player contact with manifestations.
 * - Initiate battles through Battle Authority.
 *
 * Exclusions:
 * - No random encounter selection.
 * - No Yōma model generation.
 * - No dimensional tear visual effects.
 * - No player-side model generation.
 * - No combat resolution or AI.
 *
 * Coordinates:
 * - Manifestations use dungeon world-grid X/Z coordinates.
 * - Contact is measured horizontally.
 */

import {
    getYomaDefinition,
    getYomaCombatProfile
} from "./YOMA_ROSTER.js";
import {
    getAllSpellbooks,
    getAllSpellbookConditions
} from "../SPELLBOOK_CATALOGUE.js";

const AUTHORITY_ID = "YOMA_MANIFESTATION";
const AUTHORITY_VERSION = "1.3.0";

/*
 * Stronger map encounters.
 *
 * Ordinary random encounters are handled separately.
 * Talkers are not combat encounters.
 */

const MANIFESTATION_POOL = Object.freeze([
    "tsuchigumo",
    "tracker",
    "jorogumo",
    "tengu",
    "emperors_armory"
]);

const DEFAULT_CONTACT_RADIUS = 0.75;

function rollUniqueRandomSkillSlots(slotRules) {
    if (!slotRules || !Number.isInteger(slotRules.count) || slotRules.count <= 0) {
        return [];
    }

    const candidates = [];

    if (slotRules.sources.includes("spellbook")) {
        for (const book of getAllSpellbooks()) {
            for (const skillId of book.spells) {
                candidates.push({
                    id: skillId,
                    source: "spellbook"
                });
            }
        }
    }

    if (slotRules.sources.includes("condition")) {
        for (const condition of getAllSpellbookConditions()) {
            candidates.push({
                id: condition.id,
                source: "condition"
            });
        }
    }

    const uniqueCandidates = [
        ...new Map(candidates.map(candidate => [candidate.id, candidate])).values()
    ];

    if (slotRules.count > uniqueCandidates.length) {
        throw new RangeError(
            "Boss random skill slots exceed the number of unique eligible entries."
        );
    }

    const remaining = [...uniqueCandidates];
    const assignments = [];

    for (let slot = 0; slot < slotRules.count; slot++) {
        const index = Math.floor(Math.random() * remaining.length);
        assignments.push(remaining.splice(index, 1)[0]);
    }

    return assignments;
}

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

function distanceSquared2D(ax, az, bx, bz) {
    const dx = ax - bx;
    const dz = az - bz;

    return dx * dx + dz * dz;
}

export function createYomaManifestationAuthority() {
    let context = null;
    let battleAuthority = null;

    let initialized = false;
    let started = false;

    let partyProvider = null;
    let enemyMetadataProvider = null;

    let nextManifestationNumber = 1;

    const manifestations = new Map();
    const subscribers = new Set();

    let lastTriggeredManifestation = null;
    let lastError = null;

    function getSnapshot() {
        const records = Array.from(manifestations.values())
            .map(record => clone(record));

        return {
            id: AUTHORITY_ID,
            version: AUTHORITY_VERSION,
            initialized,
            started,
            manifestationCount: manifestations.size,
            nextManifestationNumber,
            availableCount: records.filter(record =>
                record.active && !record.triggered
            ).length,
            manifestations: records,
            lastTriggeredManifestation: lastTriggeredManifestation
                ? clone(lastTriggeredManifestation)
                : null,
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
                    "[XANADU] Yōma Manifestation subscriber error:",
                    error
                );
            }
        }
    }

    function requireStarted() {
        if (!started) {
            throw new Error(
                "Yōma Manifestation Authority has not started."
            );
        }
    }

    function requireBattleAuthority() {
        if (!battleAuthority) {
            throw new Error("Battle Authority is unavailable.");
        }

        if (typeof battleAuthority.beginBattle !== "function") {
            throw new Error(
                "Battle Authority does not expose beginBattle()."
            );
        }
    }

    function normalizePosition(position) {
        if (!position || typeof position !== "object") {
            throw new TypeError(
                "Manifestation requires a position."
            );
        }

        if (
            !isFiniteNumber(position.x) ||
            !isFiniteNumber(position.z)
        ) {
            throw new TypeError(
                "Manifestation position requires finite x and z coordinates."
            );
        }

        return {
            x: position.x,
            z: position.z
        };
    }

    function validateYoma(yomaId) {
        if (!isNonEmptyString(yomaId)) {
            throw new TypeError("A Yōma ID is required.");
        }

        if (!MANIFESTATION_POOL.includes(yomaId)) {
            throw new Error(
                `${yomaId} is not eligible for a map manifestation.`
            );
        }

        const definition = getYomaDefinition(yomaId);

        if (!definition) {
            throw new Error(
                `Yōma roster definition not found: ${yomaId}`
            );
        }

        return definition;
    }

    function normalizeManifestation(input) {
        if (!input || typeof input !== "object") {
            throw new TypeError(
                "Manifestation data must be an object."
            );
        }

        const yomaId = input.yomaId;
        const definition = validateYoma(yomaId);

        const id = isNonEmptyString(input.id)
            ? input.id.trim()
            : `yoma-manifestation-${nextManifestationNumber++}`;

        if (manifestations.has(id)) {
            throw new Error(
                `Manifestation ID already exists: ${id}`
            );
        }

        const contactRadius = input.contactRadius === undefined
            ? DEFAULT_CONTACT_RADIUS
            : input.contactRadius;

        if (
            !isFiniteNumber(contactRadius) ||
            contactRadius <= 0
        ) {
            throw new RangeError(
                "Contact radius must be a positive number."
            );
        }

        return {
            id,
            yomaId,
            name: definition.name,
            category: definition.category,
            size: definition.size,
            position: normalizePosition(input.position),
            contactRadius,
            active: input.active !== false,
            triggered: false,
            metadata: input.metadata && typeof input.metadata === "object"
                ? clone(input.metadata)
                : {}
        };
    }

    function validateSnapshot(snapshot) {
        if (!snapshot || typeof snapshot !== "object" || !Array.isArray(snapshot.manifestations)) {
            throw new TypeError("Hostile manifestation snapshot requires a manifestations array.");
        }
        const seen = new Set();
        const records = snapshot.manifestations.map(saved => {
            if (!saved || typeof saved !== "object" || !isNonEmptyString(saved.id) ||
                seen.has(saved.id) || typeof saved.active !== "boolean" || typeof saved.triggered !== "boolean") {
                throw new TypeError("Hostile manifestation snapshot contains an invalid or duplicate record.");
            }
            seen.add(saved.id);
            const definition = validateYoma(saved.yomaId);
            const position = normalizePosition(saved.position);
            const contactRadius = saved.contactRadius === undefined ? DEFAULT_CONTACT_RADIUS : saved.contactRadius;
            if (!isFiniteNumber(contactRadius) || contactRadius <= 0) throw new RangeError("Saved manifestation contact radius is invalid.");
            return {
                id: saved.id, yomaId: saved.yomaId, name: definition.name,
                category: definition.category, size: definition.size, position,
                contactRadius, active: saved.active, triggered: saved.triggered,
                metadata: saved.metadata && typeof saved.metadata === "object" && !Array.isArray(saved.metadata) ? clone(saved.metadata) : {}
            };
        });
        const generatedNumbers = records.map(record => /^yoma-manifestation-(\\d+)$/.exec(record.id)).filter(Boolean).map(match => Number(match[1]));
        const minimumNextNumber = Math.max(1, ...generatedNumbers.map(number => number + 1));
        const nextNumber = snapshot.nextManifestationNumber === undefined ? minimumNextNumber : snapshot.nextManifestationNumber;
        if (!Number.isInteger(nextNumber) || nextNumber < minimumNextNumber) throw new RangeError("Saved next manifestation number is invalid.");
        const last = snapshot.lastTriggeredManifestation ?? null;
        if (last !== null && (!last || typeof last !== "object" || !isNonEmptyString(last.id) || !isNonEmptyString(last.yomaId))) {
            throw new TypeError("Saved last-triggered manifestation metadata is invalid.");
        }
        if (last) validateYoma(last.yomaId);
        return { manifestations: records, lastTriggeredManifestation: last ? clone(last) : null, nextManifestationNumber: nextNumber };
    }

    function restoreSnapshot(snapshot) {
        requireStarted();
        const staged = validateSnapshot(snapshot);
        manifestations.clear();
        for (const record of staged.manifestations) manifestations.set(record.id, clone(record));
        lastTriggeredManifestation = staged.lastTriggeredManifestation;
        nextManifestationNumber = staged.nextManifestationNumber;
        lastError = null;
        notify("hostile-snapshot-restored");
        return getSnapshot();
    }

    function getPartyParticipants() {
        if (typeof partyProvider !== "function") {
            throw new Error(
                "Party participant provider has not been configured."
            );
        }

        const participants = partyProvider();

        if (!Array.isArray(participants) || participants.length === 0) {
            throw new Error(
                "Manifestation encounter requires party participants."
            );
        }

        return participants;
    }

    function registerManifestation(input) {
        requireStarted();

        const record = normalizeManifestation(input);

        manifestations.set(record.id, record);

        notify("manifestation-registered");

        return clone(record);
    }

    function registerManifestations(inputs) {
        requireStarted();

        if (!Array.isArray(inputs)) {
            throw new TypeError(
                "Manifestations must be supplied as an array."
            );
        }

        const created = [];

        try {
            for (const input of inputs) {
                created.push(registerManifestation(input));
            }
        } catch (error) {
            for (const record of created) {
                manifestations.delete(record.id);
            }

            notify("manifestation-registration-rolled-back");

            throw error;
        }

        return created;
    }

    function getManifestation(manifestationId) {
        const record = manifestations.get(manifestationId);

        return record ? clone(record) : null;
    }

    function getAllManifestations(options = {}) {
        const includeInactive = options.includeInactive === true;
        const includeTriggered = options.includeTriggered === true;

        return Array.from(manifestations.values())
            .filter(record =>
                (includeInactive || record.active) &&
                (includeTriggered || !record.triggered)
            )
            .map(record => clone(record));
    }

    function removeManifestation(manifestationId) {
        requireStarted();

        if (!isNonEmptyString(manifestationId)) {
            throw new TypeError(
                "A manifestation ID is required."
            );
        }

        const removed = manifestations.delete(manifestationId);

        if (removed) {
            notify("manifestation-removed");
        }

        return removed;
    }

    function setManifestationActive(manifestationId, active) {
        requireStarted();

        if (typeof active !== "boolean") {
            throw new TypeError(
                "Manifestation active state must be boolean."
            );
        }

        const record = manifestations.get(manifestationId);

        if (!record) {
            throw new Error(
                `Unknown manifestation: ${manifestationId}`
            );
        }

        record.active = active;

        notify("manifestation-activity-changed");

        return clone(record);
    }

    function rearmManifestation(manifestationId) {
        requireStarted();

        const record = manifestations.get(manifestationId);

        if (!record) {
            throw new Error(
                `Unknown manifestation: ${manifestationId}`
            );
        }

        record.triggered = false;

        notify("manifestation-rearmed");

        return clone(record);
    }

    function beginManifestationBattle(record) {
        requireBattleAuthority();

        const partyParticipants = getPartyParticipants();

        const encounterNumber = record.id;

        const combatProfile = getYomaCombatProfile(record.yomaId);
        const randomSkillAssignments = rollUniqueRandomSkillSlots(
            combatProfile.randomSkillSlots
        );

        const enemyMetadata = typeof enemyMetadataProvider === "function"
            ? enemyMetadataProvider(clone(record.position)) || {}
            : {};

        const enemyParticipant = {
            id: `enemy-${record.yomaId}-${encounterNumber}`,
            name: record.name,
            side: "enemy",
            category: "yoma",
            sourceAuthority: AUTHORITY_ID,
            vitals: combatProfile.vitals,
            abilities: [
                ...combatProfile.abilities,
                ...randomSkillAssignments.map(assignment => assignment.id)
            ],
            conditions: [],
            metadata: {
                yomaId: record.yomaId,
                yomaCategory: record.category,
                combatCategory: combatProfile.combatCategory,
                yomaSize: combatProfile.size,
                randomSkillSlots: combatProfile.randomSkillSlots,
                randomSkillAssignments,
                encounterType: "manifestation",
                manifestationId: record.id,
                ...enemyMetadata,
                ...(record.metadata || {})
            }
        };

        return battleAuthority.beginBattle({
            encounterId: `manifestation-${record.id}`,
            source: "manifestation",
            metadata: {
                encounterType: "yoma-manifestation",
                manifestationId: record.id,
                yomaId: record.yomaId,
                mapPosition: clone(record.position),
                ...(record.metadata || {})
            },
            participants: [
                ...partyParticipants,
                enemyParticipant
            ]
        });
    }

    /*
     * Call after successful player movement.
     *
     * playerPosition must use the same dungeon world-grid
     * coordinate system as registered manifestations.
     */

    function checkPlayerContact(playerPosition) {
        requireStarted();

        const position = normalizePosition(playerPosition);

        if (battleAuthority?.getStatus?.().active) {
            return {
                triggered: false,
                reason: "battle-active"
            };
        }

        const candidates = Array.from(manifestations.values())
            .filter(record =>
                record.active && !record.triggered
            )
            .filter(record => {
                const radiusSquared =
                    record.contactRadius * record.contactRadius;

                return distanceSquared2D(
                    position.x,
                    position.z,
                    record.position.x,
                    record.position.z
                ) <= radiusSquared;
            });

        if (candidates.length === 0) {
            return {
                triggered: false,
                reason: "no-contact"
            };
        }

        const record = candidates[0];

        try {
            const battle = beginManifestationBattle(record);

            record.triggered = true;

            lastTriggeredManifestation = {
                id: record.id,
                yomaId: record.yomaId,
                name: record.name
            };

            lastError = null;

            notify("manifestation-contact");

            return {
                triggered: true,
                reason: "manifestation-contact",
                manifestation: clone(record),
                battle
            };
        } catch (error) {
            lastError = error.message;

            notify("manifestation-error");

            throw error;
        }
    }

    function beginManifestationEncounter(input) {
        requireStarted();
        if (!input || typeof input !== "object") throw new TypeError("Direct manifestation encounter data must be an object.");
        if (battleAuthority?.getStatus?.().active) return { triggered: false, reason: "battle-active" };
        const definition = validateYoma(input.yomaId);
        const record = {
            id: typeof input.id === "string" && input.id.trim() ? input.id.trim() : "direct-manifestation-" + (nextManifestationNumber++),
            yomaId: input.yomaId,
            name: definition.name,
            category: definition.category,
            size: definition.size,
            position: normalizePosition(input.position),
            metadata: input.metadata && typeof input.metadata === "object" ? clone(input.metadata) : {}
        };
        const battle = beginManifestationBattle(record);
        lastTriggeredManifestation = { id: record.id, yomaId: record.yomaId, name: record.name };
        lastError = null;
        notify("manifestation-direct-encounter");
        return { triggered: true, reason: "manifestation-direct-encounter", manifestation: clone(record), battle };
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

    function subscribe(callback) {
        if (typeof callback !== "function") {
            throw new TypeError(
                "Subscriber must be a function."
            );
        }

        subscribers.add(callback);

        return () => subscribers.delete(callback);
    }

    async function initialize(runtimeContext) {
        if (initialized) return getSnapshot();

        context = runtimeContext ?? null;

        if (!context || typeof context.getAuthority !== "function") {
            throw new Error(
                "Yōma Manifestation Authority requires runtime authority access."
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
            "[XANADU] Yōma Manifestation Authority initialized."
        );

        return getSnapshot();
    }

    async function start() {
        if (!initialized) {
            throw new Error(
                "Yōma Manifestation Authority must be initialized first."
            );
        }

        if (started) return getSnapshot();

        started = true;

        console.info(
            "[XANADU] Yōma Manifestation Authority ready."
        );

        return getSnapshot();
    }

    async function shutdown() {
        if (!initialized && !started) return;

        manifestations.clear();
        subscribers.clear();

        context = null;
        battleAuthority = null;
        partyProvider = null;
        enemyMetadataProvider = null;

        nextManifestationNumber = 1;
        lastTriggeredManifestation = null;
        lastError = null;

        started = false;
        initialized = false;

        console.info(
            "[XANADU] Yōma Manifestation Authority shut down."
        );
    }

    return Object.freeze({
        id: AUTHORITY_ID,
        version: AUTHORITY_VERSION,

        initialize,
        start,
        shutdown,

        registerManifestation,
        registerManifestations,
        getManifestation,
        getAllManifestations,
        removeManifestation,
        setManifestationActive,
        rearmManifestation,

        checkPlayerContact,
        beginManifestationEncounter,
        setPartyProvider,
        setEnemyMetadataProvider,

        subscribe,

        validateSnapshot,
        restoreSnapshot,

        getState: getSnapshot,

        getManifestationPool() {
            return [...MANIFESTATION_POOL];
        },

        getStatus() {
            return {
                id: AUTHORITY_ID,
                version: AUTHORITY_VERSION,
                initialized,
                started,
                manifestationCount: manifestations.size,
                availableCount: Array.from(manifestations.values())
                    .filter(record =>
                        record.active && !record.triggered
                    ).length,
                battleAuthorityConnected: Boolean(battleAuthority),
                partyProviderConfigured:
                    typeof partyProvider === "function"
            };
        }
    });
}

export const YOMA_MANIFESTATION_AUTHORITY =
    createYomaManifestationAuthority();

export const initialize = (...args) =>
    YOMA_MANIFESTATION_AUTHORITY.initialize(...args);

export const start = (...args) =>
    YOMA_MANIFESTATION_AUTHORITY.start(...args);

export const shutdown = (...args) =>
    YOMA_MANIFESTATION_AUTHORITY.shutdown(...args);

export const registerManifestation = (...args) =>
    YOMA_MANIFESTATION_AUTHORITY.registerManifestation(...args);

export const registerManifestations = (...args) =>
    YOMA_MANIFESTATION_AUTHORITY.registerManifestations(...args);

export const getManifestation = (...args) =>
    YOMA_MANIFESTATION_AUTHORITY.getManifestation(...args);

export const getAllManifestations = (...args) =>
    YOMA_MANIFESTATION_AUTHORITY.getAllManifestations(...args);

export const removeManifestation = (...args) =>
    YOMA_MANIFESTATION_AUTHORITY.removeManifestation(...args);

export const setManifestationActive = (...args) =>
    YOMA_MANIFESTATION_AUTHORITY.setManifestationActive(...args);

export const rearmManifestation = (...args) =>
    YOMA_MANIFESTATION_AUTHORITY.rearmManifestation(...args);

export const checkPlayerContact = (...args) =>
    YOMA_MANIFESTATION_AUTHORITY.checkPlayerContact(...args);

export const setPartyProvider = (...args) =>
    YOMA_MANIFESTATION_AUTHORITY.setPartyProvider(...args);

export const setEnemyMetadataProvider = (...args) =>
    YOMA_MANIFESTATION_AUTHORITY.setEnemyMetadataProvider(...args);

export const subscribe = (...args) =>
    YOMA_MANIFESTATION_AUTHORITY.subscribe(...args);

export const validateSnapshot = (...args) =>
    YOMA_MANIFESTATION_AUTHORITY.validateSnapshot(...args);

export const restoreSnapshot = (...args) =>
    YOMA_MANIFESTATION_AUTHORITY.restoreSnapshot(...args);

export const getState = (...args) =>
    YOMA_MANIFESTATION_AUTHORITY.getState(...args);

export const getStatus = (...args) =>
    YOMA_MANIFESTATION_AUTHORITY.getStatus(...args);

export default YOMA_MANIFESTATION_AUTHORITY;
