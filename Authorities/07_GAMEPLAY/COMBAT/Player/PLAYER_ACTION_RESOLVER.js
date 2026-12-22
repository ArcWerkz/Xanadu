
"use strict";

import {
    ACTION_OUTCOMES,
    RESOLUTION_STATUSES,
    createResolutionResult
} from "./PLAYER_ACTION_CONTRACT.js";

const AUTHORITY_ID = "PLAYER_ACTION_RESOLVER";
const AUTHORITY_VERSION = "1.0.0";

function createPlayerActionResolver(dependencies = {}) {
    const state = {
        status: "uninitialized",
        error: null,
        executing: false,
        handlers: {
            onmyojiSkill: null,
            classSkill: null,
            playerSkill: null,
            ability: null,
            item: null,
            other: null
        },
        revision: 0
    };

    function publish() {
        state.revision += 1;
    }

    function setError(error) {
        state.error = error instanceof Error
            ? error.message
            : String(error);
    }

    function clearError() {
        state.error = null;
    }

    function getHandler(action) {
        if (action.actionType === "skill") {
            if (action.source.type === "class") {
                return action.source.id === "onmyoji"
                    ? state.handlers.onmyojiSkill
                    : state.handlers.classSkill;
            }

            if (action.source.type === "player") {
                return state.handlers.playerSkill;
            }

            return null;
        }

        if (action.actionType === "ability") {
            if (action.source.type === "class") {
                return action.source.id === "onmyoji"
                    ? state.handlers.onmyojiSkill
                    : state.handlers.classSkill;
            }

            return action.source.type === "player"
                ? state.handlers.ability
                : null;
        }

        if (action.actionType === "item") {
            return action.source.type === "item"
                ? state.handlers.item
                : null;
        }

        if (action.actionType === "other") {
            return state.handlers.other;
        }

        return null;
    }

    function createRejected(action, reason) {
        return createResolutionResult({
            status: RESOLUTION_STATUSES.REJECTED,
            actionId: action?.actionId || null,
            reason
        });
    }

    function createError(action, reason) {
        return createResolutionResult({
            status: RESOLUTION_STATUSES.ERROR,
            actionId: action?.actionId || null,
            reason
        });
    }

    function validateHandlerResult(result) {
        if (
            !result ||
            typeof result !== "object" ||
            Array.isArray(result)
        ) {
            return {
                valid: false,
                reason: "Action handler must return an execution result."
            };
        }

        if (!Object.values(ACTION_OUTCOMES).includes(result.outcome)) {
            return {
                valid: false,
                reason: "Action handler returned an invalid outcome."
            };
        }

        if (typeof result.turnConsumed !== "boolean") {
            return {
                valid: false,
                reason: "Action handler must specify turnConsumed."
            };
        }

        if (
            result.effects !== undefined &&
            !Array.isArray(result.effects)
        ) {
            return {
                valid: false,
                reason: "Action handler effects must be an array."
            };
        }

        if (
            result.resourceChanges !== undefined &&
            !Array.isArray(result.resourceChanges)
        ) {
            return {
                valid: false,
                reason: "Action handler resourceChanges must be an array."
            };
        }

        return {
            valid: true,
            reason: null
        };
    }

    /* =====================================================
       ACTION RESOLUTION
       ===================================================== */

    async function resolveAction(action) {
        if (state.status !== "started") {
            return createRejected(
                action,
                "Player Action Resolver is not started."
            );
        }

        if (state.executing) {
            return createRejected(
                action,
                "Another Player action is already being resolved."
            );
        }

        if (
            !action ||
            typeof action !== "object" ||
            action.actorId !== "player" ||
            typeof action.actionId !== "string"
        ) {
            return createRejected(
                action,
                "Invalid Player action request."
            );
        }

        const handler = getHandler(action);

        if (typeof handler !== "function") {
            return createRejected(
                action,
                "No execution handler is registered for this action."
            );
        }

        state.executing = true;
        clearError();
        publish();

        try {
            const execution = await handler(action);

            const validation = validateHandlerResult(execution);

            if (!validation.valid) {
                throw new Error(validation.reason);
            }

            return createResolutionResult({
                status: RESOLUTION_STATUSES.RESOLVED,
                outcome: execution.outcome,
                actorId: "player",
                actionId: action.actionId,
                effects: execution.effects || [],
                resourceChanges: execution.resourceChanges || [],
                turnConsumed: execution.turnConsumed
            });

        } catch (error) {
            setError(error);
            publish();

            return createError(
                action,
                state.error
            );

        } finally {
            state.executing = false;
            publish();
        }
    }

    /* =====================================================
       STATE
       ===================================================== */

    function getState() {
        return Object.freeze({
            status: state.status,
            executing: state.executing,
            handlers: Object.freeze({
                onmyojiSkill: Boolean(
                    state.handlers.onmyojiSkill
                ),
                classSkill: Boolean(state.handlers.classSkill),
                playerSkill: Boolean(
                    state.handlers.playerSkill
                ),
                ability: Boolean(
                    state.handlers.ability
                ),
                item: Boolean(
                    state.handlers.item
                ),
                other: Boolean(
                    state.handlers.other
                )
            }),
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
            executing: state.executing,
            error: state.error
        });
    }

    /* =====================================================
       LIFECYCLE
       ===================================================== */

    function initialize() {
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
            const suppliedHandlers = {
                onmyojiSkill: dependencies.onmyojiSkill,
                classSkill: dependencies.classSkill,
                playerSkill: dependencies.playerSkill,
                ability: dependencies.ability,
                item: dependencies.item,
                other: dependencies.other
            };

            for (const [key, handler] of Object.entries(
                suppliedHandlers
            )) {
                if (
                    handler !== undefined &&
                    handler !== null &&
                    typeof handler !== "function"
                ) {
                    throw new Error(
                        `Player Action Resolver handler "${key}" must be a function.`
                    );
                }

                state.handlers[key] = handler || null;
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
                `Cannot start Player Action Resolver: ${state.status}.`
            );
        }

        state.status = "started";
        clearError();
        publish();

        return getStatus();
    }

    function shutdown() {
        for (const key of Object.keys(state.handlers)) {
            state.handlers[key] = null;
        }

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

        resolveAction
    });
}

export {
    createPlayerActionResolver
};

export default createPlayerActionResolver;
