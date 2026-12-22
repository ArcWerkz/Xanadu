
/**
 * CHARM_YOMA_AUTHORITY.js
 * Version: 2.0.0
 *
 * Purpose:
 * Manage Charm Yoma registration with Battle Authority.
 *
 * Responsibilities:
 * - Resolve Charm IDs to summoned Yoma profiles.
 * - Construct party-side participant records.
 * - Register summoned Yoma with Battle Authority.
 * - Remove registered Charm Yoma.
 * - Track active Charm registrations.
 *
 * Does not:
 * - Execute Charm effects.
 * - Consume gold, MP, or other resources.
 * - Define summon costs or duration.
 * - Advance turns.
 * - Resolve combat actions.
 */

import {
    getCharmProfile,
    getSummonedYoma
} from "./CHARM_YOMA_PROFILE.js";

import {
    createCharmYomaParticipant
} from "./CHARM_YOMA_PARTICIPANT_ADAPTER.js";

const MODULE_ID = "charm-yoma-authority";
const MODULE_VERSION = "2.0.0";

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

        const authority =
            dependencies.battleAuthority ||
            context.battleAuthority;

        if (
            !authority ||
            typeof authority.addParticipant !== "function" ||
            typeof authority.removeParticipant !== "function"
        ) {
            throw new Error(
                "Charm Yoma Authority requires Battle Authority."
            );
        }

        battleAuthority = authority;
        initialized = true;

        return getStatus();
    }

    function start() {
        if (!initialized) {
            throw new Error(
                "Initialize Charm Yoma Authority before starting."
            );
        }

        started = true;

        return getStatus();
    }

    function summonCharm(input) {
        if (!started) {
            throw new Error(
                "Charm Yoma Authority is not started."
            );
        }

        if (!input || typeof input !== "object") {
            throw new Error("Summon input is required.");
        }

        const {
            charmId,
            participantId,
            vitals,
            conditions,
            metadata
        } = input;

        if (
            typeof participantId !== "string" ||
            !participantId.trim()
        ) {
            throw new Error(
                "A participant ID is required."
            );
        }

        if (registrations.has(participantId)) {
            throw new Error(
                `Participant "${participantId}" is already registered.`
            );
        }

        const charm = getCharmProfile(charmId);

        if (!charm) {
            throw new Error(
                `Unknown Charm ID: ${charmId}`
            );
        }

        const profile = getSummonedYoma(charmId);

        if (!profile) {
            throw new Error(
                `No Yoma profile is associated with Charm "${charmId}".`
            );
        }

        const participant =
            createCharmYomaParticipant({
                id: participantId,
                profile,
                sourceAuthority: MODULE_ID,
                vitals,
                conditions,
                metadata: {
                    ...metadata,
                    charmId: charm.id,
                    charmName: charm.name,
                    companionSlotCost: charm.companionSlots
                }
            });

        const battleResult =
            battleAuthority.addParticipant(participant);

        registrations.set(participantId, {
            id: participantId,
            charmId: charm.id,
            profileId: profile.id,
            participant
        });

        return Object.freeze({
            success: true,
            participant,
            battleResult
        });
    }

    function removeSummonedYoma(participantId) {
        if (!started) {
            throw new Error(
                "Charm Yoma Authority is not started."
            );
        }

        const registration =
            registrations.get(participantId);

        if (!registration) {
            return Object.freeze({
                success: false,
                reason: "Participant is not registered.",
                participantId
            });
        }

        const battleResult =
            battleAuthority.removeParticipant(participantId);

        registrations.delete(participantId);

        return Object.freeze({
            success: true,
            participantId,
            charmId: registration.charmId,
            battleResult
        });
    }

    function clearRegistrations() {
        registrations.clear();
        return getStatus();
    }

    function getRegisteredYoma() {
        return Object.freeze(
            Array.from(registrations.values()).map(entry =>
                Object.freeze({
                    id: entry.id,
                    charmId: entry.charmId,
                    profileId: entry.profileId
                })
            )
        );
    }

    function getRegisteredYomaById(participantId) {
        const registration =
            registrations.get(participantId);

        return registration
            ? registration.participant
            : null;
    }

    function getRegisteredYomaByCharm(charmId) {
        return Object.freeze(
            Array.from(registrations.values())
                .filter(entry => entry.charmId === charmId)
                .map(entry => entry.participant)
        );
    }

    function shutdown() {
        if (started && battleAuthority) {
            for (const participantId of registrations.keys()) {
                battleAuthority.removeParticipant(participantId);
            }
        }

        registrations.clear();
        started = false;
        initialized = false;
        battleAuthority = null;

        return getStatus();
    }

    return Object.freeze({
        initialize,
        start,
        summonCharm,
        removeSummonedYoma,
        getRegisteredYoma,
        getRegisteredYomaById,
        clearRegistrations,
        getRegisteredYomaByCharm,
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
            "Charm lookup",
            "Yoma profile resolution",
            "Battle participant registration",
            "Battle participant removal"
        ]
    });
}

export default createCharmYomaAuthority;
