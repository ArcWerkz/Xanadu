
"use strict";

import {
    getSkill,
    getAllSpellbooks,
    getSpellbooksForSpell,
    getDogExclusiveSpells,
    SKILL_CATEGORIES
} from "../SKILL_POOL.js";

const AUTHORITY_ID = "DOG_COMBAT";
const AUTHORITY_VERSION = "1.2.4";

const DOG_INNATE_SKILLS = Object.freeze([
    "gnash",
    "swipe",
    "embody"
]);

const DOG_AUTONOMOUS_ACTIONS = Object.freeze([
    "bite",
    "scratch_fleas"
]);

const DOG_INNATE_ABILITIES = Object.freeze(["guard"]);
const DOG_DISCIPLINE_SKILLS = Object.freeze(["brace"]);

function createDogCombatAuthority(dependencies = {}) {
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
        return [...DOG_INNATE_SKILLS];
    }

    function getAutonomousActions() {
        return [...DOG_AUTONOMOUS_ACTIONS];
    }

    function getInnateAbilities() {
        return [...DOG_INNATE_ABILITIES];
    }

    function getDisciplineSkills() {
        return [...DOG_DISCIPLINE_SKILLS];
    }

    function getAvailableAbilities() {
        return getInnateAbilities();
    }

    function hasAbility(abilityId) {
        return getAvailableAbilities().includes(abilityId);
    }

    function validateAbilityAccess(abilityId) {
        if (typeof abilityId !== "string" || !abilityId.trim()) {
            return { valid: false, reason: "A valid Dog ability ID is required." };
        }
        if (!hasAbility(abilityId)) {
            return { valid: false, reason: "Dog does not have the ability: " + abilityId + "." };
        }
        return { valid: true, reason: null };
    }

    function getAvailableCommandedSkills() {
        return [
            ...new Set([
                ...DOG_INNATE_SKILLS,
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
        return DOG_AUTONOMOUS_ACTIONS.includes(actionId);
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
                reason: "A valid Dog skill ID is required."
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
        const isDogCommandAction = skillId === "embody" &&
            skill.category === SKILL_CATEGORIES.COMPANION && DOG_INNATE_SKILLS.includes(skillId);

        if (!isYomaSkill && !isSpellbookSkill && !isDogCommandAction) {
            return {
                valid: false,
                reason: "Dog can only use innate commanded actions, assigned Yōma skills, or learned Spellbook skills."
            };
        }

        if (!hasCommandedSkill(skillId)) {
            return {
                valid: false,
                reason: `Dog has not acquired the skill: ${skillId}.`
            };
        }

        if (typeof dependencies.validateSkill === "function") {
            const result = dependencies.validateSkill(
                "dog",
                skillId
            );

            if (result !== true && result?.valid !== true) {
                return {
                    valid: false,
                    reason: result?.reason ||
                        "Dog skill validation failed."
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

        if (DOG_INNATE_SKILLS.includes(skillId)) {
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
            innateSkillCount: DOG_INNATE_SKILLS.length,
            innateAbilityCount: DOG_INNATE_ABILITIES.length,
            autonomousActionCount: DOG_AUTONOMOUS_ACTIONS.length,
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
                `Cannot start Dog Combat Authority: ${state.status}.`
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
        getDogExclusiveSpells
    });
}

export {
    DOG_INNATE_SKILLS,
    DOG_INNATE_ABILITIES,
    DOG_DISCIPLINE_SKILLS,
    DOG_AUTONOMOUS_ACTIONS,
    createDogCombatAuthority
};

export default createDogCombatAuthority;
