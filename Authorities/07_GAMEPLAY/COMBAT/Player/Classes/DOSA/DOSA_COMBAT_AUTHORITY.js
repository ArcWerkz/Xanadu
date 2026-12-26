
"use strict";

import {
    validateActionRequest,
    createValidationResult
} from "../../PLAYER_ACTION_CONTRACT.js";

const AUTHORITY_ID = "DOSA_COMBAT";
const AUTHORITY_VERSION = "1.0.2";

const CLASS_ID = "dosa";

const DOSA_ABILITIES = Object.freeze([
    "lantern",
    "mirror"
]);

function createDosaCombatAuthority(dependencies = {}) {
    const state = {
        status: "uninitialized",
        error: null,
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

    /* =====================================================
       CLASS IDENTITY
       ===================================================== */

    function getClassId() {
        return CLASS_ID;
    }

    function getClassSkills() {
        return [...DOSA_ABILITIES];
    }

    function hasClassSkill(skillId) {
        return DOSA_ABILITIES.includes(skillId);
    }

    /* =====================================================
       ACTION VALIDATION
       ===================================================== */

    function validateAction(action) {
        const structural = validateActionRequest(action);

        if (!structural.valid) {
            return createValidationResult(
                false,
                structural.errors.join(" ")
            );
        }

        if (action.source.type !== "class") {
            return createValidationResult(
                false,
                "Dosa actions must identify a class source."
            );
        }

        if (action.source.id !== CLASS_ID) {
            return createValidationResult(
                false,
                "Action source does not identify the Dosa class."
            );
        }

        if (action.actionType !== "ability") {
            return createValidationResult(
                false,
                "Dosa class abilities must use the ability action type."
            );
        }

        if (!hasClassSkill(action.actionId)) {
            return createValidationResult(
                false,
                `Dosa does not provide the skill: ${action.actionId}.`
            );
        }

        if (typeof dependencies.validateSkill === "function") {
            try {
                const result = dependencies.validateSkill(action);

                if (result !== true && result?.valid !== true) {
                    return createValidationResult(
                        false,
                        result?.reason ||
                            "Dosa skill validation failed.",
                        result?.details
                    );
                }
            } catch (error) {
                setError(error);
                publish();

                return createValidationResult(
                    false,
                    state.error
                );
            }
        }

        return createValidationResult(true);
    }

    function canUseSkill(skillId) {
        return hasClassSkill(skillId);
    }

    /* =====================================================
       STATE API
       ===================================================== */

    function getState() {
        return Object.freeze({
            classId: CLASS_ID,
            skills: getClassSkills(),
            status: state.status,
            error: state.error,
            revision: state.revision
        });
    }

    function getStatus() {
        return Object.freeze({
            id: AUTHORITY_ID,
            version: AUTHORITY_VERSION,
            classId: CLASS_ID,
            status: state.status,
            ready:
                state.status === "initialized" ||
                state.status === "started",
            skillCount: DOSA_ABILITIES.length,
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
                `Cannot start Dosa Combat Authority: ${state.status}.`
            );
        }

        state.status = "started";
        clearError();
        publish();

        return getStatus();
    }

    function shutdown() {
        state.status = "uninitialized";
        state.error = null;
        state.revision += 1;
    }

    return Object.freeze({
        id: AUTHORITY_ID,
        version: AUTHORITY_VERSION,

        initialize,
        start,
        shutdown,

        getState,
        getStatus,

        getClassId,
        getClassSkills,
        hasClassSkill,
        canUseSkill,
        validateAction
    });
}

export {
    CLASS_ID,
    DOSA_ABILITIES,
    createDosaCombatAuthority
};

export default createDosaCombatAuthority;
