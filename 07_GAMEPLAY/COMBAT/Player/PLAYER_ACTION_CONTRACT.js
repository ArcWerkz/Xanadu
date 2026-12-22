
"use strict";

const CONTRACT_ID = "PLAYER_ACTION_CONTRACT";
const CONTRACT_VERSION = "1.1.0";

const ACTION_TYPES = Object.freeze({
    SKILL: "skill",
    ABILITY: "ability",
    ITEM: "item",
    OTHER: "other"
});

const RESOLUTION_STATUSES = Object.freeze({
    RESOLVED: "resolved",
    REJECTED: "rejected",
    ERROR: "error"
});

const ACTION_OUTCOMES = Object.freeze({
    SUCCESS: "success",
    FAILED: "failed",
    MISSED: "missed",
    PARTIAL: "partial"
});

const SOURCE_TYPES = Object.freeze({
    CLASS: "class",
    PLAYER: "player",
    ITEM: "item"
});

function isObject(value) {
    return Boolean(
        value &&
        typeof value === "object" &&
        !Array.isArray(value)
    );
}

/* =========================================================
   ACTION REQUEST STRUCTURE
   ========================================================= */

function validateActionRequest(request) {
    const errors = [];

    if (!isObject(request)) {
        return {
            valid: false,
            errors: ["Action request must be an object."]
        };
    }

    if (request.actorId !== "player") {
        errors.push("Action actorId must be player.");
    }

    if (!Object.values(ACTION_TYPES).includes(request.actionType)) {
        errors.push("Invalid actionType.");
    }

    if (
        typeof request.actionId !== "string" ||
        !request.actionId.trim()
    ) {
        errors.push("Action ID is required.");
    }

    if (!isObject(request.source)) {
        errors.push("Action source must be an object.");
    } else {
        if (!Object.values(SOURCE_TYPES).includes(request.source.type)) {
            errors.push("Invalid action source type.");
        }

        if (
            typeof request.source.id !== "string" ||
            !request.source.id.trim()
        ) {
            errors.push("Action source ID is required.");
        }
    }

    if (
        request.targets !== undefined &&
        !Array.isArray(request.targets)
    ) {
        errors.push("Action targets must be an array.");
    }

    if (
        request.parameters !== undefined &&
        !isObject(request.parameters)
    ) {
        errors.push("Action parameters must be an object.");
    }

    return {
        valid: errors.length === 0,
        errors
    };
}

/* =========================================================
   TARGET VALIDATION
   ========================================================= */

/*
 * Structural validation and target eligibility are separate.
 *
 * This function delegates target eligibility to the shared
 * COMBAT_TARGET_VALIDATOR.
 *
 * An empty or omitted target list is permitted here.
 * Individual action rules determine whether targets are required.
 */

function validateActionTargets(
    request,
    targetValidator,
    options = {}
) {
    if (!isObject(request)) {
        return Object.freeze({
            valid: false,
            reason: "invalid_action_request",
            details: {
                message: "Action request must be an object."
            }
        });
    }

    const targets = request.targets ?? [];

    if (!Array.isArray(targets)) {
        return Object.freeze({
            valid: false,
            reason: "invalid_target_list",
            details: {}
        });
    }

    if (targets.length === 0) {
        return Object.freeze({
            valid: true,
            reason: null,
            details: {
                targetCount: 0,
                results: []
            }
        });
    }

    if (
        !targetValidator ||
        typeof targetValidator.validateTargets !== "function"
    ) {
        return Object.freeze({
            valid: false,
            reason: "target_validator_unavailable",
            details: {}
        });
    }

    const validation = targetValidator.validateTargets(
        targets,
        options
    );

    return Object.freeze({
        valid: validation.valid,
        reason: validation.valid
            ? null
            : validation.reason,
        details: {
            targetCount: targets.length,
            results: validation.results
        }
    });
}

/* =========================================================
   VALIDATION RESULT
   ========================================================= */

