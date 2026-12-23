
/*
=========================================================
XANADU
YOMA ROSTER

File: YOMA_ROSTER.js
Version: 1.1.0

Purpose:
- Define the canonical Yoma roster.
- Store creature identity, category, size, and visual description.
- Provide lookup by canonical Yoma ID.
- Supply definitions to the procedural model generator.

Not responsible for:
- Model construction
- Model instantiation
- Encounter selection
- Spawning
- Combat
- AI
- Animation
=========================================================
*/

"use strict";

const ROSTER_VERSION = "1.1.0";

function deepFreeze(object) {
    Object.freeze(object);

    Object.values(object).forEach(value => {
        if (
            value !== null &&
            typeof value === "object" &&
            !Object.isFrozen(value)
        ) {
            deepFreeze(value);
        }
    });

    return object;
}

const YOMA_ROSTER = deepFreeze({

    /* =====================================================
       UNIT
       ===================================================== */

    kappa: {
        id: "kappa",
        name: "Kappa",
        category: "Unit",
        size: "Small",
        combatCategory: "Unit",
        combatStats: { hp: 5, damage: 2 },
        skills: ["pester", "gnash"],
        description: [
            "Humanoid, impish proportions but as large as a young man.",
            "Small, bloated belly; pale greenish skin.",
            "Balding scalp and snapping-turtle beak.",
            "Turtle shell on its back.",
            "Webbed toes and long fingers.",
            "Shiny, wet appearance."
        ]
    },

    yurei: {
        id: "yurei",
        name: "Yūrei",
        category: "Unit",
        size: "Small",
        combatCategory: "Unit",
        combatStats: { hp: 5, damage: 2 },
        skills: ["pester", "swipe"],
        description: [
            "Floating torso with some entrails hanging.",
            "Misty aura emanates from visage.",
            "Long abnormal arms and digits nearly reaching ground.",
            "Pale skin seems to vanish in and out of mist."
        ]
    },

    oni: {
        id: "oni",
        name: "Oni",
        category: "Unit",
        size: "Medium",
        combatCategory: "Unit",
        combatStats: { hp: 7, damage: 3 },
        skills: ["devour", "roar", "gnash"],
        description: [
            "Brutish bodies, armored in traditional barbarian garb.",
            "Wields large batons and clubs.",
            "Long tusk-like teeth protruding from mouths.",
            "Yellow beady eyes peer out from cold black skin.",
            "Fur-lined cuirasses and boots.",
            "Large hands, massive strength.",
            "Looks like Kahn's men, back from the dead."
        ]
    },

    undead_pikeman: {
        id: "undead_pikeman",
        name: "Undead Pikeman",
        category: "Unit",
        size: "Medium",
        combatCategory: "Unit",
        combatStats: { hp: 7, damage: 3 },
        skills: ["devour", "swipe"],
        description: [
            "Slender man who aims spear with precision of an archer.",
            "Launching arm has grown massive compared with body.",
            "Hunched lumbering form from weight of right arm.",
            "Drags right arm behind him, waiting to launch another spear."
        ]
    },

    /* =====================================================
       SWARM (legacy roster grouping: Mass)
       ===================================================== */

    wisp_colony: {
        id: "wisp_colony",
        name: "Wisp Colony",
        category: "Mass",
        size: "Medium",
        combatCategory: "Swarm",
        combatStats: { hp: 4, damage: 3 },
        skills: ["swipe"],
        description: [
            "Dancing display of haunted light, blues and reds.",
            "Seek no harm but will harm if player gets too close.",
            "Looks like large flames from candles."
        ]
    },

    worm_swarm: {
        id: "worm_swarm",
        name: "Worm Swarm",
        category: "Mass",
        size: "Small",
        combatCategory: "Swarm",
        combatStats: { hp: 2, damage: 2 },
        skills: ["split", "devour"],
        description: [
            "Mass of grotesque worms feeding on remains.",
            "Takes shape of nearby structures while writhing toward player.",
            "Mass spread across grounds, subsuming whatever mass it covers.",
            "Black and brown striped small bodies struggling over each other while eating."
        ]
    },

    /* =====================================================
       STALKER
       ===================================================== */

    tsuchigumo: {
        id: "tsuchigumo",
        name: "Tsuchigumo",
        category: "Stalker",
        size: "X-Large",
        combatCategory: "Stalker",
        combatStats: { hp: 15, damage: 5 },
        skills: ["swipe", "gnash", "pester"],
        description: [
            "Large armored spider.",
            "Earthen plates made from armor of dead warriors.",
            "Horns filed down; bladed claws dulled.",
            "Still strikes hard from shadows and above."
        ]
    },

    tracker: {
        id: "tracker",
        name: "Tracker",
        category: "Stalker",
        size: "Medium",
        combatCategory: "Stalker",
        combatStats: { hp: 8, damage: 4 },
        skills: ["snipe", "gnash", "swipe", "pester"],
        description: [
            "Fallen hunter in mountain garb.",
            "Carries arrows and bow only.",
            "Long ashen hair suggests he has been here a long time."
        ]
    },

    /* =====================================================
       BOSS
       ===================================================== */

    jorogumo: {
        id: "jorogumo",
        name: "Jorōgumo",
        category: "Boss",
        size: "X-Large",
        combatCategory: "Boss",
        combatStats: { hp: 17, damage: 7 },
        skills: ["devour", "swipe", "roar"],
        randomSkillSlots: {
            count: 1,
            sources: ["spellbook", "condition"],
            selection: "random"
        },
        description: [
            "Mother of spiders.",
            "Well-dressed woman in kimono.",
            "Large monstrous spider legs protrude from abdomen.",
            "Does not move because legs are too large; they rest at room edges as if preparing to wrap room.",
            "Stands elegantly with fan in hand.",
            "Venom drips from fingernails."
        ]
    },

    tengu: {
        id: "tengu",
        name: "Tengu",
        category: "Boss",
        size: "Medium",
        combatCategory: "Boss",
        combatStats: { hp: 10, damage: 6 },
        skills: ["needle_rain", "swipe"],
        randomSkillSlots: {
            count: 2,
            sources: ["spellbook", "condition"],
            selection: "random"
        },
        description: [
            "Large red-skinned feathered man with long protruding nose and white hair.",
            "Large flared-out samurai pants.",
            "Carries lotus fan and spruce leaf.",
            "Black mask tied to trousers.",
            "Lean rather than muscular, but still a threat.",
            "Black eyes look beyond player to many deaths that await."
        ]
    },

    emperors_armory: {
        id: "emperors_armory",
        name: "Emperor's Armory",
        category: "Boss",
        size: "Large",
        combatCategory: "Boss",
        combatStats: { hp: 13, damage: 8 },
        skills: ["snipe", "needle_rain", "swipe", "shield"],
        abilityNotes: {
            shield: "Dedicated Emperor's Armory ability; exact effect clone of Onmyoji Shield."
        },
        description: [
            "Living tortoise chest.",
            "Large, brass, nearly impenetrable except for its crack.",
            "Summons Emperor's Armory: menagerie of floating swords, shields, other weapons, brought to life by player's presence."
        ]
    },

    /* =====================================================
       TALKERS
       ===================================================== */

    nurikabe: {
        id: "nurikabe",
        name: "Nurikabe",
        category: "Talker",
        size: null,
        combatCategory: null,
        role: "Talker",
        combatStats: null,
        skills: [],
        description: [
            "Large door made of stone and flesh.",
            "Seven eyes arranged like a constellation, each glowing green.",
            "Large sideways mouth full of small sharp teeth."
        ]
    },

    yamauba: {
        id: "yamauba",
        name: "Yamauba",
        category: "Talker",
        size: null,
        combatCategory: null,
        role: "Talker",
        combatStats: null,
        skills: [],
        description: [
            "Old hag with long white hair and hunched back.",
            "Sits in corner sharpening old crooked spear and smoking pipe.",
            "Dried fish and herbs hang nearby even in dungeon."
        ]
    }

});

