
"use strict";

import {
    getSkill,
    getAllSpellbooks,
    getSpellbooksForSpell,
    getDoggoExclusiveSpells,
    SKILL_CATEGORIES
} from "../SKILL_POOL.js";

const AUTHORITY_ID = "DOGGO_COMBAT";
const AUTHORITY_VERSION = "1.2.0";

const DOGGO_INNATE_SKILLS = Object.freeze([
    "gnash",
    "swipe"
]);

const DOGGO_AUTONOMOUS_ACTIONS = Object.freeze([
    "bite",
    "scratch_fleas"
]);

const DOGGO_INNATE_ABILITIES = Object.freeze(["guard"]);
const DOGGO_DISCIPLINE_SKILLS = Object.freeze(["brace", "hibernate"]);

function createDoggoCombatAuthority(dependencies = {}) {
    const state = {
        status: "uninitialized",
        error: null,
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

    /* =====================================================
       ACQUIRED SKILLS
       ===================================================== */

    function getAcquiredSkills() {
        if (typeof dependencies.getAcquiredSkills !== "function") {
            return [];
        }

        try {
            const skills = dependencies.getAcquiredSkills();

            if (!Array.isArray(skills)) {
                return [];
            }

            return [...new Set(skills)].filter(skillId => {
                const skill = getSkill(skillId);

                return Boolean(
                    skill &&
                    (
                        skill.category === SKILL_CATEGORIES.YOMA ||
                        (
                            skill.category === SKILL_CATEGORIES.SPELL &&
                            getSpellbooksForSpell(skillId).length > 0
                        )
                    )
                );
            });

        } catch (error) {
            setError(error);
            publish();

            return [];
        }
    }

    /* =====================================================
       SKILL ACCESS
       ===================================================== */

    function getInnateSkills() {
        return [...DOGGO_INNATE_SKILLS];
    }

    function getAutonomousActions() {
        return [...DOGGO_AUTONOMOUS_ACTIONS];
    }

    function getInnateAbilities() {
        return [...DOGGO_INNATE_ABILITIES];
    }

    function getDisciplineSkills() {
        return [...DOGGO_DISCIPLINE_SKILLS];
    }

    function getAvailableAbilities() {
        return getInnateAbilities();
    }

    function hasAbility(abilityId) {
        return getAvailableAbilities().includes(abilityId);
    }

    function validateAbilityAccess(abilityId) {
        if (typeof abilityId !== "string" || !abilityId.trim()) {
            return { valid: false, reason: "A valid Doggo ability ID is required." };
        }
        if (!hasAbility(abilityId)) {
            return { valid: false, reason: "Doggo does not have the ability: " + abilityId + "." };
        }
        return { valid: true, reason: null };
    }

    function getAvailableCommandedSkills() {
        return [
            ...new Set([
                ...DOGGO_INNATE_SKILLS,
                ...getAcquiredSkills()
            ])
        ];
    }

    function getSpellbookLearningOptions() {
        const acquired = new Set(getAcquiredSkills());
        return getAllSpellbooks()
            .flatMap(book => book.spells)
            .filter((skillId, index, all) =>
                all.indexOf(skillId) === index && !acquired.has(skillId)
            )
            .map(skillId => getSkill(skillId))
            .filter(Boolean);
    }

    function getAvailableSkills() {
        return Object.freeze({
            innate: getInnateSkills(),
            acquired: getAcquiredSkills(),
            commanded: getAvailableCommandedSkills(),
            autonomous: getAutonomousActions(),
            abilities: getAvailableAbilities()
        });
    }

    function hasCommandedSkill(skillId) {
        return getAvailableCommandedSkills().includes(skillId);
    }

    function hasAutonomousAction(actionId) {
        return DOGGO_AUTONOMOUS_ACTIONS.includes(actionId);
    }

    function canUseSkill(skillId) {
        return hasCommandedSkill(skillId);
    }

    function canPerformAutonomousAction(actionId) {
        return hasAutonomousAction(actionId);
    }

    /* =====================================================
       SKILL VALIDATION
       ===================================================== */

    function validateSkillAccess(skillId) {
        if (typeof skillId !== "string" || !skillId.trim()) {
            return {
                valid: false,
                reason: "A valid Doggo skill ID is required."
            };
        }

        const skill = getSkill(skillId);

        if (!skill) {
            return {
                valid: false,
                reason: `Unknown skill: ${skillId}.`
            };
        }

        const isYomaSkill = skill.category === SKILL_CATEGORIES.YOMA;
        const isSpellbookSkill =
            skill.category === SKILL_CATEGORIES.SPELL &&
            getSpellbooksForSpell(skillId).length > 0;

        if (!isYomaSkill && !isSpellbookSkill) {
            return {
                valid: false,
                reason: "Doggo can only use assigned Yōma skills or learned Spellbook skills."
            };
        }

        if (!hasCommandedSkill(skillId)) {
            return {
                valid: false,
                reason: `Doggo has not acquired the skill: ${skillId}.`
            };
        }

        if (typeof dependencies.validateSkill === "function") {
            const result = dependencies.validateSkill(
                "doggo",
                skillId
            );

            if (result !== true && result?.valid !== true) {
                return {
                    valid: false,
                    reason: result?.reason ||
                        "Doggo skill validation failed."
                };
            }
        }

        return {
            valid: true,
            reason: null
        };
    }

    /* =====================================================
       TAROT TEACHING ELIGIBILITY
       ===================================================== */

    function canLearnFromTarot(skillId) {
        const skill = getSkill(skillId);

        if (!skill || skill.category !== SKILL_CATEGORIES.YOMA) {
            return false;
        }

        if (DOGGO_INNATE_SKILLS.includes(skillId)) {
            return false;
        }

        return !getAcquiredSkills().includes(skillId);
    }

    function canLearnFromSpellbook(skillId) {
        const skill = getSkill(skillId);
        if (!skill || skill.category !== SKILL_CATEGORIES.SPELL) return false;
        if (getSpellbooksForSpell(skillId).length === 0) return false;
        return !getAcquiredSkills().includes(skillId);
    }

    /* =====================================================
       STATE API
       ===================================================== */

    function getState() {
        return Object.freeze({
            status: state.status,
            skills: getAvailableSkills(),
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
            innateSkillCount: DOGGO_INNATE_SKILLS.length,
            innateAbilityCount: DOGGO_INNATE_ABILITIES.length,
            autonomousActionCount: DOGGO_AUTONOMOUS_ACTIONS.length,
            acquiredSkillCount: getAcquiredSkills().length,
            acquiredSkillSourceConnected:
                typeof dependencies.getAcquiredSkills === "function",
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

        state.status = "initialized";
        clearError();
        publish();

        return getStatus();
    }

    function start() {
        if (state.status === "started") {
            return getStatus();
        }

        if (state.status !== "initialized") {
            throw new Error(
                `Cannot start Doggo Combat Authority: ${state.status}.`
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

        getInnateSkills,
        getInnateAbilities,
        getDisciplineSkills,
        getAvailableAbilities,
        hasAbility,
        validateAbilityAccess,
        getAutonomousActions,
        getAcquiredSkills,
        getAvailableCommandedSkills,
        getAvailableSkills,

        hasCommandedSkill,
        hasAutonomousAction,
        canUseSkill,
        canPerformAutonomousAction,

        validateSkillAccess,
        canLearnFromTarot,
        canLearnFromSpellbook,
        getSpellbookLearningOptions,
        getDoggoExclusiveSpells
    });
}

export {
    DOGGO_INNATE_SKILLS,
    DOGGO_INNATE_ABILITIES,
    DOGGO_DISCIPLINE_SKILLS,
    DOGGO_AUTONOMOUS_ACTIONS,
    createDoggoCombatAuthority
};

export default createDoggoCombatAuthority;
