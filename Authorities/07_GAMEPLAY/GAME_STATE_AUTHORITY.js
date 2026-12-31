
"use strict";

import {
    getAllCharmProfiles,
    getCharmProfile
} from "./COMBAT/Companions/Charms/CHARM_YOMA_PROFILE.js";

import { getSkillRules } from "./COMBAT/SKILL_LEDGER.js";

import {
    getSkill,
    getAllSkills,
    getAllSpellbooks,
    getAllSpellbookConditions,
    getSpellbooksForSpell,
    getSpellbook,
    SKILL_CATEGORIES
} from "./COMBAT/SKILL_POOL.js";

/* =========================================================
   XANADU
   GAME STATE AUTHORITY

   Authority: 07_GAMEPLAY
   File: GAME_STATE_AUTHORITY.js

   Version: 1.5.16

   Responsibilities:
   - Own persistent runtime gameplay state.
   - Maintain Player, Dog, and Hunter Hound gameplay state.
   - Maintain inventory, equipment, abilities,
     conditions, and session records.
   - Provide validated state updates.
   - Notify subscribed authorities of changes.

   Does not:
   - Own world position or movement.
   - Own rendering or interface presentation.
   - Invent combat, spell, or item effects.
   ========================================================= */

const AUTHORITY_ID = "GAME_STATE";
const AUTHORITY_VERSION = "1.5.17";

const DOG_GP_CAPS = Object.freeze([
    3, 6, 12, 24, 48, 96, 192, 384,
    768, 1536, 3072, 6144, 12288, 24576, 49152
]);

const DOG_MAX_FORM = DOG_GP_CAPS.length;

const ACCESSORY_SLOT_RULES = Object.freeze({
    head_face: Object.freeze({ label: "Head / Face", baseStatBonus: 4, rarityBonus: 1 }),
    ring: Object.freeze({ label: "Ring", baseStatBonus: 1, rarityBonus: 1 }),
    earring: Object.freeze({ label: "Earring", baseStatBonus: 2, rarityBonus: 1 }),
    brooch: Object.freeze({ label: "Brooch", baseStatBonus: 2, rarityBonus: 1, maxHpBonus: 1 }),
    amulet: Object.freeze({ label: "Amulet", baseStatBonus: 3, rarityBonus: 1 })
});

function getDogGpCap(form) {
    if (!Number.isInteger(form) || form < 0 || form > DOG_MAX_FORM) {
        throw new RangeError("[XANADU] Dog form is outside the evolution range.");
    }

    return form === DOG_MAX_FORM
        ? null
        : DOG_GP_CAPS[form];
}

/* =========================================================
   INITIAL STATE
   ========================================================= */

const INITIAL_STATE = {
    player: {
        name: "Dosa",
        class: "dosa",
        dosaBalance: { light: 0, dark: 0 },
        hp: 11,
        maxHp: 11,
        mp: 5.1,
        maxMp: 5.1,
        level: 1,
        experience: 0,
        stats: {
            wit: 1,
            soul: 1,
            humanity: 1,
            might: 1
        },
        gold: 0,
        kills: 0,
        hound: { hp: 12, maxHp: 12, mp: 8, maxMp: 8, gp: 0, humanForm: false }
    },

    dog: {
        name: "Dog",
        hp: 8,
        maxHp: 8,
        mp: 5,
        maxMp: 5,
        gp: 0,
        form: 0,
        present: true,
        hibernating: false,
        hibernationTurnsRemaining: 0,
        abilities: [],
        spellbookConditionSlot: null,
        acquiredSkills: [],
        spellbookSkills: [],
        pendingSpellbookLearnings: []
    },

    conditions: [],

    equipment: [],

    inventory: [],

    abilities: [],

    merchant: {
        inventory: []
    },

    session: {
        steps: 0,
        enemiesKilled: 0,
        skillsUsed: 0,
        spellsLearned: 0,
        spellsCast: 0,
        chestsOpened: 0,
        lootAcquired: []
    },

    log: [
        {
            text: "You enter the tower.",
            type: "system",
            time: Date.now()
        }
    ]
};

/* =========================================================
   INTERNAL STATE
   ========================================================= */

let data = cloneData(INITIAL_STATE);

const subscribers = new Set();

const state = {
    status: "uninitialized",
    error: null,
    revision: 0
};

/* =========================================================
   DATA UTILITIES
   ========================================================= */

function cloneData(value) {
    if (Array.isArray(value)) {
        return value.map(cloneData);
    }

    if (value && typeof value === "object") {
        const result = {};

        for (const [key, item] of Object.entries(value)) {
            result[key] = cloneData(item);
        }

        return result;
    }

    return value;
}

function isPlainObject(value) {
    return (
        value !== null &&
        typeof value === "object" &&
        !Array.isArray(value)
    );
}

function mergeObject(target, source) {
    for (const [key, value] of Object.entries(source)) {
        if (
            isPlainObject(value) &&
            isPlainObject(target[key])
        ) {
            mergeObject(target[key], value);
        } else {
            target[key] = cloneData(value);
        }
    }

    return target;
}

function assertObject(value, label) {
    if (!isPlainObject(value)) {
        throw new TypeError(
            `[XANADU] ${label} must be an object.`
        );
    }
}

function assertNonNegativeNumber(value, label) {
    if (
        typeof value !== "number" ||
        !Number.isFinite(value) ||
        value < 0
    ) {
        throw new TypeError(
            `[XANADU] ${label} must be a non-negative number.`
        );
    }
}

function validateVitals(section, label, effectiveMaxHp = section.maxHp) {
    assertNonNegativeNumber(section.hp, label + " HP");
    assertNonNegativeNumber(section.maxHp, label + " maximum HP");
    if (section.hp > effectiveMaxHp) {
        throw new RangeError("[XANADU] " + label + " HP cannot exceed maximum HP.");
    }
}

function validatePlayer(player, equipment = data.equipment) {
    const accessoryBonuses = getEquippedAccessoryBonuses(equipment);
    const effectiveMaxHp = player.maxHp + accessoryBonuses.maxHp + accessoryBonuses.stats.soul;
    const effectiveMaxMp = player.maxMp + accessoryBonuses.maxMp +
        (Math.floor((player.stats.wit + accessoryBonuses.stats.wit) / 2) - Math.floor(player.stats.wit / 2)) +
        accessoryBonuses.stats.soul * 0.1;
    validateVitals(player, "Player", effectiveMaxHp);
    assertNonNegativeNumber(player.mp, "Player MP");
    assertNonNegativeNumber(player.maxMp, "Player maximum MP");
    if (player.mp > effectiveMaxMp) {
        throw new RangeError("[XANADU] Player MP cannot exceed maximum MP.");
    }

    assertNonNegativeNumber(player.level, "Player level");
    assertObject(player.stats, "Player stats");
    for (const key of ["wit", "soul", "humanity", "might"]) {
        assertNonNegativeNumber(player.stats[key], `Player ${key.toUpperCase()}`);
    }
    assertNonNegativeNumber(player.experience, "Player experience");
    assertNonNegativeNumber(player.gold, "Player gold");
    assertNonNegativeNumber(player.kills, "Player kills");
    if (player.dosaBalance !== undefined) {
        assertObject(player.dosaBalance, "Dosa balance");
        assertNonNegativeNumber(player.dosaBalance.light ?? 0, "Dosa Light balance");
        assertNonNegativeNumber(player.dosaBalance.dark ?? 0, "Dosa Dark balance");
    }
    assertObject(player.hound, "Hunter Hound state");
    validateVitals(player.hound, "Hunter Hound");
    assertNonNegativeNumber(player.hound.mp, "Hound MP");
    assertNonNegativeNumber(player.hound.maxMp, "Hound maximum MP");
    assertNonNegativeNumber(player.hound.gp, "Hound GP");
    if (player.hound.mp > player.hound.maxMp) throw new RangeError("[XANADU] Hound MP cannot exceed maximum MP.");
    if (player.hound.gp !== 0) throw new RangeError("[XANADU] Hunter Hound GP is fixed at 0.");
    if (player.hound.humanForm !== undefined && typeof player.hound.humanForm !== "boolean") {
        throw new TypeError("[XANADU] Hunter Hound humanForm must be a boolean.");
    }
}

function validateDog(dog) {
    validateVitals(dog, "Dog");

    assertNonNegativeNumber(dog.mp, "Dog MP");
    assertNonNegativeNumber(dog.maxMp, "Dog maximum MP");
    if (dog.mp > dog.maxMp) {
        throw new RangeError("[XANADU] Dog MP cannot exceed maximum MP.");
    }

    assertNonNegativeNumber(dog.gp, "Dog GP");

    if (
        !Number.isInteger(dog.form) ||
        dog.form < 0 ||
        dog.form > DOG_MAX_FORM
    ) {
        throw new RangeError(
            "[XANADU] Dog form must be an integer from 0 through 15."
        );
    }

    const gpCap = getDogGpCap(dog.form);

    if (gpCap === null ? dog.gp !== 0 : dog.gp >= gpCap) {
        throw new RangeError(
            "[XANADU] Dog GP cannot exceed the current form's evolution cap."
        );
    }

    if (typeof dog.present !== "boolean") {
        throw new TypeError(
            "[XANADU] Dog presence must be boolean."
        );
    }
    if (dog.hibernating !== undefined && typeof dog.hibernating !== "boolean") throw new TypeError("[XANADU] Dog hibernating state must be boolean.");
}

