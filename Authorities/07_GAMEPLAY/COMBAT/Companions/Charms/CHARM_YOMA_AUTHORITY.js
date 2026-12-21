
/**
 * CHARM_YOMA_AUTHORITY.js
 * Version: 1.0.0
 *
 * Purpose:
 * Connect Charm Yōma participant construction to Battle Authority.
 *
 * Responsibilities:
 * - Receive an already selected Charm Yōma profile.
 * - Construct its Battle Authority participant record.
 * - Register the participant with Battle Authority.
 * - Remove a registered Charm Yōma participant.
 * - Track registrations managed by this authority.
 *
 * Does not:
 * - Determine when a Charm can be activated.
 * - Consume items, MP, or other resources.
 * - Define summon limits or durations.
 * - Derive combat vitals.
 * - Execute skills or advance turns.
 */

import {
    createCharmYomaParticipant
} from "./CHARM_YOMA_PARTICIPANT_ADAPTER.js";

const MODULE_ID = "charm-yoma-authority";
const MODULE_VERSION = "1.0.0";

export function createCharmYomaAuthority(dependencies = {}) {
    let initialized = false;
    let started = false;
    let battleAuthority = null;

    const registrations = new Map();

    function getStatus() {
        return Object.freeze({
            id: MODULE_ID,
            version: MODULE_VERSION,
            initialized,
            started,
            battleAuthorityConnected: Boolean(battleAuthority),
            registeredYoma: registrations.size
        });
    }

    function initialize(context = {}) {
        if (initialized) {
            return getStatus();
        }

        const suppliedBattleAuthority =
            dependencies.battleAuthority ||
            context.battleAuthority;

        if (
            !suppliedBattleAuthority ||
            typeof suppliedBattleAuthority.addParticipant !== "function" ||
            typeof suppliedBattleAuthority.removeParticipant !== "function"
        ) {
            throw new Error(
                "Charm Yōma Authority requires a Battle Authority " +
                "with addParticipant() and removeParticipant()."
            );
        }

        battleAuthority = suppliedBattleAuthority;
        initialized = true;

        return getStatus();
    }

    function start() {
        if (!initialized) {
            throw new Error(
                "Charm Yōma Authority must be initialized before starting."
            );
        }

        started = true;
        return getStatus();
    }

    function registerSummonedYoma(input) {
        if (!started) {
            throw new Error(
                "Charm Yōma Authority is not started."
            );
        }

        if (!input || typeof input !== "object") {
            throw new Error(
                "Summoned Yōma registration input is required."
            );
        }

        const participantId = input.id;

        if (registrations.has(participantId)) {
            throw new Error(
                `Charm Yōma participant "${participantId}" is already registered.`
            );
        }

        const participant =
            createCharmYomaParticipant(input);

        const result =
            battleAuthority.addParticipant(participant);

        registrations.set(participantId, {
            id: participantId,
            profileId: input.profile.id,
            participant
        });

        return Object.freeze({
            success: true,
            participant,
            battleResult: result
        });
    }

    function removeSummonedYoma(participantId) {
        if (!started) {
            throw new Error(
                "Charm Yōma Authority is not started."
            );
        }

        if (!registrations.has(participantId)) {
            return Object.freeze({
                success: false,
                reason: "Participant is not registered by Charm Yōma Authority.",
                participantId
            });
        }

        const result =
            battleAuthority.removeParticipant(participantId);

        registrations.delete(participantId);

        return Object.freeze({
            success: true,
            participantId,
            battleResult: result
        });
    }

    function getRegisteredYoma() {
        return Object.freeze(
            Array.from(registrations.values()).map(entry =>
                Object.freeze({
                    id: entry.id,
                    profileId: entry.profileId
                })
            )
        );
    }

    function getRegisteredYomaById(participantId) {
        const entry = registrations.get(participantId);

        return entry
            ? entry.participant
            : null;
    }

    function shutdown() {
        started = false;
        initialized = false;
        battleAuthority = null;
        registrations.clear();

        return getStatus();
    }

    return Object.freeze({
        initialize,
        start,
        registerSummonedYoma,
        removeSummonedYoma,
        getRegisteredYoma,
        getRegisteredYomaById,
        getStatus,
        shutdown
    });
}

export function getModuleStatus() {
    return Object.freeze({
        id: MODULE_ID,
        version: MODULE_VERSION,
        initialized: true,
        responsibilities: [
            "Charm Yōma participant registration",
            "Charm Yōma participant removal",
            "Battle Authority connection"
        ]
    });
}

export default createCharmYomaAuthority;
