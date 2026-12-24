
"use strict";

import {
    createPlayerActionValidator
} from "./PLAYER_ACTION_VALIDATOR.js";

import {
    createPlayerActionResolver
} from "./PLAYER_ACTION_RESOLVER.js";

import {
    createOnmyojiSkillExecutor
} from "./Classes/ONMYOJI/ONMYOJI_SKILL_EXECUTOR.js";

const PIPELINE_ID = "PLAYER_ACTION_PIPELINE";
const PIPELINE_VERSION = "1.1.0";

function createPlayerActionPipeline(dependencies = {}) {
    const state = {
        status: "uninitialized",
        error: null,
        revision: 0
    };

    const onmyojiAuthority =
        dependencies.onmyojiAuthority || null;

    const combatAuthority =
        dependencies.combatAuthority || null;

    const classAuthority = dependencies.classAuthority || null;

    const onmyojiExecutor =
        createOnmyojiSkillExecutor({
            handlers: dependencies.onmyojiHandlers || {}
        });

    const validator = createPlayerActionValidator({
        onmyojiAuthority,
        classAuthority,
        combatAuthority,
        gameStateAuthority: dependencies.gameStateAuthority,
        validateAbility: dependencies.validateAbility,
        validateItem: dependencies.validateItem,
        validateOther: dependencies.validateOther
    });

    const resolver = createPlayerActionResolver({
        onmyojiSkill: action =>
            onmyojiExecutor.executeSkill(action),

        classSkill: dependencies.classSkill,

        playerSkill: dependencies.playerSkill,
        ability: dependencies.ability,
        item: dependencies.item,
        other: dependencies.other
    });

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

    function getState() {
        return Object.freeze({
            id: PIPELINE_ID,
            version: PIPELINE_VERSION,
            status: state.status,
            error: state.error,
            revision: state.revision,

            validator: validator.getStatus(),
            resolver: resolver.getStatus(),
            onmyojiExecutor: onmyojiExecutor.getStatus(),
            classAuthority: classAuthority?.getStatus?.() || null
        });
    }

    function getStatus() {
        return Object.freeze({
            id: PIPELINE_ID,
            version: PIPELINE_VERSION,
            status: state.status,
            ready:
                state.status === "initialized" ||
                state.status === "started",
            error: state.error
        });
    }

    /* =====================================================
       VALIDATION
       ===================================================== */

    function validateAction(action) {
        if (state.status !== "started") {
            return Object.freeze({
                valid: false,
                reason: "Player Action Pipeline is not started.",
                details: {}
            });
        }

        return validator.validateAction(action);
    }

    /* =====================================================
       RESOLUTION
       ===================================================== */

    async function resolveAction(action) {
        if (state.status !== "started") {
            return Object.freeze({
                status: "rejected",
                outcome: null,
                actorId: "player",
                actionId: action?.actionId || null,
                effects: [],
                resourceChanges: [],
                turnConsumed: false,
                reason: "Player Action Pipeline is not started."
            });
        }

        return resolver.resolveAction(action);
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
            if (!onmyojiAuthority) {
                throw new Error(
                    "Onmyōji Combat Authority is required."
                );
            }

            if (!classAuthority || typeof classAuthority.validateAction !== "function") {
                throw new Error("Player Class Combat Authority is required.");
            }

            if (typeof dependencies.classSkill !== "function") {
                throw new Error("Player class skill execution handler is required.");
            }

            if (!combatAuthority) {
                throw new Error(
                    "Combat Authority is required."
                );
            }

            if (
                typeof onmyojiAuthority.validateAction !==
                "function"
            ) {
                throw new Error(
                    "Onmyōji Combat Authority must provide validateAction()."
                );
            }

            if (
                typeof combatAuthority.validateSkillUse !==
                "function"
            ) {
                throw new Error(
                    "Combat Authority must provide validateSkillUse()."
                );
            }

            onmyojiExecutor.initialize();
            classAuthority.initialize?.();
            validator.initialize();
            resolver.initialize();

            state.status = "initialized";
            clearError();
            publish();

            return getStatus();

        } catch (error) {
            resolver.shutdown();
            validator.shutdown();
            onmyojiExecutor.shutdown();
            classAuthority.shutdown?.();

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
                `Cannot start Player Action Pipeline: ${state.status}.`
            );
        }

        try {
            onmyojiExecutor.start();
            classAuthority.start?.();
            validator.start();
            resolver.start();

            state.status = "started";
            clearError();
            publish();

            return getStatus();

        } catch (error) {
            resolver.shutdown();
            validator.shutdown();
            onmyojiExecutor.shutdown();
            classAuthority.shutdown?.();

            state.status = "failed";
            setError(error);
            publish();

            throw error;
        }
    }

    function shutdown() {
        resolver.shutdown();
        validator.shutdown();
        onmyojiExecutor.shutdown();
        classAuthority.shutdown?.();

        state.status = "uninitialized";
        state.error = null;

        publish();
    }

    return Object.freeze({
        id: PIPELINE_ID,
        version: PIPELINE_VERSION,

        initialize,
        start,
        shutdown,

        getState,
        getStatus,

        validateAction,
        resolveAction,

        getValidator: () => validator,
        getResolver: () => resolver,
        getOnmyojiExecutor: () => onmyojiExecutor
    });
}

export {
    PIPELINE_ID,
    PIPELINE_VERSION,
    createPlayerActionPipeline
};

export default createPlayerActionPipeline;
