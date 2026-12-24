
"use strict";

import {
    createValidationResult,
    ACTION_TYPES,
    SOURCE_TYPES
} from "./PLAYER_ACTION_CONTRACT.js";

import { getSkill } from "../SKILL_POOL.js";
import { getSkillRules } from "../SKILL_LEDGER.js";

const AUTHORITY_ID = "PLAYER_ACTION_VALIDATOR";
const AUTHORITY_VERSION = "1.2.0";

const ONMYOJI_CLASS_ID = "onmyoji";

const EXECUTABLE_PLAYER_SPELLS = new Set([
    "entice", "embolden", "enthrall", "vigilance", "inspired", "restore", "renew"
]);

function createPlayerActionValidator(dependencies = {}) {
    const state = {
        status: "uninitialized",
        error: null,
        onmyojiAuthority: null,
        classAuthority: null,
        combatAuthority: null,
        gameStateAuthority: dependencies.gameStateAuthority || null,
        validateAbility: null,
        validateItem: null,
        validateOther: null,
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

    function reject(reason, details = {}) {
        return createValidationResult(
            false,
            reason,
            details
        );
    }

    function accept(details = {}) {
        return createValidationResult(
            true,
            null,
            details
        );
    }

    function getAuthority(context, name, dependency) {
        return dependency ||
            context.getAuthority?.(name) ||
            context.runtime?.getAuthority?.(name) ||
            null;
    }

    function validateWith(callback, action, unavailableReason) {
        if (typeof callback !== "function") {
            return reject(unavailableReason);
        }

        const result = callback(action);

        if (result === true || result?.valid === true) {
            return accept(result?.details || {});
        }

        return reject(
            result?.reason || "Action validation failed.",
            result?.details || {}
        );
    }

    /* =====================================================
       SKILL VALIDATION
       ===================================================== */

    function validateClassSkill(action) {
        if (action.source.id === ONMYOJI_CLASS_ID) {
            if (!state.onmyojiAuthority) {
                return reject("Onmyōji Combat Authority is unavailable.");
            }

            return validateWith(
                state.onmyojiAuthority.validateAction,
                action,
                "Onmyōji action validation is unavailable."
            );
        }

        if (!state.classAuthority) {
            return reject("Player Class Combat Authority is unavailable.");
        }

        return validateWith(
            state.classAuthority.validateAction,
            action,
            "Player class action validation is unavailable."
        );
    }

    function validatePlayerSkill(action) {
        const skill = getSkill(action.actionId);
        const rules = getSkillRules(action.actionId);
        if (!skill || skill.category !== "spell" || !rules || rules.rulesStatus || !EXECUTABLE_PLAYER_SPELLS.has(action.actionId)) {
            return reject("Player skill actions require a learned Spell with complete runtime rules.");
        }

        if (!state.combatAuthority) {
            return reject("Combat Authority is unavailable.");
        }

        if (typeof state.combatAuthority.validateSkillUse !== "function") {
            return reject("Combat Authority does not provide skill validation.");
        }

        const result = state.combatAuthority.validateSkillUse("player", action.actionId);
        if (result === true || result?.valid === true) {
            return accept({ ...(result?.details || {}), classification: "spell" });
        }

        return reject(
            result?.reason || "Player cannot use Spell: " + action.actionId + ".",
            result?.details || {}
        );
    }

    function validateSkill(action) {
        switch (action.source.type) {
            case SOURCE_TYPES.CLASS:
                return validateClassSkill(action);

            case SOURCE_TYPES.PLAYER:
                return validatePlayerSkill(action);

            case SOURCE_TYPES.ITEM:
                return reject(
                    "Skills supplied by items require an item-specific action definition."
                );

            default:
                return reject(
                    "Unsupported skill source."
                );
        }
    }

    /* =====================================================
       ACTION TYPE VALIDATION
       ===================================================== */

    function validateAbilityAction(action) {
        if (action.source.type === SOURCE_TYPES.CLASS) {
            return validateClassSkill(action);
        }

        if (action.source.type !== SOURCE_TYPES.PLAYER) {
            return reject(
                "Player abilities must identify the Player or their current class as their source."
            );
        }

        return validateWith(
            state.validateAbility,
            action,
            "Player ability validation is unavailable."
        );
    }

    function validateItemAction(action) {
        if (action.source.type !== SOURCE_TYPES.ITEM) {
            return reject(
                "Item actions must identify an item as their source."
            );
        }

        return validateWith(
            state.validateItem,
            action,
            "Item action validation is unavailable."
        );
    }

    function validateOtherAction(action) {
        return validateWith(
            state.validateOther,
            action,
            "Other Player action validation is unavailable."
        );
    }

    /* =====================================================
       PUBLIC VALIDATION
       ===================================================== */

    function validateAction(action) {
        if (state.status !== "initialized" &&
            state.status !== "started") {
            return reject(
                "Player Action Validator is not initialized."
            );
        }

        if (!action || typeof action !== "object") {
            return reject(
                "Action request must be an object."
            );
        }

        try {
            const activeConditions = typeof state.gameStateAuthority?.getActiveSpellbookConditions === "function"
                ? state.gameStateAuthority.getActiveSpellbookConditions()
                : [];
            const conditionIds = new Set(activeConditions.map(condition => condition.id));
            if (conditionIds.has("befuddled") &&
                action.actionType === ACTION_TYPES.ABILITY &&
                action.source?.type === SOURCE_TYPES.CLASS) {
                return reject("Befuddled prevents Player Class Abilities for its remaining duration.");
            }
            if (conditionIds.has("silenced") &&
                action.actionType === ACTION_TYPES.SKILL &&
                [SOURCE_TYPES.PLAYER, SOURCE_TYPES.CLASS].includes(action.source?.type)) {
                return reject("Silenced prevents Spells and discipline Skills for its remaining duration.");
            }
            switch (action.actionType) {
                case ACTION_TYPES.SKILL:
                    return validateSkill(action);

                case ACTION_TYPES.ABILITY:
                    return validateAbilityAction(action);

                case ACTION_TYPES.ITEM:
                    return validateItemAction(action);

                case ACTION_TYPES.OTHER:
                    return validateOtherAction(action);

                default:
                    return reject(
                        "Unsupported Player action type."
                    );
            }
        } catch (error) {
            setError(error);
            publish();

            return reject(state.error);
        }
    }

    /* =====================================================
       STATE
       ===================================================== */

    function getState() {
        return Object.freeze({
            status: state.status,
            error: state.error,
            onmyojiConnected: Boolean(
                state.onmyojiAuthority
            ),
            classAuthorityConnected: Boolean(state.classAuthority),
            combatConnected: Boolean(
                state.combatAuthority
            ),
            abilityValidatorConnected:
                typeof state.validateAbility === "function",
            itemValidatorConnected:
                typeof state.validateItem === "function",
            otherValidatorConnected:
                typeof state.validateOther === "function",
            executablePlayerSpells: [...EXECUTABLE_PLAYER_SPELLS],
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
            error: state.error
        });
    }

    /* =====================================================
       LIFECYCLE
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
            state.onmyojiAuthority = getAuthority(
                context,
                "onmyojiCombat",
                dependencies.onmyojiAuthority
            );

            state.classAuthority = getAuthority(
                context,
                "playerClassCombat",
                dependencies.classAuthority
            );

            state.combatAuthority = getAuthority(
                context,
                "combat",
                dependencies.combatAuthority
            );

            state.validateAbility =
                dependencies.validateAbility || null;

            state.validateItem =
                dependencies.validateItem || null;

            state.validateOther =
                dependencies.validateOther || null;

            if (
                state.classAuthority &&
                typeof state.classAuthority.validateAction !== "function"
            ) {
                throw new Error("Player Class Combat Authority is missing validateAction().");
            }

            if (
                state.onmyojiAuthority &&
                typeof state.onmyojiAuthority.validateAction !==
                "function"
            ) {
                throw new Error(
                    "Onmyōji Combat Authority is missing validateAction()."
                );
            }

            if (
                state.combatAuthority &&
                typeof state.combatAuthority.validateSkillUse !==
                "function"
            ) {
                throw new Error(
                    "Combat Authority is missing validateSkillUse()."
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
                `Cannot start Player Action Validator: ${state.status}.`
            );
        }

        state.status = "started";
        clearError();
        publish();

        return getStatus();
    }

    function shutdown() {
        state.onmyojiAuthority = null;
        state.classAuthority = null;
        state.combatAuthority = null;
        state.gameStateAuthority = null;

        state.validateAbility = null;
        state.validateItem = null;
        state.validateOther = null;

        state.status = "uninitialized";
        state.error = null;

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

        validateAction
    });
}

export {
    createPlayerActionValidator
};

export default createPlayerActionValidator;
