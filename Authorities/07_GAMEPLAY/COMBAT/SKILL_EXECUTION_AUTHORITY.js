
/*
 * XANADU — SKILL EXECUTION AUTHORITY
 * File: AUTHORITIES/07_GAMEPLAY/COMBAT/SKILL_EXECUTION_AUTHORITY.js
 * Version: 1.1.11
 *
 * PURPOSE
 * Executes defined combat skill effects.
 *
 * DEPENDENCIES
 * - SKILL_POOL.js
 * - SKILL_LEDGER.js
 * - COMBAT_AUTHORITY.js
 * - BATTLE_AUTHORITY.js
 * - GAME_STATE_AUTHORITY.js
 *
 * RESPONSIBILITIES
 * - Validate actor skill access.
 * - Validate skill execution requirements.
 * - Resolve defined resource costs.
 * - Apply defined damage.
 * - Resolve Devour success and failure.
 * - Keep persistent Player and Dog resources
 *   under GAME_STATE_AUTHORITY ownership.
 * - Keep temporary combat participants under
 *   BATTLE_AUTHORITY ownership.
 *
 * EXCLUSIONS
 * - No turn scheduling.
 * - No enemy AI.
 * - No condition-duration scheduler.
 * - No random effect resolution.
 * - No clone generation.
 * - No undefined skill mechanics.
 */

import { getSkill } from "./SKILL_POOL.js";
import { getSkillRules } from "./SKILL_LEDGER.js";

const AUTHORITY_ID = "SKILL_EXECUTION";
const AUTHORITY_VERSION = "1.1.11";

const EXECUTABLE_SKILLS = new Set([
    "gnash",
    "swipe",
    "devour",
    "pester",
    "split",
    "snipe",
    "needle_rain",
    "subsume",
    "roar",
    "reflex",
    "shield"
]);

const PERSISTENT_ACTORS = new Set([
    "player",
    "dog"
]);

function isObject(value) {
    return value !== null &&
        typeof value === "object" &&
        !Array.isArray(value);
}

function isFiniteNumber(value) {
    return typeof value === "number" &&
        Number.isFinite(value);
}

function requireMethod(object, method, label) {
    if (
        !object ||
        typeof object[method] !== "function"
    ) {
        throw new TypeError(
            `[XANADU] ${label} requires method ${method}().`
        );
    }
}

function createResult(success, data = {}) {
    return Object.freeze({
        success,
        authority: AUTHORITY_ID,
        ...data
    });
}