function validateState(next) {
    assertObject(next, "Gameplay state");

    assertObject(next.player, "Player state");
    assertObject(next.dog, "Dog state");
    assertObject(next.session, "Session state");
    assertObject(next.merchant, "Merchant state");

    validatePlayer(next.player, next.equipment);
    validateDog(next.dog);
    if (next.session.lootAcquired !== undefined && !Array.isArray(next.session.lootAcquired)) {
        throw new TypeError("[XANADU] Session loot history must be an array.");
    }

    for (const key of [
        "steps",
        "enemiesKilled",
        "skillsUsed",
        "spellsLearned",
        "spellsCast",
        "chestsOpened"
    ]) {
        assertNonNegativeNumber(
            next.session[key],
            `Session ${key}`
        );
    }

    for (const key of [
        "conditions",
        "equipment",
        "inventory",
        "abilities",
        "log"
    ]) {
        if (!Array.isArray(next[key])) {
            throw new TypeError(
                `[XANADU] ${key} must be an array.`
            );
        }
    }

    if (!Array.isArray(next.merchant.inventory)) {
        throw new TypeError(
            "[XANADU] Merchant inventory must be an array."
        );
    }
}

/* =========================================================
   NOTIFICATIONS
   ========================================================= */

function notifySubscribers(operation = {}) {
    const snapshot = getState();

    for (const subscriber of subscribers) {
        try {
            subscriber(snapshot, state.revision, operation);
        } catch (error) {
            console.error(
                "[XANADU] Gameplay state subscriber failed:",
                error
            );
        }
    }
}

function commit(nextData, operation = {}) {
    if (nextData.player && typeof nextData.player === "object") {
        delete nextData.player.subclass;
        delete nextData.player.subclassId;
    }
    validateState(nextData);

    data = nextData;
    state.revision++;

    notifySubscribers(operation);

    return getState();
}

/* =========================================================
   STATE ACCESS
   ========================================================= */

function getState() {
    return cloneData(data);
}

function getRevision() {
    return state.revision;
}

function getEquippedAccessoryBonuses(equipment = data.equipment) {
    const totals = { stats: { wit: 0, soul: 0, humanity: 0, might: 0 }, maxHp: 0, maxMp: 0 };
    for (const item of equipment || []) {
        if (!isPlainObject(item) || String(item.category || item.type || item.itemType || "").toUpperCase() !== "ACCESSORY") continue;
        const stat = String(item.stat || "").toLowerCase();
        if (Object.prototype.hasOwnProperty.call(totals.stats, stat)) totals.stats[stat] += Number(item.statBonus) || 0;
        totals.maxHp += Number(item.maxHpBonus) || 0;
        totals.maxMp += Number(item.maxMpBonus) || 0;
    }
    return totals;
}

function getPlayerState() {
    const player = cloneData(data.player);
    player.dosaBalance = {
        light: Math.max(0, Number(player.dosaBalance?.light) || 0),
        dark: Math.max(0, Number(player.dosaBalance?.dark) || 0)
    };
    const baseWit = Number(player.stats.wit) || 0;
    const bonuses = getEquippedAccessoryBonuses();
    for (const stat of Object.keys(bonuses.stats)) player.stats[stat] += bonuses.stats[stat];
    player.maxHp += bonuses.maxHp + bonuses.stats.soul;
    player.maxMp += bonuses.maxMp +
        (Math.floor(player.stats.wit / 2) - Math.floor(baseWit / 2)) +
        bonuses.stats.soul * 0.1;
    player.hp = Math.min(player.hp, player.maxHp);
    player.mp = Math.min(player.mp, player.maxMp);
    return player;
}

function getDogState() {
    return cloneData(data.dog);
}

function getInventory() {
    return cloneData(data.inventory);
}

const KEY_DEFINITIONS = Object.freeze({
    rusty: Object.freeze({ name: "Rusty Key", doorClass: "single" }),
    silver: Object.freeze({ name: "Silver Key", doorClass: "double" }),
    boss: Object.freeze({ name: "Boss Key", doorClass: "grand" })
});

function getInventoryKeyType(item) {
    if (!isPlainObject(item)) return null;
    const declaredType = String(item.keyType || "").toLowerCase().replace(/[^a-z]/g, "");
    const itemName = String(item.name || "").toLowerCase().replace(/[^a-z]/g, "");
    for (const [keyType, definition] of Object.entries(KEY_DEFINITIONS)) {
        const normalizedName = definition.name.toLowerCase().replace(/[^a-z]/g, "");
        if (declaredType === keyType || declaredType === keyType + "key" || itemName === normalizedName) {
            return keyType;
        }
    }
    return null;
}

function getKeyCount() {
    return data.inventory.filter(item => getInventoryKeyType(item) !== null).length;
}

function hasKey(keyType) {
    if (!Object.prototype.hasOwnProperty.call(KEY_DEFINITIONS, keyType)) return false;
    return data.inventory.some(item => getInventoryKeyType(item) === keyType);
}

function addKeyToInventory(keyType) {
    const definition = KEY_DEFINITIONS[keyType];
    if (!definition) throw new Error("[XANADU] Unknown dungeon key type.");
    const item = {
        id: "key-" + keyType + "-" + Date.now() + "-" + Math.floor(Math.random() * 1000000),
        category: "KEY", type: "KEY", itemType: "KEY", keyType,
        name: definition.name,
        description: "Opens " + definition.doorClass + " locked doors.",
        details: ["Fits " + definition.doorClass + " locked doors."]
    };
    const next = cloneData(data);
    next.inventory.push(item);
    recordSessionLoot(next, item, "enemy-drop");
    commit(next);
    return Object.freeze({ item: cloneData(item), keyCount: getKeyCount() });
}

function getSpellbookInventory() {
    return cloneData(data.inventory.filter(item =>
        isPlainObject(item) &&
        String(item.category || item.type || item.itemType || "").toUpperCase() === "SPELLBOOK" &&
        typeof item.spellbookId === "string"
    ));
}

function getSpellbookConditionCatalog() {
    return cloneData(getAllSpellbookConditions());
}

function getEquipment() {
    return cloneData(data.equipment);
}

function getAbilities() {
    return cloneData(data.abilities);
}

function getConditions() {
    return cloneData(data.conditions);
}

function getSession() {
    return cloneData(data.session);
}

function getMerchantInventory() {
    return cloneData(data.merchant.inventory);
}

/* =========================================================
   STATE UPDATES
   ========================================================= */

function clampPlayerVitalsToEffectiveMaxima(next) {
    const bonuses = getEquippedAccessoryBonuses(next.equipment);
    const baseWit = Number(next.player.stats.wit) || 0;
    const effectiveMaxHp = next.player.maxHp + bonuses.maxHp + bonuses.stats.soul;
    const effectiveMaxMp = next.player.maxMp + bonuses.maxMp +
        (Math.floor((baseWit + bonuses.stats.wit) / 2) - Math.floor(baseWit / 2)) +
        bonuses.stats.soul * 0.1;
    next.player.hp = Math.min(next.player.hp, effectiveMaxHp);
    next.player.mp = Math.min(next.player.mp, effectiveMaxMp);
}

function updateState(patch) {
    assertObject(patch, "Gameplay state patch");

    const next = cloneData(data);
    mergeObject(next, patch);
    clampPlayerVitalsToEffectiveMaxima(next);
    return commit(next);
}

function validateSnapshot(snapshot) {
    assertObject(snapshot, "Gameplay state snapshot");
    const validated = cloneData(snapshot);
    if (!Array.isArray(validated.session?.lootAcquired)) {
        validated.session = { ...validated.session, lootAcquired: [] };
    }
    clampPlayerVitalsToEffectiveMaxima(validated);
    validateState(validated);
    return validated;
}

function restoreSnapshot(snapshot, options = {}) {
    assertObject(snapshot, "Gameplay state snapshot");
    const restored = cloneData(snapshot);
    if (options.preserveLog === true) {
        restored.log = cloneData(data.log);
    }
    clampPlayerVitalsToEffectiveMaxima(restored);
    return commit(restored, {
        method: "restoreSnapshot",
        arguments: {
            preserveLog: options.preserveLog === true,
            sourceBlobToken: options.sourceBlobToken || null
        },
        operationId: options.operationId || null,
        eventId: options.eventId || null
    });
}

function updatePlayer(patch) {
    assertObject(patch, "Player patch");

    return updateState({
        player: patch
    });
}

function updateDog(patch) {
    assertObject(patch, "Dog patch");

    return updateState({
        dog: patch
    });
}

/*
 * GP is capped by Dog's current form. Reaching the cap
 * advances one form and resets GP; excess from that award
 * is not banked toward the next form.
 */
function awardDogGp(amount = 1) {
    assertNonNegativeNumber(amount, "Dog GP award");

    const dog = cloneData(data.dog);
    const currentCap = getDogGpCap(dog.form);

    if (currentCap === null || amount === 0) {
        return Object.freeze({
            evolved: false,
            form: dog.form,
            gp: dog.gp,
            gpCap: currentCap,
            state: getDogState()
        });
    }

    const earnedGp = Math.min(currentCap, dog.gp + amount);
    const evolved = earnedGp >= currentCap;

    if (evolved) {
        dog.form += 1;
        dog.gp = 0;
        dog.maxHp += 2;
    } else {
        dog.gp = earnedGp;
    }

    const pendingSpellbookLearnings = Array.isArray(dog.pendingSpellbookLearnings)
        ? [...dog.pendingSpellbookLearnings]
        : [];
    if (evolved && [3, 5, 8].includes(dog.form)) {
        pendingSpellbookLearnings.push(dog.form);
    }

    updateDog({
        gp: dog.gp,
        form: dog.form,
        pendingSpellbookLearnings
    });

    return Object.freeze({
        evolved,
        form: dog.form,
        gp: dog.gp,
        gpCap: getDogGpCap(dog.form),
        state: getDogState()
    });
}