function createValidationResult(
    valid,
    reason = null,
    details = {}
) {
    return Object.freeze({
        valid: Boolean(valid),
        reason: valid
            ? null
            : reason || "Action validation failed.",
        details: isObject(details) ? { ...details } : {}
    });
}

/* =========================================================
   RESOLUTION VALIDATION
   ========================================================= */

function validateResolutionResult(result) {
    const errors = [];

    if (!isObject(result)) {
        return {
            valid: false,
            errors: ["Resolution result must be an object."]
        };
    }

    if (!Object.values(RESOLUTION_STATUSES).includes(result.status)) {
        errors.push("Invalid resolution status.");
    }

    if (result.status === RESOLUTION_STATUSES.RESOLVED) {
        if (!Object.values(ACTION_OUTCOMES).includes(result.outcome)) {
            errors.push("Invalid resolved action outcome.");
        }

        if (typeof result.turnConsumed !== "boolean") {
            errors.push(
                "Resolved actions require a boolean turnConsumed value."
            );
        }

        if (
            result.actorId !== undefined &&
            result.actorId !== "player"
        ) {
            errors.push("Resolution actorId must be player.");
        }

        if (
            result.actionId !== undefined &&
            typeof result.actionId !== "string"
        ) {
            errors.push("Resolution actionId must be a string.");
        }

        if (
            result.effects !== undefined &&
            !Array.isArray(result.effects)
        ) {
            errors.push("Resolution effects must be an array.");
        }

        if (
            result.resourceChanges !== undefined &&
            !Array.isArray(result.resourceChanges)
        ) {
            errors.push("Resolution resourceChanges must be an array.");
        }
    }

    if (
        result.status === RESOLUTION_STATUSES.REJECTED ||
        result.status === RESOLUTION_STATUSES.ERROR
    ) {
        if (
            result.reason !== undefined &&
            typeof result.reason !== "string"
        ) {
            errors.push("Resolution reason must be a string.");
        }
    }

    return {
        valid: errors.length === 0,
        errors
    };
}

/* =========================================================
   RESOLUTION RESULT FACTORY
   ========================================================= */

function createResolutionResult({
    status,
    outcome = null,
    actorId = "player",
    actionId = null,
    effects = [],
    resourceChanges = [],
    turnConsumed = false,
    reason = null
} = {}) {
    const result = {
        status,
        outcome,
        actorId,
        actionId,
        effects: [...effects],
        resourceChanges: [...resourceChanges],
        turnConsumed,
        reason
    };

    const validation = validateResolutionResult(result);

    if (!validation.valid) {
        throw new Error(
            `[XANADU] Invalid action resolution result: ${validation.errors.join(" ")}`
        );
    }

    return Object.freeze(result);
}

/* =========================================================
   MODULE STATUS
   ========================================================= */

function getModuleStatus() {
    return Object.freeze({
        id: CONTRACT_ID,
        version: CONTRACT_VERSION,
        status: "ready",
        actionTypes: Object.values(ACTION_TYPES),
        resolutionStatuses: Object.values(RESOLUTION_STATUSES),
        outcomes: Object.values(ACTION_OUTCOMES),
        sourceTypes: Object.values(SOURCE_TYPES),
        targetValidation: true
    });
}

/* =========================================================
   EXPORTS
   ========================================================= */

export {
    CONTRACT_ID,
    CONTRACT_VERSION,
    ACTION_TYPES,
    RESOLUTION_STATUSES,
    ACTION_OUTCOMES,
    SOURCE_TYPES,
    validateActionRequest,
    validateActionTargets,
    createValidationResult,
    validateResolutionResult,
    createResolutionResult,
    getModuleStatus
};

export default Object.freeze({
    ACTION_TYPES,
    RESOLUTION_STATUSES,
    ACTION_OUTCOMES,
    SOURCE_TYPES,
    validateActionRequest,
    validateActionTargets,
    createValidationResult,
    validateResolutionResult,
    createResolutionResult,
    getModuleStatus
});
