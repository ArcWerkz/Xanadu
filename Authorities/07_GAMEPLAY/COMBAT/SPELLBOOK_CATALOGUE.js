"use strict";

/*
 * XANADU — SPELLBOOK CATALOGUE
 * Authority: 07_GAMEPLAY / COMBAT
 *
 * Responsibilities:
 * - Define the canonical Spellbook inventory catalogue.
 * - Map each physical Spellbook to its listed spells and Conditions.
 * - Preserve Doggo-exclusive spell restrictions.
 *
 * This catalogue does not define spell effects, Condition behavior,
 * item acquisition, inventory capacity, or drop probabilities.
 */

const SPELLBOOK_DEFINITIONS = [
    {
        id: "romance",
        name: "Romance",
        spells: ["entice", "embolden"],
        conditions: ["burned"]
    },
    {
        id: "melancholy",
        name: "Melancholy",
        spells: ["enthrall", "quick_step"],
        conditions: ["befuddled", "confused"]
    },
    {
        id: "old_tale",
        name: "Old Tale",
        spells: ["vigilance", "inspired"],
        conditions: ["stalwart"]
    },
    {
        id: "devotional",
        name: "Devotional",
        spells: ["restore", "renew"],
        conditions: ["frenzied"]
    },
    {
        id: "book_of_poems",
        name: "Book of Poems",
        spells: ["shadewalk", "falcon"],
        conditions: ["dissonance"]
    },
    {
        id: "modern_meditation",
        name: "Modern Meditation",
        spells: ["samsara", "subjugation"],
        conditions: ["temperance"]
    },
    {
        id: "loyal_companion",
        name: "Loyal Companion",
        spells: ["safeguard"],
        exclusiveSpells: ["safeguard"],
        conditions: []
    },
    {
        id: "the_irreverent_scholar",
        name: "The Irreverent Scholar",
        spells: ["instigate", "inspire"],
        conditions: ["curse_word"]
    },
    {
        id: "writhing_tome",
        name: "Writhing Tome",
        spells: ["subsume"],
        exclusiveSpells: ["subsume"],
        conditions: ["silenced"]
    }
];

function deepFreeze(value) {
    if (
        value === null ||
        typeof value !== "object" ||
        Object.isFrozen(value)
    ) {
        return value;
    }

    Object.freeze(value);

    for (const key of Object.keys(value)) {
        deepFreeze(value[key]);
    }

    return value;
}

const SPELLBOOKS = deepFreeze(
    Object.fromEntries(
        SPELLBOOK_DEFINITIONS.map(definition => [
            definition.id,
            {
                ...definition,
                exclusiveSpells: definition.exclusiveSpells || []
            }
        ])
    )
);

export function getSpellbook(spellbookId) {
    if (typeof spellbookId !== "string") return null;
    return SPELLBOOKS[spellbookId] || null;
}

export function getAllSpellbooks() {
    return Object.values(SPELLBOOKS);
}

export function getSpellbooksForSpell(skillId) {
    if (typeof skillId !== "string") return [];
    return getAllSpellbooks().filter(book =>
        book.spells.includes(skillId)
    );
}

export function getSpellbookConditions(spellbookId) {
    const spellbook = getSpellbook(spellbookId);
    return spellbook ? [...spellbook.conditions] : [];
}

export function getAllSpellbookConditions() {
    return getAllSpellbooks().flatMap(book =>
        book.conditions.map(conditionId => ({
            id: conditionId,
            name: conditionId
                .split("_")
                .map(part => part.charAt(0).toUpperCase() + part.slice(1))
                .join(" "),
            spellbookId: book.id,
            spellbookName: book.name
        }))
    );
}

export function getSpellbooksForCondition(conditionId) {
    if (typeof conditionId !== "string") return [];
    return getAllSpellbooks().filter(book =>
        book.conditions.includes(conditionId)
    );
}

export function getDoggoExclusiveSpells() {
    return [...new Set(
        getAllSpellbooks().flatMap(book => book.exclusiveSpells)
    )];
}

export function getSpellbookStatus() {
    return Object.freeze({
        ready: true,
        spellbookCount: Object.keys(SPELLBOOKS).length,
        spellAssignmentCount: getAllSpellbooks().reduce(
            (total, book) => total + book.spells.length,
            0
        ),
        conditionAssignmentCount: getAllSpellbooks().reduce(
            (total, book) => total + book.conditions.length,
            0
        ),
        doggoExclusiveSpellCount: getDoggoExclusiveSpells().length
    });
}

export default Object.freeze({
    getSpellbook,
    getAllSpellbooks,
    getSpellbooksForSpell,
    getSpellbookConditions,
    getAllSpellbookConditions,
    getSpellbooksForCondition,
    getDoggoExclusiveSpells,
    getSpellbookStatus
});