/*
 * Add a physical Spellbook to Player inventory.
 * Acquisition source is external; this method only records the item.
 */
function addSpellbookToInventory(spellbookId) {
    const spellbook = getSpellbook(spellbookId);
    if (!spellbook) {
        throw new Error("[XANADU] Unknown Spellbook: " + String(spellbookId));
    }

    const item = {
        category: "SPELLBOOK",
        type: "SPELLBOOK",
        itemType: "SPELLBOOK",
        spellbookId: spellbook.id,
        name: spellbook.name
    };

    const next = cloneData(data);
    next.inventory.push(item);
    recordSessionLoot(next, item, "spellbook-acquisition");
    commit(next);
    return Object.freeze({
        item: cloneData(item),
        inventory: getSpellbookInventory(),
        state: getState()
    });
}

/*
 * Learn one Spellbook spell at an earned Dog form milestone.
 * Spell selection is supplied by the caller; this authority does
 * not invent a random/automatic selection rule.
 */
function learnDogSpellbookSkill(skillId) {
    if (data.player.class !== "dosa") {
        throw new Error("[XANADU] Dog Spellbook learning is exclusive to the Dosa.");
    }
    if (typeof skillId !== "string" || !skillId.trim()) {
        throw new TypeError("[XANADU] A Spellbook skill ID is required.");
    }

    const next = cloneData(data);
    const dog = next.dog;
    const pending = Array.isArray(dog.pendingSpellbookLearnings)
        ? [...dog.pendingSpellbookLearnings]
        : [];

    if (pending.length === 0) {
        throw new Error("[XANADU] Dog has no pending Spellbook learning milestone.");
    }

    const skill = getSkill(skillId);
    if (!skill || skill.category !== SKILL_CATEGORIES.SPELL || getSpellbooksForSpell(skillId).length === 0) {
        throw new Error("[XANADU] Dog can only learn a spell listed in the Spellbook catalogue.");
    }

    const acquired = Array.isArray(dog.acquiredSkills) ? [...dog.acquiredSkills] : [];
    if (acquired.includes(skillId)) {
        throw new Error("[XANADU] Dog already knows this Spellbook skill.");
    }

    const spellbookSkills = Array.isArray(dog.spellbookSkills) ? [...dog.spellbookSkills] : [];
    const milestoneForm = pending.shift();
    acquired.push(skillId);
    spellbookSkills.push(skillId);
    dog.acquiredSkills = acquired;
    dog.spellbookSkills = spellbookSkills;
    dog.pendingSpellbookLearnings = pending;

    commit(next);
    incrementSession("spellsLearned");

    return Object.freeze({
        skill: skillId,
        name: skill.name,
        milestoneForm,
        acquiredSkills: [...acquired],
        pendingSpellbookLearnings: [...pending],
        state: getState()
    });
}

function getDogSpellbookLearningOptions() {
    if (data.player.class !== "dosa" || !(data.dog.pendingSpellbookLearnings || []).length) return [];
    const acquired = new Set(data.dog.acquiredSkills || []);
    return getAllSpellbooks()
        .flatMap(book => book.spells)
        .filter((skillId, index, all) => all.indexOf(skillId) === index && !acquired.has(skillId))
        .map(skillId => getSkill(skillId))
        .filter(Boolean);
}

/*
 * Feed one Unstable Talisman to Dog.
 * Living Dog restores 3 HP; Hibernating Dog awakens at 50% MAX HP.
 * The caller resolves the 1-or-3 GP chance.
 */
function feedDogUnstableTalisman(inventoryIndex, gpAward = 1) {
    if (data.player.class !== "dosa" || data.dog.present !== true) throw new Error("[XANADU] Dog can only be fed during a Dosa run.");
    if (!Number.isInteger(inventoryIndex) || inventoryIndex < 0 || inventoryIndex >= data.inventory.length) throw new RangeError("[XANADU] Unstable Talisman inventory selection is invalid.");
    if (![1, 3].includes(gpAward)) throw new RangeError("[XANADU] Unstable Talisman feeding awards either 1 or 3 GP.");
    const next = cloneData(data);
    const item = next.inventory[inventoryIndex];
    if (!isPlainObject(item) || String(item.category || item.type || item.itemType || "").trim().toUpperCase() !== "UNSTABLE_TALISMAN") throw new TypeError("[XANADU] Selected inventory item is not an Unstable Talisman.");
    const dog = next.dog;
    const revived = dog.hibernating === true;
    if (Number(dog.hp) <= 0 && !revived) throw new Error("[XANADU] Dog is defeated and is not in Hibernate.");
    const currentCap = getDogGpCap(dog.form);
    const evolved = currentCap !== null && dog.gp + gpAward >= currentCap;
    if (currentCap !== null) {
        if (evolved) { dog.form += 1; dog.gp = 0; dog.maxHp += 2; }
        else dog.gp = Math.min(currentCap, dog.gp + gpAward);
    }
    const hpBefore = Number(dog.hp) || 0;
    if (revived) {
        dog.hp = Math.ceil(dog.maxHp * 0.5);
        dog.hibernating = false;
        dog.hibernationTurnsRemaining = 0;
    } else dog.hp = Math.min(dog.maxHp, dog.hp + 3);
    const quantityKey = Number.isInteger(item.quantity) ? "quantity" : Number.isInteger(item.count) ? "count" : null;
    const quantity = quantityKey ? item[quantityKey] : 1;
    if (quantity < 1) throw new RangeError("[XANADU] Unstable Talisman quantity must be at least one.");
    if (quantityKey && quantity > 1) item[quantityKey] = quantity - 1;
    else next.inventory.splice(inventoryIndex, 1);
    const pending = Array.isArray(dog.pendingSpellbookLearnings) ? [...dog.pendingSpellbookLearnings] : [];
    if (evolved && [3, 5, 8].includes(dog.form)) pending.push(dog.form);
    dog.pendingSpellbookLearnings = pending;
    commit(next);
    return Object.freeze({ item: cloneData(item), gpAward: currentCap === null ? 0 : gpAward, hpRestored: dog.hp - hpBefore, revived, evolved, form: dog.form, gp: dog.gp, gpCap: getDogGpCap(dog.form), state: getState() });
}

/*
 * Infuse exactly one Tarot into Dog.
 * Infuse must already be present in Dog's ability list.
 * Only canonical Yōma skills not already innate or acquired
 * can be inherited. One Tarot is consumed on success.
 */
function infuseDogTarot(inventoryIndex) {
    if (data.player.class !== "dosa" || data.dog.present !== true) {
        throw new Error("[XANADU] Dog Infuse is exclusive to the Dosa.");
    }
    if (
        !Number.isInteger(inventoryIndex) ||
        inventoryIndex < 0 ||
        inventoryIndex >= data.inventory.length
    ) {
        throw new RangeError("[XANADU] Tarot inventory selection is invalid.");
    }

    const next = cloneData(data);
    const item = next.inventory[inventoryIndex];

    if (!isPlainObject(item)) {
        throw new TypeError("[XANADU] Selected inventory item is not a Tarot.");
    }

    const category = String(
        item.category || item.type || item.itemType || ""
    ).trim().toUpperCase();

    if (category !== "TAROT" && category !== "LUCKY TAROT") {
        throw new TypeError("[XANADU] Selected inventory item is not a Tarot.");
    }

    const skillValue = typeof item.skill === "string" ? item.skill.trim() : "";
    const normalizedSkillId = skillValue.toLowerCase().replace(/\\s+/g, "_");
    const skill = getSkill(normalizedSkillId) ||
        getAllSkills().find(entry =>
            entry.name.toLowerCase() === skillValue.toLowerCase()
        );
    const skillId = skill?.id || normalizedSkillId;

    if (!skill || skill.category !== SKILL_CATEGORIES.YOMA) {
        throw new TypeError("[XANADU] Tarot does not contain a valid Yōma skill.");
    }

    const dog = next.dog;
    if (dog.present !== true || dog.hp <= 0) {
        throw new Error("[XANADU] Dog must be present and able to act to use Infuse.");
    }

    const abilities = Array.isArray(dog.abilities) ? dog.abilities : [];
    const acquiredSkills = Array.isArray(dog.acquiredSkills)
        ? dog.acquiredSkills
        : [];

    if (!abilities.includes("infuse")) {
        throw new Error("[XANADU] Dog does not know Infuse.");
    }

    if (["gnash", "swipe"].includes(skillId) || acquiredSkills.includes(skillId)) {
        throw new Error("[XANADU] Dog already knows this skill.");
    }

    const quantityKey = Number.isInteger(item.quantity)
        ? "quantity"
        : Number.isInteger(item.count)
            ? "count"
            : null;
    const quantity = quantityKey ? item[quantityKey] : 1;

    if (quantity < 1) {
        throw new RangeError("[XANADU] Tarot quantity must be at least one.");
    }

    const consumedItem = cloneData(item);
    if (quantityKey && quantity > 1) {
        item[quantityKey] = quantity - 1;
    } else {
        next.inventory.splice(inventoryIndex, 1);
    }

    dog.acquiredSkills = [...acquiredSkills, skillId];
    commit(next);

    return Object.freeze({
        item: consumedItem,
        skill: skillId,
        acquiredSkills: [...dog.acquiredSkills],
        state: getState()
    });
}

function getPlayerExperienceToNextLevel(player = data.player, dog = data.dog) {
    const lowestStat = Math.min(
        player.stats.wit,
        player.stats.soul,
        player.stats.humanity,
        player.stats.might
    );
    return player.level + (dog.form * lowestStat);
}

