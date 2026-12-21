
"use strict";

const AUTHORITY_ID = "PLAYER_COMBAT";
const AUTHORITY_VERSION = "1.0.0";

function createPlayerCombatAuthority(dependencies = {}) {
    const state = {
        status: "uninitialized",
        error: null,
        turnAuthority: null,
        validateAction: null,
        resolveAction: null,
        executing: false,
        revision: 0
    };

    /* =====================================================
       INTERNAL HELPERS
       ===================================================== */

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

    function getTurnAuthority(context = {}) {
        return dependencies.turnAuthority ||
            context.getAuthority?.("turn") ||
            context.runtime?.getAuthority?.("turn") ||
            null;
    }

    function validateDependencies() {
        if (!state.turnAuthority) {
            throw new Error(
                "[XANADU] Player Combat Authority requires Turn Authority."
            );
        }

        if (
            typeof state.turnAuthority.isPlayerTurn !== "function" ||
            typeof state.turnAuthority.getActiveActor !== "function" ||
            typeof state.turnAuthority.completeAction !== "function"
        ) {
            throw new Error(
                "[XANADU] Turn Authority is missing required Player turn methods."
            );
        }

        if (typeof state.validateAction !== "function") {
            throw new Error(
                "[XANADU] Player action validator is unavailable."
            );
        }

        if (typeof state.resolveAction !== "function") {
            throw new Error(
                "[XANADU] Player action resolver is unavailable."
            );
        }
    }

    function isPlayerTurn() {
        if (!state.turnAuthority) return false;

        if (!state.turnAuthority.isPlayerTurn()) {
            return false;
        }

        const activeActor = state.turnAuthority.getActiveActor();

        return Boolean(
            activeActor &&
            activeActor.id === "player"
        );
    }

    /* =====================================================
       ACTION VALIDATION
       ===================================================== */

    async function validatePlayerAction(action) {
        if (
            !action ||
            typeof action !== "object" ||
            Array.isArray(action)
        ) {
            return {
                valid: false,
                reason: "Invalid Player action request."
            };
        }

        if (!isPlayerTurn()) {
            return {
                valid: false,
                reason: "Player does not currently have an active turn."
            };
        }

        try {
            const result = await state.validateAction(action);

            if (result !== true && result?.valid !== true) {
                return {
                    valid: false,
                    reason: result?.reason ||
                        "Player action validation failed."
                };
            }

            return {
                valid: true,
                reason: null
            };

        } catch (error) {
            setError(error);

            return {
                valid: false,
                reason: state.error
            };
        }
    }

    /* =====================================================
       ACTION EXECUTION
       ===================================================== */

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

        if (!isPlayerTurn()) {
            return {
                success: false,
                reason: "Player does not currently have an active turn."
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
                    reason: validation.reason
                };
            }

            // The injected resolver owns action execution.
            // This authority does not implement combat effects.

            const resolution = await state.resolveAction(action);

            if (!resolution || resolution.success !== true) {
                return {
                    success: false,
                    reason: resolution?.reason ||
                        "Player action did not resolve successfully.",
                    resolution: resolution || null
                };
            }

            // Recheck the turn before advancing.
            // The resolver must not independently advance turns.

            if (!isPlayerTurn()) {
                return {
                    success: true,
                    actionResolved: true,
                    turnAdvanced: false,
                    reason: "Action resolved, but the Player turn is no longer active."
                };
            }

            const turnAdvanced =
                await state.turnAuthority.completeAction("player");

            if (!turnAdvanced) {
                return {
                    success: true,
                    actionResolved: true,
                    turnAdvanced: false,
                    reason: "Action resolved, but Turn Authority did not advance."
                };
            }

            return {
                success: true,
                actionResolved: true,
                turnAdvanced: true,
                resolution
            };

        } catch (error) {
            setError(error);

            return {
                success: false,
                reason: state.error
            };

        } finally {
            state.executing = false;
            publish();
        }
    }

    /* =====================================================
       INITIALIZATION
       ===================================================== */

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
            state.turnAuthority = getTurnAuthority(context);

            state.validateAction =
                dependencies.validateAction || null;

            state.resolveAction =
                dependencies.resolveAction || null;

            if (!state.turnAuthority) {
                throw new Error(
                    "[XANADU] Turn Authority is unavailable."
                );
            }

            for (const method of [
                "isPlayerTurn",
                "getActiveActor",
                "completeAction"
            ]) {
                if (
                    typeof state.turnAuthority[method] !== "function"
                ) {
                    throw new Error(
                        `[XANADU] Turn Authority is missing ${method}().`
                    );
                }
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

    /* =====================================================
       START
       ===================================================== */

    function start() {
        if (state.status === "started") {
            return getStatus();
        }

        if (state.status !== "initialized") {
            throw new Error(
                `[XANADU] Cannot start Player Combat Authority: ${state.status}.`
            );
        }

        state.status = "started";
        clearError();
        publish();

        return getStatus();
    }

    /* =====================================================
       STATE API
       ===================================================== */

    function getState() {
        return Object.freeze({
            status: state.status,
            executing: state.executing,
            playerTurnActive: isPlayerTurn(),
            error: state.error,
            revision: state.revision
        });
    }

    function getStatus() {
        return Object.freeze({
            id: AUTHORITY_ID,
            version: AUTHORITY_VERSION,
            status: state.status,
            ready: state.status === "initialized" ||
                state.status === "started",
            turnConnected: Boolean(state.turnAuthority),
            validatorConnected:
                typeof state.validateAction === "function",
            resolverConnected:
                typeof state.resolveAction === "function",
            executing: state.executing,
            error: state.error
        });
    }

    /* =====================================================
       SHUTDOWN
       ===================================================== */

    function shutdown() {
        state.turnAuthority = null;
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
