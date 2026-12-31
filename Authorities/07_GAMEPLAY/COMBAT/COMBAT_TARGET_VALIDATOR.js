
/*
 * COMBAT_TARGET_VALIDATOR.js
 * Version: 1.0.0
 *
 * Responsibility:
 * Validate whether a Battle Authority participant can be selected
 * as a combat target.
 *
 * This module does not:
 * - Select targets for an action.
 * - Execute attacks or skills.
 * - Apply damage or effects.
 * - Advance turns.
 * - Modify participant state.
 *
 * Explicit targetability rules:
 * - metadata.targetable === false makes a participant untargetable.
 * - vitals.targetable === false makes a participant untargetable.
 * - Participants with finite HP at or below zero cannot be targeted.
 * - Participants without an explicit targetability restriction remain
 *   eligible, preserving compatibility with existing participant records.
 */

export const MODULE_ID = "combat_target_validator";
export const MODULE_VERSION = "1.0.0";

export const TARGET_VALIDATION_REASONS = Object.freeze({
    VALID: "valid",
    NOT_INITIALIZED: "not_initialized",
    INVALID_TARGET_ID: "invalid_target_id",
    TARGET_NOT_FOUND: "target_not_found",
    TARGET_UNTARGETABLE: "target_untargetable",
    TARGET_DEFEATED: "target_defeated",
    INVALID_EXPECTED_SIDE: "invalid_expected_side",
    SIDE_MISMATCH: "side_mismatch",
    INVALID_TARGET_LIST: "invalid_target_list"
});

const VALID_SIDES = Object.freeze([
    "party",
    "enemy"
]);

function isObject(value) {
    return (
        value !== null &&
        typeof value === "object" &&
        !Array.isArray(value)
    );
}

function normalizeId(value) {
    return typeof value === "string"
        ? value.trim()
        : "";
}

function hasExplicitUntargetableFlag(participant) {
    if (!isObject(participant)) {
        return false;
    }

    const metadata = isObject(participant.metadata)
        ? participant.metadata
        : {};

    const vitals = isObject(participant.vitals)
        ? participant.vitals
        : {};

    return (
        metadata.targetable === false ||
        vitals.targetable === false
    );
}

function hasDefeatedVitals(participant) {
    if (!isObject(participant)) {
        return false;
    }

    const vitals = isObject(participant.vitals)
        ? participant.vitals
        : {};

    return (
        typeof vitals.hp === "number" &&
        Number.isFinite(vitals.hp) &&
        vitals.hp <= 0
    );
}

function createResult(valid, reason, participant = null) {
    return Object.freeze({
        valid,
        reason,
        participant
    });
}