function awardPlayerExperience(amount = 0) {
    assertNonNegativeNumber(amount, "Player XP award");
    const next = cloneData(data);
    const player = next.player;
    player.experience += amount;

    const statKeys = ["wit", "soul", "humanity", "might"];
    const statIncreases = [];
    const resourceIncreases = [];
    let levelsGained = 0;

    while (player.experience >= getPlayerExperienceToNextLevel(player, next.dog)) {
        const threshold = getPlayerExperienceToNextLevel(player, next.dog);
        player.experience -= threshold;
        player.level += 1;

        const stat = statKeys[Math.floor(Math.random() * statKeys.length)];
        const increase = 1 + Math.floor(Math.random() * 3);
        const previousWit = Number(player.stats.wit) || 0;
        player.stats[stat] += increase;
        if (stat === "soul") player.maxHp += increase;
        if (stat === "wit") player.maxMp += Math.floor(player.stats.wit / 2) - Math.floor(previousWit / 2);
        if (stat === "soul") player.maxMp += increase * 0.1;
        statIncreases.push({ stat, amount: increase, level: player.level });

        const hpIncrease = Math.random() < 0.5 ? 1 : 3;
        const mpIncrease = Math.random() < 0.5 ? 1 : 2;
        player.maxHp += hpIncrease;
        player.maxMp += mpIncrease;
        player.hp = player.maxHp;
        player.mp = player.maxMp;
        resourceIncreases.push({
            hp: hpIncrease,
            mp: mpIncrease,
            level: player.level
        });
        levelsGained += 1;
    }

    commit(next);
    return Object.freeze({
        awarded: amount,
        levelsGained,
        statIncreases: cloneData(statIncreases),
        resourceIncreases: cloneData(resourceIncreases),
        experience: player.experience,
        level: player.level,
        experienceToNextLevel: getPlayerExperienceToNextLevel(player, next.dog),
        state: getState()
    });
}

function readSpellbook(inventoryIndex) {
    if (!Number.isInteger(inventoryIndex) || inventoryIndex < 0 || inventoryIndex >= data.inventory.length) {
        throw new RangeError("[XANADU] Spellbook inventory selection is invalid.");
    }

    const selected = data.inventory[inventoryIndex];
    const category = String(selected?.category || selected?.type || selected?.itemType || "").toUpperCase();
    if (category !== "SPELLBOOK" || typeof selected.spellbookId !== "string") {
        throw new TypeError("[XANADU] Selected item is not a physical Spellbook.");
    }

    const book = getSpellbook(selected.spellbookId);
    if (!book) throw new Error("[XANADU] Selected Spellbook has no catalogue entry.");

    const knownSkills = new Set((data.abilities || []).map(entry =>
        typeof entry === "string" ? entry : entry?.id
    ).filter(Boolean));
    const knownConditions = new Set([
        ...(data.conditions || []),
        ...(data.dog?.spellbookConditionSlot ? [data.dog.spellbookConditionSlot] : [])
    ].map(entry => typeof entry === "string" ? entry : entry?.id || entry?.conditionId || entry?.type).filter(Boolean));

    const exclusive = new Set(book.exclusiveSpells || []);
    const outcomes = [];

    for (const skillId of book.spells || []) {
        const skill = getSkill(skillId);
        if (
            !exclusive.has(skillId) &&
            !knownSkills.has(skillId) &&
            skill &&
            skill.category === SKILL_CATEGORIES.SPELL
        ) {
            outcomes.push({ type: "spell", id: skillId, name: skill.name });
        }
    }

    for (const conditionId of book.conditions || []) {
        if (!knownConditions.has(conditionId)) {
            outcomes.push({
                type: "condition",
                id: conditionId,
                name: conditionId.split("_").map(part =>
                    part.charAt(0).toUpperCase() + part.slice(1)
                ).join(" ")
            });
        }
    }

    if (outcomes.length === 0) {
        throw new Error("[XANADU] This Spellbook has no unlearned Player spell or unacquired Condition to grant.");
    }

    const outcome = outcomes[Math.floor(Math.random() * outcomes.length)];
    const next = cloneData(data);
    const item = next.inventory[inventoryIndex];
    const quantityKey = Number.isInteger(item.quantity) ? "quantity" :
        Number.isInteger(item.count) ? "count" : null;
    const quantity = quantityKey ? item[quantityKey] : 1;

    if (quantity < 1) throw new RangeError("[XANADU] Selected Spellbook has no remaining quantity.");
    if (quantityKey && quantity > 1) item[quantityKey] = quantity - 1;
    else next.inventory.splice(inventoryIndex, 1);

    if (outcome.type === "spell") {
        next.abilities.push(outcome.id);
        next.session.spellsLearned += 1;
    } else {
        const rules = getSkillRules(outcome.id);
        const effect = rules?.effect || {};
        const pendingCombatActivation = effect.activation === "combat_start";
        next.conditions.push({
            id: outcome.id, name: outcome.name, source: "spellbook",
            spellbookId: book.id, spellbookName: book.name,
            active: !pendingCombatActivation,
            ...(pendingCombatActivation ? { pendingCombatActivation: true } : {}),
            ...(Number.isInteger(effect.durationTurns) ? { remainingTurns: effect.durationTurns } : {}),
            ...(Number.isInteger(effect.combat?.durationTurns) ? { remainingTurns: effect.combat.durationTurns } : {}),
            ...(Number.isInteger(effect.exploration?.durationSteps) ? { remainingSteps: effect.exploration.durationSteps } : {})
        });
    }

    commit(next);
    return Object.freeze({
        outcome: cloneData(outcome),
        spellbookId: book.id,
        spellbookName: book.name,
        consumed: true,
        state: getState()
    });
}

function getDogSpellbookEquipOptions(inventoryIndex) {
    if (data.player.class !== "dosa" || data.dog.present !== true) throw new Error("[XANADU] Dosa Transfer is exclusive to the Dosa.");
    if (!Number.isInteger(inventoryIndex) || inventoryIndex < 0 || inventoryIndex >= data.inventory.length) throw new RangeError("[XANADU] Spellbook inventory selection is invalid.");
    const selected = data.inventory[inventoryIndex];
    const category = String(selected?.category || selected?.type || selected?.itemType || "").toUpperCase();
    if (category !== "SPELLBOOK" || typeof selected.spellbookId !== "string") throw new TypeError("[XANADU] Selected item is not a physical Spellbook.");
    if (data.dog.form < 5) throw new Error("[XANADU] Transfer unlocks at Dog Form 5.");
    const book = getSpellbook(selected.spellbookId);
    if (!book) throw new Error("[XANADU] Selected Spellbook has no catalogue entry.");
    const options = (book.conditions || []).map(conditionId => {
        const skill = getSkill(conditionId);
        return skill ? { id: conditionId, name: skill.name } : null;
    }).filter(Boolean);
    if (options.length === 0) throw new Error("[XANADU] This Spellbook has no equip-eligible Condition.");
    return Object.freeze({ spellbookId: book.id, spellbookName: book.name, options: cloneData(options), currentSlot: cloneData(data.dog.spellbookConditionSlot || null) });
}

function equipDogSpellbook(inventoryIndex, conditionId = null, confirmReplacement = undefined) {
    const selection = getDogSpellbookEquipOptions(inventoryIndex);
    const selected = data.inventory[inventoryIndex];
    const book = getSpellbook(selected.spellbookId);
    if (conditionId === null || conditionId === undefined) {
        if (selection.options.length > 1) return Object.freeze({ requiresConditionSelection: true, ...selection });
        conditionId = selection.options[0].id;
    }
    const option = selection.options.find(entry => entry.id === conditionId);
    if (!option) throw new Error("[XANADU] Select one of the Conditions listed for this Spellbook.");
    const replaced = cloneData(data.dog.spellbookConditionSlot || null);
    if (replaced && confirmReplacement === undefined) return Object.freeze({ requiresReplacementConfirmation: true, conditionId, conditionName: option.name, spellbookId: book.id, spellbookName: book.name, replaced });
    if (confirmReplacement !== undefined && typeof confirmReplacement !== "boolean") throw new TypeError("[XANADU] Replacement confirmation must be Yes or No.");
    if (confirmReplacement === false) return Object.freeze({ cancelled: true, conditionId, replaced, slot: replaced, state: getState() });

    const rules = getSkillRules(conditionId)?.effect || {};
    const pendingCombatActivation = rules.activation === "combat_start";
    const next = cloneData(data);
    const item = next.inventory[inventoryIndex];
    const quantityKey = Number.isInteger(item.quantity) ? "quantity" : Number.isInteger(item.count) ? "count" : null;
    const quantity = quantityKey ? item[quantityKey] : 1;
    if (quantity < 1) throw new RangeError("[XANADU] Selected Spellbook has no remaining quantity.");
    if (quantityKey && quantity > 1) item[quantityKey] = quantity - 1;
    else next.inventory.splice(inventoryIndex, 1);
    const slot = {
        id: conditionId, name: option.name, source: "dog_spellbook_condition",
        spellbookId: book.id, spellbookName: book.name, equipped: true,
        active: !pendingCombatActivation,
        ...(pendingCombatActivation ? { pendingCombatActivation: true } : {}),
        ...(Number.isInteger(rules.durationTurns) ? { remainingTurns: rules.durationTurns } : {}),
        ...(Number.isInteger(rules.combat?.durationTurns) ? { remainingTurns: rules.combat.durationTurns } : {}),
        ...(Number.isInteger(rules.exploration?.durationSteps) ? { remainingSteps: rules.exploration.durationSteps } : {})
    };
    next.dog.spellbookConditionSlot = slot;
    commit(next);
    return Object.freeze({ equipped: true, conditionId, conditionName: option.name, spellbookId: book.id, spellbookName: book.name, replaced, slot: cloneData(slot), inventory: getSpellbookInventory(), state: getState() });
}

