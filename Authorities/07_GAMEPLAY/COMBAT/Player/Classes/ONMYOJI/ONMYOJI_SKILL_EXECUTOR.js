
"use strict";

const EXECUTOR_ID = "ONMYOJI_SKILL_EXECUTOR";
const EXECUTOR_VERSION = "1.0.0";

const CLASS_ID = "onmyoji";

const SKILL_IDS = Object.freeze([
    "burn",
    "shield",
    "inspect",
    "occultism",
    "purification"
]);

function createOnmyojiSkillExecutor(dependencies = {}) {
    const state = {
        status: "uninitialized",
        error: null,
        executing: false,
        handlers: {},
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

    function isObject(value) {
        return Boolean(
            value &&
            typeof value === "object" &&
            !Array.isArray(value)
        );
    }

    function getSkillId(action) {
        return typeof action?.actionId === "string"
            ? action.actionId.trim().toLowerCase()
            : "";
    }

    function getHandler(skillId) {
        return state.handlers[skillId] || null;
    }

    /* =====================================================
       EXECUTION RESULT VALIDATION
       ===================================================== */

    function validateExecutionResult(result) {
        if (!isObject(result)) {
            return {
                valid: false,
                reason: "Onmyōji skill handler must return an object."
            };
        }

        const validOutcomes = [
            "success",
            "failed",
            "missed",
            "partial"
        ];

        if (!validOutcomes.includes(result.outcome)) {
            return {
                valid: false,
                reason: "Onmyōji skill handler returned an invalid outcome."
            };
        }

        if (typeof result.turnConsumed !== "boolean") {
            return {
                valid: false,
                reason: "Onmyōji skill handler must specify turnConsumed."
            };
        }

        if (
            result.effects !== undefined &&
            !Array.isArray(result.effects)
        ) {
            return {
                valid: false,
                reason: "Onmyōji skill effects must be an array."
            };
        }

        if (
            result.resourceChanges !== undefined &&
            !Array.isArray(result.resourceChanges)
        ) {
            return {
                valid: false,
                reason: "Onmyōji skill resourceChanges must be an array."
            };
        }

        return {
            valid: true,
            reason: null
        };
    }

    /* =====================================================
       SKILL EXECUTION
       ===================================================== */

    async function executeSkill(action) {
        if (state.status !== "started") {
            throw new Error(
                "Onmyōji Skill Executor is not started."
            );
        }

        if (state.executing) {
            throw new Error(
                "An Onmyōji skill is already being executed."
            );
        }

        if (
            !isObject(action) ||
            action.actorId !== "player" ||
            action.source?.type !== "class" ||
            action.source?.id !== CLASS_ID ||
            action.actionType !== "skill"
        ) {
            throw new Error(
                "Invalid Onmyōji skill action request."
            );
        }

        const skillId = getSkillId(action);

        if (!SKILL_IDS.includes(skillId)) {
            throw new Error(
                `Unknown Onmyōji skill: ${skillId || "unspecified"}.`
            );
        }

        const handler = getHandler(skillId);

        if (typeof handler !== "function") {
            throw new Error(
                `Onmyōji skill "${skillId}" has no execution handler.`
            );
        }

        state.executing = true;
        clearError();
        publish();

        try {
            const result = await handler(action);

            const validation = validateExecutionResult(result);

            if (!validation.valid) {
                throw new Error(validation.reason);
            }

            return Object.freeze({
                outcome: result.outcome,
                turnConsumed: result.turnConsumed,
                effects: Object.freeze([
                    ...(result.effects || [])
                ]),
                resourceChanges: Object.freeze([
                    ...(result.resourceChanges || [])
                ])
            });

        } catch (error) {
            setError(error);
            publish();
            throw error;

        } finally {
            state.executing = false;
            publish();
        }
    }

    /* =====================================================
       STATE
       ===================================================== */

    function getState() {
        const registeredSkills = SKILL_IDS.filter(
            skillId => typeof state.handlers[skillId] === "function"
        );

        return Object.freeze({
            status: state.status,
            executing: state.executing,
            registeredSkills: Object.freeze(registeredSkills),
            registeredSkillCount: registeredSkills.length,
            availableSkills: Object.freeze([
                ...registeredSkills
            ]),
            error: state.error,
            revision: state.revision
        });
    }

    function getStatus() {
        return Object.freeze({
            id: EXECUTOR_ID,
            version: EXECUTOR_VERSION,
            status: state.status,
            ready:
                state.status === "initialized" ||
                state.status === "started",
            executing: state.executing,
            registeredSkillCount: SKILL_IDS.filter(
                skillId => typeof state.handlers[skillId] === "function"
            ).length,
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
            const suppliedHandlers =
                dependencies.handlers || {};

            if (!isObject(suppliedHandlers)) {
                throw new Error(
                    "Onmyōji skill handlers must be supplied as an object."
                );
            }

            for (const skillId of SKILL_IDS) {
                const handler = suppliedHandlers[skillId];

                if (
                    handler !== undefined &&
                    handler !== null &&
                    typeof handler !== "function"
                ) {
                    throw new Error(
                        `Handler for "${skillId}" must be a function.`
                    );
                }

                if (typeof handler === "function") {
                    state.handlers[skillId] = handler;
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

    function start() {
        if (state.status === "started") {
            return getStatus();
        }

        if (state.status !== "initialized") {
            throw new Error(
                `Cannot start Onmyōji Skill Executor: ${state.status}.`
            );
        }

        state.status = "started";
        clearError();
        publish();

        return getStatus();
    }

    function shutdown() {
        state.handlers = {};
        state.executing = false;
        state.error = null;
        state.status = "uninitialized";

        publish();
    }

    return Object.freeze({
        id: EXECUTOR_ID,
        version: EXECUTOR_VERSION,

        initialize,
        start,
        shutdown,

        getState,
        getStatus,

        executeSkill
    });
}

export {
    EXECUTOR_ID,
    EXECUTOR_VERSION,
    CLASS_ID,
    SKILL_IDS,
    createOnmyojiSkillExecutor
};

export default createOnmyojiSkillExecutor;