export function createCombatTargetValidator(dependencies = {}) {
    let battleAuthority = dependencies.battleAuthority || null;
    let initialized = false;
    let started = false;
    let revision = 0;

    function initialize(runtimeContext = {}) {
        if (initialized) {
            return getStatus();
        }

        if (!battleAuthority && isObject(runtimeContext)) {
            battleAuthority =
                runtimeContext.battleAuthority || null;
        }

        if (
            !battleAuthority ||
            typeof battleAuthority.getParticipant !== "function" ||
            typeof battleAuthority.getParticipants !== "function"
        ) {
            throw new Error(
                `${MODULE_ID}: Battle Authority must provide ` +
                "getParticipant() and getParticipants()."
            );
        }

        initialized = true;
        revision += 1;

        return getStatus();
    }

    function start() {
        if (!initialized) {
            throw new Error(
                `${MODULE_ID}: initialize() must be called before start().`
            );
        }

        started = true;
        revision += 1;

        return getStatus();
    }

    function shutdown() {
        started = false;
        initialized = false;
        battleAuthority = null;
        revision += 1;

        return getStatus();
    }

    function validateTarget(targetId, options = {}) {
        if (!initialized || !battleAuthority) {
            return createResult(
                false,
                TARGET_VALIDATION_REASONS.NOT_INITIALIZED
            );
        }

        const id = normalizeId(targetId);

        if (!id) {
            return createResult(
                false,
                TARGET_VALIDATION_REASONS.INVALID_TARGET_ID
            );
        }

        if (!isObject(options)) {
            options = {};
        }

        const expectedSide = options.expectedSide ?? null;

        if (
            expectedSide !== null &&
            !VALID_SIDES.includes(expectedSide)
        ) {
            return createResult(
                false,
                TARGET_VALIDATION_REASONS.INVALID_EXPECTED_SIDE
            );
        }

        let participant = null;

        try {
            participant = battleAuthority.getParticipant(id);
        } catch (error) {
            return createResult(
                false,
                TARGET_VALIDATION_REASONS.TARGET_NOT_FOUND
            );
        }

        if (!isObject(participant)) {
            return createResult(
                false,
                TARGET_VALIDATION_REASONS.TARGET_NOT_FOUND
            );
        }

        if (hasExplicitUntargetableFlag(participant)) {
            return createResult(
                false,
                TARGET_VALIDATION_REASONS.TARGET_UNTARGETABLE,
                participant
            );
        }

        if (
            hasDefeatedVitals(participant) ||
            (expectedSide === "enemy" &&
                (!Number.isFinite(participant.vitals?.hp) || participant.vitals.hp <= 0))
        ) {
            return createResult(
                false,
                TARGET_VALIDATION_REASONS.TARGET_DEFEATED,
                participant
            );
        }

        if (
            expectedSide !== null &&
            participant.side !== expectedSide
        ) {
            return createResult(
                false,
                TARGET_VALIDATION_REASONS.SIDE_MISMATCH,
                participant
            );
        }

        return createResult(
            true,
            TARGET_VALIDATION_REASONS.VALID,
            participant
        );
    }

    function canTarget(targetId, options = {}) {
        return validateTarget(targetId, options).valid;
    }

    function validateTargets(targetIds, options = {}) {
        if (!Array.isArray(targetIds)) {
            return Object.freeze({
                valid: false,
                reason: TARGET_VALIDATION_REASONS.INVALID_TARGET_LIST,
                results: Object.freeze([])
            });
        }

        const results = targetIds.map((targetId) =>
            validateTarget(targetId, options)
        );

        const valid = results.every((result) => result.valid);

        return Object.freeze({
            valid,
            reason: valid
                ? TARGET_VALIDATION_REASONS.VALID
                : results.find((result) => !result.valid)?.reason ||
                  TARGET_VALIDATION_REASONS.INVALID_TARGET_LIST,
            results: Object.freeze(results)
        });
    }

    function getTargetableParticipants(side = null) {
        if (!initialized || !battleAuthority) {
            return [];
        }

        if (
            side !== null &&
            !VALID_SIDES.includes(side)
        ) {
            return [];
        }

        let participants = [];

        try {
            participants = battleAuthority.getParticipants(side);
        } catch (error) {
            return [];
        }

        if (!Array.isArray(participants)) {
            return [];
        }

        return participants.filter((participant) => {
            if (!isObject(participant)) {
                return false;
            }

            if (hasExplicitUntargetableFlag(participant)) {
                return false;
            }

            if (hasDefeatedVitals(participant) ||
                (side === "enemy" &&
                    (!Number.isFinite(participant.vitals?.hp) || participant.vitals.hp <= 0))) {
                return false;
            }

            return true;
        });
    }

    function getStatus() {
        return Object.freeze({
            moduleId: MODULE_ID,
            version: MODULE_VERSION,
            initialized,
            started,
            connected: Boolean(battleAuthority),
            revision
        });
    }

    return Object.freeze({
        initialize,
        start,
        shutdown,
        validateTarget,
        validateTargets,
        canTarget,
        getTargetableParticipants,
        getStatus
    });
}

export default createCombatTargetValidator;
