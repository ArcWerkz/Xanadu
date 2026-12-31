
"use strict";

import {
    validateActionRequest,
    validateActionTargets,
    createValidationResult,
    validateResolutionResult,
    RESOLUTION_STATUSES
} from "./PLAYER_ACTION_CONTRACT.js";

const AUTHORITY_ID = "PLAYER_COMBAT";
const AUTHORITY_VERSION = "1.2.2";

function createPlayerCombatAuthority(dependencies = {}) {
    const state = {
        status: "uninitialized",
        error: null,

        turnAuthority: null,
        combatAuthority: null,
        gameStateAuthority: null,
        targetValidator: null,

        validateAction: null,
        resolveAction: null,

        executing: false,
        revision: 0
    };

    function setError(error) {
        state.error = error instanceof Error
            ? error.message
            : String(error);
    }

    function clearError() {
        state.error = null;
    }

    function publish() {
        state.revision += 1;
    }

    function getAuthority(context, name, dependency) {
        return dependency ||
            context.getAuthority?.(name) ||
            context.runtime?.getAuthority?.(name) ||
            null;
    }

    function isPlayerTurn() {
        if (!state.turnAuthority?.isPlayerTurn()) {
            return false;
        }

        const actor = state.turnAuthority.getActiveActor();

        return actor?.id === "player";
    }

    function validateRequest(action) {
        const structural = validateActionRequest(action);

        if (!structural.valid) {
            return createValidationResult(
                false,
                structural.errors.join(" ")
            );
        }

        if (!isPlayerTurn()) {
            return createValidationResult(
                false,
                "Player does not currently have an active turn."
            );
        }

        return null;
    }

    async function validatePlayerAction(action) {
        const structuralResult = validateRequest(action);

        if (structuralResult) {
            return structuralResult;
        }

        try {
            const targetValidation = validateActionTargets(
                action,
                state.targetValidator
            );

            if (!targetValidation.valid) {
                return createValidationResult(
                    false,
                    targetValidation.reason ||
                        "Player action target validation failed.",
                    targetValidation.details
                );
            }

            const result = await state.validateAction(action);

            if (result === true || result?.valid === true) {
                return createValidationResult(true);
            }

            return createValidationResult(
                false,
                result?.reason || "Player action validation failed.",
                result?.details
            );

        } catch (error) {
            setError(error);
            publish();

            return createValidationResult(
                false,
                state.error
            );
        }
    }

    async function executeAction(action) {
        if (state.status !== "started") {
            return {
                success: false,
                reason: "Player Combat Authority is not started."
            };
        }

        if (state.executing) {
            return {
                success: false,
                reason: "A Player action is already being resolved."
            };
        }

        state.executing = true;
        publish();

        try {
            clearError();

            const validation = await validatePlayerAction(action);

            if (!validation.valid) {
                return {
                    success: false,
                    status: RESOLUTION_STATUSES.REJECTED,
                    reason: validation.reason
                };
            }

            // Declaration is a first-class stage. Reserve the Press Turn only
            // after the announcement has been presented and execution begins.
            const execute = async () => {
                if (!state.turnAuthority.consumePressTurnAction("party", "player")) {
                    throw new Error("Turn Authority did not accept the Player action's Press Turn.");
                }
                return state.resolveAction(action);
            };
            const resolution = typeof state.turnAuthority.runDeclaredAction === "function"
                ? await state.turnAuthority.runDeclaredAction("player", {
                    actionId: action.actionId,
                    actionName: action.actionName || action.name || action.actionId
                }, execute)
                : await execute();

            if (!resolution && state.turnAuthority.isBattleActive?.() === false) {
                return {
                    success: true,
                    status: RESOLUTION_STATUSES.RESOLVED,
                    turnAdvanced: true,
                    battleEnded: true,
                    resolution: null
                };
            }
            if (!resolution) {
                throw new Error("Player action declaration was interrupted before execution.");
            }

            const resolutionValidation =
                validateResolutionResult(resolution);

            if (!resolutionValidation.valid) {
                throw new Error(
                    `Invalid resolution result: ${resolutionValidation.errors.join(" ")}`
                );
            }

            if (
                resolution.status !== RESOLUTION_STATUSES.RESOLVED
            ) {
                state.turnAuthority.refundPressTurnAction("party", "player");
                state.turnAuthority.setActionStage?.("action_selection");
                return {
                    success: false,
                    status: resolution.status,
                    reason: resolution.reason || "Action did not resolve."
                };
            }

            if (
                resolution.actorId !== "player" ||
                resolution.actionId !== action.actionId
            ) {
                throw new Error(
                    "Resolution does not match the submitted Player action."
                );
            }

            if (!resolution.turnConsumed) {
                state.turnAuthority.refundPressTurnAction("party", "player");
                return {
                    success: true,
                    status: resolution.status,
                    turnAdvanced: false,
                    resolution
                };
            }

            // A lethal action may finish the battle synchronously from
            // the Battle Authority vitals update. That is a successful
            // terminal resolution, not a lost turn or a Press Turn hang.
            if (!isPlayerTurn()) {
                if (state.turnAuthority.isBattleActive?.() === false) {
                    return {
                        success: true,
                        status: resolution.status,
                        turnAdvanced: true,
                        battleEnded: true,
                        resolution
                    };
                }
                throw new Error(
                    "Player turn changed before action completion."
                );
            }

            const advanced =
                await state.turnAuthority.completeAction("player");

            if (!advanced) {
                if (state.turnAuthority.isBattleActive?.() === false) {
                    return {
                        success: true,
                        status: resolution.status,
                        turnAdvanced: true,
                        battleEnded: true,
                        resolution
                    };
                }
                throw new Error(
                    "Turn Authority did not accept Player action completion."
                );
            }

            return {
                success: true,
                status: resolution.status,
                turnAdvanced: true,
                resolution
            };

        } catch (error) {
            state.turnAuthority?.refundPressTurnAction?.("party", "player");
            if (state.turnAuthority?.isBattleActive?.() !== false) state.turnAuthority?.setActionStage?.("action_selection");
            setError(error);
            publish();

            return {
                success: false,
                status: RESOLUTION_STATUSES.ERROR,
                reason: state.error
            };

        } finally {
            state.executing = false;
            publish();
        }
    }

    function initialize(context = {}) {
        if (
            state.status === "initialized" ||
            state.status === "started"
        ) {
            return getStatus();
        }

        if (state.status === "failed") {
            throw new Error(state.error);
        }

        try {
            state.turnAuthority = getAuthority(
                context,
                "turn",
                dependencies.turnAuthority
            );

            state.combatAuthority = getAuthority(
                context,
                "combat",
                dependencies.combatAuthority
            );

            state.gameStateAuthority = getAuthority(
                context,
                "gameState",
                dependencies.gameStateAuthority
            );

            state.targetValidator =
                dependencies.targetValidator ||
                getAuthority(
                    context,
                    "targetValidator",
                    null
                ) ||
                getAuthority(
                    context,
                    "combatTargetValidator",
                    null
                );

            state.validateAction =
                dependencies.validateAction || null;

            state.resolveAction =
                dependencies.resolveAction || null;

            if (!state.turnAuthority) {
                throw new Error(
                    "Turn Authority is unavailable."
                );
            }

            for (const method of [
                "isPlayerTurn",
                "getActiveActor",
                "completeAction"
            ]) {
                if (typeof state.turnAuthority[method] !== "function") {
                    throw new Error(
                        `Turn Authority is missing ${method}().`
                    );
                }
            }

            if (
                state.targetValidator &&
                typeof state.targetValidator.validateTargets !== "function"
            ) {
                throw new Error(
                    "Combat Target Validator is missing validateTargets()."
                );
            }

            if (typeof state.validateAction !== "function") {
                throw new Error(
                    "Player action validator is unavailable."
                );
            }

            if (typeof state.resolveAction !== "function") {
                throw new Error(
                    "Player action resolver is unavailable."
                );
            }

            state.status = "initialized";
            clearError();
            publish();

            return getStatus();

        } catch (error) {
            state.status = "failed";
            setError(error);
            publish();

            throw error;
        }
    }

    function start() {
        if (state.status === "started") {
            return getStatus();
        }

        if (state.status !== "initialized") {
            throw new Error(
                `Cannot start Player Combat Authority: ${state.status}.`
            );
        }

        state.status = "started";
        clearError();
        publish();

        return getStatus();
    }

    function getState() {
        return Object.freeze({
            status: state.status,
            executing: state.executing,
            playerTurnActive: isPlayerTurn(),
            targetValidatorConnected: Boolean(state.targetValidator),
            error: state.error,
            revision: state.revision
        });
    }

    function getStatus() {
        return Object.freeze({
            id: AUTHORITY_ID,
            version: AUTHORITY_VERSION,
            status: state.status,
            ready:
                state.status === "initialized" ||
                state.status === "started",
            turnConnected: Boolean(state.turnAuthority),
            combatConnected: Boolean(state.combatAuthority),
            gameStateConnected: Boolean(state.gameStateAuthority),
            targetValidatorConnected: Boolean(state.targetValidator),
            validatorConnected:
                typeof state.validateAction === "function",
            resolverConnected:
                typeof state.resolveAction === "function",
            executing: state.executing,
            error: state.error
        });
    }

    function shutdown() {
        state.turnAuthority = null;
        state.combatAuthority = null;
        state.gameStateAuthority = null;
        state.targetValidator = null;
        state.validateAction = null;
        state.resolveAction = null;

        state.executing = false;
        state.error = null;
        state.status = "uninitialized";

        publish();
    }

    return Object.freeze({
        id: AUTHORITY_ID,
        version: AUTHORITY_VERSION,

        initialize,
        start,
        shutdown,

        getState,
        getStatus,

        isPlayerTurn,
        validatePlayerAction,
        executeAction
    });
}

export {
    createPlayerCombatAuthority
};

export default createPlayerCombatAuthority;