function clearAllConditions() {
    const next = cloneData(data);
    const removed = [
        ...(next.conditions || []).map(condition => ({
            id: condition?.id || condition?.conditionId || condition?.type || "condition",
            name: condition?.name || condition?.conditionName || condition?.id || condition?.conditionId || "Condition",
            source: "player"
        })),
        ...(next.dog?.spellbookConditionSlot ? [{
            id: next.dog.spellbookConditionSlot.id,
            name: next.dog.spellbookConditionSlot.name || next.dog.spellbookConditionSlot.id,
            source: "dog"
        }] : [])
    ];
    if (removed.length === 0) return Object.freeze({ removed: [], count: 0, state: getState() });
    next.conditions = [];
    if (next.dog) next.dog.spellbookConditionSlot = null;
    commit(next);
    return Object.freeze({ removed: cloneData(removed), count: removed.length, state: getState() });
}

function getActiveSpellbookConditions() {
    const conditions = (data.conditions || []).filter(condition => condition?.active !== false).map(condition => ({ ...cloneData(condition), source: "player" }));
    if (data.dog?.present === true && data.dog.spellbookConditionSlot) conditions.push({ ...cloneData(data.dog.spellbookConditionSlot), source: "dog" });
    return conditions;
}

function resolveSpellbookMovementStep() {
    const next = cloneData(data);
    const effects = [];
    let encounterMultiplier = 1;
    const resolveRecord = (condition, owner) => {
        if (!condition || condition.active === false) return;
        const rules = getSkillRules(condition.id)?.effect || {};
        if (condition.id === "burned" && Number(condition.remainingSteps) > 0) {
            const damage = Math.max(0, Number(rules.exploration?.damagePerStep) || 0);
            next.player.hp = Math.max(0, next.player.hp - damage);
            condition.remainingSteps -= 1;
            if (damage > 0) effects.push({ type: "damage", conditionId: "burned", amount: damage });
        }
        if (condition.id === "temperance" && Number(condition.remainingSteps) > 0) {
            const mpPerStep = Math.max(0, Number(rules.mpPerStep) || 0);
            const maxMp = next.player.maxMp + getEquippedAccessoryBonuses(next.equipment).maxMp;
            const before = next.player.mp;
            next.player.mp = Math.min(maxMp, next.player.mp + mpPerStep);
            if (next.player.mp > before) effects.push({ type: "mp", conditionId: "temperance", amount: next.player.mp - before });
            encounterMultiplier = Math.max(1, Number(rules.encounterStepProgressMultiplier) || 1);
            condition.remainingSteps -= 1;
        }
        const hasStepDuration = Number.isInteger(condition.remainingSteps);
        const hasTurnDuration = Number.isInteger(condition.remainingTurns);
        const stepExpired = hasStepDuration && condition.remainingSteps <= 0;
        const turnExpired = hasTurnDuration && condition.remainingTurns <= 0;
        const expired = (hasStepDuration || hasTurnDuration) &&
            (!hasStepDuration || stepExpired) && (!hasTurnDuration || turnExpired);
        if (expired && owner === "player") {
            next.conditions = next.conditions.filter(entry => entry !== condition);
            effects.push({ type: "expired", conditionId: condition.id });
        } else if (expired && owner === "dog") {
            next.dog.spellbookConditionSlot = null;
            effects.push({ type: "expired", conditionId: condition.id });
        }
    };
    for (const condition of next.conditions || []) resolveRecord(condition, "player");
    if (next.dog?.present === true && next.dog.spellbookConditionSlot) resolveRecord(next.dog.spellbookConditionSlot, "dog");
    if (effects.length > 0 || encounterMultiplier > 1) commit(next);
    return Object.freeze({ effects, encounterMultiplier, state: getState() });
}

function advanceSpellbookConditionTurn(conditionId, source = "player") {
    const next = cloneData(data);
    const owner = source === "dog" ? "dog" : "player";
    const condition = owner === "dog" ? next.dog.spellbookConditionSlot : next.conditions.find(entry => entry.id === conditionId);
    if (!condition || condition.id !== conditionId || !Number.isInteger(condition.remainingTurns)) return Object.freeze({ expired: false, condition: cloneData(condition || null), state: getState() });
    condition.remainingTurns = Math.max(0, condition.remainingTurns - 1);
    const expired = condition.remainingTurns <= 0 && (!Number.isInteger(condition.remainingSteps) || condition.remainingSteps <= 0);
    if (expired) {
        if (owner === "dog") next.dog.spellbookConditionSlot = null;
        else next.conditions = next.conditions.filter(entry => entry.id !== conditionId);
    }
    commit(next);
    return Object.freeze({ expired, condition: cloneData(expired ? null : condition), state: getState() });
}
function updateSession(patch) {
    assertObject(patch, "Session patch");

    return updateState({
        session: patch
    });
}

/* =========================================================
   SESSION COUNTERS
   ========================================================= */

function incrementSession(counter, amount = 1) {
    const allowedCounters = [
        "steps",
        "enemiesKilled",
        "skillsUsed",
        "spellsLearned",
        "spellsCast",
        "chestsOpened"
    ];

    if (!allowedCounters.includes(counter)) {
        throw new Error(
            `[XANADU] Unknown session counter: ${counter}`
        );
    }

    assertNonNegativeNumber(amount, "Counter increment");

    return updateSession({
        [counter]: data.session[counter] + amount
    });
}

/* =========================================================
   COLLECTION MANAGEMENT
   ========================================================= */

const COLLECTIONS = [
    "conditions",
    "equipment",
    "inventory",
    "abilities"
];

function recordSessionLoot(next, item, source = "acquisition") {
    if (!Array.isArray(next.session.lootAcquired)) next.session.lootAcquired = [];
    next.session.lootAcquired.push({
        id: item?.id || null,
        name: item?.name || (typeof item === "string" ? item : "Unknown item"),
        category: item?.category || item?.type || item?.itemType || "ITEM",
        quantity: Number(item?.quantity ?? item?.count ?? 1) || 1,
        source,
        acquiredAt: Date.now()
    });
}

function addCollectionItem(collection, item) {
    if (!COLLECTIONS.includes(collection)) {
        throw new Error(
            `[XANADU] Unknown gameplay collection: ${collection}`
        );
    }

    if (
        typeof item !== "string" &&
        !isPlainObject(item)
    ) {
        throw new TypeError(
            "[XANADU] Collection item must be a string or object."
        );
    }

    const next = cloneData(data);
    const acquired = cloneData(item);
    next[collection].push(acquired);
    if (collection === "inventory") recordSessionLoot(next, acquired);
    return commit(next);
}

function removeCollectionItem(collection, index) {
    if (!COLLECTIONS.includes(collection)) {
        throw new Error(
            `[XANADU] Unknown gameplay collection: ${collection}`
        );
    }

    if (
        !Number.isInteger(index) ||
        index < 0 ||
        index >= data[collection].length
    ) {
        throw new RangeError(
            "[XANADU] Collection index is invalid."
        );
    }

    const next = cloneData(data);

    const removed = next[collection].splice(index, 1)[0];

    commit(next);

    return cloneData(removed);
}

function replaceCollection(collection, items) {
    if (!COLLECTIONS.includes(collection)) {
        throw new Error(
            `[XANADU] Unknown gameplay collection: ${collection}`
        );
    }

    if (!Array.isArray(items)) {
        throw new TypeError(
            "[XANADU] Collection replacement must be an array."
        );
    }

    const next = cloneData(data);

    next[collection] = cloneData(items);

    return commit(next);
}

/* =========================================================
   MERCHANT INVENTORY
   ========================================================= */

function setMerchantInventory(items) {
    if (!Array.isArray(items)) {
        throw new TypeError(
            "[XANADU] Merchant inventory must be an array."
        );
    }

    return updateState({
        merchant: {
            inventory: items
        }
    });
}

function buyMerchantSpellbook(spellbookId) {
    const offer = data.merchant.inventory.find(item =>
        isPlainObject(item) &&
        item.id === spellbookId &&
        item.category === "SPELLBOOK" &&
        item.resource === "GOLD"
    );
    if (!offer) throw new Error("[XANADU] This Spellbook is not available from the Merchant.");

    const spellbook = getSpellbook(spellbookId);
    if (!spellbook) throw new Error("[XANADU] Unknown Spellbook: " + String(spellbookId));
    if (!Number.isFinite(offer.price) || offer.price < 0) {
        throw new Error("[XANADU] This Spellbook has no valid Gold price.");
    }
    if (data.player.gold < offer.price) {
        throw new Error("Not enough Gold to purchase " + spellbook.name + ".");
    }

    const item = {
        category: "SPELLBOOK",
        type: "SPELLBOOK",
        itemType: "SPELLBOOK",
        spellbookId: spellbook.id,
        name: spellbook.name,
        rarity: offer.rarity
    };

    const next = cloneData(data);
    next.player.gold -= offer.price;
    next.inventory.push(item);
    recordSessionLoot(next, item, "merchant-purchase");
    commit(next);

    return Object.freeze({
        item: cloneData(item),
        price: offer.price,
        remainingGold: next.player.gold,
        state: getState()
    });
}

const CHARM_DURABILITY_BY_RARITY = Object.freeze({
    Apprentice: 3,
    Novice: 7,
    Herald: 10,
    Master: null
});