export function createSkillExecutionAuthority(
    dependencies = {}
) {
    const {
        combatAuthority,
        battleAuthority,
        gameStateAuthority
    } = dependencies;

    let initialized = false;
    let started = false;

    function validateDependencies() {
        requireMethod(
            combatAuthority,
            "validateSkillUse",
            "COMBAT_AUTHORITY"
        );

        requireMethod(
            battleAuthority,
            "getState",
            "BATTLE_AUTHORITY"
        );

        requireMethod(
            battleAuthority,
            "getParticipant",
            "BATTLE_AUTHORITY"
        );

        requireMethod(
            battleAuthority,
            "updateParticipant",
            "BATTLE_AUTHORITY"
        );

        requireMethod(
            battleAuthority,
            "removeParticipant",
            "BATTLE_AUTHORITY"
        );

        requireMethod(
            battleAuthority,
            "addParticipant",
            "BATTLE_AUTHORITY"
        );

        requireMethod(
            gameStateAuthority,
            "getState",
            "GAME_STATE_AUTHORITY"
        );

        requireMethod(
            gameStateAuthority,
            "updatePlayer",
            "GAME_STATE_AUTHORITY"
        );

        requireMethod(
            gameStateAuthority,
            "updateDog",
            "GAME_STATE_AUTHORITY"
        );

        requireMethod(
            gameStateAuthority,
            "awardDogGp",
            "GAME_STATE_AUTHORITY"
        );
    }

    function requireReady() {
        if (!initialized || !started) {
            throw new Error(
                "[XANADU] Skill Execution Authority is not ready."
            );
        }
    }

    function getPersistentActor(actorId) {
        const state = gameStateAuthority.getState();

        if (actorId === "player") {
            if (!isObject(state.player)) {
                throw new Error(
                    "Persistent Player state is unavailable."
                );
            }

            return state.player;
        }

        if (actorId === "dog") {
            if (!isObject(state.dog)) {
                throw new Error(
                    "Persistent Dog state is unavailable."
                );
            }

            return state.dog;
        }

        return null;
    }

    function getPlayerDamageStatBonus(statKey) {
        const player = typeof gameStateAuthority.getPlayerState === "function" ? gameStateAuthority.getPlayerState() : getPersistentActor("player");
        const stats = player?.stats || {};
        const wit = Math.max(0, Number(stats.wit) || 0);
        const soul = Math.max(0, Number(stats.soul) || 0);
        const might = Math.max(0, Number(stats.might) || 0);
        switch (String(statKey || "").toLowerCase()) {
            case "wit":
            case "spell": return wit * 0.5;
            case "soul":
            case "discipline": return wit * 0.5 + might * 0.20;
            case "might":
            case "class": return might * 0.25;
            case "companion": return soul * 0.25;
            default: return 0;
        }
    }

    function getPlayerAilmentEvasionChance() {
        const player = typeof gameStateAuthority.getPlayerState === "function" ? gameStateAuthority.getPlayerState() : getPersistentActor("player");
        const humanity = Math.max(0, Number(player?.stats?.humanity) || 0);
        return Math.min(1, Math.floor(humanity / 5) * 0.03);
    }

    function getActorVitals(actorId, participant) {
        if (PERSISTENT_ACTORS.has(actorId)) {
            const actor = getPersistentActor(actorId);

            return {
                hp: actor.hp,
                maxHp: actor.maxHp,
                mp: actor.mp,
                maxMp: actor.maxMp,
                gp: actor.gp
            };
        }

        return {
            ...(participant.vitals ?? {})
        };
    }

    function updateActorVitals(
        actorId,
        participant,
        updates
    ) {
        if (actorId === "player") {
            gameStateAuthority.updatePlayer(updates);
        } else if (actorId === "dog") {
            gameStateAuthority.updateDog(updates);
        }

        const current = participant.vitals ?? {};

        battleAuthority.updateParticipant(actorId, {
            vitals: {
                ...current,
                ...updates
            }
        });
    }

    function validateBattle() {
        const state = battleAuthority.getState();

        if (!state || state.phase !== "active") {
            return {
                valid: false,
                reason: "battle_not_active"
            };
        }

        return {
            valid: true,
            state
        };
    }

    function validateActorSkill(actorId, skillId) {
        if (PERSISTENT_ACTORS.has(actorId)) {
            const access = combatAuthority.validateSkillUse(
                actorId,
                skillId
            );

            if (
                access === false ||
                (isObject(access) && access.valid === false)
            ) {
                return {
                    valid: false,
                    reason: access?.reason ?? "skill_not_available"
                };
            }

            return {
                valid: true,
                accessType: access?.accessType ?? null
            };
        }

        const participant =
            battleAuthority.getParticipant(actorId);

        const metadata = participant?.metadata;
        const hostileYoma = participant?.side === "enemy" &&
            isObject(metadata) &&
            typeof metadata.yomaId === "string";
        const charmYoma = participant?.side === "party" &&
            participant.category === "unit" &&
            isObject(metadata) &&
            typeof metadata.profileId === "string";

        if (!participant || (!hostileYoma && !charmYoma)) {
            return {
                valid: false,
                reason: "actor_not_an_eligible_yoma"
            };
        }

        const assignedSkills = Array.isArray(participant.abilities)
            ? participant.abilities.map(entry =>
                typeof entry === "string"
                    ? entry
                    : entry?.id
            ).filter(Boolean)
            : [];

        if (!assignedSkills.includes(skillId)) {
            return {
                valid: false,
                reason: "skill_not_assigned_to_hostile_yoma"
            };
        }

        return {
            valid: true,
            accessType: hostileYoma ? "hostile_yoma" : "charm_yoma"
        };
    }

    function validateActor(actorId) {
        const participant =
            battleAuthority.getParticipant(actorId);

        if (!participant) {
            return {
                valid: false,
                reason: "actor_not_in_battle"
            };
        }

        const vitals = getActorVitals(
            actorId,
            participant
        );

        if (!isFiniteNumber(vitals.hp) || vitals.hp <= 0) {
            return {
                valid: false,
                reason: "actor_unavailable"
            };
        }

        return {
            valid: true,
            participant,
            vitals
        };
    }

    function validateTarget(targetId, expectedSide) {
        if (
            typeof targetId !== "string" ||
            !targetId.trim()
        ) {
            return {
                valid: false,
                reason: "target_required"
            };
        }

        const target =
            battleAuthority.getParticipant(targetId);

        if (!target) {
            return {
                valid: false,
                reason: "target_not_found"
            };
        }

        if (target.side !== expectedSide) {
            return {
                valid: false,
                reason: "invalid_target_side"
            };
        }

        const hp = target.vitals?.hp;

        if (!isFiniteNumber(hp) || hp <= 0) {
            return {
                valid: false,
                reason: "target_unavailable"
            };
        }

        return {
            valid: true,
            participant: target
        };
    }

    function validateHpCost(vitals, rules) {
        const cost = rules.cost?.hp ?? 0;
        const minimumHP =
            rules.activationRequirement?.minimumHP ?? 1;

        if (cost <= 0) {
            return {
                valid: true,
                remainingHP: vitals.hp
            };
        }

        if (vitals.hp < minimumHP) {
            return {
                valid: false,
                reason: "minimum_hp_requirement_not_met"
            };
        }

        if (vitals.hp - cost < 1) {
            return {
                valid: false,
                reason: "insufficient_hp"
            };
        }

        return {
            valid: true,
            remainingHP: vitals.hp - cost
        };
    }

    function applyHpCost(
        actorId,
        participant,
        vitals,
        rules
    ) {
        const cost = rules.cost?.hp ?? 0;

        if (cost <= 0) return;

        const remainingHP = vitals.hp - cost;
        updateActorVitals(actorId, participant, { hp: remainingHP });
    }

    function resolveActorDamage(actorCheck, rules) {
        const actor = actorCheck.participant;
        let amount = rules.effect.amount;

        if (actor.side === "enemy" && isFiniteNumber(actorCheck.vitals.damage)) {
            amount = actorCheck.vitals.damage;
        } else if (
            actor.side === "party" &&
            actor.id !== "player" &&
            isFiniteNumber(actor.metadata?.baseDamage)
        ) {
            amount = actor.metadata.baseDamage;
        }

        if (
            actor.side === "party" &&
            actor.id !== "player" &&
            battleAuthority.getParticipants("party").some(participant =>
                participant.metadata?.profileId === "sad_flute"
            )
        ) {
            amount *= 2;
        }

        return amount;
    }

    function applyDamage(target, amount, sourceActorId = null) {
        const source = sourceActorId ? battleAuthority.getParticipant(sourceActorId) : null;
        const sourceConditions = Array.isArray(source?.conditions) ? source.conditions : [];
        if (source?.id === "player" && target.side === "enemy" &&
            sourceConditions.some(condition => condition.type === "spellbook_condition" && condition.conditionId === "confused") &&
            Math.random() < (Number(getSkillRules("confused")?.effect?.chance) || 0)) {
            const friendlyYoma = battleAuthority.getParticipants("party").filter(participant =>
                participant.id !== "player" && participant.vitals?.hp > 0 &&
                (participant.metadata?.yomaOrigin === true || participant.category === "unit" || participant.category === "companion") &&
                participant.vitals?.targetable !== false && participant.metadata?.targetable !== false
            );
            if (friendlyYoma.length > 0) {
                target = friendlyYoma[Math.floor(Math.random() * friendlyYoma.length)];
                console.info("[XANADU] Confused redirected a Player attack to a friendly Yōma.", target.id);
            }
        }
        const currentHP = target.vitals.hp;
        const targetConditions = Array.isArray(target.conditions) ? target.conditions : [];
        const empress = target.id === "player" && source?.side === "enemy" &&
            targetConditions.some(condition => condition.type === "chamber_empress" && Number(condition.remainingTurns) > 0);
        if (empress) {
            const alternate = battleAuthority.getParticipants("party").find(participant =>
                participant.id !== "player" && participant.vitals?.hp > 0 &&
                participant.vitals?.targetable !== false && participant.metadata?.targetable !== false
            );
            if (!alternate) return {
                targetId: target.id, damage: 0, baseDamage: amount,
                previousHP: currentHP, remainingHP: currentHP, ignored: true
            };
            return applyDamage(alternate, amount, sourceActorId);
        }
        if (target.id === "player") {
            const substitute = targetConditions.find(condition => condition.type === "substitute_active");
            const protector = substitute && battleAuthority.getParticipant(substitute.participantId);
            if (protector && protector.vitals?.hp > 0) {
                const redirected = applyDamage(protector, amount, sourceActorId);
                return {
                    ...redirected,
                    redirected: true,
                    protectedTargetId: "player",
                    targetId: protector.id
                };
            }
            if (substitute) {
                battleAuthority.updateParticipant("player", {
                    conditions: targetConditions.filter(condition => condition.type !== "substitute_active")
                });
            }
            const vigilance = targetConditions.find(condition =>
                condition.type === "vigilance" && Number(condition.remainingTurns) > 0
            );
            if (vigilance && Math.random() < Number(vigilance.chancePerHit ?? 0.50)) {
                return {
                    targetId: target.id, damage: 0, baseDamage: amount,
                    previousHP: currentHP, remainingHP: currentHP, dodged: true
                };
            }
        }
        let outgoingDamage = amount;
        const accessoryModifiers = typeof dependencies.getAccessoryInscriptionModifiers === "function"
            ? dependencies.getAccessoryInscriptionModifiers({ source, target }) || {}
            : {};
        outgoingDamage += Number(accessoryModifiers.outgoingDamageBonus) || 0;
        if (source?.side === "party" && source.id !== "player") {
            outgoingDamage += getPlayerDamageStatBonus("companion");
            const sadFluteActive = battleAuthority.getParticipants("party").some(participant =>
                participant.metadata?.profileId === "sad_flute"
            );
            if (sadFluteActive) outgoingDamage *= 2;
        }
        for (const condition of sourceConditions) {
            if (condition.type === "inspired" || condition.type === "embolden" || condition.type === "adrenaline") {
                outgoingDamage += Number(condition.damageBonus) || 0;
            }
            if (condition.type === "subsume_frenzy") outgoingDamage *= Number(condition.damageMultiplier) || 2;
        }
        if (source?.side === "party" && source.id !== "player" &&
            target.side === "enemy" && targetConditions.some(condition => condition.type === "mark")) {
            outgoingDamage += 1;
        }
        const currentRound = typeof dependencies.getCurrentRound === "function"
            ? Number(dependencies.getCurrentRound())
            : null;
        if (source?.side === "party" && source.id !== "player" &&
            typeof dependencies.isCompanionTurn === "function" && dependencies.isCompanionTurn() &&
            Number(source.metadata?.soulEtcherPrimeDamageBonusRound) === currentRound) {
            outgoingDamage += 1;
        }
        if (source?.id === "player" && sourceConditions.some(condition => condition.type === "spellbook_condition" && condition.conditionId === "frenzied")) outgoingDamage *= Number(getSkillRules("frenzied")?.effect?.outgoingDamageMultiplier) || 1;
        const shield = targetConditions.find(condition =>
            condition.type === "shield" && Number(condition.remainingTurns) > 0
        );
        const ironhide = targetConditions.find(condition =>
            condition.type === "ironhide" && Number(condition.remainingTurns) > 0
        );
        const guard = target.side === "party" && targetConditions.find(condition =>
            condition.type === "guard" && Number(condition.remainingTurns) > 0
        );
        const multiplier = shield && isFiniteNumber(shield.incomingDamageMultiplier)
            ? shield.incomingDamageMultiplier
            : 1;
        const chamberTower = targetConditions.find(condition =>
            condition.type === "chamber_tower" && Number(condition.remainingTurns) > 0
        );
        const spellbookStalwart = target.id === "player" && targetConditions.some(condition => condition.type === "spellbook_condition" && condition.conditionId === "stalwart");
        const spellbookFrenzied = target.id === "player" && targetConditions.some(condition => condition.type === "spellbook_condition" && condition.conditionId === "frenzied");
        const spellbookCurseWord = target.id === "player" && targetConditions.some(condition => condition.type === "spellbook_condition" && condition.conditionId === "curse_word");
        const flatReduction = (Number(shield?.incomingDamageReduction) || 0) +
            (Number(chamberTower?.incomingDamageReduction) || 0) +
            (Number(accessoryModifiers.incomingDamageReduction) || 0) +
            (spellbookStalwart ? Math.max(0, Number(getSkillRules("stalwart")?.effect?.amount) || 0) : 0);
        const spectreActive = battleAuthority.getParticipants("party").some(participant =>
            participant.metadata?.profileId === "spectre"
        );
        const damageAfterSpectre = spectreActive
            ? Math.max(0, outgoingDamage - 1)
            : outgoingDamage;
        const mitigatedDamage = Math.max(0, damageAfterSpectre - flatReduction) *
            multiplier * (ironhide?.incomingDamageMultiplier ?? 1) *
            (spellbookFrenzied ? Number(getSkillRules("frenzied")?.effect?.incomingDamageMultiplier) || 1 : 1) *
            (spellbookCurseWord ? Number(getSkillRules("curse_word")?.effect?.incomingDamageMultiplier) || 1 : 1);
        const playerMight = target.id === "player"
            ? Math.max(0, Number((typeof gameStateAuthority.getPlayerState === "function" ? gameStateAuthority.getPlayerState() : getPersistentActor("player"))?.stats?.might) || 0)
            : 0;
        const afterPlayerStatReduction = mitigatedDamage * (1 - Math.min(1, playerMight * 0.0001));
        const brace = target.id === "dog" ? targetConditions.find(condition => condition.type === "brace_active" && Number(condition.remainingTurns) > 0) : null;
        let appliedDamage = guard ? Math.min(guard.maxIncomingDamage || 1, afterPlayerStatReduction) : afterPlayerStatReduction;
        let remainingHP = Math.max(0, currentHP - appliedDamage);
        let enteredDogHibernation = target.id === "dog" && remainingHP <= 0;
        const actorUpdates = {
            hp: remainingHP,
            ...(enteredDogHibernation ? { hibernating: true, hibernationTurnsRemaining: 2 } : {})
        };
        if (PERSISTENT_ACTORS.has(target.id)) {
            updateActorVitals(target.id, target, actorUpdates);
        } else {
            battleAuthority.updateParticipant(target.id, { vitals: { ...target.vitals, hp: remainingHP } });
        }
        if (target.id === "dog") {
            const latestDog = battleAuthority.getParticipant("dog");
            if (latestDog) battleAuthority.updateParticipant("dog", {
                conditions: [
                    ...targetConditions.filter(condition => !["brace_active", "dog_hibernating"].includes(condition.type)),
                    ...(enteredDogHibernation
                        ? [{ type: "dog_hibernating", sourceId: "dog", remainingTurns: 2 }]
                        : brace ? [brace] : [])
                ]
            });
        }

        if (typeof dependencies.onDamage === "function" && appliedDamage > 0) {
            dependencies.onDamage({
                targetId: target.id,
                targetSide: target.side,
                damage: appliedDamage,
                remainingHP,
                sourceActorId
            });
        }

        return {
            targetId: target.id,
            damage: appliedDamage,
            baseDamage: amount,
            previousHP: currentHP,
            remainingHP
        };
    }

    function resolveGnash(actorId, targetId, options = {}) {
        const skillId = "gnash";
        const rules = getSkillRules(skillId);

        const actorCheck = validateActor(actorId);

        if (!actorCheck.valid) {
            return createResult(false, actorCheck);
        }

        const targetCheck = validateTarget(
            targetId,
            actorCheck.participant.side === "party"
                ? "enemy"
                : "party"
        );

        if (!targetCheck.valid) {
            return createResult(false, targetCheck);
        }

        if (options.freeHpCost !== true) {
            const costCheck = validateHpCost(actorCheck.vitals, rules);
            if (!costCheck.valid) return createResult(false, costCheck);
            applyHpCost(actorId, actorCheck.participant, actorCheck.vitals, rules);
        }

        const skillDamage = resolveActorDamage(actorCheck, rules);
        const damage = applyDamage(
            targetCheck.participant,
            skillDamage,
            actorId
        );

        return createResult(true, {
            skillId,
            actorId,
            targets: [damage],
            cost: {
                hp: options.freeHpCost === true ? 0 : rules.cost.hp
            }
        });
    }

    function resolveSwipe(actorId, options = {}) {
        const skillId = "swipe";
        const rules = getSkillRules(skillId);

        const actorCheck = validateActor(actorId);

        if (!actorCheck.valid) {
            return createResult(false, actorCheck);
        }

        const opposingSide =
            actorCheck.participant.side === "party"
                ? "enemy"
                : "party";

        const targets = battleAuthority
            .getParticipants(opposingSide)
            .filter(target =>
                isFiniteNumber(target.vitals?.hp) &&
                target.vitals.hp > 0
            );

        if (targets.length === 0) {
            return createResult(false, {
                reason: "no_valid_targets"
            });
        }

        if (options.freeHpCost !== true) {
            const costCheck = validateHpCost(actorCheck.vitals, rules);
            if (!costCheck.valid) return createResult(false, costCheck);
            applyHpCost(actorId, actorCheck.participant, actorCheck.vitals, rules);
        }

        const skillDamage = actorCheck.participant.side === "enemy" &&
            isFiniteNumber(actorCheck.vitals.damage)
                ? actorCheck.vitals.damage
                : rules.effect.amount;
        const damageResults = targets.map(target =>
            applyDamage(
                target,
                skillDamage,
                actorId
            )
        );

        return createResult(true, {
            skillId,
            actorId,
            targets: damageResults,
            cost: {
                hp: options.freeHpCost === true ? 0 : rules.cost.hp
            }
        });
    }

    function resolvePester(actorId) {
        const skillId = "pester";
        const rules = getSkillRules(skillId);
        const actorCheck = validateActor(actorId);
        if (!actorCheck.valid) return createResult(false, actorCheck);
        const costCheck = validateHpCost(actorCheck.vitals, rules);
        if (!costCheck.valid) return createResult(false, costCheck);
        applyHpCost(actorId, actorCheck.participant, actorCheck.vitals, rules);
        return createResult(true, {
            skillId,
            actorId,
            additionalDogActions: rules.effect.additionalDogActions,
            cost: { hp: rules.cost.hp }
        });
    }
    function validateMpCost(vitals, rules) {
        const cost = Number(rules.cost?.mp) || 0;
        // Hostile Yōma currently have no persistent MP pool in their roster data.
        // Enforce and deduct MP when the participant actually tracks it.
        if (!Number.isFinite(vitals.mp)) return { valid: true, untracked: true };
        return vitals.mp >= cost
            ? { valid: true }
            : { valid: false, reason: "insufficient_mp" };
    }

    function applyMpCost(actorId, actor, vitals, rules) {
        const cost = Number(rules.cost?.mp) || 0;
        if (!cost || !Number.isFinite(vitals.mp)) return;
        const updated = { mp: Number(vitals.mp) - cost };
        if (actorId === "player") gameStateAuthority.updatePlayer(updated);
        battleAuthority.updateParticipant(actorId, {
            vitals: { ...vitals, ...updated }
        });
    }

    function resolveSnipe(actorId, targetId) {
        const skillId = "snipe";
        const rules = getSkillRules(skillId);
        const actorCheck = validateActor(actorId);
        if (!actorCheck.valid) return createResult(false, actorCheck);
        const targetCheck = validateTarget(
            targetId,
            actorCheck.participant.side === "party" ? "enemy" : "party"
        );
        if (!targetCheck.valid) return createResult(false, targetCheck);
        const hpCheck = validateHpCost(actorCheck.vitals, rules);
        if (!hpCheck.valid) return createResult(false, hpCheck);
        const mpCheck = validateMpCost(actorCheck.vitals, rules);
        if (!mpCheck.valid) return createResult(false, mpCheck);

        applyHpCost(actorId, actorCheck.participant, actorCheck.vitals, rules);
        applyMpCost(actorId, actorCheck.participant, actorCheck.vitals, rules);
        const target = targetCheck.participant;
        const amount = Math.max(1, Math.ceil(target.vitals.hp * rules.effect.amount));
        const damage = applyDamage(target, amount, actorId);
        return createResult(true, {
            skillId, actorId, targets: [damage],
            cost: { hp: rules.cost.hp, mp: rules.cost.mp },
            turnSacrificed: true
        });
    }

    function resolveNeedleRain(actorId) {
        const skillId = "needle_rain";
        const rules = getSkillRules(skillId);
        const actorCheck = validateActor(actorId);
        if (!actorCheck.valid) return createResult(false, actorCheck);
        const mpCheck = validateMpCost(actorCheck.vitals, rules);
        if (!mpCheck.valid) return createResult(false, mpCheck);
        const opposingSide = actorCheck.participant.side === "party" ? "enemy" : "party";
        const targets = battleAuthority.getParticipants(opposingSide).filter(target =>
            Number(target.vitals?.hp) > 0 && target.vitals?.targetable !== false &&
            target.metadata?.targetable !== false
        );
        if (!targets.length) return createResult(false, { reason: "no_valid_targets" });
        applyMpCost(actorId, actorCheck.participant, actorCheck.vitals, rules);

        const hits = [];
        for (let index = 0; index < rules.effect.hitEvents; index += 1) {
            const target = targets[Math.floor(Math.random() * targets.length)];
            const reflex = (target.conditions || []).find(condition =>
                condition.type === "reflex" && Number(condition.remainingTurns) > 0
            );
            if (reflex) {
                const actor = battleAuthority.getParticipant(actorId);
                if (actor && actor.vitals.hp > 0) {
                    const counter = applyDamage(actor, rules.effect.damagePerSuccessfulHit, target.id);
                    hits.push({ ...counter, reflected: true });
                }
                continue;
            }
            if (Math.random() < 0.5) {
                hits.push({ targetId: target.id, damage: 0, missed: true, remainingHP: target.vitals.hp });
                continue;
            }
            const current = battleAuthority.getParticipant(target.id);
            if (!current || current.vitals.hp <= 0) continue;
            hits.push(applyDamage(current, rules.effect.damagePerSuccessfulHit, actorId));
        }
        return createResult(true, {
            skillId, actorId, targets: hits,
            successfulHits: hits.filter(hit => hit.damage > 0).length,
            cost: { mp: rules.cost.mp }
        });
    }

    function resolveRoar(actorId) {
        const skillId = "roar";
        const rules = getSkillRules(skillId);
        const actorCheck = validateActor(actorId);
        if (!actorCheck.valid) return createResult(false, actorCheck);
        const hpCheck = validateHpCost(actorCheck.vitals, rules);
        if (!hpCheck.valid) return createResult(false, hpCheck);
        applyHpCost(actorId, actorCheck.participant, actorCheck.vitals, rules);
        const opposingSide = actorCheck.participant.side === "party" ? "enemy" : "party";
        const targets = battleAuthority.getParticipants(opposingSide).filter(target =>
            target.vitals?.hp > 0
        );
        const successful = Math.random() < rules.effect.chance;
        const targetResults = [];
        if (successful) {
            for (const target of targets) {
                const evasionChance = target.id === "player" ? getPlayerAilmentEvasionChance() : 0;
                if (evasionChance > 0 && Math.random() < evasionChance) {
                    targetResults.push({ targetId: target.id, damage: 0, remainingHP: target.vitals.hp, ailmentEvaded: true, evasionChance });
                    continue;
                }
                const conditions = [...(target.conditions || []).filter(condition => condition.type !== "roar_stagger"), {
                    type: "roar_stagger", sourceId: actorId, remainingTurns: rules.effect.durationTurns + 1
                }];
                battleAuthority.updateParticipant(target.id, { conditions });
                targetResults.push({ targetId: target.id, damage: 0, remainingHP: target.vitals.hp });
            }
        } else {
            targetResults.push(...targets.map(target => ({ targetId: target.id, damage: 0, remainingHP: target.vitals.hp })));
        }
        return createResult(true, {
            skillId, actorId, outcome: successful ? "success" : "miss",
            targets: targetResults, chance: rules.effect.chance,
            cost: { hp: rules.cost.hp }
        });
    }

    function resolveReflex(actorId) {
        const skillId = "reflex";
        const rules = getSkillRules(skillId);
        const actorCheck = validateActor(actorId);
        if (!actorCheck.valid) return createResult(false, actorCheck);
        const hpCheck = validateHpCost(actorCheck.vitals, rules);
        if (!hpCheck.valid) return createResult(false, hpCheck);
        applyHpCost(actorId, actorCheck.participant, actorCheck.vitals, rules);
        const actor = battleAuthority.getParticipant(actorId);
        const conditions = [...(actor.conditions || []).filter(condition => condition.type !== "reflex"),
            { type: "reflex", remainingTurns: rules.effect.durationTurns }];
        battleAuthority.updateParticipant(actorId, { conditions });
        return createResult(true, {
            skillId, actorId, durationTurns: rules.effect.durationTurns,
            cost: { hp: rules.cost.hp }
        });
    }

    function resolveEnemyShield(actorId) {
        const skillId = "shield";
        const rules = getSkillRules(skillId);
        const actorCheck = validateActor(actorId);
        if (!actorCheck.valid) return createResult(false, actorCheck);
        const actor = actorCheck.participant;
        const conditions = [...(actor.conditions || []).filter(condition => condition.type !== "shield"),
            {
                type: "shield",
                incomingDamageMultiplier: rules.effect.incomingDamageMultiplier,
                recoveryPerTurn: rules.effect.recoveryPerTurn.hp,
                remainingTurns: rules.effect.durationTurns
            }];
        battleAuthority.updateParticipant(actorId, { conditions });
        return createResult(true, {
            skillId, actorId, durationTurns: rules.effect.durationTurns,
            incomingDamageMultiplier: rules.effect.incomingDamageMultiplier
        });
    }

    let splitSequence = 0;

    function resolveSplit(actorId) {
        const skillId = "split";
        const rules = getSkillRules(skillId);
        const actorCheck = validateActor(actorId);
        if (!actorCheck.valid) return createResult(false, actorCheck);

        const actor = actorCheck.participant;
        if (actor.side !== "enemy") {
            return createResult(false, { reason: "split_requires_hostile_yoma" });
        }

        const existingClone = battleAuthority.getParticipants("enemy").some(participant =>
            participant.metadata?.splitSourceId === actorId &&
            participant.vitals?.hp > 0
        );
        if (existingClone) {
            return createResult(false, { reason: "split_clone_already_active" });
        }

        const costCheck = validateHpCost(actorCheck.vitals, rules);
        if (!costCheck.valid) return createResult(false, costCheck);

        const currentVitals = actorCheck.vitals;
        const cloneMaxHp = Math.max(1, currentVitals.maxHp * rules.effect.statRatio);
        const cloneHp = Math.max(1, currentVitals.hp * rules.effect.statRatio);
        const cloneId = `${actorId}:split:${++splitSequence}`;

        applyHpCost(actorId, actor, currentVitals, rules);

        const clone = battleAuthority.addParticipant({
            ...actor,
            id: cloneId,
            name: `${actor.name} (Split)`,
            vitals: {
                ...actor.vitals,
                hp: cloneHp,
                maxHp: cloneMaxHp,
                damage: isFiniteNumber(actor.vitals?.damage)
                    ? actor.vitals.damage * rules.effect.damageRatio
                    : actor.vitals?.damage
            },
            conditions: [],
            metadata: {
                ...(actor.metadata ?? {}),
                splitSourceId: actorId,
                splitRemainingTurns: rules.effect.durationTurns
            }
        });

        return createResult(true, {
            skillId,
            actorId,
            cloneId: clone.id,
            cloneName: clone.name,
            cloneHP: clone.vitals.hp,
            cloneMaxHP: clone.vitals.maxHp,
            cloneDamage: clone.vitals.damage,
            durationTurns: rules.effect.durationTurns,
            cost: { hp: rules.cost.hp }
        });
    }

    function resolveDevour(actorId, targetId) {
        const skillId = "devour";
        const rules = getSkillRules(skillId);

        const actorCheck = validateActor(actorId);

        if (!actorCheck.valid) {
            return createResult(false, actorCheck);
        }

        const targetCheck = validateTarget(
            targetId,
            actorCheck.participant.side === "party"
                ? "enemy"
                : "party"
        );

        if (!targetCheck.valid) {
            return createResult(false, targetCheck);
        }

        const costCheck = validateHpCost(
            actorCheck.vitals,
            rules
        );

        if (!costCheck.valid) {
            return createResult(false, costCheck);
        }

        const target = targetCheck.participant;
        const targetHP = target.vitals.hp;
        const targetMaxHP = target.vitals.maxHp;

        if (
            !isFiniteNumber(targetMaxHP) ||
            targetMaxHP <= 0
        ) {
            return createResult(false, {
                reason: "target_max_hp_unavailable"
            });
        }

        const targetPercent =
            (targetHP / targetMaxHP) * 100;

        applyHpCost(
            actorId,
            actorCheck.participant,
            actorCheck.vitals,
            rules
        );

        const success =
            targetPercent <=
            rules.condition.targetHPPercentAtOrBelow;

        if (!success) {
            const currentActor =
                getPersistentActor(actorId);

            if (
                actorId === "dog" &&
                currentActor
            ) {
                gameStateAuthority.updateDog({
                    gp: 0
                });
            } else if (
                actorId !== "player" &&
                actorId !== "dog" &&
                isFiniteNumber(actorCheck.vitals.gp)
            ) {
                battleAuthority.updateParticipant(actorId, {
                    vitals: {
                        ...actorCheck.participant.vitals,
                        hp: costCheck.remainingHP,
                        gp: 0
                    }
                });
            }

            return createResult(true, {
                skillId,
                actorId,
                outcome: "failed",
                targetId,
                targetHPPercent: targetPercent,
                gpLost: actorCheck.vitals.gp ?? 0,
                cost: {
                    hp: rules.cost.hp
                }
            });
        }

        battleAuthority.removeParticipant(targetId);

        const currentActor =
            getPersistentActor(actorId);

        if (actorId === "dog" && currentActor) {
            gameStateAuthority.awardDogGp(
                rules.effect.reward.gp
            );
        } else if (
            actorId !== "player" &&
            actorId !== "dog" &&
            isFiniteNumber(actorCheck.vitals.gp)
        ) {
            const updatedParticipant =
                battleAuthority.getParticipant(actorId);

            if (updatedParticipant) {
                battleAuthority.updateParticipant(actorId, {
                    vitals: {
                        ...updatedParticipant.vitals,
                        gp: actorCheck.vitals.gp +
                            rules.effect.reward.gp
                    }
                });
            }
        }

        return createResult(true, {
            skillId,
            actorId,
            outcome: "success",
            targetId,
            targetHPPercent: targetPercent,
            reward: {
                gp: rules.effect.reward.gp
            },
            cost: {
                hp: rules.cost.hp
            }
        });
    }

    function resolveSubsume(actorId, targetId) {
        if (actorId !== "dog") {
            return createResult(false, { reason: "subsume_is_dog_exclusive" });
        }
        const actorCheck = validateActor(actorId);
        if (!actorCheck.valid) return createResult(false, actorCheck);
        const targetCheck = validateTarget(targetId, "enemy");
        if (!targetCheck.valid) return createResult(false, targetCheck);

        const actor = actorCheck.participant;
        if ((actor.conditions || []).some(condition => condition.type === "subsume_active")) {
            return createResult(false, { reason: "dog_is_already_subsuming" });
        }

        const target = targetCheck.participant;
        battleAuthority.updateParticipant(target.id, {
            conditions: [...(target.conditions || []).filter(condition => condition.type !== "subsume_latched"),
                { type: "subsume_latched", sourceId: "dog", remainingTurns: 2 }]
        });
        battleAuthority.updateParticipant(actorId, {
            vitals: { ...actor.vitals, targetable: false },
            conditions: [...(actor.conditions || []).filter(condition => condition.type !== "subsume_active"),
                { type: "subsume_active", sourceId: "dog", targetId: target.id, remainingTurns: 2 }]
        });

        return createResult(true, {
            skillId: "subsume",
            actorId,
            targetId: target.id,
            durationTurns: 2,
            damagePerTurn: 1,
            dogUntargetable: true,
            dogCannotAct: true
        });
    }

    function executeSkill(input = {}) {
        requireReady();

        if (!isObject(input)) {
            throw new TypeError(
                "Skill execution input must be an object."
            );
        }

        const { actorId, skillId, targetId = null, freeHpCost = false } = input;

        if (
            typeof actorId !== "string" ||
            !actorId.trim()
        ) {
            return createResult(false, {
                reason: "actor_id_required"
            });
        }

        if (
            typeof skillId !== "string" ||
            !skillId.trim()
        ) {
            return createResult(false, {
                reason: "skill_id_required"
            });
        }

        const battleCheck = validateBattle();

        if (!battleCheck.valid) {
            return createResult(false, battleCheck);
        }

        const skill = getSkill(skillId);
        const rules = getSkillRules(skillId);

        if (!skill || !rules) {
            return createResult(false, {
                reason: "skill_definition_not_found"
            });
        }

        if (!EXECUTABLE_SKILLS.has(skillId)) {
            return createResult(false, {
                reason: "skill_execution_not_implemented",
                skillId
            });
        }

        const accessCheck = validateActorSkill(
            actorId,
            skillId
        );

        if (!accessCheck.valid) {
            return createResult(false, accessCheck);
        }

        switch (skillId) {
            case "gnash":
                return resolveGnash(actorId, targetId, { freeHpCost: freeHpCost === true && actorId === "dog" });

            case "swipe":
                return resolveSwipe(actorId, { freeHpCost: freeHpCost === true && actorId === "dog" });

            case "devour":
                return resolveDevour(
                    actorId,
                    targetId
                );

            case "pester":
                return resolvePester(actorId);

            case "split":
                return resolveSplit(actorId);

            case "snipe":
                return resolveSnipe(actorId, targetId);

            case "needle_rain":
                return resolveNeedleRain(actorId);

            case "subsume":
                return resolveSubsume(actorId, targetId);

            case "roar":
                return resolveRoar(actorId);

            case "reflex":
                return resolveReflex(actorId);

            case "shield":
                return resolveEnemyShield(actorId);

            default:
                return createResult(false, {
                    reason: "skill_execution_not_implemented"
                });
        }
    }

    async function initialize() {
        if (initialized) {
            return getStatus();
        }

        validateDependencies();

        initialized = true;

        return getStatus();
    }

    async function start() {
        if (!initialized) {
            throw new Error(
                "Skill Execution Authority must be initialized first."
            );
        }

        started = true;

        return getStatus();
    }

    async function shutdown() {
        initialized = false;
        started = false;
    }

    function getStatus() {
        return {
            id: AUTHORITY_ID,
            version: AUTHORITY_VERSION,
            initialized,
            started,
            ready: initialized && started,
            executableSkills: [...EXECUTABLE_SKILLS]
        };
    }

    return Object.freeze({
        id: AUTHORITY_ID,
        version: AUTHORITY_VERSION,

        initialize,
        start,
        shutdown,

        executeSkill,
        getStatus
    });
}

export default createSkillExecutionAuthority;
