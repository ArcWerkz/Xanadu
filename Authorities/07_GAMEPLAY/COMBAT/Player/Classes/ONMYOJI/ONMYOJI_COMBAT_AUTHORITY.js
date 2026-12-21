
"use strict";

const AUTHORITY_ID = "ONMYOJI_COMBAT";
const AUTHORITY_VERSION = "1.0.0";

const CLASS_ID = "onmyoji";

const ONMYOJI_SKILLS = Object.freeze([
    "burn",
    "shield",
    "inspect",
    "occultism",
    "purification"
]);

const CLASS_PROFILE = Object.freeze({
    id: CLASS_ID,
    name: "Onmyoji",
    actorId: "player",
    exclusiveSkills: ONMYOJI_SKILLS
});

function createOnmyojiCombatAuthority(dependencies = {}) {
    const state = {
        status: "uninitialized",
        error: null,
        combatAuthority: null,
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

    function getCombatAuthority(context = {}) {
        return dependencies.combatAuthority ||
            context.getAuthority?.("combat") ||
            context.runtime?.getAuthority?.("combat") ||
            null;
    }

    function hasRequiredMethods(authority) {
        return Boolean(
            authority &&
            typeof authority.validateSkillUse === "function" &&
            typeof authority.getAvailableSkills === "function"
        );
    }

    function normalizeSkillId(skillId) {
        return typeof skillId === "string"
            ? skillId.trim().toLowerCase()
            : "";
    }

    /* =====================================================
       CLASS PROFILE
       ===================================================== */

    function getClassProfile() {
        return CLASS_PROFILE;
    }

    function getExclusiveSkills() {
        return [...ONMYOJI_SKILLS];
    }

    function isExclusiveSkill(skillId) {
        return ONMYOJI_SKILLS.includes(
            normalizeSkillId(skillId)
        );
    }

    /* =====================================================
       SKILL ACCESS
       ===================================================== */

    function getAvailableSkills() {
        if (!state.combatAuthority) return [];

        const skills =
            state.combatAuthority.getAvailableSkills("player");

        return skills.filter(skill =>
            ONMYOJI_SKILLS.includes(
                normalizeSkillId(skill.id)
            )
        );
    }

    function validateSkill(skillId) {
        if (state.status !== "started") {
            return {
                valid: false,
                reason: "Onmyoji Combat Authority is not started."
            };
        }

        const normalizedId = normalizeSkillId(skillId);

        if (!normalizedId) {
            return {
                valid: false,
                reason: "A valid skill ID is required."
            };
        }

        if (!isExclusiveSkill(normalizedId)) {
            return {
                valid: false,
                reason: `${normalizedId} is not an Onmyoji-exclusive skill.`
            };
        }

        const available = getAvailableSkills().some(skill =>
            normalizeSkillId(skill.id) === normalizedId
        );

        if (!available) {
            return {
                valid: false,
                reason: `Player does not currently have access to ${normalizedId}.`
            };
        }

        const result =
            state.combatAuthority.validateSkillUse(
                "player",
                normalizedId
            );

        if (result !== true && result?.valid !== true) {
            return {
                valid: false,
                reason: result?.reason ||
                    `Combat Authority rejected ${normalizedId}.`
            };
        }

        return {
            valid: true,
            skillId: normalizedId,
            actorId: "player",
            classId: CLASS_ID
        };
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
            state.combatAuthority =
                getCombatAuthority(context);

            if (!hasRequiredMethods(state.combatAuthority)) {
                throw new Error(
                    "[XANADU] Onmyoji Combat Authority requires a compatible Combat Authority."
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

    /* =====================================================
       START
       ===================================================== */

    function start() {
        if (state.status === "started") {
            return getStatus();
        }

        if (state.status !== "initialized") {
            throw new Error(
                `[XANADU] Cannot start Onmyoji Combat Authority: ${state.status}.`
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
            classId: CLASS_ID,
            availableSkills: getAvailableSkills().map(skill => skill.id),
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
            combatConnected: Boolean(state.combatAuthority),
            classId: CLASS_ID,
            error: state.error
        });
    }

    /* =====================================================
       SHUTDOWN
       ===================================================== */

    function shutdown() {
        state.combatAuthority = null;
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

        getClassProfile,
        getExclusiveSkills,
        getAvailableSkills,
        isExclusiveSkill,
        validateSkill
    });
}

export {
    CLASS_ID,
    CLASS_PROFILE,
    ONMYOJI_SKILLS,
    createOnmyojiCombatAuthority
};

export default createOnmyojiCombatAuthority;