function getInventoryCategoryCount(inventory, category) {
    return inventory.reduce((total, item) => {
        const itemCategory = String(item?.category || item?.type || item?.itemType || "").toUpperCase();
        if (itemCategory !== category) return total;
        const quantity = Number.isInteger(item.quantity) ? item.quantity :
            Number.isInteger(item.count) ? item.count : 1;
        return total + Math.max(0, quantity);
    }, 0);
}

function consumeInventoryCategory(inventory, category, amount) {
    let remaining = amount;
    for (let i = inventory.length - 1; i >= 0 && remaining > 0; i--) {
        const item = inventory[i];
        const itemCategory = String(item?.category || item?.type || item?.itemType || "").toUpperCase();
        if (itemCategory !== category) continue;
        const quantityKey = Number.isInteger(item.quantity) ? "quantity" :
            Number.isInteger(item.count) ? "count" : null;
        const quantity = quantityKey ? item[quantityKey] : 1;
        const consumed = Math.min(quantity, remaining);
        if (quantityKey && quantity > consumed) item[quantityKey] = quantity - consumed;
        else inventory.splice(i, 1);
        remaining -= consumed;
    }
    if (remaining > 0) throw new Error("[XANADU] Tarot inventory changed before the Charm purchase could complete.");
}

function buyMerchantCharm(charmId) {
    const offer = data.merchant.inventory.find(item =>
        isPlainObject(item) &&
        item.id === charmId &&
        item.category === "CHARM" &&
        item.resource === "TAROT"
    );
    if (!offer) throw new Error("[XANADU] This Yōma Charm is not available from the Merchant.");

    const charm = getCharmProfile(offer.charmId || charmId);
    if (!charm) throw new Error("[XANADU] Unknown Yōma Charm: " + String(charmId));

    const tarotType = String(offer.tarotType || "").toUpperCase();
    const tarotCost = offer.tarotCost;
    if (!["TAROT", "LUCKY TAROT"].includes(tarotType) || !Number.isInteger(tarotCost) || tarotCost < 1) {
        throw new Error("[XANADU] This Yōma Charm has no valid Tarot crafting cost.");
    }

    const available = getInventoryCategoryCount(data.inventory, tarotType);
    if (available < tarotCost) {
        throw new Error("Not enough " + tarotType + " cards to acquire " + charm.name + ".");
    }

    const durability = CHARM_DURABILITY_BY_RARITY[offer.rarity];
    if (durability === undefined) throw new Error("[XANADU] This Yōma Charm has an invalid rarity.");

    const next = cloneData(data);
    consumeInventoryCategory(next.inventory, tarotType, tarotCost);
    const item = {
        id: "charm-" + Date.now() + "-" + Math.floor(Math.random() * 1000000),
        category: "CHARM",
        type: "CHARM",
        itemType: "CHARM",
        charmId: charm.id,
        name: charm.name,
        rarity: offer.rarity,
        battlesRemaining: durability,
        battlesSummoned: 0
    };
    next.inventory.push(item);
    recordSessionLoot(next, item, "merchant-purchase");
    commit(next);

    return Object.freeze({
        item: cloneData(item),
        tarotCost,
        tarotType,
        remainingTarots: getInventoryCategoryCount(next.inventory, tarotType),
        state: getState()
    });
}

function markCharmSummoned(inventoryIndex, encounterId) {
    if (!Number.isInteger(inventoryIndex) || inventoryIndex < 0 || inventoryIndex >= data.inventory.length) {
        throw new RangeError("[XANADU] Charm inventory selection is invalid.");
    }
    if (encounterId === undefined || encounterId === null) {
        throw new TypeError("[XANADU] A battle encounter ID is required to track Charm durability.");
    }

    const next = cloneData(data);
    const item = next.inventory[inventoryIndex];
    const category = String(item?.category || item?.type || item?.itemType || "").toUpperCase();
    if (!isPlainObject(item) || category !== "CHARM") {
        throw new TypeError("[XANADU] Selected inventory item is not a Yōma Charm.");
    }
    if (!Object.prototype.hasOwnProperty.call(item, "battlesRemaining")) {
        return Object.freeze({ tracked: false, item: cloneData(item), state: getState() });
    }

    const encounterKey = String(encounterId);
    if (item.lastSummonedEncounterId === encounterKey) {
        return Object.freeze({ tracked: true, item: cloneData(item), state: getState() });
    }

    item.lastSummonedEncounterId = encounterKey;
    commit(next);
    return Object.freeze({ tracked: true, item: cloneData(item), state: getState() });
}

function consumeCharmUse(inventoryIndex) {
    if (!Number.isInteger(inventoryIndex) || inventoryIndex < 0 || inventoryIndex >= data.inventory.length) {
        throw new RangeError("[XANADU] Charm inventory selection is invalid.");
    }
    const next = cloneData(data);
    const item = next.inventory[inventoryIndex];
    const category = String(item?.category || item?.type || item?.itemType || "").toUpperCase();
    if (!isPlainObject(item) || category !== "CHARM") {
        throw new TypeError("[XANADU] Selected inventory item is not a Yōma Charm.");
    }
    if (!Number.isInteger(item.battlesRemaining)) {
        item.battlesSummoned = (Number(item.battlesSummoned) || 0) + 1;
        commit(next);
        return Object.freeze({ consumed: true, broken: false, item: null, state: getState() });
    }
    item.battlesSummoned = (Number(item.battlesSummoned) || 0) + 1;
    item.battlesRemaining = Math.max(0, Number(item.battlesRemaining) - 1);
    const broken = item.battlesRemaining === 0;
    const consumedItem = cloneData(item);
    if (broken) next.inventory.splice(inventoryIndex, 1);
    commit(next);
    return Object.freeze({ consumed: true, broken, item: consumedItem, state: getState() });
}

function resolveCharmBattleUses(encounterId) {
    if (encounterId === undefined || encounterId === null) {
        return Object.freeze({ resolved: 0, broken: [], state: getState() });
    }

    const encounterKey = String(encounterId);
    const next = cloneData(data);
    const broken = [];
    let resolved = 0;

    for (let i = next.inventory.length - 1; i >= 0; i--) {
        const item = next.inventory[i];
        if (
            !isPlainObject(item) ||
            String(item.category || item.type || item.itemType || "").toUpperCase() !== "CHARM" ||
            item.lastSummonedEncounterId !== encounterKey
        ) continue;

        delete item.lastSummonedEncounterId;
        item.battlesSummoned = (Number(item.battlesSummoned) || 0) + 1;
        if (Number.isInteger(item.battlesRemaining)) {
            item.battlesRemaining = Math.max(0, item.battlesRemaining - 1);
            if (item.battlesRemaining === 0) {
                broken.push(item.name || "Yōma Charm");
                next.inventory.splice(i, 1);
            }
        }
        resolved++;
    }

    if (resolved > 0) commit(next);
    return Object.freeze({ resolved, broken: Object.freeze(broken), state: getState() });
}

const ACCESSORY_INSCRIPTION_FAMILIES = Object.freeze({
    player: Object.freeze({ prefixes: Object.freeze(["Only", "Eternally", "Madly"]), suffixes: Object.freeze(["Yours", "For You", "With You"]) }),
    companion: Object.freeze({ prefixes: Object.freeze(["Remembrance", "Dream", "Hope"]), suffixes: Object.freeze(["Of The Day", "For A Time", "For Now"]) })
});
function rollAccessoryInscription() {
    const familyIds = Object.keys(ACCESSORY_INSCRIPTION_FAMILIES);
    const family = familyIds[Math.floor(Math.random() * familyIds.length)];
    const definition = ACCESSORY_INSCRIPTION_FAMILIES[family];
    const prefix = definition.prefixes[Math.floor(Math.random() * definition.prefixes.length)];
    const suffix = definition.suffixes[Math.floor(Math.random() * definition.suffixes.length)];
    return { inscriptionFamily: family, inscriptionPrefix: prefix, inscriptionSuffix: suffix, inscription: prefix + " " + suffix };
}
const ACCESSORY_RARITY_BONUSES = Object.freeze({ Common: 1, Rare: 2, Brilliant: 3, Prismatic: 4, Ancestral: 5 });
function createAccessoryItem(slot, rarity, idPrefix = "accessory") {
    const rule = ACCESSORY_SLOT_RULES[slot], rarityBonus = ACCESSORY_RARITY_BONUSES[rarity];
    if (!rule || !Number.isInteger(rarityBonus)) throw new Error("[XANADU] Accessory slot or rarity is invalid.");
    const statKeys = ["wit", "soul", "humanity", "might"], stat = statKeys[Math.floor(Math.random() * statKeys.length)];
    const names = { head_face: "Gold Mask", ring: "Gold Ring", earring: "Gold Earring", brooch: "Gold Brooch", amulet: "Gold Amulet" };
    const statBonus = rule.baseStatBonus + rarityBonus;
    const item = {
        id: idPrefix + "-" + Date.now() + "-" + Math.floor(Math.random() * 1000000),
        category: "ACCESSORY", type: "ACCESSORY", name: names[slot], slot, rarity, rarityBonus, stat,
        ...rollAccessoryInscription(), statBonus, maxHpBonus: slot === "brooch" ? 1 : 0, maxMpBonus: 0,
        description: rule.label + " accessory. Its rolled bonuses apply only while equipped.",
        details: [stat.toUpperCase() + " +" + statBonus]
    };
    if (slot === "brooch") item.details.push("MAX HP +1");
    if (slot === "amulet") {
        if (Math.random() < 0.5) { item.maxMpBonus = 1; item.details.push("MAX MP +1"); }
        else { item.maxHpBonus = 1; item.details.push("MAX HP +1"); }
    }
    return item;
}
function buyAccessory(slot) {
    if (!ACCESSORY_SLOT_RULES[slot]) throw new Error("[XANADU] Unknown accessory slot.");
    if (data.player.gold < 500) throw new Error("Old Hag accessories cost 500 Gold.");
    const item = createAccessoryItem(slot, "Common");
    const next = cloneData(data);
    next.player.gold -= 500;
    next.inventory.push(item);
    recordSessionLoot(next, item, "merchant-purchase");
    commit(next);
    return Object.freeze({ item: cloneData(item), state: getState() });
}