/* =========================================================
   ROSTER ACCESS
   ========================================================= */

const YOMA_IDS = Object.freeze(
    Object.keys(YOMA_ROSTER)
);

export function getYomaDefinition(yomaId) {
    if (typeof yomaId !== "string") {
        return null;
    }

    return YOMA_ROSTER[yomaId.toLowerCase()] ?? null;
}

export function getYomaCombatProfile(yomaId) {
    const definition = getYomaDefinition(yomaId);

    if (!definition) {
        throw new Error(`Unknown Yōma roster ID: ${yomaId}`);
    }

    if (
        !definition.combatStats ||
        !Number.isFinite(definition.combatStats.hp) ||
        definition.combatStats.hp <= 0
    ) {
        throw new Error(
            `Yōma is not combat-eligible: ${definition.name}`
        );
    }

    return {
        combatCategory: definition.combatCategory,
        size: definition.size,
        vitals: {
            hp: definition.combatStats.hp,
            maxHp: definition.combatStats.hp,
            damage: definition.combatStats.damage
        },
        abilities: [...definition.skills],
        randomSkillSlots: definition.randomSkillSlots
            ? { ...definition.randomSkillSlots, sources: [...definition.randomSkillSlots.sources] }
            : null
    };
}

export function getAllYomaDefinitions() {
    return YOMA_IDS.map(id => YOMA_ROSTER[id]);
}

export function getYomaByCategory(category) {
    if (typeof category !== "string") {
        return [];
    }

    const normalized = category.toLowerCase();

    return getAllYomaDefinitions().filter(
        yoma => yoma.category.toLowerCase() === normalized
    );
}

export const YOMA_ROSTER_API = Object.freeze({
    version: ROSTER_VERSION,
    count: YOMA_IDS.length,
    ids: YOMA_IDS,
    get: getYomaDefinition,
    getAll: getAllYomaDefinitions,
    getByCategory: getYomaByCategory
});

export default YOMA_ROSTER_API;