function addChestAccessory(slot = "random", rarity = "random") {
    const slots = Object.keys(ACCESSORY_SLOT_RULES), rarities = Object.keys(ACCESSORY_RARITY_BONUSES);
    const resolvedSlot = slot === "random" ? slots[Math.floor(Math.random() * slots.length)] : slot;
    const resolvedRarity = rarity === "random" ? rarities[Math.floor(Math.random() * rarities.length)] : rarity;
    const item = createAccessoryItem(resolvedSlot, resolvedRarity, "chest-accessory");
    const next = cloneData(data);
    next.inventory.push(item);
    recordSessionLoot(next, item, "chest-loot");
    commit(next);
    return Object.freeze({ item: cloneData(item), state: getState() });
}

function getObeliskTarotSkillPool() {
    return getAllSkills().filter(skill => skill?.category === SKILL_CATEGORIES.YOMA);
}

function createObeliskTarot(category = "TAROT") {
    if (!["TAROT", "LUCKY TAROT"].includes(category)) throw new TypeError("[XANADU] Invalid Obelisk Tarot category.");
    const pool = getObeliskTarotSkillPool();
    if (pool.length === 0) throw new Error("[XANADU] No Yōma skills are available for Tarot crafting.");
    const skill = pool[Math.floor(Math.random() * pool.length)];
    return {
        id: "obelisk-" + category.toLowerCase().replace(/\s+/g, "-") + "-" + Date.now() + "-" + Math.floor(Math.random() * 1000000),
        category, type: category, itemType: category,
        name: category === "LUCKY TAROT" ? "Lucky Tarot" : "Tarot",
        skill: skill.id,
        source: "Obelisk"
    };
}

function obeliskCraftTarot() {
    const cost = 500;
    if (data.player.gold < cost) throw new Error("Craft requires 500 Gold.");
    const next = cloneData(data);
    next.player.gold -= cost;
    const failed = Math.random() < 0.20;
    const item = failed ? null : createObeliskTarot("TAROT");
    if (item) {
        next.inventory.push(item);
        recordSessionLoot(next, item, "obelisk-craft");
    }
    commit(next);
    return Object.freeze({ success: !failed, failed, cost, item: cloneData(item), remainingGold: next.player.gold, state: getState() });
}

function obeliskFuseTarot() {
    const cost = 1100;
    if (data.player.gold < cost) throw new Error("Fuse requires 1,100 Gold.");
    const next = cloneData(data);
    next.player.gold -= cost;
    const failed = Math.random() < 0.20;
    const item = createObeliskTarot(failed ? "TAROT" : "LUCKY TAROT");
    next.inventory.push(item);
    recordSessionLoot(next, item, "obelisk-fusion");
    commit(next);
    return Object.freeze({ success: !failed, failed, cost, item: cloneData(item), remainingGold: next.player.gold, state: getState() });
}

function consumeObeliskInventoryItem(inventory, index, allowedCategories) {
    if (!Number.isInteger(index) || index < 0 || index >= inventory.length) throw new RangeError("[XANADU] Obelisk Inventory selection is invalid.");
    const item = inventory[index];
    const category = String(item?.category || item?.type || item?.itemType || "").toUpperCase();
    if (!isPlainObject(item) || !allowedCategories.includes(category)) throw new TypeError("[XANADU] Selected item is not valid for this Obelisk action.");
    const quantityKey = Number.isInteger(item.quantity) ? "quantity" : Number.isInteger(item.count) ? "count" : null;
    const quantity = quantityKey ? item[quantityKey] : 1;
    if (quantity < 1) throw new RangeError("[XANADU] Selected item has no remaining quantity.");
    const consumed = cloneData(item);
    if (quantityKey && quantity > 1) item[quantityKey] = quantity - 1;
    else inventory.splice(index, 1);
    return consumed;
}

function obeliskDistillTarot(inventoryIndex) {
    const next = cloneData(data);
    const item = consumeObeliskInventoryItem(next.inventory, inventoryIndex, ["TAROT", "LUCKY TAROT"]);
    const bonuses = getEquippedAccessoryBonuses(next.equipment);
    const maxHp = next.player.maxHp + bonuses.maxHp;
    const maxMp = next.player.maxMp + bonuses.maxMp;
    const hpBefore = next.player.hp, mpBefore = next.player.mp;
    next.player.hp = Math.min(maxHp, next.player.hp + 4);
    next.player.mp = Math.min(maxMp, next.player.mp + 4);
    commit(next);
    return Object.freeze({
        item, hpRestored: next.player.hp - hpBefore, mpRestored: next.player.mp - mpBefore,
        hp: next.player.hp, maxHp, mp: next.player.mp, maxMp, state: getState()
    });
}

function obeliskTransmog(spellbookIndex, tarotIndex) {
    if (!Number.isInteger(spellbookIndex) || !Number.isInteger(tarotIndex) || spellbookIndex === tarotIndex) {
        throw new TypeError("[XANADU] Transmog requires one Spellbook and one separate Tarot.");
    }
    const book = data.inventory[spellbookIndex];
    const tarot = data.inventory[tarotIndex];
    const bookCategory = String(book?.category || book?.type || book?.itemType || "").toUpperCase();
    const tarotCategory = String(tarot?.category || tarot?.type || tarot?.itemType || "").toUpperCase();
    if (!isPlainObject(book) || bookCategory !== "SPELLBOOK" || !getSpellbook(book.spellbookId)) {
        throw new TypeError("[XANADU] Transmog requires a physical Spellbook.");
    }
    if (!isPlainObject(tarot) || !["TAROT", "LUCKY TAROT"].includes(tarotCategory) || getSkill(String(tarot.skill || "").toLowerCase().replace(/[\s-]+/g, "_"))?.category !== SKILL_CATEGORIES.YOMA) {
        throw new TypeError("[XANADU] Transmog requires a Tarot or Lucky Tarot.");
    }

    const ownedSpellbooks = new Set((data.inventory || [])
        .filter(item => String(item?.category || item?.type || item?.itemType || "").toUpperCase() === "SPELLBOOK")
        .map(item => item.spellbookId));
    if (data.dog?.spellbookConditionSlot?.spellbookId) ownedSpellbooks.add(data.dog.spellbookConditionSlot.spellbookId);
    const availableSpellbooks = getAllSpellbooks().filter(entry => !ownedSpellbooks.has(entry.id));
    const roll = Math.random();
    let outcome = "failed", item = null;
    if (roll < 0.20) {
        const slots = Object.keys(ACCESSORY_SLOT_RULES);
        const rarities = Object.keys(ACCESSORY_RARITY_BONUSES);
        item = createAccessoryItem(
            slots[Math.floor(Math.random() * slots.length)],
            rarities[Math.floor(Math.random() * rarities.length)],
            "obelisk-accessory"
        );
        outcome = "accessory";
    } else if (roll < 0.60 && availableSpellbooks.length > 0) {
        const spellbook = availableSpellbooks[Math.floor(Math.random() * availableSpellbooks.length)];
        item = {
            id: "obelisk-spellbook-" + Date.now() + "-" + Math.floor(Math.random() * 1000000),
            category: "SPELLBOOK", type: "SPELLBOOK", itemType: "SPELLBOOK",
            spellbookId: spellbook.id, name: spellbook.name, source: "Obelisk"
        };
        outcome = "spellbook";
    }

    const next = cloneData(data);
    const highIndex = Math.max(spellbookIndex, tarotIndex);
    const lowIndex = Math.min(spellbookIndex, tarotIndex);
    consumeObeliskInventoryItem(next.inventory, highIndex, [highIndex === spellbookIndex ? "SPELLBOOK" : tarotCategory]);
    consumeObeliskInventoryItem(next.inventory, lowIndex, [lowIndex === spellbookIndex ? "SPELLBOOK" : tarotCategory]);
    if (item) {
        next.inventory.push(item);
        recordSessionLoot(next, item, "obelisk-transmutation");
    }
    commit(next);
    return Object.freeze({ outcome, success: outcome !== "failed", consumed: { spellbook: cloneData(book), tarot: cloneData(tarot) }, item: cloneData(item), state: getState() });
}

function equipAccessory(inventoryIndex) {
    if (!Number.isInteger(inventoryIndex) || inventoryIndex < 0 || inventoryIndex >= data.inventory.length) throw new RangeError("[XANADU] Accessory inventory selection is invalid.");
    const selected = data.inventory[inventoryIndex];
    if (!isPlainObject(selected) || String(selected.category || selected.type || selected.itemType || "").toUpperCase() !== "ACCESSORY") throw new TypeError("[XANADU] Selected item is not an accessory.");
    const next = cloneData(data);
    const item = next.inventory[inventoryIndex];
    const occupied = new Set(next.equipment.filter(entry => isPlainObject(entry) && String(entry.category || entry.type || entry.itemType || "").toUpperCase() === "ACCESSORY").map(entry => entry.equipmentSlot));
    let equipmentSlot = item.slot;
    if (item.slot === "ring") equipmentSlot = !occupied.has("ring_1") ? "ring_1" : !occupied.has("ring_2") ? "ring_2" : null;
    if (!equipmentSlot || occupied.has(equipmentSlot)) throw new Error("That accessory slot is already occupied.");
    const equipped = next.inventory.splice(inventoryIndex, 1)[0];
    if (!equipped.inscription || !equipped.inscriptionPrefix || !equipped.inscriptionSuffix) Object.assign(equipped, rollAccessoryInscription());
    equipped.equipmentSlot = equipmentSlot;
    next.equipment.push(equipped);
    commit(next);
    return Object.freeze({ item: cloneData(equipped), state: getState() });
}

function unequipAccessory(equipmentIndex) {
    if (!Number.isInteger(equipmentIndex) || equipmentIndex < 0 || equipmentIndex >= data.equipment.length) throw new RangeError("[XANADU] Equipment selection is invalid.");
    const selected = data.equipment[equipmentIndex];
    if (!isPlainObject(selected) || String(selected.category || selected.type || selected.itemType || "").toUpperCase() !== "ACCESSORY") throw new TypeError("[XANADU] Selected equipment is not an accessory.");
    const next = cloneData(data);
    const removed = next.equipment.splice(equipmentIndex, 1)[0];
    delete removed.equipmentSlot;
    next.inventory.push(removed);
    const bonuses = getEquippedAccessoryBonuses(next.equipment);
    next.player.hp = Math.min(next.player.hp, next.player.maxHp + bonuses.maxHp);
    next.player.mp = Math.min(next.player.mp, next.player.maxMp + bonuses.maxMp);
    commit(next);
    return Object.freeze({ item: cloneData(removed), state: getState() });
}

/* =========================================================
   EVENT LOG
   ========================================================= */

function addLog(text, type = "system") {
    if (text === undefined || text === null) {
        throw new TypeError(
            "[XANADU] Log text is required."
        );
    }

    const next = cloneData(data);

    next.log.push({
        text: String(text),
        type: String(type),
        time: Date.now()
    });

    if (next.log.length > 200) {
        next.log.splice(
            0,
            next.log.length - 200
        );
    }

    return commit(next);
}

/* =========================================================
   SUBSCRIPTIONS
   ========================================================= */

function subscribe(callback) {
    if (typeof callback !== "function") {
        throw new TypeError(
            "[XANADU] State subscriber must be a function."
        );
    }

    subscribers.add(callback);

    return function unsubscribe() {
        subscribers.delete(callback);
    };
}

/* =========================================================
   RESET
   ========================================================= */

function resetState() {
    return commit(cloneData(INITIAL_STATE));
}

function resetSession() {
    const nextState = cloneData(INITIAL_STATE);
    commit(nextState);
    initializeMerchantSpellbookValues();
    return getState();
}

/* =========================================================
   INITIALIZATION
   ========================================================= */

function initialize() {
    if (
        state.status === "initialized" ||
        state.status === "started"
    ) {
        return getStatus();
    }

    if (state.status === "failed") {
        throw state.error;
    }

    try {
        validateState(data);

        state.status = "initialized";
        state.error = null;

        console.info(
            "[XANADU] Gameplay State Authority initialized.",
            {
                revision: state.revision
            }
        );

        return getStatus();

    } catch (error) {
        state.status = "failed";
        state.error = error;

        throw error;
    }
}

/* =========================================================
   START
   ========================================================= */

const SPELLBOOK_MERCHANT_RARITIES = Object.freeze([
    Object.freeze({ name: "Nameless", multiplier: 100 }),
    Object.freeze({ name: "Timeless", multiplier: 250 }),
    Object.freeze({ name: "Transcendent", multiplier: 400 })
]);

const YOMA_CHARM_MERCHANT_RARITIES = Object.freeze([
    Object.freeze({ name: "Apprentice", tarotType: "TAROT", tarotCost: 2, battlesToBreak: 3 }),
    Object.freeze({ name: "Novice", tarotType: "TAROT", tarotCost: 5, battlesToBreak: 7 }),
    Object.freeze({ name: "Herald", tarotType: "LUCKY TAROT", tarotCost: 3, battlesToBreak: 10 }),
    Object.freeze({ name: "Master", tarotType: "LUCKY TAROT", tarotCost: 5, battlesToBreak: null })
]);

function initializeMerchantSpellbookValues() {
    const spellbooks = getAllSpellbooks().map(spellbook => {
        const rarity = SPELLBOOK_MERCHANT_RARITIES[
            Math.floor(Math.random() * SPELLBOOK_MERCHANT_RARITIES.length)
        ];
        const basePrice = 100;

        return {
            id: spellbook.id,
            category: "SPELLBOOK",
            resource: "GOLD",
            rarity: rarity.name,
            basePrice,
            rarityMultiplier: rarity.multiplier,
            price: basePrice * rarity.multiplier
        };
    });

    const charmOffers = getAllCharmProfiles().map(charm => {
        const rarity = YOMA_CHARM_MERCHANT_RARITIES[
            Math.floor(Math.random() * YOMA_CHARM_MERCHANT_RARITIES.length)
        ];
        return {
            id: charm.id + "_charm",
            charmId: charm.id,
            category: "CHARM",
            resource: "TAROT",
            rarity: rarity.name,
            tarotType: rarity.tarotType,
            tarotCost: rarity.tarotCost,
            battlesToBreak: rarity.battlesToBreak
        };
    });

    updateState({
        merchant: { inventory: [...spellbooks, ...charmOffers] }
    });
}

function start() {
    if (state.status === "started") {
        return getStatus();
    }

    if (state.status !== "initialized") {
        throw new Error(
            `[XANADU] Cannot start Gameplay State Authority: ${state.status}`
        );
    }

    initializeMerchantSpellbookValues();
    state.status = "started";

    console.info(
        "[XANADU] Gameplay State Authority started."
    );

    return getStatus();
}

/* =========================================================
   STATUS
   ========================================================= */

function getStatus() {
    return Object.freeze({
        id: AUTHORITY_ID,
        version: AUTHORITY_VERSION,
        status: state.status,
        ready:
            state.status === "initialized" ||
            state.status === "started",
        revision: state.revision,
        subscribers: subscribers.size,
        error: state.error
            ? state.error.message
            : null
    });
}

/* =========================================================
   SHUTDOWN
   ========================================================= */

function shutdown() {
    subscribers.clear();

    state.status = "uninitialized";
    state.error = null;

    console.info(
        "[XANADU] Gameplay State Authority shut down."
    );

    return getStatus();
}

/* =========================================================
   AUTHORITY EXPORT
   ========================================================= */

export const GAME_STATE_AUTHORITY = Object.freeze({
    id: AUTHORITY_ID,
    version: AUTHORITY_VERSION,

    initialize,
    start,
    shutdown,
    getStatus,

    getState,
    getRevision,

    getPlayerState,
    getDogState,
    getInventory,
    getKeyCount,
    getInventoryKeyType,
    hasKey,
    addKeyToInventory,
    getSpellbookInventory,
    getSpellbookConditionCatalog,
    getEquipment,
    getAbilities,
    getConditions,
    getSession,
    getMerchantInventory,

    updateState,
    validateSnapshot,
    restoreSnapshot,
    updatePlayer,
    updateDog,
    awardDogGp,
    getPlayerExperienceToNextLevel,
    awardPlayerExperience,
    addSpellbookToInventory,
    readSpellbook,
    equipDogSpellbook,
    getActiveSpellbookConditions,
    clearAllConditions,
    resolveSpellbookMovementStep,
    advanceSpellbookConditionTurn,
    learnDogSpellbookSkill,
    getDogSpellbookLearningOptions,
    feedDogUnstableTalisman,
    infuseDogTarot,
    getDogGpCap,
    updateSession,

    incrementSession,

    addCollectionItem,
    removeCollectionItem,
    replaceCollection,

    setMerchantInventory,
    buyMerchantSpellbook,
    buyMerchantCharm,
    markCharmSummoned,
    consumeCharmUse,
    resolveCharmBattleUses,
    buyAccessory,
    addChestAccessory,
    obeliskCraftTarot,
    obeliskFuseTarot,
    obeliskDistillTarot,
    obeliskTransmog,
    equipAccessory,
    unequipAccessory,

    addLog,
    subscribe,

    resetState,
    resetSession
});

export {
    initialize,
    start,
    shutdown,
    getStatus,
    getState,
    getRevision,
    getPlayerState,
    getDogState,
    getInventory,
    getKeyCount,
    getInventoryKeyType,
    hasKey,
    addKeyToInventory,
    getSpellbookInventory,
    getSpellbookConditionCatalog,
    getEquipment,
    getAbilities,
    getConditions,
    getSession,
    getMerchantInventory,
    updateState,
    validateSnapshot,
    restoreSnapshot,
    updatePlayer,
    updateDog,
    awardDogGp,
    getPlayerExperienceToNextLevel,
    awardPlayerExperience,
    addSpellbookToInventory,
    readSpellbook,
    equipDogSpellbook,
    getActiveSpellbookConditions,
    clearAllConditions,
    resolveSpellbookMovementStep,
    advanceSpellbookConditionTurn,
    learnDogSpellbookSkill,
    getDogSpellbookLearningOptions,
    feedDogUnstableTalisman,
    infuseDogTarot,
    getDogGpCap,
    updateSession,
    incrementSession,
    addCollectionItem,
    removeCollectionItem,
    replaceCollection,
    setMerchantInventory,
    buyMerchantCharm,
    markCharmSummoned,
    consumeCharmUse,
    resolveCharmBattleUses,
    buyAccessory,
    addChestAccessory,
    obeliskCraftTarot,
    obeliskFuseTarot,
    obeliskDistillTarot,
    obeliskTransmog,
    equipAccessory,
    unequipAccessory,
    addLog,
    subscribe,
    resetState,
    resetSession
};

export default GAME_STATE_AUTHORITY;
