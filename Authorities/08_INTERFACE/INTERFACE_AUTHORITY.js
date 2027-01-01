
"use strict";

import * as THREE from
    "https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js";
import { PLAYER_CLASS_ABILITIES, PLAYER_COMBAT_ACTIONS, PLAYER_DISCIPLINE_ABILITIES } from "../07_GAMEPLAY/COMBAT/COMBAT_ACTORS.js";
import { parseMapBitmap, parseMapDataText, parseMapObjectData, parseDungeonManifestText, parseXmapBuffer } from "../03_GEOMETRY/DUNGEON_BUILDER.js";
import { getCachedXmapSnapshot, generateXmapSnapshots } from "../03_GEOMETRY/MAP_SNAPSHOT_CACHE.js";
import { getDogGpCap, getPlayerExperienceToNextLevel, getInventoryKeyType } from "../07_GAMEPLAY/GAME_STATE_AUTHORITY.js";
import { getSpellbook } from "../07_GAMEPLAY/COMBAT/SPELLBOOK_CATALOGUE.js";
import { getSkillRules } from "../07_GAMEPLAY/COMBAT/SKILL_LEDGER.js";
import { getCharmProfile, getSummonedYoma, CHARM_PROFILES } from "../07_GAMEPLAY/COMBAT/Companions/Charms/CHARM_YOMA_PROFILE.js";
import { getYomaDefinition } from "../07_GAMEPLAY/COMBAT/Yoma/YOMA_ROSTER.js";

const AUTHORITY_ID = "INTERFACE";
const AUTHORITY_VERSION = "1.27.35";

const xmapPreviewTasks = new Map();

async function ensureXmapPreviewSnapshot(entry) {
    const archiveId = entry?.dungeonId;
    if (typeof archiveId !== "string" || !archiveId) {
        throw new Error("XMAP map entry is missing its archive ID.");
    }
    if (xmapPreviewTasks.has(archiveId)) return xmapPreviewTasks.get(archiveId);

    const task = (async () => {
        const runtime = window.XANADU_RUNTIME;
        const archives = runtime?.getAsset?.("xmapArchives");
        let archive = archives instanceof Map ? archives.get(archiveId) : null;
        if (!archive) {
            const archiveUrl = entry.archiveUrl ||
                new URL("../03_GEOMETRY/MAPS/" + archiveId + ".xmap", import.meta.url).href;
            const response = await fetch(archiveUrl);
            if (!response.ok) throw new Error("XMAP archive could not be loaded for its Preview Floor thumbnail.");
            archive = await parseXmapBuffer(await response.arrayBuffer());
        }
        if (archive.id !== archiveId) throw new Error("XMAP archive ID does not match its map catalogue entry.");
        const materialAuthority = runtime?.getAuthority?.("geometry")?.getMaterialAuthority?.();
        const [generation] = await generateXmapSnapshots(new Map([[archive.id, archive]]), materialAuthority);
        if (!generation || generation.status === "failed") {
            throw new Error(generation?.error || "The designated Preview Floor thumbnail could not be generated.");
        }
        const snapshot = await getCachedXmapSnapshot(archive.id);
        if (!snapshot) throw new Error("The designated Preview Floor thumbnail could not be retrieved.");
        return snapshot;
    })();
    xmapPreviewTasks.set(archiveId, task);
    try {
        return await task;
    } finally {
        if (xmapPreviewTasks.get(archiveId) === task) xmapPreviewTasks.delete(archiveId);
    }
}

const state = {
    status: "uninitialized",
    error: null,
    mount: null,
    root: null,
    style: null,
    worldCanvas: null,
    world: null,
    characterProfile: null,
    characterProfileError: null,
    eyeDrag: null,
    eyeAcquisition: null,
    pendingEyeTarget: null,
    gameplay: null,
    unsubscribeGameplay: null,
    battle: null,
    unsubscribeBattle: null,
    rendering: null,
    yomaBattleAdapter: null,
    yomaInstanceAuthority: null,
    targetValidator: null,
    pendingCombatTargeting: null,
    targetingFrame: 0,
    targetingLayer: null,
    targetingCursor: null,
    targetingRaycaster: new THREE.Raycaster(),
    targetingPointer: new THREE.Vector2(),
    targetingPointerClient: null,
    worldCanvasCursor: null,
    pressTurnSnapshot: null,
    battleTransitionActive: false,
    battleTransitionTimer: null,
    battleTransitionResolve: null,
    battleTransitionSequence: 0,
    combatParticipants: [],
    soulEtcherAbsorbResult: null,
    soulEtcherHeartFlash: null,
    soulEtcherHeartFlashTimer: null,
    lastSoulEtcherPlayerHp: null,
    activeCombatTurn: null,
    pendingCharmCall: null,
    activePanel: "ABILITIES",
    brawlerStatusTab: null,
    activeService: null,
    serviceTrayOpen: false,
    statusSessionExpanded: false,
    listeners: [],
    commandListeners: [],
    data: null,
    merchantCategory: "ALL",
    merchantSearch: "",
    inventoryCategory: "ALL",
    inventorySearch: "",
    inventorySort: "NAME",
    selectedSpellbookIndex: null,
    fuseTarotSlots: [null, null],
    fuseTarotsOpen: false,
    pendingDogTransfer: null,
    spellbookReadView: false,
    menuActive: true,
    menuScreen: "MAIN",
    menuMapId: null,
    menuSelectedMapId: null,
    menuConfirmedMapId: null,
    helpCategory: "GETTING_STARTED",
    helpTopic: "WELCOME",
    minimapFrame: 0,
    minimapOpacity: 0.88,
    minimapLastPosition: null,
    minimapDrag: null,
    minimapSuppressClick: false,
    disciplineSidebarExpanded: false,
    gamblerBribeMenuOpen: false,
    gamblerRevealedSpinKey: "",
    eventLogDrag: null,
    eventLogSuppressClick: false,
    eventLogMinimized: false,
    utilityBoxTab: "EVENT_LOG",
    combatDataTargetId: null,
    talkEncounter: null,
    optionsConfirmation: null,
    optionsSubmenu: "MENU",
    doorPrompt: null,
    doorKeyInventoryMode: false,
    deathScreenVisible: false,
    battleResultReason: "",
    battleResultData: null,
    persistenceSubscribers: new Set(),
    persistenceRevision: 0,
    lastPersistenceSnapshotKey: null,
    logBookOpen: false,
    logBookTab: "Runtime",
    runtimeSegment: "Runtime_Talk",
    battleLogTab: "Battle",
    runtimeLogs: { Runtime_Talk: [], Runtime_Inspect: [], Runtime_Notification_Party: [] },
    uiuxLogs: [],
    worldLogSnapshot: null,
    messageSpeed: 1,
    logBookRefresh: null,
    diagnosticsCapture: false,
    diagnosticsFrameHandle: null,
    diagnosticsFrameCount: 0,
    diagnosticsLastSample: 0,
    diagnosticsFps: 0
};

const PANELS = ["ABILITIES", "DOG", "HOUND", "OCCULT", "PURIFICATION"];
const DISCIPLINE_PANEL_PREFIX = "DISCIPLINE_";
function getPlayerDisciplineTabs(classId) {
    const groups = PLAYER_DISCIPLINE_ABILITIES[String(classId || "").toLowerCase()] || {};
    const entries = Object.entries(groups);
    if (!entries.length) return [];
    if (String(classId).toLowerCase() === "dosa") {
        return [{ panel: "ABILITIES", label: "MYSTIC ARTS", groups: entries.map(([id]) => id) }];
    }
    if (String(classId).toLowerCase() === "brawler") {
        return entries.some(([id]) => id === "stance")
            ? [{ panel: DISCIPLINE_PANEL_PREFIX + "STANCE", label: "STANCE", groups: ["stance"] }]
            : [];
    }
    return entries.map(([id], index) => ({
        panel: index === 0 ? "ABILITIES" : DISCIPLINE_PANEL_PREFIX + id.toUpperCase(),
        label: id.replace(/_/g, " ").toUpperCase(),
        groups: [id]
    }));
}
function getDisciplineTab(panelName) {
    return getPlayerDisciplineTabs(state.data?.player?.class).find(tab => tab.panel === panelName) || null;
}
function isPlayerDisciplinePanel(panelName) {
    return Boolean(getDisciplineTab(panelName));
}
const SERVICE_PANELS = ["BAG", "MERCHANT", "STATUS", "EQUIPMENT", "OPTIONS"];
const LEGACY_SERVICE_PANELS = ["SESSION"];
const ALL_PANELS = [...PANELS, ...SERVICE_PANELS, ...LEGACY_SERVICE_PANELS];
const SERVICE_PANEL_LABELS = Object.freeze({
    BAG: "INVENTORY",
    MERCHANT: "MERCHANT",
    STATUS: "STATUS",
    EQUIPMENT: "EQUIPMENT",
    OPTIONS: "OPTIONS"
});

/* =========================================================
   MERCHANT CATALOG
   Spellbook and Yōma Charm offer values are supplied by Gameplay State at runtime.
   ========================================================= */

const MERCHANT_CATALOG = [
    {
        id: "romance", name: "Romance", category: "SPELLBOOK", resource: "GOLD",
        description: "A Spellbook of attraction and encouragement.",
        contents: [
            "Spell: Entice", "Spell: Embolden",
            "Condition: Burned — During exploration, the Player takes 1 damage per movement step for 3 steps. In combat, the Player takes 1 damage per turn for 3 turns."
        ]
    },
    {
        id: "melancholy", name: "Melancholy", category: "SPELLBOOK", resource: "GOLD",
        description: "A Spellbook of fascination and quick movement.",
        contents: [
            "Spell: Enthrall", "Spell: Quickstep",
            "Condition: Befuddled — The Player cannot use Player Class Abilities for 2 turns during combat.",
            "Condition: Confused — When attacking, the Player can accidentally target a friendly Yōma."
        ]
    },
    {
        id: "old_tale", name: "Old Tale", category: "SPELLBOOK", resource: "GOLD",
        description: "A Spellbook of vigilance and inspiration.",
        contents: [
            "Spell: Vigilance", "Spell: Inspired",
            "Condition: Stalwart — The Player receives 1 less damage for 3 turns in battle."
        ]
    },
    {
        id: "devotional", name: "Devotional", category: "SPELLBOOK", resource: "GOLD",
        description: "A Spellbook of restoration and renewal.",
        contents: [
            "Spell: Restore", "Spell: Renew",
            "Condition: Frenzied — Doubles damage dealt and damage received for 3 turns in battle."
        ]
    },
    {
        id: "book_of_poems", name: "Book of Poems", category: "SPELLBOOK", resource: "GOLD",
        description: "A Spellbook of shadow and falconry.",
        contents: [
            "Spell: Shadewalk", "Spell: Falcon",
            "Condition: Dissonance — Companion Yōma feel compelled to attack the Player. Low chance (20%): a Yōma Companion attack on the Player deals 1 damage for 2 turns."
        ]
    },
    {
        id: "modern_meditation", name: "Modern Meditation", category: "SPELLBOOK", resource: "GOLD",
        description: "A Spellbook of samsara and subjugation.",
        contents: [
            "Spell: Samsara", "Spell: Subjugation",
            "Condition: Temperance — Restores 1 MP per movement step and attracts enemies to the Player."
        ]
    },
    {
        id: "loyal_companion", name: "Loyal Companion", category: "SPELLBOOK", resource: "GOLD",
        description: "A Spellbook containing a Dog-exclusive skill.",
        contents: ["Spell: Safeguard (Dog-exclusive)"]
    },
    {
        id: "the_irreverent_scholar", name: "The Irreverent Scholar", category: "SPELLBOOK", resource: "GOLD",
        description: "A Spellbook of provocation and inspiration.",
        contents: [
            "Spell: Instigate", "Spell: Inspire",
            "Condition: Curse Word — Draws aggro to the caster and halves incoming damage for 2 turns."
        ]
    },
    {
        id: "writhing_tome", name: "Writhing Tome", category: "SPELLBOOK", resource: "GOLD",
        description: "A Spellbook containing a Dog-exclusive skill and a Condition.",
        contents: [
            "Spell: Subsume (Dog-exclusive)",
            "Condition: Silenced — Prevents the Player from using Spells and Discipline Skills for 2 turns."
        ]
    },
    {
        id: "ominous_charm",
        name: "Ominous Charm",
        category: "CHARM",
        resource: "TAROT",
        description: "Summons a Raven Yōma.",
        contents: [
            "Companion action: Needle Rain against 2 or more living enemies; otherwise Snipe against one random living enemy.",
            "Falls back to a basic attack if Snipe cannot resolve."
        ]
    },
    {
        id: "spirited_charm",
        name: "Spirited Charm",
        category: "CHARM",
        resource: "TAROT",
        description: "Summons a spirit that aids the party.",
        contents: [
            "At combat round end, restores 1 MP to the Player if below maximum MP."
        ]
    },
    {
        id: "melodious_charm",
        name: "Melodious Charm",
        category: "CHARM",
        resource: "TAROT",
        description: "A companion whose presence strengthens the party.",
        contents: [
            "All companions deal double damage while summoned."
        ]
    },
    {
        id: "loyal_charm",
        name: "Loyal Charm",
        category: "CHARM",
        resource: "TAROT",
        description: "Summons an Inugami.",
        contents: [
            "Gnash against a normal target.",
            "Devour when the target is at 30% HP or less."
        ]
    },
    {
        id: "despicable_charm",
        name: "Despicable Charm",
        category: "CHARM",
        resource: "TAROT",
        description: "A costly and indiscriminate force.",
        contents: [
            "Attempts to collect 1,000 Gold at each of its first 2 combat round-end resolutions.",
            "If a payment fails, or after the second resolution, curses one random living targetable battle participant other than itself for half that target's current HP (rounded up).",
            "Leaves after 2 combat round-end resolutions.",
            "Does nothing and costs nothing outside combat.",
            "Gold cost: 1,000 per resolution."
        ]
    },
    {
        id: "cantankerous_charm",
        name: "Cantankerous Charm",
        category: "CHARM",
        resource: "TAROT",
        description: "A hostile companion that refuses commands.",
        contents: [
            "Cannot be controlled.",
            "Retaliates against all enemies whenever hit by any enemy, dealing 2 damage."
        ]
    },
    {
        id: "unassuming_charm",
        name: "Unassuming Charm",
        category: "CHARM",
        resource: "TAROT",
        description: "Conceals the party through stillness.",
        contents: [
            "Outside-combat stationary cloak is not implemented; detection rules and Stalker interaction remain unresolved.",
            "While summoned in combat, reduces incoming damage to all combatants by 1.",
            "Inventory Invoke reduces random-encounter threshold progress to one quarter for the next 6 successful movement steps."
        ]
    },
    {
        id: "handsome_charm",
        name: "Handsome Charm",
        category: "CHARM",
        resource: "TAROT",
        description: "A companion that favors wealth over experience.",
        contents: [
            "Doubles gold gained from kills.",
            "Halves EXP gained.",
            "Enemies preferentially target the Cursed Mirror while it is alive."
        ]
    }
];

/* =========================================================
   DOM HELPERS
   ========================================================= */

function element(tag, className, text) {
    const node = document.createElement(tag);

    if (className) node.className = className;
    if (text !== undefined && text !== null) {
        node.textContent = String(text);
    }

    return node;
}

function makeMercenaryRifleGraphic(lastElement) {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 280 68");
    svg.setAttribute("class", "xan-bullet-rifle-svg");
    svg.setAttribute("aria-hidden", "true");
    const paths = [
        ["M12 28 L35 28 L47 21 L184 21 L184 26 L225 26 L225 31 L184 31 L184 36 L51 36 L42 31 L12 31 Z", "currentColor"],
        ["M28 28 L28 16 L41 16 L47 21 L47 36 L38 42 L27 42 L27 31 L12 31 L12 28 Z", "currentColor"],
        ["M91 21 L94 11 L145 11 L151 21 Z", "currentColor"],
        ["M105 8 L105 5 L139 5 L139 8 Z", "currentColor"],
        ["M119 36 L139 36 L136 47 L130 47 L130 57 L121 57 L121 47 L115 47 Z", "currentColor"],
        ["M169 36 L180 36 L178 48 L172 48 Z", "currentColor"],
        ["M183 26 L246 26 L246 31 L183 31 Z", "currentColor"],
        ["M246 26 L266 27 L266 30 L246 31 Z", "currentColor"]
    ];
    for (const [d, fill] of paths) {
        const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
        path.setAttribute("d", d);
        path.setAttribute("fill", fill);
        svg.appendChild(path);
    }
    const detail = document.createElementNS("http://www.w3.org/2000/svg", "path");
    detail.setAttribute("class", "rifle-detail");
    detail.setAttribute("d", "M19 30 H37 L45 25 H179 M98 18 H143 M124 40 V53 M174 39 L175 45 M226 28 H259");
    svg.appendChild(detail);
    const wrap = element("div", "xan-bullet-rifle is-" + lastElement, "");
    wrap.setAttribute("role", "img");
    wrap.setAttribute("aria-label", "Sniper rifle silhouette; " + lastElement + " elemental state");
    wrap.appendChild(svg);
    return wrap;
}

function makeMercenaryBulletGraphic(filled) {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 18 30");
    svg.setAttribute("aria-hidden", "true");
    const casing = document.createElementNS("http://www.w3.org/2000/svg", "path");
    casing.setAttribute("d", "M5 28 L5 10 Q5 7 9 2 Q13 7 13 10 L13 28 Z");
    casing.setAttribute("fill", filled ? "currentColor" : "#090909");
    casing.setAttribute("stroke", "currentColor");
    casing.setAttribute("stroke-width", "1.35");
    svg.appendChild(casing);
    const base = document.createElementNS("http://www.w3.org/2000/svg", "path");
    base.setAttribute("d", "M4 25 H14 M6 28 H12");
    base.setAttribute("fill", "none");
    base.setAttribute("stroke", filled ? "#6f5425" : "#302c25");
    base.setAttribute("stroke-width", "1.1");
    svg.appendChild(base);
    if (filled) {
        const highlight = document.createElementNS("http://www.w3.org/2000/svg", "path");
        highlight.setAttribute("d", "M7 10 Q9 5 11 10 L11 22 L7 22 Z");
        highlight.setAttribute("fill", "#f5d98e");
        highlight.setAttribute("opacity", ".72");
        svg.appendChild(highlight);
    }
    return svg;
}

function makeGamblerGlyphNode(glyph) {
    const normalized = String(glyph || "").toLowerCase();
    const pipLayouts = {
        devil: [[5, 5], [15, 15], [25, 25]],
        empress: [[5, 5], [25, 5], [5, 25], [25, 25]],
        tower: [[5, 5], [25, 5], [15, 15], [5, 25], [25, 25]],
        judgement: [[5, 5], [25, 25]],
        hierophant: [[5, 5], [5, 15], [5, 25], [25, 5], [25, 15], [25, 25]],
        fool: []
    };
    const wrapper = element("span", "xan-gambler-round");
    wrapper.setAttribute("role", "img");
    wrapper.setAttribute("aria-label", normalized ? normalized.toUpperCase() : "Unknown glyph");
    if (!Object.prototype.hasOwnProperty.call(pipLayouts, normalized)) {
        wrapper.textContent = normalized === "?" ? "?" : normalized.toUpperCase();
        return wrapper;
    }
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 30 30");
    svg.setAttribute("aria-hidden", "true");
    for (const [cx, cy] of pipLayouts[normalized]) {
        const pip = document.createElementNS("http://www.w3.org/2000/svg", "circle");
        pip.setAttribute("cx", String(cx));
        pip.setAttribute("cy", String(cy));
        pip.setAttribute("r", "2.6");
        pip.setAttribute("fill", "currentColor");
        svg.appendChild(pip);
    }
    wrapper.appendChild(svg);
    return wrapper;
}

function renderGamblerGlyph(node, glyph) {
    while (node.firstChild) node.removeChild(node.firstChild);
    node.appendChild(makeGamblerGlyphNode(glyph));
}

function clear(node) {
    while (node.firstChild) node.removeChild(node.firstChild);
}

function makeSection(title) {
    const section = element("section", "xan-section");
    section.appendChild(element("h3", "xan-section-title", title));
    return section;
}

function makeStat(label, value) {
    const item = element("div", "xan-stat");
    item.appendChild(element("span", "xan-stat-label", label));
    item.appendChild(element("strong", "xan-stat-value", value));
    return item;
}

function makeList(items, emptyText) {
    const list = element("div", "xan-list");

    if (!Array.isArray(items) || items.length === 0) {
        list.appendChild(element("div", "xan-empty", emptyText));
        return list;
    }

    for (const item of items) {
        const row = element("div", "xan-list-item");

        if (typeof item === "string") {
            row.textContent = item;
        } else {
            row.appendChild(element(
                "strong",
                "xan-item-name",
                item.name || item.title || "Unknown"
            ));

            if (item.description) {
                row.appendChild(element(
                    "span",
                    "xan-item-description",
                    item.description
                ));
            }

            if (item.quantity !== undefined) {
                row.appendChild(element(
                    "span",
                    "xan-item-quantity",
                    `×${item.quantity}`
                ));
            }
        }

        list.appendChild(row);
    }

    return list;
}

function makeCommand(label, command, disabled = false) {
    const button = element("button", "xan-command", label);
    button.type = "button";
    button.dataset.command = command;
    button.disabled = Boolean(disabled);
    return button;
}

const CATEGORY_ICON_GLYPHS = Object.freeze({
    ALL: "✧", ACCESSORY: "◯", SPELLBOOK: "▤", CHARMS: "◈", CHARM: "◈",
    TAROT: "▱", "LUCKY TAROT": "▱", TALISMAN: "符", TALISMANS: "符", UNSTABLE_TALISMAN: "符",
    GOLD: "●", CURRENCY: "●", KEY: "⚿", MATERIAL: "◆",
    CONSUMABLE: "◌", OTHER: "✧"
});

function createIconNode(src, glyph, className = "xan-category-icon", category = "OTHER") {
    const normalized = String(category || "OTHER").trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "-");
    const icon = element("span", className + " xan-icon-kind-" + normalized.toLowerCase());
    const fallback = element("span", "xan-icon-fallback", glyph || "✧");
    icon.appendChild(fallback);
    if (typeof src === "string" && src.trim()) {
        const image = element("img", "xan-icon-image");
        image.alt = "";
        image.loading = "lazy";
        image.draggable = false;
        image.addEventListener("load", () => icon.classList.add("has-icon"), { once: true });
        image.addEventListener("error", () => icon.classList.remove("has-icon"), { once: true });
        image.src = src.trim();
        icon.appendChild(image);
    }
    return icon;
}

function getCategoryGlyph(category) {
    const normalized = String(category || "OTHER").trim().toUpperCase();
    return CATEGORY_ICON_GLYPHS[normalized] || "✧";
}

function addCategoryIcon(button, category, src = "") {
    const label = button.textContent;
    button.textContent = "";
    button.appendChild(createIconNode(src, getCategoryGlyph(category), "xan-category-icon", category));
    button.appendChild(document.createTextNode(label));
}

/* =========================================================
   STYLES
   ========================================================= */

function createStyles() {
    const style = element("style");
    style.id = "xanadu-interface-styles";

    style.textContent = `
        #xanadu-interface {
            --xan-bg: #10100f;
            --xan-panel: rgba(22, 21, 18, 0.96);
            --xan-panel-alt: rgba(34, 32, 28, 0.94);
            --xan-border: #494238;
            --xan-text: #ded6c5;
            --xan-muted: #9c927f;
            --xan-accent: #c29a54;
            --xan-health: #8c5149;
            --xan-magic: #637d9b;

            position: absolute;
            inset: 0;
            width: 100%;
            height: 100%;
            display: block;
            overflow: hidden;
            pointer-events: none;
            background: transparent;
            color: var(--xan-text);
            font-family: Georgia, "Times New Roman", serif;
        }

        #xanadu-interface *,
        #xanadu-interface *::before,
        #xanadu-interface *::after {
            box-sizing: border-box;
        }

        #xanadu-interface button,
        #xanadu-interface input {
            font: inherit;
        }

        #xanadu-interface button,
        #xanadu-interface input {
            pointer-events: auto;
        }

        .xan-header {
            position: absolute;
            top: 0;
            left: 0;
            right: 0;
            min-height: 48px;
            display: flex;
            align-items: center;
            gap: 22px;
            padding: 8px 18px 8px 64px;
            background: linear-gradient(
                to bottom,
                rgba(8, 8, 7, 0.88),
                rgba(8, 8, 7, 0.45)
            );
            border-bottom: 1px solid rgba(194, 154, 84, 0.22);
            pointer-events: none;
        }

        .xan-service-gear {
            position: absolute;
            z-index: 30;
            top: 8px;
            left: 8px;
            flex: 0 0 34px;
            width: 34px;
            height: 32px;
            display: grid;
            place-items: center;
            padding: 0;
            color: var(--xan-accent);
            background: rgba(8, 8, 7, .92);
            border: 1px solid var(--xan-border);
            cursor: pointer;
            font: 22px/1 Georgia, serif;
            pointer-events: auto;
        }

        .xan-service-gear:hover,
        .xan-service-gear[aria-expanded="true"] {
            color: #f0dfbd;
            border-color: var(--xan-accent);
            background: #29251e;
        }

        .xan-header[hidden] { display: none !important; }

        .xan-service-tray {
            display: flex;
            flex: 1 1 auto;
            align-items: center;
            justify-content: center;
            gap: 5px;
            min-width: 0;
            pointer-events: auto;
        }

        .xan-service-button {
            min-height: 30px;
            padding: 6px 10px;
            color: var(--xan-muted);
            background: rgba(23, 22, 19, .88);
            border: 1px solid var(--xan-border);
            cursor: pointer;
            font: 9px monospace;
            letter-spacing: 1px;
            white-space: nowrap;
        }

        .xan-service-button:hover,
        .xan-service-button.active {
            color: var(--xan-accent);
            border-color: var(--xan-accent);
            background: #29251e;
        }

        .xan-version { flex: 0 0 auto; margin-left: auto; }

        .xan-title {
            margin: 0;
            color: var(--xan-accent);
            font-size: 19px;
            font-weight: 400;
            letter-spacing: 5px;
        }

        .xan-version {
            color: var(--xan-muted);
            font-family: monospace;
            font-size: 10px;
        }

        .xan-compass { position:absolute; top:152px; left:50%; width:64px; display:flex; flex-direction:column; align-items:center; gap:5px; transform:translateX(-50%); z-index:8; pointer-events:none; }
        .xan-eye-control { position:relative; width:48px; height:48px; display:grid; place-items:center; padding:0; color:#e2c58f; background:radial-gradient(circle,rgba(52,43,29,.98),rgba(12,12,11,.98) 72%); border:2px solid #b9965c; border-radius:50%; box-shadow:inset 0 0 0 3px rgba(0,0,0,.7),0 0 12px rgba(0,0,0,.9); transform:translate(var(--eye-x,0px),var(--eye-y,0px)); transition:transform 420ms cubic-bezier(.18,1.45,.42,1),border-color 120ms ease,box-shadow 120ms ease; pointer-events:auto; cursor:grab; touch-action:none; }
        .xan-eye-control svg { width:28px; height:28px; fill:none; stroke:currentColor; stroke-width:1.8; stroke-linecap:round; stroke-linejoin:round; }
        .xan-eye-control:hover,.xan-eye-control.is-dragging { color:#fff0c9; border-color:#f0d6a0; box-shadow:inset 0 0 0 3px rgba(0,0,0,.7),0 0 17px rgba(210,170,100,.5); } .xan-eye-control.is-dragging { cursor:grabbing; transition:none; }
        .xan-eye-acquisition { position:absolute; z-index:0; left:50%; top:24px; width:70px; height:70px; transform:translate(-50%,-50%); pointer-events:none; }
        .xan-eye-acquisition svg { width:100%; height:100%; overflow:visible; }
        .xan-eye-acquisition line { stroke:rgba(240,214,160,.2); stroke-width:2.4; stroke-linecap:round; transition:stroke .06s linear; }
        .xan-eye-acquisition line.is-filled { stroke:#f0d6a0; filter:drop-shadow(0 0 2px rgba(240,214,160,.7)); }
        .xan-eye-acquisition[hidden] { display:none!important; }
        .xan-eye-direction { min-width:14px; color:#f0d6a0; font:bold 11px/1 monospace; text-align:center; text-shadow:0 2px 5px #000; }
        .xan-eye-tooltip { position:absolute; top:66px; left:50%; width:max-content; max-width:260px; padding:5px 9px; color:#dfd0b2; background:rgba(8,8,7,.92); border:1px solid rgba(194,154,84,.48); font:10px/1.35 monospace; text-align:center; transform:translateX(-50%); }
        .xan-eye-tooltip[hidden],.xan-compass[hidden] { display:none!important; } #xanadu-interface.xan-menu-active > .xan-compass { display:none; }

        .xan-minimap {
            position: absolute;
            top: 58px;
            left: 12px;
            width: 240px;
            height: 190px;
            min-width: 150px;
            min-height: 125px;
            max-width: calc(100% - 24px);
            max-height: calc(100% - 70px);
            display: flex;
            flex-direction: column;
            overflow: hidden;
            resize: both;
            background: rgba(12, 12, 11, .92);
            opacity: var(--xan-minimap-opacity, .88);
            border: 1px solid rgba(194, 154, 84, .72);
            box-shadow: 0 5px 20px rgba(0, 0, 0, .38);
            pointer-events: auto;
            z-index: 5;
        }

        .xan-minimap-bar {
            flex: 0 0 27px;
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
            padding: 3px 7px;
            color: var(--xan-accent);
            background: rgba(8, 8, 7, .94);
            border-bottom: 1px solid var(--xan-border);
            cursor: move;
            user-select: none;
            font: 9px monospace;
            letter-spacing: 1px;
        }

        .xan-minimap-opacity {
            width: 76px;
            height: 14px;
            accent-color: var(--xan-accent);
            cursor: ew-resize;
        }

        .xan-minimap-canvas-wrap {
            flex: 1;
            min-height: 0;
            padding: 6px;
        }

        .xan-minimap-canvas {
            display: block;
            width: 100%;
            height: 100%;
            image-rendering: pixelated;
        }

        #xanadu-interface.xan-menu-active > .xan-minimap, #xanadu-interface.xan-menu-active > .xan-minimap-glyph { display:none; }
        .xan-minimap[hidden], .xan-minimap-glyph[hidden] { display:none!important; }
        .xan-minimap-toggle { width:22px;height:20px;padding:0;color:var(--xan-muted);background:transparent;border:1px solid var(--xan-border);cursor:pointer;font:15px/1 Georgia,serif; }
        .xan-minimap-toggle:hover { color:var(--xan-accent);border-color:var(--xan-accent); }
        .xan-minimap-glyph { position:absolute;top:58px;left:12px;width:38px;height:38px;padding:0;display:grid;place-items:center;color:var(--xan-accent);background:rgba(12,12,11,.96);border:1px solid rgba(194,154,84,.82);box-shadow:0 4px 14px rgba(0,0,0,.45);cursor:grab;font:21px/1 monospace;touch-action:none;pointer-events:auto;z-index:6; }
        .xan-minimap-glyph:active { cursor:grabbing; }
        .xan-minimap-glyph:hover,.xan-minimap-glyph:focus-visible { color:#f0dfbd;border-color:var(--xan-accent);outline:none; }

        .xan-service-pane {
            position: absolute;
            z-index: 20;
            top: 56px;
            left: 50%;
            width: min(760px, calc(100% - 36px));
            display: flex;
            flex-direction: column;
            transform: translateX(-50%);
            max-height: calc(100% - 72px);
            overflow: hidden;
            background: var(--xan-panel);
            border: 1px solid var(--xan-accent);
            box-shadow: 0 10px 32px rgba(0, 0, 0, .62);
            pointer-events: auto;
        }

        .xan-service-pane[hidden] { display: none; }

        .xan-service-pane-heading {
            flex: 0 0 auto;
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 12px;
            min-height: 36px;
            padding: 6px 10px;
            color: var(--xan-accent);
            background: rgba(8, 8, 7, .96);
            border-bottom: 1px solid var(--xan-border);
            font: 10px monospace;
            letter-spacing: 2px;
        }

        .xan-service-close {
            width: 25px;
            height: 24px;
            color: var(--xan-muted);
            background: transparent;
            border: 1px solid var(--xan-border);
            cursor: pointer;
            font: 16px Georgia, serif;
            line-height: 1;
        }

        .xan-service-close:hover { color: var(--xan-accent); border-color: var(--xan-accent); }

        .xan-service-content {
            min-height: 0;
            overflow-y: auto;
            overscroll-behavior: contain;
            padding: 12px;
            scrollbar-width: thin;
            scrollbar-color: #625440 transparent;
        }

        .xan-status-session-toggle {
            width: 30px;
            height: 30px;
            margin: 10px 0 0;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            color: var(--xan-accent);
            background: rgba(8, 8, 7, .94);
            border: 1px solid var(--xan-border);
            cursor: pointer;
            font: 17px Georgia, serif;
        }

        .xan-status-session-toggle:hover,
        .xan-status-session-toggle[aria-expanded="true"] {
            border-color: var(--xan-accent);
            background: #29251e;
        }

        .xan-status-session-submenu {
            margin-top: 10px;
        }

        .xan-service-content > .xan-panel-title { display: none; }

        .xan-service-placeholder {
            padding: 22px 14px;
            color: var(--xan-muted);
            background: var(--xan-panel-alt);
            border: 1px solid var(--xan-border);
            font: 11px monospace;
            line-height: 1.6;
            text-align: center;
            letter-spacing: 1px;
        }

        .xan-sidebar { position:absolute;top:48px;right:0;bottom:0;width:310px;max-width:42vw;display:flex;flex-direction:column;min-height:0;overflow:hidden;background:var(--xan-panel);border-left:1px solid var(--xan-border);pointer-events:auto;transition:width 180ms ease;z-index:7; }
        .xan-sidebar-toggle { flex:0 0 30px;min-height:30px;width:100%;padding:5px 8px;color:var(--xan-accent);background:rgba(8,8,7,.96);border:0;border-bottom:1px solid var(--xan-border);cursor:pointer;font:9px monospace;letter-spacing:1.5px;text-align:left; }
        .xan-sidebar-toggle:hover { background:#29251e; }
        .xan-sidebar.is-collapsed { width:34px;max-width:34px; }
        .xan-sidebar.is-collapsed .xan-sidebar-toggle { flex-basis:100%;height:100%;writing-mode:vertical-rl;text-align:center;letter-spacing:2px;border-bottom:0;border-left:1px solid var(--xan-border); }
        .xan-sidebar.is-collapsed .xan-nav,.xan-sidebar.is-collapsed .xan-panel { display:none; }

        .xan-vitals {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 7px;
            padding: 9px;
            border-bottom: 1px solid var(--xan-border);
        }

        .xan-vital-card {
            min-width: 0;
            padding: 8px;
            background: var(--xan-panel-alt);
            border: 1px solid var(--xan-border);
        }

        .xan-vital-title {
            margin: 0 0 7px;
            color: var(--xan-accent);
            font-size: 11px;
            letter-spacing: 1px;
        }

        .xan-vital-line {
            display: flex;
            justify-content: space-between;
            gap: 4px;
            margin: 5px 0;
            font-family: monospace;
            font-size: 10px;
        }

        .xan-bar {
            height: 5px;
            margin-top: 4px;
            overflow: hidden;
            background: #080808;
        }

        .xan-bar-fill {
            height: 100%;
            transition: width 120ms linear;
        }

        .xan-hp-fill { background: var(--xan-health); }
        .xan-mp-fill { background: var(--xan-magic); }
        .xan-gp-fill { background: var(--xan-accent); }

        .xan-nav {
            display: grid;
            grid-template-columns: 1fr;
            gap: 5px;
            padding: 9px;
            border-bottom: 1px solid var(--xan-border);
        }

        .xan-nav button {
            min-height: 32px;
            padding: 6px 3px;
            color: var(--xan-muted);
            background: #171613;
            border: 1px solid var(--xan-border);
            cursor: pointer;
            font-size: 10px;
            letter-spacing: 1px;
        }

        .xan-nav button:hover,
        .xan-nav button.active {
            color: var(--xan-accent);
            border-color: var(--xan-accent);
            background: #29251e;
        }

        .xan-panel {
            flex: 1;
            min-height: 0;
            overflow-y: auto;
            overscroll-behavior: contain;
            padding: 12px;
            scrollbar-width: thin;
            scrollbar-color: #625440 transparent;
        }

        .xan-panel-title {
            margin: 0 0 12px;
            padding-bottom: 8px;
            color: var(--xan-accent);
            border-bottom: 1px solid var(--xan-border);
            font-size: 15px;
            letter-spacing: 2px;
        }

        .xan-section { margin-bottom: 16px; }

        .xan-section-title {
            margin: 0 0 8px;
            color: var(--xan-muted);
            font-size: 10px;
            letter-spacing: 2px;
        }

        .xan-stats-grid {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 6px;
        }

        .xan-stat {
            display: flex;
            justify-content: space-between;
            gap: 8px;
            padding: 7px;
            background: var(--xan-panel-alt);
            border: 1px solid #39352e;
            font-size: 11px;
        }

        .xan-stat-label { color: var(--xan-muted); }

        .xan-stat-value {
            color: var(--xan-text);
            font-family: monospace;
        }

        .xan-list {
            display: flex;
            flex-direction: column;
            gap: 5px;
        }

        .xan-list-item {
            display: flex;
            flex-direction: column;
            gap: 3px;
            padding: 8px;
            background: var(--xan-panel-alt);
            border: 1px solid #39352e;
            font-size: 12px;
        }

        .xan-item-name { color: var(--xan-text); }

        .xan-item-description,
        .xan-empty {
            color: var(--xan-muted);
            font-size: 11px;
        }

        .xan-item-quantity { color: var(--xan-accent); }

        .xan-gambler-miser-actions {
            grid-template-columns: repeat(3, minmax(0, 1fr));
            gap: 7px;
            margin-bottom: 10px;
        }

        .xan-gambler-action {
            min-height: 68px;
            flex-direction: column;
            gap: 3px;
            padding: 6px 3px;
        }

        .xan-gambler-action-glyph {
            font-family: system-ui, sans-serif;
            font-size: 25px;
            line-height: 1.1;
            letter-spacing: 0;
        }

        .xan-gambler-action-label {
            font: 9px monospace;
            letter-spacing: 1px;
        }

        .xan-gambler-bribe-back {
            width: 100%;
            margin: 5px 0 9px;
        }

        .xan-gambler-bribe-cost-menu {
            display: grid;
            grid-template-columns: minmax(0, 1fr);
            gap: 6px;
            margin: 7px 0 12px;
        }

        .xan-gambler-bribe-cost-menu > .xan-command {
            min-height: 40px;
            flex-direction: row;
            justify-content: space-between;
            padding: 8px 12px;
        }

        .xan-gambler-bribe-chance {
            color: var(--xan-muted);
            font: 9px monospace;
            letter-spacing: .5px;
        }

        .xan-command-grid {
            display: grid;
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 6px;
        }

        .xan-hunt-collection-grid {
            display: grid;
            grid-template-columns: repeat(3, minmax(0, 1fr));
            gap: 7px;
            width: min(100%, 330px);
            margin: 8px auto 10px;
        }

        .xan-hunt-hide-slot {
            display: flex;
            align-items: center;
            justify-content: center;
            aspect-ratio: 1 / 1;
            min-width: 0;
            border: 1px solid var(--xan-border);
            background: rgba(18, 16, 13, .88);
        }

        .xan-hunt-hide-slot.is-filled {
            border-color: rgba(190, 166, 126, .72);
            background: linear-gradient(145deg, #30291f, #171512);
        }

        .xan-hunt-hide-slot.is-empty { opacity: .45; }

        .xan-hunt-hide-glyph {
            color: var(--xan-accent);
            font: 700 30px/1 serif;
            text-shadow: 0 1px 5px rgba(0, 0, 0, .7);
        }

        .xan-hunt-collection-legend {
            display: flex;
            justify-content: center;
            flex-wrap: wrap;
            gap: 10px;
            margin: 4px 0 8px;
        }

        .xan-hunt-collection-key {
            display: inline-flex;
            align-items: center;
            gap: 4px;
            color: var(--xan-muted);
            font: 9px monospace;
        }

        .xan-hunt-collection-key b {
            color: var(--xan-accent);
            font-size: 14px;
        }

        .xan-options-tabs {
            display: flex;
            flex-wrap: wrap;
            gap: 5px;
            margin: 0 0 14px;
            padding: 0 0 9px;
            border-bottom: 1px solid var(--xan-border);
        }

        .xan-options-tab {
            flex: 1 1 118px;
            min-width: 0;
            min-height: 34px;
            padding: 7px 9px;
            color: var(--xan-muted);
            background: #171613;
            border: 1px solid var(--xan-border);
            cursor: pointer;
            font: 9px monospace;
            letter-spacing: .7px;
            line-height: 1.25;
        }

        .xan-options-tab:hover,
        .xan-options-tab.is-selected {
            color: var(--xan-accent);
            border-color: var(--xan-accent);
            background: #29251e;
        }

        .xan-options-content {
            min-width: 0;
            padding: 10px;
            border: 1px solid var(--xan-border);
            background: rgba(12, 11, 9, .48);
        }
        .xan-audio-controls{display:flex;flex-direction:column;gap:12px}.xan-audio-row{display:grid;grid-template-columns:82px minmax(70px,1fr) 42px;align-items:center;gap:10px;padding:7px 0;border-bottom:1px solid rgba(120,105,82,.2);color:#d6c9ae;font:10px monospace;letter-spacing:1px}.xan-audio-row input[type="range"]{width:100%;accent-color:#c29a54;cursor:pointer}.xan-audio-value{color:#d6ad58;text-align:right;font:10px monospace}.xan-audio-mute{align-self:flex-start;min-width:112px;padding:8px 12px;color:#b8aa91;background:#211f1a;border:1px solid #494238;font:10px monospace;letter-spacing:1px;cursor:pointer}.xan-audio-mute[aria-pressed="true"],.xan-audio-mute:hover{color:#fff0c9;border-color:#c29a54;background:#29251e}.xan-audio-unavailable{color:#a99b83;font:11px/1.5 monospace}

        @media (max-width: 600px) {
            .xan-options-tabs { gap: 4px; }
            .xan-options-tab { flex-basis: 30%; padding: 7px 5px; font-size: 8px; }
        }

        .xan-command-grid > .xan-command {
            width: 100%;
            min-width: 0;
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            justify-content: center;
            gap: 5px;
            text-align: center;
            line-height: 1.25;
            white-space: normal;
            overflow-wrap: anywhere;
        }

        .xan-command img,
        .xan-command svg,
        .xan-command .xan-category-icon {
            flex: 0 0 auto;
            max-width: 1.25rem;
            max-height: 1.25rem;
            object-fit: contain;
        }

        .xan-ability-row {
            display: flex;
            flex-direction: row;
            gap: 6px;
            overflow-x: auto;
            padding-bottom: 4px;
            white-space: nowrap;
        }

        .xan-ability-row .xan-command {
            flex: 0 0 auto;
            min-width: 76px;
        }

        .xan-command {
            min-height: 36px;
            padding: 7px;
            color: var(--xan-text);
            background: #24211c;
            border: 1px solid var(--xan-border);
            cursor: pointer;
            font-size: 10px;
            letter-spacing: 1px;
        }

        .xan-command:hover:not(:disabled) {
            color: var(--xan-accent);
            border-color: var(--xan-accent);
        }

        .xan-fusion-slots { display:grid; grid-template-columns:1fr 1fr; gap:8px; margin:10px 0; }
        .xan-fusion-slot { min-height:104px; display:flex; flex-direction:column; justify-content:center; gap:7px; padding:10px; color:var(--xan-muted); background:rgba(8,8,7,.72); border:1px dashed #766344; text-align:center; font:10px monospace; letter-spacing:1px; }
        .xan-fusion-slot.is-filled { color:var(--xan-text); border-style:solid; border-color:var(--xan-accent); }
        .xan-fusion-slot.is-over { background:#302719; border-color:#e0bd7d; }
        .xan-fusion-slot-name { color:var(--xan-accent); font:13px Georgia,serif; letter-spacing:.3px; }
        .xan-fusion-preview { margin:12px 0; padding:10px; background:rgba(28,25,20,.8); border:1px solid var(--xan-border); color:var(--xan-muted); font:10px/1.5 monospace; }
        .xan-dog-embody-portrait { width:86px; height:86px; flex:0 0 86px; filter:drop-shadow(0 2px 5px rgba(0,0,0,.42)); }
        .xan-dog-discipline-heading { margin:16px 0 8px; padding-bottom:6px; color:var(--xan-accent); border-bottom:1px solid var(--xan-border); font:11px monospace; letter-spacing:1.5px; }
        .xan-transfer-capability { margin:10px 0 6px; padding:9px 10px; color:var(--xan-accent); background:rgba(28,25,20,.8); border:1px solid var(--xan-border); font:10px monospace; letter-spacing:1px; }
        .xan-transfer-capability.is-locked { color:#716b60; border-color:rgba(112,105,93,.3); background:rgba(8,8,7,.48); }
        .xan-transfer-slot { min-height:76px; display:flex; flex-direction:column; justify-content:center; gap:7px; margin:8px 0; padding:12px; color:var(--xan-muted); background:rgba(8,8,7,.72); border:1px dashed #766344; text-align:center; font:10px monospace; letter-spacing:1px; }
        .xan-transfer-slot.is-locked { color:#625e56; border-color:rgba(112,105,93,.3); background:rgba(8,8,7,.42); }
        .xan-transfer-slot.is-over { color:var(--xan-text); background:#302719; border-color:#e0bd7d; }
        .xan-transfer-slot.is-filled { color:var(--xan-text); border-style:solid; border-color:var(--xan-accent); }
        .xan-transfer-slot strong { color:var(--xan-accent); font:13px Georgia,serif; letter-spacing:.3px; }
        .xan-transfer-prompt { margin:10px 0; padding:10px; background:rgba(28,25,20,.8); border:1px solid var(--xan-border); color:var(--xan-muted); font:10px/1.5 monospace; }
        .xan-transfer-prompt-title { margin-bottom:7px; color:var(--xan-accent); letter-spacing:1px; }
        .xan-door-prompt { position:absolute; inset:0; z-index:1600; display:grid; place-items:center; padding:18px; background:rgba(0,0,0,.72); pointer-events:auto; }
        .xan-door-prompt-card { width:min(420px,100%); padding:18px; background:rgba(18,17,15,.98); border:1px solid var(--xan-accent); box-shadow:0 16px 48px rgba(0,0,0,.72); }
        .xan-door-prompt-kicker { margin-bottom:10px; color:var(--xan-accent); font:10px monospace; letter-spacing:2px; }
        .xan-door-prompt-message { color:var(--xan-text); font:14px/1.5 Georgia,serif; }
        .xan-door-prompt-question { margin-top:14px; color:var(--xan-muted); font:11px monospace; }
        .xan-door-prompt-actions { display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-top:16px; }
        .xan-door-prompt-actions button { min-height:38px; border:1px solid var(--xan-border); background:#29251e; color:var(--xan-text); cursor:pointer; font:11px monospace; letter-spacing:1px; }
        .xan-door-prompt-actions button:first-child { border-color:var(--xan-accent); color:var(--xan-accent); }
        .xan-product[draggable="true"] { cursor:grab; }
        .xan-product.is-fusion-source { border-color:var(--xan-accent); }

        .xan-command:disabled {
            opacity: .35;
            cursor: not-allowed;
        }

        /* MERCHANT STOREFRONT */

        .xan-shop {
            display: flex;
            flex-direction: column;
            gap: 10px;
        }

        .xan-shop-banner {
            padding: 12px;
            background:
                linear-gradient(135deg, #302719, #191713 75%);
            border: 1px solid #665236;
        }

        .xan-shop-kicker {
            margin-bottom: 5px;
            color: var(--xan-accent);
            font-family: monospace;
            font-size: 9px;
            letter-spacing: 2px;
        }

        .xan-shop-heading {
            margin: 0;
            color: #e7dcc6;
            font-size: 18px;
            font-weight: normal;
            letter-spacing: 1px;
        }

        .xan-shop-subtitle {
            margin-top: 5px;
            color: var(--xan-muted);
            font-size: 11px;
            line-height: 1.45;
        }

        .xan-shop-balance {
            display: flex;
            justify-content: space-between;
            align-items: center;
            gap: 8px;
            padding: 8px 10px;
            background: #171613;
            border: 1px solid var(--xan-border);
            font-family: monospace;
            font-size: 11px;
        }

        .xan-shop-balance strong {
            color: var(--xan-accent);
            font-weight: normal;
        }

        .xan-shop-search {
            width: 100%;
            min-height: 35px;
            padding: 8px 10px;
            color: var(--xan-text);
            background: #11110f;
            border: 1px solid var(--xan-border);
            outline: none;
            font-size: 11px;
        }

        .xan-shop-search:focus {
            border-color: var(--xan-accent);
        }

        .xan-shop-search::placeholder {
            color: #817968;
        }

        .xan-shop-categories {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(70px, 1fr));
            gap: 4px;
        }

        .xan-shop-category {
            min-height: 31px;
            padding: 5px 3px;
            color: var(--xan-muted);
            background: #191815;
            border: 1px solid var(--xan-border);
            cursor: pointer;
            font-size: 9px;
            letter-spacing: 1px;
        }

        .xan-shop-category.active,
        .xan-shop-category:hover {
            color: var(--xan-accent);
            border-color: var(--xan-accent);
            background: #29251e;
        }

        .xan-category-icon,
        .xan-icon-fallback {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            flex: 0 0 auto;
        }

        .xan-category-icon {
            width: 22px; height: 22px; margin-right: 6px; vertical-align: middle;
            color: #d5ad62; background: transparent; border: 1px solid rgba(213,173,98,.55);
            border-radius: 3px; font-size: 15px;
        }
        .xan-icon-fallback { position: relative; color: #d5ad62; line-height: 1; }
        .xan-icon-kind-spellbook { background: #263f68; border-color: #48648e; }
        .xan-icon-kind-spellbook .xan-icon-fallback { font-size: 0; width: 15px; height: 12px; }
        .xan-icon-kind-spellbook .xan-icon-fallback::before {
            content: ""; position: absolute; inset: 1px 0 0;
            background: linear-gradient(90deg, transparent 46%, #d5ad62 47%, #d5ad62 53%, transparent 54%);
            border: 2px solid #d5ad62; border-radius: 2px 4px 2px 2px;
        }
        .xan-equipment-layout { display:flex; flex-direction:column; align-items:center; gap:18px; padding:14px 8px 18px; }
        .xan-equipment-row { display:flex; justify-content:center; align-items:flex-start; gap:clamp(28px,8vw,76px); width:100%; }
        .xan-equipment-row-head, .xan-equipment-row-rings { min-height:104px; }
        .xan-equipment-row-lower { gap:clamp(12px,4vw,34px); }
        .xan-equipment-slot { display:flex; flex-direction:column; align-items:center; gap:5px; width:96px; min-height:96px; padding:8px 5px; border:1px solid rgba(213,173,98,.42); border-radius:5px; background:rgba(39,29,22,.82); color:var(--xan-text); text-align:center; }
        .xan-equipment-slot.is-equipped { border-color:#d5ad62; background:rgba(73,51,35,.9); }
        .xan-equipment-glyph { display:grid; place-items:center; width:46px; height:46px; border:2px solid #d5ad62; border-radius:5px; color:#e0bd77; background:#493323; font:26px/1 Georgia,serif; }
        .xan-equipment-slot-name { color:var(--xan-muted); font:10px monospace; letter-spacing:.06em; }
        .xan-equipment-item-name { color:var(--xan-text); font-size:11px; line-height:1.2; overflow-wrap:anywhere; }
        .xan-equipment-item-stat { color:var(--xan-muted); font:10px monospace; }
        .xan-equipment-slot .xan-command { margin-top:3px; padding:4px 7px; font-size:9px; }
        .xan-equipment-row-head .xan-equipment-slot { width:110px; }
        .xan-equipment-row-lower .xan-equipment-slot { width:88px; }
        @media (max-width:480px) { .xan-equipment-row { gap:18px; } .xan-equipment-row-lower { gap:7px; } .xan-equipment-slot { width:88px; } .xan-equipment-row-lower .xan-equipment-slot { width:82px; } }
        .xan-icon-kind-accessory { background: #493323; border-color: #76543a; }
        .xan-icon-kind-accessory .xan-icon-fallback {
            width: 13px; height: 13px; border: 3px solid #d5ad62; border-radius: 50%; font-size: 0;
        }
        .xan-icon-kind-tarot, .xan-icon-kind-lucky-tarot { background: #43264f; border-color: #754b83; }
        .xan-icon-kind-tarot .xan-icon-fallback, .xan-icon-kind-lucky-tarot .xan-icon-fallback {
            width: 13px; height: 17px; font-size: 0; background: #d5ad62;
            clip-path: polygon(50% 0, 88% 13%, 88% 78%, 50% 100%, 12% 78%, 12% 13%);
        }
        .xan-icon-kind-talisman, .xan-icon-kind-talismans { background: #672b2b; border-color: #914444; }
        .xan-icon-kind-talisman .xan-icon-fallback, .xan-icon-kind-talismans .xan-icon-fallback {
            min-width: 12px; height: 17px; padding: 1px; border: 1px solid #d5ad62;
            color: #d5ad62; font-size: 11px; font-family: Georgia, serif; line-height: 14px;
        }
        .xan-icon-kind-gold, .xan-icon-kind-currency { background: transparent; border: 0; border-radius: 50%; }
        .xan-icon-kind-gold .xan-icon-fallback, .xan-icon-kind-currency .xan-icon-fallback {
            width: 15px; height: 15px; border: 2px solid #d5ad62; border-radius: 50%;
            font-size: 0; box-shadow: inset 0 0 0 2px rgba(213,173,98,.25);
        }
        .xan-icon-kind-gold .xan-icon-fallback::after, .xan-icon-kind-currency .xan-icon-fallback::after {
            content: "¤"; font: 10px Georgia,serif; color: #d5ad62;
        }

        .xan-icon-image {
            display: none;
            width: 100%;
            height: 100%;
            object-fit: contain;
        }

        .has-icon .xan-icon-image { display: block; }
        .has-icon .xan-icon-fallback { display: none; }

        .xan-inventory-sort {
            width: 100%;
            min-height: 31px;
            padding: 5px 8px;
            color: var(--xan-muted);
            background: #191815;
            border: 1px solid var(--xan-border);
            font: 10px monospace;
        }

        .xan-inventory-sort:focus { border-color: var(--xan-accent); }

        .xan-shop-results {
            display: flex;
            justify-content: space-between;
            color: var(--xan-muted);
            font-family: monospace;
            font-size: 9px;
            letter-spacing: 1px;
        }

        .xan-shop-grid {
            display: grid;
            grid-template-columns: repeat(auto-fill, 68px);
            gap: 12px;
            align-items: start;
            overflow: visible;
        }
        .xan-product {
            position: relative;
            box-sizing: border-box;
            width: 68px;
            height: 68px;
            min-width: 68px;
            min-height: 68px;
            display: flex;
            flex-direction: column;
            padding: 0;
            cursor: pointer;
            background: #1b1915;
            border: 1px solid #494238;
        }
        .xan-product-art {
            box-sizing: border-box;
            width: 100%;
            height: 100%;
            min-height: 0;
            flex: 1;
            padding: 5px;
            border: 0;
        }
        .xan-product-body {
            display: none;
            position: fixed;
            z-index: 1000;
            top: 8px;
            left: 8px;
            width: 220px;
            max-width: min(260px, calc(100vw - 16px));
            max-height: calc(100vh - 16px);
            overflow-x: hidden;
            overflow-y: auto;
            overscroll-behavior: contain;
            scrollbar-width: thin;
            scrollbar-color: #625440 transparent;
            box-sizing: border-box;
            background: rgba(12,12,11,.98);
            border: 1px solid var(--xan-accent);
            box-shadow: 0 8px 24px rgba(0,0,0,.65);
            pointer-events: auto;
        }
        .xan-product-body.is-open { display: flex; }
        .xan-product-body.is-open .xan-command,
        .xan-product-body.is-open .xan-product-buy { display: block; }
        .xan-product.selected { border-color: var(--xan-accent); }
        .xan-product-payment { margin-top: 4px; }
        .xan-product-quantity { position:absolute; top:2px; right:3px; z-index:2; padding:2px 4px; color:#11100e; background:var(--xan-accent); font: bold 9px monospace; }
        .xan-shop-category::before { content:"✧"; margin-right:5px; color:var(--xan-accent); }
        .xan-shop-category[data-inventory-category="ACCESSORY"]::before { content:"◇"; }
        .xan-shop-category[data-inventory-category="SPELLBOOK"]::before { content:"▤"; }
        .xan-shop-category[data-inventory-category="CHARM"]::before { content:"◈"; }
        .xan-shop-category[data-inventory-category="TAROT"]::before,
        .xan-shop-category[data-inventory-category="LUCKY TAROT"]::before { content:"▱"; }
        .xan-shop-category[data-inventory-category="TALISMAN"]::before,
        .xan-shop-category[data-inventory-category="TALISMANS"]::before { content:"◉"; }
        .xan-shop-category[data-inventory-category="GOLD"]::before,
        .xan-shop-category[data-inventory-category="CURRENCY"]::before { content:"¤"; }
        .xan-shop-category[data-inventory-category="MATERIAL"]::before { content:"◆"; }
        .xan-shop-category[data-inventory-category="CONSUMABLE"]::before { content:"◌"; }


        .xan-product {
            min-width: 0;
            display: flex;
            flex-direction: column;
            background: #1b1915;
            border: 1px solid #494238;
        }

        .xan-product-art {
            min-height: 0;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 5px;
            background:
                radial-gradient(ellipse at center, #393022 0%, #211e18 65%, #171613 100%);
            border-bottom: 0;
            color: #c29a54;
            font-size: 27px;
            text-shadow: 0 2px 12px rgba(194,154,84,.25);
        }

        .xan-product-art.charm {
            color: #9cabb0;
            background:
                radial-gradient(ellipse at center, #293238 0%, #1c2020 65%, #171613 100%);
        }

        .xan-product-art .xan-product-icon {
            width: 100%;
            height: 100%;
            display: flex;
            align-items: center;
            justify-content: center;
        }

        .xan-product-art .xan-icon-fallback {
            width: 100%;
            height: 100%;
        }

        .xan-product-art .xan-icon-image {
            width: 100%;
            height: 100%;
        }

        .xan-product-body {
            flex: initial;
            flex-direction: column;
            gap: 6px;
            padding: 8px;
        }

        .xan-product-type {
            color: var(--xan-accent);
            font-family: monospace;
            font-size: 8px;
            letter-spacing: 1px;
        }

        .xan-product-rarity {
            color: var(--xan-muted);
            font-family: monospace;
            font-size: 8px;
            letter-spacing: .7px;
        }

        .xan-product-name {
            min-height: 30px;
            margin: 0;
            color: var(--xan-text);
            font-size: 12px;
            line-height: 1.25;
            font-weight: normal;
        }

        .xan-product-description {
            color: var(--xan-muted);
            font-size: 10px;
            line-height: 1.4;
        }

        .xan-product-details {
            margin: 2px 0;
            padding: 0 0 0 13px;
            color: #b6ad9d;
            font-size: 9px;
            line-height: 1.4;
        }

        .xan-product-details li {
            margin: 0 0 4px;
        }

        .xan-product-payment {
            margin-top: auto;
            padding-top: 7px;
            border-top: 1px solid #39352e;
            color: var(--xan-muted);
            font-family: monospace;
            font-size: 9px;
        }

        .xan-product-payment strong {
            display: block;
            margin-top: 3px;
            color: var(--xan-accent);
            font-size: 11px;
            font-weight: normal;
        }

        .xan-product-buy {
            width: 100%;
            min-height: 30px;
            margin-top: 7px;
            padding: 6px;
            color: var(--xan-muted);
            background: #24211c;
            border: 1px solid #494238;
            font-size: 9px;
            letter-spacing: 1px;
            cursor: not-allowed;
        }

        .xan-product-buy:disabled {
            opacity: .65;
        }

        .xan-item-context {
            position: sticky;
            bottom: 8px;
            z-index: 5;
            grid-column: 1 / -1;
            padding: 12px;
            background: rgba(12, 12, 11, 0.98);
            border: 1px solid var(--xan-accent);
            box-shadow: 0 8px 24px rgba(0,0,0,.55);
        }
        .xan-item-context-heading { margin: 0 0 5px; color: var(--xan-accent); font-size: 13px; font-weight: normal; letter-spacing: 2px; }
        .xan-item-context-copy { margin: 0 0 10px; color: var(--xan-muted); font-size: 10px; line-height: 1.45; }
        .xan-item-context-actions { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; }
        .xan-item-context-content { margin: 8px 0 10px; padding-left: 16px; color: #b6ad9d; font-size: 10px; line-height: 1.5; }

        .xan-shop-empty {
            grid-column: 1 / -1;
            padding: 18px 10px;
            color: var(--xan-muted);
            text-align: center;
            background: #171613;
            border: 1px solid var(--xan-border);
            font-size: 11px;
        }

        .xan-shop-note {
            padding: 8px;
            color: var(--xan-muted);
            background: rgba(0,0,0,.2);
            border-left: 2px solid var(--xan-accent);
            font-size: 10px;
            line-height: 1.45;
        }

               /* EVENT LOG */

        .xan-utility-box { position:absolute; top:258px; left:12px; width:310px; height:calc(min(42vh, 360px) - 40px); min-width:220px; min-height:140px; max-width:calc(100% - 14px); max-height:calc(100% - 62px); display:flex; flex-direction:column; overflow:hidden; resize:both; background:rgba(12,12,11,.94); border:1px solid rgba(73,66,56,.8); box-shadow:0 8px 24px rgba(0,0,0,.28); pointer-events:auto; z-index:9; }
        .xan-utility-box[hidden], .xan-utility-view[hidden] { display:none!important; }
        .xan-utility-tabs { display:flex; flex:0 0 auto; gap:4px; padding:6px 8px; border-bottom:1px solid rgba(73,66,56,.8); }
        .xan-utility-tabs button { flex:1; padding:6px 8px; color:#b8aa91; background:#211f1a; border:1px solid #494238; font:10px monospace; letter-spacing:1px; cursor:pointer; }
        .xan-utility-tabs button.active { color:#f0d6a0; border-color:#c29a54; }
        .xan-utility-view { display:flex; flex:1; min-height:0; flex-direction:column; }
        .xan-log { position:relative; inset:auto; width:100%; height:100%; min-width:0; min-height:0; max-width:none; max-height:none; display:flex; flex:1; flex-direction:column; overflow:hidden; resize:none; background:transparent; border:0; box-shadow:none; pointer-events:auto; z-index:auto; }
        .xan-combat-data { flex:1; overflow:auto; padding:10px 12px; color:#ded6c5; font:11px/1.5 monospace; }
        .xan-combat-data-name { color:#d6ad58; font-size:13px; letter-spacing:1px; margin-bottom:8px; }
        .xan-combat-data-row { display:flex; justify-content:space-between; gap:12px; padding:5px 0; border-bottom:1px solid rgba(120,105,82,.18); }
        .xan-combat-data-label { color:#938873; }

        .xan-log[hidden],
        .xan-log-glyph[hidden] {
            display: none !important;
        }

        .xan-logbook-glyph{position:absolute;z-index:30;top:8px;left:48px;width:34px;height:32px;display:grid;place-items:center;padding:0;color:#d6ad58;background:rgba(8,8,7,.92);border:1px solid #494238;cursor:pointer;pointer-events:auto}.xan-logbook-glyph svg{width:23px;height:23px;display:block;fill:none;stroke:currentColor;stroke-width:1.65;stroke-linecap:round;stroke-linejoin:round}
        .xan-logbook-glyph:hover,.xan-logbook-glyph[aria-expanded="true"]{color:#fff0c9;border-color:#c29a54;background:#29251e}
        .xan-audio-glyph{position:absolute;z-index:30;top:8px;left:88px;width:34px;height:32px;display:grid;place-items:center;padding:0;color:#d6ad58;background:rgba(8,8,7,.92);border:1px solid #494238;cursor:pointer;pointer-events:auto}.xan-audio-glyph svg{width:23px;height:23px;display:block;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}.xan-audio-glyph:hover,.xan-audio-glyph[aria-expanded="true"]{color:#fff0c9;border-color:#c29a54;background:#29251e}
        .xan-diagnostics-fps{position:absolute;z-index:30;top:8px;left:128px;padding:8px 9px;background:rgba(8,8,7,.92);border:1px solid #494238;color:#d6ad58;font:10px monospace;pointer-events:none}
        .xan-logbook{position:absolute;z-index:29;top:56px;left:50%;transform:translateX(-50%);width:min(760px,calc(100% - 28px));height:min(560px,calc(100% - 90px));display:flex;flex-direction:column;background:rgba(17,16,14,.98);border:1px solid #8c7045;box-shadow:0 12px 38px rgba(0,0,0,.72);pointer-events:auto}
        .xan-logbook[hidden]{display:none!important}.xan-logbook-head{display:flex;align-items:center;justify-content:space-between;padding:10px 14px;color:#d6ad58;border-bottom:1px solid #494238;letter-spacing:3px;font:12px monospace}
        .xan-logbook-close{background:none;border:0;color:#d6ad58;font-size:23px;cursor:pointer}.xan-logbook-tabs,.xan-logbook-subtabs{display:flex;gap:4px;padding:8px 10px;border-bottom:1px solid #39342b;flex-wrap:wrap}
        .xan-logbook-tabs button,.xan-logbook-subtabs button,.xan-logbook-actions button{padding:6px 10px;background:#211f1a;border:1px solid #494238;color:#b8aa91;font:10px monospace;letter-spacing:1px;cursor:pointer}
        .xan-logbook-tabs button.active,.xan-logbook-subtabs button.active,.xan-logbook-actions button:hover{color:#f0d6a0;border-color:#c29a54}
        .xan-logbook-content{overflow:auto;flex:1;padding:12px 14px;font:13px/1.55 Georgia,serif;color:#ded6c5}
.xan-log-entry{animation:xan-log-message-in 350ms ease both}
        .xan-logbook-entry{padding:7px 0;border-bottom:1px solid rgba(120,105,82,.18);white-space:pre-wrap;overflow-wrap:anywhere;animation:xan-log-message-in 350ms ease both}@keyframes xan-log-message-in{from{opacity:0;transform:translateY(3px)}to{opacity:1;transform:translateY(0)}}
        .xan-logbook-entry time{display:block;color:#938873;font:9px monospace;margin-bottom:3px}
        .xan-world-link{color:#d6ad58;text-decoration:underline;text-decoration-color:rgba(214,173,88,.5);cursor:pointer;background:none;border:0;padding:0;font:inherit}
        .xan-logbook-actions{display:flex;align-items:center;gap:8px;padding:9px 12px;border-top:1px solid #494238;color:#9c927f;font:10px monospace}
        .xan-logbook-actions input{accent-color:#c29a54;width:110px}.xan-logbook-empty{color:#918875;font-style:italic;padding:14px 0}
        .xan-log-glyph {
            position: absolute;
            top: 258px;
            left: 12px;
            width: 38px;
            height: 38px;
            padding: 0;
            display: grid;
            place-items: center;
            color: var(--xan-accent);
            background: rgba(12, 12, 11, .96);
            border: 1px solid rgba(194, 154, 84, .82);
            box-shadow: 0 4px 14px rgba(0,0,0,.45);
            cursor: grab;
            font: 22px/1 monospace;
            touch-action: none;
            pointer-events: auto;
            z-index: 10;
        }

        .xan-log-glyph:active { cursor: grabbing; }
        .xan-log-glyph:hover,
        .xan-log-glyph:focus-visible {
            color: #f0dfbd;
            border-color: var(--xan-accent);
            outline: none;
        }

        .xan-party-strip {
            position: absolute;
            left: 12px;
            right: 322px;
            bottom: 12px;
            height: 116px;
            display: grid;
            grid-template-columns: repeat(3, minmax(0, 1fr));
            gap: 8px;
            z-index: 8;
            pointer-events: none;
        }

        .xan-inspect-button {
            position: absolute;
            left: 0;
            bottom: calc(100% + 8px);
            min-width: 88px;
            min-height: 30px;
            padding: 6px 10px;
            color: var(--xan-accent);
            background: rgba(12, 12, 11, .94);
            border: 1px solid rgba(194, 154, 84, .72);
            cursor: pointer;
            font: 9px monospace;
            letter-spacing: 1.5px;
            pointer-events: auto;
        }

        .xan-inspect-button:hover,
        .xan-inspect-button:focus-visible {
            color: #f0dfbd;
            border-color: var(--xan-accent);
            background: #29251e;
            outline: none;
        }

        .xan-hound-portrait {
            display: block;
            width: 48px;
            height: 48px;
            margin: 3px auto 0;
            filter: drop-shadow(0 2px 5px rgba(0, 0, 0, .5));
        }

        .xan-hound-status-header {
            display: flex;
            align-items: center;
            gap: 12px;
            margin-bottom: 10px;
            padding: 10px;
            background: var(--xan-panel-alt);
            border: 1px solid var(--xan-border);
        }

        .xan-hound-status-header .xan-hound-portrait {
            width: 72px;
            height: 72px;
            margin: 0;
            flex: 0 0 auto;
        }

        .xan-hound-status-copy { min-width: 0; }
        .xan-hound-status-copy strong {
            display: block;
            color: var(--xan-accent);
            font: 12px monospace;
            letter-spacing: 1px;
        }
        .xan-hound-status-copy span {
            display: block;
            margin-top: 5px;
            color: var(--xan-muted);
            font: 9px monospace;
        }
        .xan-hound-status-copy .xan-hound-form-risk {
            color: #c98d70;
            line-height: 1.5;
            overflow-wrap: anywhere;
        }

        .xan-party-card {
            position: relative;
            min-width: 0;
            display: flex;
            flex-direction: column;
            gap: 3px;
            padding: 7px 9px;
            overflow: hidden;
            background: rgba(12, 12, 11, .91);
            border: 1px solid rgba(73, 66, 56, .9);
            box-shadow: 0 4px 16px rgba(0,0,0,.28);
        }

        .xan-party-card.is-active {
            border: 2px solid var(--xan-accent);
            background: rgba(42, 35, 25, .96);
            box-shadow: 0 0 0 1px rgba(194,154,84,.24), 0 0 18px rgba(194,154,84,.18);
        }

        .xan-party-card.is-empty {
            border-style: dashed;
            background: rgba(12, 12, 11, .62);
        }

        .xan-party-slot-label {
            color: var(--xan-muted);
            font: 8px monospace;
            letter-spacing: 1.5px;
        }

        .xan-party-name {
            overflow: hidden;
            color: var(--xan-accent);
            font: 12px Georgia, "Times New Roman", serif;
            text-overflow: ellipsis;
            white-space: nowrap;
        }

        .xan-party-status.is-defeated {
            opacity: .42;
        }

        

        .xan-party-empty {
            margin: auto 0;
            color: #71695d;
            font: 10px monospace;
            letter-spacing: 1px;
            text-align: center;
        }

        .xan-party-call {
            width: 100%;
            min-height: 36px;
            margin: auto 0;
            color: var(--xan-accent);
            background: rgba(194, 154, 84, .08);
            border: 1px dashed rgba(194, 154, 84, .65);
            cursor: pointer;
            font: 11px monospace;
            letter-spacing: 3px;
        }

        .xan-party-call:hover:not(:disabled) {
            color: #f0dfbd;
            background: rgba(194, 154, 84, .18);
            border-style: solid;
        }

        .xan-party-call:disabled {
            color: #625b50;
            background: rgba(20, 19, 17, .45);
            border-color: #494238;
            cursor: not-allowed;
            opacity: .58;
        }

        .xan-call-picker {
            position: absolute;
            z-index: 45;
            width: 224px;
            max-height: min(320px, calc(100% - 72px));
            display: flex;
            flex-direction: column;
            gap: 5px;
            padding: 9px;
            overflow: hidden auto;
            background: rgba(12, 12, 11, .99);
            border: 1px solid var(--xan-accent);
            box-shadow: 0 10px 30px rgba(0,0,0,.68);
            pointer-events: auto;
        }

        .xan-call-picker-title {
            margin: 0 0 3px;
            color: var(--xan-accent);
            font: 9px monospace;
            letter-spacing: 1.5px;
        }

        .xan-call-choice {
            width: 100%;
            text-align: left;
        }

        .xan-call-cancel {
            width: 100%;
            margin-top: 3px;
            color: var(--xan-muted);
        }

        .xan-party-vitals {
            display: grid;
            grid-template-columns: repeat(2, minmax(0, 1fr));
            column-gap: 10px;
            row-gap: 1px;
            min-height: 0;
        }

        .xan-party-vitals .xan-vital-line {
            margin: 2px 0 0;
            font-size: 9px;
        }

        .xan-party-vitals .xan-bar {
            height: 3px;
            margin-top: 2px;
        }

        .xan-turn-menu {
            position: absolute;
            z-index: 40;
            width: 204px;
            max-height: min(430px, calc(100% - 90px));
            display: flex;
            flex-direction: column;
            gap: 4px;
            padding: 8px;
            overflow: hidden auto;
            background: rgba(12, 12, 11, .98);
            border: 1px solid var(--xan-accent);
            box-shadow: 0 10px 30px rgba(0,0,0,.62);
            pointer-events: auto;
        }

        .xan-turn-menu[hidden] { display: none; }

        .xan-turn-menu-heading {
            margin: 0 0 4px;
            padding: 2px 2px 7px;
            color: var(--xan-accent);
            border-bottom: 1px solid var(--xan-border);
            font: 9px monospace;
            letter-spacing: 1.5px;
        }

        .xan-turn-menu [data-role="turn-menu-options"] {
            display: flex;
            flex-direction: column;
            gap: 4px;
        }

        .xan-turn-option {
            display: block;
            width: 100%;
            min-height: 31px;
            padding: 7px 9px;
            color: var(--xan-text);
            text-align: left;
            background: #24211c;
            border: 1px solid var(--xan-border);
            font: 10px monospace;
            letter-spacing: .7px;
        }

        button.xan-turn-option { cursor: pointer; }

        button.xan-turn-option:hover,
        button.xan-turn-option:focus-visible {
            color: var(--xan-accent);
            border-color: var(--xan-accent);
            outline: none;
        }

        .xan-bullet-arts-display { margin:2px 0 7px; padding:9px 10px 8px; background:linear-gradient(180deg,rgba(17,16,14,.98),rgba(4,4,4,.98)); border:1px solid #625642; box-shadow:inset 0 0 0 1px rgba(210,184,125,.08),0 3px 9px rgba(0,0,0,.35); }
        .xan-bullet-rifle { display:block; width:100%; height:49px; margin:0 auto 5px; color:#b7aa8c; filter:drop-shadow(0 1px 1px rgba(0,0,0,.9)); }
        .xan-bullet-rifle.is-fire { color:#d15b4d; filter:drop-shadow(0 0 4px rgba(190,55,42,.32)); }
        .xan-bullet-rifle.is-ice { color:#70b6df; filter:drop-shadow(0 0 4px rgba(60,150,210,.32)); }
        .xan-bullet-rifle-svg { display:block; width:100%; height:100%; overflow:visible; }
        .xan-bullet-rifle-svg .rifle-detail { fill:none; stroke:#080808; stroke-width:1.7; stroke-linecap:round; stroke-linejoin:round; opacity:.8; }
        .xan-bullet-slots { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:6px; }
        .xan-bullet-slot { display:grid; place-items:center; min-height:33px; padding:3px 0; background:linear-gradient(180deg,#11100e,#030303); border:1px solid #554b3b; border-top-color:#81745d; box-shadow:inset 0 2px 4px #000,0 1px 0 rgba(220,190,130,.08); }
        .xan-bullet-slot svg { display:block; width:15px; height:25px; color:#625b4e; }
        .xan-bullet-slot.is-filled svg { color:#e1bd69; filter:drop-shadow(0 0 3px rgba(224,185,90,.28)); }
        .xan-brawler-stance-glyphs { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:8px; margin:8px 0 8px; }
        .xan-brawler-stance-command-grid { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:8px; width:100%; margin:0 0 8px; }
        .xan-brawler-stance-command-grid > .xan-command { min-width:0; width:100%; }
        .xan-brawler-stance-glyph { display:grid; place-items:center; min-height:42px; color:#777; opacity:.62; border:1px solid var(--xan-border); background:rgba(8,8,7,.72); font:32px/1 Georgia,serif; }
        .xan-brawler-stance-glyph.is-active { color:#fff; opacity:1; border-color:#ddd; text-shadow:0 0 8px rgba(255,255,255,.28); }
        .xan-brawler-effect-columns { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:8px; margin:8px 0 12px; }
        .xan-brawler-effect-column { min-width:0; display:flex; flex-direction:column; gap:5px; }
        .xan-brawler-effect-heading { color:var(--xan-text); font:9px monospace; letter-spacing:1.4px; text-align:center; padding:4px; border-bottom:1px solid var(--xan-border); }
        .xan-brawler-effect-positive,.xan-brawler-effect-negative { min-height:28px; padding:5px; font:8px/1.4 monospace; overflow-wrap:anywhere; background:rgba(8,8,7,.55); border:1px solid var(--xan-border); }
        .xan-brawler-effect-positive { color:#eee; }
        .xan-brawler-effect-negative { color:#aaa; }
        .xan-brawler-counter-gauge { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:6px; margin:8px 0 12px; }
        .xan-brawler-counter-segment { min-height:44px; display:flex; flex-direction:column; justify-content:center; align-items:center; gap:4px; padding:6px 3px; border:1px solid var(--xan-border); background:rgba(8,8,7,.7); color:var(--xan-muted); font:9px monospace; letter-spacing:.5px; }
        .xan-brawler-counter-segment strong { color:var(--xan-text); font:11px monospace; }
        .xan-brawler-counter-segment.is-charged { border-color:var(--xan-accent); background:rgba(112,82,38,.32); color:var(--xan-accent); }
        .xan-brawler-counter-segment.is-charged strong { color:var(--xan-accent); }
        .xan-bullet-counter { margin-top:7px; color:var(--xan-muted); font:8px monospace; letter-spacing:1.2px; text-align:center; }

        .xan-turn-option.is-readonly {
            color: #b8ae9c;
            background: rgba(36,33,28,.58);
            border-color: rgba(73,66,56,.55);
            cursor: default;
        }

        .xan-mystic-wheel {
            position: relative;
            display: flex;
            flex-direction: column;
            gap: 12px;
            overflow: hidden;
            padding: 16px 10px 12px;
            background: radial-gradient(circle at 50% 50%, #d7c8aa, #b6a587 72%, #9e8c6e);
            border: 1px solid rgba(112,94,66,.62);
            transition: background .35s ease;
        }
        .xan-mystic-wheel::before {
            content:"꩜";
            position:absolute;
            inset:0;
            display:grid;
            place-items:center;
            color:rgba(65,55,43,.13);
            font:190px/1 Georgia,serif;
            pointer-events:none;
        }
        .xan-dosa-balance { position:relative; z-index:1; display:grid; grid-template-columns:1fr; gap:7px; }
        .xan-dosa-balance-title { color:#41382c; font:9px monospace; letter-spacing:1.5px; text-align:center; }
        .xan-dosa-balance-row { display:grid; grid-template-columns:48px minmax(0,1fr) 24px; align-items:center; gap:7px; color:#41382c; font:9px monospace; }
        .xan-dosa-balance-track { height:7px; overflow:hidden; background:rgba(40,37,32,.18); border:1px solid rgba(60,50,39,.34); }
        .xan-dosa-balance-fill { height:100%; transition:width .25s ease; }
        .xan-dosa-balance-fill.light { background:linear-gradient(90deg,#b88b3e,#f4d58a); }
        .xan-dosa-balance-fill.dark { background:linear-gradient(90deg,#44305f,#9b6cc4); }
        .xan-dosa-command-row { position:relative; z-index:1; display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:8px; align-items:center; }
        .xan-dosa-command-node { min-width:0; min-height:78px; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:5px; padding:7px 3px; border-radius:50%; color:#393126; background:radial-gradient(circle at 35% 28%,#eee2c9,#b9a783 78%); border:1px solid rgba(75,61,42,.75); font:9px monospace; letter-spacing:.5px; text-align:center; }
        .xan-dosa-command-node .glyph { font:23px/1 Georgia,serif; }
        .xan-dosa-command-node.osmose { color:#29251f; background:radial-gradient(circle at 35% 28%,#f3ead6,#c5b99f 78%); border:2px solid rgba(75,61,42,.8); box-shadow:0 0 0 3px rgba(221,207,177,.42),0 3px 9px rgba(0,0,0,.2); }
        .xan-dosa-command-node:disabled { opacity:.42; filter:grayscale(1); }
        .xan-dosa-secondary-arts { position:relative; z-index:1; display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:7px; }
        .xan-dosa-secondary-arts button { min-height:32px; }

        .xan-mystic-half {
            display: flex;
            flex-direction: column;
            gap: 7px;
        }

        .xan-mystic-half-title {
            margin: 0;
            color: #e4d9c9;
            text-align: center;
            font: 9px monospace;
            letter-spacing: 2px;
            text-shadow: 0 1px 3px rgba(0,0,0,.55);
        }

        .xan-mystic-half.occult .xan-mystic-half-title {
            color: #403321;
            text-shadow: none;
        }

        .xan-mystic-nodes {
            display: grid;
            grid-template-columns: repeat(3, minmax(0, 1fr));
            gap: 5px;
        }

        .xan-mystic-node {
            min-width: 0;
            min-height: 70px;
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 4px;
            padding: 5px 2px;
            border-radius: 50%;
            color: #f0e8dc;
            background: radial-gradient(circle at 35% 28%, #72558d, #30223e 76%);
            border: 1px solid rgba(225,205,167,.8);
            font: 8px monospace;
            letter-spacing: .2px;
            text-align: center;
            white-space: normal;
            overflow-wrap: anywhere;
        }

        .xan-mystic-node img,
        .xan-mystic-node svg,
        .xan-mystic-node .xan-category-icon {
            flex: 0 0 auto;
            max-width: 1.1em;
            max-height: 1.1em;
            object-fit: contain;
        }

        .xan-mystic-half.occult .xan-mystic-node {
            color: #332a20;
            background: radial-gradient(circle at 35% 28%, #e5d6b8, #a99573 76%);
            border-color: rgba(74,57,37,.8);
        }

        .xan-mystic-emblem {
            position: absolute;
            top: 50%;
            left: 50%;
            z-index: 2;
            width: 58px;
            height: 58px;
            display: grid;
            place-items: center;
            transform: translate(-50%, -50%);
            border: 2px solid #c5ad85;
            border-radius: 50%;
            color: #19151c;
            background: linear-gradient(90deg, #4d3567 50%, #d9c8a5 50%);
            box-shadow: 0 3px 12px rgba(0,0,0,.65);
            font: 42px/1 Georgia, serif;
            pointer-events: none;
        }

        .xan-gambler-discipline {
            display: flex;
            flex-direction: column;
            gap: 10px;
        }

        .xan-gambler-cylinder-label {
            color: var(--xan-muted);
            font: 9px monospace;
            letter-spacing: 2px;
            text-align: center;
        }

        .xan-gambler-cylinder-stage {
            position: relative;
            width: min(100%, 380px);
            height: 220px;
            margin: 2px auto 8px;
        }

        .xan-gambler-cylinder-unit {
            position: absolute;
            width: min(50%, 190px);
        }

        .xan-gambler-cylinder-unit.is-sharpshooter {
            left: 0;
            bottom: 0;
        }

        .xan-gambler-cylinder-unit.is-gambler {
            top: 0;
            right: 0;
        }

        .xan-gambler-cylinder-label {
            margin-bottom: 4px;
            font-size: 8px;
        }

        .xan-gambler-cylinder-frame {
            position: relative;
            width: 100%;
            aspect-ratio: 1;
            isolation: isolate;
        }

        .xan-gambler-cylinder {
            position: relative;
            width: 100%;
            aspect-ratio: 1;
            margin: 0;
            box-sizing: border-box;
            transform: rotate(var(--landing-angle, 0deg));
            transform-origin: 50% 50%;
            backface-visibility: hidden;
            border: 8px solid #5c5148;
            border-radius: 50%;
            background:
                radial-gradient(circle at 50% 50%, #252126 0 13%, transparent 13.5%),
                radial-gradient(circle at 50% 50%, #8d8172 0 17%, #3b3431 17.5% 21%, transparent 21.5%),
                radial-gradient(circle at 35% 28%, #a79b8a, #62594f 48%, #282326 76%);
            box-shadow:
                inset 0 0 0 3px #c0ae91,
                inset 0 0 0 8px #37302d,
                inset 0 0 22px rgba(0,0,0,.85),
                0 7px 18px rgba(0,0,0,.65);
        }

        .xan-gambler-cylinder.is-spinning {
            animation: xan-gambler-cylinder-spin 2.8s linear forwards;
            will-change: transform;
        }

        @keyframes xan-gambler-cylinder-spin {
            0% { transform: rotate(calc(var(--landing-angle, 0deg) + 1080deg)); }
            60% { transform: rotate(calc(var(--landing-angle, 0deg) + 240deg)); }
            82% { transform: rotate(calc(var(--landing-angle, 0deg) + 60deg)); }
            94% { transform: rotate(calc(var(--landing-angle, 0deg) + 8deg)); }
            98% { transform: rotate(calc(var(--landing-angle, 0deg) + 1.5deg)); }
            100% { transform: rotate(var(--landing-angle, 0deg)); }
        }

        .xan-gambler-cylinder::before {
            content: "";
            position: absolute;
            inset: 8px;
            border: 2px solid rgba(218,203,177,.55);
            border-radius: 50%;
            pointer-events: none;
        }

        .xan-gambler-chamber {
            position: absolute;
            top: 50%;
            left: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            width: 24%;
            aspect-ratio: 1;
            border: 4px solid #b9aa91;
            border-radius: 50%;
            background: radial-gradient(circle, #09090b 0 57%, #282321 59% 72%, #756858 74% 100%);
            box-shadow: inset 0 3px 9px rgba(0,0,0,.95), 0 1px 3px rgba(255,255,255,.2);
            box-sizing: border-box;
        }

        .xan-gambler-chamber::after {
            content: "";
            position: absolute;
            inset: 5px;
            border: 1px solid rgba(207,190,161,.35);
            border-radius: 50%;
            pointer-events: none;
        }

        .xan-gambler-chamber.is-loaded {
            background: radial-gradient(circle, #3a3025 0 56%, #b18d4f 58% 72%, #786342 74% 100%);
            box-shadow: inset 0 2px 7px rgba(0,0,0,.8), 0 0 9px rgba(207,164,91,.22);
        }

        .xan-gambler-chamber.is-landed {
            outline: 2px solid #e5c27c;
            outline-offset: 2px;
        }

        .xan-gambler-validator-bullet {
            padding: 0;
            color: inherit;
            cursor: pointer;
            appearance: none;
            -webkit-appearance: none;
        }

        .xan-gambler-validator-bullet:disabled {
            cursor: default;
            opacity: .55;
        }

        .xan-gambler-validator-bullet:not(:disabled) {
            filter: drop-shadow(0 0 5px rgba(236,190,103,.6));
        }

        .xan-gambler-cylinder-status {
            min-height: 12px;
            color: var(--xan-muted);
            font: 8px monospace;
            letter-spacing: 1px;
            text-align: center;
        }

        .xan-gambler-round {
            position: relative;
            z-index: 1;
            display: grid;
            place-items: center;
            width: 68%;
            aspect-ratio: 1;
            color: #f0d9a7;
            filter: drop-shadow(0 1px 2px #000);
        }

        .xan-gambler-round svg {
            display: block;
            width: 100%;
            height: 100%;
        }

        .xan-gambler-cylinder-hub {
            position: absolute;
            top: 50%;
            left: 50%;
            display: grid;
            place-items: center;
            width: 16%;
            aspect-ratio: 1;
            transform: translate(-50%, -50%);
            border: 3px solid #c0ae91;
            border-radius: 50%;
            color: #d8c7a9;
            background: radial-gradient(circle, #38302d, #171517 72%);
            box-shadow: 0 2px 8px rgba(0,0,0,.8);
            font: 700 11px monospace;
            pointer-events: none;
        }

        .xan-gambler-cylinder-hub.is-fixed-pin {
            z-index: 3;
            color: transparent;
            background: radial-gradient(circle at 35% 30%, #e0d1b3 0 7%, #8b7b65 22%, #39322c 58%, #171517 76%);
            box-shadow:
                0 0 0 2px rgba(18,16,15,.85),
                0 2px 5px rgba(0,0,0,.95),
                inset 0 1px 2px rgba(255,255,255,.45);
        }

        .xan-gambler-cylinder-hub.is-fixed-pin::after {
            content: "";
            width: 42%;
            height: 2px;
            border-radius: 2px;
            background: rgba(20,18,16,.9);
            box-shadow: 0 1px 0 rgba(235,220,190,.35);
            transform: rotate(-35deg);
        }

        .xan-combat-targeting {
            cursor: none !important;
        }

        .xan-combat-targeting *,
        .xan-combat-targeting *::before,
        .xan-combat-targeting *::after {
            cursor: none !important;
        }

        .xan-targeting-layer {
            position: absolute;
            inset: 0;
            z-index: 90;
            pointer-events: none;
        }

        .xan-targeting-reticle {
            position: absolute;
            width: 42px;
            height: 42px;
            transform: translate(-50%, -50%);
            color: #ff2638;
            filter: drop-shadow(0 0 4px rgba(255, 0, 24, .9));
            pointer-events: none;
            background:
                linear-gradient(currentColor, currentColor) center / 2px 100% no-repeat,
                linear-gradient(currentColor, currentColor) center / 100% 2px no-repeat;
        }

        .xan-targeting-reticle::before,
        .xan-targeting-reticle::after {
            content: "";
            position: absolute;
            inset: 5px;
            border: 2px solid currentColor;
        }

        .xan-targeting-reticle::before {
            border-radius: 50%;
        }

        .xan-targeting-reticle::after {
            inset: 19px;
            border-width: 1px;
            border-radius: 50%;
            background: currentColor;
        }

        .xan-targeting-reticle.is-selected {
            width: 52px;
            height: 52px;
            color: #ff1028;
            filter: drop-shadow(0 0 7px rgba(255, 0, 24, 1));
        }

        .xan-targeting-cursor {
            position: fixed;
            z-index: 2000;
            width: 34px;
            height: 34px;
            transform: translate(-50%, -50%);
            pointer-events: none;
            color: #ff2638;
            filter: drop-shadow(0 0 5px rgba(255, 0, 24, .95));
            background:
                linear-gradient(currentColor, currentColor) center / 2px 100% no-repeat,
                linear-gradient(currentColor, currentColor) center / 100% 2px no-repeat;
        }

        .xan-targeting-cursor::before,
        .xan-targeting-cursor::after {
            content: "";
            position: absolute;
            inset: 3px;
            border: 2px solid currentColor;
            border-radius: 50%;
        }

        .xan-targeting-cursor::after {
            inset: 15px;
            border-width: 1px;
            background: currentColor;
        }

        .xan-targeting-hint {
            position: absolute;
            left: 50%;
            bottom: 18px;
            transform: translateX(-50%);
            padding: 7px 11px;
            color: #f0d7d7;
            background: rgba(15, 5, 7, .9);
            border: 1px solid rgba(255, 38, 56, .8);
            font: 10px monospace;
            letter-spacing: 1px;
            white-space: nowrap;
            text-shadow: 0 0 6px rgba(255, 0, 24, .5);
        }

        .xan-party-card.is-targetable {
            border-color: rgba(255, 38, 56, .9);
            box-shadow: 0 0 12px rgba(255, 0, 24, .35);
        }

        .xan-party-card.is-target-selected {
            outline: 2px solid #ff2638;
            outline-offset: 2px;
        }

        @media (prefers-reduced-motion: reduce) {
            .xan-gambler-cylinder.is-spinning {
                animation-duration: 1ms;
            }
        }

        #xanadu-interface.xan-menu-active > .xan-party-strip,
        #xanadu-interface.xan-menu-active > .xan-turn-menu {
            display: none;
        }

        .xan-log-heading {
            flex: 0 0 auto;
            min-height: 30px;
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
            margin: 0;
            padding: 4px 7px 4px 10px;
            color: var(--xan-accent);
            background: rgba(22, 20, 17, .96);
            font-size: 10px;
            letter-spacing: 2px;
            border-bottom: 1px solid var(--xan-border);
            cursor: move;
            touch-action: none;
            user-select: none;
        }

        .xan-log-toggle {
            flex: 0 0 auto;
            width: 22px;
            height: 20px;
            padding: 0;
            color: var(--xan-muted);
            background: transparent;
            border: 1px solid var(--xan-border);
            cursor: pointer;
            font: 14px/1 monospace;
            letter-spacing: 0;
        }

        .xan-log-toggle:hover,
        .xan-log-toggle:focus-visible {
            color: var(--xan-accent);
            border-color: var(--xan-accent);
            outline: none;
        }

        .xan-log-entries {
            flex: 1;
            min-height: 0;
            overflow-y: auto;
            padding: 6px 10px;
            font-family: monospace;
            font-size: 11px;
            scrollbar-width: thin;
            scrollbar-color: #625440 transparent;
            pointer-events: auto;
        }

        .xan-log-entry {
            padding: 4px 0;
            color: var(--xan-muted);
            overflow-wrap: anywhere;
            line-height: 1.4;
            border-bottom: 1px solid rgba(73, 66, 56, 0.18);
        }

        .xan-log-entry:last-child {
            border-bottom: 0;
        }

              .xan-log-entry.system {
            color: #c8c0b0;
        }

        .xan-log-entry.combat {
            color: #e58b78;
        }

        .xan-log-entry.resource {
            color: #d9bd72;
        }

        .xan-log-entry.progression {
            color: #b99be0;
        }

        .xan-log-entry.companion {
            color: #91c6a0;
        }

        .xan-log-entry.exploration {
            color: #8ebbd2;
        }

        .xan-log-entry.interaction {
            color: #c4a8d0;
        }

        .xan-footer {
            position: relative;
            flex: 0 0 25px;
            min-height: 25px;
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
            padding: 4px 7px;
            color: var(--xan-muted);
            background: rgba(8, 8, 7, .96);
            border-top: 1px solid var(--xan-border);
            font-family: monospace;
            font-size: 9px;
            letter-spacing: .6px;
            white-space: nowrap;
            pointer-events: none;
        }

        .xan-footer span { flex: 0 0 auto; }
        .xan-footer [data-role="footer-location"] { color: var(--xan-accent); margin-left: auto; }

        @media (max-width: 760px) {
            .xan-header { min-height: 42px; gap: 8px; padding: 5px 8px; }
            .xan-title { font-size: 15px; letter-spacing: 3px; }
            .xan-service-tray {
                justify-content: flex-start;
                gap: 3px;
                overflow-x: auto;
                scrollbar-width: none;
            }
            .xan-service-button { min-height: 28px; padding: 5px 7px; font-size: 8px; }
            .xan-version { display: none; }
            .xan-service-pane {
                top: 48px;
                width: calc(100% - 16px);
            }

            .xan-sidebar {
                top: auto;
                right: 0;
                bottom: 0;
                left: 0;
                width: 100%;
                max-width: none;
                height: 44%;
                border-top: 1px solid var(--xan-border);
                border-left: 0;
            }

            .xan-vitals {
                padding: 5px;
                gap: 5px;
            }

            .xan-vital-card { padding: 5px; }

            .xan-nav {
                grid-template-columns: repeat(4, 1fr);
                padding: 5px;
                gap: 4px;
            }

            .xan-nav button {
                min-height: 28px;
                font-size: 9px;
            }

            .xan-panel { padding: 8px; }

            .xan-party-strip {
                left: 7px;
                right: 7px;
                width: auto;
                bottom: calc(44% + 8px);
                height: 98px;
                gap: 4px;
            }

            .xan-sidebar.is-collapsed { left:auto; right:0; width:34px; max-width:34px; height:44%; }

            .xan-party-card { padding: 5px; }
            .xan-party-name { font-size: 10px; }
            .xan-party-vitals { grid-template-columns: 1fr; }
            .xan-party-vitals .xan-vital-line { font-size: 8px; }

            .xan-log {
                top: 258px;
                left: 7px;
                right: auto;
                bottom: auto;
                width: min(310px, calc(100% - 14px));
                height: calc(min(42vh, 360px) - 40px);
                min-width: 190px;
                min-height: 140px;
                max-width: calc(100% - 14px);
                max-height: calc(100% - 62px);
            }

            .xan-log-glyph {
                top: 258px;
                left: 7px;
            }

            .xan-turn-menu { width: 174px; max-height: calc(100% - 150px); }
            .xan-mystic-node { min-height: 58px; font-size: 7px; }
            .xan-mystic-wheel { gap: 52px; }

        }

        /* TEST SANDBOX IDENTIFIER — persistent across menu and gameplay */
        .xan-sandbox-indicator {
            position: absolute;
            top: max(58px, calc(env(safe-area-inset-top, 0px) + 48px));
            right: max(12px, env(safe-area-inset-right, 0px));
            z-index: 10000;
            padding: 6px 9px;
            border: 1px solid rgba(190, 151, 91, .72);
            background: rgba(8, 9, 11, .82);
            color: #d6ad70;
            font: 10px/1.25 monospace;
            letter-spacing: 1.2px;
            text-align: right;
            text-shadow: 0 1px 5px rgba(0,0,0,.9);
            pointer-events: none;
            user-select: none;
        }

        .xan-sandbox-indicator strong {
            display: block;
            color: #e8c58e;
            font-weight: 700;
        }

        /* MAIN MENU */
        #xanadu-interface.xan-menu-active > .xan-main-menu {
            display: flex;
        }

        #xanadu-interface.xan-menu-active > .xan-sidebar,
        #xanadu-interface.xan-menu-active > .xan-log,
        #xanadu-interface.xan-menu-active > .xan-footer,
        #xanadu-interface.xan-menu-active > .xan-party-strip,
        #xanadu-interface.xan-menu-active > .xan-turn-menu {
            display: none;
        }

        .xan-main-menu {
            position: absolute;
            inset: 0;
            display: none;
            align-items: center;
            justify-content: flex-start;
            padding: clamp(22px, 6vw, 84px);
            overflow: hidden;
            isolation: isolate;
            background: #080807;
            pointer-events: auto;
        }

        .xan-menu-version {
            position: absolute;
            right: clamp(18px, 3vw, 42px);
            bottom: 18px;
            color: #8f7956;
            font: 10px monospace;
            letter-spacing: 1px;
            text-shadow: 0 2px 8px rgba(0,0,0,.9);
            pointer-events: none;
        }

        .xan-menu-backdrop {
            position: absolute;
            inset: 0;
            z-index: -2;
            overflow: hidden;
            background: #090908;
        }

        .xan-menu-backdrop img {
            width: 100%;
            height: 100%;
            display: block;
            object-fit: cover;
            image-rendering: pixelated;
            opacity: .82;
            filter: brightness(.62) saturate(.72) contrast(1.08);
        }

        .xan-main-menu::before {
            content: "";
            position: absolute;
            inset: 0;
            z-index: -1;
            background:
                linear-gradient(90deg, rgba(5,5,5,.96) 0%, rgba(8,8,7,.86) 34%, rgba(8,8,7,.28) 76%, rgba(5,5,5,.52) 100%),
                linear-gradient(0deg, rgba(5,5,5,.66), transparent 42%, rgba(5,5,5,.28));
        }

        .xan-menu-panel {
            width: min(430px, 100%);
            padding: clamp(22px, 4vw, 42px);
            background: linear-gradient(145deg, rgba(19,18,15,.94), rgba(9,9,8,.86));
            border: 1px solid rgba(194,154,84,.48);
            box-shadow: 0 18px 70px rgba(0,0,0,.62), inset 0 0 36px rgba(0,0,0,.32);
        }

        .xan-menu-kicker {
            margin: 0 0 12px;
            color: #a58a5d;
            font: 10px monospace;
            letter-spacing: 3px;
        }

        .xan-menu-title {
            margin: 0;
            color: #e0d4bd;
            font: normal clamp(34px, 6vw, 56px)/1 Georgia, "Times New Roman", serif;
            letter-spacing: .18em;
            text-shadow: 0 3px 22px rgba(0,0,0,.8);
        }

        .xan-menu-subtitle {
            margin: 12px 0 28px;
            color: #9e927d;
            font-size: 10px;
            letter-spacing: 2px;
        }

        .xan-menu-actions {
            display: flex;
            flex-direction: column;
            gap: 7px;
        }

        .xan-menu-button {
            min-height: 43px;
            padding: 10px 13px;
            display: flex;
            align-items: center;
            justify-content: space-between;
            color: #d8cfbd;
            text-align: left;
            background: rgba(22,21,18,.72);
            border: 1px solid rgba(112,99,76,.52);
            cursor: pointer;
            font: 12px Georgia, "Times New Roman", serif;
            letter-spacing: 2px;
            transition: color 140ms ease, border-color 140ms ease, background 140ms ease;
        }

        .xan-menu-button:hover,
        .xan-menu-button:focus-visible {
            color: #e4bd78;
            border-color: #b28b50;
            background: rgba(58,45,27,.72);
            outline: none;
        }

        .xan-menu-button span:last-child {
            color: #8f7956;
            font: 11px monospace;
        }

        .xan-menu-copy {
            min-height: 150px;
            color: #c9beaa;
            font-size: 13px;
            line-height: 1.7;
        }

        .xan-menu-copy h2 {
            margin: 0 0 14px;
            color: #c29a54;
            font-size: 17px;
            font-weight: normal;
            letter-spacing: 2px;
        }

        .xan-menu-panel.is-map-select {
            position:absolute; top:42px; left:50%; transform:translateX(-50%);
            width:min(1120px,calc(100vw - 36px)); max-height:calc(100vh - 58px);
            padding:20px; overflow-y:auto; scrollbar-width:thin;
            scrollbar-color:#625440 rgba(0,0,0,.2);
        }
        .xan-menu-panel.is-map-select > .xan-menu-kicker,
        .xan-menu-panel.is-map-select > .xan-menu-title,
        .xan-menu-panel.is-map-select > .xan-menu-subtitle,
        .xan-menu-panel.is-map-select > .xan-menu-map-label { display:none; }
        .xan-map-select-heading { display:flex; align-items:end; justify-content:space-between; gap:12px; margin-bottom:14px; }
        .xan-map-select-heading h2 { margin:0 0 5px; color:#c29a54; font:normal 19px Georgia,serif; letter-spacing:2px; }
        .xan-map-select-heading p { margin:0; color:#bdb19c; font:10px/1.5 monospace; }
        .xan-map-select-character { padding:10px 12px; margin-bottom:12px; color:#d8cfbd; background:rgba(8,8,7,.78); border:1px solid rgba(194,154,84,.55); font:11px/1.5 monospace; }
        .xan-map-select-layout { display:grid; grid-template-columns:minmax(190px, .36fr) minmax(0, 1fr); gap:14px; min-height:300px; margin-bottom:14px; }
        .xan-map-select-sidebar { min-width:0; padding:10px; background:rgba(8,8,7,.82); border:1px solid rgba(112,99,76,.52); }
        .xan-map-select-sidebar h3 { margin:0 0 9px; color:#c29a54; font:11px monospace; letter-spacing:1px; }
        .xan-map-select-list { display:grid; gap:6px; max-height:390px; overflow-y:auto; }
        .xan-map-select-card { display:block; width:100%; padding:10px; color:#d8cfbd; text-align:left; background:rgba(12,12,10,.88); border:1px solid rgba(112,99,76,.52); cursor:pointer; font:11px monospace; }
        .xan-map-select-card:hover,.xan-map-select-card:focus-visible,.xan-map-select-card.is-selected { border-color:#d2ad68; outline:none; background:rgba(58,45,27,.55); }
        .xan-map-select-status { display:block; margin-top:4px; color:#9e927d; font:9px monospace; }
        .xan-map-preview-panel { min-width:0; display:flex; flex-direction:column; gap:10px; padding:10px; background:rgba(8,8,7,.82); border:1px solid rgba(194,154,84,.52); }
        .xan-map-preview-title { color:#e0d4bd; font:13px Georgia,serif; letter-spacing:1px; }
        .xan-map-preview-stage { display:flex; align-items:center; justify-content:center; min-height:230px; flex:1; background:#050505; border:1px solid rgba(112,99,76,.42); }
        .xan-map-select-preview { display:block; width:100%; height:auto; max-height:390px; object-fit:contain; image-rendering:pixelated; image-rendering:crisp-edges; }
        .xan-map-select-preview.is-rendered-snapshot { image-rendering:auto; }
        .xan-map-preview-empty { color:#bdb19c; font:11px monospace; }
        .xan-map-confirm { display:flex; align-items:center; gap:9px; padding:10px; color:#d8cfbd; background:rgba(35,29,19,.72); border:1px solid rgba(194,154,84,.55); font:11px monospace; cursor:pointer; }
        .xan-map-confirm input { width:17px; height:17px; accent-color:#c29a54; }
        .xan-map-select-actions { display:grid; grid-template-columns:1fr 1fr; gap:8px; }
        .xan-map-select-actions .xan-menu-button:first-child { grid-column:1/-1; border-color:#b28b50; color:#e4bd78; }
        .xan-map-select-actions .xan-menu-button:disabled { opacity:.42; cursor:not-allowed; }
        .xan-map-select-empty { padding:16px; color:#bdb19c; background:rgba(8,8,7,.72); border:1px solid rgba(112,99,76,.4); font:11px/1.6 monospace; }
        @media (max-width:680px) {
            .xan-menu-panel.is-map-select { top:12px; width:calc(100vw - 20px); max-height:calc(100vh - 24px); padding:12px; }
            .xan-map-select-layout { grid-template-columns:minmax(0,1fr); }
            .xan-map-select-list { grid-template-columns:repeat(2,minmax(0,1fr)); max-height:150px; }
            .xan-map-preview-stage { min-height:170px; }
        }

        .xan-menu-panel.is-help {
            position: absolute;
            top: 42px;
            left: 50%;
            transform: translateX(-50%);
            width: min(1180px, calc(100vw - 36px));
            max-height: calc(100vh - 58px);
            padding: 20px;
            overflow-y: auto;
            overflow-x: hidden;
            scrollbar-width: thin;
            scrollbar-color: #625440 rgba(0,0,0,.2);
            pointer-events: auto;
        }
        .xan-menu-panel.is-help > .xan-menu-kicker,
        .xan-menu-panel.is-help > .xan-menu-title,
        .xan-menu-panel.is-help > .xan-menu-subtitle,
        .xan-menu-panel.is-help > .xan-menu-map-label { display:none; }
        .xan-menu-panel.is-help [data-role="menu-content"] { width:100%; min-width:0; pointer-events:auto; }
        .xan-menu-panel.is-help .xan-menu-copy { min-height:0; margin:0 0 12px; }
        .xan-menu-panel.is-help .xan-menu-button { width:100%; }
        .xan-menu-panel.is-character-select {
            position:absolute; top:10px; bottom:10px; left:50%; transform:translateX(-50%);
            width:min(1320px,calc(100vw - 24px)); height:auto; max-height:none; min-height:0;
            display:flex; flex-direction:column; gap:0; padding:clamp(7px,1.2vh,14px);
            overflow:hidden;
        }
        .xan-menu-panel.is-character-select > .xan-menu-kicker,
        .xan-menu-panel.is-character-select > .xan-menu-title,
        .xan-menu-panel.is-character-select > .xan-menu-subtitle,
        .xan-menu-panel.is-character-select > .xan-menu-map-label { display:none; }
        .xan-character-select-heading { flex:0 0 auto; display:flex; align-items:end; justify-content:space-between; gap:8px; margin:0 0 6px; }
        .xan-character-profile-tools { flex:0 0 auto; display:flex; align-items:center; justify-content:space-between; gap:8px; margin:0 0 7px; padding:6px 8px; background:rgba(8,8,7,.78); border:1px solid rgba(112,99,76,.48); }
        .xan-character-profile-actions { display:flex; flex:0 0 auto; align-items:center; gap:6px; }
        .xan-character-profile-published { display:flex; flex:1 1 220px; min-width:170px; flex-direction:column; gap:3px; color:#b9ac96; font:8px monospace; letter-spacing:.7px; }
        .xan-character-profile-published select { width:100%; min-width:0; height:27px; padding:4px 7px; color:#e3dac8; background:#10110f; border:1px solid rgba(112,99,76,.62); font:9px monospace; }
        .xan-character-profile-published small { color:#827b6d; font:7px monospace; }
        .xan-character-profile-load,.xan-character-profile-legacy { display:inline-flex; align-items:center; justify-content:center; min-height:27px; padding:5px 8px; color:#d8cfbd; background:rgba(12,12,10,.88); border:1px solid rgba(112,99,76,.62); cursor:pointer; font:9px monospace; letter-spacing:.8px; }
        .xan-character-profile-load input { display:none; }
        .xan-character-profile-status { min-width:0; margin:0; color:#9e927d; font:9px/1.4 monospace; overflow-wrap:anywhere; }
        .xan-character-profile-status.is-ready { color:#b8c79a; }
        .xan-character-profile-status.is-error { color:#d28b7b; }
        @media(max-width:600px){.xan-character-profile-tools{align-items:flex-start;flex-direction:column}.xan-character-profile-actions{width:100%;flex-wrap:wrap}.xan-character-profile-published{width:100%;flex-basis:auto}.xan-character-profile-load,.xan-character-profile-legacy{flex:1 1 auto;min-height:25px;font-size:8px}}

        .xan-character-select-heading h2 { margin:0 0 3px; color:#c29a54; font:normal clamp(14px,1.8vh,19px) Georgia,serif; letter-spacing:2px; }
        .xan-character-select-heading p { margin:0; color:#bdb19c; font:clamp(7px,.95vh,10px)/1.3 monospace; }
        .xan-class-selector { flex:0 0 auto; display:grid; grid-template-columns:repeat(6,minmax(0,1fr)); gap:5px; margin:0 0 6px; padding:5px; background:rgba(8,8,7,.78); border:1px solid rgba(112,99,76,.48); }
        .xan-class-selector .xan-class-select { min-height:clamp(25px,4vh,34px); margin:0; padding:4px; font-size:clamp(7px,.9vh,9px); letter-spacing:1px; }
        .xan-character-select-actions { flex:0 0 auto; display:grid; grid-template-columns:1fr 1fr; gap:8px; padding-top:7px; }
        .xan-character-select-actions .xan-menu-button { min-height:clamp(30px,4.5vh,39px); padding:6px 10px; font-size:clamp(8px,1vh,10px); letter-spacing:1px; }
        .xan-character-select-actions .xan-menu-button:first-child { grid-column:2; grid-row:1; border-color:#b28b50; color:#e4bd78; }
        .xan-character-select-actions .xan-menu-button:last-child { grid-column:1; grid-row:1; }
        .xan-class-card-head { display:grid; grid-template-columns:minmax(0,1fr) auto; align-items:center; gap:8px 18px; }
        .xan-class-card-head > .xan-class-index { grid-column:1/-1; }
        .xan-class-heading-copy { min-width:0; }
        .xan-class-heading-copy h3 { margin:5px 0 4px; }
        .xan-class-stat-profile { display:grid; grid-template-columns:repeat(4,minmax(58px,1fr)); gap:5px; align-self:center; }
        .xan-class-stat-profile .xan-class-stat { min-width:0; padding:6px 5px; }
        .xan-class-stat-profile .xan-class-stat strong { font-size:11px; }
        .xan-class-stat-profile .xan-class-stat span { font-size:8px; }
        .xan-help-tabs { display:flex; flex-wrap:nowrap; gap:7px; margin:0 0 12px; padding:8px; overflow-x:auto; overscroll-behavior-x:contain; background:rgba(8,8,7,.78); border:1px solid rgba(112,99,76,.48); scrollbar-width:thin; }
        .xan-help-tab { flex:0 0 auto; white-space:nowrap; }
        .xan-help-library { display:grid; grid-template-columns:minmax(205px,260px) minmax(0,1fr); gap:12px; width:100%; min-width:0; min-height:380px; height:min(58vh,620px); max-height:620px; }
        .xan-help-index,.xan-help-article { min-width:0; min-height:0; }
        .xan-help-index { display:flex; flex-direction:column; align-items:stretch; }
        .xan-help-index-label { flex:0 0 auto; }
        .xan-help-topic { flex:0 0 auto; }
        .xan-help-article { width:100%; }
        .xan-menu-panel.is-help .xan-help-tabs,
        .xan-menu-panel.is-help .xan-help-library,
        .xan-menu-panel.is-help .xan-menu-button { pointer-events:auto; }
        .xan-help-index { min-width:0; overflow:auto; padding:9px; background:rgba(8,8,7,.78); border:1px solid rgba(112,99,76,.48); }
        .xan-help-index-label { margin:0 0 8px; color:#c29a54; font:10px monospace; letter-spacing:1.4px; }
        .xan-help-topic { display:block; width:100%; margin:0 0 5px; padding:8px 9px; text-align:left; color:#bdb19c; background:rgba(22,21,18,.78); border:1px solid rgba(112,99,76,.35); cursor:pointer; font:10px/1.35 monospace; }
        .xan-help-topic:hover,.xan-help-topic[aria-current="page"] { color:#e4bd78; border-color:#b38b4e; background:rgba(58,45,27,.58); }
        .xan-help-article { min-width:0; overflow:auto; padding:16px; background:rgba(8,8,7,.78); border:1px solid rgba(112,99,76,.48); }
        .xan-help-article-kicker { margin:0 0 7px; color:#b59a6b; font:9px monospace; letter-spacing:1.7px; }
        .xan-help-article h3 { margin:0 0 10px; color:#e4bd78; font:normal 21px Georgia,serif; }
        .xan-help-article-intro { margin:0 0 15px; color:#ded6c5; font:12px/1.65 Georgia,serif; }
        .xan-help-article-section { margin:0 0 13px; padding:0 0 11px; border-bottom:1px solid rgba(112,99,76,.3); }
        .xan-help-article-section:last-child { margin:0; padding:0; border:0; }
        .xan-help-article-section h4 { margin:0 0 6px; color:#c29a54; font:10px monospace; letter-spacing:1.3px; }
        .xan-help-article-section p,.xan-help-article-section li { color:#bdb19c; font:11px/1.65 monospace; }
        .xan-help-article-section p { margin:4px 0; }
        .xan-help-article-section ul { margin:5px 0 0; padding-left:18px; }
        .xan-help-article-section li { margin:3px 0; }
        @media (max-width:680px) {
            .xan-menu-panel.is-help { top:10px; width:calc(100vw - 20px); max-height:calc(100vh - 20px); padding:12px; }
            .xan-help-library { grid-template-columns:minmax(112px,.38fr) minmax(0,1fr); gap:7px; min-height:0; height:58vh; max-height:620px; }
            .xan-help-index { display:flex; gap:4px; padding:6px; }
            .xan-help-index-label { margin-bottom:5px; font-size:8px; letter-spacing:.8px; }
            .xan-help-topic { margin:0; min-height:34px; padding:6px; font-size:8px; overflow-wrap:anywhere; }
            .xan-help-article { max-height:none; padding:10px; }
            .xan-help-article h3 { font-size:17px; }
            .xan-help-article-intro { font-size:11px; }
            .xan-help-article-section p,.xan-help-article-section li { font-size:9px; }
        }
        .xan-help-tab { min-height:36px; padding:8px 12px; color:#bdb19c; background:rgba(22,21,18,.88); border:1px solid rgba(160,128,76,.5); cursor:pointer; font:10px monospace; letter-spacing:1px; }
        .xan-help-tab[aria-selected="true"] { color:#e4bd78; border-color:#d2ad68; background:rgba(58,45,27,.58); }
        .xan-help-section { padding:14px; background:rgba(8,8,7,.72); border:1px solid rgba(112,99,76,.42); }
        .xan-help-section h3 { margin:0 0 10px; color:#c29a54; font:11px monospace; letter-spacing:1.5px; }
        .xan-help-entry { margin:0 0 11px; padding-left:9px; border-left:1px solid rgba(160,128,76,.48); }
        .xan-help-entry:last-child { margin-bottom:0; }
        .xan-help-entry strong { color:#e0d4bd; font:12px Georgia,serif; }
        .xan-help-entry p { margin:4px 0 0; color:#bdb19c; font:11px/1.55 monospace; }
        .xan-help-stat-grid { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:8px; }
        .xan-help-stat-grid .xan-help-entry { padding:9px; margin:0; background:rgba(36,32,25,.42); }
        .xan-help-progression { margin-top:12px; padding-top:10px; border-top:1px solid rgba(112,99,76,.35); }
        .xan-help-progression p { margin:6px 0 0; color:#bdb19c; font:11px/1.55 monospace; }
        @media (max-width:680px) {
            .xan-class-card-head { grid-template-columns:minmax(0,1fr); }
            .xan-class-card-head > .xan-class-index { grid-column:auto; }
            .xan-class-stat-profile { grid-template-columns:repeat(4,minmax(0,1fr)); }
            .xan-help-stat-grid { grid-template-columns:1fr; }
        }

        .xan-class-detail-card { display:flex; flex-direction:column; flex:1 1 auto; min-height:0; margin:0; padding:clamp(6px,1vh,12px); overflow:hidden; background:linear-gradient(145deg,rgba(24,22,18,.98),rgba(8,8,7,.97)); border:1px solid rgba(194,154,84,.72); box-shadow:inset 0 0 34px rgba(0,0,0,.3),0 8px 28px rgba(0,0,0,.4); }
        .xan-class-detail-card .xan-class-card-head { display:grid; grid-template-columns:minmax(0,1fr) auto; gap:4px 10px; align-items:center; padding-bottom:5px; margin-bottom:6px; }
        .xan-class-detail-card .xan-class-card-head > .xan-class-index { grid-column:1/-1; font-size:7px; }
        .xan-class-detail-card .xan-class-heading-copy h3 { margin:0 0 2px; font-size:clamp(14px,1.8vh,19px); }
        .xan-class-detail-card .xan-class-role { font-size:7px; }
        .xan-class-detail-layout { display:grid; grid-template-columns:minmax(0,.82fr) minmax(0,1.5fr); gap:clamp(6px,1vw,12px); min-height:0; flex:1 1 auto; height:auto; }
        .xan-class-detail-layout > section { min-width:0; min-height:0; overflow:hidden; }
        .xan-class-disciplines { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); align-items:start; gap:6px; }
        .xan-class-detail-card .xan-class-description { margin:3px 0 5px; font-size:clamp(7px,.95vh,9px); line-height:1.25; }
        .xan-class-detail-card .xan-class-section-title { margin:5px 0 3px; padding-bottom:2px; font-size:7px; letter-spacing:1px; }
        .xan-class-detail-card .xan-class-ability { margin:0 0 4px; padding-left:5px; }
        .xan-class-detail-card .xan-class-ability strong { font-size:clamp(8px,1vh,10px); }
        .xan-class-detail-card .xan-class-ability p { margin-top:1px; font:clamp(7px,.88vh,8px)/1.2 monospace; -webkit-line-clamp:2; }
        .xan-class-detail-card .xan-class-stat-profile { gap:3px; }
        .xan-class-detail-card .xan-class-stat-profile .xan-class-stat { padding:3px 2px; }
        .xan-class-detail-card .xan-class-stat-profile .xan-class-stat strong { font-size:8px; }
        .xan-class-detail-card .xan-class-stat-profile .xan-class-stat span { margin-top:1px; font-size:6px; line-height:1.1; }
        .xan-class-detail-card .xan-class-discipline { min-width:0; padding:5px; background:rgba(8,8,7,.58); border:1px solid rgba(112,99,76,.3); }
        .xan-class-detail-card .xan-class-discipline h5 { margin:0 0 3px; font:8px monospace; letter-spacing:.8px; }
        .xan-class-detail-card .xan-class-discipline > p { margin:0 0 4px; color:#aaa18f; font:7px/1.2 monospace; }
        .xan-class-detail-card .xan-class-shared-note { margin:4px 0 0; font:7px/1.2 monospace; }
        .xan-class-framework.compact { margin-top:12px; margin-bottom:12px; }

        .xan-class-intro {
            margin: 0 0 14px;
            color: #bdb19c;
            font: 11px/1.55 monospace;
            letter-spacing: .35px;
        }

        .xan-class-framework {
            display: grid;
            grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr);
            gap: 12px;
            margin: 0 0 16px;
            padding: 12px;
            background: rgba(8,8,7,.72);
            border: 1px solid rgba(112,99,76,.42);
        }

        .xan-class-framework h3,
        .xan-class-framework h4 {
            margin: 0 0 8px;
            color: #c29a54;
            font: 10px monospace;
            letter-spacing: 1.5px;
        }

        .xan-class-stat-grid {
            display: grid;
            grid-template-columns: repeat(4, minmax(0, 1fr));
            gap: 6px;
        }

        .xan-class-stat {
            padding: 7px 5px;
            background: rgba(36,32,25,.72);
            border: 1px solid rgba(112,99,76,.32);
            text-align: center;
        }

        .xan-class-stat strong {
            display: block;
            color: #e0d4bd;
            font: 12px Georgia, "Times New Roman", serif;
        }

        .xan-class-stat span {
            display: block;
            margin-top: 4px;
            color: #9e927d;
            font: 9px/1.35 monospace;
        }

        .xan-class-framework p {
            margin: 5px 0 0;
            color: #bdb19c;
            font: 10px/1.5 monospace;
        }

        .xan-class-grid {
            display: grid;
            grid-template-columns: repeat(3, minmax(0, 1fr));
            align-items: start;
            gap: 12px;
        }

        .xan-class-card {
            min-width: 0;
            padding: 13px;
            color: #c9beaa;
            background: linear-gradient(150deg, rgba(24,22,18,.96), rgba(10,10,9,.94));
            border: 1px solid rgba(160,128,76,.48);
            box-shadow: inset 0 0 24px rgba(0,0,0,.22);
        }

        .xan-class-card.is-selected {
            border-color: #d2ad68;
            box-shadow: inset 0 0 0 1px rgba(210,173,104,.32), 0 0 18px rgba(194,154,84,.16);
        }

        .xan-class-card.is-selected .xan-class-card-head {
            border-bottom-color: rgba(210,173,104,.72);
        }

        .xan-class-select {
            width: 100%;
            min-height: 34px;
            margin-top: 12px;
            padding: 7px 9px;
            color: #d8cfbd;
            background: rgba(22,21,18,.88);
            border: 1px solid rgba(160,128,76,.65);
            cursor: pointer;
            font: 9px monospace;
            letter-spacing: 1.5px;
        }

        .xan-class-select:hover:not(:disabled),
        .xan-class-select:focus-visible {
            color: #e4bd78;
            border-color: #d2ad68;
            outline: none;
        }

        .xan-class-select:disabled {
            color: #d2ad68;
            background: rgba(58,45,27,.58);
            border-color: #b28b50;
            cursor: default;
        }

        .xan-class-card-head {
            padding-bottom: 9px;
            margin-bottom: 10px;
            border-bottom: 1px solid rgba(160,128,76,.36);
        }

        .xan-class-index {
            display: block;
            color: #9b8158;
            font: 9px monospace;
            letter-spacing: 1.5px;
        }

        .xan-class-card h3 {
            margin: 5px 0 4px;
            color: #e0d4bd;
            font: normal 20px Georgia, "Times New Roman", serif;
            letter-spacing: 1px;
        }

        .xan-class-role {
            margin: 0;
            color: #b99b68;
            font: 9px monospace;
            letter-spacing: 1px;
            text-transform: uppercase;
        }

        .xan-class-description {
            margin: 8px 0 12px;
            color: #bdb19c;
            font: 11px/1.5 Georgia, "Times New Roman", serif;
        }

        .xan-class-section-title {
            margin: 12px 0 7px;
            padding-bottom: 4px;
            color: #c29a54;
            border-bottom: 1px solid rgba(112,99,76,.3);
            font: 9px monospace;
            letter-spacing: 1.5px;
        }

        .xan-class-ability {
            margin: 0 0 8px;
            padding-left: 8px;
            border-left: 1px solid rgba(160,128,76,.38);
        }

        .xan-class-ability:last-child { margin-bottom: 0; }

        .xan-class-ability-head {
            display: flex;
            flex-wrap: wrap;
            align-items: baseline;
            justify-content: space-between;
            gap: 3px 7px;
        }

        .xan-class-ability strong {
            color: #e0d4bd;
            font: 11px Georgia, "Times New Roman", serif;
        }
        .xan-class-cost { color:#c29a54; font:8px/1.2 monospace; letter-spacing:.35px; text-align:right; }


        .xan-class-ability p {
            display: -webkit-box;
            -webkit-box-orient: vertical;
            -webkit-line-clamp: 2;
            overflow: hidden;
            margin: 3px 0 0;
            color: #aaa18f;
            font: 10px/1.35 monospace;
        }

        .xan-class-ability { cursor: help; }
        .xan-class-ability:focus-visible { outline: 1px solid #c29a54; outline-offset: 2px; }
        .xan-class-ability strong { display:block; margin-bottom:1px; }

        .xan-class-discipline {
            margin-top: 9px;
            padding: 9px;
            background: rgba(7,7,6,.52);
            border: 1px solid rgba(112,99,76,.28);
        }

        .xan-class-discipline h5 {
            margin: 0 0 4px;
            color: #d4b77f;
            font: 11px Georgia, "Times New Roman", serif;
            letter-spacing: .5px;
        }
        .xan-class-discipline.discipline-mystic_arts h5,
        .xan-class-discipline.discipline-occultism h5 { color:#b78ad8; }
        .xan-class-discipline.discipline-dog h5,
        .xan-class-discipline.discipline-hound h5 { color:#9bb6c9; }
        .xan-class-discipline.discipline-combat_stim h5 { color:#c97866; }
        .xan-class-discipline.discipline-bullet_arts h5 { color:#7e9fc8; }
        .xan-class-discipline.discipline-hunt h5 { color:#b4a16e; }
        .xan-class-discipline.discipline-stance h5 { color:#d18b62; }
        .xan-class-discipline.discipline-miser h5 { color:#c9aa70; }
        .xan-class-discipline.discipline-twelve_chambers h5 { color:#a98bc9; }
        .xan-class-discipline.discipline-homunculus_arts h5 { color:#8fb9a0; }
        .xan-class-discipline.discipline-body_horror h5 { color:#bd777d; }

        .xan-class-discipline > p {
            margin: 0 0 8px;
            color: #9e9686;
            font: 10px/1.4 monospace;
        }

        .xan-class-shared-note {
            margin: 12px 0 0;
            color: #938975;
            font: 9px/1.5 monospace;
        }

        .xan-press-turns { position:absolute; z-index:80; top:14px; right:16px; display:flex; align-items:center; gap:12px; pointer-events:none; }
        .xan-press-turn-side { display:flex; align-items:center; gap:3px; min-height:24px; }
        .xan-press-turn-glyph-wrap { position:relative; display:block; width:clamp(15px,2.4vw,23px); height:clamp(15px,2.4vw,23px); flex:0 0 auto; }
        .xan-press-turn-glyph-outline { position:absolute; inset:-3px; z-index:0; background:rgba(224,205,164,.92); filter:blur(3px); opacity:0; transform:scale(1.16); pointer-events:none; }
        .xan-press-turn-glyph-wrap.is-active .xan-press-turn-glyph-outline { opacity:.68; }
        .xan-press-turn-glyph-wrap.is-wounded .xan-press-turn-glyph-outline { opacity:.42; animation:xan-press-turn-wounded-outline 2.4s ease-in-out infinite; }
        .xan-press-turn-glyph { position:absolute; inset:0; z-index:1; display:block; width:100%; height:100%; background:currentColor; filter:drop-shadow(0 0 3px currentColor); }
        .xan-press-turn-side.is-party { color:#4b9cff; }
        .xan-press-turn-side.is-enemy { color:#e23b45; }
        .xan-press-turn-glyph.is-spent { opacity:.18; filter:none; }
        .xan-press-turn-glyph.is-bonus { filter:drop-shadow(0 0 5px currentColor) drop-shadow(0 0 3px currentColor); }
        .xan-press-turn-glyph.is-ailment { background:#f2d34e; filter:drop-shadow(0 0 2px rgba(242,211,78,.38)); animation:xan-press-turn-ailment 2.4s ease-in-out infinite; }
        @keyframes xan-press-turn-wounded-outline { 0%,100% { opacity:.3; filter:blur(2px); } 50% { opacity:.9; filter:blur(4px); } }
        @keyframes xan-press-turn-ailment { 0%,100% { background:#c6a92f; } 50% { background:#ffe66a; } }
        .xan-press-turns[hidden] { display:none; }
        .xan-combat-stim-skull { display:block; margin:0 auto 10px; text-align:center; font:700 clamp(38px,7vw,58px)/1 Georgia,serif; transition:color .12s ease, text-shadow .12s ease; }
        .xan-combat-stim-skull.is-fire { color:#ed1828; text-shadow:0 0 12px rgba(237,24,40,.62); }
        .xan-combat-stim-skull.is-ice { color:#4ca8f2; text-shadow:0 0 12px rgba(76,168,242,.62); }
        .xan-combat-stim-skull.is-neutral { color:#9c927f; text-shadow:none; }
        .xan-death-screen { position:absolute; z-index:1000; inset:0; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:14px; padding:24px; background:rgba(5,3,3,.98); text-align:center; pointer-events:auto; overflow-y:auto; }
        .xan-death-skull { width:clamp(90px,15vw,150px); height:auto; filter:drop-shadow(0 0 18px rgba(180,0,12,.55)); }
        .xan-results-subtitle { margin:0; color:rgba(228,217,208,.72); font:11px monospace; letter-spacing:3px; }
        .xan-results-content { width:min(620px,100%); max-height:min(42vh,420px); overflow-y:auto; padding:12px 16px; border-top:1px solid rgba(205,20,30,.35); border-bottom:1px solid rgba(205,20,30,.35); text-align:left; }
        .xan-results-group { margin:0 0 14px; }
        .xan-results-group:last-child { margin-bottom:0; }
        .xan-results-group h2 { margin:0 0 7px; color:#d7bda6; font:11px monospace; letter-spacing:2px; }
        .xan-results-row { display:flex; justify-content:space-between; gap:16px; padding:3px 0; color:rgba(228,217,208,.82); font:11px/1.45 monospace; }
        .xan-results-row span:last-child { color:#fff; text-align:right; }
        .xan-results-empty { color:rgba(228,217,208,.5); font:11px monospace; }
        .xan-death-title { margin:0; color:#e00016; font:900 clamp(38px,8vw,76px)/1 Georgia,serif; letter-spacing:.12em; text-shadow:0 0 22px rgba(220,0,18,.45); }
        .xan-death-actions { width:min(360px,100%); display:grid; gap:10px; }
        .xan-death-reason { max-width:min(520px,90%); margin:0; color:rgba(228,217,208,.76); font:12px/1.6 monospace; letter-spacing:.6px; text-align:center; }
        .xan-death-button { min-height:48px; padding:12px 18px; color:#e4d9d0; background:rgba(36,9,10,.92); border:1px solid rgba(205,20,30,.72); font:12px monospace; letter-spacing:2px; cursor:pointer; }
        .xan-death-button:hover { color:#fff; background:rgba(100,5,12,.92); border-color:#ef1524; }
        .xan-death-screen[hidden] { display:none; }
        .xan-death-confirm { position:absolute; z-index:1001; inset:0; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:18px; padding:24px; background:rgba(5,3,3,.985); }
        .xan-death-confirm[hidden] { display:none; }
        .xan-death-confirm-title { margin:0; max-width:520px; color:#e4d9d0; font:16px/1.6 monospace; letter-spacing:1px; }
        .xan-death-confirm-actions { width:min(360px,100%); display:grid; grid-template-columns:1fr 1fr; gap:10px; }

        .xan-menu-map-label {
            margin-top: 20px;
            color: rgba(190,176,151,.65);
            font: 9px monospace;
            letter-spacing: 1px;
        }

        @media (max-width:980px) {
            .xan-class-selector { grid-template-columns:repeat(3,minmax(0,1fr)); }
            .xan-class-detail-layout { grid-template-columns:minmax(0,.72fr) minmax(0,1.4fr); }
        }
        @media (max-width:600px) {
            .xan-main-menu { align-items:flex-end; padding:8px; }
            .xan-menu-panel { width:100%; max-height:calc(100vh - 36px); padding:14px; }
            .xan-menu-panel.is-character-select { top:6px; bottom:6px; width:calc(100vw - 12px); max-height:none; padding:6px; }
            .xan-menu-panel.is-map-select { top:50%; width:calc(100vw - 16px); max-height:calc(100vh - 24px); padding:12px; }
            .xan-class-selector { grid-template-columns:repeat(3,minmax(0,1fr)); gap:3px; padding:4px; }
            .xan-class-selector .xan-class-select { min-height:24px; font-size:7px; }
            .xan-class-detail-layout { grid-template-columns:minmax(0,.78fr) minmax(0,1.35fr); gap:5px; height:auto; flex:1 1 auto; }
            .xan-class-disciplines { grid-template-columns:repeat(2,minmax(0,1fr)); gap:3px; }
            .xan-class-detail-card { min-height:0; padding:5px; }
            .xan-class-detail-card .xan-class-ability p { font-size:6.5px; line-height:1.15; }
            .xan-class-detail-card .xan-class-discipline { padding:3px; }
            .xan-class-detail-card .xan-class-discipline > p { font-size:6px; }
            .xan-character-select-heading { align-items:start; flex-direction:row; }
            .xan-character-select-heading .xan-class-intro { display:none; }
            .xan-character-select-actions { gap:5px; padding-top:5px; }
            .xan-character-select-actions .xan-menu-button { min-height:28px; padding:4px 6px; font-size:7px; }
            .xan-class-framework { grid-template-columns:1fr; }
            .xan-menu-title { font-size:38px; }
            .xan-menu-subtitle { margin-bottom:18px; }
        }

        @media (prefers-reduced-motion: reduce) {
            .xan-menu-button { transition: none; }
        }

        @media (max-width: 380px) {
            .xan-shop-grid { grid-template-columns: 1fr; }
            .xan-product-art { min-height: 58px; }
        }
    `;

    return style;
}

/* =========================================================
   INTERFACE STRUCTURE
   ========================================================= */

function createInterface(mount) {
    const root = element("div");
    root.id = "xanadu-interface";

    root.innerHTML = `
        <div class="xan-sandbox-indicator" role="note" aria-label="Test sandbox environment">
            <strong>TEST SANDBOX</strong>
            PERFORMANCE / GARBAGE-COLLECTION
        </div>
        <section class="xan-main-menu" data-role="main-menu" aria-label="Xanadu main menu">
            <div class="xan-menu-backdrop" aria-hidden="true">
                <img data-role="menu-map-background" alt="">
            </div>
            <div class="xan-menu-panel">
                <p class="xan-menu-kicker">THE FORGOTTEN REALM</p>
                <h1 class="xan-menu-title">XANADU</h1>
                <p class="xan-menu-subtitle">A WORLD BENEATH THE VEIL</p>
                <div class="xan-menu-content" data-role="menu-content">
                    <nav class="xan-menu-actions" aria-label="Main menu">
                        <button class="xan-menu-button" type="button" data-menu-action="MAP"><span>SELECT MAP // DEBUG</span><span>01</span></button>
                        <button class="xan-menu-button" type="button" data-menu-action="CHARACTER"><span>CHARACTER SELECT</span><span>02</span></button>
                        <button class="xan-menu-button" type="button" data-menu-action="HELP"><span>HELP</span><span>03</span></button>
                        <button class="xan-menu-button" type="button" data-menu-action="ABOUT"><span>ABOUT</span><span>04</span></button>
                        <button class="xan-menu-button" type="button" data-menu-action="QUIT"><span>QUIT GAME</span><span>05</span></button>
                    </nav>
                </div>
                <p class="xan-menu-map-label" data-role="menu-map-label">LOADING MAP BACKDROP</p>
            </div>
            <span class="xan-menu-version">INTERFACE ${AUTHORITY_VERSION}</span>
        </section>
        <section class="xan-death-screen" data-role="death-screen" role="alertdialog" aria-modal="true" aria-labelledby="xan-death-title" hidden>
            <svg class="xan-death-skull" viewBox="0 0 240 250" role="img" aria-label="Gruesome red skull" xmlns="http://www.w3.org/2000/svg">
                <path d="M120 12 C58 12 22 56 24 112 C25 146 42 165 62 180 L62 218 L178 218 L178 180 C198 165 215 146 216 112 C218 56 182 12 120 12Z" fill="#65050b" stroke="#e20b1b" stroke-width="8"/>
                <path d="M54 105 C56 76 79 61 99 78 C113 90 105 119 84 128 C65 136 51 124 54 105Z M186 105 C184 76 161 61 141 78 C127 90 135 119 156 128 C175 136 189 124 186 105Z" fill="#090606" stroke="#ff2634" stroke-width="5"/>
                <path d="M120 119 L99 159 L141 159Z" fill="#090606" stroke="#ff2634" stroke-width="4"/>
                <path d="M68 177 L88 168 L101 181 L114 169 L128 181 L141 169 L155 181 L172 171" fill="none" stroke="#ff2634" stroke-width="7"/>
                <path d="M78 218 L78 237 M98 218 L98 241 M120 218 L120 244 M142 218 L142 241 M162 218 L162 237" stroke="#e20b1b" stroke-width="8"/>
            </svg>
            <h1 class="xan-death-title" id="xan-death-title">RUN RESULTS</h1>
            <p class="xan-results-subtitle" data-role="battle-results-subtitle">SESSION RECORD</p>
            <p class="xan-death-reason" data-role="battle-result-reason">The party was defeated.</p>
            <section class="xan-results-content" data-role="battle-results-content" aria-live="polite"></section>
            <div class="xan-death-actions">
                <button class="xan-death-button" type="button" data-death-action="RETURN">RETURN TO WORLD</button>
                <button class="xan-death-button" type="button" data-death-action="RETRY">RETRY ENCOUNTER</button>
                <button class="xan-death-button" type="button" data-death-action="MENU">RETURN TO MAIN MENU</button>
            </div>
            <section class="xan-death-confirm" data-role="return-menu-confirm" role="alertdialog" aria-modal="true" aria-labelledby="xan-return-menu-title" hidden>
                <h2 class="xan-death-confirm-title" id="xan-return-menu-title">Return to the Main Menu and begin a fresh session?</h2>
                <div class="xan-death-confirm-actions">
                    <button class="xan-death-button" type="button" data-death-confirm-action="YES">YES</button>
                    <button class="xan-death-button" type="button" data-death-confirm-action="NO">NO</button>
                </div>
            </section>
        </section>
        <button class="xan-logbook-glyph" type="button" data-logbook-toggle aria-label="Open Log Book" title="Log Book" aria-expanded="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6.2C9.5 4.8 6.3 4.5 2.8 5.6v13c3.5-1.1 6.7-.8 9.2.6 2.5-1.4 5.7-1.7 9.2-.6v-13c-3.5-1.1-6.7-.8-9.2.6Z"/><path d="M12 6.2v13M5.5 8.6c1.7-.3 3.3-.2 4.8.4M18.5 8.6c-1.7-.3-3.3-.2-4.8.4M5.5 12c1.7-.3 3.3-.2 4.8.4M18.5 12c-1.7-.3-3.3-.2-4.8.4"/></svg></button>
        <button class="xan-audio-glyph" type="button" data-audio-toggle aria-label="Open Audio Options" title="Audio Options" aria-expanded="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19.2 20.2c-2.4-1.5-3.5-3.5-3.3-6.1.1-1.7.9-2.7 1.8-3.8 1.1-1.3 1.6-2.5 1.1-4.1-.6-2-2.4-3.2-4.5-3.2-3.1 0-5.7 2.1-6.7 5.1-.5 1.4-.4 3.1-.8 4.2-.4 1.1-1.1 1.7-2.2 2.1-1.1.4-1.8 1.2-1.8 2.3 0 1.3 1 2.2 2.4 2.2h2.1c1.6 0 2.7-.8 3.2-2.2l1-2.7c.3-.8.8-1.2 1.4-1.2"/><path d="M11.1 7.1c1.2-.8 2.8-.4 3.2.8.4 1.1-.2 2.1-1.2 2.7-.8.5-1.2 1.1-1.3 2"/></svg></button>
        <section class="xan-logbook" data-role="logbook" aria-label="Log Book" hidden>
            <header class="xan-logbook-head"><span>FIELD RECORDS</span><button class="xan-logbook-close" type="button" data-logbook-close aria-label="Close Log Book">×</button></header>
            <nav class="xan-logbook-tabs" aria-label="Log categories">
                <button type="button" data-logbook-tab="Runtime" class="active">RUNTIME</button>
                <button type="button" data-logbook-tab="UI/UX">UI / UX</button>
                <button type="button" data-logbook-tab="Battle">BATTLE</button>
                <button type="button" data-logbook-tab="Map">MAP</button>
                <button type="button" data-logbook-tab="World">WORLD</button>
                <button type="button" data-logbook-tab="Diagnostics">DIAG</button>
            </nav>
            <nav class="xan-logbook-subtabs" data-role="logbook-subtabs" aria-label="Runtime sections">
                <button type="button" data-runtime-segment="Runtime_Talk" class="active">TALK</button>
                <button type="button" data-runtime-segment="Runtime_Inspect">INSPECT</button>
            </nav>
            <nav class="xan-logbook-subtabs" data-role="logbook-battle-subtabs" aria-label="Battle log sections" hidden>
                <button type="button" data-battle-log-tab="Battle" class="active">BATTLE</button>
                <button type="button" data-battle-log-tab="Party">PARTY</button>
                <button type="button" data-battle-log-tab="Notifications">NOTIFICATIONS</button>
            </nav>
            <div class="xan-logbook-content" data-role="logbook-content" aria-live="polite"></div>
            <footer class="xan-logbook-actions" data-role="logbook-actions"></footer>
        </section>
        <button class="xan-service-gear" type="button" data-service-gear aria-label="Open service panel" title="Services" aria-expanded="false">⚙</button>
        <header class="xan-header" hidden>
            <h1 class="xan-title">XANADU</h1>
            <nav class="xan-service-tray" data-role="service-tray" aria-label="Service tray">
                ${SERVICE_PANELS.map(panel => `
                    <button class="xan-service-button" type="button" data-service="${panel}" aria-expanded="false">
                        ${SERVICE_PANEL_LABELS[panel]}
                    </button>
                `).join("")}
            </nav>
            <span class="xan-version">INTERFACE ${AUTHORITY_VERSION}</span>
        </header>

        <section class="xan-compass" data-role="compass" aria-label="Exploration Eye">
            <div class="xan-eye-acquisition" data-role="eye-acquisition" hidden aria-hidden="true"></div>
            <button class="xan-eye-control" type="button" data-eye-control aria-label="Grab Eye for free-look" title="Grab Eye for free-look"><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M3 16s4.5-8 13-8 13 8 13 8-4.5 8-13 8S3 16 3 16Z"/><circle cx="16" cy="16" r="4.5"/><circle cx="16" cy="16" r="1.5" fill="currentColor" stroke="none"/></svg></button>
            <span class="xan-eye-direction" data-role="compass-bearing" aria-label="Current cardinal direction">N</span>
            <div class="xan-eye-tooltip" data-role="eye-tooltip" aria-live="off" hidden></div>
        </section>

        <section class="xan-service-pane" data-role="service-pane" aria-label="Service display" hidden>
            <div class="xan-service-pane-heading">
                <span data-role="service-title">SERVICE</span>
                <button class="xan-service-close" type="button" data-service-close aria-label="Close service pane">×</button>
            </div>
            <div class="xan-service-content" data-role="service-content" aria-live="polite"></div>
        </section>

        <section class="xan-minimap" data-role="minimap-window" aria-label="World minimap">
            <div class="xan-minimap-bar" data-minimap-drag>
                <span>WORLD MAP</span>
                <label>OPACITY <input class="xan-minimap-opacity" data-minimap-opacity type="range" min="25" max="100" value="88" aria-label="Minimap opacity"></label>
                <button class="xan-minimap-toggle" type="button" data-minimap-toggle="minimize" aria-label="Minimize world map" title="Minimize world map">−</button>
            </div>
            <div class="xan-minimap-canvas-wrap">
                <canvas class="xan-minimap-canvas" data-role="minimap-canvas" aria-label="Map showing terrain and player position"></canvas>
            </div>
            <footer class="xan-footer" aria-label="Player status ticker">
                <span data-role="footer-level">LEVEL 1</span>
                <span data-role="footer-keys">KEYS 0</span>
                <span data-role="footer-gold">GOLD 0</span>
                <span data-role="footer-location">TOWER</span>
            </footer>
        </section>
        <button class="xan-minimap-glyph" type="button" data-minimap-drag data-minimap-toggle="restore" aria-label="Restore world map" title="Restore world map" hidden>▦</button>

        <aside class="xan-sidebar is-collapsed">
            <button class="xan-sidebar-toggle" type="button" data-sidebar-toggle aria-expanded="false" aria-label="Open discipline panel">DISCIPLINE ›</button>
            <nav class="xan-nav" data-role="navigation">
                <button type="button" data-panel="${getPlayerDisciplineTabs(state.data?.player?.class)[0]?.panel || "ABILITIES"}">
                    ${getPlayerDisciplineTabs(state.data?.player?.class)[0]?.label || "DISCIPLINES"}
                </button>
                ${state.data?.player?.class === "dosa" ? '<button type="button" data-panel="DOG">DOG\'S DISCIPLINE</button>' : ""}
                ${state.data?.player?.class === "hunter" ? '<button type="button" data-panel="HOUND">HOUND STATUS</button>' : ""}
            </nav>

            <section
                class="xan-panel"
                data-role="panel"
                aria-live="polite"
            ></section>
        </aside>

        <section class="xan-party-strip" data-role="party-slots" aria-label="Party status slots">
            <button class="xan-inspect-button" type="button" data-command="ability.inspect" data-role="interaction-button">INSPECT</button>
            <section class="xan-party-card" data-party-slot="player"></section>
            <section class="xan-party-card" data-party-slot="companion-1"></section>
            <section class="xan-party-card" data-party-slot="companion-2"></section>
        </section>

        <section class="xan-turn-menu" data-role="turn-menu" aria-label="Active unit commands" hidden>
            <h2 class="xan-turn-menu-heading" data-role="turn-menu-heading">ACTIVE TURN</h2>
            <div data-role="turn-menu-options"></div>
        </section>

        <section class="xan-utility-box" data-role="utility-box" aria-label="Utility Box">
            <header class="xan-log-heading" data-log-drag>
                <span>UTILITY BOX</span>
                <button class="xan-log-toggle" type="button" data-log-toggle="minimize" aria-label="Minimize Utility Box" title="Minimize Utility Box">−</button>
            </header>
            <nav class="xan-utility-tabs" aria-label="Utility Box tabs">
                <button type="button" data-utility-tab="EVENT_LOG" class="active">EVENT LOG</button>
                <button type="button" data-utility-tab="COMBAT_DATA">COMBAT DATA</button>
            </nav>
            <section class="xan-utility-view" data-utility-view="EVENT_LOG">
                <section class="xan-log" data-role="event-log">
                    <div class="xan-log-entries" data-role="log" aria-live="polite"></div>
                </section>
            </section>
            <section class="xan-utility-view" data-utility-view="COMBAT_DATA" hidden>
                <div class="xan-combat-data" data-role="combat-data" aria-live="polite"><div class="xan-logbook-empty">No enemy selected.</div></div>
            </section>
        </section>
        <button class="xan-log-glyph" type="button" data-log-drag data-log-toggle="restore" aria-label="Restore Utility Box" title="Restore Utility Box" hidden>▤</button>

    `;

    mount.appendChild(root);
    return root;
}

/* =========================================================
   WORLD CANVAS
   ========================================================= */

function drawMinimap() {
    const canvas = state.root?.querySelector('[data-role="minimap-canvas"]');
    const world = state.world || window.XANADU_RUNTIME?.getAuthority?.("world");
    if (!canvas || !world ||
        typeof world.getMapData !== "function" ||
        typeof world.getPlayerState !== "function") return;

    // The World Authority owns the active map. The startup runtime asset is
    // intentionally not used here because transitions replace the active map.
    const map = world.getMapData();
    if (!map || !Array.isArray(map.tiles) || map.tiles.length === 0) return;

    const player = world.getPlayerState();
    if (!player || !Number.isFinite(player.x) || !Number.isFinite(player.z)) return;
    const positionKey = [
        map.id || "",
        map.dungeonId || "",
        Number.isInteger(map.floorIndex) ? map.floorIndex : "",
        map.width || "",
        map.height || "",
        map.tiles.map(tile => tile.terrain).join(","),
        (map.placements || []).map(item => item.type + "@" + item.x + "," + item.z).join(";"),
        Array.isArray(map.edges) ? map.edges.length : 0,
        player.x,
        player.z,
        player.direction
    ].join(":");
    if (state.minimapLastPosition === positionKey &&
        canvas.width === Math.max(1, Math.round(canvas.clientWidth * (window.devicePixelRatio || 1))) &&
        canvas.height === Math.max(1, Math.round(canvas.clientHeight * (window.devicePixelRatio || 1)))) return;

    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.max(1, Math.round(canvas.clientWidth * ratio));
    const height = Math.max(1, Math.round(canvas.clientHeight * ratio));
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) return;
    context.clearRect(0, 0, width, height);

    const scale = Math.min(width / map.width, height / map.height);
    const mapWidth = map.width * scale;
    const mapHeight = map.height * scale;
    const offsetX = (width - mapWidth) / 2;
    const offsetY = (height - mapHeight) / 2;

    context.fillStyle = "#090908";
    context.fillRect(0, 0, width, height);
    for (const tile of map.tiles) {
        context.fillStyle = tile.terrain === "room" ? "#92734f" :
            tile.terrain === "safeRoom" ? "#F4B6D2" :
            tile.terrain === "startRoom" ? "#D8C6A0" :
            tile.terrain === "corridor" ? "#777b79" :
            tile.terrain === "water" ? "#426d91" : "#77736b";
        context.fillRect(
            offsetX + tile.x * scale,
            offsetY + tile.z * scale,
            Math.max(1, scale),
            Math.max(1, scale)
        );
    }

    const edgeColors = { unlocked: "#64c878", locked: "#d35c54", yoma: "#e3c64f" };
    for (const edge of map.edges || []) {
        const color = edgeColors[edge.type];
        if (!color) continue;
        context.fillStyle = color;
        const x = offsetX + edge.x * scale;
        const y = offsetY + edge.z * scale;
        const thickness = Math.max(2, scale * .16);
        if (edge.direction === "north") context.fillRect(x, y, scale, thickness);
        else if (edge.direction === "south") context.fillRect(x, y + scale - thickness, scale, thickness);
        else if (edge.direction === "east") context.fillRect(x + scale - thickness, y, thickness, scale);
        else if (edge.direction === "west") context.fillRect(x, y, thickness, scale);
    }

    for (const item of map.placements || []) {
        if (item.type !== "obelisk") continue;
        const x = offsetX + (item.x + .5) * scale, y = offsetY + (item.z + .5) * scale;
        const size = Math.max(3, scale * .34);
        context.fillStyle = "#000000";
        context.strokeStyle = "#F4B6D2";
        context.lineWidth = Math.max(1, ratio);
        context.beginPath();
        context.moveTo(x, y - size);
        context.lineTo(x + size * .82, y + size * .7);
        context.lineTo(x - size * .82, y + size * .7);
        context.closePath();
        context.fill();
        context.stroke();
    }

    const centerX = offsetX + (player.x + .5) * scale;
    const centerY = offsetY + (player.z + .5) * scale;
    const directions = [ [0, -1], [1, 0], [0, 1], [-1, 0] ];
    const direction = directions[((Math.round(player.direction) % 4) + 4) % 4];
    const radius = Math.max(4, scale * .34);
    context.save();
    context.translate(centerX, centerY);
    context.rotate(Math.atan2(direction[1], direction[0]) + Math.PI / 2);
    context.fillStyle = "#fff1c7";
    context.strokeStyle = "#302316";
    context.lineWidth = Math.max(1, ratio);
    context.beginPath();
    context.moveTo(0, -radius * 1.45);
    context.lineTo(radius * .9, radius);
    context.lineTo(0, radius * .55);
    context.lineTo(-radius * .9, radius);
    context.closePath();
    context.fill();
    context.stroke();
    context.restore();
    state.minimapLastPosition = positionKey;
}

function runMinimapFrame() {
    if (!state.root) return;
    if (!state.menuActive) { drawMinimap(); updateCompassFrame(); }
    state.minimapFrame = requestAnimationFrame(runMinimapFrame);
}

function isBattleActive() { const phase=state.battle?.getState?.()?.phase; return Boolean(phase && phase!=="idle" && phase!=="ended"); }
const EYE_ACQUISITION_DURATION_MS = 1000;
function ensureEyeAcquisitionTicks(ring) {
    if(!ring||ring.dataset.ticksReady==="true")return;
    const namespace="http://www.w3.org/2000/svg",svg=document.createElementNS(namespace,"svg");
    svg.setAttribute("viewBox","0 0 70 70");svg.setAttribute("aria-hidden","true");
    for(let index=0;index<24;index++){
        const angle=(index/24)*Math.PI*2-Math.PI/2;
        const tick=document.createElementNS(namespace,"line");
        tick.setAttribute("x1",String(35+Math.cos(angle)*26));tick.setAttribute("y1",String(35+Math.sin(angle)*26));
        tick.setAttribute("x2",String(35+Math.cos(angle)*32));tick.setAttribute("y2",String(35+Math.sin(angle)*32));
        svg.appendChild(tick);
    }
    ring.appendChild(svg);ring.dataset.ticksReady="true";
}
function setEyeAcquisitionProgress(ring,progress) {
    if(!ring)return;ensureEyeAcquisitionTicks(ring);
    const filled=Math.ceil(Math.max(0,Math.min(1,progress))*24);
    ring.querySelectorAll("line").forEach((tick,index)=>tick.classList.toggle("is-filled",index<filled));
}
const EYE_ACTIONS = Object.freeze({
    false_wall:"DEMOLISH", booby_trapped_chest:"DISARM",
    booby_trapped_door:"LOCKPICK", false_candle:"EXTINGUISH",
    false_door:"LOCKPICK", magically_sealed_door:"DISPEL"
});
function updateCompassFrame() {
    const compass=state.root?.querySelector('[data-role="compass"]'); if(!compass||!state.world)return;
    const unavailable=state.menuActive||isBattleActive(); compass.hidden=unavailable; if(unavailable){if(state.eyeDrag){state.eyeDrag.acquired=null;endEyeDrag();}return;}
    const look=state.world.getEyeLookState?.(),bearing=compass.querySelector('[data-role="compass-bearing"]');
    if(look&&bearing) bearing.textContent=["N","E","S","W"][Math.round(look.headingDegrees/90)%4];
    const observation=state.world.getEyeObservation?.(),tooltip=compass.querySelector('[data-role="eye-tooltip"]');
    if(tooltip){const visible=Boolean(observation?.available&&observation?.found&&observation?.message);tooltip.hidden=!visible;if(visible)tooltip.textContent=observation.message;}
    const ring=compass.querySelector('[data-role="eye-acquisition"]');
    if(ring)ensureEyeAcquisitionTicks(ring);
    if(state.eyeDrag&&observation?.available&&observation?.found){
        const now=performance.now(),id=observation.id;
        if(!state.eyeAcquisition||state.eyeAcquisition.id!==id){state.eyeAcquisition={id,type:observation.type,startedAt:now,complete:false};state.eyeDrag.acquired=null;}
        const progress=Math.min(1,(now-state.eyeAcquisition.startedAt)/EYE_ACQUISITION_DURATION_MS);
        if(ring){ring.hidden=false;setEyeAcquisitionProgress(ring,progress);}
        if(progress>=1&&!state.eyeAcquisition.complete){
            state.eyeAcquisition.complete=true;
            state.eyeDrag.acquired={id,type:observation.type,action:observation.action||EYE_ACTIONS[observation.type]||"INTERACT",message:observation.message,label:observation.label};
            emitCommand("eye.acquire:"+id);
        }
    }else{
        state.eyeAcquisition=null;
        if(state.eyeDrag)state.eyeDrag.acquired=null;
        if(ring){ring.hidden=true;setEyeAcquisitionProgress(ring,0);}
    }
}
function beginEyeDrag(event) {
    if(event.button!==0||isBattleActive()||state.menuActive||!state.world)return;
    const button=event.target instanceof Element?event.target.closest("[data-eye-control]"):null;if(!button||!state.root?.contains(button)||!state.world.beginEyeLook?.())return;
    state.pendingEyeTarget=null;state.eyeAcquisition=null;setInteractionButtonMode("INSPECT");
    state.eyeDrag={pointerId:event.pointerId,button,startX:event.clientX,startY:event.clientY,acquired:null};button.classList.add("is-dragging");button.style.setProperty("--eye-x","0px");button.style.setProperty("--eye-y","0px");button.setPointerCapture?.(event.pointerId);event.preventDefault();event.stopPropagation();
}
function moveEyeDrag(event) {const drag=state.eyeDrag;if(!drag||event.pointerId!==drag.pointerId)return;const dx=Math.max(-42,Math.min(42,event.clientX-drag.startX)),dy=Math.max(-42,Math.min(42,event.clientY-drag.startY));drag.button.style.setProperty("--eye-x",dx+"px");drag.button.style.setProperty("--eye-y",dy+"px");state.world.setEyeLookOffset(dx/42*30,-dy/42*45);event.preventDefault();}
function endEyeDrag(event=null) {
    const drag=state.eyeDrag;if(!drag||(event&&event.pointerId!==undefined&&event.pointerId!==drag.pointerId))return;
    state.eyeDrag=null;drag.button.classList.remove("is-dragging");drag.button.style.setProperty("--eye-x","0px");drag.button.style.setProperty("--eye-y","0px");
    const ring=state.root?.querySelector('[data-role="eye-acquisition"]');if(ring){ring.hidden=true;setEyeAcquisitionProgress(ring,0);}
    state.pendingEyeTarget=drag.acquired||null;
    if(state.pendingEyeTarget)setInteractionButtonMode(state.pendingEyeTarget.action,state.pendingEyeTarget);
    else setInteractionButtonMode("INSPECT");
    state.eyeAcquisition=null;state.world?.releaseEyeLook?.();
}

function beginMinimapDrag(event) {
    if(event.button!==0||event.target.closest("input,[data-minimap-toggle]"))return;
    const target=event.target instanceof Element?event.target:null;
    const panel=target?.closest("[data-minimap-drag]")?.closest(".xan-minimap,.xan-minimap-glyph");
    if(!panel||!state.root?.contains(panel))return;
    const rect=panel.getBoundingClientRect(),rootRect=state.root.getBoundingClientRect();
    state.minimapDrag={panel,pointerX:event.clientX,pointerY:event.clientY,left:rect.left-rootRect.left,top:rect.top-rootRect.top,moved:false};event.preventDefault();
}
function moveMinimapDrag(event){const drag=state.minimapDrag;if(!drag)return;const panel=drag.panel;if(!panel?.isConnected){state.minimapDrag=null;return;}const dx=event.clientX-drag.pointerX,dy=event.clientY-drag.pointerY;if(Math.abs(dx)>3||Math.abs(dy)>3)drag.moved=true;const rr=state.root.getBoundingClientRect(),left=drag.left+dx,top=drag.top+dy;panel.style.left=`${Math.min(Math.max(0,rr.width-panel.offsetWidth),Math.max(0,left))}px`;panel.style.top=`${Math.min(Math.max(48,rr.height-panel.offsetHeight),Math.max(48,top))}px`;if(drag.moved&&panel.classList.contains("xan-minimap-glyph"))state.minimapSuppressClick=true;}
function endMinimapDrag(){const drag=state.minimapDrag;state.minimapDrag=null;if(drag?.moved)window.setTimeout(()=>{state.minimapSuppressClick=false;},0);}
function toggleMinimap(mode){const panel=state.root?.querySelector('[data-role="minimap-window"]'),glyph=state.root?.querySelector(".xan-minimap-glyph");if(!panel||!glyph)return;const rr=state.root.getBoundingClientRect();if(mode==="minimize"){const rect=panel.getBoundingClientRect();glyph.style.left=`${Math.max(0,rect.left-rr.left)}px`;glyph.style.top=`${Math.max(48,rect.top-rr.top)}px`;panel.hidden=true;glyph.hidden=false;}else if(mode==="restore"){panel.hidden=false;glyph.hidden=true;}}
function toggleDisciplineSidebar(){const sidebar=state.root?.querySelector(".xan-sidebar"),toggle=state.root?.querySelector("[data-sidebar-toggle]");if(!sidebar||!toggle)return;state.disciplineSidebarExpanded=!state.disciplineSidebarExpanded;sidebar.classList.toggle("is-collapsed",!state.disciplineSidebarExpanded);toggle.setAttribute("aria-expanded",String(state.disciplineSidebarExpanded));toggle.setAttribute("aria-label",state.disciplineSidebarExpanded?"Close discipline panel":"Open discipline panel");toggle.textContent=state.disciplineSidebarExpanded?"DISCIPLINE ‹":"DISCIPLINE ›";}

function beginEventLogDrag(event) {
    if (event.button !== 0) return;
    const target = event.target instanceof Element ? event.target : null;
    if (!target || target.closest("[data-log-toggle]")) return;
    const dragHandle = target.closest("[data-log-drag]");
    if (!dragHandle || !state.root?.contains(dragHandle)) return;
    const panel = dragHandle.closest(".xan-utility-box, .xan-log-glyph");
    if (!panel) return;
    const panelRect = panel.getBoundingClientRect();
    const rootRect = state.root.getBoundingClientRect();
    state.eventLogDrag = {
        panel,
        pointerX: event.clientX,
        pointerY: event.clientY,
        left: panelRect.left - rootRect.left,
        top: panelRect.top - rootRect.top,
        moved: false
    };
    event.preventDefault();
}

function moveEventLogDrag(event) {
    const drag = state.eventLogDrag;
    if (!drag) return;
    const panel = drag.panel;
    if (!panel?.isConnected) {
        state.eventLogDrag = null;
        return;
    }
    const dx = event.clientX - drag.pointerX;
    const dy = event.clientY - drag.pointerY;
    if (Math.abs(dx) > 3 || Math.abs(dy) > 3) drag.moved = true;
    const rootRect = state.root.getBoundingClientRect();
    const maxLeft = Math.max(0, rootRect.width - panel.offsetWidth);
    const maxTop = Math.max(48, rootRect.height - panel.offsetHeight);
    const left = Math.min(maxLeft, Math.max(0, drag.left + dx));
    const top = Math.min(maxTop, Math.max(48, drag.top + dy));
    panel.style.left = `${left}px`;
    panel.style.top = `${top}px`;
    if (drag.moved && panel.classList.contains("xan-log-glyph")) {
        state.eventLogSuppressClick = true;
    }
}

function endEventLogDrag() {
    const drag = state.eventLogDrag;
    state.eventLogDrag = null;
    if (drag?.moved) {
        window.setTimeout(() => {
            state.eventLogSuppressClick = false;
        }, 0);
    }
}

function toggleEventLog(mode) {
    const panel = state.root?.querySelector('[data-role="utility-box"]');
    const glyph = state.root?.querySelector(".xan-log-glyph");
    if (!panel || !glyph) return;
    const rootRect = state.root.getBoundingClientRect();
    if (mode === "minimize") {
        state.eventLogMinimized = true;
        const rect = panel.getBoundingClientRect();
        glyph.style.left = `${Math.max(0, rect.left - rootRect.left)}px`;
        glyph.style.top = `${Math.max(48, rect.top - rootRect.top)}px`;
        panel.hidden = true;
        glyph.hidden = false;
    } else if (mode === "restore") {
        state.eventLogMinimized = false;
        panel.hidden = false;
        glyph.hidden = true;
    }
}

function mountWorldCanvas(canvas) {
    if (!canvas) return false;

    if (!(canvas instanceof HTMLCanvasElement)) {
        throw new TypeError(
            "[XANADU] World mount must be a canvas element."
        );
    }

    state.worldCanvas = canvas;
    return true;
}

function restoreWorldCanvas() {
    state.worldCanvas = null;
}

/* =========================================================
   GAMEPLAY STATE CONNECTION
   ========================================================= */

function connectWorld(context) {
    const world=context.getAuthority?.("world")||context.runtime?.getAuthority?.("world")||window.XANADU_RUNTIME?.getAuthority?.("world")||null;
    if(!world||typeof world.getObjectReference!=="function"||typeof world.highlightObject!=="function"||typeof world.beginEyeLook!=="function"||typeof world.registerObservationTarget!=="function"||typeof world.removeObservationTarget!=="function"||typeof world.setEyeLookOffset!=="function"||typeof world.releaseEyeLook!=="function"||typeof world.getEyeLookState!=="function"||typeof world.getEyeObservation!=="function")throw new Error("[XANADU] World Authority does not expose the Compass/Eye interface.");
    state.world=world;return true;
}

function connectGameplay(context) {
    const gameplay =
        context.getAuthority?.("gameplay") ||
        context.runtime?.getAuthority?.("gameplay");

    if (!gameplay) {
        throw new Error(
            "[XANADU] Gameplay Authority is unavailable."
        );
    }

    for (const method of [
        "getState",
        "updateState",
        "addLog",
        "subscribe"
    ]) {
        if (typeof gameplay[method] !== "function") {
            throw new Error(
                `[XANADU] Gameplay Authority is missing ${method}().`
            );
        }
    }

    state.gameplay = gameplay;
    state.data = gameplay.getState();

    if (!state.data || typeof state.data !== "object") {
        throw new Error(
            "[XANADU] Gameplay Authority returned invalid state."
        );
    }

    state.unsubscribeGameplay = gameplay.subscribe(snapshot => {
        if (!snapshot || typeof snapshot !== "object") return;
        state.data = snapshot;
        render();
    });
}

function isPressTurnAilment(participant) {
    const conditions = Array.isArray(participant?.conditions) ? participant.conditions : [];
    const disablingTypes = new Set([
        "freeze", "mercenary_freeze", "mercenary_stasis", "roar_stagger", "soul_etcher_stun",
        "hidden_potential_stun", "stun", "stagger", "concussed", "brawler_concussed",
        "sedative", "abilities_sealed", "subsume_latched", "subsume_active"
    ]);
    return conditions.some(condition => {
        const type = String(condition?.type || "").toLowerCase();
        const active = condition.remainingTurns === undefined || Number(condition.remainingTurns) > 0;
        const damageOverTime = type === "damage_over_time" || type.endsWith("_burn") ||
            Number(condition.damagePerTurn) > 0 || Number(condition.damagePerRound) > 0 ||
            condition.damageOverTime === true;
        return active && (damageOverTime || disablingTypes.has(type));
    });
}

function renderPressTurns() {
    const root = state.root;
    if (!root) return;
    let display = root.querySelector(".xan-press-turns");
    const snapshot = state.pressTurnSnapshot;
    const battleSnapshot = state.battle?.getState?.();
    const battleActive = battleSnapshot?.phase === "active";
    const inCombat = Boolean(battleActive && snapshot?.phase && snapshot.phase !== "idle");
    if (!inCombat || !snapshot?.pressTurns) {
        if (display) display.hidden = true;
        return;
    }
    if (!display) {
        display = element("div", "xan-press-turns");
        display.setAttribute("aria-label", "Press Turn availability");
        display.setAttribute("role", "img");
        root.appendChild(display);
    }
    display.hidden = false;
    clear(display);
    const participants = Array.isArray(battleSnapshot?.participants) ? battleSnapshot.participants : [];
    const participantById = new Map(participants.map(participant => [participant.id, participant]));
    const activeSide = snapshot.phase === "enemy" ? "enemy" :
        ["player", "dog"].includes(snapshot.phase) ? "party" : null;
    for (const side of ["party", "enemy"]) {
        const pool = snapshot.pressTurns[side];
        if (!pool || Number(pool.total) < 1) continue;
        const group = element("div", "xan-press-turn-side is-" + side);
        group.setAttribute("aria-label", side === "party" ? "Party Press Turns" : "Enemy Press Turns");
        const glyphs = Array.isArray(pool.glyphs) ? pool.glyphs : [];
        for (const record of glyphs) {
            const participant = participantById.get(record.actorId);
            if (!participant || participant.active === false || participant.eligibleToAct === false ||
                !(Number(participant.vitals?.hp) > 0 ||
                    (participant.id === "dog" && (participant.conditions || []).some(condition => condition.type === "dog_hibernating")) ||
                    (participant.id === "hound" && participant.metadata?.humanForm === true))) continue;
            const hp = Number(participant.vitals?.hp);
            const maxHp = Number(participant.vitals?.maxHp);
            const wounded = Number.isFinite(hp) && Number.isFinite(maxHp) && maxHp > 0 && hp <= maxHp * 0.5;
            const ailment = isPressTurnAilment(participant);
            const active = snapshot.activeActorId === record.actorId;
            const wrapperClasses = ["xan-press-turn-glyph-wrap"];
            if (active) wrapperClasses.push("is-active");
            if (wounded) wrapperClasses.push("is-wounded");
            const wrapper = element("span", wrapperClasses.join(" "));
            wrapper.setAttribute("aria-hidden", "true");
            wrapper.dataset.actorId = record.actorId;
            const glyphUrl = new URL("./ASSETS/press-turn-glyph.svg", import.meta.url).href;
            const outline = element("span", "xan-press-turn-glyph-outline");
            outline.style.maskImage = `url("${glyphUrl}")`;
            outline.style.webkitMaskImage = `url("${glyphUrl}")`;
            outline.style.maskSize = "100% 100%";
            outline.style.webkitMaskSize = "100% 100%";
            outline.style.maskRepeat = "no-repeat";
            outline.style.webkitMaskRepeat = "no-repeat";
            const classes = ["xan-press-turn-glyph"];
            if (record.spent) classes.push("is-spent");
            if (record.bonus) classes.push("is-bonus");
            if (ailment) classes.push("is-ailment");
            const glyph = element("span", classes.join(" "));
            glyph.dataset.actorId = record.actorId;
            glyph.style.maskImage = `url("${glyphUrl}")`;
            glyph.style.webkitMaskImage = `url("${glyphUrl}")`;
            glyph.style.maskSize = "100% 100%";
            glyph.style.webkitMaskSize = "100% 100%";
            glyph.style.maskRepeat = "no-repeat";
            glyph.style.webkitMaskRepeat = "no-repeat";
            wrapper.append(outline, glyph);
            group.appendChild(wrapper);
        }
        group.style.opacity = activeSide && activeSide !== side ? ".68" : "1";
        display.appendChild(group);
    }
}
let presentationGateToken = 0;
let presentationGateElement = null;
let presentationGateKeyHandler = null;
let presentationGatePromise = null;

function cancelPresentationGate() {
    presentationGateToken += 1;
    if (presentationGateKeyHandler) {
        document.removeEventListener("keydown", presentationGateKeyHandler, true);
        presentationGateKeyHandler = null;
    }
    presentationGateElement?.remove();
    presentationGateElement = null;
    presentationGatePromise = null;
}

function runPresentationGate(kind, outcome = null) {
    if (!state.root) return Promise.resolve(false);
    const key = kind === "terminal" ? "terminal:" + outcome : "encounter";
    if (presentationGateElement?.dataset.gateKey === key && presentationGatePromise) return presentationGatePromise;

    cancelPresentationGate();
    const token = presentationGateToken;
    const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches === true;
    const terminal = kind === "terminal";
    const victory = outcome === "victory";
    const duration = reducedMotion ? 120 : terminal ? (victory ? 2050 : 2350) : 1120;
    const overlay = document.createElement("div");
    overlay.className = "xan-presentation-gate";
    overlay.dataset.gateKey = key;
    overlay.setAttribute("role", "presentation");
    overlay.setAttribute("aria-live", "assertive");
    Object.assign(overlay.style, {
        position: "absolute", inset: "0", zIndex: "2000", display: "grid",
        placeItems: "center", overflow: "hidden", pointerEvents: "auto",
        background: "transparent", opacity: "1",
        color: victory ? "#d8c49b" : terminal ? "#a52a30" : "#d8c49b",
        font: "900 clamp(28px, 7vw, 68px)/1 Georgia, serif",
        letterSpacing: terminal ? ".18em" : ".28em",
        textAlign: "center", textShadow: "0 3px 24px rgba(0,0,0,.9)"
    });
    const title = document.createElement("div");
    title.textContent = terminal ? (victory ? "VICTORY" : "DEFEAT") : "";
    Object.assign(title.style, {
        position: "relative", zIndex: "2", opacity: terminal ? "0" : "0",
        transform: "translateY(12px)", padding: "20px",
        transition: "opacity 420ms ease, transform 620ms cubic-bezier(.2,.8,.2,1)"
    });
    const texture = document.createElement("div");
    Object.assign(texture.style, {
        position: "absolute", inset: "-20%", opacity: terminal ? ".12" : ".18",
        background: "repeating-linear-gradient(132deg, transparent 0 34px, rgba(210,190,150,.16) 35px 37px, transparent 38px 72px)",
        transform: "translateX(-12%) skewX(-12deg)",
        transition: "transform 900ms cubic-bezier(.2,.7,.2,1), opacity 700ms ease"
    });
    const curtains = [0, 1, 2].map(index => {
        const band = document.createElement("div");
        Object.assign(band.style, {
            position: "absolute", zIndex: "1", left: "-5%", top: (index * 33.333) + "%",
            width: "110%", height: "34%", background: "linear-gradient(90deg,#050504 0%,#17150f 52%,#050504 100%)",
            borderBottom: "1px solid rgba(190,160,105,.12)",
            transform: "translateX(-112%) skewX(-9deg)",
            transition: "transform 480ms cubic-bezier(.72,0,.24,1)",
            transitionDelay: (index * 65) + "ms"
        });
        return band;
    });
    overlay.append(texture, ...curtains, title);
    state.root.appendChild(overlay);
    presentationGateElement = overlay;

    presentationGateKeyHandler = event => {
        event.preventDefault();
        event.stopImmediatePropagation();
    };
    document.addEventListener("keydown", presentationGateKeyHandler, true);

    presentationGatePromise = new Promise(resolve => {
        const finish = () => {
            if (token !== presentationGateToken) return resolve(false);
            if (presentationGateKeyHandler) {
                document.removeEventListener("keydown", presentationGateKeyHandler, true);
                presentationGateKeyHandler = null;
            }
            overlay.remove();
            if (presentationGateElement === overlay) presentationGateElement = null;
            if (token === presentationGateToken) presentationGatePromise = null;
            resolve(true);
        };
        if (reducedMotion) {
            window.setTimeout(finish, duration);
            return;
        }
        requestAnimationFrame(() => {
            if (token !== presentationGateToken) return finish();
            texture.style.transform = "translateX(12%) skewX(-12deg)";
            curtains.forEach(band => { band.style.transform = "translateX(0) skewX(-9deg)"; });
            if (terminal) {
                title.style.transitionDelay = "360ms";
                title.style.opacity = "1";
                title.style.transform = "translateY(0)";
            }
            window.setTimeout(() => {
                if (token !== presentationGateToken) return finish();
                title.style.opacity = "0";
                curtains.forEach((band, index) => {
                    band.style.transitionDelay = ((2 - index) * 65) + "ms";
                    band.style.transform = "translateX(112%) skewX(-9deg)";
                });
                window.setTimeout(finish, 680);
            }, duration);
        });
    });
    return presentationGatePromise;
}

function connectBattle(context) {
    const battle =
        context.getAuthority?.("battle") ||
        context.runtime?.getAuthority?.("battle") ||
        window.XANADU_RUNTIME?.getAuthority?.("battle") ||
        null;

    if (!battle || typeof battle.getState !== "function" || typeof battle.subscribe !== "function") {
        return false;
    }

    state.battle = battle;
    const initial = battle.getState();
    state.combatParticipants = initial?.phase === "active" && Array.isArray(initial.participants)
        ? initial.participants.map(participant => ({ ...participant })) : [];
    const initialPlayer = Array.isArray(initial?.participants)
        ? initial.participants.find(participant => participant.id === "player") : null;
    state.lastSoulEtcherPlayerHp = initialPlayer ? Number(initialPlayer.vitals?.hp) : null;
    state.soulEtcherAbsorbResult = ["success", "failure"].includes(initialPlayer?.metadata?.soulEtcherAbsorbResult)
        ? initialPlayer.metadata.soulEtcherAbsorbResult : null;
    state.soulEtcherHeartFlash = null;
    if (state.soulEtcherHeartFlashTimer !== null) clearTimeout(state.soulEtcherHeartFlashTimer);
    state.soulEtcherHeartFlashTimer = null;
    state.deathScreenVisible = initial?.phase === "ended" && ["victory", "defeat"].includes(initial.result?.outcome);
    state.battleResultReason = initial?.result?.reason || "";
    state.battleResultData = initial?.result?.metadata?.results || null;
    state.unsubscribeBattle = battle.subscribe((snapshot, eventType) => {
        const participants = Array.isArray(snapshot?.participants) ? snapshot.participants : [];
        const playerParticipant = participants.find(participant => participant.id === "player") || null;
        const playerHp = playerParticipant ? Number(playerParticipant.vitals?.hp) : null;
        const battleRestarted = eventType === "battle-initializing" || eventType === "battle-started";
        if (battleRestarted) {
            if (eventType === "battle-initializing") void runPresentationGate("encounter");
            state.soulEtcherHeartFlash = null;
            if (state.soulEtcherHeartFlashTimer !== null) clearTimeout(state.soulEtcherHeartFlashTimer);
            state.soulEtcherHeartFlashTimer = null;
            state.lastSoulEtcherPlayerHp = Number.isFinite(playerHp) ? playerHp : null;
        }
        if (!battleRestarted && snapshot?.phase === "active" && Number.isFinite(playerHp) && Number.isFinite(state.lastSoulEtcherPlayerHp) &&
            playerHp !== state.lastSoulEtcherPlayerHp) {
            state.soulEtcherHeartFlash = playerHp < state.lastSoulEtcherPlayerHp ? "damage" : "heal";
            if (state.soulEtcherHeartFlashTimer !== null) clearTimeout(state.soulEtcherHeartFlashTimer);
            state.soulEtcherHeartFlashTimer = setTimeout(() => {
                state.soulEtcherHeartFlash = null;
                state.soulEtcherHeartFlashTimer = null;
                render();
            }, 700);
        }
        state.lastSoulEtcherPlayerHp = Number.isFinite(playerHp) ? playerHp : null;
        state.soulEtcherAbsorbResult = ["success", "failure"].includes(playerParticipant?.metadata?.soulEtcherAbsorbResult)
            ? playerParticipant.metadata.soulEtcherAbsorbResult : null;
        state.combatParticipants = snapshot?.phase === "active"
            ? participants.map(participant => ({ ...participant })) : [];
        if (snapshot?.phase !== "active") {
            // Battle snapshots retain historical participants after ending;
            // the live command selection must not retain its last Companion.
            state.activeCombatTurn = null;
        }
        if (!state.combatParticipants.some(participant => participant.id === state.combatDataTargetId && participant.side === "enemy" && Number(participant.vitals?.hp) > 0)) state.combatDataTargetId = null;
        if (state.pendingCombatTargeting) {
            if (snapshot?.phase !== "active") endCombatTargeting();
            else refreshCombatTargetingCandidates();
        }
        const terminalOutcome = snapshot?.result?.outcome;
        const hasTerminalResults = snapshot?.phase === "ended" && ["victory", "defeat"].includes(terminalOutcome);
        // A terminal result is staged behind its own full-screen gate. The report
        // is populated now, but remains hidden until the presentation completes.
        state.deathScreenVisible = hasTerminalResults && eventType !== "battle-ended";
        state.battleResultReason = hasTerminalResults
            ? String(snapshot.result?.reason || "The party was defeated.")
            : "";
        state.battleResultData = hasTerminalResults
            ? snapshot.result?.metadata?.results || null
            : null;

        // The terminal event only needs to refresh combat-facing UI. A full
        // interface render also rebuilds the open panel, logbook, and message
        // history, none of which change when a battle ends. Avoid that work
        // on the defeat path (and on victory/escape) to keep the transition
        // from competing with the death-screen paint.
        if (eventType === "battle-ended") {
            renderVitals();
            renderCombatData();
            renderTurnMenu();
            renderPressTurns();
            const deathScreen = state.root?.querySelector('[data-role="death-screen"]');
            if (deathScreen) {
                deathScreen.hidden = true;
                deathScreen.style.opacity = "0";
            }
            if (hasTerminalResults) {
                void runPresentationGate("terminal", terminalOutcome).then(completed => {
                    if (!completed || state.battle?.getState?.()?.encounterId !== snapshot.encounterId) return;
                    state.deathScreenVisible = true;
                    const screen = state.root?.querySelector('[data-role="death-screen"]');
                    if (screen) {
                        screen.hidden = false;
                        screen.style.transition = "opacity 420ms ease";
                        requestAnimationFrame(() => { screen.style.opacity = "1"; });
                    }
                    renderBattleResults();
                });
            } else {
                state.deathScreenVisible = false;
            }
            return;
        }

        // Battle Authority emits initializing/started and finished/ended
        // synchronously. Skip the intermediate paint; the following event
        // renders the final state before the browser can present a frame.
        if (eventType !== "battle-initializing" && eventType !== "battle-finished") {
            render();
        }
    });

    return true;
}

function dismissBattleResults() {
    state.deathScreenVisible = false;
    state.battleResultReason = "";
    state.battleResultData = null;
    const screen = state.root?.querySelector('[data-role="death-screen"]');
    if (screen) screen.hidden = true;
    return true;
}

function getRuntimeAuthority(context, name) {
    return context.getAuthority?.(name) ||
        context.runtime?.getAuthority?.(name) ||
        window.XANADU_RUNTIME?.getAuthority?.(name) ||
        null;
}

function connectCombatTargeting(context) {
    state.rendering = getRuntimeAuthority(context, "rendering");
    state.yomaBattleAdapter = getRuntimeAuthority(context, "yoma-battle-adapter");
    state.yomaInstanceAuthority = getRuntimeAuthority(context, "yoma-instance");
    state.targetValidator = getRuntimeAuthority(context, "targetValidator");
}

const SINGLE_TARGET_RULES = new Map([
    ["single_enemy", "enemy"],
    ["single_living_enemy", "enemy"],
    ["single_eligible_enemy", "enemy"],
    ["living_enemy", "enemy"],
    ["enemy", "enemy"],
    ["single_unit_class_yoma", "enemy"],
    ["single_marked_enemy", "enemy"],
    ["single_fully_crystallized_enemy", "enemy"],
    ["hunter_indicated_enemy", "enemy"],
    ["single_friendly", "party"],
    ["single_friendly_yoma", "party"],
    ["living_body_horror_clones", "party"]
]);

const MULTI_TARGET_RULES = new Set([
    "all_enemies",
    "all_living_enemies",
    "enemy_party",
    "random_enemies",
    "all_friendly_companions"
]);

const MANUAL_SINGLE_ENEMY_TARGETS = new Set([
    "fire_shot",
    "ice_shot",
    "eat",
    "bribe"
]);

function getCombatTargetPolicy(command) {
    let actionType = "";
    let actionId = "";
    let prefix = "";
    let suffix = "";

    if (command.startsWith("ability.")) {
        actionType = "ability";
        const parts = command.slice("ability.".length).split(":");
        actionId = parts[0];
        suffix = parts.slice(1).join(":");
        prefix = "ability";
        if (actionId === "bribe" &&
            ((parts.length === 2 && Number.isFinite(Number(parts[1]))) ||
             (parts.length >= 3 && Number.isFinite(Number(parts[2]))))) {
            suffix = "";
        }
    } else if (command.startsWith("spell.")) {
        actionType = "spell";
        const parts = command.slice("spell.".length).split(":");
        actionId = parts[0];
        suffix = parts.slice(1).join(":");
        prefix = "spell";
    } else if (command === "occult.embalm" || command.startsWith("occult.embalm.")) {
        actionType = "ability";
        actionId = "embalm";
        suffix = command.slice("occult.embalm.".length);
        prefix = "occult";
    } else if (command === "purification.purify" || command.startsWith("purification.purify.")) {
        actionType = "ability";
        actionId = "purify";
        suffix = command.slice("purification.purify.".length);
        prefix = "purification";
    } else if (command.startsWith("dog.") || command.startsWith("hound.") ||
        command.startsWith("soul_etcher_clone.")) {
        const separator = command.indexOf(".");
        prefix = command.slice(0, separator);
        actionType = "companion_ability";
        const parts = command.slice(separator + 1).split(":");
        actionId = parts[0];
        suffix = parts.slice(1).join(":");
    }

    if (!actionId || suffix) return null;

    let targetRule = prefix === "soul_etcher_clone"
        ? (actionId === "shoot" ? "single_enemy" : null)
        : getSkillRules(actionId)?.target || null;
    if (actionId === "prime_detonate") {
        const player = state.combatParticipants.find(participant => participant.id === "player");
        targetRule = player?.metadata?.soulEtcherPrimed === true &&
            player.metadata?.soulEtcherDetonateReady === true
            ? "all_living_enemies"
            : null;
    }
    if (MANUAL_SINGLE_ENEMY_TARGETS.has(actionId)) targetRule = "single_enemy";

    if (MULTI_TARGET_RULES.has(targetRule)) {
        return {
            actionType,
            actionId,
            prefix,
            side: targetRule === "all_friendly_companions" ? "party" : "enemy",
            mode: "multiple",
            targetRule
        };
    }

    const side = SINGLE_TARGET_RULES.get(targetRule);
    if (!side) return null;
    return {
        actionType,
        actionId,
        prefix,
        side,
        mode: "single",
        targetRule,
        goldOffer: actionId === "bribe"
            ? Number(command.split(":").length === 2 ? command.split(":")[1] : command.split(":")[2])
            : null
    };
}

function getCombatTargetParticipants(policy) {
    const candidates = state.targetValidator?.getTargetableParticipants?.(policy.side) ||
        state.battle?.getParticipants?.(policy.side) ||
        [];

    return candidates.filter(participant => {
        if (!participant || participant.vitals?.targetable === false ||
            participant.metadata?.targetable === false ||
            (policy.side === "enemy" &&
                (!Number.isFinite(participant.vitals?.hp) || participant.vitals.hp <= 0)) ||
            (Number.isFinite(participant.vitals?.hp) && participant.vitals.hp <= 0)) {
            return false;
        }

        if (policy.targetRule === "single_marked_enemy" ||
            policy.targetRule === "hunter_indicated_enemy") {
            return (participant.conditions || []).some(condition =>
                ["mark", "hunter_mark"].includes(condition.type) &&
                Number(condition.remainingTurns ?? 1) > 0
            );
        }

        if (policy.targetRule === "single_fully_crystallized_enemy") {
            return (participant.conditions || []).some(condition =>
                condition.type === "soul_etcher_crystal" &&
                Number(condition.stacks) >= 3
            );
        }

        if (policy.targetRule === "single_eligible_enemy") {
            const definition = getYomaDefinition(participant.metadata?.yomaId);
            const category = String(
                definition?.combatCategory || participant.metadata?.combatCategory || ""
            ).toLowerCase();
            return !["boss", "stalker"].includes(category);
        }

        if (policy.targetRule === "single_unit_class_yoma") {
            const definition = getYomaDefinition(participant.metadata?.yomaId);
            const category = String(
                definition?.combatCategory || participant.metadata?.combatCategory || ""
            ).toLowerCase();
            return category === "unit";
        }

        if (policy.targetRule === "single_friendly_yoma") {
            return participant.id !== "dog" &&
                participant.category === "unit" &&
                Boolean(participant.metadata?.profileId);
        }

        if (policy.targetRule === "all_friendly_companions") {
            return ["companion", "summoned_yoma"].includes(participant.actorFamily);
        }

        if (policy.actionId === "embalm") {
            return !(participant.conditions || []).some(condition =>
                condition.type === "embalm_mark" &&
                Number(condition.remainingTurns) > 0
            );
        }

        if (policy.actionId === "bribe") {
            const definition = getYomaDefinition(participant.metadata?.yomaId);
            const category = String(
                definition?.combatCategory || participant.metadata?.combatCategory || ""
            ).toLowerCase();
            return ["unit", "swarm", "stalker"].includes(category);
        }

        return true;
    });
}

function getEnemyTargetModels() {
    const adapterState = state.yomaBattleAdapter?.getState?.();
    const records = Array.isArray(adapterState?.activeInstances)
        ? adapterState.activeInstances
        : [];
    return records.map(record => ({
        participantId: record.participantId,
        model: state.yomaInstanceAuthority?.getYomaInstance?.(record.instanceId) || null
    })).filter(record => record.participantId && record.model);
}

function refreshCombatTargetingCandidates() {
    const targeting = state.pendingCombatTargeting;
    if (!targeting) return;

    for (const candidate of targeting.candidates) candidate.reticle?.remove();
    for (const card of state.root?.querySelectorAll(".xan-party-card.is-targetable, .xan-party-card.is-target-selected") || []) {
        card.querySelector(".xan-targeting-reticle")?.remove();
        card.classList.remove("is-targetable", "is-target-selected");
    }
    const participants = getCombatTargetParticipants(targeting.policy);
    const models = targeting.policy.side === "enemy" ? getEnemyTargetModels() : [];
    const modelByParticipant = new Map(models.map(record => [record.participantId, record.model]));
    targeting.candidates = participants
        .map(participant => ({
            id: participant.id,
            side: participant.side,
            participant,
            model: modelByParticipant.get(participant.id) || null,
            reticle: null,
            center: null
        }));

    if (targeting.index >= targeting.candidates.length) targeting.index = 0;
    if (targeting.candidates.length && !targeting.candidates.some(candidate => candidate.id === targeting.selectedId)) {
        targeting.selectedId = targeting.candidates[targeting.index]?.id || null;
    }
    if (targeting.policy.side === "enemy") setCombatDataTarget(targeting.selectedId);
    renderCombatTargeting();
    emitCombatTargetingEvent("updated", {
        actionId: targeting.policy.actionId,
        selectedTargetId: targeting.selectedId,
        eligibleTargetIds: targeting.candidates.map(candidate => candidate.id),
        selectedTarget: targeting.candidates.find(candidate =>
            candidate.id === targeting.selectedId
        )?.participant || null,
        mode: targeting.policy.mode
    });
}

function createTargetReticle() {
    return element("span", "xan-targeting-reticle");
}

function emitCombatTargetingEvent(type, detail = {}) {
    if (typeof document === "undefined") return;
    document.dispatchEvent(new CustomEvent("xanadu:combat-targeting", {
        bubbles: true,
        detail: { type, ...detail }
    }));
}

function endCombatTargeting() {
    const wasTargeting = Boolean(state.pendingCombatTargeting);
    const wasCommandSelection = state.pendingCombatTargeting?.mode === "command-select";
    if (state.targetingFrame) cancelAnimationFrame(state.targetingFrame);
    state.targetingFrame = 0;
    state.pendingCombatTargeting = null;
    state.targetingPointerClient = null;
    state.root?.classList.remove("xan-combat-targeting");
    if (state.worldCanvas && state.worldCanvasCursor !== null) {
        state.worldCanvas.style.cursor = state.worldCanvasCursor;
    }
    state.worldCanvasCursor = null;
    state.targetingLayer?.remove();
    state.targetingCursor?.remove();
    state.targetingLayer = null;
    state.targetingCursor = null;
    if (wasCommandSelection) {
        const menu = state.root?.querySelector('[data-role="turn-menu"]');
        if (menu) menu.hidden = true;
    }
    for (const card of state.root?.querySelectorAll(".xan-party-card.is-targetable, .xan-party-card.is-target-selected") || []) {
        card.querySelector(".xan-targeting-reticle")?.remove();
        card.classList.remove("is-targetable", "is-target-selected");
    }
    if (wasTargeting) emitCombatTargetingEvent("ended");
}

function positionTargetReticle(candidate, layer, canvasRect, rootRect, selected, showAll) {
    if (!candidate.model) {
        const card = [...(state.root?.querySelectorAll(".xan-party-card") || [])]
            .find(entry => entry.dataset.actorId === candidate.id);
        if (!card) return;
        card.classList.add("is-targetable");
        card.classList.toggle("is-target-selected", selected);
        if (!candidate.reticle) candidate.reticle = createTargetReticle();
        if (showAll || selected) {
            candidate.reticle.classList.toggle("is-selected", selected);
            if (candidate.reticle.parentElement !== card) card.appendChild(candidate.reticle);
            candidate.reticle.style.left = "50%";
            candidate.reticle.style.top = "50%";
        } else {
            candidate.reticle.remove();
        }
        return;
    }

    if (!candidate.center) {
        const bounds = new THREE.Box3().setFromObject(candidate.model);
        candidate.center = bounds.isEmpty()
            ? candidate.model.position.clone()
            : bounds.getCenter(new THREE.Vector3());
    }

    const projected = candidate.center.clone().project(state.rendering.getCamera());
    const insideView = projected.z >= -1 && projected.z <= 1 &&
        projected.x >= -1.15 && projected.x <= 1.15 &&
        projected.y >= -1.15 && projected.y <= 1.15;
    if (!insideView || (!showAll && !selected)) {
        candidate.reticle?.remove();
        return;
    }

    if (!candidate.reticle) candidate.reticle = createTargetReticle();
    candidate.reticle.classList.toggle("is-selected", selected);
    if (candidate.reticle.parentElement !== layer) layer.appendChild(candidate.reticle);
    candidate.reticle.style.left =
        `${canvasRect.left - rootRect.left + ((projected.x + 1) * canvasRect.width) / 2}px`;
    candidate.reticle.style.top =
        `${canvasRect.top - rootRect.top + ((1 - projected.y) * canvasRect.height) / 2}px`;
}

function renderCombatTargeting() {
    const targeting = state.pendingCombatTargeting;
    if (!targeting || !state.root || !state.targetingLayer) return;

    const canvasRect = state.worldCanvas?.getBoundingClientRect();
    const rootRect = state.root.getBoundingClientRect();
    const showAll = targeting.policy.mode === "multiple";

    for (const candidate of targeting.candidates) {
        if (candidate.model && (!canvasRect || !state.rendering?.getCamera?.())) continue;
        positionTargetReticle(candidate, state.targetingLayer, canvasRect, rootRect,
            candidate.id === targeting.selectedId, showAll);
    }

    const hint = state.targetingLayer.querySelector(".xan-targeting-hint");
    if (hint) {
        hint.textContent = targeting.candidates.length
            ? `${targeting.policy.actionId.replace(/_/g, " ").toUpperCase()} // CLICK TARGET OR ARROWS + ENTER // ESC CANCEL`
            : `${targeting.policy.actionId.replace(/_/g, " ").toUpperCase()} // NO ELIGIBLE TARGETS // ESC CANCEL`;
    }

    if (state.targetingCursor && state.targetingPointerClient) {
        state.targetingCursor.style.left = `${state.targetingPointerClient.x}px`;
        state.targetingCursor.style.top = `${state.targetingPointerClient.y}px`;
    }
}

function scheduleCombatTargetingRender() {
    if (!state.pendingCombatTargeting || state.targetingFrame) return;
    const update = () => {
        state.targetingFrame = 0;
        if (!state.pendingCombatTargeting) return;
        renderCombatTargeting();
        state.targetingFrame = requestAnimationFrame(update);
    };
    state.targetingFrame = requestAnimationFrame(update);
}

function startCombatTargeting(command) {
    const policy = getCombatTargetPolicy(command);
    if (!policy) return false;
    const commandSelection = state.pendingCombatTargeting?.mode === "command-select"
        ? state.pendingCombatTargeting
        : null;
    const commandTargetEligible = commandSelection && policy.side === "enemy" &&
        (policy.mode === "multiple" ||
            getCombatTargetParticipants(policy).some(participant => participant.id === commandSelection.selectedId));
    if (commandTargetEligible) {
        commandSelection.command = command;
        commandSelection.policy = policy;
        return commitCombatTargeting(
            commandSelection.candidates.find(candidate => candidate.id === commandSelection.selectedId) || null
        );
    }
    if (
        state.battle?.getState?.()?.phase !== "active" ||
        !["player", "dog", "hound", "soul_etcher_clone"].includes(state.activeCombatTurn?.kind) ||
        state.talkEncounter?.active ||
        state.menuActive) {
        return false;
    }

    endCombatTargeting();
    const announcingActor = state.activeCombatTurn?.participant?.name || "PLAYER";
    const announcingSkill = String(policy.actionId || "skill").replace(/_/g, " ").toUpperCase();
    try {
        addLog(`${announcingActor} selects ${announcingSkill}.`, "combat");
    } catch (error) {
        console.warn("[XANADU] Could not publish combat skill message:", error);
    }
    state.pendingCombatTargeting = {
        command, policy, candidates: [], index: 0, selectedId: null,
        actorId: state.activeCombatTurn.actorId
    };
    state.root?.classList.add("xan-combat-targeting");
    if (state.worldCanvas) {
        state.worldCanvasCursor = state.worldCanvas.style.cursor;
        state.worldCanvas.style.cursor = "none";
    }
    state.targetingLayer = element("div", "xan-targeting-layer");
    state.targetingLayer.setAttribute("aria-live", "polite");
    state.targetingLayer.appendChild(element("div", "xan-targeting-hint"));
    state.targetingCursor = element("div", "xan-targeting-cursor");
    state.targetingCursor.setAttribute("aria-hidden", "true");
    state.root?.append(state.targetingLayer, state.targetingCursor);
    refreshCombatTargetingCandidates();
    scheduleCombatTargetingRender();
    emitCombatTargetingEvent("started", {
        actionId: policy.actionId,
        mode: policy.mode,
        side: policy.side,
        eligibleTargetIds: state.pendingCombatTargeting.candidates.map(candidate => candidate.id),
        selectedTargetId: state.pendingCombatTargeting.selectedId,
        selectedTarget: state.pendingCombatTargeting.candidates.find(candidate =>
            candidate.id === state.pendingCombatTargeting.selectedId
        )?.participant || null
    });
    return true;
}

function startCombatCommandSelection(clientX, clientY) {
    if (state.battle?.getState?.()?.phase !== "active" ||
        !["dog", "hound", "soul_etcher_clone"].includes(state.activeCombatTurn?.kind) ||
        state.talkEncounter?.active || state.menuActive || !state.worldCanvas) return false;

    endCombatTargeting();
    const policy = {
        actionType: "ability",
        actionId: "target",
        prefix: "ability",
        side: "enemy",
        mode: "single",
        targetRule: "single_enemy"
    };
    state.pendingCombatTargeting = {
        command: null,
        policy,
        candidates: [],
        index: 0,
        selectedId: null,
        mode: "command-select",
        actorId: state.activeCombatTurn.actorId,
        // Keep the companion command surface attached to its actor, not
        // to the clicked enemy. Player commands use the same actor-anchored menu.
        menuPosition: (() => {
            const actorCard = [...(state.root?.querySelectorAll(".xan-party-card") || [])]
                .find(card => card.dataset.actorId === state.activeCombatTurn?.actorId);
            const rect = actorCard?.getBoundingClientRect();
            const rootRect = state.root.getBoundingClientRect();
            return rect
                ? { x: rect.right, y: rect.top + rect.height / 2 }
                : { x: rootRect.left + 24, y: rootRect.top + 72 };
        })()
    };
    state.root?.classList.add("xan-combat-targeting");
    state.targetingLayer = element("div", "xan-targeting-layer");
    state.targetingLayer.setAttribute("aria-live", "polite");
    state.targetingLayer.appendChild(element("div", "xan-targeting-hint"));
    state.root?.appendChild(state.targetingLayer);
    refreshCombatTargetingCandidates();
    const candidate = pickCombatTargetAt(clientX, clientY);
    if (!candidate) {
        endCombatTargeting();
        return false;
    }
    setCombatTarget(candidate);
    renderTurnMenu();
    scheduleCombatTargetingRender();
    emitCombatTargetingEvent("started", {
        actionId: "target",
        mode: "command-select",
        side: "enemy",
        eligibleTargetIds: state.pendingCombatTargeting.candidates.map(entry => entry.id),
        selectedTargetId: candidate.id,
        selectedTarget: candidate.participant
    });
    return true;
}

function pickCombatTargetAt(clientX, clientY) {
    const targeting = state.pendingCombatTargeting;
    const canvas = state.worldCanvas;
    const camera = state.rendering?.getCamera?.();
    if (!targeting || !canvas || !camera) return null;

    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height ||
        clientX < rect.left || clientX > rect.right ||
        clientY < rect.top || clientY > rect.bottom) {
        return null;
    }

    state.targetingPointer.set(
        ((clientX - rect.left) / rect.width) * 2 - 1,
        -((clientY - rect.top) / rect.height) * 2 + 1
    );
    state.targetingRaycaster.setFromCamera(state.targetingPointer, camera);
    const modelCandidates = targeting.candidates.filter(candidate => candidate.model);
    const hits = state.targetingRaycaster.intersectObjects(
        modelCandidates.map(candidate => candidate.model),
        true
    );

    for (const hit of hits) {
        let object = hit.object;
        while (object) {
            const candidate = modelCandidates.find(entry => entry.model === object);
            if (candidate) return candidate;
            object = object.parent;
        }
    }
    return null;
}

function setCombatTarget(candidate) {
    const targeting = state.pendingCombatTargeting;
    if (!targeting || !candidate) return;
    if (targeting.selectedId === candidate.id) return;
    targeting.index = targeting.candidates.findIndex(entry => entry.id === candidate.id);
    targeting.selectedId = candidate.id;
    if (candidate.side === "enemy") setCombatDataTarget(candidate.id);
    renderCombatTargeting();
    emitCombatTargetingEvent("updated", {
        actionId: targeting.policy.actionId,
        selectedTargetId: candidate.id,
        eligibleTargetIds: targeting.candidates.map(entry => entry.id),
        selectedTarget: candidate.participant,
        mode: targeting.policy.mode
    });
}

function commitCombatTargeting(candidate = null) {
    const targeting = state.pendingCombatTargeting;
    const selected = candidate || targeting?.candidates.find(entry => entry.id === targeting.selectedId);
    if (!targeting || !selected) return false;

    const validation = state.targetValidator?.validateTarget?.(selected.id, {
        expectedSide: targeting.policy.side
    });
    if (validation && !validation.valid) {
        refreshCombatTargetingCandidates();
        return false;
    }

    let command = targeting.command;
    if (targeting.policy.mode === "single") {
        if (targeting.policy.actionId === "bribe") {
            command = `ability.bribe:${selected.id}:${targeting.policy.goldOffer}`;
        } else if (targeting.policy.prefix === "occult" || targeting.policy.prefix === "purification") {
            command += "." + selected.id;
        } else {
            command += ":" + selected.id;
        }
    }

    endCombatTargeting();
    emitCommand(command);
    return true;
}

function handleCombatTargetingPointerMove(event) {
    if (!state.pendingCombatTargeting || state.pendingCombatTargeting.mode === "command-select") return;
    state.targetingPointerClient = { x: event.clientX, y: event.clientY };
    const overCanvas = event.target === state.worldCanvas;
    const partyCard = event.target instanceof Element
        ? event.target.closest(".xan-party-card.is-targetable")
        : null;
    if (!overCanvas && !partyCard) {
        renderCombatTargeting();
        return;
    }
    const candidate = overCanvas ? pickCombatTargetAt(event.clientX, event.clientY) : null;
    if (candidate) setCombatTarget(candidate);
    else {
        const partyTarget = partyCard && state.pendingCombatTargeting.candidates.find(entry =>
            entry.id === partyCard.dataset.actorId
        );
        if (partyTarget) setCombatTarget(partyTarget);
        else renderCombatTargeting();
    }
}

function handleCombatTargetingClick(event) {
    const targeting = state.pendingCombatTargeting;
    if (!targeting) {
        if (event.target === state.worldCanvas &&
            startCombatCommandSelection(event.clientX, event.clientY)) {
            event.preventDefault();
            event.stopPropagation();
            event.stopImmediatePropagation();
        }
        return;
    }
    if (targeting.mode === "command-select") {
        if (event.target !== state.worldCanvas) return;
        const candidate = pickCombatTargetAt(event.clientX, event.clientY);
        if (!candidate) return;
        event.preventDefault();
        event.stopPropagation();
        event.stopImmediatePropagation();
        targeting.menuPosition = { x: event.clientX, y: event.clientY };
        setCombatTarget(candidate);
        renderTurnMenu();
        return;
    }
    const card = event.target instanceof Element
        ? event.target.closest(".xan-party-card.is-targetable")
        : null;
    const partyTarget = card && targeting.candidates.find(entry =>
        entry.id === card.dataset.actorId
    );
    const overCanvas = event.target === state.worldCanvas;
    if (!partyTarget && !overCanvas) return;
    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation();
    const candidate = partyTarget || pickCombatTargetAt(event.clientX, event.clientY);
    if (!candidate) return;

    setCombatTarget(candidate);
    commitCombatTargeting(candidate);
}

function handleCombatTargetingKeydown(event) {
    const targeting = state.pendingCombatTargeting;
    if (!targeting) return;

    if (event.key === "Escape") {
        event.preventDefault();
        event.stopImmediatePropagation();
        endCombatTargeting();
        return;
    }

    if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key)) {
        if (!targeting.candidates.length) return;
        event.preventDefault();
        event.stopImmediatePropagation();
        const delta = event.key === "ArrowLeft" || event.key === "ArrowUp" ? -1 : 1;
        targeting.index = (targeting.index + delta + targeting.candidates.length) % targeting.candidates.length;
        setCombatTarget(targeting.candidates[targeting.index]);
        return;
    }

    if (event.key === "Enter" || event.key === " ") {
        if (!targeting.candidates.length) return;
        event.preventDefault();
        event.stopImmediatePropagation();
        commitCombatTargeting();
    }
}

/* =========================================================
   VITALS
   ========================================================= */

let houndPortraitSequence = 0;

function createHoundPortrait(humanForm, hp, maxHp, className = "xan-hound-portrait", fillColor = "#b94343", formLabel = "Hound") {
    const namespace = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(namespace, "svg");
    svg.setAttribute("class", className);
    svg.setAttribute("data-hound-form", humanForm ? "human" : "wolf");
    svg.setAttribute("viewBox", "0 0 100 100");
    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", (humanForm ? "Human" : "Wolf") + " form " + formLabel + " health");
    const defs = document.createElementNS(namespace, "defs");
    const clip = document.createElementNS(namespace, "clipPath");
    const clipId = "xan-hound-silhouette-clip-" + (++houndPortraitSequence);
    clip.setAttribute("id", clipId);
    const silhouette = document.createElementNS(namespace, "path");
    silhouette.setAttribute("d", humanForm
        ? "M50 7 C35 7 26 19 27 34 C18 36 14 45 19 56 L24 65 C25 82 37 94 50 94 C63 94 75 82 76 65 L81 56 C86 45 82 36 73 34 C74 19 65 7 50 7 Z M27 34 C18 20 14 31 17 45 L24 49 Z M73 34 C82 20 86 31 83 45 L76 49 Z"
        : "M50 5 L69 23 L91 14 L85 43 L94 57 L82 82 L64 94 L50 84 L36 94 L18 82 L6 57 L15 43 L9 14 L31 23 Z");
    clip.appendChild(silhouette);
    defs.appendChild(clip);
    svg.appendChild(defs);
    const base = document.createElementNS(namespace, "path");
    base.setAttribute("d", silhouette.getAttribute("d"));
    base.setAttribute("fill", "#403936");
    svg.appendChild(base);
    const ratio = maxHp > 0 ? Math.max(0, Math.min(1, hp / maxHp)) : 0;
    const fill = document.createElementNS(namespace, "rect");
    fill.setAttribute("x", "0");
    fill.setAttribute("y", String(100 * (1 - ratio)));
    fill.setAttribute("width", "100");
    fill.setAttribute("height", String(100 * ratio));
    fill.setAttribute("fill", fillColor);
    fill.setAttribute("clip-path", "url(#" + clipId + ")");
    svg.appendChild(fill);
    return svg;
}

function createDogPortrait(hp, maxHp, hibernating = false, className = "xan-dog-portrait", fillColor = "#777777") {
    const svg = createHoundPortrait(false, hp, maxHp, className, fillColor, "Dog");
    const namespace = "http://www.w3.org/2000/svg";
    const eyes = document.createElementNS(namespace, "g");
    eyes.setAttribute("class", hibernating ? "xan-dog-eyes is-closed" : "xan-dog-eyes is-open");
    eyes.setAttribute("aria-hidden", "true");
    for (const x of [34, 50, 66]) {
        const eyeYOffset = x === 50 ? 0 : 3;
        const eye = document.createElementNS(namespace, "path");
        eye.setAttribute("d", hibernating
            ? `M${x-4} ${43+eyeYOffset} Q${x} ${46+eyeYOffset} ${x+4} ${43+eyeYOffset}`
            : `M${x-4} ${43+eyeYOffset} Q${x} ${37+eyeYOffset} ${x+4} ${43+eyeYOffset} Q${x} ${48+eyeYOffset} ${x-4} ${43+eyeYOffset} Z`);
        eye.setAttribute("fill", hibernating ? "none" : "#e32636");
        eye.setAttribute("stroke", "#e32636");
        eye.setAttribute("stroke-width", hibernating ? "2.4" : "1");
        eye.setAttribute("stroke-linecap", "round");
        eyes.appendChild(eye);
        if (!hibernating) {
            const pupil = document.createElementNS(namespace, "circle");
            pupil.setAttribute("cx", String(x));
            pupil.setAttribute("cy", String(42.5 + eyeYOffset));
            pupil.setAttribute("r", "1.45");
            pupil.setAttribute("fill", "#160d0d");
            eyes.appendChild(pupil);
        }
    }
    svg.appendChild(eyes);
    svg.setAttribute("aria-label", hibernating ? "Dog silhouette, hibernating, three closed red eyes" : "Dog silhouette, awake, three open red eyes");
    return svg;
}

function setBar(container, value, maximum, className) {
    const percentage = maximum > 0
        ? Math.max(0, Math.min(100, (value / maximum) * 100))
        : 0;

    const bar = element("div", "xan-bar");
    const fill = element("div", `xan-bar-fill ${className}`);

    fill.style.width = `${percentage}%`;
    bar.appendChild(fill);
    container.appendChild(bar);
}

function renderVitals() {
    if (!state.data || !state.root) return;

    const strip = state.root.querySelector('[data-role="party-slots"]');
    if (!strip) return;

    const playerState = state.data.player || {};
    const dogState = state.data.dog || {};
    const accessoryBonuses = getEquipmentBonuses();
    const playerParticipant = state.combatParticipants.find(participant => participant.id === "player");
    const companionParticipants = [null, null];
    for (const participant of state.combatParticipants.filter(entry =>
        entry.id !== "player" && entry.side === "party")) {
        const declaredSlot = Number(participant.metadata?.companionSlot);
        const slotIndex = Number.isInteger(declaredSlot) && declaredSlot >= 1 && declaredSlot <= 2
            ? declaredSlot - 1
            : participant.id === "dog"
                ? 0
                : companionParticipants.findIndex(slot => slot === null);
        if (slotIndex >= 0 && slotIndex < companionParticipants.length && companionParticipants[slotIndex] === null) {
            companionParticipants[slotIndex] = participant;
        }
    }

    const fallbackCompanions = [];
    if (playerState.class === "dosa" && dogState.present === true) {
        fallbackCompanions.push({
            id: "dog",
            name: "Dog",
            category: "companion",
            vitals: {
                hp: dogState.hp,
                maxHp: dogState.maxHp,
                mp: dogState.mp,
                maxMp: dogState.maxMp,
                gp: dogState.gp,
                maxGp: getDogGpCap(dogState.form)
            }
        });
    } else if (playerState.class === "hunter" && playerState.hound) {
        fallbackCompanions.push({
            id: "hound",
            name: "Hound",
            category: "companion",
            vitals: playerState.hound
        });
    }

    const companions = state.combatParticipants.length > 0
        ? companionParticipants
        : fallbackCompanions;

    const playerVitals = playerParticipant?.vitals || playerState;
    const slots = [
        {
            id: "player",
            label: "PLAYER",
            participant: {
                id: "player",
                name: playerState.class === "dosa" &&
                    ["dosa", "dosa"].includes(String(playerParticipant?.name || playerState.name || "").toLowerCase())
                    ? "DOSA"
                    : playerParticipant?.name || playerState.name || "PLAYER",
                vitals: {
                    ...playerVitals,
                    maxHp: Number(playerState.maxHp ?? playerVitals.maxHp) + accessoryBonuses.maxHp,
                    maxMp: Number(playerState.maxMp ?? playerVitals.maxMp) + accessoryBonuses.maxMp
                }
            }
        },
        { id: "companion-1", label: "COMPANION 1", participant: companions[0] || null },
        { id: "companion-2", label: "COMPANION 2", participant: companions[1] || null }
    ];

    function appendVital(container, label, value, maximum, barClass, showBar = true) {
        if (value === undefined || value === null) return;
        const line = element("div", "xan-vital-line");
        line.appendChild(element("span", "", label));
        line.appendChild(element("strong", "", maximum === undefined || maximum === null
            ? String(value)
            : String(value) + "/" + String(maximum)));
        container.appendChild(line);
        if (showBar && maximum !== undefined && maximum !== null) {
            setBar(container, Number(value), Number(maximum), barClass);
        }
    }

    for (const slot of slots) {
        const card = strip.querySelector('[data-party-slot="' + slot.id + '"]');
        if (!card) continue;
        clear(card);
        card.dataset.actorId = slot.participant?.id || "";
        card.classList.toggle("is-active", state.activeCombatTurn?.actorId === slot.participant?.id);
        card.classList.toggle("is-empty", !slot.participant);
        card.appendChild(element("div", "xan-party-slot-label", slot.label));

        if (!slot.participant) {
            card.appendChild(element("div", "xan-party-call-hint", "CALL FROM INVENTORY"));
            continue;
        }

        const participant = slot.participant;
        const vitals = participant.vitals || {};
        const name = participant.id === "dog" ? "DOG" : participant.name || slot.label;
        const status = element("div", "xan-party-status");
        const dogHp = Number(vitals.hp ?? dogState.hp);
        status.classList.toggle(
            "is-defeated",
            participant.id === "dog" && Number.isFinite(dogHp) && dogHp <= 0
        );
        status.appendChild(element("div", "xan-party-name", name));
        const values = element("div", "xan-party-vitals");

        appendVital(values, "HP", vitals.hp, vitals.maxHp, "xan-hp-fill");
        if (vitals.mp !== undefined || (participant.id === "dog" && dogState.mp !== undefined)) {
            const mp = vitals.mp !== undefined ? vitals.mp : dogState.mp;
            const maxMp = vitals.maxMp !== undefined ? vitals.maxMp : dogState.maxMp;
            appendVital(values, "MP", mp, maxMp, "xan-mp-fill");
        }
        if (vitals.gp !== undefined || (participant.id === "dog" && dogState.gp !== undefined)) {
            const gp = vitals.gp !== undefined ? vitals.gp : dogState.gp;
            const gpMax = vitals.maxGp !== undefined ? vitals.maxGp :
                participant.id === "dog" ? getDogGpCap(dogState.form) : null;
            appendVital(values, "GP", gp, gpMax, "xan-gp-fill");
        }
        status.appendChild(values);
        card.appendChild(status);

    }

    const level = state.root.querySelector('[data-role="footer-level"]');
    const keys = state.root.querySelector('[data-role="footer-keys"]');
    const gold = state.root.querySelector('[data-role="footer-gold"]');
    const keyCount = (Array.isArray(state.data.inventory) ? state.data.inventory : [])
        .filter(item => String(item?.category || item?.type || item?.itemType || "").toUpperCase() === "KEY").length;
    if (level) level.textContent = "LEVEL " + playerState.level;
    if (keys) keys.textContent = "KEYS " + keyCount;
    if (gold) gold.textContent = "GOLD " + playerState.gold;
}

function renderTurnMenu() {
    if (!state.root) return;
    const menu = state.root.querySelector('[data-role="turn-menu"]');
    const heading = state.root.querySelector('[data-role="turn-menu-heading"]');
    const options = state.root.querySelector('[data-role="turn-menu-options"]');
    if (!menu || !heading || !options) return;

    const turn = state.activeCombatTurn;
    const manualActor = ["player", "dog", "hound", "soul_etcher_clone"].includes(turn?.kind);
    if (state.pendingCombatTargeting?.mode === "command-select" &&
        (!manualActor || state.pendingCombatTargeting.actorId !== turn?.actorId)) {
        endCombatTargeting();
    }
    const commandSelection = state.pendingCombatTargeting?.mode === "command-select" &&
        manualActor && state.pendingCombatTargeting.actorId === turn?.actorId;
    if (!turn || state.menuActive || (state.talkEncounter?.active && state.talkEncounter.inventoryMode)) {
        menu.hidden = true;
        return;
    }
    if (["dog", "hound"].includes(turn.kind) && !commandSelection &&
        !((Array.isArray(turn.skills) ? turn.skills : turn.participant?.abilities || [])
            .some(skill => getSkillRules(skill)?.classification === "discipline_ability"))) {
        menu.hidden = true;
        return;
    }
    // Player commands are presented before target selection. The menu is
    // positioned against the Player card below, not against a hovered enemy.

    const card = [...state.root.querySelectorAll("[data-party-slot]")]
        .find(slot => slot.dataset.actorId === turn.actorId);
    if (!card && !commandSelection) {
        menu.hidden = true;
        return;
    }

    options.replaceChildren();
    const participantName = turn.actorId === "dog" ? "DOG" :
        turn.participant?.name || turn.actorId.toUpperCase();
    heading.textContent = turn.kind === "player" && state.talkEncounter?.active && state.talkEncounter.talkerId === "door" ? "TALK // DOOR" :
        turn.kind === "player" && state.talkEncounter?.active ? "TALK // PLAYER ABILITIES" :
        turn.kind === "player" ? "PLAYER COMMANDS" :
        turn.kind === "dog" ? "DOG COMMANDS" :
        turn.kind === "hound" ? "HOUND COMMANDS" :
        participantName.toUpperCase() + " // AUTOMATIC ACTION";

    function addOption(label, command, readOnly = false, disabled = false) {
        if (readOnly) {
            options.appendChild(element("div", "xan-turn-option is-readonly", label));
            return;
        }
        const button = makeCommand(label, command, disabled);
        button.classList.add("xan-turn-option");
        options.appendChild(button);
    }

    if (turn.kind === "player") {
        if (state.talkEncounter?.active) {
            if (state.talkEncounter.talkerId === "door") {
                addOption("OPEN", "talk.door.open");
            } else if (state.talkEncounter.talkerId === "obelisk") {
                if (state.talkEncounter.shopMode) {
                    // Shop navigation and transactions are rendered in the Merchant panel.
                } else if (state.talkEncounter.obeliskMenu) {
                    addOption("SHOP", "talk.obelisk.shop");
                    addOption("LEAVE", "talk.obelisk.leave");
                } else {
                    addOption("INSPECT", "ability.inspect");
                }
            } else {
                addOption("GIVE", "talk.giveItem");
                addOption("REFUSE", "talk.refuse");
                addOption("ATTACK", "talk.attack");
                if (state.talkEncounter.talkerId === "yamauba") addOption("SHOP", "talk.shop");
            }
        } else {
            const classId = String(state.data.player?.class || "").toLowerCase();
            if (!classId) return;
            if (classId === "brawler") addOption("PUMMEL", "ability.pummel");
            else if (classId === "gambler") {
                const actions = PLAYER_COMBAT_ACTIONS[classId] || [];
                for (const skillId of actions) {
                    addOption(skillId.replace(/_/g, " ").toUpperCase(), "ability." + skillId);
                }
            } else if (classId !== "dosa" && classId !== "soul_etcher") addOption("GUARD", "ability.guard");
            const classAbilities = [...(PLAYER_CLASS_ABILITIES[classId] || [])];
            const brawlerParticipant = state.combatParticipants.find(participant => participant.id === "player");
            if (classId === "soul_etcher" && brawlerParticipant?.metadata?.soulEtcherDetonateReady !== true) {
                const detonateIndex = classAbilities.indexOf("detonate");
                if (detonateIndex >= 0) classAbilities.splice(detonateIndex, 1);
            }
            if (classId === "soul_etcher") {
                const playerHp = Number(brawlerParticipant?.vitals?.hp ?? state.data.player?.hp);
                const playerMaxHp = Number(state.data.player?.maxHp ?? brawlerParticipant?.vitals?.maxHp);
                const livingFleshClone = state.combatParticipants.some(participant =>
                    participant.id !== "player" && participant.side === "party" &&
                    participant.metadata?.soulEtcherClone === true &&
                    Number(participant.vitals?.hp) > 0
                );
                if (brawlerParticipant?.metadata?.soulEtcherPrimed === true &&
                    brawlerParticipant?.metadata?.soulEtcherDetonateReady === true &&
                    livingFleshClone && Number.isFinite(playerHp) &&
                    Number.isFinite(playerMaxHp) && playerMaxHp > 0 &&
                    playerHp <= playerMaxHp * 0.5) {
                    classAbilities.push("re_genesis");
                }
            }
            const dosaCommandState = (brawlerParticipant?.conditions || []).find(condition => condition.type === "dosa_command_state");
            const brawlerConditions = brawlerParticipant?.conditions || [];
            const brawlerStance = brawlerConditions.find(condition => condition.type === "brawler_stance")?.stance || "neutral";
            const brawlerAthleticsActive = brawlerConditions.some(condition => condition.type === "brawler_athletics" && Number(condition.remainingTurns) > 0);
            const brawlerActions = classId === "brawler"
                ? (PLAYER_COMBAT_ACTIONS.brawler || []).filter(skillId => skillId !== "pummel")
                : [];
            const bulletArts = classId === "mercenary"
                ? (state.combatParticipants.find(participant => participant.id === "player")?.conditions || [])
                    .find(condition => condition.type === "mercenary_bullet_arts")
                : null;
            const bulletCount = Math.max(0, Math.min(4, Number(bulletArts?.count) || 0));
            const hunterHideCount = classId === "hunter"
                ? getInventoryItems().filter(item => item.category === "HIDE")
                    .reduce((count, item) => count + Math.max(1, Math.floor(Number(item.quantity) || 1)), 0)
                : 0;
            const streakElement = ["fire", "ice"].includes(bulletArts?.streakElement) ? bulletArts.streakElement : "neutral";
            const streakCount = Math.max(0, Math.min(4, Number(bulletArts?.streakCount) || 0));
            for (const skillId of classAbilities) {
                if (skillId === "shot_correction" && !turn.skills.includes("shot_correction")) continue;
                if (classId === "mercenary" && skillId === "grenade") continue;
                if (classId === "mercenary" && skillId === "shoot" && bulletCount > 0) continue;
                const poachUnavailable = classId === "hunter" && skillId === "poach" && hunterHideCount >= 9;
                const livingCompanions = state.combatParticipants.filter(participant =>
                    participant.id !== "player" && participant.side === "party" &&
                    Number(participant.vitals?.hp) > 0
                );
                const soulEtcherUnavailable = classId === "soul_etcher" && (
                    (skillId === "absorb" && livingCompanions.length === 0) ||
                    (skillId === "point" && Number(brawlerParticipant?.vitals?.hp ?? state.data.player?.hp) <= 2) ||
                    (skillId === "detonate" && (brawlerParticipant?.metadata?.soulEtcherPrimed !== true ||
                        brawlerParticipant?.metadata?.soulEtcherDetonateReady !== true ||
                        (Array.isArray(brawlerParticipant?.metadata?.soulEtcherCrystalShards) ? brawlerParticipant.metadata.soulEtcherCrystalShards.length : 0) < 1 ||
                        !state.combatParticipants.some(participant => participant.side === "enemy" && Number(participant.vitals?.hp) > 0)))
                );
                const dosaChargeCount = skillId === "lantern"
                    ? Math.max(0, Number(dosaCommandState?.lanternCharges) || 0)
                    : skillId === "mirror"
                        ? Math.max(0, Number(dosaCommandState?.mirrorCharges) || 0)
                        : null;
                const dosaUnavailable = classId === "dosa" && (
                    dosaChargeCount <= 0 ||
                    (skillId === "mirror" && dosaCommandState?.mirrorArmed === true)
                );
                const commandLabel = skillId === "detonate"
                    ? "DETONATE"
                    : skillId === "re_genesis"
                    ? "RE-GENESIS"
                    : skillId === "lantern"
                    ? "LANTERN // " + dosaChargeCount
                    : skillId === "mirror"
                        ? "MIRROR // " + dosaChargeCount
                        : skillId.replace(/_/g, " ").toUpperCase();
                addOption(
                    commandLabel + (poachUnavailable ? " // COLLECTION FULL" : ""),
                    "ability." + skillId,
                    false,
                    poachUnavailable || dosaUnavailable || soulEtcherUnavailable
                );
            }
            for (const skillId of brawlerActions) {
                const stanceLocked = skillId === "athletics" && (brawlerStance !== "neutral" || brawlerAthleticsActive);
                addOption(
                    skillId.replace(/_/g, " ").toUpperCase(),
                    "ability." + skillId,
                    false,
                    stanceLocked
                );
            }
            // Mercenary Discipline content is rendered only in its sidebar tabs.
            // Elemental shots and the loaded grenade enter Combat only when their state permits.
            if (classId === "mercenary" && bulletCount > 0) {
                addOption("FIRE SHOT", "ability.fire_shot");
                addOption("ICE SHOT", "ability.ice_shot");
            }
            if (classId === "mercenary" && streakCount >= 2) {
                const grenadeLabel = streakElement === "fire" ? "INCENDIARY GRENADE" : "STASIS GRENADE";
                addOption(grenadeLabel + (streakCount >= 4 ? " // FULL CHARGE" : ""), "ability.grenade");
            }
        }
    } else {
        const skills = Array.isArray(turn.skills) ? turn.skills :
            Array.isArray(turn.participant?.abilities) ? turn.participant.abilities : [];
        const uniqueSkills = [...new Set(skills.filter(skill =>
            typeof skill === "string" && skill.trim() &&
            !(turn.kind === "dog" && skill.toLowerCase() === "hibernate")
        ))].filter(skill => {
            if (!["dog", "hound"].includes(turn.kind)) return true;
            const disciplineSkill = getSkillRules(skill)?.classification === "discipline_ability";
            return commandSelection ? !disciplineSkill : disciplineSkill;
        });
        if (turn.kind === "dog" && !uniqueSkills.includes("brace")) uniqueSkills.push("brace");
        if (turn.kind === "automatic") {
            addOption("END TURN", "companion.end_turn");
        }
        if (uniqueSkills.length === 0) {
            addOption(turn.kind === "dog" ? "NO AVAILABLE SKILLS" : "AUTOMATIC ACTION", "", true);
        } else {
            for (const skillId of uniqueSkills) {
                const label = skillId.replace(/_/g, " ").toUpperCase();
                if (turn.kind === "dog") {
                    const balance = state.data.player?.dosaBalance || { light: 0, dark: 0 };
                    const neutralBalance = Number(balance.light) === Number(balance.dark);
                    const dogCurrent = state.combatParticipants.find(participant => participant.id === "dog");
                    const embodyActive = (dogCurrent?.conditions || []).some(condition => condition.type === "dog_embody");
                    const disabled = skillId === "embody" && (neutralBalance || embodyActive);
                    const braceDisabled = skillId === "brace" && (
                        Number(state.data.dog?.hp) <= 0 || state.data.dog?.hibernating === true
                    );
                    const optionLabel = skillId === "embody" && !neutralBalance
                        ? "EMBODY // " + (Number(balance.light) > Number(balance.dark) ? "LIGHT" : "DARK")
                        : label;
                    addOption(optionLabel, "dog." + skillId, false, disabled || braceDisabled);
                }
                else if (turn.kind === "hound") {
                    const houndState = state.data.player?.hound || {};
                    const optionLabel = skillId === "revert" && Number(houndState.hp) >= Number(houndState.maxHp)
                        ? "REVERT // FULL GAUGE"
                        : label;
                    addOption(optionLabel, "hound." + skillId);
                } else if (turn.kind === "soul_etcher_clone") {
                    const otherLivingCompanions = state.combatParticipants.filter(participant =>
                        participant.id !== turn.actorId && participant.side === "party" &&
                        Number(participant.vitals?.hp) > 0
                    );
                    addOption(label, "soul_etcher_clone." + skillId, false,
                        skillId === "absorb" && otherLivingCompanions.length === 0);
                } else if (turn.kind === "automatic" && skillId === "guard") {
                    addOption("GUARD", "companion.guard");
                } else addOption(label, "", true);
            }
        }
    }

    menu.hidden = false;
    const rootRect = state.root.getBoundingClientRect();
    const menuRect = menu.getBoundingClientRect();
    const width = menuRect.width || 204;
    const height = menuRect.height || 180;
    let left;
    let top;
    if (commandSelection) {
        const point = state.pendingCombatTargeting.menuPosition || { x: rootRect.left + 24, y: rootRect.top + 72 };
        left = point.x - rootRect.left + 12;
        top = point.y - rootRect.top + 12;
        left = Math.max(8, Math.min(left, rootRect.width - width - 8));
        top = Math.max(56, Math.min(top, rootRect.height - height - 128));
        const selected = state.pendingCombatTargeting.candidates.find(candidate =>
            candidate.id === state.pendingCombatTargeting.selectedId
        );
        heading.textContent = "TARGET // " + String(
            selected?.participant?.name || selected?.id || "ENEMY"
        ).toUpperCase();
    } else {
        const cardRect = card.getBoundingClientRect();
        left = cardRect.right - rootRect.left + 8;
        if (left + width > rootRect.width - 8) left = cardRect.left - rootRect.left - width - 8;
        left = Math.max(8, Math.min(left, rootRect.width - width - 8));
        top = cardRect.top - rootRect.top + (cardRect.height - height) / 2;
        top = Math.max(56, Math.min(top, rootRect.height - height - 128));
    }
    menu.style.left = left + "px";
    menu.style.top = top + "px";
}

function cancelBattlePhaseTransition() {
    state.battleTransitionSequence += 1;
    if (state.battleTransitionTimer !== null) clearTimeout(state.battleTransitionTimer);
    state.battleTransitionTimer = null;
    const pendingResolve = state.battleTransitionResolve;
    state.battleTransitionResolve = null;
    state.battleTransitionActive = false;
    const overlay = state.root?.querySelector("[data-battle-phase-transition]");
    if (overlay) overlay.remove();
    if (pendingResolve) pendingResolve(false);
    return true;
}

function isBattleTransitionActive() {
    return state.battleTransitionActive;
}

function presentBattlePhaseTransition(snapshot = {}) {
    cancelBattlePhaseTransition();
    if (!state.root) return Promise.resolve(false);

    const sequence = state.battleTransitionSequence;
    const labels = {
        player: "PLAYER TURN",
        dog: "COMPANION TURN",
        enemy: "ENEMY TURN",
        round_end: "ROUND END"
    };
    const label = labels[snapshot.phase] || "BATTLE";
    const overlay = element("div", "xan-battle-phase-transition");
    overlay.dataset.battlePhaseTransition = "true";
    overlay.setAttribute("role", "status");
    overlay.setAttribute("aria-live", "assertive");
    overlay.setAttribute("aria-label", label + ", round " + String(snapshot.round || 1));
    overlay.style.cssText = "position:absolute;inset:0;z-index:10000;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:24px;background:transparent;backdrop-filter:none;pointer-events:none;opacity:1;";
    const heading = element("div", "xan-battle-phase-transition-title", label);
    heading.style.cssText = "color:#ead8b2;font:500 clamp(20px,4vw,34px)/1.2 Georgia,serif;letter-spacing:.24em;text-align:center;text-shadow:0 2px 18px rgba(0,0,0,.9);";
    const divider = element("div", "xan-battle-phase-transition-rule");
    divider.style.cssText = "width:min(220px,48vw);height:1px;background:linear-gradient(90deg,transparent,rgba(194,154,84,.9),transparent);";
    const detail = element("div", "xan-battle-phase-transition-round", "ROUND " + String(snapshot.round || 1));
    detail.style.cssText = "color:rgba(218,199,166,.72);font:10px monospace;letter-spacing:.28em;";
    overlay.append(heading, divider, detail);
    state.root.appendChild(overlay);
    state.battleTransitionActive = true;

    const reducedMotion = Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches);
    const duration = reducedMotion ? 0 : 360;
    return new Promise(resolve => {
        state.battleTransitionResolve = resolve;
        state.battleTransitionTimer = setTimeout(() => {
            if (sequence !== state.battleTransitionSequence) return;
            state.battleTransitionTimer = null;
            state.battleTransitionResolve = null;
            state.battleTransitionActive = false;
            if (overlay.parentNode) overlay.parentNode.removeChild(overlay);
            resolve(true);
        }, duration);
    });
}

function presentCombatSequenceNotice(snapshot = {}, kind = "action") {
    cancelBattlePhaseTransition();
    if (!state.root) return Promise.resolve(false);

    const sequence = state.battleTransitionSequence;
    const actorName = String(snapshot.actorName || "UNKNOWN").trim();
    const actionName = String(snapshot.actionName || "ACTION").trim();
    const isPrompt = kind === "prompt";
    const headingText = isPrompt ? actorName.toUpperCase() + "'S TURN" : actorName.toUpperCase();
    const detailText = isPrompt
        ? "ROUND " + String(snapshot.round || 1)
        : "DECLARES " + actionName.toUpperCase();
    const overlay = element("div", "xan-combat-sequence-notice");
    overlay.dataset.combatSequenceNotice = kind;
    overlay.setAttribute("role", "status");
    overlay.setAttribute("aria-live", "assertive");
    overlay.setAttribute("aria-label", headingText + (isPrompt ? "" : ", " + actionName));
    overlay.style.cssText = "position:absolute;inset:0;z-index:10001;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:24px;background:transparent;pointer-events:none;opacity:1;";
    const heading = element("div", "xan-combat-sequence-notice-title", headingText);
    heading.style.cssText = "color:#ead8b2;font:500 clamp(19px,3.8vw,30px)/1.2 Georgia,serif;letter-spacing:.2em;text-align:center;text-shadow:0 2px 18px rgba(0,0,0,.95);";
    const divider = element("div", "xan-combat-sequence-notice-rule");
    divider.style.cssText = "width:min(200px,44vw);height:1px;background:linear-gradient(90deg,transparent,rgba(194,154,84,.9),transparent);";
    const detail = element("div", "xan-combat-sequence-notice-detail", detailText);
    detail.style.cssText = "color:rgba(218,199,166,.82);font:11px monospace;letter-spacing:.24em;text-align:center;";
    overlay.append(heading, divider, detail);
    state.root.appendChild(overlay);
    state.battleTransitionActive = true;

    const reducedMotion = Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches);
    const duration = reducedMotion ? 0 : (isPrompt ? 240 : 520);
    return new Promise(resolve => {
        state.battleTransitionResolve = resolve;
        state.battleTransitionTimer = setTimeout(() => {
            if (sequence !== state.battleTransitionSequence) return;
            state.battleTransitionTimer = null;
            state.battleTransitionResolve = null;
            state.battleTransitionActive = false;
            if (overlay.parentNode) overlay.parentNode.removeChild(overlay);
            resolve(true);
        }, duration);
    });
}

function presentCombatTurnPrompt(snapshot = {}) {
    return presentCombatSequenceNotice(snapshot, "prompt");
}

function presentCombatActionDeclaration(snapshot = {}) {
    return presentCombatSequenceNotice(snapshot, "action");
}

function setPressTurnState(snapshot = null) {
    state.pressTurnSnapshot = snapshot && typeof snapshot === "object" ? snapshot : null;
    renderPressTurns();
    return state.pressTurnSnapshot;
}

function setCombatTurn(turn = null) {
    if (!turn || !["player", "dog"].includes(turn.phase)) {
        state.activeCombatTurn = null;
    } else {
        state.activeCombatTurn = {
            phase: turn.phase,
            actorId: turn.actorId || turn.activeActorId || null,
            kind: turn.kind || (turn.actorId === "player" ? "player" : "automatic"),
            participant: turn.participant ? { ...turn.participant } : null,
            skills: Array.isArray(turn.skills) ? [...turn.skills] : []
        };
    }
    if (state.pendingCombatTargeting && (
        !["player", "dog", "hound", "soul_etcher_clone"].includes(state.activeCombatTurn?.kind) ||
        (state.pendingCombatTargeting.actorId && state.pendingCombatTargeting.actorId !== state.activeCombatTurn?.actorId)
    )) {
        endCombatTargeting();
    }
    if (state.root) {
        renderVitals();
        renderTurnMenu();
    }
    return state.activeCombatTurn ? { ...state.activeCombatTurn } : null;
}

/* =========================================================
   STANDARD PANELS
   ========================================================= */

function renderStatusService(panel) {
    renderStatus(panel);

    const toggle = element("button", "xan-status-session-toggle", "◷");
    toggle.type = "button";
    toggle.dataset.statusSessionToggle = "true";
    toggle.title = "Session Status";
    toggle.setAttribute("aria-label", "Expand Session Status");
    toggle.setAttribute("aria-expanded", String(state.statusSessionExpanded));
    panel.appendChild(toggle);

    if (state.statusSessionExpanded) {
        const submenu = element("section", "xan-status-session-submenu");
        submenu.appendChild(element("h3", "xan-section-title", "SESSION STATUS"));
        renderSession(submenu);
        panel.appendChild(submenu);
    }
}

function renderStatus(panel) {
    const player = state.data.player;
    const dog = state.data.dog;

    const playerSection = makeSection("PLAYER");
    const playerStats = element("div", "xan-stats-grid");

    playerStats.appendChild(makeStat("HP", `${player.hp}/${player.maxHp}`));
    playerStats.appendChild(makeStat("MP", `${player.mp}/${player.maxMp}`));
    playerStats.appendChild(makeStat("LEVEL", player.level));
    playerStats.appendChild(makeStat("XP", `${player.experience}/${getPlayerExperienceToNextLevel(player, dog)}`));
    playerStats.appendChild(makeStat("GOLD", player.gold));
    playerStats.appendChild(makeStat("KILLS", player.kills));

    playerSection.appendChild(playerStats);
    const accessoryBonuses = getEquipmentBonuses();
    const effectiveStats = element("div", "xan-stats-grid");
    for (const stat of ["wit", "soul", "humanity", "might"]) {
        effectiveStats.appendChild(makeStat(stat.toUpperCase(), player.stats[stat] + accessoryBonuses.stats[stat]));
    }
    playerSection.appendChild(effectiveStats);
    panel.appendChild(playerSection);

    if (player.class === "dosa") {
        const dogSection = makeSection("DOG");
        const dogStats = element("div", "xan-stats-grid");

        dogStats.appendChild(makeStat("HP", `${dog.hp}/${dog.maxHp}`));
        const dogGpCap = getDogGpCap(dog.form);
        dogStats.appendChild(makeStat(
            "GP",
            dogGpCap === null ? "MAX" : `${dog.gp}/${dogGpCap}`
        ));
        dogStats.appendChild(makeStat("FORM", dog.form));
        dogStats.appendChild(makeStat(
            "PRESENCE",
            dog.present ? "PRESENT" : "VANISHED"
        ));

        dogSection.appendChild(dogStats);
        panel.appendChild(dogSection);
    }

    const conditionSection = makeSection("ACTIVE CONDITIONS");
    conditionSection.appendChild(makeList(
        state.data.conditions,
        "No active conditions."
    ));
    panel.appendChild(conditionSection);

    const equipmentSection = makeSection("EQUIPMENT");
    equipmentSection.appendChild(makeList(
        state.data.equipment,
        "No equipment recorded."
    ));
    panel.appendChild(equipmentSection);
}

function getEquipmentBonuses(equipment = state.data?.equipment || []) {
    const totals = { stats: { wit: 0, soul: 0, humanity: 0, might: 0 }, maxHp: 0, maxMp: 0 };
    for (const item of equipment) {
        if (!item || typeof item !== "object" || String(item.category || item.type || item.itemType || "").toUpperCase() !== "ACCESSORY") continue;
        const stat = String(item.stat || "").toLowerCase();
        if (Object.prototype.hasOwnProperty.call(totals.stats, stat)) totals.stats[stat] += Number(item.statBonus) || 0;
        totals.maxHp += Number(item.maxHpBonus) || 0;
        totals.maxMp += Number(item.maxMpBonus) || 0;
    }
    return totals;
}

function renderEquipment(panel) {
    const slots = [
        { id: "head_face", label: "HEAD / FACE", glyph: "◉", row: "head" },
        { id: "ring_1", label: "RING I", glyph: "○", row: "rings" },
        { id: "ring_2", label: "RING II", glyph: "○", row: "rings" },
        { id: "earring", label: "EARRING", glyph: "◇", row: "lower" },
        { id: "brooch", label: "BROOCH", glyph: "✥", row: "lower" },
        { id: "amulet", label: "AMULET", glyph: "♢", row: "lower" }
    ];
    const equipment = Array.isArray(state.data.equipment) ? state.data.equipment : [];
    const section = makeSection("ACCESSORY SLOTS");
    const layout = element("div", "xan-equipment-layout");
    for (const rowName of ["head", "rings", "lower"]) {
        const row = element("div", "xan-equipment-row xan-equipment-row-" + rowName);
        for (const slot of slots.filter(entry => entry.row === rowName)) {
            const index = equipment.findIndex(item => item && typeof item === "object" &&
                String(item.category || item.type || item.itemType || "").toUpperCase() === "ACCESSORY" &&
                item.equipmentSlot === slot.id);
            const item = index < 0 ? null : equipment[index];
            const cell = element("div", "xan-equipment-slot" + (item ? " is-equipped" : ""));
            const glyph = element("span", "xan-equipment-glyph", slot.glyph);
            const tooltip = item?.inscription || slot.label;
            glyph.title = tooltip;
            glyph.setAttribute("aria-label", tooltip);
            cell.appendChild(glyph);
            cell.appendChild(element("span", "xan-equipment-slot-name", slot.label));
            if (item) {
                cell.title = item.inscription || slot.label;
                cell.appendChild(element("strong", "xan-equipment-item-name", item.name));
                cell.appendChild(element("span", "xan-equipment-item-stat", String(item.stat || "").toUpperCase() + " +" + item.statBonus));
                cell.appendChild(makeCommand("UNEQUIP", "equipment.unequip." + index));
            } else {
                cell.appendChild(element("span", "xan-empty", "EMPTY"));
            }
            row.appendChild(cell);
        }
        layout.appendChild(row);
    }
    section.appendChild(layout);
    panel.appendChild(section);
    const totals = getEquipmentBonuses(equipment);
    const summary = makeSection("ACTIVE EQUIPMENT BONUSES");
    const stats = element("div", "xan-stats-grid");
    for (const stat of ["wit", "soul", "humanity", "might"]) stats.appendChild(makeStat(stat.toUpperCase(), "+" + totals.stats[stat]));
    stats.appendChild(makeStat("MAX HP", "+" + totals.maxHp));
    stats.appendChild(makeStat("MAX MP", "+" + totals.maxMp));
    summary.appendChild(stats);
    panel.appendChild(summary);
    const inventoryButton = element("button", "xan-command", "OPEN INVENTORY");
    inventoryButton.type = "button";
    inventoryButton.dataset.service = "BAG";
    panel.appendChild(inventoryButton);
}
function getInventoryItems() {
    return (Array.isArray(state.data.inventory) ? state.data.inventory : [])
        .map((item, index) => {
            if (typeof item === "string") return {
                id: "inventory-" + index, inventoryIndex: index,
                name: item, category: "OTHER",
                description: "", quantity: 1, details: []
            };
            if (!item || typeof item !== "object") return null;
            const category = getInventoryKeyType(item)
                ? "KEY"
                : String(item.category || item.type || item.itemType || "OTHER").trim().toUpperCase();
            return {
                ...item,
                id: item.id || "inventory-" + index,
                inventoryIndex: index,
                name: item.name || item.title || item.id || "Unknown item",
                category: category || "OTHER",
                description: item.description || "",
                quantity: Number.isFinite(item.quantity) ? item.quantity :
                    Number.isFinite(item.count) ? item.count : 1,
                details: Array.isArray(item.contents) ? item.contents :
                    Array.isArray(item.details) ? item.details : []
            };
        })
        .filter(Boolean);
}

function createInventoryCard(item) {
    const card = element("article", "xan-product");
    if (item.category === "ACCESSORY" && item.inscription) {
        card.title = item.inscription;
        card.setAttribute("aria-label", item.name + " — " + item.inscription);
    }
    if (item.category === "TAROT" && !isFusionBattleActive() && !state.talkEncounter?.inventoryMode && !state.doorKeyInventoryMode) {
        card.draggable = true;
        card.dataset.fusionSourceIndex = String(item.inventoryIndex);
        if (state.fuseTarotSlots.includes(item.inventoryIndex)) card.classList.add("is-fusion-source");
    }
    if (item.category === "SPELLBOOK" && state.data.player?.class === "dosa" &&
        state.data.dog?.present === true && Number(state.data.dog?.form) >= 13) {
        card.draggable = true;
        card.dataset.transferSourceIndex = String(item.inventoryIndex);
    }
    const art = element("div",
        "xan-product-art" + (item.category === "CHARM" ? " charm" : "")
    );
    art.appendChild(createIconNode(
        item.iconSrc || item.src || "",
        getCategoryGlyph(item.category),
        "xan-product-icon",
        item.category
    ));
    const body = element("div", "xan-product-body");
    body.appendChild(element("div", "xan-product-type", item.category));
    body.appendChild(element("h3", "xan-product-name", item.name));
    if (item.description) body.appendChild(element(
        "div", "xan-product-description", item.description
    ));
    if (item.category === "CHARM" && item.rarity) {
        body.appendChild(element("div", "xan-product-rarity", "RARITY: " + item.rarity));
        if (Number.isInteger(item.battlesRemaining)) {
            body.appendChild(element("div", "xan-product-rarity", "REMAINING SUMMONS: " + item.battlesRemaining + " BATTLES"));
        } else if (Object.prototype.hasOwnProperty.call(item, "battlesRemaining")) {
            body.appendChild(element("div", "xan-product-rarity", "DOES NOT BREAK"));
        }
    }
    if (item.details.length) {
        const details = element("ul", "xan-product-details");
        for (const detail of item.details) details.appendChild(element(
            "li", "",
            typeof detail === "string" ? detail :
                detail?.description || detail?.name || "Item detail"
        ));
        body.appendChild(details);
    }
    if (item.quantity > 1) {
        const quantity = element("span", "xan-product-quantity", "×" + item.quantity);
        card.appendChild(quantity);
    }

    if (state.doorKeyInventoryMode && item.category === "KEY") {
        body.appendChild(makeCommand("USE KEY", "door.useKey." + item.inventoryIndex));
    } else if (state.talkEncounter?.inventoryMode) {
        body.appendChild(makeCommand("GIVE ITEM", "talk.giveItem." + item.inventoryIndex));
    } else {
        if (item.category === "ACCESSORY") {
            body.appendChild(makeCommand("EQUIP", "equipment.equip." + item.inventoryIndex));
        }
        if (String(item.category || "").toUpperCase() === "SPELLBOOK") {
            body.appendChild(makeCommand("OPEN", "inventory.openSpellbook." + item.inventoryIndex));
        }

        if (String(item.category || "").toUpperCase() === "CHARM") {
            const pendingCall = state.pendingCharmCall;
            if (pendingCall?.inventoryIndex === item.inventoryIndex) {
                const prompt = element("section", "xan-transfer-prompt");
                prompt.appendChild(element("div", "xan-transfer-prompt-title", "CONFIRM CALL"));
                prompt.appendChild(element("div", "", "Summon this Yōma into an empty Companion slot for exactly 3 MP?"));
                const actions = element("div", "xan-command-grid");
                actions.appendChild(makeCommand("YES", "inventory.callCharm.confirm." + item.inventoryIndex));
                actions.appendChild(makeCommand("NO", "inventory.callCharm.cancel"));
                prompt.appendChild(actions);
                body.appendChild(prompt);
            } else {
                body.appendChild(makeCommand("CALL", "inventory.callCharm." + item.inventoryIndex, Number(state.data.player?.mp) < 3));
            }
            const charmLookupId = item.charmId || item.charm || item.id || item.name;
            const namedCharm = Object.values(CHARM_PROFILES).find(profile =>
                profile.name.toLowerCase() === String(item.name || "").toLowerCase()
            );
            const charmDefinition = getCharmProfile(charmLookupId) || namedCharm;
            const charmProfile = charmDefinition ? getSummonedYoma(charmDefinition.id) : null;
            if (charmProfile?.outsideCombat?.active && !isFusionBattleActive()) {
                body.appendChild(makeCommand("INVOKE", "inventory.invokeCharm." + item.inventoryIndex));
            }
        }

        if (item.category === "UNSTABLE_TALISMAN" && state.data.player?.class === "dosa" && state.data.dog?.present === true) {
            body.appendChild(makeCommand("FEED DOG", "inventory.feedDogTalisman." + item.inventoryIndex,
                isFusionBattleActive() || (Number(state.data.dog?.hp) <= 0 && state.data.dog?.hibernating !== true)));
        }

        if (
            (item.category === "TAROT" || item.category === "LUCKY TAROT") &&
            typeof item.skill === "string" &&
            item.skill.trim().length > 0
        ) {
            if (state.data.player?.class === "soul_etcher") {
            }

            const dogAbilities = Array.isArray(state.data.dog?.abilities)
                ? state.data.dog.abilities
                : [];
            if (state.data.player?.class === "dosa" &&
                dogAbilities.includes("infuse") &&
                state.data.dog?.present === true &&
                state.data.dog?.hp > 0) {
                body.appendChild(makeCommand(
                    "INFUSE INTO DOG",
                    "inventory.infuseTarot." + item.inventoryIndex
                ));
            }
        }
    }

    card.appendChild(art);
    card.appendChild(body);
    return card;
}

function renderBag(panel) {
    const shop = element("div", "xan-shop");
    const banner = element("section", "xan-shop-banner");
    banner.appendChild(element("div", "xan-shop-kicker",
        state.talkEncounter?.inventoryMode ? "TALKER OFFERING" : "PERSONAL INVENTORY"));
    banner.appendChild(element("h3", "xan-shop-heading", "Inventory"));
    banner.appendChild(element("div", "xan-shop-subtitle",
        state.talkEncounter?.inventoryMode
            ? "Requested: " + state.talkEncounter.demandLabel + ". Select the exact requested item."
            : state.doorKeyInventoryMode
                ? "Select the matching key. A key is consumed when it unlocks the door."
                : "Items currently carried by the Player."));
    shop.appendChild(banner);

    if (!state.talkEncounter?.inventoryMode && !state.doorKeyInventoryMode && !isFusionBattleActive()) {
        shop.appendChild(makeCommand(
            state.fuseTarotsOpen ? "CLOSE FUSE TAROTS" : "FUSE TAROTS",
            "inventory.toggleFuseTarots"
        ));
        if (state.fuseTarotsOpen) {
            const fusion = element("section", "xan-fusion-inline");
            renderFuseTarots(fusion, true);
            shop.appendChild(fusion);
        }
    }

    if (state.talkEncounter?.inventoryMode) {
        shop.appendChild(makeCommand("RETURN TO TALK", "talk.back"));
        if (!state.talkEncounter.hasRequestedItem) {
            shop.appendChild(element("p", "xan-help-text",
                "The requested item is not in your inventory. Nothing has been consumed."));
        }
    }

    const search = element("input", "xan-shop-search");
    search.type = "search";
    search.placeholder = "Search inventory...";
    search.setAttribute("aria-label", "Search inventory");
    search.value = state.inventorySearch;
    search.dataset.inventorySearch = "true";
    shop.appendChild(search);

    const items = getInventoryItems();
    state.fuseTarotSlots = state.fuseTarotSlots.map(index =>
        index !== null && items.some(item => item.inventoryIndex === index && item.category === "TAROT") ? index : null
    );
    const categories = state.doorKeyInventoryMode ? ["KEY"] : ["ALL", ...new Set(items.map(item => item.category).filter(category =>
        Boolean(category) && !["GOLD", "CURRENCY"].includes(String(category).toUpperCase())
    ))];
    if (state.doorKeyInventoryMode) state.inventoryCategory = "KEY";
    else if (!categories.includes(state.inventoryCategory)) state.inventoryCategory = "ALL";

    const categoryBar = element("div", "xan-shop-categories");
    for (const category of categories) {
        const button = element("button",
            "xan-shop-category " + (state.inventoryCategory === category ? "active" : ""),
            category
        );
        button.type = "button";
        button.dataset.inventoryCategory = category;
        addCategoryIcon(button, category, state.data.inventoryCategoryIcons?.[category] || "");
        categoryBar.appendChild(button);
    }
    if (!state.doorKeyInventoryMode) shop.appendChild(categoryBar);
    else shop.appendChild(makeCommand("CANCEL KEY SELECTION", "door.cancelKeySelection"));

    const sort = element("select", "xan-inventory-sort");
    sort.setAttribute("aria-label", "Sort inventory");
    sort.dataset.inventorySort = "true";
    for (const pair of [["NAME", "SORT: NAME"], ["TYPE", "SORT: TYPE"], ["QUANTITY", "SORT: QUANTITY"]]) {
        const option = element("option", "", pair[1]);
        option.value = pair[0];
        option.selected = state.inventorySort === pair[0];
        sort.appendChild(option);
    }
    shop.appendChild(sort);

    const query = state.inventorySearch.trim().toLowerCase();
    const filtered = items.filter(item => {
        const categoryMatches = state.inventoryCategory === "ALL" ||
            item.category === state.inventoryCategory;
        const searchable = [item.name, item.category, item.description, ...item.details]
            .map(value => typeof value === "string" ? value : "")
            .join(" ").toLowerCase();
        return categoryMatches && searchable.includes(query);
    });
    filtered.sort((a, b) => {
        if (state.inventorySort === "TYPE")
            return a.category.localeCompare(b.category) || a.name.localeCompare(b.name);
        if (state.inventorySort === "QUANTITY")
            return b.quantity - a.quantity || a.name.localeCompare(b.name);
        return a.name.localeCompare(b.name);
    });

    const results = element("div", "xan-shop-results");
    results.appendChild(element("span", "", "CARRIED ITEMS"));
    results.appendChild(element("span", "", filtered.length + " ITEMS"));
    shop.appendChild(results);

    const grid = element("div", "xan-shop-grid");
    if (state.talkEncounter?.inventoryMode && state.talkEncounter.demandType === "gold") {
        const goldCard = element("article", "xan-product");
        const goldArt = element("div", "xan-product-art");
        goldArt.appendChild(createIconNode("", getCategoryGlyph("GOLD"), "xan-product-icon", "GOLD"));
        const goldBody = element("div", "xan-product-body");
        goldBody.appendChild(element("div", "xan-product-type", "CURRENCY"));
        goldBody.appendChild(element("h3", "xan-product-name", "Gold"));
        goldBody.appendChild(element("div", "xan-product-payment",
            "AVAILABLE · " + String(state.data.player?.gold ?? 0)));
        goldBody.appendChild(makeCommand("GIVE 1 GOLD", "talk.giveGold"));
        goldCard.appendChild(goldArt);
        goldCard.appendChild(goldBody);
        grid.appendChild(goldCard);
    }
    if (!filtered.length && !(state.talkEncounter?.inventoryMode && state.talkEncounter.demandType === "gold")) {
        grid.appendChild(element("div", "xan-shop-empty",
            items.length ? "No matching items." : "Your inventory is empty."));
    } else {
        for (const item of filtered) grid.appendChild(createInventoryCard(item));
    }
    shop.appendChild(grid);

    if (Number.isInteger(state.selectedSpellbookIndex)) {
        const selectedItem = getInventoryItems().find(item =>
            item.inventoryIndex === state.selectedSpellbookIndex &&
            item.category === "SPELLBOOK"
        );
        if (selectedItem) {
            const context = element("section", "xan-item-context");
            context.appendChild(element("h3", "xan-item-context-heading", selectedItem.name));
            context.appendChild(element("p", "xan-item-context-copy",
                state.spellbookReadView ? "CONTENTS RECORDED IN THIS SPELLBOOK" : "SELECT AN ACTION."
            ));

            if (state.spellbookReadView) {
                const catalogue = getSpellbook(selectedItem.spellbookId);
                const contents = element("ul", "xan-item-context-content");
                if (catalogue) {
                    for (const skillId of catalogue.spells || []) {
                        const skill = getSkillRules(skillId);
                        const skillName = skill?.name ||
                            skillId.replace(/_/g, " ").replace(/\b\w/g, letter => letter.toUpperCase());
                        contents.appendChild(element("li", "", "Spell: " + skillName));
                    }
                    for (const conditionId of catalogue.conditions || []) {
                        const condition = getSkillRules(conditionId);
                        const conditionName = condition?.name ||
                            conditionId.replace(/_/g, " ").replace(/\b\w/g, letter => letter.toUpperCase());
                        const description = condition?.description;
                        contents.appendChild(element(
                            "li", "",
                            "Condition: " + conditionName + (description ? " — " + description : "")
                        ));
                    }
                } else {
                    contents.appendChild(element("li", "", "No catalogue entry is available for this Spellbook."));
                }
                context.appendChild(contents);
            }

            const actions = element("div", "xan-item-context-actions");
            if (!state.spellbookReadView) {
                const read = makeCommand("READ", "inventory.readSpellbook." + selectedItem.inventoryIndex);
                read.dataset.spellbookAction = "read";
                actions.appendChild(read);
            }
            const close = makeCommand("CLOSE", "inventory.closeSpellbook");
            close.dataset.spellbookAction = "close";
            actions.appendChild(close);
            context.appendChild(actions);
            shop.appendChild(context);
        } else {
            state.selectedSpellbookIndex = null;
            state.spellbookReadView = false;
        }
    }

    panel.appendChild(shop);
}

function renderKnownSpells(panel) {
    const knownSpells = makeSection("KNOWN SPELLS");
    knownSpells.appendChild(makeList(state.data.abilities, "No known spells."));
    panel.appendChild(knownSpells);
}

function renderDosaMysticArts(panel) {
    const section = makeSection("MYSTIC ARTS // LIGHT & DARK");
    const wheel = element("div", "xan-mystic-wheel");
    const balance = state.data.player?.dosaBalance || { light: 0, dark: 0 };
    const light = Math.max(0, Number(balance.light) || 0);
    const dark = Math.max(0, Number(balance.dark) || 0);
    const scale = Math.max(1, light, dark);
    const lightShare = light / scale;
    const darkShare = dark / scale;
    const dominant = light > dark ? "LIGHT DOMINANT" : dark > light ? "DARK DOMINANT" : "NEUTRAL";
    const lightAlpha = Math.min(.82, .18 + lightShare * .64);
    const darkAlpha = Math.min(.82, .18 + darkShare * .64);
    wheel.style.background = light === dark
        ? "linear-gradient(105deg, rgba(125,128,130,.72), rgba(204,202,194,.96), rgba(125,128,130,.72))"
        : "linear-gradient(105deg, rgba(74,48,104," + darkAlpha + ") 0%, rgba(207,193,165,.94) 50%, rgba(218,177,91," + lightAlpha + ") 100%)";

    const gauges = element("div", "xan-dosa-balance");
    gauges.appendChild(element("div", "xan-dosa-balance-title", "BALANCE // " + dominant));
    const lightRow = element("div", "xan-dosa-balance-row");
    lightRow.appendChild(element("span", "", "LIGHT"));
    const lightTrack = element("div", "xan-dosa-balance-track");
    const lightFill = element("div", "xan-dosa-balance-fill light");
    lightFill.style.width = (lightShare * 100) + "%";
    lightTrack.appendChild(lightFill);
    lightRow.appendChild(lightTrack);
    lightRow.appendChild(element("span", "", String(light)));
    const darkRow = element("div", "xan-dosa-balance-row");
    darkRow.appendChild(element("span", "", "DARK"));
    const darkTrack = element("div", "xan-dosa-balance-track");
    const darkFill = element("div", "xan-dosa-balance-fill dark");
    darkFill.style.width = (darkShare * 100) + "%";
    darkTrack.appendChild(darkFill);
    darkRow.appendChild(darkTrack);
    darkRow.appendChild(element("span", "", String(dark)));
    gauges.append(lightRow, darkRow);
    wheel.appendChild(gauges);

    const commands = element("div", "xan-dosa-command-row");
    const participant = state.combatParticipants.find(entry => entry.id === "player");
    const commandState = (participant?.conditions || []).find(condition => condition.type === "dosa_command_state");
    const embalm = makeCommand("EMBALM", "occult.embalm");
    embalm.classList.add("xan-dosa-command-node");
    const embalmGlyph = element("span", "glyph", "파");
    embalm.prepend(embalmGlyph);
    commands.appendChild(embalm);

    const osmose = makeCommand("OSMOSE", "purification.osmose",
        !commandState || Number(state.data.player?.hp) < 1 || Number(state.data.player?.mp) < 1);
    osmose.classList.add("xan-dosa-command-node", "osmose");
    osmose.prepend(element("span", "glyph", "☯"));
    commands.appendChild(osmose);

    const purify = makeCommand("PURIFY", "purification.purify",
        !commandState || Number(commandState.mirrorCharges) < 1 || Number(state.data.player?.mp) < 2);
    purify.classList.add("xan-dosa-command-node");
    purify.prepend(element("span", "glyph", "봉"));
    commands.appendChild(purify);
    wheel.appendChild(commands);

    section.appendChild(wheel);
    panel.appendChild(section);
    renderKnownSpells(panel);
}

function createSoulEtcherSvg(tag, attrs = {}) {
    const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, String(value));
    return node;
}

function createSoulEtcherHeartGlyph(hpRatio) {
    const ratio = Math.max(0, Math.min(1, Number(hpRatio) || 0));
    const svg = createSoulEtcherSvg("svg", {
        viewBox: "0 0 180 210", role: "img",
        "aria-label": "Polygonal heart with blood level at " + Math.round(ratio * 100) + " percent"
    });
    // Match the Homunculus Arts crystal: render a styled inline SVG, not a CSS background image.
    svg.style.width = "min(100%, 230px)";
    svg.style.height = "auto";
    svg.style.display = "block";
    const defs = createSoulEtcherSvg("defs");
    const clip = createSoulEtcherSvg("clipPath", { id: "soul-etcher-heart-clip" });
    clip.appendChild(createSoulEtcherSvg("polygon", {
        points: "90,196 70,179 49,160 31,139 17,115 9,91 13,69 25,51 43,40 62,40 78,48 90,64 102,48 118,40 137,40 155,51 167,69 171,91 163,115 149,139 131,160 110,179"
    }));
    defs.appendChild(clip);
    svg.appendChild(defs);
    const outline = "90,196 70,179 49,160 31,139 17,115 9,91 13,69 25,51 43,40 62,40 78,48 90,64 102,48 118,40 137,40 155,51 167,69 171,91 163,115 149,139 131,160 110,179";
    svg.appendChild(createSoulEtcherSvg("polygon", {
        points: outline, fill: "#292322", stroke: "#d49a9b",
        "stroke-width": 4, "stroke-linejoin": "round"
    }));
    const bloodHeight = 156 * ratio;
    svg.appendChild(createSoulEtcherSvg("rect", {
        x: 0, y: 196 - bloodHeight, width: 180, height: bloodHeight,
        fill: "#a7192d", "clip-path": "url(#soul-etcher-heart-clip)"
    }));
    const facets = [
        "18,75 43,48 68,48 90,76 67,105",
        "43,48 68,48 90,76 90,119 67,105",
        "112,48 137,48 162,75 113,105 90,76",
        "90,76 113,105 90,183 67,105",
        "18,75 67,105 90,183 48,148 27,116",
        "162,75 153,116 132,148 90,183 113,105"
    ];
    for (const points of facets) {
        svg.appendChild(createSoulEtcherSvg("polygon", {
            points, fill: "rgba(255,220,220,.055)",
            stroke: "rgba(238,174,178,.58)", "stroke-width": 1.5,
            "stroke-linejoin": "round"
        }));
    }
    return svg;
}
function createSoulEtcherStageGlyph(stage) {
    const svg = createSoulEtcherSvg("svg", { viewBox: "0 0 100 100", role: "img", "aria-label": stage.replace(/_/g, " ") });
    const ink = stage === "perfect_clone" ? "#d7d0c5" : stage === "organelle" ? "#a9c9bb" : "#c97878";
    if (stage === "pound_of_flesh") {
        svg.appendChild(createSoulEtcherSvg("path", { d: "M50 9 C62 17 78 15 85 32 C96 55 79 83 56 90 C34 97 12 78 14 55 C16 38 29 29 34 16 C40 20 45 19 50 9 Z", fill: "#8e3540", stroke: ink, "stroke-width": 4 }));
        svg.appendChild(createSoulEtcherSvg("path", { d: "M33 50 C41 39 57 39 67 51 C58 63 43 66 33 50 Z", fill: "#d98d8d", stroke: ink, "stroke-width": 3 }));
    } else if (stage === "organelle") {
        svg.appendChild(createSoulEtcherSvg("circle", { cx: 50, cy: 50, r: 38, fill: "#293b3a", stroke: ink, "stroke-width": 5 }));
        svg.appendChild(createSoulEtcherSvg("circle", { cx: 50, cy: 50, r: 15, fill: "#b85d75", stroke: "#e9b7c2", "stroke-width": 4 }));
        svg.appendChild(createSoulEtcherSvg("path", { d: "M24 32 Q40 18 56 27 M68 63 Q57 79 39 72", fill: "none", stroke: ink, "stroke-width": 4, "stroke-linecap": "round" }));
        for (const [x,y] of [[27,59],[69,34],[61,75]]) svg.appendChild(createSoulEtcherSvg("circle", { cx:x, cy:y, r:4, fill: "#e7a1aa" }));
    } else {
        svg.appendChild(createSoulEtcherSvg("path", { d: "M50 10 C39 10 32 19 32 31 C32 42 39 49 50 49 C61 49 68 42 68 31 C68 19 61 10 50 10 Z M23 88 C24 64 34 55 50 55 C66 55 76 64 77 88 Z", fill: "#d7d0c5", stroke: ink, "stroke-width": 4 }));
        svg.appendChild(createSoulEtcherSvg("path", { d: "M43 29 Q50 24 57 29 M44 38 Q50 42 56 38", fill: "none", stroke: "#6e2936", "stroke-width": 3, "stroke-linecap": "round" }));
        svg.appendChild(createSoulEtcherSvg("path", { d: "M50 55 L50 86 M37 66 L50 74 L63 66", fill: "none", stroke: "#7e3e49", "stroke-width": 3 }));
    }
    return svg;
}

function renderSoulEtcherBodyHorror(section) {
    const player = state.data.player || {};
    const companions = state.combatParticipants.filter(participant =>
        participant.id !== "player" && participant.side === "party"
    );
    const clones = companions.filter(participant =>
        participant.metadata?.soulEtcherClone === true && Number(participant.vitals?.hp) > 0
    );
    const bySlot = new Map(clones.map(clone => [Number(clone.metadata.companionSlot), clone]));
    const occupiedSlots = [null, null];
    for (const participant of companions) {
        const declared = Number(participant.metadata?.companionSlot);
        const slotIndex = Number.isInteger(declared) && declared >= 1 && declared <= 2
            ? declared - 1
            : participant.id === "dog" ? 0 : occupiedSlots.findIndex(slot => slot === null);
        if (slotIndex >= 0 && slotIndex < 2 && occupiedSlots[slotIndex] === null) occupiedSlots[slotIndex] = participant;
    }

    const layout = element("div", "xan-soul-etcher-body-horror");
    layout.style.display = "flex";
    layout.style.flexDirection = "column";
    layout.style.alignItems = "center";
    layout.style.width = "100%";
    layout.style.gap = "0";
    const heartDisplay = element("div", "xan-homunculus-crystal-display");
    heartDisplay.style.display = "flex";
    heartDisplay.style.flexDirection = "column";
    heartDisplay.style.alignItems = "center";
    heartDisplay.style.gap = "5px";
    const playerParticipant = state.combatParticipants.find(participant => participant.id === "player") || null;
    const playerVitals = playerParticipant?.vitals || player;
    const currentHp = Number.isFinite(Number(playerVitals.hp)) ? Math.max(0, Number(playerVitals.hp)) : 0;
    const accessoryBonuses = getEquipmentBonuses();
    const maxHpBase = Number(player.maxHp ?? playerVitals.maxHp);
    const maxHp = Number.isFinite(maxHpBase) ? Math.max(0, maxHpBase + accessoryBonuses.maxHp) : 0;
    const hpRatio = maxHp > 0 ? Math.max(0, Math.min(1, currentHp / maxHp)) : 0;
    const heart = element("div", "xan-soul-etcher-heart");
    heart.style.position = "relative";
    heart.style.display = "grid";
    heart.style.placeItems = "center";
    heart.style.flex = "0 1 230px";
    heart.style.width = "min(100%, 230px)";
    heart.style.maxWidth = "230px";
    heart.style.minWidth = "0";
    heart.appendChild(createSoulEtcherHeartGlyph(hpRatio));
    const visibleMarker = state.soulEtcherHeartFlash === "damage" ? "failure"
        : state.soulEtcherHeartFlash === "heal" ? "success"
        : state.soulEtcherAbsorbResult;
    if (visibleMarker) {
        const marker = element("span", "xan-soul-etcher-heart-result", visibleMarker === "success" ? "+" : "−");
        marker.style.position = "absolute";
        marker.style.left = "14%";
        marker.style.top = "24%";
        marker.style.fontSize = "34px";
        marker.style.fontWeight = "900";
        marker.style.lineHeight = "1";
        marker.style.color = "#ffffff";
        marker.style.textShadow = "0 1px 3px #171313, 0 0 4px #171313";
        marker.style.pointerEvents = "none";
        if (state.soulEtcherHeartFlash) marker.style.animation = "soul-etcher-heart-result 700ms ease-out forwards";
        heart.appendChild(marker);
    }
    const hpPrecision = hpRatio.toFixed(6);
    const hpValue = makeCommand("", 
        "ability.body_horror_heart", currentHp <= 1);
    hpValue.appendChild(document.createTextNode(hpPrecision.slice(0, 6)));
    const hpMicro = element("span", "xan-soul-etcher-heart-micro", "." + hpPrecision.slice(6));
    hpMicro.style.fontSize = "10px";
    hpMicro.style.fontWeight = "600";
    hpMicro.style.letterSpacing = "0.5px";
    hpMicro.style.verticalAlign = "super";
    hpMicro.style.marginLeft = "1px";
    hpValue.appendChild(hpMicro);
    hpValue.classList.add("xan-soul-etcher-heart-vitals");
    hpValue.style.position = "absolute";
    hpValue.style.left = "0";
    hpValue.style.right = "0";
    hpValue.style.top = "63%";
    hpValue.style.width = "100%";
    hpValue.style.padding = "0";
    hpValue.style.margin = "0";
    hpValue.style.border = "0";
    hpValue.style.borderRadius = "0";
    hpValue.style.background = "transparent";
    hpValue.style.boxShadow = "none";
    hpValue.style.color = "#ffffff";
    hpValue.style.fontFamily = "'Roboto Mono', 'Share Tech Mono', 'Courier New', monospace";
    hpValue.style.fontSize = "21px";
    hpValue.style.fontWeight = "700";
    hpValue.style.fontVariantNumeric = "tabular-nums";
    hpValue.style.letterSpacing = "1.5px";
    hpValue.style.lineHeight = "1";
    hpValue.style.textAlign = "center";
    hpValue.style.textShadow = "0 1px 3px #160d0d, 0 0 5px #160d0d";
    hpValue.style.cursor = hpValue.disabled ? "default" : "pointer";
    hpValue.style.outline = "none";
    hpValue.style.appearance = "none";
    hpValue.style.pointerEvents = "auto";
    hpValue.setAttribute("aria-label", "Transfer 1 Player HP to every living clone. Player health " +
        String(currentHp) + " of " + String(maxHp) + " (" + (hpRatio * 100).toFixed(1) + " percent)");
    hpValue.title = "Transfer 1 Player HP to every living clone";
    heart.appendChild(hpValue);
    heartDisplay.appendChild(heart);
    layout.appendChild(heartDisplay);

    const wires = createSoulEtcherSvg("svg", {
        viewBox: "0 0 100 44", role: "presentation", "aria-hidden": "true",
        preserveAspectRatio: "none"
    });
    wires.style.display = "block";
    wires.style.width = "100%";
    wires.style.height = "44px";
    wires.style.overflow = "visible";
    wires.appendChild(createSoulEtcherSvg("path", {
        d: "M50 0 V13 H25 V44 M50 13 H75 V44",
        fill: "none", stroke: "#b58b82", "stroke-width": 1.8,
        "stroke-linecap": "round", "stroke-linejoin": "round"
    }));
    for (const x of [25, 75]) {
        wires.appendChild(createSoulEtcherSvg("circle", {
            cx: x, cy: 43, r: 1.8, fill: "#d5aaa0"
        }));
    }
    layout.appendChild(wires);

    const slots = element("div", "xan-soul-etcher-clone-slots");
    slots.style.display = "grid";
    slots.style.gridTemplateColumns = "repeat(2, minmax(0, 1fr))";
    slots.style.gap = "10px";
    slots.style.width = "100%";
    for (let index = 1; index <= 2; index += 1) {
        const clone = bySlot.get(index);
        const occupant = occupiedSlots[index - 1];
        const card = element("div", "xan-soul-etcher-clone-slot" + (clone ? " is-occupied" : " is-empty"));
        card.style.border = "1px solid rgba(190,160,145,.35)";
        card.style.borderRadius = "8px";
        card.style.padding = "8px";
        card.style.textAlign = "center";
        card.style.minWidth = "0";
        card.style.fontSize = "11px";
        if (clone) {
            const stage = clone.metadata.soulEtcherStage || "pound_of_flesh";
            const glyph = createSoulEtcherStageGlyph(stage);
            glyph.style.width = "58px";
            glyph.style.height = "58px";
            card.appendChild(glyph);
            card.appendChild(element("strong", "xan-soul-etcher-stage", stage.replace(/_/g, " ").toUpperCase()));
            const hp = Math.max(0, Number(clone.vitals.hp) || 0);
            const hpBaseline = stage === "pound_of_flesh" ? 1 : 5;
            const hpRatio = Math.max(0, Math.min(1, hp / hpBaseline));
            const hpTrack = element("div", "xan-soul-etcher-clone-hp-track");
            hpTrack.style.height = "6px";
            hpTrack.style.width = "100%";
            hpTrack.style.margin = "6px 0 3px";
            hpTrack.style.background = "rgba(120,110,105,.25)";
            hpTrack.style.borderRadius = "999px";
            hpTrack.style.overflow = "hidden";
            const hpFill = element("div", "xan-soul-etcher-clone-hp-fill");
            hpFill.style.height = "100%";
            hpFill.style.width = (hpRatio * 100) + "%";
            hpFill.style.background = stage === "organelle" ? "#a9c9bb" : stage === "perfect_clone" ? "#d7d0c5" : "#c97878";
            hpFill.style.borderRadius = "999px";
            hpTrack.appendChild(hpFill);
            card.appendChild(hpTrack);
            card.appendChild(element("div", "xan-soul-etcher-clone-hp", "HP " + hp +
                (stage === "organelle" ? " // NO MAX" : " // BASE " + hpBaseline)));
            if (stage === "organelle") card.appendChild(element("small", "xan-soul-etcher-growth", "GROWTH " +
                Math.min(3, Number(clone.metadata.organelleHpGained) || 0) + "/3"));
            if (stage === "perfect_clone") card.appendChild(element("small", "xan-soul-etcher-growth", "HARDENING +" +
                (Number(clone.metadata.geneticHardeningDamage) || 0) + " DMG"));
        } else {
            const empty = createSoulEtcherSvg("svg", { viewBox: "0 0 100 100", role: "img", "aria-label": occupant ? "Companion occupies this slot" : "Empty clone slot" });
            empty.style.width = "58px";
            empty.style.height = "58px";
            empty.appendChild(createSoulEtcherSvg("circle", { cx:50, cy:50, r:34, fill:"none", stroke:"#716c67", "stroke-width":4, "stroke-dasharray":"7 7" }));
            card.appendChild(empty);
            card.appendChild(element("strong", "", occupant ? "OCCUPIED" : "EMPTY"));
            card.appendChild(element("div", "", occupant ? occupant.name : "CLONE SLOT " + index));
        }
        slots.appendChild(card);
    }
    layout.appendChild(slots);
    section.appendChild(layout);
}
function createHomunculusArtsCrystal(activeCount) {
    const svg = createSoulEtcherSvg("svg", {
        viewBox: "0 0 180 150", role: "img",
        "aria-label": "Three-shard Homunculus crystal; " + activeCount + " active green shards"
    });
    svg.style.width = "min(100%, 230px)";
    svg.style.height = "150px";
    svg.style.display = "block";
    const shards = [
        { points: "90,8 112,55 90,83 68,55", active: activeCount >= 1 },
        { points: "65,53 88,82 76,137 34,93", active: activeCount >= 2 },
        { points: "115,53 146,93 104,137 92,82", active: activeCount >= 3 }
    ];
    for (const shard of shards) {
        svg.appendChild(createSoulEtcherSvg("polygon", {
            points: shard.points,
            fill: shard.active ? "#70bd83" : "rgba(170,190,205,.12)",
            stroke: shard.active ? "#b5f0bd" : "#a9b3bd",
            "stroke-width": 3,
            "stroke-linejoin": "round"
        }));
    }
    return svg;
}

function createHomunculusArtsButtonGlyph() {
    const svg = createSoulEtcherSvg("svg", { viewBox: "0 0 64 48", role: "img", "aria-label": "Broken circle and hand" });
    svg.style.width = "58px";
    svg.style.height = "44px";
    svg.appendChild(createSoulEtcherSvg("path", {
        d: "M29 7 A20 20 0 0 0 9 27 M35 7 A20 20 0 0 1 55 27",
        fill: "none", stroke: "#bfc0c1", "stroke-width": 5, "stroke-linecap": "round"
    }));
    svg.appendChild(createSoulEtcherSvg("path", {
        d: "M26 39 L26 25 Q26 21 29 22 L32 28 L32 16 Q32 12 35 14 L36 27 L39 19 Q42 17 43 21 L42 31 L46 26 Q50 25 49 30 L44 39 Z",
        fill: "#111111", stroke: "#050505", "stroke-width": 1.5, "stroke-linejoin": "round"
    }));
    return svg;
}

function renderSoulEtcherHomunculusArts(section) {
    const player = state.combatParticipants.find(participant => participant.id === "player");
    const metadata = player?.metadata || {};
    const shards = Array.isArray(metadata.soulEtcherCrystalShards) ? metadata.soulEtcherCrystalShards : [];
    const companions = state.combatParticipants.filter(participant =>
        participant.id !== "player" && participant.side === "party" && Number(participant.vitals?.hp) > 0
    );
    const enemies = state.combatParticipants.filter(participant => participant.side === "enemy" && Number(participant.vitals?.hp) > 0);
    const processTargets = enemies.filter(enemy =>
        (enemy.conditions || []).some(condition => condition.type === "soul_etcher_crystal" && Number(condition.stacks) >= 3)
    );
    const crystal = element("div", "xan-homunculus-crystal-display");
    crystal.style.display = "flex";
    crystal.style.flexDirection = "column";
    crystal.style.alignItems = "center";
    crystal.style.gap = "5px";
    crystal.appendChild(createHomunculusArtsCrystal(shards.length));
    crystal.appendChild(element("strong", "xan-bullet-counter", "PLAYER FACETS // " + shards.length + " / 3"));
    section.appendChild(crystal);

    const commands = element("div", "xan-homunculus-command-grid");
    commands.style.display = "grid";
    commands.style.gridTemplateColumns = "repeat(2, minmax(0, 1fr))";
    commands.style.gap = "12px";
    const crystallizeId = processTargets.length ? "ability.process" : "ability.crystallize";
    const windowActive = Number(metadata.soulEtcherCrystallizeWindowEndRound) > 0;
    const cooldownTurns = Number(metadata.soulEtcherCrystallizeCooldownTurnsRemaining) || 0;
    const crystallizeLabel = processTargets.length ? "PROCESS" :
        windowActive ? "CRYSTALLIZE // ACTIVE" :
        cooldownTurns > 0 ? "CRYSTALLIZE // COOLDOWN" : "CRYSTALLIZE";
    const crystallizeButton = makeCommand(crystallizeLabel, crystallizeId,
        !processTargets.length && (Number(state.data.player?.mp) < 1 || windowActive || cooldownTurns > 0));
    crystallizeButton.classList.add("xan-homunculus-command");
    crystallizeButton.prepend(createHomunculusArtsButtonGlyph());
    commands.appendChild(crystallizeButton);

    const primed = metadata.soulEtcherPrimed === true;
    const detonateReady = primed && metadata.soulEtcherDetonateReady === true;
    const primeLabel = primed ? "PRIMED" : "PRIME";
    const primeDisabled = primed || companions.length === 0 || Number(state.data.player?.mp) < 1;
    const primeButton = makeCommand(primeLabel, "ability.prime", primeDisabled);
    primeButton.classList.add("xan-homunculus-command");
    primeButton.prepend(createHomunculusArtsButtonGlyph());
    commands.appendChild(primeButton);
    section.appendChild(commands);

}

function renderDisciplineGroup(panel, disciplineId) {
    const currentClass = String(state.data.player?.class || "").toLowerCase();
    const skillIds = PLAYER_DISCIPLINE_ABILITIES[currentClass]?.[disciplineId] || [];
    const legacyCommands = {
        embalm: "occult.embalm",
        purify: "purification.purify", osmose: "purification.osmose"
    };
    const section = makeSection("DISCIPLINE // " + (disciplineId === "stance" ? "STANCE" : disciplineId.replace(/_/g, " ").toUpperCase()));
    if (currentClass === "soul_etcher" && disciplineId === "homunculus_arts") {
        renderSoulEtcherHomunculusArts(section);
    } else if (currentClass === "soul_etcher" && disciplineId === "body_horror") {
        renderSoulEtcherBodyHorror(section);
    } else if (currentClass === "brawler" && disciplineId === "stance") {
        const participant = state.combatParticipants.find(entry => entry.id === "player");
        const conditions = participant?.conditions || [];
        const stance = conditions.find(condition => condition.type === "brawler_stance")?.stance || "neutral";
        const guard = conditions.find(condition => condition.type === "brawler_stance" && condition.stance === "guard");
        const athletics = conditions.find(condition => condition.type === "brawler_athletics");
        const cooldown = conditions.find(condition => condition.type === "brawler_guard_cooldown");
        section.appendChild(element("div", "xan-bullet-counter", "CURRENT STANCE // " + stance.toUpperCase()));
        const stanceGlyphs = element("div", "xan-brawler-stance-glyphs");
        for (const glyph of [
            { stance: "guard", symbol: "🛡︎", label: "Guard stance — Shield" },
            { stance: "neutral", symbol: "✊︎", label: "Neutral stance — Fist" },
            { stance: "killer", symbol: "🗡︎", label: "Killer stance — Dagger" }
        ]) {
            const item = element("div", "xan-brawler-stance-glyph" + (stance === glyph.stance ? " is-active" : ""), glyph.symbol);
            item.setAttribute("role", "img");
            item.setAttribute("aria-label", glyph.label + (stance === glyph.stance ? ", active" : ", inactive"));
            stanceGlyphs.appendChild(item);
        }
        section.appendChild(stanceGlyphs);
        const stanceCommands = element("div", "xan-brawler-stance-command-grid");
        stanceCommands.appendChild(makeCommand("GRIT", "ability.guard_stance", Boolean(cooldown && Number(cooldown.remainingTurns) > 0)));
        stanceCommands.appendChild(makeCommand("RELEASE", "ability.release", stance === "neutral"));
        stanceCommands.appendChild(makeCommand("GRIN", "ability.killer_stance"));
        section.appendChild(stanceCommands);
        const kills = Math.max(0, Number(state.data?.player?.kills) || 0);
        const positiveEffects = [];
        const negativeEffects = [];
        const malice = conditions.find(condition => condition.type === "brawler_malice");
        const breathing = conditions.some(condition => condition.type === "brawler_controlled_breathing");
        if (malice) positiveEffects.push("MALICE // +" + (Number(malice.stacks) || 0) + " PUMMEL DAMAGE / TURN // 20% RETALIATE // " + (Number(malice.stacks) || 0) + "/3");
        if (breathing) positiveEffects.push("CONTROLLED BREATHING // NEXT SKILL 0 MP // MISSED HIT CLEARS COOLDOWN");
        if (athletics && Number(athletics.remainingTurns) > 0) {
            positiveEffects.push("ATHLETICS // 20% EVADE / FIRST COUNTER 2 / SECOND COUNTER 2 OR 4 (40%) // " + athletics.remainingTurns + " TURNS");
        }
        for (const enemy of state.combatParticipants.filter(entry => entry.side === "enemy")) {
            const concussed = (enemy.conditions || []).find(condition => condition.type === "brawler_concussed");
            if (concussed) positiveEffects.push("CONCUSSED // " + enemy.name + " // -" + concussed.stacks + " ENEMY DAMAGE");
        }
        if (stance === "guard") {
            positiveEffects.push("GUARD // INCOMING DAMAGE CAPPED AT 1");
            negativeEffects.push("GUARD // OUTGOING DAMAGE -" + (1 + Math.max(0, Number(guard?.turnsActive) || 0)));
            negativeEffects.push("GUARD // MAINTENANCE 1 HP / TURN");
        } else if (stance === "killer") {
            positiveEffects.push("KILLER // OUTGOING DAMAGE +" + (kills * 0.01).toFixed(2));
            negativeEffects.push("KILLER // INCOMING DAMAGE +2");
        }
        const effectColumns = element("div", "xan-brawler-effect-columns");
        const positiveColumn = element("div", "xan-brawler-effect-column");
        positiveColumn.appendChild(element("div", "xan-brawler-effect-heading", "POSITIVE"));
        for (const effect of positiveEffects) positiveColumn.appendChild(element("div", "xan-brawler-effect-positive", effect));
        const negativeColumn = element("div", "xan-brawler-effect-column");
        negativeColumn.appendChild(element("div", "xan-brawler-effect-heading", "NEGATIVE"));
        for (const effect of negativeEffects) negativeColumn.appendChild(element("div", "xan-brawler-effect-negative", effect));
        effectColumns.appendChild(positiveColumn);
        effectColumns.appendChild(negativeColumn);
        section.appendChild(effectColumns);
        const counterProgress = Math.min(3, Math.max(0, Number(guard?.cumulativeDamage) || 0));
        section.appendChild(element("div", "xan-bullet-counter", "COUNTER GAUGE // " + counterProgress + " / 3"));
        const counterGauge = element("div", "xan-brawler-counter-gauge");
        counterGauge.setAttribute("role", "meter");
        counterGauge.setAttribute("aria-label", "Brawler Counter gauge");
        counterGauge.setAttribute("aria-valuemin", "0");
        counterGauge.setAttribute("aria-valuemax", "3");
        counterGauge.setAttribute("aria-valuenow", String(counterProgress));
        for (let stage = 1; stage <= 3; stage += 1) {
            const segment = element("div", "xan-brawler-counter-segment" + (counterProgress >= stage ? " is-charged" : ""));
            segment.appendChild(element("span", "", "STAGE " + stage));
            segment.appendChild(element("strong", "", String(stage * 2) + " DMG"));
            counterGauge.appendChild(segment);
        }
        section.appendChild(counterGauge);
        section.appendChild(element("div", "xan-bullet-counter", "COUNTER STAGES // 2 / 4 / 6 DAMAGE"));
        if (stance === "guard") {
            section.appendChild(element("div", "xan-bullet-counter", counterProgress >= 3 ? "FULL GAUGE // COUNTER TRIGGERS AUTOMATICALLY" : "INCOMING HIT // +1 COUNTER STAGE // DAMAGE GATE 3 // MINIMUM 1 DAMAGE"));
            section.appendChild(element("div", "xan-bullet-counter", "OUTGOING PENALTY // −" + (1 + Math.max(0, Number(guard?.turnsActive) || 0)) + " DAMAGE"));
            section.appendChild(element("div", "xan-bullet-counter", "MAINTENANCE // 1 HP / TURN"));
            if (cooldown) section.appendChild(element("div", "xan-bullet-counter", "GUARD COOLDOWN // " + cooldown.remainingTurns + " TURNS"));
        } else if (stance === "killer") {
            section.appendChild(element("div", "xan-bullet-counter", "INCOMING DAMAGE // +2"));
            section.appendChild(element("div", "xan-bullet-counter", "DAMAGE BONUS // +" + (kills * 0.01).toFixed(2) + " // KILLS " + kills));
            section.appendChild(element("div", "xan-bullet-counter", "MP REDIRECTION // SINGLE HIT 5+"));
        } else {
            section.appendChild(element("div", "xan-bullet-counter", "ATHLETICS // NEUTRAL ONLY // 20% EVADE // " + (athletics?.remainingTurns || 0) + " TURNS"));
            section.appendChild(element("div", "xan-bullet-counter", "FIRST NON-EVADED HIT // STAGE 1 COUNTER // 2 DAMAGE"));
            section.appendChild(element("div", "xan-bullet-counter", "SECOND NON-EVADED HIT // STAGE 1 COUNTER // 2 DAMAGE // 40% CHANCE STAGE 2 // 4 DAMAGE"));
            if (cooldown) section.appendChild(element("div", "xan-bullet-counter", "GUARD COOLDOWN // " + cooldown.remainingTurns + " TURNS"));
        }
    } else if (currentClass === "gambler" && disciplineId === "miser") {
        const playerGold = Math.max(0, Number(state.data.player?.gold) || 0);
        const actions = element("div", "xan-command-grid xan-gambler-miser-actions");
        const haggleButton = makeCommand("", "ability.haggle");
        haggleButton.classList.add("xan-gambler-action");
        haggleButton.appendChild(element("span", "xan-gambler-action-glyph", "🫴"));
        haggleButton.appendChild(element("span", "xan-gambler-action-label", "HAGGLE"));
        haggleButton.setAttribute("aria-label", "Haggle");
        haggleButton.title = "Haggle";
        actions.appendChild(haggleButton);

        const bribeButton = makeCommand("", "gambler.bribeMenu");
        bribeButton.classList.add("xan-gambler-action");
        bribeButton.appendChild(element("span", "xan-gambler-action-glyph", "👋"));
        bribeButton.appendChild(element("span", "xan-gambler-action-label", "BRIBE"));
        bribeButton.setAttribute("aria-label", "Bribe");
        bribeButton.title = "Bribe";
        actions.appendChild(bribeButton);

        const extortButton = makeCommand("", "ability.extort");
        extortButton.classList.add("xan-gambler-action");
        extortButton.appendChild(element("span", "xan-gambler-action-glyph", "☝️"));
        extortButton.appendChild(element("span", "xan-gambler-action-label", "EXTORT"));
        extortButton.setAttribute("aria-label", "Extort");
        extortButton.title = "Extort";
        actions.appendChild(extortButton);
        section.appendChild(actions);

        if (state.gamblerBribeMenuOpen) {
            section.appendChild(element("div", "xan-bullet-counter", "BRIBE // SELECT OFFER, THEN CLICK A VALID TARGET"));
            section.appendChild(element("div", "xan-bullet-counter", "AVAILABLE GOLD // " + playerGold));
            section.appendChild(element("p", "xan-help-text", "Gold is spent on both success and failure. Effective success chance is reduced by current HP / maximum HP."));
            const closeBribe = makeCommand("BACK", "gambler.bribeMenu.close");
            closeBribe.classList.add("xan-gambler-bribe-back");
            section.appendChild(closeBribe);
            const offers = element("div", "xan-gambler-bribe-cost-menu");
            for (const amount of [333, 666, 999]) {
                const offerButton = makeCommand(amount + " GOLD", "ability.bribe:" + amount, playerGold < amount);
                offers.appendChild(offerButton);
            }
            section.appendChild(offers);
        }
    } else if (currentClass === "gambler" && disciplineId === "twelve_chambers") {
        const discipline = element("div", "xan-gambler-discipline");
        const participant = state.combatParticipants.find(entry => entry.id === "player");
        const metadata = participant?.metadata || {};
        const sharpshooterSlots = Array.isArray(metadata.gamblerCylinder) && metadata.gamblerCylinder.length === 6
            ? metadata.gamblerCylinder
            : Array(6).fill(null);
        const validator = metadata.gamblerValidator && typeof metadata.gamblerValidator.glyph === "string"
            ? metadata.gamblerValidator
            : null;
        const lastLanding = metadata.gamblerLastLanding || null;
        const stage = element("div", "xan-gambler-cylinder-stage");

        const sharpshooterUnit = element("div", "xan-gambler-cylinder-unit is-sharpshooter");
        sharpshooterUnit.appendChild(element("div", "xan-gambler-cylinder-label", "SHARPSHOOTER"));
        const sharpshooterCylinder = element("div", "xan-gambler-cylinder");
        sharpshooterCylinder.setAttribute("role", "img");
        sharpshooterCylinder.setAttribute("aria-label", "Sharpshooter six-chamber cylinder. " +
            sharpshooterSlots.map((round, index) => "Chamber " + (index + 1) + ": " + (round?.glyph || "empty")).join("; "));
        const landingIndex = Number.isInteger(lastLanding?.chamberIndex) ? lastLanding.chamberIndex : -1;
        sharpshooterCylinder.style.setProperty("--landing-angle", (landingIndex >= 0 ? -landingIndex * 60 : 0) + "deg");
        const spinSequence = Number(lastLanding?.spinSequence) || 0;
        const spinKey = lastLanding
            ? String(lastLanding.encounterId || "") + ":" + spinSequence
            : "";
        const spinPendingReveal = spinSequence > 0 && spinKey !== state.gamblerRevealedSpinKey;
        if (spinPendingReveal) {
            sharpshooterCylinder.classList.add("is-spinning");
            state.gamblerLastSpinKey = spinKey;
        }
        sharpshooterSlots.forEach((round, index) => {
            const angle = index * Math.PI / 3;
            const chamber = element("div", "xan-gambler-chamber" +
                (round?.glyph ? " is-loaded" : "") + (index === landingIndex ? " is-landed" : ""));
            chamber.style.left = (50 + Math.sin(angle) * 28.5) + "%";
            chamber.style.top = (50 - Math.cos(angle) * 28.5) + "%";
            chamber.style.transform = "translate(-50%, -50%)";
            chamber.setAttribute("role", "img");
            chamber.setAttribute("aria-label", "Chamber " + (index + 1) +
                (round?.glyph ? ", loaded with " + round.glyph : ", empty") +
                (index === landingIndex ? ", last landing" : ""));
            if (round?.glyph) chamber.appendChild(makeGamblerGlyphNode(round.glyph));
            sharpshooterCylinder.appendChild(chamber);
        });
        const sharpshooterFrame = element("div", "xan-gambler-cylinder-frame");
        sharpshooterFrame.appendChild(sharpshooterCylinder);
        sharpshooterFrame.appendChild(element("div", "xan-gambler-cylinder-hub is-fixed-pin", ""));
        sharpshooterUnit.appendChild(sharpshooterFrame);
        stage.appendChild(sharpshooterUnit);

        const resultValidator = !validator && Number.isInteger(lastLanding?.validatorChamberIndex) &&
            typeof lastLanding?.validatorGlyph === "string"
            ? { chamberIndex: lastLanding.validatorChamberIndex, glyph: lastLanding.validatorGlyph }
            : null;
        const displayValidator = validator || resultValidator;
        const revealResult = Boolean(resultValidator && spinKey === state.gamblerRevealedSpinKey);
        const gamblerUnit = element("div", "xan-gambler-cylinder-unit is-gambler");
        gamblerUnit.appendChild(element("div", "xan-gambler-cylinder-label", "GAMBLER"));
        const gamblerCylinder = element("div", "xan-gambler-cylinder");
        gamblerCylinder.setAttribute("role", "group");
        gamblerCylinder.setAttribute("aria-label", "Gambler validator cylinder.");
        let validatorGlyphNode = null;
        for (let index = 0; index < 6; index += 1) {
            const angle = index * Math.PI / 3;
            const isValidator = Boolean(displayValidator && displayValidator.chamberIndex === index);
            const canActivate = Boolean(validator && isValidator);
            const chamber = canActivate
                ? makeCommand("", "ability.twelve_chambers", false)
                : element("div", "xan-gambler-chamber");
            chamber.classList.add("xan-gambler-chamber");
            if (isValidator) chamber.classList.add("is-loaded", "xan-gambler-validator-bullet");
            chamber.style.left = (50 + Math.sin(angle) * 28.5) + "%";
            chamber.style.top = (50 - Math.cos(angle) * 28.5) + "%";
            chamber.style.transform = "translate(-50%, -50%)";
            chamber.setAttribute("aria-label", canActivate
                ? "Ready: click the unknown bullet to fire 12 Chambers."
                : isValidator && revealResult
                    ? "Revealed Gambler pick: " + displayValidator.glyph.toUpperCase() + "."
                    : isValidator
                        ? "Gambler pick concealed until the Sharpshooter cylinder stops."
                        : "Empty Gambler chamber " + (index + 1));
            if (isValidator) {
                validatorGlyphNode = makeGamblerGlyphNode(revealResult ? displayValidator.glyph : "?");
                chamber.appendChild(validatorGlyphNode);
                if (canActivate) chamber.title = "Fire 12 Chambers";
                else if (revealResult) chamber.title = "Gambler pick: " + displayValidator.glyph.toUpperCase();
            }
            gamblerCylinder.appendChild(chamber);
        }
        gamblerCylinder.appendChild(element("div", "xan-gambler-cylinder-hub", "G"));
        gamblerUnit.appendChild(gamblerCylinder);
        stage.appendChild(gamblerUnit);
        const gamblerStatus = element("div", "xan-gambler-cylinder-status",
            validator ? "READY // CLICK THE LOADED BULLET" :
                resultValidator ? (revealResult
                    ? "REVEALED // " + resultValidator.glyph.toUpperCase()
                    : "SPINNING // PICK CONCEALED") :
                    "RELOADING // CYLINDER NOT READY");
        if (spinPendingReveal && resultValidator) {
            sharpshooterCylinder.addEventListener("animationend", event => {
                if (event.target !== sharpshooterCylinder ||
                    event.animationName !== "xan-gambler-cylinder-spin") return;
                state.gamblerRevealedSpinKey = spinKey;
                if (validatorGlyphNode) renderGamblerGlyph(validatorGlyphNode, resultValidator.glyph);
                const resultBullet = gamblerCylinder.querySelector(".xan-gambler-validator-bullet");
                if (resultBullet) {
                    resultBullet.setAttribute("aria-label",
                        "Revealed Gambler pick: " + resultValidator.glyph.toUpperCase() + ".");
                    resultBullet.title = "Gambler pick: " + resultValidator.glyph.toUpperCase();
                }
                gamblerStatus.textContent = "REVEALED // " + resultValidator.glyph.toUpperCase();
            }, { once: true });
        }
        discipline.appendChild(stage);
        discipline.appendChild(gamblerStatus);
        section.appendChild(discipline);
    } else if (currentClass === "mercenary" && disciplineId === "combat_stim") {
        const participant = state.combatParticipants.find(entry => entry.id === "player");
        const bulletArts = (participant?.conditions || []).find(condition => condition.type === "mercenary_bullet_arts");
        const lastElement = ["fire", "ice"].includes(bulletArts?.lastElement) ? bulletArts.lastElement : "neutral";
        const adrenalinePrepared = (participant?.conditions || []).some(condition =>
            condition.type === "mercenary_adrenaline_prepared"
        );
        const bulletCount = Math.max(0, Math.min(4, Number(bulletArts?.count) || 0));
        const sedativeChance = bulletCount <= 1 ? "LOW // 20%" : bulletCount === 2 ? "MEDIUM // 40%" : "HIGH // 65%";
        const status = lastElement === "fire"
            ? "RIFLE // RED — ADRENALINE INSTANT CAST / COOLDOWN OVERRIDE"
            : lastElement === "ice"
                ? "RIFLE // BLUE — SEDATIVE SPENDS 1 BULLET / NO MISSED-TURN PENALTY"
                : "RIFLE // NEUTRAL";
        const skull = element("div", "xan-combat-stim-skull is-" + lastElement, "☠");
        skull.setAttribute("role", "img");
        skull.setAttribute("aria-label", lastElement === "fire" ? "Red skull; red rifle" : lastElement === "ice" ? "Blue skull; blue rifle" : "Neutral skull; neutral rifle");
        section.appendChild(skull);
        section.appendChild(element("div", "xan-bullet-counter", status));
        section.appendChild(element("div", "xan-bullet-counter", "SEDATIVE SUCCESS // " + sedativeChance + " // AMMO " + bulletCount + " / 4"));
        const commands = element("div", "xan-command-grid");
        for (const skillId of skillIds) {
            let label = skillId.replace(/_/g, " ").toUpperCase();
            if (skillId === "adrenaline" && adrenalinePrepared) label = "ADRENALINE // PREPARED";
            else if (skillId === "adrenaline" && lastElement === "fire") label = "ADRENALINE // INSTANT";
            commands.appendChild(makeCommand(label, "ability." + skillId));
        }
        section.appendChild(commands);
    } else if (currentClass === "mercenary" && disciplineId === "bullet_arts") {
        const participant = state.combatParticipants.find(entry => entry.id === "player");
        const bulletArts = (participant?.conditions || []).find(condition => condition.type === "mercenary_bullet_arts");
        const bulletCount = Math.max(0, Math.min(4, Number(bulletArts?.count) || 0));
        const craftLockout = (participant?.conditions || []).find(condition =>
            condition.type === "mercenary_craft_lockout" && Number(condition.remainingTurns) > 0
        );
        const lastElement = ["fire", "ice"].includes(bulletArts?.lastElement) ? bulletArts.lastElement : "neutral";
        const display = element("section", "xan-bullet-arts-display");
        display.appendChild(makeMercenaryRifleGraphic(lastElement));
        const slots = element("div", "xan-bullet-slots");
        for (let index = 0; index < 4; index += 1) {
            const filled = index < bulletCount;
            const slot = element("span", "xan-bullet-slot" + (filled ? " is-filled" : ""), "");
            slot.setAttribute("role", "img");
            slot.setAttribute("aria-label", filled ? "Crafted bullet seated in receptacle" : "Empty bullet receptacle");
            slot.appendChild(makeMercenaryBulletGraphic(filled));
            slots.appendChild(slot);
        }
        display.appendChild(slots);
        display.appendChild(element("div", "xan-bullet-counter", "BULLET ARTS // " + bulletCount + " / 4"));
        section.appendChild(display);
        const commands = element("div", "xan-command-grid");
        // Fire Shot and Ice Shot are conditional Combat actions, not Discipline-tab commands.
        for (const skillId of skillIds.filter(id => id === "craft_bullet")) {
            commands.appendChild(makeCommand(skillId.replace(/_/g, " ").toUpperCase(), "ability." + skillId,
                bulletCount >= 4 || Boolean(craftLockout)));
        }
        if (craftLockout) {
            section.appendChild(element("div", "xan-bullet-counter", "CRAFT BULLET LOCKOUT // " + Math.max(0, Number(craftLockout.remainingTurns) || 0) + " PLAYER TURNS"));
        }
        section.appendChild(commands);
    } else if (currentClass === "hunter" && disciplineId === "hunt") {
        const commands = element("div", "xan-command-grid");
        for (const skillId of skillIds) {
            commands.appendChild(makeCommand(skillId.replace(/_/g, " ").toUpperCase(), "ability." + skillId));
        }
        section.appendChild(commands);

        const hides = getInventoryItems().filter(item => item.category === "HIDE");
        const hideCount = hides.reduce(
            (count, item) => count + Math.max(1, Math.floor(Number(item.quantity) || 1)), 0
        );
        const collection = makeSection("COLLECTION // " + hideCount + " / 9");
        const hideSlots = hides.flatMap(item => Array.from(
            { length: Math.max(1, Math.floor(Number(item.quantity) || 1)) },
            () => item
        )).slice(0, 9);
        const glyphs = {
            Small: "○",
            Medium: "◆",
            Large: "⬟",
            "X-Large": "⬢"
        };
        const grid = element("div", "xan-hunt-collection-grid");
        for (let index = 0; index < 9; index += 1) {
            const hide = hideSlots[index] || null;
            const size = ["Small", "Medium", "Large", "X-Large"].find(value =>
                value.toLowerCase() === String(hide?.size || "").toLowerCase()
            ) || (hide ? "Medium" : "");
            const cell = element("div", "xan-hunt-hide-slot" + (hide ? " is-filled" : " is-empty"));
            cell.setAttribute("role", "img");
            cell.setAttribute("aria-label", hide ? size + " Hide" : "Empty Hide Collection slot");
            cell.title = hide ? size + " Hide" : "Empty slot";
            cell.appendChild(element("span", "xan-hunt-hide-glyph", hide ? glyphs[size] : "—"));
            grid.appendChild(cell);
        }
        collection.appendChild(grid);
        const legend = element("div", "xan-hunt-collection-legend");
        for (const [size, glyph] of Object.entries(glyphs)) {
            const entry = element("span", "xan-hunt-collection-key");
            entry.appendChild(element("b", "", glyph));
            entry.appendChild(element("small", "", size));
            legend.appendChild(entry);
        }
        collection.appendChild(legend);
        collection.appendChild(element(
            "p",
            "xan-help-text",
            "Each Hide sells for 10 Gold at the Merchant. A full 9/9 Collection blocks Poach until a Hide is sold."
        ));
        section.appendChild(collection);
    } else {
        const commands = element("div", "xan-command-grid");
        for (const skillId of skillIds) {
            commands.appendChild(makeCommand(skillId.replace(/_/g, " ").toUpperCase(), legacyCommands[skillId] || "ability." + skillId));
        }
        section.appendChild(commands);
    }
    panel.appendChild(section);
}
function renderAbilities(panel) {
    const currentClass = String(state.data.player?.class || "").toLowerCase();
    if (currentClass === "dosa") {
        renderDosaMysticArts(panel);
        return;
    }
    if (currentClass === "brawler") {
        // Brawler combat actions are presented only in the Player Combat action menu.
        // The Stance Discipline tab owns stance controls and live stance/Counter status.
        renderKnownSpells(panel);
        return;
    }
    const firstTab = getPlayerDisciplineTabs(currentClass)[0];
    if (firstTab) renderDisciplineGroup(panel, firstTab.groups[0]);
    renderKnownSpells(panel);
}
function renderDisciplineTab(panel, panelName) {
    const tab = getDisciplineTab(panelName);
    if (tab) for (const disciplineId of tab.groups) renderDisciplineGroup(panel, disciplineId);
}

function renderHoundStatus(panel) {
    const hound = state.data.player?.hound || {};
    const hp = Math.max(0, Number(hound.hp) || 0);
    const maxHp = Math.max(1, Number(hound.maxHp) || 12);
    const humanForm = hound.humanForm === true;
    const section = makeSection("HOUND");
    const header = element("div", "xan-hound-status-header");
    header.appendChild(createHoundPortrait(humanForm, hp, maxHp));
    const copy = element("div", "xan-hound-status-copy");
    copy.appendChild(element("strong", "", humanForm ? "HUMAN FORM" : "WOLF FORM"));
    copy.appendChild(element(
        "span",
        "xan-hound-form-risk",
        humanForm ? "RISK // DEATH" : "RISK // CANNOT REGENERATE HP NORMALLY"
    ));
    header.appendChild(copy);
    section.appendChild(header);
    const stats = element("div", "xan-stats-grid");
    stats.appendChild(makeStat("HP", String(hp) + "/" + String(maxHp)));
    stats.appendChild(makeStat("MP", String(Number(hound.mp) || 0) + "/" + String(Number(hound.maxMp) || 8)));
    section.appendChild(stats);
    panel.appendChild(section);
}

function renderDog(panel) {
    const dog = state.data.dog || {};
    const balance = state.data.player?.dosaBalance || { light: 0, dark: 0 };
    const light = Math.max(0, Number(balance.light) || 0);
    const dark = Math.max(0, Number(balance.dark) || 0);
    const dominance = light > dark ? "LIGHT DOMINANT" : dark > light ? "DARK DOMINANT" : "NEUTRAL";
    const wolfFill = light > dark ? "#f1f0e9" : dark > light ? "#9562c6" : "#777777";
    const dogParticipant = state.combatParticipants.find(entry => entry.id === "dog");
    const embody = (dogParticipant?.conditions || []).find(condition => condition.type === "dog_embody");
    const embodyStillDominant = embody && ((embody.dominance === "light" && light > dark) || (embody.dominance === "dark" && dark > light));
    const discipline = makeSection("DOG'S DISCIPLINE");
    const wolfHeader = element("div", "xan-hound-status-header");
    wolfHeader.appendChild(createDogPortrait(Number(dog.maxHp) || 1, Number(dog.maxHp) || 1, dog.hibernating === true, "xan-dog-embody-portrait", wolfFill));
    const wolfCopy = element("div", "xan-hound-status-copy");
    wolfCopy.appendChild(element("strong", "", "DOG // " + dominance));
    wolfCopy.appendChild(element("span", "", "HP // " + (Number(dog.hp) || 0) + " / " + (Number(dog.maxHp) || 1)));
    wolfCopy.appendChild(element("span", "", "MP // " + (Number(dog.mp) || 0) + " / " + (Number(dog.maxMp) || 1)));
    wolfCopy.appendChild(element("span", "xan-hound-form-risk", embodyStillDominant ? "EMBODY ACTIVE // " + String(embody.dominance).toUpperCase() : "EMBODY // INACTIVE"));
    wolfHeader.appendChild(wolfCopy);
    discipline.appendChild(wolfHeader);
    panel.appendChild(discipline);

    if (dog.hibernating === true) {
        const maxHp = Math.max(1, Number(dog.maxHp) || 1);
        const currentHp = Math.max(0, Number(dog.hp) || 0);
        const revivalHp = Math.ceil(maxHp * 0.5);
        const battleActive = state.battle?.getState?.()?.phase === "active";
        const recoveryPerTurn = Math.max(1, Math.ceil(maxHp * 0.25));
        const remaining = battleActive
            ? Math.ceil(Math.max(0, revivalHp - currentHp) / recoveryPerTurn)
            : Math.max(0, revivalHp - currentHp);
        const status = makeSection("HIBERNATION");
        const header = element("div", "xan-hound-status-header");
        header.appendChild(createDogPortrait(maxHp, maxHp, true, "xan-hound-portrait xan-hibernate-portrait", wolfFill));
        const copy = element("div", "xan-hound-status-copy");
        copy.appendChild(element("strong", "", "STUPOR"));
        copy.appendChild(element("span", "", "HP // " + currentHp + " / " + maxHp));
        copy.appendChild(element("span", "xan-hound-form-risk", "REVIVAL // " + Math.ceil(revivalHp / maxHp * 100) + "% MAX HP"));
        header.appendChild(copy);
        status.appendChild(header);
        status.appendChild(element("div", "xan-empty",
            battleActive
                ? "HIBERNATING // " + remaining + " COMBAT TURNS UNTIL REVIVAL"
                : "HIBERNATING // " + remaining + " WORLD STEPS UNTIL REVIVAL"));
        status.appendChild(element("p", "xan-help-text",
            battleActive
                ? "Dog recovers 25% of maximum HP on each Dog turn. At 50% HP he immediately awakens and uses Swipe."
                : "Dog recovers 1 HP per successful world movement step. At 50% HP he revives without an automatic action."));
        panel.appendChild(status);
    }
    renderDogTransfer(panel);
}

function submitDogTransfer(confirmation) {
    const pending = state.pendingDogTransfer;
    if (!pending || !pending.conditionId) return;
    const item = getInventoryItems().find(entry =>
        entry.inventoryIndex === pending.inventoryIndex && entry.category === "SPELLBOOK");
    if (!item || state.data.player?.class !== "dosa" ||
        !(Number(state.data.dog?.form) >= 5) || state.data.dog?.present !== true) {
        state.pendingDogTransfer = null;
        renderPanel();
        return;
    }
    const replacing = Boolean(state.data.dog?.spellbookConditionSlot);
    if (replacing && confirmation === undefined) {
        renderPanel();
        return;
    }
    const suffix = confirmation === true ? ".yes" : confirmation === false ? ".no" : "";
    const command = "inventory.transferSpellbook." + pending.inventoryIndex + "." +
        pending.conditionId + suffix;
    state.pendingDogTransfer = null;
    emitCommand(command);
}

function beginDogTransfer(inventoryIndex) {
    const dog = state.data.dog || {};
    if (state.data.player?.class !== "dosa" || dog.present !== true || !(Number(dog.form) >= 5)) return;
    const item = getInventoryItems().find(entry =>
        entry.inventoryIndex === inventoryIndex && entry.category === "SPELLBOOK");
    const book = item ? getSpellbook(item.spellbookId) : null;
    const options = (book?.conditions || []).map(conditionId => {
        const condition = getSkillRules(conditionId);
        return condition ? { id: conditionId, name: condition.name } : null;
    }).filter(Boolean);
    if (!item || options.length === 0) return;
    state.pendingDogTransfer = {
        inventoryIndex,
        spellbookName: item.name,
        options,
        conditionId: options.length === 1 ? options[0].id : null
    };
    if (options.length === 1 && !dog.spellbookConditionSlot) {
        submitDogTransfer();
        return;
    }
    renderPanel();
}

function renderDogTransfer(panel) {
    const dog = state.data.dog || {};
    const form = Number(dog.form) || 1;
    const unlocked = form >= 5 && dog.present === true;
    const section = makeSection("TRANSFER // THE KEENEST HERALD");
    section.appendChild(element("div",
        "xan-transfer-capability" + (unlocked ? "" : " is-locked"),
        unlocked ? "TRANSFER // AVAILABLE" :
            form < 5 ? "TRANSFER // LOCKED · UNLOCKS AT FORM 5" : "TRANSFER // DOG MUST BE PRESENT"));

    const equipped = dog.spellbookConditionSlot;
    const slot = element("div", "xan-transfer-slot" + (!unlocked ? " is-locked" : equipped ? " is-filled" : ""));
    if (unlocked) slot.dataset.transferSlot = "dog";
    slot.appendChild(element("span", "", "SPELLBOOK CONDITION SLOT"));
    slot.appendChild(element("strong", "", equipped?.name
        ? equipped.name + " · " + (equipped.spellbookName || "SPELLBOOK")
        : unlocked ? "DROP SPELLBOOK HERE" : "LOCKED"));
    slot.appendChild(element("span", "", unlocked
        ? equipped ? "DROP ANOTHER SPELLBOOK TO REPLACE" : "DRAG A PHYSICAL SPELLBOOK FROM INVENTORY"
        : "FORM 5 REQUIRED"));
    section.appendChild(slot);

    const pending = state.pendingDogTransfer;
    if (pending) {
        const item = getInventoryItems().find(entry =>
            entry.inventoryIndex === pending.inventoryIndex && entry.category === "SPELLBOOK");
        if (!item || !unlocked) {
            state.pendingDogTransfer = null;
        } else {
            const prompt = element("section", "xan-transfer-prompt");
            prompt.appendChild(element("div", "xan-transfer-prompt-title",
                pending.conditionId ? "CONFIRM SPELLBOOK TRANSFER" : "SELECT ONE CONDITION"));
            prompt.appendChild(element("div", "", pending.spellbookName));
            if (!pending.conditionId) {
                for (const option of pending.options) {
                    const choice = makeCommand(option.name.toUpperCase(), "");
                    choice.dataset.transferCondition = option.id;
                    prompt.appendChild(choice);
                }
            } else if (equipped) {
                prompt.appendChild(element("div", "",
                    "Replace " + equipped.name + " with " +
                    pending.options.find(option => option.id === pending.conditionId)?.name + "?"));
                const actions = element("div", "xan-command-grid");
                const yes = makeCommand("YES", "");
                yes.dataset.transferConfirm = "yes";
                const no = makeCommand("NO", "");
                no.dataset.transferConfirm = "no";
                actions.appendChild(yes);
                actions.appendChild(no);
                prompt.appendChild(actions);
            } else {
                prompt.appendChild(element("div", "",
                    "Equip " + pending.options.find(option => option.id === pending.conditionId)?.name + " to Dog?"));
                const equip = makeCommand("EQUIP", "");
                equip.dataset.transferConfirm = "yes";
                prompt.appendChild(equip);
            }
            section.appendChild(prompt);
        }
    }
    panel.appendChild(section);
}

function renderOccult(panel) {
    const section = makeSection("OCCULTISM");
    const commands = element("div", "xan-command-grid");
    commands.appendChild(makeCommand("EMBALM", "occult.embalm"));
        section.appendChild(commands);
    panel.appendChild(section);
}

function renderPurification(panel) {
    const section = makeSection("PURIFICATION");
    const commands = element("div", "xan-command-grid");

    commands.appendChild(makeCommand("PURIFY", "purification.purify"));
    commands.appendChild(makeCommand("OSMOSE", "purification.osmose"));
    section.appendChild(element("p", "xan-help-text", "CALL: select a Charm in Inventory to summon its Yōma."));

    section.appendChild(commands);
    panel.appendChild(section);
}

/* =========================================================
   MERCHANT STOREFRONT
   ========================================================= */

function getMerchantProducts() {
    const supplied = state.data.merchant?.inventory;

    if (!Array.isArray(supplied) || supplied.length === 0) {
        return MERCHANT_CATALOG;
    }

    const overrides = new Map(
        supplied
            .filter(item => item && item.id)
            .map(item => [item.id, item])
    );

    return MERCHANT_CATALOG.map(product => ({
        ...product,
        ...(overrides.get(product.id) || {})
    }));
}

function getMerchantPayment(product) {
    if (product.resource === "GOLD") {
        if (Number.isFinite(product.price)) {
            return `${product.price} G`;
        }

        return "Gold price TBD";
    }

    if (product.resource === "TAROT") {
        if (Number.isFinite(product.tarotCost)) {
            const tarotType = String(product.tarotType || "TAROT").toUpperCase();
            return `${product.tarotCost} ${tarotType}`;
        }

        return "Tarot cost TBD";
    }

    return "Payment TBD";
}

function getMerchantTarotCount(category) {
    const inventory = Array.isArray(state.data?.inventory) ? state.data.inventory : [];
    return inventory.reduce((total, item) => {
        const itemCategory = String(item?.category || item?.type || item?.itemType || "").toUpperCase();
        if (itemCategory !== category) return total;
        const quantity = Number.isInteger(item.quantity) ? item.quantity :
            Number.isInteger(item.count) ? item.count : 1;
        return total + Math.max(0, quantity);
    }, 0);
}

function createProductCard(product) {
    const card = element("article", "xan-product");

    const art = element(
        "div",
        `xan-product-art ${product.category === "CHARM" ? "charm" : ""}`
    );
    art.appendChild(createIconNode(
        product.iconSrc || product.src || "",
        getCategoryGlyph(product.category),
        "xan-product-icon",
        product.category
    ));

    const body = element("div", "xan-product-body");

    body.appendChild(element(
        "div",
        "xan-product-type",
        product.category === "CHARM" ? "CHARM" : "SPELLBOOK"
    ));

    body.appendChild(element("h3", "xan-product-name", product.name));
    if ((product.category === "SPELLBOOK" || product.category === "CHARM") && product.rarity) {
        body.appendChild(element(
            "div",
            "xan-product-rarity",
            `RARITY: ${product.rarity}`
        ));
    }
    if (product.category === "CHARM") {
        const durability = Number.isInteger(product.battlesToBreak)
            ? `BREAKS AFTER ${product.battlesToBreak} SUMMONED BATTLES`
            : product.rarity === "Master" ? "DOES NOT BREAK" : "";
        if (durability) body.appendChild(element("div", "xan-product-rarity", durability));
    }
    body.appendChild(element(
        "div",
        "xan-product-description",
        product.description
    ));

    const details = element("ul", "xan-product-details");

    for (const description of product.contents || []) {
        details.appendChild(element("li", "", description));
    }

    body.appendChild(details);

    const payment = element("div", "xan-product-payment");
    payment.appendChild(element("span", "", "PAYMENT"));
    payment.appendChild(element(
        "strong",
        "",
        getMerchantPayment(product)
    ));

    body.appendChild(payment);

    if (
        product.category === "SPELLBOOK" &&
        product.resource === "GOLD" &&
        Number.isFinite(product.price)
    ) {
        const canAfford = state.data.player.gold >= product.price;
        const button = makeCommand("PURCHASE", "merchant.buy." + product.id, !canAfford);
        if (!canAfford) button.title = "Not enough Gold.";
        body.appendChild(button);
    } else if (
        product.category === "CHARM" &&
        product.resource === "TAROT" &&
        ["TAROT", "LUCKY TAROT"].includes(String(product.tarotType || "").toUpperCase()) &&
        Number.isInteger(product.tarotCost) && product.tarotCost > 0
    ) {
        const tarotType = String(product.tarotType).toUpperCase();
        const canAfford = getMerchantTarotCount(tarotType) >= product.tarotCost;
        const button = makeCommand("PURCHASE", "merchant.buy." + product.id, !canAfford);
        if (!canAfford) button.title = "Requires " + product.tarotCost + " " + tarotType + ".";
        body.appendChild(button);
    } else {
        const button = element("button", "xan-product-buy", "COMING SOON");
        button.type = "button";
        button.disabled = true;
        button.title = "This product's purchase rules are not configured.";
        body.appendChild(button);
    }

    card.appendChild(art);
    card.appendChild(body);

    return card;
}

function renderObeliskShop(panel) {
    const shop = element("div", "xan-shop");
    const banner = element("section", "xan-shop-banner");
    banner.appendChild(element("div", "xan-shop-kicker", "OBELISK // SILENT EXCHANGE"));
    banner.appendChild(element("h3", "xan-shop-heading", "The Obelisk"));
    banner.appendChild(element("div", "xan-shop-subtitle", "A glowing stone rests beside an altar of bone and wire. The altar answers with four transactions."));
    shop.appendChild(banner);
    const balance = element("div", "xan-shop-balance");
    balance.appendChild(element("span", "", "AVAILABLE FUNDS"));
    balance.appendChild(element("strong", "", String(state.data.player?.gold || 0) + " G"));
    shop.appendChild(balance);

    const tabs = element("div", "xan-shop-categories");
    for (const [label, mode] of [["CRAFT", "craft"], ["FUSE", "fuse"], ["DISTILL", "distill"], ["TRANSMOG", "transmog"]]) {
        const button = makeCommand(label, "talk.obelisk.tab." + mode);
        button.classList.add("xan-shop-category");
        if ((state.talkEncounter?.obeliskMode || "craft") === mode) button.classList.add("active");
        tabs.appendChild(button);
    }
    shop.appendChild(tabs);

    if (state.talkEncounter?.obeliskMode === "craft") {
        const section = makeSection("CRAFT // 500 G");
        section.appendChild(element("p", "xan-help-text", "Create one Tarot using the Obelisk's existing crafting transaction."));
        section.appendChild(makeCommand("CRAFT TAROT // 500 G", "talk.obelisk.craft", Number(state.data.player?.gold) < 500));
        shop.appendChild(section);
    } else if (state.talkEncounter?.obeliskMode === "fuse") {
        const section = makeSection("FUSE // 1,100 G");
        section.appendChild(element("p", "xan-help-text", "Fuse through the Obelisk's existing Tarot fusion transaction."));
        section.appendChild(makeCommand("FUSE TAROT // 1,100 G", "talk.obelisk.fuse", Number(state.data.player?.gold) < 1100));
        shop.appendChild(section);
    } else if (state.talkEncounter?.obeliskMode === "distill") {
        const section = makeSection("DISTILL // TAROT TO HEALING MIST");
        section.appendChild(element("p", "xan-help-text", "Consume one Tarot or Lucky Tarot. Restore up to 4 HP and 4 MP."));
        const items = getInventoryItems().filter(item => ["TAROT", "LUCKY TAROT"].includes(item.category));
        if (!items.length) section.appendChild(element("p", "xan-shop-empty", "No Tarot is available to distill."));
        for (const item of items) {
            section.appendChild(makeCommand(
                "DISTILL " + item.name + " // " + String(item.skill || "UNKNOWN").replace(/_/g, " ").toUpperCase(),
                "talk.obelisk.distill." + item.inventoryIndex
            ));
        }
        shop.appendChild(section);
    } else if (state.talkEncounter?.obeliskMode === "transmog") {
        const section = makeSection("TRANSMOG // SPELLBOOK + TAROT");
        section.appendChild(element("p", "xan-help-text", "Consume one physical Spellbook and one Tarot. Low Chance (20%) for an Accessory; Medium Chance (40%) for a Spellbook. Failure closes the shop and relocates the Obelisk."));
        const books = getInventoryItems().filter(item => item.category === "SPELLBOOK");
        const tarots = getInventoryItems().filter(item => ["TAROT", "LUCKY TAROT"].includes(item.category));
        if (!books.length || !tarots.length) section.appendChild(element("p", "xan-shop-empty", "Transmog requires one Spellbook and one Tarot in Inventory."));
        for (const book of books) {
            for (const tarot of tarots) {
                section.appendChild(makeCommand(
                    book.name + " + " + tarot.name + " // TRANSMOG",
                    "talk.obelisk.transmog." + book.inventoryIndex + "." + tarot.inventoryIndex
                ));
            }
        }
        shop.appendChild(section);
    }
    shop.appendChild(makeCommand("RETURN TO TALK", "talk.obelisk.back"));
    panel.appendChild(shop);
}

function renderOldHagShop(panel) {
    const shop = element("div", "xan-shop");
    const banner = element("section", "xan-shop-banner");
    banner.appendChild(element("div", "xan-shop-kicker", "OLD HAG // ACCESSORY TRADE"));
    banner.appendChild(element("h3", "xan-shop-heading", "Accessories"));
    banner.appendChild(element("div", "xan-shop-subtitle", "Each accessory costs 500 Gold. Its STAT is randomly assigned when purchased."));
    shop.appendChild(banner);
    const balance = element("div", "xan-shop-balance");
    balance.appendChild(element("span", "", "AVAILABLE FUNDS"));
    balance.appendChild(element("strong", "", `${state.data.player.gold} G`));
    shop.appendChild(balance);
    const products = [
        ["head_face", "Gold Mask", "+4 base STAT"], ["ring", "Gold Ring", "+1 base STAT"],
        ["earring", "Gold Earring", "+2 base STAT"], ["brooch", "Gold Brooch", "+2 base STAT · +1 MAX HP"],
        ["amulet", "Gold Amulet", "+3 base STAT · +1 MAX MP or MAX HP"]
    ];
    const grid = element("div", "xan-shop-grid");
    for (const [slot, name, effect] of products) {
        const card = element("article", "xan-product");
        const art = element("div", "xan-product-art");
        art.appendChild(createIconNode("", getCategoryGlyph("ACCESSORY"), "xan-product-icon", "ACCESSORY"));
        const body = element("div", "xan-product-body");
        body.appendChild(element("div", "xan-product-type", "ACCESSORY"));
        body.appendChild(element("h3", "xan-product-name", name));
        body.appendChild(element("div", "xan-product-description", effect + " before rarity bonus."));
        const payment = element("div", "xan-product-payment");
        payment.appendChild(element("span", "", "PRICE"));
        payment.appendChild(element("strong", "", "500 G"));
        body.appendChild(payment);
        body.appendChild(makeCommand("PURCHASE", "accessory.buy." + slot, state.data.player.gold < 500));
        card.appendChild(art);
        card.appendChild(body);
        grid.appendChild(card);
    }
    shop.appendChild(grid);
    shop.appendChild(makeCommand("RETURN TO TALK", "talk.shopBack"));
    panel.appendChild(shop);
}

function renderMerchant(panel) {
    if (state.talkEncounter?.active && state.talkEncounter.shopMode && state.talkEncounter.talkerId === "obelisk") {
        renderObeliskShop(panel);
        return;
    }
    if (state.talkEncounter?.active && state.talkEncounter.shopMode && state.talkEncounter.talkerId === "yamauba") {
        renderOldHagShop(panel);
        return;
    }
    const shop = element("div", "xan-shop");

    const banner = element("section", "xan-shop-banner");
    banner.appendChild(element("div", "xan-shop-kicker", "XANADU EXCHANGE"));
    banner.appendChild(element("h3", "xan-shop-heading", "Merchant"));
    banner.appendChild(element(
        "div",
        "xan-shop-subtitle",
        "Rare texts, occult instruments, and unusual companions."
    ));
    shop.appendChild(banner);

    const balance = element("div", "xan-shop-balance");
    balance.appendChild(element("span", "", "AVAILABLE FUNDS"));
    balance.appendChild(element(
        "strong",
        "",
        `${state.data.player.gold} G`
    ));
    shop.appendChild(balance);

    const search = element("input", "xan-shop-search");
    search.type = "search";
    search.placeholder = "Search the shop...";
    search.setAttribute("aria-label", "Search merchant inventory");
    search.value = state.merchantSearch;
    search.dataset.merchantSearch = "true";
    shop.appendChild(search);

    const categories = element("div", "xan-shop-categories");

    for (const category of ["ALL", "SPELLBOOKS", "CHARMS"]) {
        const button = element(
            "button",
            `xan-shop-category ${state.merchantCategory === category ? "active" : ""}`,
            category
        );

        button.type = "button";
        button.dataset.merchantCategory = category;
        const iconCategory = category === "SPELLBOOKS" ? "SPELLBOOK" :
            category === "CHARMS" ? "CHARM" : "ALL";
        addCategoryIcon(
            button,
            iconCategory,
            state.data.merchantCategoryIcons?.[category] || ""
        );
        categories.appendChild(button);
    }

    shop.appendChild(categories);

    const products = getMerchantProducts();
    const normalizedSearch = state.merchantSearch.trim().toLowerCase();

    const filtered = products.filter(product => {
        const categoryMatches =
            state.merchantCategory === "ALL" ||
            (state.merchantCategory === "SPELLBOOKS" &&
                product.category === "SPELLBOOK") ||
            (state.merchantCategory === "CHARMS" &&
                product.category === "CHARM");

        const searchable = [
            product.name,
            product.description,
            ...(product.contents || [])
        ].join(" ").toLowerCase();

        return categoryMatches && searchable.includes(normalizedSearch);
    });

    const results = element("div", "xan-shop-results");
    results.appendChild(element("span", "", "CATALOG"));
    results.appendChild(element(
        "span",
        "",
        `${filtered.length} ITEMS`
    ));
    shop.appendChild(results);

    const grid = element("div", "xan-shop-grid");

    if (filtered.length === 0) {
        grid.appendChild(element(
            "div",
            "xan-shop-empty",
            "No matching merchandise."
        ));
    } else {
        for (const product of filtered) {
            grid.appendChild(createProductCard(product));
        }
    }

    shop.appendChild(grid);

    const note = element(
        "div",
        "xan-shop-note",
        "Spellbooks use session-assigned Gold prices. Yōma Charms use session-assigned rarity and are acquired with regular or Lucky Tarots."
    );

    const hideItems = getInventoryItems().filter(item => item.category === "HIDE");
    if (hideItems.length > 0) {
        const sellSection = makeSection("SELL MATERIALS");
        const sellRow = element("div", "xan-ability-row");
        for (const hide of hideItems) {
            sellRow.appendChild(makeCommand("SELL HIDE // 10 G EACH · ×" + hide.quantity, "merchant.sellHide." + hide.inventoryIndex));
        }
        sellSection.appendChild(sellRow);
        shop.appendChild(sellSection);
    }

    shop.appendChild(note);
    panel.appendChild(shop);
}

/* =========================================================
   SESSION
   ========================================================= */

function renderSession(panel) {
    const session = state.data.session;
    const section = makeSection("SESSION RECORD");
    const stats = element("div", "xan-stats-grid");

    stats.appendChild(makeStat("STEPS", session.steps));
    stats.appendChild(makeStat("ENEMIES KILLED", session.enemiesKilled));
    stats.appendChild(makeStat("SKILLS USED", session.skillsUsed));
    stats.appendChild(makeStat("SPELLS LEARNED", session.spellsLearned));
    stats.appendChild(makeStat("SPELLS CAST", session.spellsCast));
    stats.appendChild(makeStat("CHESTS OPENED", session.chestsOpened));

    section.appendChild(stats);
    panel.appendChild(section);
}

/* =========================================================
   PANEL RENDERING
   ========================================================= */

function isFusionBattleActive() {
    return state.battle?.getState?.()?.phase === "active";
}

function renderFuseTarots(panel, compact = false) {
    if (isFusionBattleActive()) {
        panel.appendChild(element("p", "xan-help-text", "Fuse Tarots is available outside battle only."));
        return;
    }
    if (compact) {
        panel.appendChild(element("p", "xan-help-text", "Drag two different regular Tarots from Inventory into the slots. Each Tarot must contain one stored skill."));
    } else {
        const intro = makeSection("TWO REGULAR TAROTS");
        intro.appendChild(element("p", "xan-help-text", "Drag a regular Tarot from Inventory into each slot. Each Tarot must contain one stored skill."));
        panel.appendChild(intro);
    }
    const items = getInventoryItems();
    state.fuseTarotSlots = state.fuseTarotSlots.map(index =>
        index !== null && items.some(item => item.inventoryIndex === index && item.category === "TAROT") ? index : null
    );
    const slots = element("div", "xan-fusion-slots");
    state.fuseTarotSlots.forEach((index, slotIndex) => {
        const item = index === null ? null : items.find(candidate => candidate.inventoryIndex === index);
        const slot = element("div", "xan-fusion-slot" + (item ? " is-filled" : ""));
        slot.dataset.fuseSlot = String(slotIndex);
        slot.appendChild(element("span", "", "FUSION SLOT " + (slotIndex + 1)));
        slot.appendChild(element("strong", "xan-fusion-slot-name", item ? item.name : "DROP TAROT HERE"));
        if (item) slot.appendChild(element("span", "", item.skill));
        slots.appendChild(slot);
    });
    panel.appendChild(slots);
    const first = state.fuseTarotSlots[0] === null ? null : items.find(item => item.inventoryIndex === state.fuseTarotSlots[0]);
    const second = state.fuseTarotSlots[1] === null ? null : items.find(item => item.inventoryIndex === state.fuseTarotSlots[1]);
    const preview = element("section", "xan-fusion-preview");
    preview.appendChild(element("strong", "", "RESULT PREVIEW // LUCKY TAROT"));
    if (first && second && first.inventoryIndex !== second.inventoryIndex && first.skill && second.skill) {
        preview.appendChild(element("div", "", "50% · " + first.skill));
        preview.appendChild(element("div", "", "50% · " + second.skill));
        preview.appendChild(element("div", "", "Both inputs are consumed. One of these skills is retained."));
    } else {
        preview.appendChild(element("div", "", "Fill both slots with different regular Tarots to preview the possible result."));
    }
    panel.appendChild(preview);
    const actions = element("div", "xan-command-grid");
    actions.appendChild(makeCommand("FUSE", "inventory.fuseTarots.submit", !(first && second && first.inventoryIndex !== second.inventoryIndex && first.skill && second.skill)));
    actions.appendChild(makeCommand("CLEAR SLOTS", "inventory.fuseTarots.clear", state.fuseTarotSlots.every(value => value === null)));
    panel.appendChild(actions);
    if (!compact) {
        const inventory = makeSection("AVAILABLE TAROTS");
        const available = items.filter(item => item.category === "TAROT" && typeof item.skill === "string" && item.skill.trim());
        inventory.appendChild(makeList(available.map(item => ({name:item.name,description:item.skill})), "No regular Tarots with stored skills are available."));
        inventory.appendChild(element("p", "xan-help-text", "Open Inventory and drag any listed regular Tarot into a slot."));
        panel.appendChild(inventory);
    } else {
        const close = element("div", "xan-command-grid");
        close.appendChild(makeCommand("CLOSE FUSE TAROTS", "inventory.toggleFuseTarots"));
        panel.appendChild(close);
    }
}

function renderOptions(panel) {
    const options = [
        ["MENU", "RETURN TO MAIN MENU"],
        ["AUDIO", "AUDIO"],
        ["VISUAL", "VISUAL"],
        ["CONTROLS", "CONTROLS"],
        ["RESET", "RESET RUN"]
    ];
    const activeTab = options.some(([id]) => id === state.optionsSubmenu)
        ? state.optionsSubmenu
        : "MENU";
    state.optionsSubmenu = activeTab;

    const tabs = element("nav", "xan-options-tabs");
    tabs.setAttribute("aria-label", "Options categories");
    for (const [id, label] of options) {
        const tab = element(
            "button",
            "xan-options-tab" + (activeTab === id ? " is-selected" : ""),
            label
        );
        tab.type = "button";
        tab.dataset.optionsTab = id;
        tab.setAttribute("aria-pressed", String(activeTab === id));
        tabs.appendChild(tab);
    }
    panel.appendChild(tabs);

    const content = element("section", "xan-options-content");
    content.dataset.role = "options-content";
    const title = options.find(([id]) => id === activeTab)?.[1] || "OPTIONS";
    content.appendChild(element("h3", "xan-section-title", title));

    if (activeTab === "AUDIO") {
        const audio = window.XANADU_AUDIO_AUTHORITY;
        const status = audio?.getStatus?.() || null;
        if (!audio) {
            content.appendChild(element("p", "xan-audio-unavailable", "AUDIO AUTHORITY UNAVAILABLE. GAMEPLAY WILL CONTINUE WITHOUT AUDIO."));
        } else {
            const controls = element("div", "xan-audio-controls");
            for (const [bus, label] of [["master", "MASTER"], ["battle", "BATTLE"], ["world", "WORLD"], ["sfx", "SFX"]]) {
                const row = element("label", "xan-audio-row");
                row.appendChild(element("span", "", label));
                const slider = element("input", "");
                slider.type = "range";
                slider.min = "0";
                slider.max = "100";
                slider.step = "1";
                slider.value = String(Math.round((status?.volumes?.[bus] ?? ({master:1,battle:0.7,world:0.7,sfx:0.8})[bus]) * 100));
                slider.dataset.audioVolume = bus;
                slider.setAttribute("aria-label", label + " volume");
                row.appendChild(slider);
                const value = element("output", "xan-audio-value", slider.value + "%");
                value.dataset.audioVolumeValue = bus;
                row.appendChild(value);
                controls.appendChild(row);
            }
            const mute = element("button", "xan-audio-mute", status?.muted ? "MUTED" : "MUTE");
            mute.type = "button";
            mute.dataset.audioMute = "true";
            mute.setAttribute("aria-pressed", String(Boolean(status?.muted)));
            controls.appendChild(mute);
            content.appendChild(controls);
        }
    } else if (activeTab === "VISUAL") {
        content.appendChild(element("p", "xan-help-text", "TBD"));
    } else if (activeTab === "CONTROLS") {
        const rows = [
            ["W / ↑", "Move forward one tile"],
            ["S / ↓", "Turn 180°"],
            ["A / ←", "Turn left 90°"],
            ["D / →", "Turn right 90°"],
            ["Mouse drag on Eye", "Free-look camera control"],
            ["Release Eye", "Return camera to Player-forward view"]
        ];
        const list = element("div", "xan-list");
        for (const pair of rows) {
            const row = element("div", "xan-list-item");
            row.appendChild(element("strong", "xan-item-name", pair[0]));
            row.appendChild(element("span", "xan-item-description", pair[1]));
            list.appendChild(row);
        }
        content.appendChild(list);
        content.appendChild(element(
            "p",
            "xan-help-text",
            "Movement is tile-based. S turns around rather than moving backward. Turning while stationary is immediate. Movement and turning are locked during movement interpolation, active combat, and while the Eye is held or returning. The Eye changes camera orientation only; it does not change Player position or movement facing."
        ));
    } else if (activeTab === "MENU" || activeTab === "RESET") {
        content.appendChild(element(
            "p",
            "xan-help-text",
            activeTab === "RESET"
                ? "Reset this instance to its beginning? All run data and progress will be restored to their starting state."
                : "Leave this run and return to the Main Menu? The current session will be reset."
        ));
        const actions = element("div", "xan-command-grid");
        const yes = makeCommand("YES", "");
        yes.dataset.optionsConfirm = "YES";
        const no = makeCommand("NO", "");
        no.dataset.optionsConfirm = "NO";
        actions.append(yes, no);
        content.appendChild(actions);
    }
    panel.appendChild(content);
}

function renderPanelContent(panel, panelName) {
    clear(panel);
    panel.appendChild(element(
        "h2",
        "xan-panel-title",
        panelName === "BAG" ? "INVENTORY" :
            panelName === "EQUIPMENT" ? "EQUIPMENT" :
            panelName === "SESSION" ? "SESSION STATUS" :
            panelName === "ABILITIES" ? (String(state.data.player?.class || "").toLowerCase() === "brawler" ? "PLAYER ABILITIES" : (getPlayerDisciplineTabs(state.data.player?.class)[0]?.label || "DISCIPLINES")) :
            panelName === "HOUND" ? "HOUND" :
            panelName === "DOG" ? "DOG'S DISCIPLINE" : (getDisciplineTab(panelName)?.label || panelName)
    ));

    switch (panelName) {
        case "STATUS": renderStatusService(panel); break;
        case "BAG": renderBag(panel); break;
        case "EQUIPMENT": renderEquipment(panel); break;
        case "ABILITIES": renderAbilities(panel); break;
        case "DOG": renderDog(panel); break;
        case "HOUND": renderHoundStatus(panel); break;
        case "OCCULT": renderOccult(panel); break;
        case "PURIFICATION": renderPurification(panel); break;
         case "MERCHANT": renderMerchant(panel); break;
        case "SESSION": renderSession(panel); break;
        case "OPTIONS": renderOptions(panel); break;
        default:
            if (isPlayerDisciplinePanel(panelName)) { renderDisciplineTab(panel, panelName); break; }
            panel.appendChild(element("div", "xan-service-placeholder",
                "OPTIONS // CONFIGURATION PANEL NOT YET AVAILABLE"));
            break;
    }
}

function closeServiceTray() {
    if (!state.serviceTrayOpen) return false;
    state.serviceTrayOpen = false;
    if (state.root) renderPanel();
    return true;
}

function handleServiceTrayDocumentClick(event) {
    if (!state.serviceTrayOpen || !(event.target instanceof Element)) return;
    if (event.target.closest(".xan-header, .xan-service-pane, [data-service-gear], [data-audio-toggle]")) return;
    closeServiceTray();
}

function handleServiceTrayMovementKey(event) {
    if (!state.serviceTrayOpen || state.menuActive || event.defaultPrevented || event.repeat) return;
    const target = event.target;
    if (target instanceof Element && target.closest("input, textarea, select, [contenteditable='true']")) return;
    if (["KeyW", "KeyA", "KeyS", "KeyD", "ArrowUp", "ArrowLeft", "ArrowDown", "ArrowRight"].includes(event.code)) {
        closeServiceTray();
    }
}

function renderServicePane() {
    const pane = state.root.querySelector('[data-role="service-pane"]');
    const content = state.root.querySelector('[data-role="service-content"]');
    const title = state.root.querySelector('[data-role="service-title"]');
    if (!pane || !content || !title) return;

    if (!state.activeService) {
        pane.hidden = true;
        clear(content);
    } else {
        pane.hidden = false;
        title.textContent = SERVICE_PANEL_LABELS[state.activeService] || state.activeService;
        renderPanelContent(content, state.activeService);
    }

    const header = state.root.querySelector(".xan-header");
    const gear = state.root.querySelector("[data-service-gear]");
    if (header) header.hidden = !state.serviceTrayOpen;
    if (gear) {
        gear.setAttribute("aria-expanded", String(state.serviceTrayOpen));
        gear.setAttribute("aria-label", state.serviceTrayOpen ? "Close service panel" : "Open service panel");
    }
    const audioGlyph = state.root.querySelector("[data-audio-toggle]");
    if (audioGlyph) {
        audioGlyph.setAttribute("aria-expanded", String(
            state.serviceTrayOpen && state.activeService === "OPTIONS" && state.optionsSubmenu === "AUDIO"
        ));
    }

    for (const button of state.root.querySelectorAll("[data-service]")) {
        const active = button.dataset.service === state.activeService;
        button.classList.toggle("active", active);
        button.setAttribute("aria-expanded", String(active));
    }
}

function renderPanel() {
    if (!state.root || !state.data) return;
    const classId = String(state.data.player?.class || "").toLowerCase();
    if (classId !== "dosa") {
        state.pendingDogTransfer = null;
    }
    if (state.activePanel === "FUSE TAROTS") {
        state.activePanel = "ABILITIES";
        state.fuseTarotsOpen = true;
    }
    const tabs = getPlayerDisciplineTabs(classId);
    const allowed = new Set([...tabs.map(tab => tab.panel),
        ...(classId === "dosa" ? ["DOG"] : []),
        ...(classId === "hunter" ? ["HOUND"] : [])]);
    if (!allowed.has(state.activePanel)) state.activePanel = tabs[0]?.panel || "ABILITIES";
    const nav = state.root.querySelector('[data-role="navigation"]');
    if (nav) {
        nav.querySelectorAll("[data-discipline-tab]").forEach(button => button.remove());
        for (const tab of tabs.slice(1)) {
            const button = element("button", "", tab.label);
            button.type = "button";
            button.dataset.panel = tab.panel;
            button.dataset.disciplineTab = "true";
            nav.appendChild(button);
        }
        let dog = nav.querySelector('[data-panel="DOG"]');
        if (classId === "dosa" && !dog) {
            dog = element("button", "", "DOG'S DISCIPLINE");
            dog.type = "button"; dog.dataset.panel = "DOG"; nav.appendChild(dog);
        } else if (classId !== "dosa") dog?.remove();
        let hound = nav.querySelector('[data-panel="HOUND"]');
        if (classId === "hunter" && !hound) {
            hound = element("button", "", "HOUND STATUS");
            hound.type = "button"; hound.dataset.panel = "HOUND"; nav.appendChild(hound);
        } else if (classId !== "hunter") hound?.remove();
    }
    closeProductContext();
    const panel = state.root.querySelector('[data-role="panel"]');
    renderPanelContent(panel, state.activePanel);
    renderServicePane();
    for (const button of state.root.querySelectorAll("[data-panel]")) {
        button.classList.toggle("active", button.dataset.panel === state.activePanel);
        if (button.dataset.panel === "ABILITIES") button.textContent = tabs[0]?.label || "DISCIPLINES";
        if (button.dataset.panel === "DOG") button.textContent = "DOG'S DISCIPLINE";
    }
}

/* =========================================================
   EVENT LOG
   ========================================================= */

function escapeLogText(value) { return String(value ?? ""); }
function appendRuntimeText(container, text, references) {
    const source = escapeLogText(text);
    const refs = Array.isArray(references) ? references : [];
    let cursor = 0;
    for (const reference of refs) {
        const id = typeof reference === "string" ? reference : reference?.id;
        const label = typeof reference === "object" ? reference.label : null;
        const world = state.world;
        const resolved = id && world?.getObjectReference?.(id);
        const name = resolved?.label || label || id;
        if (!id || !resolved || !name) continue;
        const position = source.indexOf(name, cursor);
        if (position < 0) continue;
        container.appendChild(document.createTextNode(source.slice(cursor, position)));
        const link = element("button", "xan-world-link", name);
        link.type = "button";
        link.dataset.worldObjectReference = id;
        link.title = "Highlight " + name + " in the world";
        container.appendChild(link);
        cursor = position + name.length;
    }
    container.appendChild(document.createTextNode(source.slice(cursor)));
}
function formatRuntimeEvent(event) {
    const result = event?.result || {};
    const parts = [String(event?.eventType || "Interaction").replace(/[._]/g, " ")];
    const details = Object.entries(result)
        .filter(([key, value]) => !["worldReferences", "talkerInstanceId", "targetId", "doorId", "target"].includes(key) && value !== null && value !== undefined)
        .map(([key, value]) => key.replace(/[A-Z]/g, " $&").replace(/_/g, " ") + ": " +
            (typeof value === "object" ? JSON.stringify(value) : value));
    if (details.length) parts.push(details.join(" · "));
    const references = Array.isArray(result.worldReferences) ? result.worldReferences : [];
    if (references.length) parts.push(references.map(reference => reference?.label || reference?.id).filter(Boolean).join(", "));
    return parts.join(" — ");
}


function diagnosticsZipCrc32(bytes) {
 let crc=0xffffffff; for(const byte of bytes){crc^=byte;for(let bit=0;bit<8;bit++)crc=(crc>>>1)^(0xedb88320&-(crc&1));} return (crc^0xffffffff)>>>0;
}
function diagnosticsZip(files) {
 const encoder=new TextEncoder(),local=[],central=[];let offset=0;
 const u16=v=>[v&255,(v>>>8)&255],u32=v=>[v&255,(v>>>8)&255,(v>>>16)&255,(v>>>24)&255];
 const now=new Date(),time=(now.getHours()<<11)|(now.getMinutes()<<5)|Math.floor(now.getSeconds()/2),date=((Math.max(1980,now.getFullYear())-1980)<<9)|((now.getMonth()+1)<<5)|now.getDate();
 for(const file of files){const name=encoder.encode(file.name),data=encoder.encode(file.content),crc=diagnosticsZipCrc32(data);
 const head=new Uint8Array([...u32(0x04034b50),...u16(20),...u16(0x0800),...u16(0),...u16(time),...u16(date),...u32(crc),...u32(data.length),...u32(data.length),...u16(name.length),...u16(0),...name]);
 local.push(head,data);central.push(new Uint8Array([...u32(0x02014b50),...u16(20),...u16(20),...u16(0x0800),...u16(0),...u16(time),...u16(date),...u32(crc),...u32(data.length),...u32(data.length),...u16(name.length),...u16(0),...u16(0),...u16(0),...u16(0),...u32(0),...u32(offset),...name]));offset+=head.length+data.length;}
 const size=central.reduce((sum,part)=>sum+part.length,0),end=new Uint8Array([...u32(0x06054b50),...u16(0),...u16(0),...u16(files.length),...u16(files.length),...u32(size),...u32(offset),...u16(0)]);
 return new Blob([...local,...central,end],{type:"application/zip"});
}
async function downloadDiagnosticLogs(){
 const runtime=window.XANADU_RUNTIME_PERSISTENCE,segments={};
 for(const key of ["Runtime_Talk","Runtime_Inspect","Runtime_Notification_Party"])segments[key]=await runtime?.getSegmentLog?.(key)||state.runtimeLogs[key]||[];
 const uiux=await window.XANADU_INTERACT_UIUX_PERSISTENCE?.getEvents?.(100)||state.uiuxLogs;
 const files=[
 {name:"gameplay-event-log.json",content:JSON.stringify(state.gameplay?.getState?.()?.log||state.data?.log||[],null,2)},
 {name:"runtime-history.json",content:JSON.stringify(segments,null,2)},
 {name:"uiux-history.json",content:JSON.stringify(uiux,null,2)},
 {name:"diagnostics.json",content:JSON.stringify({exportedAt:new Date().toISOString(),interfaceAuthority:AUTHORITY_VERSION},null,2)}];
 const url=URL.createObjectURL(diagnosticsZip(files)),link=document.createElement("a");link.href=url;link.download="xanadu-logs-"+new Date().toISOString().replace(/[:.]/g,"-")+".zip";document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function diagnosticsFrame(now){
 if(!state.diagnosticsCapture)return;state.diagnosticsFrameCount++;if(!state.diagnosticsLastSample)state.diagnosticsLastSample=now;
 const elapsed=now-state.diagnosticsLastSample;if(elapsed>=500){state.diagnosticsFps=state.diagnosticsFrameCount*1000/elapsed;state.diagnosticsFrameCount=0;state.diagnosticsLastSample=now;
 const badge=state.root?.querySelector("[data-diagnostics-live-fps]");if(badge)badge.textContent=state.diagnosticsFps.toFixed(1)+" FPS";
 const readout=state.root?.querySelector("[data-diagnostics-fps]");if(readout)readout.textContent="FPS "+state.diagnosticsFps.toFixed(1);}
 state.diagnosticsFrameHandle=requestAnimationFrame(diagnosticsFrame);
}
function setDiagnosticsCapture(enabled){
 state.diagnosticsCapture=Boolean(enabled);if(state.diagnosticsFrameHandle!==null)cancelAnimationFrame(state.diagnosticsFrameHandle);
 state.diagnosticsFrameHandle=null;state.diagnosticsFrameCount=0;state.diagnosticsLastSample=0;
 const glyph=state.root?.querySelector("[data-logbook-toggle]");let badge=state.root?.querySelector("[data-diagnostics-live-fps]");
 if(state.diagnosticsCapture){if(!badge&&glyph){badge=element("span","xan-diagnostics-fps");badge.dataset.diagnosticsLiveFps="true";glyph.insertAdjacentElement("afterend",badge);}if(badge)badge.textContent="— FPS";state.diagnosticsFrameHandle=requestAnimationFrame(diagnosticsFrame);}
 else if(badge)badge.remove();renderLogBook();
}

function renderLogBook() {
    const panel = state.root?.querySelector('[data-role="logbook"]');
    if (!panel) return;
    panel.hidden = !state.logBookOpen;
    const glyph = state.root.querySelector("[data-logbook-toggle]");
    if (glyph) glyph.setAttribute("aria-expanded", String(state.logBookOpen));
    if (!state.logBookOpen) return;
    for (const button of panel.querySelectorAll("[data-logbook-tab]")) button.classList.toggle("active", button.dataset.logbookTab === state.logBookTab);
    const subnav = panel.querySelector('[data-role="logbook-subtabs"]');
    const battleSubnav = panel.querySelector('[data-role="logbook-battle-subtabs"]');
    subnav.hidden = state.logBookTab !== "Runtime";
    battleSubnav.hidden = state.logBookTab !== "Battle";
    for (const button of panel.querySelectorAll("[data-runtime-segment]")) button.classList.toggle("active", button.dataset.runtimeSegment === state.runtimeSegment);
    for (const button of panel.querySelectorAll("[data-battle-log-tab]")) button.classList.toggle("active", button.dataset.battleLogTab === state.battleLogTab);
    const content = panel.querySelector('[data-role="logbook-content"]');
    const actions = panel.querySelector('[data-role="logbook-actions"]');
    clear(content); clear(actions);
    const entries = [];
    if (state.logBookTab === "Diagnostics") {
        const capture=element("button","",state.diagnosticsCapture?"STOP FPS CAPTURE":"CAPTURE FPS");capture.type="button";capture.dataset.diagnosticsCapture="true";actions.appendChild(capture);
        const fps=element("span","",state.diagnosticsCapture?"FPS "+state.diagnosticsFps.toFixed(1):"FPS capture idle");fps.dataset.diagnosticsFps="true";actions.appendChild(fps);
        const download=element("button","","DOWNLOAD LOGS (.ZIP)");download.type="button";download.dataset.diagnosticsDownload="true";actions.appendChild(download);
        const refresh=element("button","","REFRESH LOGS");refresh.type="button";refresh.dataset.diagnosticsRefresh="true";actions.appendChild(refresh);
        content.appendChild(element("div","xan-logbook-empty","Reinitialize cached log views from the latest persisted entries. Histories, gameplay state, World state, and running services are preserved."));
    } else if (state.logBookTab === "Runtime") {
        entries.push(...(state.runtimeLogs[state.runtimeSegment] || []).map(event => ({ kind:"runtime", event, timestamp:event.timestamp, text:formatRuntimeEvent(event), refs:event.result?.worldReferences || [] })));
    } else if (state.logBookTab === "Battle") {
        if (state.battleLogTab === "Battle") {
            entries.push(...(Array.isArray(state.data?.log) ? state.data.log : []).filter(entry => String(entry.type || "").toLowerCase() === "combat").map(entry => ({kind:"battle",timestamp:entry.time || entry.timestamp,text:entry.text || "",type:entry.type})));
        } else {
            const partyEvents = state.runtimeLogs.Runtime_Notification_Party || [];
            const isPartyEvent = event => /^(party|player|companion)[._]/i.test(String(event?.eventType || ""));
            const selectedEvents = partyEvents.filter(event => state.battleLogTab === "Party" ? isPartyEvent(event) : !isPartyEvent(event));
            entries.push(...selectedEvents.map(event => ({kind:"runtime",event,timestamp:event.timestamp,text:formatRuntimeEvent(event),refs:event.result?.worldReferences || []})));
        }
    } else if (state.logBookTab === "Map") {
        entries.push(...(Array.isArray(state.data?.log) ? state.data.log : []).filter(entry => String(entry.type || "").toLowerCase() !== "combat").map(entry => ({kind:"map",timestamp:entry.time || entry.timestamp,text:entry.text || "",type:entry.type})));
    } else if (state.logBookTab === "World") {
        const world = state.worldLogSnapshot || {};
        for (const record of world.runtimeRecords || []) entries.push({kind:"world",text:record.key + ": " + JSON.stringify(record.value),timestamp:record.value?.timestamp});
        for (const object of world.fieldObjects || []) { const reference = state.world?.getObjectReference?.(object.id); const label = reference?.label || object.label || object.kind; entries.push({kind:"world",text:"Field object — " + label + " at " + object.x + ", " + object.z,refs:reference?[{id:reference.id,label:reference.label}]:[]}); }
        if (world.mapId) entries.unshift({kind:"world",text:"Active map: " + world.mapId});
    } else {
        const uiux = window.XANADU_INTERACT_UIUX_PERSISTENCE;
        const status = uiux?.getStatus?.();
        if (status) entries.push({kind:"uiux",text:"Persistence status: " + (status.enabled ? "enabled" : "disabled") + " · " + (status.active ? "active" : "inactive")});
        for (const event of state.uiuxLogs) entries.push({kind:"uiux",timestamp:event.createdAt || event.timestamp,text:"UI/UX · " + (event.reason || event.eventId || "Presentation update") + (Array.isArray(event.source) && event.source.length ? " · " + event.source.join(", ") : "") + " — " + JSON.stringify(event.context || event.presentation || {})});
        entries.push({kind:"uiux",text:"Message presentation speed: " + state.messageSpeed.toFixed(1) + "×"});
    }
    if (!entries.length) content.appendChild(element("div","xan-logbook-empty","No records in this section."));
    for (const entry of entries) {
        const row = element("div","xan-logbook-entry");
        row.style.animationDuration = (350 / state.messageSpeed) + "ms";
        if (entry.timestamp) {
            const time = element("time","",new Date(entry.timestamp).toLocaleString());
            row.appendChild(time);
        }
        const body = element("div","", "");
        if (entry.kind === "runtime" || (entry.kind === "world" && entry.refs?.length)) appendRuntimeText(body, entry.text, entry.refs);
        else body.textContent = entry.text;
        row.appendChild(body);
        content.appendChild(row);
    }
    if ((state.logBookTab === "Battle" && state.battleLogTab === "Battle") || state.logBookTab === "Map") {
        const label = element("label");
        label.appendChild(element("span","","MESSAGE SPEED " + state.messageSpeed.toFixed(1) + "× "));
        const slider = element("input");
        slider.type = "range"; slider.min = "0.5"; slider.max = "2"; slider.step = "0.1"; slider.value = String(state.messageSpeed);
        slider.dataset.messageSpeed = "true"; slider.setAttribute("aria-label","Message presentation speed");
        label.appendChild(slider); actions.appendChild(label);
    }
    if (state.logBookTab === "UI/UX") {
        const refresh = element("button","","REFRESH UI");
        refresh.type = "button"; refresh.dataset.logbookRefresh = "true"; actions.appendChild(refresh);
        actions.appendChild(element("span","","Rebuild interface from current live authority state. Session and run are preserved."));
    }
}
function setRuntimeLogs(logs) {
    if (!logs || typeof logs !== "object") return false;
    for (const key of ["Runtime_Talk","Runtime_Inspect","Runtime_Notification_Party"]) {
        if (Array.isArray(logs[key])) state.runtimeLogs[key] = logs[key].map(entry => ({...entry}));
    }
    renderLogBook(); return true;
}
function setUiuxLogs(events) {
    state.uiuxLogs = Array.isArray(events) ? events.slice(-100).map(event => ({...event})) : [];
    renderLogBook(); return true;
}
async function loadUiuxLogs() {
    const events = await window.XANADU_INTERACT_UIUX_PERSISTENCE?.getEvents?.(100);
    setUiuxLogs(events || []);
    return state.uiuxLogs.length;
}
function setWorldLogSnapshot(snapshot) {
    state.worldLogSnapshot = snapshot && typeof snapshot === "object" ? snapshot : null;
    renderLogBook(); return true;
}
async function refreshFromAuthorities() {
    if (state.gameplay?.getState) state.data = state.gameplay.getState();
    const world = state.world || window.XANADU_RUNTIME?.getAuthority?.("world");
    if (world?.getState) state.worldLogSnapshot = world.getState();
    if (state.battle?.getState) state.pressTurnSnapshot = state.battle.getState();
    const runtime = window.XANADU_RUNTIME_PERSISTENCE;
    if (runtime?.getSegmentLog) {
        const pairs = await Promise.all(["Runtime_Talk","Runtime_Inspect","Runtime_Notification_Party"].map(async key => [key,await runtime.getSegmentLog(key)]));
        for (const [key, value] of pairs) state.runtimeLogs[key] = value;
    }
    await loadUiuxLogs().catch(error => console.warn("[XANADU] UI/UX log refresh failed.", error));
    state.minimapLastPosition = null;
    if (state.menuActive) renderMenuScreen(state.menuScreen);
    render();
    renderLogBook();
    return Object.freeze({ refreshed:true, sessionPreserved:true, runPreserved:true });
}
function renderLog() {
    if (!state.root || !state.data) return;

    const container = state.root.querySelector('[data-role="log"]');
    clear(container);

    const entries = Array.isArray(state.data.log)
        ? state.data.log.slice(-100)
        : [];

    for (const entry of entries) {
        const row = element("div", `xan-log-entry ${entry.type || "system"}`, entry.text);
        row.style.animationDuration = (350 / state.messageSpeed) + "ms";
        container.appendChild(row);
    }

    container.scrollTop = container.scrollHeight;
}

function renderCombatData() {
    const container = state.root?.querySelector('[data-role="combat-data"]');
    if (!container) return;
    clear(container);
    const target = state.combatParticipants.find(participant =>
        participant.id === state.combatDataTargetId && participant.side === "enemy" && Number(participant.vitals?.hp) > 0
    );
    if (!target) {
        container.appendChild(element("div", "xan-logbook-empty", "No enemy selected."));
        return;
    }
    container.appendChild(element("div", "xan-combat-data-name", target.name || "UNKNOWN"));
    const row = (label, value) => {
        const line = element("div", "xan-combat-data-row");
        line.append(element("span", "xan-combat-data-label", label), element("strong", "", value));
        container.appendChild(line);
    };
    const vitals = target.vitals || {};
    row("HP", (Number(vitals.hp) || 0) + " / " + (Number(vitals.maxHp) || 0));
    if (vitals.mp !== undefined || vitals.maxMp !== undefined) row("MP", (Number(vitals.mp) || 0) + " / " + (Number(vitals.maxMp) || 0));
    const afflictions = (target.conditions || []).filter(condition =>
        condition.isAilment === true || condition.ailment === true || String(condition.category || "").toLowerCase() === "ailment"
    ).map(condition => condition.displayName || condition.name || String(condition.type || "").replace(/_/g, " ")).filter(Boolean);
    row("AFFLICTION", afflictions.length ? afflictions.join(", ") : "NONE");
    const conditionTypes = (target.conditions || []).map(condition => String(condition.type || "").toLowerCase());
    const status = target.metadata?.critical === true || conditionTypes.includes("critical") ? "CRITICAL" :
        target.metadata?.weakened === true || conditionTypes.includes("weakened") ? "WEAKENED" : "NORMAL";
    row("STATUS", status);
}

function setCombatDataTarget(participantId = null) {
    const id = typeof participantId === "string" && participantId.trim() ? participantId.trim() : null;
    const target = id ? state.combatParticipants.find(participant =>
        participant.id === id && participant.side === "enemy" && Number(participant.vitals?.hp) > 0
    ) : null;
    state.combatDataTargetId = target?.id || null;
    if (state.root) renderCombatData();
    return state.combatDataTargetId;
}

function addLog(text, type = "system") {
    if (!state.gameplay) {
        throw new Error(
            "[XANADU] Cannot add a log entry before Gameplay Authority is connected."
        );
    }

    state.gameplay.addLog(String(text), type);
    return true;
}

/* =========================================================
   COMMAND EVENTS
   ========================================================= */

function emitCommand(command) {
    closeServiceTray();
    const detail = {
        command,
        panel: getPanel(),
        timestamp: Date.now()
    };

    state.root.dispatchEvent(new CustomEvent("xanadu:command", {
        detail,
        bubbles: true
    }));

    for (const listener of [...state.commandListeners]) {
        listener(detail);
    }
}

async function applyLegacyCharacterProfile(classId) {
    if (typeof state.world?.setLegacyCharacterForTesting !== "function") {
        throw new Error("World Authority does not expose the legacy Movement Card test bridge.");
    }
    if (!Object.prototype.hasOwnProperty.call(PLAYER_CLASS_ABILITIES, classId)) {
        throw new TypeError("[XANADU] Unknown Player class for the legacy movement bridge.");
    }
    const url = new URL("../07_GAMEPLAY/CHARACTERS/" + classId + ".character.json", import.meta.url);
    const response = await fetch(url);
    if (!response.ok) throw new Error("Could not load the legacy Character Identity Card for " + classId + ".");
    const identityCard = await response.json();
    const profile = state.world?.setLegacyCharacterForTesting(identityCard);
    if (!profile) throw new Error("World Authority did not return a validated legacy character profile.");
    state.characterProfile = profile;
    state.characterProfileError = null;
    state.gameplay.updateState({
        player:{class:profile.classId,name:profile.identityName},
        dog:{present:profile.classId === "dosa"}
    });
    state.data = state.gameplay.getState();
    renderMenuScreen("CHARACTER");
    return profile;
}

function renderCharacterSelect() {
    const classes = [
        {
            id: "dosa", name: "Dosa",
            role: "Korean mystic // Mystic Arts and spirit bond",
            description: "A Korean mystic in a foreign land who restored a wounded Yōma with his essence and formed a bond through the creature hidden within his left eye.",
            abilities: [
                ["Lantern", "3 charges per battle. Deals 1 immediate damage and inflicts Burn for 3 turns; each Burn tick deals 1 damage plus 1 for every point of Dog's missing HP. Casting adds 1 Dark and removes 1 Light, regardless of hit or miss."],
                ["Mirror", "2 charges per battle. Arms the next incoming hit against Dosa or Dog: halves the damage and reflects the other half instantly. Dog's successful hits raise reflection strength to x3, then x6. Casting adds 1 Light and removes 2 Dark."]
            ],
            disciplines: [
                { id: "mystic_arts", name: "Mystic Arts", description: "The Dosa's opposing Light and Dark discipline. Gaining Light subtracts the same amount from Dark; gaining Dark subtracts the same amount from Light. Values cannot fall below 0 or exceed 5, and equal values are Neutral. Occultism and Purification are internal branches of this single Discipline; the live sidebar presents the balance wheel, its three commands, and both gauges. If either remains capped for two complete Player turns, Dosa takes 1 damage at the following Player-turn start and both balances reset to 0.", abilities: [
                    ["OCCULTISM // Embalm", "Marks any living enemy without an active mark for 2 turns. At each round end, the mark deals 1 base damage plus SOUL. If any damage source defeats the marked enemy before the mark expires, it leaves one Unstable Talisman; normal loot is unchanged. Embalm gains 2 Dark and subtracts 2 Light."],
                    ["PURIFICATION // Purify", "Consumes all current MP and all 5 Light charges; requires Light 5 and has a 3-complete-Player-turn cooldown. The selected living enemy has a Medium Chance (40%) to be instantly killed. Independently, a Low Chance (20%) deals damage equal to 50% of MAX HP to every living enemy Yōma and Dog. Either effect can resolve alone or both can resolve; if either kills at least one Yōma, High Chance (75%) creates a one-Enemy-round Bakaneko Coin survival effect."] ,
                    ["PURIFICATION // Osmose", "Costs 1 HP and 1 MP; restores 1 Lantern charge and 1 Mirror charge, up to their battle maximums. While Light dominates, also restores 2 Player HP, 1 Dog HP, and 1 Dog MP. While Dark dominates, Dog deals 1 additional damage and takes 1 less damage; at each Enemy-turn start, Medium Chance (40%) deals 1 damage to a random living enemy."]
                ]},
                { id: "dog", name: "Dog", description: "Dog's separate Companion Discipline. The live tab presents the wolf silhouette in grey while Neutral, purple while Dark dominates, and white while Light dominates, plus Brace, automatic Hibernation recovery, and Form 5 Spellbook Transfer.", abilities: [
                    ["Brace", "Costs 0 MP; 2-turn cooldown and 1-turn duration. Each positive damage instance Dog takes while Brace is active has a Medium Chance (40%) to trigger an immediate free Swipe if he survives. If that Swipe deals damage, it has a High Chance (65%) to trigger Great Hunt and a separate High Chance (65%) to find a Mirror charge under Light dominance or a Lantern charge under Dark dominance. The charge arrives at the next Player-turn start. Neutral balance gives no reward. Brace does not reduce damage or prevent fatal damage."],
                    ["Hibernate", "Automatic at 0 HP. During combat, Dog cannot attack and recovers 25% of MAX HP per Dog turn; reaching 50% MAX HP immediately revives him and triggers a free Swipe. If battle ends first, he recovers 1 HP per successful world movement step and revives at 50% MAX HP without an automatic action."],
                    ["Transfer // Form 5", "At Dog Form 5, the tab allows a physical Spellbook to be equipped without READ acquisition. If the book has multiple Conditions, choose one. Replacing an occupied slot requires Yes/No confirmation; Yes replaces the equipped book, while No preserves both."]
                ]}
            ]
        },
        {
            id: "mercenary", name: "Mercenary",
            role: "Direct-fire combatant // elemental marksman",
            description: "A precision shooter who manages a limited supply of abstract elemental rounds and uses combat stimulants to amplify Class Abilities or subdue eligible Yōma.",
            abilities: [
                ["Shoot", "0 cost; deals 1 damage, cannot be blocked, and never misses. Normal Shoot returns when Bullet Arts ammunition is empty."],
                ["Conditional Grenade", "Two consecutive successful Fire Shots load an Incendiary Grenade (3 immediate damage plus 1 per turn for 2 turns); two consecutive successful Ice Shots load a Stasis Grenade (4 immediate damage plus 1 MP drain per turn for 3 turns). Four matching shots double grenade damage. Launch is free, clears all remaining rounds, and locks Craft Bullet for the next 2 Player turns."]
            ],
            disciplines: [
                { id: "combat_stim", name: "Combat Stim", description: "A syringe-based discipline for a short damage surge or high-risk subdual.", abilities: [
                    ["Adrenaline", "0 MP; normally costs one Player turn to prepare, then grants +1 Class Ability damage for 1 Player turn (2-turn cooldown). Red rifle makes it instant, overrides cooldown, and each cast spends 1 bullet to stack +1 damage per cast up to 4× while rounds remain."],
                    ["Sedative", "0 MP; success chance follows current ammunition: 1 or fewer bullets = Low (20%), 2 = Medium (40%), 3 or more = High (65%). A miss forfeits the next Player turn unless the rifle is blue. With a blue rifle, Sedative consumes 1 bullet and removes the missed-turn penalty. Bosses and Stalkers are immune."]
                ]},
                { id: "bullet_arts", name: "Bullet Arts", description: "Craft up to four abstract elemental rounds. While any remain, Shoot becomes a choice of Fire Shot or Ice Shot.", abilities: [
                    ["Craft Bullet", "Sacrifices the Player turn; crafts 1 bullet with a Medium Chance (40%) to craft 2 instead. Maximum capacity: 4. Hidden at capacity."],
                    ["Ruby // Fire Shot", "Costs 1 Bullet; deals 2 damage and has a High Chance (65%) to inflict 1 Burn damage per turn for 2 turns."],
                    ["Sapphire // Ice Shot", "Costs 1 Bullet; deals 1 damage and has a Medium Chance (40%) to Freeze the target for 2 turns."]
                ]}
            ]
        },
        {
            id: "hunter", name: "Hunter",
            role: "Marksman // companion coordination",
            description: "A precision fighter who marks prey for increased Companion damage and is accompanied by a loyal werebeast Hound with its own HP and MP.",
            abilities: [
                ["Mark", "0 cost; marks one enemy for 2 turns, granting +1 damage to Charm Yōma and Companions (2-turn cooldown)."],
                ["Shot Correction", "0 cost; while Mark is active and Hound is available, queues a shot at the marked target for the start of Hound's next turn: Shoot damage + Mark bonus +1."],
                ["Shoot", "0 cost; deals 1 damage, cannot be blocked, and never misses."],
                ["Poach", "1 MP; Medium Chance (40%) to instantly kill a non-Boss, non-Stalker. Failure forfeits the next Player turn; a kill has independent 40% Hide and 20% Tarot rewards."]
            ],
            disciplines: [
                { id: "hunt", name: "Hunt", description: "Hunter discipline // interception and focused attacks.", abilities: [
                    ["Bodyguard", "Costs 2 MP. Takes the next blow intended for Hunter; damage is transferred to Hound."],
                    ["Assault", "Costs 1 MP. Deals 2 damage to the selected enemy, or 3 damage while Mark is active."]
                ]},
                { id: "hound", name: "Hound Companion", description: "Hunter-controlled Companion status panel, separate from Hound's commanded-turn skill menu. Baseline 12 HP / 8 MP; wolf form cannot regenerate HP normally. At 0 HP, Hound enters human form and risks death; Eat restores up to 3 HP and 1 MP. Revert is available at 50% HP; reverting at full HP grants +2 damage and +1 HP regeneration for 2 Hound turns.", abilities: [
                    ["Wolf Form", "0 cost; Hound's commanded turn offers Guard, Roar, and Swipe. Eat is unavailable; wolf form cannot regenerate HP normally."],
                    ["Roar", "1 Hound HP; 20% chance to stagger all living enemies, causing them to lose their next action."],
                    ["Swipe", "1 Hound HP; deals 1 damage to all living enemies."],
                    ["Human Form", "Automatic at 0 HP; Hound cannot attack and can only Guard or Eat until Hunter chooses Revert."],
                    ["Eat", "High Chance (65%); deals 1 damage and leeches up to 3 HP and 1 MP to Hound. Target remains eligible for normal loot."],
                    ["Revert", "Available on Hound's turn at 50% HP. Reverting at 100% HP grants +2 damage and +1 HP regeneration for 2 Hound turns."]
                ] }
            ]
        },
        {
            id: "brawler", name: "Brawler",
            role: "Close-combatant // stance fighter",
            description: "A melee specialist whose Neutral, Guard, and Killer stances are controlled through the Stance Discipline tab. Pummel, Stinger, and Athletics are the only Player Combat actions.",
            abilities: [
                ["Pummel", "One 0–3 damage roll per cast; a zero roll misses and causes 1 recoil damage. Costs 1 MP in Neutral, 1 Counter charge in Guard, and no resource in Killer. On hit: 20% chance for an additional Player action. Neutral: 40% chance to apply Concussed, reducing enemy outgoing damage by 1 per stack for the rest of battle; the third stack ends the effect and resets its counter. Guard: establishes Malice, gaining +1 Pummel damage per Guard turn and a 20% chance to retaliate with Pummel when struck; ends on its third stack or when Guard is left. Killer: 20% chance to prepare Controlled Breathing, making the next Skill cost 0 MP and clearing its cooldown if any hit misses."],
                ["Stinger", "1 MP. Fires four rapid jabs at random living enemies. Each jab has a Low Chance (20%) to hit and a Medium Chance (40%) to deal double damage. Base damage is 1; each successful hit increases the base damage of subsequent jabs by 1. Pierces enemy resistance."],
                ["Athletics", "Neutral stance only. Consumes the Player action and lasts 2 turns. Each incoming enemy hit has a Low Chance (20%) to be completely evaded. The first non-evaded enemy hit triggers Stage 1 Counter for 2 damage. The second non-evaded enemy hit triggers a separate Counter for 2 damage, with a Medium Chance (40%) to become Stage 2 for 4 damage. Only the first two non-evaded enemy hits trigger Counters during one activation; remaining duration continues after each release."]
            ],
            disciplines: [
                { id: "stance", name: "Stance", description: "Controls the Brawler's Neutral, Guard, and Killer stances. Grit activates Guard, Grin activates Killer, and Release returns to Neutral while clearing all ongoing conditions on the Brawler. The live Counter gauge is displayed across all three status views.", abilities: [
                    ["Neutral", "Default stance; no incoming or outgoing damage bonus or penalty. Athletics can be activated only from Neutral."],
                    ["Guard // Grit", "Every positive incoming hit from any source passes through a 3-point damage gate: 3 damage or less becomes 1 applied damage; damage above 3 has 3 subtracted. Each damaging hit that gets through the gate adds one Counter stage, regardless of source or hit amount. Reaching 3/3 automatically triggers Stage 3 for 6 damage, returns Brawler to Neutral, and starts a 2-turn Guard cooldown. Guard costs 1 HP per turn and its outgoing damage penalty increases by 1 per active turn."],
                    ["Release", "Available in Guard and Killer. Returns Brawler to Neutral and clears all ongoing conditions affecting the Brawler, regardless of source. Does not restore HP or MP."],
                    ["Killer // Grin", "Brawler takes 2 additional damage from all sources and gains +0.01 outgoing damage per enemy recorded in the Status Kills tracker. A single hit reaching 5+ damage after Killer's incoming penalty is redirected to MP instead of HP and returns Brawler to Neutral."]
                ]}
            ]
        },
        {
            id: "gambler", name: "Gambler",
            role: "Risk specialist // deception and firearms",
            description: "A volatile combatant who manipulates enemy behavior, wagers resources for temporary advantages, and channels chance through a rotating chamber.",
            abilities: [
                ["Take Cover — Player Combat action", "0 MP; Medium Chance (40%) to evade the next incoming damage instance, including damage over time (1-turn cooldown). Taking positive damage automatically triggers Coin Toss's Tails escape effect and starts Coin Toss's 1-turn cooldown."],
                ["Shoot", "0 cost; deals 1 damage, cannot be blocked, and never misses."],
                ["Coin Toss", "5 Gold + 1 MP; 50/50 result lasts 2 turns. Heads: Shoot +1 damage and each successful shot costs 1 HP. Tails: 50% secondary escape chance; no Shoot damage penalty."]
            ],
            disciplines: [
                { id: "miser", name: "Miser", description: "Turns bargaining and desperation into combat leverage.", abilities: [
                    ["Haggle", "1 HP + 1 Gold; lasts 1 turn and halves Gambler Class Ability costs."],
                    ["Bribe", "Offer 333 / 666 / 999 Gold; success scales by current HP / MAX HP. Unit: 40% / 75% / 100%; Swarm: 20% / 40% / 75%; Stalker: 0% / 20% / 20%. Gold is spent on success or failure; Bosses are ineligible."],
                    ["Extort", "3 MP; target must be at 30% HP or less. Medium Chance to take Tarot or Gold; Low Chance to take a Yōma Charm."]
                ]},
                { id: "twelve_chambers", name: "12 Chambers", description: "Two six-round revolvers: Gambler's cylinder privately prepares a validator; the Sharpshooter's ghost cylinder passively loads event-triggered rounds and Commitment rounds. A matching landing activates the chamber effect and deals half each living enemy's current HP.", abilities: [
                    ["12 Chambers", "0 MP; 3-turn cooldown. The ghost cylinder spins three counterclockwise revolutions; its final glyph must match the hidden validator prepared by Gambler's cylinder. A mismatch or empty landing has no effect."],
                    ["Devil", "+1 damage; take 1 damage per Player action for 2 turns."],
                    ["Empress", "Enemies ignore Gambler for 1 turn."],
                    ["Tower", "Reduce incoming damage by 2 for 2 turns."],
                    ["Judgement", "All enemies take 1 immediate damage, then 1 damage per Player action for 3 turns."],
                    ["Hierophant", "Restore MP equal to current HP without spending HP; overflow raises MAX MP and grants one extra Player action."],
                    ["Fool", "Seal all abilities for 1 turn; the next Ability or Skill gains +3 damage."]
                ]}
            ],
            note: "Gambler has Shoot and Coin Toss as Class Abilities; Take Cover replaces shared Guard. Bluff is WIP-only. Six of the twelve chamber outcomes are currently specified."
        },
        {
            id: "soul_etcher", name: "Soul Etcher",
            role: "Soul-energy combatant // living-flesh cultivation",
            description: "A soul-energy combatant who cultivates living flesh into persistent clones and commands its Companions through direct Action Commands.",
            abilities: [
                ["Shoot", "0 cost; standard Player Shoot. While Crystallize is active, each successful hit has a High Chance (75%) to fire one additional Shoot at the same target and an independent Medium Chance (40%) to Reverberate against all living enemies. Follow-up hits do not recursively trigger either effect."],
                ["Absorb", "0 MP; requires a living Companion other than the caster. Medium Chance (40%) to kill one randomly selected eligible Companion. On success, the caster immediately recovers up to half the target's MAX HP, capped by the target's remaining HP, then regenerates 1 HP at the start of its next 2 turns and takes at most 1 damage per hit during the following Enemy turn. Failure: caster takes 2 damage. The selected Companion receives no caster benefit."],
                ["Point", "Costs 1 Player HP; requires at least 2 HP. Every living Companion immediately deals 1 damage to the selected enemy. If the target has 3 Enemy Crystal Stacks, clears Player Crystal Facets but preserves enemy stacks, then resolves the next living Companion in slot order: skips Perfect Clones, evolves a flesh clone one stage, or kills a non-flesh Companion. If both living slots hold Perfect Clones, restores 1 Player HP instead. With no living Companion, creates an Organelle that strikes for half post-cost Player HP and enters a slot with Bio Resilience equal to 50% of post-cost Player HP; unused Bio Resilience expires at the next Player-turn start."],
                ["Detonate", "Separate Action Command on the first Player return after Primed Companions complete their next Companion turn. Requires Prime active, at least 1 Player Crystal Facet, and a living enemy. Hits all living enemies for the number of consumed Player facets plus eligible Primed Companions that survived their Companion turn; consumes all Player facets. Each eligible survivor has a Low Chance (20%) to survive the explosion, then a 65% chance to bond into a Perfect Clone."]
            ],
            disciplines: [
                { id: "homunculus_arts", name: "Homunculus Arts", description: "A three-facet Player Crystal system. Successful Shoot hits are the only source of Player facets and also apply temporary Enemy Crystal Stacks for Stun buildup.", abilities: [
                    ["Crystallize / Process", "Crystallize costs 1 MP and stays active through the next 2 complete Player turns, expiring on the third subsequent Player return; its casting turn does not count. During the window, each successful Player or Perfect Clone Shoot hit guarantees 1 Player Crystal Facet and 1 Enemy Crystal Stack, and adds 10 percentage points to that enemy's cumulative Stun chance. At 3 Player facets, the next Shoot deals triple damage and clears Player facets, all Enemy Crystal Stacks and Stun buildup; the window also clears those resources on expiry. Crystallize then has a 1-Player-turn cooldown. Process replaces the control when a living enemy has 3 stacks: instantly kills one fully crystallized enemy and restores 3 HP to Soul Etcher and each living Companion."],
                    ["Prime", "Costs 1 MP and no Player turn. Primes all living Companions to keep their normal actions and deal +1 damage on their next Companion turn. A Primed Companion killed before Detonate deals 1 damage to its attacker. On the first Player return after that Companion phase, Detonate appears as a separate Action Command; Point remains unchanged."],
                    ["Re-Genesis", "Conditional Action Command on the same Player return after Prime's Companion phase; requires Soul Etcher at 50% HP or less and at least one living flesh clone. Consumes every living Companion, then has a Medium Chance (40%) to consume one random living enemy. If an enemy is consumed, restores Player to MAX HP, empties MP, and independently has a Medium Chance (40%) to grant Bio Resilience equal to the enemy's remaining HP. Otherwise restores 50% of lost HP."]
                ]},
                { id: "body_horror", name: "Body Horror", description: "A living-flesh cultivation system represented by a Player-HP Heart and two clone-growth slots.", abilities: [
                    ["Split Off", "Passive at Player-turn start after a 1-Player-turn cooldown; sheds 1 HP and creates a 1-HP Pound of Flesh in a free slot, or force-evolves the next eligible flesh clone one stage if both slots are occupied. It does not consume the Player action."],
                    ["Pound of Flesh", "1 HP; Medium Chance (40%) to die at its Companion-turn start. If it survives, High Chance (75%) to evolve into Organelle; a failed attempt leaves it at 1 HP with no attack. Expires after 2 turns if unevolved."],
                    ["Organelle", "Starts at 2 HP with no MAX HP cap; reaching this stage extends expiry by 1 turn. Medium Chance (40%) Substitution to absorb the Player's next incoming damage instance. If another living Companion exists, High Chance (75%) to cast Absorb on its turn; after evolving, its next turn instead prioritizes one High Chance (75%) Perfect Clone evolution attempt."],
                    ["Perfect Clone", "5 HP, no expiry. Each Companion turn it first has a Low Chance (20%) to destabilize and die. If it survives, it is manually commanded with exactly two actions: Shoot (select a living enemy) or Absorb (randomly select another living Companion). Shoot retains Genetic Hardening and Soul Etcher crystal / Crystallize hit effects."],
                    ["Heart", "Costs 1 Player HP, does not consume the Player turn, and can be used once per Player turn. Overheals every living Companion by 1 HP without a MAX HP cap. With no living Companion, creates an Organelle instead if Player has at least 2 HP."]
                ]}
            ]
        }
    ];

    const escapeProfileText = value => String(value ?? "").replace(/[&<>"']/g, character => ({
        "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
    })[character]);
    const profileSummary = state.characterProfile;
    const profileStatus = state.characterProfileError
        ? "LOAD ERROR // " + state.characterProfileError
        : profileSummary
            ? "PAIRED // " + profileSummary.identityName + " / " + profileSummary.classId.toUpperCase() +
              " // " + profileSummary.movementCardId + " // " + (profileSummary.sourceMode === "xanadu.legacy-tile-movement-bridge" ? "LEGACY TEST BRIDGE" : "CARD PAIR")
            : "REQUIRED // SELECT A PUBLISHED PROFILE, LOAD A LOCAL .XPROFILE, OR USE THE LEGACY TEST PAIR.";
    const profileStatusClass = state.characterProfileError ? "is-error" : (profileSummary ? "is-ready" : "");
    const profileLedger = window.XANADU_RUNTIME?.getAsset?.("characterProfileLedger");
    const publishedProfiles = Array.isArray(profileLedger?.entries) ? profileLedger.entries : [];
    const heroAuthoringLedger = window.XANADU_RUNTIME?.getAsset?.("heroAuthoringLedger");
    const skillChipLedger = window.XANADU_RUNTIME?.getAsset?.("skillChipDatabase");
    const authoringSummary = heroAuthoringLedger?.available
        ? heroAuthoringLedger.heroes.length + " HEROES · " + heroAuthoringLedger.classes.length + " CUSTOM CLASSES · " + heroAuthoringLedger.creatures.length + " CREATURES"
        : "AUTHORING PACKAGE NOT PUBLISHED";
    const skillChipSummary = skillChipLedger?.available
        ? skillChipLedger.chips.length + " SKILL CHIPS"
        : "SKILL CHIP BACKUP NOT PUBLISHED";
    const currentClassId = String(state.data?.player?.class || "")
        .trim().toLowerCase().replace(/[ōö]/g, "o").replace(/[\s-]+/g, "_");
    const selectedClass = classes.find(playerClass => playerClass.id === currentClassId) || {
        id: "",
        name: "SELECT CLASS",
        role: "Choose a Player class",
        description: "Select a class to view its abilities and disciplines.",
        abilities: [],
        disciplines: []
    };

    const abilityCosts = {
        "Lantern":"3 / BATTLE", "Mirror":"2 / BATTLE", "Purify":"2 MP + 1 MIRROR", "Osmose":"1 HP + 1 MP",
        "Brace":"0 MP", "Hibernate":"PASSIVE", "Transfer // Form 5":"FORM 5",
        "Shoot":"0", "Conditional Grenade":"0 MP", "Adrenaline":"0 MP", "Sedative":"0 MP", "Craft Bullet":"PLAYER TURN",
        "Ruby // Fire Shot":"1 BULLET", "Sapphire // Ice Shot":"1 BULLET",
        "Mark":"0", "Shot Correction":"0", "Poach":"1 MP", "Bodyguard":"2 MP", "Assault":"1 MP",
        "Wolf Form":"COMPANION TURN", "Human Form":"AUTOMATIC", "Eat":"COMPANION TURN", "Revert":"COMPANION TURN", "Roar":"1 HOUND HP", "Swipe":"1 HOUND HP", "12 Chambers":"0 MP",
        "Pummel":"STANCE-DEPENDENT", "Stinger":"1 MP", "Athletics":"PLAYER TURN", "Neutral":"STANCE", "Guard // Grit":"STANCE",
        "Release":"STANCE", "Killer // Grin":"STANCE", "Take Cover — Player Combat action":"0 MP", "Coin Toss":"5 GOLD + 1 MP",
        "Haggle":"1 HP + 1 GOLD", "Bribe":"333 / 666 / 999 GOLD", "Extort":"3 MP", "Devil":"CHAMBER EFFECT",
        "Empress":"CHAMBER EFFECT", "Tower":"CHAMBER EFFECT", "Judgement":"CHAMBER EFFECT", "Hierophant":"CHAMBER EFFECT", "Fool":"CHAMBER EFFECT",
        "Absorb":"0 MP", "Point":"1 HP", "Crystallize / Process":"1 MP", "Point // Crystal":"1 HP",
        "Prime":"1 MP", "Re-Genesis":"PLAYER TURN", "Split Off":"PASSIVE", "Pound of Flesh":"PASSIVE",
        "Organelle":"PASSIVE", "Perfect Clone":"SHOOT // ABSORB", "Heart":"1 HP"
    };
    const abilityMarkup = ability => {
        const [name, description] = ability;
        const cleanName = String(name).replace(/^(?:OCCULTISM|PURIFICATION)\s*\/\/\s*/i, "").replace(/\s+— Player Combat action$/i, "");
        const fullDescription = String(description || "");
        const escapeAttribute = value => String(value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
        const preview = fullDescription.replace(/\s+/g, " ").trim();
        const cost = abilityCosts[name] || abilityCosts[cleanName] || "";
        return `
            <div class="xan-class-ability" tabindex="0" title="${escapeAttribute(fullDescription)}" aria-label="${escapeAttribute(cleanName + (cost ? ". Cost: " + cost : "") + ". " + fullDescription)}">
                <div class="xan-class-ability-head"><strong>${escapeAttribute(cleanName)}</strong>${cost ? `<span class="xan-class-cost">${escapeAttribute(cost)}</span>` : ""}</div>
                <p>${escapeAttribute(preview)}</p>
            </div>`;
    };

    const disciplineMarkup = (discipline, index) => `
        <section class="xan-class-discipline discipline-${String(discipline.id).replace(/[^a-z0-9_-]/gi, "")}" data-discipline-type="${discipline.id}">
            <h5>${discipline.id === "hound" ? "COMPANION // " : ""}${discipline.name}</h5>
            ${discipline.abilities.map(abilityMarkup).join("")}
        </section>`;

    return `
        <section class="xan-character-select-heading">
            <div><h2>CHARACTER SELECT</h2><p>Choose a Player class. All of its disciplines and class Companions are included automatically.</p></div>
            <p class="xan-class-intro">CLASS SELECTION // DISCIPLINES ARE NOT SEPARATE CHOICES</p>
        </section>
        <section class="xan-character-profile-tools" aria-label="Paired character profile">
            <div class="xan-character-profile-actions">
                <label class="xan-character-profile-load">LOAD LOCAL .XPROFILE
                    <input type="file" accept=".xprofile,application/json" data-character-profile-file>
                </label>
                <button class="xan-character-profile-legacy" type="button" data-legacy-profile-current>USE LEGACY TEST PAIR</button>
            </div>
            <div class="xan-character-profile-published">
                <label for="xan-published-character-profile">PUBLISHED HERO PROFILES · ${publishedProfiles.length}</label>
                <select id="xan-published-character-profile" data-published-character-profile>
                    <option value="">SELECT A PUBLISHED PROFILE</option>
                    ${publishedProfiles.map(entry => '<option value="' + escapeProfileText(entry.id) + '">' + escapeProfileText(entry.name) + ' · ' + escapeProfileText(entry.id) + '</option>').join("")}
                </select>
                <small>Source: ${escapeProfileText(profileLedger?.sourceBranch || "not configured")} · ${escapeProfileText(profileLedger?.sourceCommit?.slice(0,7) || "—")}</small>
                <small>ROSTER: ${escapeProfileText(authoringSummary)} · ${escapeProfileText(skillChipSummary)}</small>
            </div>
            <p class="xan-character-profile-status ${profileStatusClass}" data-role="character-profile-status">${escapeProfileText(profileStatus)}</p>
        </section>
        <nav class="xan-class-selector" aria-label="Player classes">
            ${classes.map(playerClass => {
                const selected = playerClass.id === selectedClass.id;
                return `
                    <button class="xan-class-select" type="button" data-select-class="${playerClass.id}"
                        data-class-name="${playerClass.name}" aria-pressed="${selected}" ${selected ? "disabled" : ""}>
                        ${playerClass.name.toUpperCase()}
                    </button>`;
            }).join("")}
        </nav>
        <article class="xan-class-card xan-class-detail-card is-selected">
            <header class="xan-class-card-head">
                <span class="xan-class-index">PLAYER CLASS//${selectedClass.id ? String(classes.findIndex(item => item.id === selectedClass.id)+1).padStart(2,"0") : "—"}</span>
                <div class="xan-class-heading-copy">
                    <h3>${selectedClass.name}</h3><p class="xan-class-role">${selectedClass.role}</p>
                </div>
                <div class="xan-class-stat-profile" aria-label="Player starting stats">
                    <div class="xan-class-stat"><strong>WIT 01</strong><span>Spell damage</span></div>
                    <div class="xan-class-stat"><strong>SOUL 01</strong><span>Discipline damage</span></div>
                    <div class="xan-class-stat"><strong>HUMANITY 01</strong><span>Companion damage</span></div>
                    <div class="xan-class-stat"><strong>MIGHT 01</strong><span>Class Ability damage</span></div>
                </div>
            </header>
            <div class="xan-class-detail-layout">
                <section class="xan-class-overview">
                    <p class="xan-class-description">${selectedClass.description}</p>
                    <h4 class="xan-class-section-title">${selectedClass.id === "brawler" ? "COMBAT ACTIONS" : "CLASS ABILITIES"}</h4>
                    ${selectedClass.abilities.map(abilityMarkup).join("")}
                    ${selectedClass.combatActions?.length ? `<h4 class="xan-class-section-title">PLAYER COMBAT ACTIONS</h4>${selectedClass.combatActions.map(abilityMarkup).join("")}` : ""}
                    ${selectedClass.note ? `<p class="xan-class-shared-note">${selectedClass.note}</p>` : ""}
                </section>
                <section>
                    <h4 class="xan-class-section-title">DISCIPLINES & COMPANIONS // CLASS LOADOUT</h4>
                    <div class="xan-class-disciplines">${selectedClass.disciplines.map(disciplineMarkup).join("")}</div>
                </section>
            </div>
        </article>
        <nav class="xan-character-select-actions" aria-label="Character selection navigation">
            <button class="xan-menu-button" type="button" data-menu-action="MAP" ${selectedClass.id && state.characterProfile ? "" : "disabled"}><span>${state.characterProfile ? "CONTINUE TO MAP SELECT // " + selectedClass.name.toUpperCase() : "PAIR BOTH CARDS TO CONTINUE"}</span><span>→</span></button>
            <button class="xan-menu-button" type="button" data-menu-action="BACK"><span>RETURN TO MAIN MENU</span><span>←</span></button>
        </nav>`;

}

function renderMapSelect() {
    const ledger = window.XANADU_RUNTIME?.getAsset?.("mapLedger") ||
        window.XANADU_RUNTIME?.getAsset?.("mapCatalogue");
    const entries = Array.isArray(ledger?.entries) ? ledger.entries : [];
    const maps = entries.map(entry => entry.id);
    const player = state.gameplay?.getState?.()?.player || state.data?.player || {};
    const classId = String(player.class || "");
    const characterName = String(player.name || classId);
    const classLabel = classId.replace(/_/g, " ").toUpperCase();

    if (!maps.includes(state.menuSelectedMapId)) {
        state.menuSelectedMapId = maps.includes(state.menuMapId)
            ? state.menuMapId
            : (maps[0] || null);
        state.menuConfirmedMapId = null;
    }

    if (state.menuConfirmedMapId !== state.menuSelectedMapId) {
        state.menuConfirmedMapId = null;
    }

    const selectedEntry = entries.find(entry => entry.id === state.menuSelectedMapId);
    const previewAvailable = Boolean(selectedEntry);
    const mapRows = entries.map(entry => {
        const selected = entry.id === state.menuSelectedMapId;
        return `
            <button class="xan-map-select-card ${selected ? "is-selected" : ""}" type="button"
                data-select-map="${entry.id}" aria-pressed="${selected}">
                <strong>${entry.id.toUpperCase()}</strong>
                <span class="xan-map-select-status">${selected ? "PREVIEWING" : "AVAILABLE MAP"}</span>
            </button>`;
    }).join("");
    const confirmed = Boolean(selectedEntry && state.menuConfirmedMapId === selectedEntry.id);

    return `
        <section class="xan-map-select-heading">
            <div><h2>SELECT MAP</h2><p>DEBUG MAP ITERATION // PREVIEW, CONFIRM, THEN START</p></div>
        </section>
        <div class="xan-map-select-character">
            STARTING CHARACTER // <strong>${characterName.toUpperCase()}</strong>
            <span> · ${classLabel}</span>
        </div>
        ${entries.length
            ? `<div class="xan-map-select-layout">
                <aside class="xan-map-select-sidebar" aria-label="Available maps">
                    <h3>AVAILABLE MAPS // ${entries.length}</h3>
                    <div class="xan-map-select-list">${mapRows}</div>
                </aside>
                <section class="xan-map-preview-panel" aria-label="Selected map preview">
                    <strong class="xan-map-preview-title">${selectedEntry ? selectedEntry.id.toUpperCase() : "NO MAP SELECTED"}</strong>
                    <div class="xan-map-preview-stage">
                        ${previewAvailable
                            ? `<canvas class="xan-map-select-preview" data-map-preview="${selectedEntry.id}" role="img" aria-label="${selectedEntry.id} decoded map preview"></canvas>`
                            : `<span class="xan-map-preview-empty">Select a map to preview.</span>`}
                    </div>
                    <label class="xan-map-confirm">
                        <input type="checkbox" data-confirm-map ${confirmed ? "checked" : ""} ${!selectedEntry ? "disabled" : ""}>
                        <span>CONFIRM THIS MAP FOR GAME START</span>
                    </label>
                </section>
            </div>`
            : `<div class="xan-map-select-empty">No maps were discovered in the MAPS folder.</div>`}
        <div class="xan-map-select-actions">
            <button class="xan-menu-button" type="button" data-menu-action="START" ${!confirmed ? "disabled" : ""}><span>START GAME</span><span>${confirmed ? selectedEntry.id.toUpperCase() : "CONFIRM MAP FIRST"}</span></button>
            <button class="xan-menu-button" type="button" data-menu-action="CHARACTER"><span>CHANGE CHARACTER</span><span>←</span></button>
            <button class="xan-menu-button" type="button" data-menu-action="BACK"><span>RETURN TO MAIN MENU</span><span>←</span></button>
        </div>`;
}


async function renderSelectedMapPreview(mapId) {
 const canvas=state.root?.querySelector("canvas[data-map-preview]");if(!canvas||canvas.dataset.mapPreview!==mapId)return;
 const stage=canvas.parentElement,showError=message=>{if(state.menuScreen==="MAP"&&state.menuSelectedMapId===mapId&&stage?.isConnected)stage.replaceChildren(element("span","xan-map-preview-empty",message));};
 try{
  const ledger=window.XANADU_RUNTIME?.getAsset?.("mapLedger")||window.XANADU_RUNTIME?.getAsset?.("mapCatalogue"),entry=ledger?.entries?.find(item=>item.id===mapId);
  if(!entry)throw new Error("Map is not present in the current map catalogue.");
  if(entry.sidecarFormat==="xmap"){
   const snapshot=await ensureXmapPreviewSnapshot(entry);
   if(state.menuScreen!=="MAP"||state.menuSelectedMapId!==mapId||!canvas.isConnected)return;
   const image=await createImageBitmap(snapshot);
   canvas.width=image.width;canvas.height=image.height;canvas.classList.add("is-rendered-snapshot");
   const snapshotContext=canvas.getContext("2d");
   if(!snapshotContext){image.close();throw new Error("XMAP Preview Floor thumbnail canvas is unavailable.");}
   snapshotContext.drawImage(image,0,0);image.close();
   canvas.setAttribute("aria-label",mapId+" map thumbnail from designated Preview Floor");
   return;
  }
  const bmp=await fetch(entry.bmp);if(!bmp.ok)throw new Error("Map image could not be loaded.");
  const map=parseMapBitmap(await bmp.arrayBuffer());
  let dungeonMembership=null;
  if(entry.dungeonId){
   const url=new URL("../03_GEOMETRY/MAPS/"+entry.dungeonId+".dungeon",import.meta.url),response=await fetch(url);
   if(!response.ok)throw new Error("Dungeon manifest "+entry.dungeonId+" could not be loaded.");
   const manifest=parseDungeonManifestText(await response.text());
   if(manifest.id!==entry.dungeonId)throw new Error("Dungeon manifest ID does not match its catalogue entry.");
   dungeonMembership=manifest.floors.find(item=>item.mapId===mapId)||null;
   if(!dungeonMembership)throw new Error("Map is not present in its registered dungeon manifest.");
  }
  const sidecarFormat=dungeonMembership?.sidecarFormat||entry.sidecarFormat||"auto";
  let placements=[],startPosition=null,transitions=[];
  if(sidecarFormat!=="objects"&&entry.hasMapData&&entry.mapdata){
   const response=await fetch(entry.mapdata);if(!response.ok)throw new Error("Map data sidecar could not be loaded.");
   const sidecar=parseMapDataText(await response.text(),map.tiles);placements=sidecar.placements;startPosition=sidecar.startPosition;transitions=sidecar.transitions;
  }else if(sidecarFormat==="mapdata")throw new Error("Manifest requires a mapdata sidecar that is unavailable.");
  else if(entry.hasObjectData&&entry.objects){
   const response=await fetch(entry.objects);if(!response.ok)throw new Error("Map object sidecar could not be loaded.");
   const sidecar=parseMapObjectData(await response.json(),map.width,map.height,map.tiles);placements=sidecar.placements;startPosition=sidecar.startPosition;
  }else if(sidecarFormat==="objects")throw new Error("Manifest requires an object sidecar that is unavailable.");
  if(state.menuScreen!=="MAP"||state.menuSelectedMapId!==mapId||!stage?.isConnected||!canvas.isConnected)return;
  const size=18,pad=8;canvas.width=map.width*size+pad*2;canvas.height=map.height*size+pad*2;const ctx=canvas.getContext("2d");if(!ctx)throw new Error("Map preview canvas is unavailable.");
  ctx.imageSmoothingEnabled=false;ctx.fillStyle="#080807";ctx.fillRect(0,0,canvas.width,canvas.height);
  const terrain={corridor:"#808080",room:"#80502d",startRoom:"#d8c6a0",safeRoom:"#f4b6d2",water:"#0000ff"};
  for(const tile of map.tiles){if(!terrain[tile.terrain])continue;ctx.fillStyle=terrain[tile.terrain];ctx.fillRect(pad+tile.x*size,pad+tile.z*size,size,size);}
  const edgeColor={unlocked:"#00ff00",locked:"#ff0000",yoma:"#ffff00"};ctx.lineCap="square";
  for(const edge of map.edges){if(!edgeColor[edge.type])continue;const x=pad+edge.x*size,y=pad+edge.z*size;ctx.strokeStyle=edgeColor[edge.type];ctx.lineWidth=3;ctx.beginPath();if(edge.direction==="north"){ctx.moveTo(x,y);ctx.lineTo(x+size,y);}else if(edge.direction==="south"){ctx.moveTo(x,y+size);ctx.lineTo(x+size,y+size);}else if(edge.direction==="west"){ctx.moveTo(x,y);ctx.lineTo(x,y+size);}else{ctx.moveTo(x+size,y);ctx.lineTo(x+size,y+size);}ctx.stroke();}
  for(const transition of transitions){const x=pad+(transition.x+.5)*size,y=pad+(transition.z+.5)*size;ctx.fillStyle=transition.kind==="down"?"#68d18a":"#55b9ef";ctx.strokeStyle=ctx.fillStyle;ctx.lineWidth=3;ctx.beginPath();ctx.arc(x,y,5,0,Math.PI*2);ctx.fill();if(transition.kind==="area"&&Number.isInteger(transition.x2)&&Number.isInteger(transition.z2)){ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(pad+(transition.x2+.5)*size,pad+(transition.z2+.5)*size);ctx.stroke();}}
  const colors={torch:"#ffb84d",chest:"#e5c45c",pillar:"#d2d0c8",oldHag:"#bd83d8",obelisk:"#000000",bossMarker:"#e45d5d",stalkerSpawnMarker:"#a879d8",stalkerFootstepsMarker:"#651b25",rustyKey:"#b87b43",silverKey:"#c8d3df",bossKey:"#e8c65a"};
  for(const item of placements){if(!colors[item.type])continue;ctx.fillStyle=colors[item.type];if(item.type==="obelisk"){const x=pad+(item.x+.5)*size,y=pad+(item.z+.5)*size;ctx.beginPath();ctx.moveTo(x,y-7);ctx.lineTo(x+6,y+5);ctx.lineTo(x-6,y+5);ctx.closePath();ctx.fill();}else{ctx.beginPath();ctx.arc(pad+(item.x+.5)*size,pad+(item.z+.5)*size,item.slot==="center"?4:2.5,0,Math.PI*2);ctx.fill();}}
  if(startPosition){const x=pad+(startPosition.x+.5)*size,y=pad+(startPosition.z+.5)*size,angle=[-Math.PI/2,0,Math.PI/2,Math.PI][startPosition.direction]??-Math.PI/2;ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.fillStyle="#fff0c9";ctx.strokeStyle="#302719";ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(0,-7);ctx.lineTo(5,5);ctx.lineTo(0,2);ctx.lineTo(-5,5);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();}
  canvas.setAttribute("aria-label",mapId+" decoded map preview, "+map.width+" by "+map.height+" tiles");
 }catch(error){console.warn("[XANADU] Map selection preview could not be decoded:",error);showError("MAP PREVIEW UNAVAILABLE // "+(error?.message||"Unknown map error"));}
}

function startSelectedGame() {
    const ledger = window.XANADU_RUNTIME?.getAsset?.("mapLedger") ||
        window.XANADU_RUNTIME?.getAsset?.("mapCatalogue");
    const maps = Array.isArray(ledger?.maps) ? ledger.maps : [];
    const session = state.gameplay?.getState?.() || state.data;
    const mapId = state.menuConfirmedMapId;
    const classId = String(session?.player?.class || "");

    if (!mapId || mapId !== state.menuSelectedMapId || !maps.includes(mapId)) {
        throw new Error("Confirm the previewed map before starting.");
    }
    if (!Object.prototype.hasOwnProperty.call(PLAYER_CLASS_ABILITIES, classId)) {
        throw new Error("Select a valid Player class before starting.");
    }

    const launchUrl = new URL(window.location.href);
    launchUrl.searchParams.set("map", mapId);
    launchUrl.searchParams.set("class", classId);
    launchUrl.searchParams.set("start", "1");
    window.location.assign(launchUrl.toString());
}

const HELP_LIBRARY = Object.freeze([
{ id:"GETTING_STARTED", label:"GETTING STARTED", topics:[
{ id:"WELCOME", title:"Welcome to Xanadu", intro:"A reference library for the rules and systems encountered while exploring Xanadu.", sections:[{title:"HOW TO USE THIS LIBRARY",paragraphs:["Categories group related game systems. Select an entry in the left index to read a focused explanation of its purpose and rules.","This is a reference, not a tutorial sequence. You can return to it from the Main Menu before beginning a run."]},{title:"WHERE TO BEGIN",bullets:["Choose a Player class in Character Select.","Review Player Stats and Level Up to understand progression.","Read Combat and Companions before entering dangerous encounters."]}]},
{ id:"CHARACTER_SELECT", title:"Character Select", intro:"Character Select determines which Player class enters the run.", sections:[{title:"CHOOSING A CLASS",paragraphs:["Select a class to view its identity, class abilities, and starting stat profile. The four primary stats appear beside the class heading beneath PLAYER CLASS//01.","The selected class determines its class abilities, disciplines, and any class-specific Companion. All disciplines belonging to the class are available together; Character Select does not ask you to choose one discipline."]}]},
{ id:"BEGIN_RUN", title:"Beginning a Run", intro:"A run begins after the Player class and starting map have been selected.", sections:[{title:"STARTING",paragraphs:["Confirm the selected map and use Start Game to enter the world with the chosen Player class. The selected character is passed into the gameplay session.","A full return to the Main Menu after defeat resets the session; it does not resume the previous run."]}]}
]},
{ id:"PLAYER", label:"PLAYER", topics:[
{ id:"PLAYER_ABILITIES", title:"General Player Abilities", intro:"These abilities are shared by every Player class and are distinct from class abilities, discipline skills, and learned Spellbook Spells.", sections:[{title:"INSPECT / TALK",paragraphs:["Inspect is always available and does not consume a combat action. During combat it describes the Player, active party, and enemies in plain language, including their condition and recognizable active effects.","During Talk encounters it repeats the target's exact requested items and current mood without changing or rerolling the demand."]},{title:"GUARD",paragraphs:["Guard consumes the Player's action. Incoming damage is capped at 1 per hit during the following Enemy turn. Guard expires at round end. Brawler uses Pummel and Gambler uses Take Cover instead of this shared Guard action."]},{title:"CALL / DISMISS",paragraphs:["When a Charm is in Inventory, Call summons its stored Yōma into an empty Companion slot for exactly 3 MP. It does not consume Talismans or additional MP. Dismiss is the paired command. Dog's recovery follows his own Companion rules."]}]},
{ id:"PLAYER_STATS", title:"Player Stats", intro:"All four primary stats begin at 1. Each inherently adds to damage in its assigned category through an additive stat contribution.", sections:[{title:"PRIMARY STATS",bullets:["WIT — Spell damage: adds WIT × 0.10 to Player Spell base damage.","SOUL — Discipline damage: adds SOUL × 0.10 to Discipline ability base damage.","HUMANITY — Companion damage: adds HUMANITY × 0.10 to Companion attack and ability base damage.","MIGHT — Class Ability damage: adds MIGHT × 0.10 to Player Class Ability base damage."]},{title:"HOW SCALING WORKS",paragraphs:["Final Damage = Base Damage + (Relevant Stat × 0.10). This contribution is additive, not a multiplier of base damage. A relevant stat of 1 adds 0.1 damage; 10 adds 1; 20 adds 2. Only the stat assigned to that damage category contributes."]}]},
{ id:"LEVEL_UP", title:"Level Up and Experience", intro:"Every Player level applies the same growth transaction to every class.", sections:[{title:"GROWTH PER LEVEL",bullets:["One randomly selected primary stat increases by 1–3.","Maximum HP independently increases by either 1 or 3.","Maximum MP independently increases by either 1 or 2.","After the increases are applied, current HP and MP are both restored to their new maximums."]},{title:"EXPERIENCE THRESHOLD",paragraphs:["XP required for the next level is Player Level + (Dog Form × the lowest of the Player's four primary stats). If one XP award grants multiple levels, the complete growth transaction is applied once per level."]}]},
{ id:"CLASSES_DISCIPLINES", title:"Classes and Disciplines", intro:"A Player class defines a combat identity and grants access to its class abilities and discipline catalogue.", sections:[{title:"CLASS ABILITIES",paragraphs:["Class Abilities belong to the selected class. MIGHT governs their damage when an individual ability specifies that scaling."]},{title:"DISCIPLINES",paragraphs:["Disciplines group specialized skills within a class. All disciplines belonging to the selected class are available together in the Discipline sidebar. SOUL governs Discipline damage where a skill specifies that scaling."]},{title:"SPELLBOOK SPELLS",paragraphs:["Learned Spellbook Spells are separate Player actions, not class abilities or discipline skills. WIT governs Spell damage where a Spell specifies that scaling."]}]}
]},
{ id:"COMBAT", label:"COMBAT", topics:[
{ id:"TURN_ORDER", title:"Turn Order", intro:"Combat proceeds through a repeating sequence of Player, Companion, and Enemy actions.", sections:[{title:"ROUND SEQUENCE",bullets:["Player phase.","Companion phase.","Enemy phase.","Round-end effects.","The next Player phase begins."]},{title:"ACTIONS AND EFFECTS",paragraphs:["An ability's action cost, resource cost, target, chance, duration, and effect are determined by that ability's own rules. An ability is usable only when its eligibility and execution rules permit it."]}]},
{ id:"ACTION_TYPES", title:"Combat Action Types", intro:"Combat distinguishes actions by who owns them and which rule set governs their effects.", sections:[{title:"PLAYER ACTIONS",bullets:["Class Ability — belongs to the current Player class.","Discipline Ability — belongs to a discipline of the current Player class.","Spellbook Spell — a learned Player Spell.","Item or other action — available only when an explicit action rule supports it."]},{title:"COMPANION AND ENEMY ACTIONS",paragraphs:["Yōma and Companions use their own skill catalogues and execution rules. A catalogue entry alone does not mean a skill is executable in every situation."]}]},
{ id:"INSPECT_GUARD", title:"Inspect and Guard", intro:"Inspect provides a free plain-language assessment; Guard is a defensive action.", sections:[{title:"INSPECT",paragraphs:["Inspect does not consume an action. It reports the Player, active party members, and enemies as fallen, near defeat, badly wounded, wounded, in good condition, or still standing, and identifies recognizable active effects. It does not expose numerical values or internal status terminology."]},{title:"GUARD",paragraphs:["Player Guard consumes the Player's action and caps incoming damage at 1 per hit during the following Enemy turn. Brawler uses Pummel and Gambler uses Take Cover instead. This shared Guard action is distinct from Brawler's Guard stance. Companion Guard is inherent to Dog, Hound, and summoned friendly Charm Yōma and can be selected only on that Companion's own turn."]}]},
{ id:"DEFEAT_RETRY", title:"Defeat and Retry", intro:"A Player defeat ends the battle and presents the defeat screen.", sections:[{title:"RETRY",paragraphs:["Retry restores the encounter's original opening participant state, including opening vitals and battle conditions, then starts again at round 1 in the Player phase."]},{title:"RETURN TO MAIN MENU",paragraphs:["Return to Main Menu asks for Yes or No confirmation. No leaves the defeated session unchanged. Yes resets the gameplay session, including Player identity and class, progression, resources, Inventory, Equipment, Conditions, and session counters."]},{title:"DEFEATED PARTICIPANTS",paragraphs:["A participant at 0 HP cannot be revived during the encounter, except Hunter's Hound can recover in human form by using Eat. Defeated persistent Dog and Hunter's Hound remain defeated after victory; battle completion does not restore Companions. Summoned Charm Yōma and explicitly destroyed Companions follow separate rules. A future map-placed special room is planned as the replacement recovery solution; its rules are not yet designed."]}]}
]},
{ id:"COMPANIONS", label:"COMPANIONS", topics:[
{ id:"PARTY_SLOTS", title:"The Companion Party", intro:"The party interface reserves two Companion positions alongside the Player.", sections:[{title:"PARTY POSITIONS",paragraphs:["The Player slot is followed by Companion slot 1 and Companion slot 2. All three positions remain visible whether occupied or vacant. Class, Discipline, and Companion data fill these positions without changing their order."]},{title:"COMMANDS",paragraphs:["The active actor's slot is highlighted and its command menu appears beside that slot. Each Companion acts during the Companion phase according to its own turn and available abilities."]}]},
{ id:"CALL_DISMISS", title:"Calling and Dismissing Yōma", intro:"A physical Yōma Charm stores a Yōma that can be summoned into the party.", sections:[{title:"CALL",paragraphs:["Call is available when a Charm is in Inventory and a Companion slot is vacant. Select CALL on the desired vacant slot and choose a Charm. The summon costs exactly 3 Player MP and consumes no Talisman."]},{title:"DURABILITY",paragraphs:["A physical Charm loses one durability use per battle in which it is summoned, regardless of repeated summons during that same battle. Master Charms are permanent; finite Charms are removed when their remaining durability reaches zero after battle."]}]},
{ id:"DOG", title:"Dog", intro:"Dog is the Dosa's persistent Companion and has his own progression, commanded actions, and a dedicated Discipline tab.", sections:[
{title:"COMMAND ACTIONS",paragraphs:["Dog's commanded Yōma actions are Gnash and Swipe, using their Yōma Ledger definitions. For Dosa, Dark-dominant Gnash consumes all Dark and has a 20% chance to land a second free hit; Light-dominant Gnash consumes all Light and has a 20% chance to restore 1 Player HP when it deals damage. Balanced or Neutral Gnash is unchanged. Dosa Light and Dark are opposing balances: each gain subtracts the same amount from the other side; equal values are Neutral. Both cap at 5; remaining at either cap for two complete Player turns causes 1 backlash damage at the following Player-turn start and resets both balances. Embody is Dog's balance attunement command. It requires Light or Dark to dominate and remains active until that dominance shifts. Light Embody restores 1 HP at the start of each Dog turn and adds damage equal to Player Humanity × 0.100. Dark Embody adds 1 damage and costs Dog 1 HP at the start of each Dog turn."]},
{title:"DOG'S DISCIPLINE",paragraphs:["The tab presents a wolf silhouette filled grey while Neutral, purple while Dark dominates, and white while Light dominates. Brace retains its existing combat behavior. Transfer unlocks at Dog Form 5 and equips a physical Spellbook Condition in Dog's single slot, with Condition selection and Yes/No replacement confirmation when required."]},
{title:"AUTOMATIC HIBERNATE",paragraphs:["Hibernate remains automatic after Dog is defeated. During combat, Dog recovers 25% of maximum HP on each Dog turn and immediately revives at 50% HP with a free Swipe. Outside combat, Dog recovers 1 HP per successful world movement step and revives at 50% HP without an automatic action."]},
{title:"TRANSFER",paragraphs:["At Form 5, while Dog is present, a physical Spellbook can be transferred without READ acquisition. Multi-Condition Spellbooks present a selection prompt. Replacing an occupied slot requires Yes/No confirmation: Yes consumes the incoming Spellbook and replaces the current slot; No preserves both."]}
]},
{ id:"HOUND", title:"Hunter's Hound", intro:"Hound is Hunter's class Companion, a werebeast with wolf and human forms.", sections:[{title:"WOLF FORM",paragraphs:["Wolf form offers Guard, Roar, and Swipe. Wolf form cannot regenerate HP normally."]},{title:"HUMAN FORM",paragraphs:["At 0 HP Hound changes to human form. Human form offers Guard and Eat; Revert becomes available once Hound reaches 50% of maximum HP. Eat is human-form only and can restore Hound HP by leeching from a living enemy."]},{title:"HUNT IS HUNTER'S DISCIPLINE",paragraphs:["Bodyguard, Assault, and Poach belong to Hunter's Hunt discipline, not Hound's Companion skill set. On a successful battle victory, a defeated persistent Hound returns at 1 HP in human form."]}]},
{ id:"CHARM_YOMA", title:"Summoned Charm Yōma", intro:"A summoned Charm Yōma is a temporary battle participant created from a physical Charm.", sections:[{title:"SUMMONED PARTY MEMBER",paragraphs:["A summoned Yōma occupies a Companion slot and acts according to its established profile and runtime behavior. Its presence does not make it a permanent Companion record."]},{title:"CHARM AND SUMMON ARE DISTINCT",paragraphs:["The physical Charm remains in Inventory while its Yōma is summoned. Battle cleanup removes the temporary participant; Charm durability is resolved at battle completion. Charm Yōma are temporary summons and do not use persistent Companion recovery."]}]}
]},
{ id:"EXPLORATION", label:"EXPLORATION", topics:[
{ id:"MOVEMENT_ENCOUNTERS", title:"Movement and Encounters", intro:"Exploration movement advances the world and contributes to encounter checks.", sections:[{title:"MOVEMENT STEPS",paragraphs:["Successful movement steps are recorded by the world system. Blocked movement and turning do not count as a successful movement step. Movement and turning are blocked while a battle is active."]},{title:"RANDOM ENCOUNTERS",paragraphs:["Successful steps feed the encounter system's randomized movement threshold. Active exploration Conditions may modify movement-step effects or encounter progress. Temperance restores 1 MP per successful step and advances the randomized encounter threshold twice as fast for four steps."]}]},
{ id:"WORLD_MAP", title:"World Maps and Transitions", intro:"The active map defines the terrain and authored connections available during a run.", sections:[{title:"MAP DISPLAY",paragraphs:["The World Map panel shows the active map and updates when the world changes. Its status ticker displays Player Level, carried Key count, Gold, and the current location label."]},{title:"STAIRS AND AREA TRANSITIONS",paragraphs:["Authored UP/DN stairs and Area Transitions can connect maps or floors. Activating a valid transition replaces the active world and places the Player at the destination. Ordinary map transitions do not reset Player progression, Inventory, Equipment, or session encounter counters."]},{title:"MAP-LOCAL STATE",paragraphs:["Map-authored Yōma and inspect targets are recreated when a map is loaded. Map-local manifestation progress and room key-drop assignments are not independently saved between visits."]}]},
{ id:"TALK_ENCOUNTERS", title:"Talk Encounters", intro:"Talk encounters are noncombat interactions with registered Talkers.", sections:[{title:"INSPECT AND DEMANDS",paragraphs:["Inspect starts a Talk encounter and repeats the Talker's exact stored offering and current mood. A requested Spellbook is identified by its specific name. The demand does not reroll when inspected again."]},{title:"PLAYER CHOICES",bullets:["Give — opens Inventory; only the exact requested offering resolves the encounter.","Refuse — ends the interaction negatively.","Attack — ends neutrally with the Talker's response; no attack, skill, or combat effect executes.","Shop — available for the Old Hag and opens her accessory storefront."]}]}
]},
{ id:"ITEMS", label:"ITEMS & EQUIPMENT", topics:[
{ id:"SPELLBOOKS", title:"Spellbooks", intro:"Spellbooks are physical inventory items that can teach a Player Spell or activate a Condition.", sections:[{title:"READ",paragraphs:["READ checks the selected Spellbook for an available Player-eligible Spell or unacquired Condition, then randomly selects one valid outcome. Dog-exclusive Spells are not taught to the Player. The physical book is consumed only when a valid outcome exists; if no outcomes remain, the book is retained."]},{title:"CONDITIONS",paragraphs:["A Condition result activates on the Player and is recorded as acquired. Its defined movement-step or combat-turn duration advances in the appropriate context. Conditions expire according to their own rules and may then be acquired again."]}]},
{ id:"CHARMS", title:"Yōma Charms", intro:"A Charm is a physical item that stores a Yōma for summoning.", sections:[{title:"ACQUISITION",paragraphs:["Charms are acquired from the General Merchant using the Tarot category and quantity required by the offer. Each merchant offer receives a session-fixed rarity and crafting cost."]},{title:"RARITY AND DURABILITY",bullets:["Apprentice — 2 regular Tarots; 3 summoned battles.","Novice — 5 regular Tarots; 7 summoned battles.","Herald — 3 Lucky Tarots; 10 summoned battles.","Master — 5 Lucky Tarots; no finite durability."]},{title:"BATTLE USE",paragraphs:["Summoning marks the physical Charm for the current encounter. Repeated use of the same Charm in one battle does not spend additional durability. A finite Charm loses one use when that battle completes."]}]},
{ id:"TAROTS", title:"Tarots and Lucky Tarots", intro:"Tarots are inventory items used for fusion and crafting.", sections:[{title:"FUSE TAROTS",paragraphs:["Any Player can fuse two different regular Tarots from Inventory outside battle into one Lucky Tarot. The preview shows both stored skills at equal 50/50 odds; fusion consumes both input Tarots. Lucky Tarots cannot be used as fusion inputs."]},{title:"OTHER USES",paragraphs:["Tarots and Lucky Tarots are also used to craft physical Yōma Charms according to each merchant offer's rarity and crafting cost."]}]},
{ id:"INVENTORY_EQUIPMENT", title:"Inventory and Equipment", intro:"Inventory stores physical items; Equipment stores items currently assigned to Player equipment slots.", sections:[{title:"INVENTORY",paragraphs:["Physical Spellbooks, Charms, Tarots, keys, and other acquired items are recorded as inventory entries. Item-specific actions operate on the selected item."]},{title:"EQUIPMENT",paragraphs:["Equipping moves an item from Inventory into a compatible Equipment slot. Unequipping returns it to Inventory. Equipped STAT and vitality bonuses are calculated from current equipment. The current accessory system supports two Ring positions and one position for each other defined accessory slot."]}]}
]}
]);

function escapeHelpText(value) {
    return String(value ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
function renderHelpArticle(category, topic) {
    const sections = (topic.sections || []).map(section => {
        const paragraphs = (section.paragraphs || []).map(p => `<p>${escapeHelpText(p)}</p>`).join("");
        const bullets = (section.bullets || []).map(item => `<li>${escapeHelpText(item)}</li>`).join("");
        return `<section class="xan-help-article-section"><h4>${escapeHelpText(section.title)}</h4>${paragraphs}${bullets ? `<ul>${bullets}</ul>` : ""}</section>`;
    }).join("");
    return `<article class="xan-help-article" aria-labelledby="xan-help-article-title"><p class="xan-help-article-kicker">${escapeHelpText(category.label)} // REFERENCE</p><h3 id="xan-help-article-title">${escapeHelpText(topic.title)}</h3><p class="xan-help-article-intro">${escapeHelpText(topic.intro)}</p>${sections}</article>`;
}
function renderHelpPage() {
    const category = HELP_LIBRARY.find(item => item.id === state.helpCategory) || HELP_LIBRARY[0];
    const topic = category.topics.find(item => item.id === state.helpTopic) || category.topics[0];
    state.helpCategory = category.id;
    state.helpTopic = topic.id;
    const tabs = HELP_LIBRARY.map(item => `<button class="xan-help-tab" type="button" data-help-category="${item.id}" aria-selected="${item.id === category.id}">${item.label}</button>`).join("");
    const entries = category.topics.map(item => `<button class="xan-help-topic" type="button" data-help-topic="${item.id}" aria-current="${item.id === topic.id ? "page" : "false"}">${escapeHelpText(item.title)}</button>`).join("");
    return `<section class="xan-menu-copy"><h2>HELP // FIELD REFERENCE</h2><p>Browse the field guide by subject. Choose a category, then select an entry to read its rules and systems.</p></section><nav class="xan-help-tabs" aria-label="Help categories">${tabs}</nav><div class="xan-help-library"><nav class="xan-help-index" aria-label="Reference entries"><p class="xan-help-index-label">${category.label} // ENTRIES</p>${entries}</nav>${renderHelpArticle(category, topic)}</div><button class="xan-menu-button" type="button" data-menu-action="BACK"><span>RETURN TO MAIN MENU</span><span>←</span></button>`;
}
function renderMenuScreen(screen) {
    const content = state.root?.querySelector('[data-role="menu-content"]');
    if (!content) return;

    state.menuScreen = screen;
    const menuPanel = state.root?.querySelector(".xan-menu-panel");
    menuPanel?.classList.toggle("is-character-select", screen === "CHARACTER");
    menuPanel?.classList.toggle("is-map-select", screen === "MAP");
    menuPanel?.classList.toggle("is-help", screen === "HELP");

    if (screen === "CHARACTER") {
        content.innerHTML = renderCharacterSelect();
        return;
    }

    if (screen === "MAP") {
        content.innerHTML = renderMapSelect();
        if (state.menuSelectedMapId) renderSelectedMapPreview(state.menuSelectedMapId);
        return;
    }

    if (screen === "HELP") {
        content.innerHTML = renderHelpPage();
        return;
    }

    const pages = {
        ABOUT: {
            title: "ABOUT XANADU",
            body: "Xanadu is a first-person fantasy exploration game. Its world is assembled from authored maps and connected gameplay systems.",
            back: true
        },
        QUIT: {
            title: "LEAVE XANADU",
            body: "A browser game cannot close its own tab unless it was opened by script. You may close this browser tab to leave the game.",
            back: true
        }
    };

    if (screen === "MAIN") {
        content.innerHTML = `
            <nav class="xan-menu-actions" aria-label="Main menu">
                <button class="xan-menu-button" type="button" data-menu-action="MAP"><span>SELECT MAP // DEBUG</span><span>01</span></button>
                <button class="xan-menu-button" type="button" data-menu-action="CHARACTER"><span>CHARACTER SELECT</span><span>02</span></button>
                <button class="xan-menu-button" type="button" data-menu-action="HELP"><span>HELP</span><span>03</span></button>
                <button class="xan-menu-button" type="button" data-menu-action="ABOUT"><span>ABOUT</span><span>04</span></button>
                <button class="xan-menu-button" type="button" data-menu-action="QUIT"><span>QUIT GAME</span><span>05</span></button>
            </nav>`;
        return;
    }

    const page = pages[screen];
    if (!page) return;
    content.innerHTML = `
        <section class="xan-menu-copy">
            <h2>${page.title}</h2>
            <p>${page.body}</p>
        </section>
        <button class="xan-menu-button" type="button" data-menu-action="BACK"><span>RETURN TO MAIN MENU</span><span>←</span></button>`;
}

async function loadMenuBackground() {
    const image = state.root?.querySelector('[data-role="menu-map-background"]');
    const label = state.root?.querySelector('[data-role="menu-map-label"]');
    if (!image || !label) return;

    try {
        const mapAsset = window.XANADU_RUNTIME?.getAsset?.("worldMap");
        const mapId = mapAsset?.id;
        if (typeof mapId !== "string" || !/^[A-Za-z0-9_-]+$/.test(mapId)) {
            throw new Error("The selected world map is unavailable.");
        }

        if (mapAsset.archiveSource && typeof mapAsset.dungeonId === "string" && mapAsset.dungeonId) {
            await ensureXmapPreviewSnapshot({
                dungeonId: mapAsset.dungeonId,
                archiveUrl: mapAsset.archiveSource
            });
            const snapshot = await getCachedXmapSnapshot(mapAsset.dungeonId);
            if (!snapshot) throw new Error("The XMAP Preview Floor snapshot is unavailable.");
            const objectUrl = URL.createObjectURL(snapshot);
            if (state.menuMapObjectUrl) URL.revokeObjectURL(state.menuMapObjectUrl);
            state.menuMapObjectUrl = objectUrl;
            image.src = objectUrl;
        } else {
            const mapUrl = new URL(`../03_GEOMETRY/MAPS/${mapId}.bmp`, import.meta.url);
            const mapResponse = await fetch(mapUrl);
            if (!mapResponse.ok) throw new Error(`Map "${mapId}" request failed (HTTP ${mapResponse.status}).`);
            image.src = mapUrl.href;
        }

        image.addEventListener("error", () => {
            label.textContent = "MAP BACKDROP UNAVAILABLE";
        }, { once: true });
        state.menuMapId = mapId;
        label.textContent = `MAP BACKDROP // ${mapId.toUpperCase()}`;
    } catch (error) {
        label.textContent = "MAP BACKDROP UNAVAILABLE";
        console.warn("[XANADU] Main menu map backdrop unavailable:", error);
    }
}

function closeProductContext() {
    const context = state.root?.querySelector(".xan-product-body.is-open");
    if (!context) {
        state.root?.querySelectorAll(".xan-product.selected").forEach(card => card.classList.remove("selected"));
        return;
    }
    context.classList.remove("is-open");
    const owner = context.__xanOwnerCard;
    if (owner && state.root.contains(owner)) {
        owner.appendChild(context);
        owner.classList.remove("selected");
    } else {
        context.remove();
    }
    context.__xanOwnerCard = null;
}

function positionProductContext() {
    const context = state.root?.querySelector(".xan-product-body.is-open");
    if (!context) return;
    const owner = context.__xanOwnerCard;
    if (!owner || !state.root.contains(owner)) {
        closeProductContext();
        return;
    }

    const anchor = owner.getBoundingClientRect();
    const bounds = context.getBoundingClientRect();
    const width = bounds.width || 220;
    const height = bounds.height || 120;
    const gap = 12;
    let left = anchor.right + gap;
    if (left + width > window.innerWidth - 8) left = anchor.left - width - gap;
    left = Math.max(8, Math.min(left, window.innerWidth - width - 8));
    let top = anchor.top;
    if (top + height > window.innerHeight - 8) top = window.innerHeight - height - 8;
    top = Math.max(8, Math.min(top, window.innerHeight - height - 8));
    context.style.left = left + "px";
    context.style.top = top + "px";
}

function openProductContext(card) {
    closeProductContext();
    const context = card.querySelector(":scope > .xan-product-body");
    if (!context) return;
    card.classList.add("selected");
    context.__xanOwnerCard = card;
    state.root.appendChild(context);
    context.classList.add("is-open");
    positionProductContext();
}

function handleProductContextDocumentClick(event) {
    const context = state.root?.querySelector(".xan-product-body.is-open");
    if (!context) return;
    const target = event.target;
    if (target instanceof Node && context.contains(target)) return;
    const card = target instanceof Element ? target.closest(".xan-product") : null;
    if (card && state.root.contains(card)) return;
    if (!state.root.contains(target)) closeProductContext();
}

function dispatchMenuAudio(eventName) {
    const router = window.XANADU_AUDIO_EVENT_ROUTER;
    if (!router || typeof router.dispatch !== "function") return;
    Promise.resolve(router.dispatch(eventName)).catch(error =>
        console.warn("[XANADU] Menu audio dispatch failed.", error)
    );
}

let menuAudioTarget = null;

function handleMenuAudioNavigation(event) {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const control = target.closest(".xan-menu-button");
    if (!state.menuActive || !control || !state.root.contains(control) || control.disabled || menuAudioTarget === control) return;
    menuAudioTarget = control;
    dispatchMenuAudio("presentation.front-end.menu.navigated");
}

function handleMenuAudioExit(event) {
    const related = event.relatedTarget;
    if (!(related instanceof Node) || !event.currentTarget.contains(related)) {
        menuAudioTarget = null;
    }
}

function handleMenuAudioDisabledAttempt(event) {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const control = target.closest(".xan-menu-button:disabled, .xan-menu-button[aria-disabled=true]");
    if (!state.menuActive || !control || !state.root.contains(control)) return;
    dispatchMenuAudio("presentation.front-end.menu.item.disabled");
}

function handleClick(event) {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const menuSelectionButton = target.closest(".xan-menu-button:not([data-menu-action])");
    if (state.menuActive && menuSelectionButton && state.root.contains(menuSelectionButton) && !menuSelectionButton.disabled) {
        dispatchMenuAudio("presentation.front-end.menu.item.selected");
    }
    const utilityTab = target.closest("[data-utility-tab]");
    if (utilityTab && state.root.contains(utilityTab)) {
        state.utilityBoxTab = utilityTab.dataset.utilityTab === "COMBAT_DATA" ? "COMBAT_DATA" : "EVENT_LOG";
        for (const button of state.root.querySelectorAll("[data-utility-tab]")) button.classList.toggle("active", button.dataset.utilityTab === state.utilityBoxTab);
        for (const view of state.root.querySelectorAll("[data-utility-view]")) view.hidden = view.dataset.utilityView !== state.utilityBoxTab;
        if (state.utilityBoxTab === "COMBAT_DATA") renderCombatData();
        return;
    }
    const logBookToggle = target.closest("[data-logbook-toggle]");
    if (logBookToggle && state.root.contains(logBookToggle)) { state.logBookOpen = !state.logBookOpen; renderLogBook(); return; }
    const audioToggle = target.closest("[data-audio-toggle]");
    if (audioToggle && state.root.contains(audioToggle)) {
        state.logBookOpen = false;
        state.activeService = "OPTIONS";
        state.optionsSubmenu = "AUDIO";
        state.serviceTrayOpen = true;
        renderPanel();
        audioToggle.setAttribute("aria-expanded", "true");
        return;
    }
    const audioMute = target.closest("[data-audio-mute]");
    if (audioMute && state.root.contains(audioMute)) {
        const audio = window.XANADU_AUDIO_AUTHORITY;
        if (audio?.setMuted) {
            const muted = !Boolean(audio.getStatus?.()?.muted);
            audio.setMuted(muted);
            audioMute.textContent = muted ? "MUTED" : "MUTE";
            audioMute.setAttribute("aria-pressed", String(muted));
        }
        return;
    }
    if (target.closest("[data-logbook-close]") && state.root.contains(target.closest("[data-logbook-close]"))) { state.logBookOpen = false; renderLogBook(); return; }
    const logBookTab = target.closest("[data-logbook-tab]");
    if (logBookTab && state.root.contains(logBookTab)) { state.logBookTab = logBookTab.dataset.logbookTab; renderLogBook(); if (state.logBookTab === "UI/UX") loadUiuxLogs().catch(error => console.warn("[XANADU] UI/UX log could not be loaded.", error)); return; }
    const diagnosticsCapture=target.closest("[data-diagnostics-capture]");if(diagnosticsCapture&&state.root.contains(diagnosticsCapture)){setDiagnosticsCapture(!state.diagnosticsCapture);return;}
    const diagnosticsDownload=target.closest("[data-diagnostics-download]");if(diagnosticsDownload&&state.root.contains(diagnosticsDownload)){diagnosticsDownload.disabled=true;downloadDiagnosticLogs().catch(error=>console.error("[XANADU] Log export failed.",error)).finally(()=>{if(diagnosticsDownload.isConnected)diagnosticsDownload.disabled=false;});return;}
    const diagnosticsRefresh=target.closest("[data-diagnostics-refresh]");if(diagnosticsRefresh&&state.root.contains(diagnosticsRefresh)){diagnosticsRefresh.disabled=true;refreshFromAuthorities().then(()=>{state.logBookTab="Diagnostics";renderLogBook();}).catch(error=>{console.error("[XANADU] Log cache refresh failed.",error);diagnosticsRefresh.disabled=false;});return;}
    const runtimeSegment = target.closest("[data-runtime-segment]");
    if (runtimeSegment && state.root.contains(runtimeSegment)) { state.runtimeSegment = runtimeSegment.dataset.runtimeSegment; renderLogBook(); return; }
    const battleLogTab = target.closest("[data-battle-log-tab]");
    if (battleLogTab && state.root.contains(battleLogTab)) { state.battleLogTab = battleLogTab.dataset.battleLogTab; renderLogBook(); return; }
    const worldReference = target.closest("[data-world-object-reference]");
    if (worldReference && state.root.contains(worldReference)) { const success = state.world?.highlightObject?.(worldReference.dataset.worldObjectReference); if (!success) console.warn("[XANADU] World object reference is no longer available:", worldReference.dataset.worldObjectReference); return; }
    const refreshButton = target.closest("[data-logbook-refresh]");
    if (refreshButton && state.root.contains(refreshButton)) { refreshButton.disabled = true; refreshFromAuthorities().catch(error => { console.error("[XANADU] Live UI recovery failed.", error); refreshButton.disabled = false; }); return; }
    const optionsConfirm = target.closest("[data-options-confirm]");
    if (optionsConfirm && state.root.contains(optionsConfirm)) {
        const choice = optionsConfirm.dataset.optionsConfirm;
        const action = state.optionsSubmenu;
        if (choice === "YES" && action === "MENU") {
            const menuUrl = new URL(window.location.href);
            ["map", "class", "start"].forEach(parameter => menuUrl.searchParams.delete(parameter));
            window.history.replaceState(window.history.state, "", menuUrl.toString());
            emitCommand("session.returnToMenu");
            if (typeof window.refresh === "function") window.refresh();
            else window.location.reload();
        } else if (choice === "YES" && action === "RESET") {
            emitCommand("session.resetRun");
            state.activeService = null;
            state.optionsSubmenu = "MENU";
            render();
        } else {
            renderPanel();
        }
        return;
    }
    const optionsTab = target.closest("[data-options-tab]");
    if (optionsTab && state.root.contains(optionsTab)) {
        state.optionsSubmenu = optionsTab.dataset.optionsTab;
        renderPanel();
        return;
    }
    const doorAction = target.closest("[data-door-action]");
    if (doorAction && state.root.contains(doorAction)) {
        emitCommand(doorAction.dataset.doorCommand || (doorAction.dataset.doorAction === "YES" ? "door.confirmUseKey" : "door.decline"));
        return;
    }
    const mapToggle=target.closest("[data-minimap-toggle]");
    if(mapToggle&&state.root.contains(mapToggle)){if(state.minimapSuppressClick){state.minimapSuppressClick=false;event.preventDefault();return;}toggleMinimap(mapToggle.dataset.minimapToggle);return;}
    const sidebarToggle=target.closest("[data-sidebar-toggle]");if(sidebarToggle&&state.root.contains(sidebarToggle)){toggleDisciplineSidebar();return;}
    const logToggle = target.closest("[data-log-toggle]");
    if (logToggle && state.root.contains(logToggle)) {
        if (state.eventLogSuppressClick) {
            state.eventLogSuppressClick = false;
            event.preventDefault();
            return;
        }
        toggleEventLog(logToggle.dataset.logToggle);
        return;
    }
    const returnMenuConfirmation = target.closest("[data-death-confirm-action]");
    if (returnMenuConfirmation && state.root.contains(returnMenuConfirmation)) {
        const confirmation = state.root.querySelector('[data-role="return-menu-confirm"]');
        if (returnMenuConfirmation.dataset.deathConfirmAction === "NO") {
            if (confirmation) confirmation.hidden = true;
        } else if (returnMenuConfirmation.dataset.deathConfirmAction === "YES") {
            if (confirmation) confirmation.hidden = true;
            const menuUrl = new URL(window.location.href);
            ["map", "class", "start"].forEach(parameter => menuUrl.searchParams.delete(parameter));
            window.history.replaceState(window.history.state, "", menuUrl.toString());
            emitCommand("session.returnToMenu");
            if (typeof window.refresh === "function") {
                window.refresh();
            } else {
                window.location.reload();
            }
        }
        return;
    }

    const deathAction = target.closest("[data-death-action]");
    if (deathAction && state.root.contains(deathAction)) {
        if (deathAction.dataset.deathAction === "RETURN") {
            emitCommand("battle.returnToWorld");
        } else if (deathAction.dataset.deathAction === "RETRY") {
            emitCommand("battle.retry");
        } else if (deathAction.dataset.deathAction === "MENU") {
            const confirmation = state.root.querySelector('[data-role="return-menu-confirm"]');
            if (confirmation) confirmation.hidden = false;
        }
        return;
    }

    const openContext = state.root.querySelector(".xan-product-body.is-open");
    const clickedProduct = target.closest(".xan-product");
    if (openContext && !openContext.contains(target) &&
        !(clickedProduct && state.root.contains(clickedProduct))) {
        closeProductContext();
    }

    const mapSelectionButton = target.closest("[data-select-map]");
    if (mapSelectionButton && state.root.contains(mapSelectionButton)) {
        const mapId = mapSelectionButton.dataset.selectMap || "";
        const maps = window.XANADU_RUNTIME?.getAsset?.("mapLedger")?.maps || [];
        if (maps.includes(mapId)) {
            state.menuSelectedMapId = mapId;
            state.menuConfirmedMapId = null;
            renderMenuScreen("MAP");
        }
        return;
    }

    const legacyProfileButton = target.closest("[data-legacy-profile-current]");
    if (legacyProfileButton && state.root.contains(legacyProfileButton)) {
        const classId = String(state.data?.player?.class || "").trim().toLowerCase().replace(/[\s-]+/g, "_");
        legacyProfileButton.disabled = true;
        applyLegacyCharacterProfile(classId).catch(error => {
            state.characterProfileError = error?.message || "Legacy movement pairing failed.";
            console.error("[XANADU] Legacy character pairing failed.", error);
            renderMenuScreen("CHARACTER");
        });
        return;
    }

    const classSelectionButton = target.closest("[data-select-class]");
    if (classSelectionButton && state.root.contains(classSelectionButton)) {
        const classId = classSelectionButton.dataset.selectClass || "";
        if (!Object.prototype.hasOwnProperty.call(PLAYER_CLASS_ABILITIES, classId)) {
            return;
        }

        classSelectionButton.disabled = true;
        applyLegacyCharacterProfile(classId).catch(error => {
            state.characterProfileError = error?.message || "Legacy movement pairing failed.";
            console.error("[XANADU] Legacy character pairing failed.", error);
            renderMenuScreen("CHARACTER");
        });
        return;
    }

    const helpCategoryButton = target.closest("[data-help-category]");
    if (helpCategoryButton && state.root.contains(helpCategoryButton)) {
        const category = HELP_LIBRARY.find(item => item.id === helpCategoryButton.dataset.helpCategory);
        if (category) { state.helpCategory = category.id; state.helpTopic = category.topics[0]?.id || "WELCOME"; renderMenuScreen("HELP"); }
        return;
    }
    const helpTopicButton = target.closest("[data-help-topic]");
    if (helpTopicButton && state.root.contains(helpTopicButton)) {
        const category = HELP_LIBRARY.find(item => item.id === state.helpCategory) || HELP_LIBRARY[0];
        if (category.topics.some(item => item.id === helpTopicButton.dataset.helpTopic)) { state.helpTopic = helpTopicButton.dataset.helpTopic; renderMenuScreen("HELP"); }
        return;
    }

    const menuButton = target.closest("[data-menu-action]");
    if (menuButton && state.root.contains(menuButton)) {
        const action = menuButton.dataset.menuAction;
        if (state.menuActive) dispatchMenuAudio(action === "BACK"
            ? "presentation.front-end.menu.back"
            : "presentation.front-end.menu.confirmed");
        if (action === "START") {
            try {
                startSelectedGame();
            } catch (error) {
                console.error("[XANADU] Unable to start selected map:", error);
                const status = state.root.querySelector(".xan-map-select-empty");
                if (status) status.textContent = error.message;
            }
            return;
        }
        if (action === "BACK") {
            renderMenuScreen("MAIN");
            return;
        }
        renderMenuScreen(action);
        return;
    }

    const statusSessionToggle = target.closest("[data-status-session-toggle]");
    if (statusSessionToggle && state.root.contains(statusSessionToggle)) {
        state.statusSessionExpanded = !state.statusSessionExpanded;
        renderPanel();
        return;
    }

    const serviceGear = target.closest("[data-service-gear]");
    if (serviceGear && state.root.contains(serviceGear)) {
        state.serviceTrayOpen = !state.serviceTrayOpen;
        renderPanel();
        return;
    }

    const serviceButton = target.closest("[data-service]");
    if (serviceButton && state.root.contains(serviceButton)) {
        const requested = serviceButton.dataset.service;
        if (state.doorKeyInventoryMode) {
            if (requested === "BAG") {
                state.doorKeyInventoryMode = false;
                emitCommand("door.cancelKeySelection");
                state.inventoryCategory = "ALL";
                state.activeService = null;
                renderPanel();
            }
            return;
        }
        state.activeService = state.activeService === requested ? null : requested;
        renderPanel();
        return;
    }

    const serviceClose = target.closest("[data-service-close]");
    if (serviceClose && state.root.contains(serviceClose)) {
        if (state.doorKeyInventoryMode) {
            state.doorKeyInventoryMode = false;
            emitCommand("door.cancelKeySelection");
        }
        state.activeService = null;
        renderPanel();
        return;
    }

    const panelButton = target.closest("[data-panel]");
    if (panelButton && state.root.contains(panelButton)) {
        const requestedPanel = panelButton.dataset.panel;
        const nextPanel = requestedPanel === "FUSE TAROTS" ? "ABILITIES" : requestedPanel;
        if (requestedPanel === "FUSE TAROTS") state.fuseTarotsOpen = true;
        if (requestedPanel.startsWith(DISCIPLINE_PANEL_PREFIX) && !isPlayerDisciplinePanel(requestedPanel)) return;
        if (state.data.player?.class !== "dosa" &&
            ["DOG", "OCCULT", "PURIFICATION"].includes(requestedPanel)) return;
        if (requestedPanel === "HOUND" && state.data.player?.class !== "hunter") return;
        if (requestedPanel === "FUSE TAROTS" && isFusionBattleActive()) return;
        state.activePanel = nextPanel;
        state.activeService = null;
        renderPanel();
        return;
    }

    const categoryButton = target.closest("[data-merchant-category]");

    if (categoryButton && state.root.contains(categoryButton)) {
        state.merchantCategory = categoryButton.dataset.merchantCategory;
        renderPanel();
        return;
    }

    const inventoryCategoryButton = target.closest("[data-inventory-category]");
    if (inventoryCategoryButton && state.root.contains(inventoryCategoryButton)) {
        state.inventoryCategory = inventoryCategoryButton.dataset.inventoryCategory;
        renderPanel();
        return;
    }

    const commandButton = target.closest("[data-command]");

    if (
        commandButton &&
        state.root.contains(commandButton) &&
        !commandButton.disabled
    ) {
        const transferChoice = commandButton.dataset.transferCondition;
        if (transferChoice && state.pendingDogTransfer) {
            if (!state.pendingDogTransfer.options.some(option => option.id === transferChoice)) return;
            state.pendingDogTransfer.conditionId = transferChoice;
            if (state.data.dog?.spellbookConditionSlot) renderPanel();
            else submitDogTransfer();
            return;
        }
        const transferConfirm = commandButton.dataset.transferConfirm;
        if (transferConfirm && state.pendingDogTransfer) {
            submitDogTransfer(transferConfirm === "yes");
            return;
        }
        const command = commandButton.dataset.command || "";
        if (command === "gambler.bribeMenu") {
            state.gamblerBribeMenuOpen = !state.gamblerBribeMenuOpen;
            renderPanel();
            return;
        }
        if (command === "gambler.bribeMenu.close") {
            state.gamblerBribeMenuOpen = false;
            renderPanel();
            return;
        }
        if (command === "inventory.toggleFuseTarots") {
            state.fuseTarotsOpen = !state.fuseTarotsOpen;
            renderPanel();
            return;
        }
        if (command === "inventory.fuseTarots.submit") {
            const [first, second] = state.fuseTarotSlots;
            if (first === null || second === null || first === second) return;
            const valid = getInventoryItems();
            if (![first, second].every(index => valid.some(item => item.inventoryIndex === index && item.category === "TAROT" && typeof item.skill === "string" && item.skill.trim()))) return;
            state.fuseTarotSlots = [null, null];
            closeProductContext();
            emitCommand("inventory.fuseTarots." + first + "." + second);
            return;
        }
        if (command === "inventory.fuseTarots.clear") { state.fuseTarotSlots = [null, null]; renderPanel(); return; }
        const beginCharmCall = /^inventory\.callCharm\.(\d+)$/.exec(command);
        if (beginCharmCall) {
            state.pendingCharmCall = { inventoryIndex: Number(beginCharmCall[1]) };
            renderPanel();
            return;
        }
        const confirmCharmCall = /^inventory\.callCharm\.confirm\.(\d+)$/.exec(command);
        if (confirmCharmCall) {
            if (state.pendingCharmCall?.inventoryIndex !== Number(confirmCharmCall[1])) return;
            state.pendingCharmCall = null;
            closeProductContext();
            emitCommand("inventory.callCharm." + confirmCharmCall[1] + ".confirmed");
            return;
        }
        if (command === "inventory.callCharm.cancel") {
            state.pendingCharmCall = null;
            renderPanel();
            return;
        }
        if (command.startsWith("inventory.openSpellbook.")) {
            closeProductContext();
            state.selectedSpellbookIndex = Number(command.split(".").pop());
            state.spellbookReadView = false;
            renderPanel();
            return;
        }
        const action = commandButton.dataset.spellbookAction;
        if (action === "read" || action === "transfer") {
            closeProductContext();
            state.selectedSpellbookIndex = null;
            state.spellbookReadView = false;
            emitCommand(commandButton.dataset.command);
            return;
        }
        if (action === "close") {
            closeProductContext();
            state.selectedSpellbookIndex = null;
            state.spellbookReadView = false;
            renderPanel();
            return;
        }
        const selectedCommand = commandButton.dataset.command || "";
        if (startCombatTargeting(selectedCommand)) return;
        if (state.pendingCombatTargeting) endCombatTargeting();
        if (
            state.battle?.getState?.()?.phase === "active" &&
            state.activeCombatTurn?.kind === "player" &&
            !state.talkEncounter?.active &&
            /^(ability|spell)\./.test(selectedCommand)
        ) {
            const actorName = state.activeCombatTurn?.participant?.name || "PLAYER";
            const skillName = selectedCommand.split(/[.:]/)[1]?.replace(/_/g, " ").toUpperCase() || "SKILL";
            try { addLog(`${actorName} selects ${skillName}.`, "combat"); }
            catch (error) { console.warn("[XANADU] Could not publish combat skill message:", error); }
        }
        closeProductContext();
        emitCommand(selectedCommand);
        return;
    }

    const itemCard = target.closest(".xan-product");
    if (itemCard && state.root.contains(itemCard)) {
        const activeContext = state.root.querySelector(".xan-product-body.is-open");
        if (activeContext?.__xanOwnerCard === itemCard) {
            closeProductContext();
        } else {
            openProductContext(itemCard);
        }
    }
}

function handleFusionDragStart(event) {
    const target = event.target instanceof Element ? event.target : null;
    const transferCard = target?.closest("[data-transfer-source-index]");
    if (transferCard && state.root.contains(transferCard) && state.data.player?.class === "dosa" &&
        state.data.dog?.present === true && Number(state.data.dog?.form) >= 13) {
        event.dataTransfer?.setData("application/x-xanadu-spellbook", transferCard.dataset.transferSourceIndex);
        event.dataTransfer?.setData("text/plain", transferCard.dataset.transferSourceIndex);
        if (event.dataTransfer) event.dataTransfer.effectAllowed = "copy";
        return;
    }
    const card = target?.closest("[data-fusion-source-index]");
    if (!card || !state.root.contains(card) || isFusionBattleActive()) return;
    event.dataTransfer?.setData("text/plain", card.dataset.fusionSourceIndex);
    if (event.dataTransfer) event.dataTransfer.effectAllowed = "copy";
}

function handleFusionDragOver(event) {
    const target = event.target instanceof Element ? event.target : null;
    const transferSlot = target?.closest("[data-transfer-slot]");
    if (transferSlot && state.root.contains(transferSlot) && state.data.player?.class === "dosa" &&
        state.data.dog?.present === true && Number(state.data.dog?.form) >= 13) {
        event.preventDefault();
        if (event.dataTransfer) event.dataTransfer.dropEffect = "copy";
        transferSlot.classList.add("is-over");
        return;
    }
    const slot = target?.closest("[data-fuse-slot]");
    if (!slot || !state.root.contains(slot)) return;
    event.preventDefault();
    if (event.dataTransfer) event.dataTransfer.dropEffect = "copy";
    slot.classList.add("is-over");
}

function handleFusionDrop(event) {
    const target = event.target instanceof Element ? event.target : null;
    const transferSlot = target?.closest("[data-transfer-slot]");
    if (transferSlot && state.root.contains(transferSlot)) {
        event.preventDefault();
        transferSlot.classList.remove("is-over");
        const rawIndex = event.dataTransfer?.getData("application/x-xanadu-spellbook") ||
            event.dataTransfer?.getData("text/plain") || "";
        const index = rawIndex.trim() ? Number(rawIndex) : NaN;
        if (Number.isInteger(index)) beginDogTransfer(index);
        return;
    }
    const slot = target?.closest("[data-fuse-slot]");
    if (!slot || !state.root.contains(slot)) return;
    event.preventDefault();
    slot.classList.remove("is-over");
    if (isFusionBattleActive()) return;
    const index = Number(event.dataTransfer?.getData("text/plain"));
    const item = getInventoryItems().find(candidate => candidate.inventoryIndex === index);
    const slotIndex = Number(slot.dataset.fuseSlot);
    if (!Number.isInteger(index) || ![0,1].includes(slotIndex) || item?.category !== "TAROT" || typeof item.skill !== "string" || !item.skill.trim()) return;
    if (state.fuseTarotSlots[1 - slotIndex] === index) state.fuseTarotSlots[slotIndex] = null;
    else state.fuseTarotSlots[slotIndex] = index;
    renderPanel();
}

function handleInput(event) {
    const target = event.target;

    if (target instanceof HTMLInputElement && target.matches("[data-audio-volume]")) {
        const audio = window.XANADU_AUDIO_AUTHORITY;
        const bus = target.dataset.audioVolume;
        const value = Math.max(0, Math.min(1, Number(target.value) / 100));
        if (audio?.setVolume && audio.setVolume(bus, value)) {
            const output = target.parentElement?.querySelector("[data-audio-volume-value]");
            if (output) output.textContent = Math.round(value * 100) + "%";
        }
        return;
    }
    if (target instanceof HTMLInputElement && target.matches("[data-message-speed]")) { state.messageSpeed = Math.max(0.5, Math.min(2, Number(target.value) || 1)); const label=target.parentElement?.querySelector("span"); if(label) label.textContent="MESSAGE SPEED "+state.messageSpeed.toFixed(1)+"× "; for(const row of state.root.querySelectorAll(".xan-logbook-entry")) row.style.animationDuration=(350/state.messageSpeed)+"ms"; return; }
    if (target instanceof HTMLInputElement && target.matches("[data-minimap-opacity]")) {
        state.minimapOpacity = Math.max(0.25, Math.min(1, Number(target.value) / 100));
        const panel = state.root?.querySelector('[data-role="minimap-window"]');
        panel?.style.setProperty("--xan-minimap-opacity", String(state.minimapOpacity));
        return;
    }

    if (
        target instanceof HTMLInputElement &&
        (target.matches("[data-merchant-search]") ||
         target.matches("[data-inventory-search]"))
    ) {
        const inventorySearch = target.matches("[data-inventory-search]");
        const cursorPosition = target.selectionStart;
        if (inventorySearch) state.inventorySearch = target.value;
        else state.merchantSearch = target.value;
        renderPanel();
        const selector = inventorySearch ? "[data-inventory-search]" : "[data-merchant-search]";
        const replacement = state.root.querySelector(selector);
        replacement?.focus();
        if (cursorPosition !== null)
            replacement?.setSelectionRange(cursorPosition, cursorPosition);
    }
}

async function handleChange(event) {
    const target = event.target;
    if (target instanceof HTMLInputElement && target.matches("[data-character-profile-file]")) {
        const file = target.files?.[0];
        if (!file) return;
        try {
            const packageData = JSON.parse(await file.text());
            if (typeof state.world?.setCharacterProfilePackage !== "function") {
                throw new Error("World Authority does not expose paired Character Profile loading.");
            }
            const profile = state.world.setCharacterProfilePackage(packageData);
            if (!profile) throw new Error("World Authority did not return a validated paired Character Profile.");
            state.characterProfile = profile;
            state.characterProfileError = null;
            state.gameplay.updateState({
                player:{class:profile.classId,name:profile.identityName},
                dog:{present:profile.classId === "dosa"}
            });
            state.data = state.gameplay.getState();
            renderMenuScreen("CHARACTER");
        } catch (error) {
            state.characterProfileError = error?.message || "Character Profile package failed validation.";
            console.error("[XANADU] Character Profile package rejected.", error);
            renderMenuScreen("CHARACTER");
        } finally {
            target.value = "";
        }
        return;
    }
    if (target instanceof HTMLSelectElement && target.matches("[data-published-character-profile]")) {
        const profileId = target.value;
        if (!profileId) return;
        try {
            const ledger = window.XANADU_RUNTIME?.getAsset?.("characterProfileLedger");
            const packageData = ledger?.packages?.[profileId];
            if (!packageData) throw new Error("The selected published Character Profile is not present in the pinned Hero inventory.");
            if (typeof state.world?.setCharacterProfilePackage !== "function") {
                throw new Error("World Authority does not expose paired Character Profile loading.");
            }
            const profile = state.world.setCharacterProfilePackage(packageData);
            if (!profile) throw new Error("World Authority did not return a validated paired Character Profile.");
            state.characterProfile = profile;
            state.characterProfileError = null;
            state.gameplay.updateState({
                player:{class:profile.classId,name:profile.identityName},
                dog:{present:profile.classId === "dosa"}
            });
            state.data = state.gameplay.getState();
            renderMenuScreen("CHARACTER");
        } catch (error) {
            state.characterProfileError = error?.message || "Published Character Profile failed validation.";
            console.error("[XANADU] Published Character Profile rejected.", error);
            renderMenuScreen("CHARACTER");
        }
        return;
    }
    if (target instanceof HTMLInputElement && target.matches("[data-confirm-map]")) {
        state.menuConfirmedMapId = target.checked ? state.menuSelectedMapId : null;
        renderMenuScreen("MAP");
        return;
    }
    if (target instanceof HTMLSelectElement && target.matches("[data-inventory-sort]")) {
        state.inventorySort = target.value;
        renderPanel();
    }
}

/* =========================================================
   DATA API
   ========================================================= */

function setState(nextData = {}) {
    if (
        !nextData ||
        typeof nextData !== "object" ||
        Array.isArray(nextData)
    ) {
        throw new TypeError(
            "[XANADU] Interface state must be an object."
        );
    }

    if (!state.gameplay) {
        throw new Error(
            "[XANADU] Gameplay Authority is not connected."
        );
    }

    state.gameplay.updateState(nextData);
    state.data = state.gameplay.getState();
    render();

    return getState();
}

function patchState(nextData = {}) {
    return setState(nextData);
}

function getState() {
    return state.gameplay
        ? state.gameplay.getState()
        : state.data;
}

function getPanel() {
    return state.activeService || state.activePanel;
}

function setTalkEncounter(encounter = null) {
    state.talkEncounter = encounter && typeof encounter === "object"
        ? { ...encounter }
        : null;
    if (state.talkEncounter?.inventoryMode) {
        state.inventoryCategory = "ALL";
        state.inventorySearch = "";
        state.selectedSpellbookIndex = null;
        state.spellbookReadView = false;
    }
    if (state.root) render();
    return state.talkEncounter ? { ...state.talkEncounter } : null;
}

function setDoorPrompt(prompt = null) {
    state.doorPrompt = prompt && typeof prompt === "object" ? { ...prompt } : null;
    if (state.root) renderDoorPrompt();
    return state.doorPrompt ? { ...state.doorPrompt } : null;
}

function setInteractionButtonMode(mode = "INSPECT", target = null) {
    const requested=String(mode).toUpperCase();
    const label=["OPEN","TALK","DISARM","LOCKPICK","ANALYZE","EXTINGUISH","DEMOLISH","DISPEL","INTERACT"].includes(requested)?requested:"INSPECT";
    const button=state.root?.querySelector('[data-role="interaction-button"]');
    if(button){button.textContent=label;button.dataset.command=target?.id?"eye.action:"+target.id+":"+label:"ability.inspect";button.setAttribute("aria-label",label);button.title=label;}
    if(target)state.pendingEyeTarget={...target};else if(label==="INSPECT")state.pendingEyeTarget=null;
    return label;
}

function openDoorKeyInventory() {
    state.doorKeyInventoryMode = true;
    state.inventoryCategory = "KEY";
    state.inventorySearch = "";
    state.selectedSpellbookIndex = null;
    state.spellbookReadView = false;
    state.activeService = "BAG";
    if (state.root) renderPanel();
    return true;
}

function closeDoorKeyInventory() {
    state.doorKeyInventoryMode = false;
    state.inventoryCategory = "ALL";
    state.activeService = null;
    if (state.root) renderPanel();
    return true;
}

function setPanel(panel) {
    const requested = String(panel).toUpperCase();
    const normalized = requested === "FUSE TAROTS" ? "ABILITIES" : requested;
    if (requested === "FUSE TAROTS") state.fuseTarotsOpen = true;
    if (!ALL_PANELS.includes(requested) && !isPlayerDisciplinePanel(requested)) {
        throw new Error(`[XANADU] Unknown interface panel: ${panel}`);
    }

    if (normalized === "SESSION") {
        state.activeService = "STATUS";
        state.statusSessionExpanded = true;
    } else if (SERVICE_PANELS.includes(normalized)) {
        state.activeService = normalized;
        if (normalized !== "STATUS") state.statusSessionExpanded = false;
    } else {
        state.activePanel = normalized;
        state.activeService = null;
    }

    if (state.root) renderPanel();
    notifyPersistenceSubscribers("panel-selection");
    return SERVICE_PANELS.includes(normalized) ? state.activeService : state.activePanel;
}

function onCommand(callback) {
    if (typeof callback !== "function") {
        throw new TypeError(
            "[XANADU] Command listener must be a function."
        );
    }

    state.commandListeners.push(callback);

    return () => {
        const index = state.commandListeners.indexOf(callback);

        if (index !== -1) {
            state.commandListeners.splice(index, 1);
        }
    };
}

/* =========================================================
   RENDER
   ========================================================= */

function renderDoorPrompt() {
    if (!state.root) return;
    const existing = state.root.querySelector("[data-role=\"door-prompt\"]");
    if (!state.doorPrompt) {
        existing?.remove();
        return;
    }
    const overlay = existing || element("section", "xan-door-prompt");
    overlay.dataset.role = "door-prompt";
    overlay.setAttribute("role", "alertdialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.setAttribute("aria-label", "Locked door");
    clear(overlay);
    const card = element("div", "xan-door-prompt-card");
    card.appendChild(element("div", "xan-door-prompt-kicker", state.doorPrompt.kicker || "LOCKED DOOR"));
    card.appendChild(element("div", "xan-door-prompt-message", state.doorPrompt.message || "A locked door blocks the way."));
    card.appendChild(element("div", "xan-door-prompt-question", state.doorPrompt.question || "Use a key?"));
    const actions = element("div", "xan-door-prompt-actions");
    const yes = element("button", "", "YES");
    yes.type = "button";
    yes.textContent = state.doorPrompt.yesLabel || "YES";
    yes.dataset.doorAction = "YES";
    yes.dataset.doorCommand = state.doorPrompt.yesCommand || "door.confirmUseKey";
    const no = element("button", "", "NO");
    no.type = "button";
    no.textContent = state.doorPrompt.noLabel || "NO";
    no.dataset.doorAction = "NO";
    no.dataset.doorCommand = state.doorPrompt.noCommand || "door.decline";
    actions.append(yes, no);
    card.appendChild(actions);
    overlay.appendChild(card);
    if (!existing) state.root.appendChild(overlay);
}

function renderBattleResults() {
    const screen = state.root?.querySelector('[data-role="death-screen"]');
    if (!screen) return;
    const data = state.battleResultData || {};
    const outcome = data.outcome || "defeat";
    const victory = outcome === "victory";
    const title = screen.querySelector("#xan-death-title");
    const skull = screen.querySelector(".xan-death-skull");
    const subtitle = screen.querySelector('[data-role="battle-results-subtitle"]');
    const reason = screen.querySelector('[data-role="battle-result-reason"]');
    const content = screen.querySelector('[data-role="battle-results-content"]');
    const returnButton = screen.querySelector('[data-death-action="RETURN"]');
    const retryButton = screen.querySelector('[data-death-action="RETRY"]');
    if (title) title.textContent = victory ? "VICTORY" : "RUN RESULTS";
    if (skull) skull.hidden = victory;
    if (subtitle) subtitle.textContent = victory ? "COMBAT RESULTS" : "SESSION RECORD";
    if (reason) reason.textContent = state.battleResultReason || "";
    if (returnButton) returnButton.textContent = victory ? "CONTINUE" : "RETURN TO WORLD";
    if (retryButton) retryButton.hidden = victory;
    if (!content) return;
    content.replaceChildren();

    const addGroup = (heading, rows) => {
        const group = document.createElement("section");
        group.className = "xan-results-group";
        const label = document.createElement("h2");
        label.textContent = heading;
        group.appendChild(label);
        if (!rows.length) {
            const empty = document.createElement("p");
            empty.className = "xan-results-empty";
            empty.textContent = "None recorded.";
            group.appendChild(empty);
        } else {
            for (const [left, right] of rows) {
                const row = document.createElement("div");
                row.className = "xan-results-row";
                const name = document.createElement("span");
                const value = document.createElement("span");
                name.textContent = String(left);
                value.textContent = String(right);
                row.append(name, value);
                group.appendChild(row);
            }
        }
        content.appendChild(group);
    };

    if (victory) {
        const rewards = data.rewards || {};
        addGroup("REWARDS", [
            ["Experience earned", "+" + (Number(rewards.experience) || 0) + " XP"],
            ["Gold earned", "+" + (Number(rewards.gold) || 0)],
            ["Levels gained", Number(rewards.levelsGained) || 0],
            ["Current level", Number(rewards.level) || 1]
        ]);
        const loot = (Array.isArray(rewards.loot) ? rewards.loot : [])
            .filter(item => item.change !== "removed")
            .map(item => [item.name || "Unknown item", "+" + (Number(item.quantity) || 1)]);
        addGroup("LOOT ACQUIRED", loot);
    } else {
        const runtime = data.runtime || {};
        const session = runtime.session || {};
        const player = runtime.player || {};
        addGroup("SESSION ACTIVITY", [
            ["Steps taken", Number(session.steps) || 0],
            ["Enemies defeated", Number(session.enemiesKilled) || 0],
            ["Skills used", Number(session.skillsUsed) || 0],
            ["Spells cast", Number(session.spellsCast) || 0],
            ["Spells learned", Number(session.spellsLearned) || 0],
            ["Chests opened", Number(session.chestsOpened) || 0]
        ]);
        addGroup("PLAYER RECORD", [
            ["Level", Number(player.level) || 1],
            ["Experience", Number(player.experience) || 0],
            ["Gold", Number(player.gold) || 0],
            ["HP", (Number(player.hp) || 0) + " / " + (Number(player.maxHp) || 0)],
            ["MP", (Number(player.mp) || 0) + " / " + (Number(player.maxMp) || 0)]
        ]);
        const dog = runtime.dog || {};
        addGroup("DOG RECORD", [
            ["Form", Number(dog.form) || 0],
            ["HP", (Number(dog.hp) || 0) + " / " + (Number(dog.maxHp) || 0)],
            ["MP", (Number(dog.mp) || 0) + " / " + (Number(dog.maxMp) || 0)],
            ["GP", Number(dog.gp) || 0],
            ["Present", dog.present === false ? "No" : "Yes"]
        ]);
        const equipment = (Array.isArray(runtime.equipment) ? runtime.equipment : [])
            .map(item => [item.name || item.id || "Unknown item", item.slot || item.category || "EQUIPPED"]);
        addGroup("EQUIPMENT", equipment);
        const lootAcquired = (Array.isArray(runtime.lootAcquired) ? runtime.lootAcquired : [])
            .map(item => [
                item.name || item.id || "Unknown item",
                (Number(item.quantity) || 1) + " · " + String(item.source || "acquired")
            ]);
        addGroup("LOOT ACQUIRED THIS RUN", lootAcquired);
        const inventory = (Array.isArray(runtime.inventory) ? runtime.inventory : [])
            .map(item => [item.name || item.id || "Unknown item", Number(item.quantity ?? item.count ?? 1)]);
        addGroup("LOOT ON HAND", inventory);
        const rewards = runtime.encounterRewards || {};
        addGroup("FINAL ENCOUNTER", [
            ["Experience earned", (Number(rewards.experience) || 0) + " XP"],
            ["Gold earned", Number(rewards.gold) || 0]
        ]);
        const chronicle = (Array.isArray(runtime.log) ? runtime.log : [])
            .map(entry => [entry.type || "EVENT", entry.text || ""])
            .filter(([, message]) => Boolean(message));
        addGroup("SESSION CHRONICLE", chronicle);
    }
}

function render() {
    if (!state.root || !state.data) return;
    renderVitals();
    renderPanel();
    renderLog();
    renderCombatData();
    renderLogBook();
    renderTurnMenu();
    renderDoorPrompt();
    renderPressTurns();
    const deathScreen = state.root.querySelector('[data-role="death-screen"]');
    if (deathScreen) deathScreen.hidden = !state.deathScreenVisible;
    renderBattleResults();
}

/* =========================================================
   INITIALIZATION
   ========================================================= */

function initialize(context = {}) {
    if (
        state.status === "initialized" ||
        state.status === "started"
    ) {
        return state.root;
    }

    if (state.status === "failed") {
        throw state.error;
    }

    try {
        connectWorld(context);
        connectGameplay(context);
        connectBattle(context);
        connectCombatTargeting(context);

        const mount =
            context.mounts?.interface ||
            context.mount ||
            document.getElementById("interface-root");

        if (!mount) {
            throw new Error(
                "[XANADU] Interface mount #interface-root not found."
            );
        }

        if (!(mount instanceof HTMLElement)) {
            throw new TypeError(
                "[XANADU] Interface mount must be an HTML element."
            );
        }

        state.mount = mount;
        state.style = createStyles();
        document.head.appendChild(state.style);
        state.root = createInterface(mount);
        state.root.querySelector('[data-role="minimap-window"]')?.style.setProperty(
            "--xan-minimap-opacity", String(state.minimapOpacity)
        );
        const launchRequested = new URLSearchParams(window.location.search).get("start") === "1";
        state.menuActive = !launchRequested;
        state.menuScreen = "MAIN";
        state.menuSelectedMapId =
            new URLSearchParams(window.location.search).get("map") ||
            window.XANADU_RUNTIME?.getAsset?.("worldMap")?.id ||
            null;
        state.menuConfirmedMapId = null;
        state.root.classList.toggle("xan-menu-active", state.menuActive);
        if (launchRequested) {
            const cleanUrl = new URL(window.location.href);
            cleanUrl.searchParams.delete("start");
            window.history.replaceState(window.history.state, "", cleanUrl.toString());
        }
        loadMenuBackground();

        const canvas =
            context.mounts?.world ||
            context.worldCanvas ||
            document.getElementById("world-canvas");

        if (canvas) mountWorldCanvas(canvas);

        const clickHandler = event => handleClick(event);
        const inputHandler = event => handleInput(event);
        const changeHandler = event => handleChange(event);
        const productContextLayoutHandler = () => positionProductContext();
        const productContextDocumentClickHandler = event => handleProductContextDocumentClick(event);
        const serviceTrayDocumentClickHandler = event => handleServiceTrayDocumentClick(event);
        const serviceTrayMovementKeyHandler = event => handleServiceTrayMovementKey(event);
        const combatTargetingPointerMoveHandler = event => handleCombatTargetingPointerMove(event);
        const combatTargetingClickHandler = event => handleCombatTargetingClick(event);
        const combatTargetingKeydownHandler = event => handleCombatTargetingKeydown(event);
        const turnMenuLayoutHandler = () => renderTurnMenu();

        state.root.addEventListener("click", clickHandler);
        const fusionDragStartHandler = event => handleFusionDragStart(event);
        const fusionDragOverHandler = event => handleFusionDragOver(event);
        const fusionDropHandler = event => handleFusionDrop(event);
        state.root.addEventListener("dragstart", fusionDragStartHandler);
        state.root.addEventListener("dragover", fusionDragOverHandler);
        state.root.addEventListener("drop", fusionDropHandler);
        state.root.addEventListener("input", inputHandler);
        state.root.addEventListener("change", changeHandler);
        const persistenceObserverHandler = event => {
            notifyPersistenceSubscribers("interface-" + event.type);
        };
        state.root.addEventListener("click", persistenceObserverHandler);
        state.root.addEventListener("input", persistenceObserverHandler);
        state.root.addEventListener("change", persistenceObserverHandler);
        document.addEventListener("click", productContextDocumentClickHandler);
        document.addEventListener("click", serviceTrayDocumentClickHandler);
        document.addEventListener("keydown", serviceTrayMovementKeyHandler);
        document.addEventListener("pointermove", combatTargetingPointerMoveHandler);
        document.addEventListener("click", combatTargetingClickHandler, true);
        document.addEventListener("keydown", combatTargetingKeydownHandler, true);
        document.addEventListener("scroll", productContextLayoutHandler, true);
        window.addEventListener("resize", productContextLayoutHandler);
        const minimapDragStart = event => beginMinimapDrag(event);
        const minimapDragMove = event => moveMinimapDrag(event);
        const minimapDragEnd = () => endMinimapDrag();
        const eyeDragStart=event=>beginEyeDrag(event),eyeDragMove=event=>moveEyeDrag(event),eyeDragEnd=event=>endEyeDrag(event);
        state.root.addEventListener("pointerdown",eyeDragStart);document.addEventListener("pointermove",eyeDragMove);document.addEventListener("pointerup",eyeDragEnd);document.addEventListener("pointercancel",eyeDragEnd);
        state.root.addEventListener("pointerdown", minimapDragStart);
        document.addEventListener("pointermove", minimapDragMove);
        document.addEventListener("pointerup", minimapDragEnd);
        document.addEventListener("pointercancel", minimapDragEnd);
        const eventLogDragStart = event => beginEventLogDrag(event);
        const eventLogDragMove = event => moveEventLogDrag(event);
        const eventLogDragEnd = () => endEventLogDrag();
        state.root.addEventListener("pointerdown", eventLogDragStart);
        document.addEventListener("pointermove", eventLogDragMove);
        document.addEventListener("pointerup", eventLogDragEnd);
        document.addEventListener("pointercancel", eventLogDragEnd);
        window.addEventListener("resize", drawMinimap);

        state.listeners.push(
            {
                target: state.root,
                type: "click",
                handler: clickHandler
            },
            { target: state.root, type: "focusin", handler: handleMenuAudioNavigation },
            { target: state.root, type: "focusout", handler: handleMenuAudioExit },
            { target: state.root, type: "pointerover", handler: handleMenuAudioNavigation },
            { target: state.root, type: "pointerout", handler: handleMenuAudioExit },
            { target: state.root, type: "pointerdown", handler: handleMenuAudioDisabledAttempt },
            { target: state.root, type: "dragstart", handler: fusionDragStartHandler },
            { target: state.root, type: "dragover", handler: fusionDragOverHandler },
            { target: state.root, type: "drop", handler: fusionDropHandler },
            {
                target: state.root,
                type: "input",
                handler: inputHandler
            },
            {
                target: state.root,
                type: "change",
                handler: changeHandler
            },
            { target: state.root, type: "click", handler: persistenceObserverHandler },
            { target: state.root, type: "input", handler: persistenceObserverHandler },
            { target: state.root, type: "change", handler: persistenceObserverHandler },
            {
                target: document,
                type: "click",
                handler: productContextDocumentClickHandler
            },
            { target: document, type: "click", handler: serviceTrayDocumentClickHandler },
            { target: document, type: "keydown", handler: serviceTrayMovementKeyHandler },
            { target: document, type: "pointermove", handler: combatTargetingPointerMoveHandler },
            { target: document, type: "click", handler: combatTargetingClickHandler, options: true },
            { target: document, type: "keydown", handler: combatTargetingKeydownHandler, options: true },
            {
                target: document,
                type: "scroll",
                handler: productContextLayoutHandler,
                options: true
            },
            {
                target: window,
                type: "resize",
                handler: productContextLayoutHandler
            },
            { target: state.root, type: "pointerdown", handler: eyeDragStart },
            { target: document, type: "pointermove", handler: eyeDragMove },
            { target: document, type: "pointerup", handler: eyeDragEnd },
            { target: document, type: "pointercancel", handler: eyeDragEnd },
            { target: state.root, type: "pointerdown", handler: minimapDragStart },
            { target: document, type: "pointermove", handler: minimapDragMove },
            { target: document, type: "pointerup", handler: minimapDragEnd },
            { target: document, type: "pointercancel", handler: minimapDragEnd },
            { target: state.root, type: "pointerdown", handler: eventLogDragStart },
            { target: document, type: "pointermove", handler: eventLogDragMove },
            { target: document, type: "pointerup", handler: eventLogDragEnd },
            { target: document, type: "pointercancel", handler: eventLogDragEnd },
            { target: window, type: "resize", handler: drawMinimap },
            { target: window, type: "resize", handler: turnMenuLayoutHandler }
        );

        state.status = "initialized";
        state.error = null;
        state.minimapLastPosition = null;
        state.minimapFrame = requestAnimationFrame(runMinimapFrame);

        render();

        console.info(
            "[XANADU] Interface Authority initialized."
        );

        return state.root;

    } catch (error) {
        if (typeof state.unsubscribeGameplay === "function") {
            state.unsubscribeGameplay();
        }

        state.unsubscribeGameplay = null;
        state.gameplay = null;
        state.world = null;

        state.status = "failed";
        state.error = error;

        if (state.root?.parentNode) {
            state.root.parentNode.removeChild(state.root);
        }

        if (state.style?.parentNode) {
            state.style.parentNode.removeChild(state.style);
        }

        state.mount = null;
        state.root = null;
        state.style = null;
        state.data = null;

        throw error;
    }
}

/* =========================================================
   INTERACT UI/UX PRESENTATION PERSISTENCE
   ========================================================= */

function getPersistenceState() {
    return {
        schemaVersion: 1,
        messageSpeed: state.messageSpeed,
        activePanel: state.activePanel,
        brawlerStatusTab: state.brawlerStatusTab || null,
        disciplineSidebarExpanded: Boolean(state.disciplineSidebarExpanded),
        eventLog: { minimized: Boolean(state.eventLogMinimized) },
        menu: {
            active: Boolean(state.menuActive),
            screen: state.menuScreen,
            mapId: state.menuMapId || null,
            selectedMapId: state.menuSelectedMapId || null,
            confirmedMapId: state.menuConfirmedMapId || null
        },
        help: {
            category: state.helpCategory,
            topic: state.helpTopic
        },
        minimap: {
            opacity: state.minimapOpacity
        },
        inventory: {
            category: state.inventoryCategory,
            sort: state.inventorySort
        },
        merchant: {
            category: state.merchantCategory
        }
    };
}

function validatePersistenceState(input) {
    if (!input || typeof input !== "object" || Array.isArray(input) || input.schemaVersion !== 1) {
        throw new TypeError("[XANADU] Interact UI/UX presentation snapshot has an unsupported schema.");
    }
    const activePanel = String(input.activePanel || "ABILITIES").toUpperCase();
    if (!ALL_PANELS.includes(activePanel) && !isPlayerDisciplinePanel(activePanel)) {
        throw new TypeError("[XANADU] Interact UI/UX snapshot contains an unknown active panel.");
    }
    const menu = input.menu || {};
    const help = input.help || {};
    const minimap = input.minimap || {};
    const inventory = input.inventory || {};
    const merchant = input.merchant || {};
    const eventLog = input.eventLog || { minimized: false };
    const validNullableId = value => value == null || (typeof value === "string" && value.length <= 256);
    if ((input.messageSpeed != null && (!Number.isFinite(input.messageSpeed) || input.messageSpeed < 0.5 || input.messageSpeed > 2)) ||
        (input.brawlerStatusTab != null && typeof input.brawlerStatusTab !== "string") ||
        typeof input.disciplineSidebarExpanded !== "boolean" ||
        typeof eventLog.minimized !== "boolean" ||
        typeof menu.active !== "boolean" ||
        typeof menu.screen !== "string" || !menu.screen.trim() || menu.screen.length > 64 ||
        !validNullableId(menu.mapId) || !validNullableId(menu.selectedMapId) || !validNullableId(menu.confirmedMapId)) {
        throw new TypeError("[XANADU] Interact UI/UX menu context is invalid.");
    }
    if (typeof help.category !== "string" || typeof help.topic !== "string" ||
        typeof inventory.category !== "string" || typeof inventory.sort !== "string" ||
        typeof merchant.category !== "string" ||
        !Number.isFinite(minimap.opacity) || minimap.opacity < 0 || minimap.opacity > 1) {
        throw new TypeError("[XANADU] Interact UI/UX presentation context is invalid.");
    }
    return {
        schemaVersion: 1,
        messageSpeed: Number.isFinite(input.messageSpeed) ? input.messageSpeed : 1,
        activePanel,
        brawlerStatusTab: input.brawlerStatusTab || null,
        disciplineSidebarExpanded: input.disciplineSidebarExpanded,
        eventLog: { minimized: eventLog.minimized },
        menu: {
            active: menu.active,
            screen: menu.screen,
            mapId: menu.mapId || null,
            selectedMapId: menu.selectedMapId || null,
            confirmedMapId: menu.confirmedMapId || null
        },
        help: { category: help.category, topic: help.topic },
        minimap: { opacity: minimap.opacity },
        inventory: { category: inventory.category, sort: inventory.sort },
        merchant: { category: merchant.category }
    };
}

function notifyPersistenceSubscribers(reason = "interface-presentation-change") {
    if (!state.persistenceSubscribers.size) return;
    const snapshot = getPersistenceState();
    const key = JSON.stringify(snapshot);
    if (key === state.lastPersistenceSnapshotKey) return;
    state.lastPersistenceSnapshotKey = key;
    state.persistenceRevision += 1;
    for (const callback of [...state.persistenceSubscribers]) {
        try {
            callback(snapshot, state.persistenceRevision, { reason });
        } catch (error) {
            console.error("[XANADU] Interact UI/UX persistence subscriber failed.", error);
        }
    }
}

function subscribePersistence(callback) {
    if (typeof callback !== "function") {
        throw new TypeError("[XANADU] Interact UI/UX persistence subscriber must be a function.");
    }
    state.persistenceSubscribers.add(callback);
    return () => state.persistenceSubscribers.delete(callback);
}

function restorePersistenceState(input, options = {}) {
    const snapshot = validatePersistenceState(input);
    const ledger = window.XANADU_RUNTIME?.getAsset?.("mapLedger") ||
        window.XANADU_RUNTIME?.getAsset?.("mapCatalogue");
    const mapIds = new Set((Array.isArray(ledger?.entries) ? ledger.entries : [])
        .map(entry => entry?.id).filter(id => typeof id === "string"));
    if (mapIds.size) {
        if (snapshot.menu.mapId && !mapIds.has(snapshot.menu.mapId)) snapshot.menu.mapId = null;
        if (snapshot.menu.selectedMapId && !mapIds.has(snapshot.menu.selectedMapId)) {
            snapshot.menu.selectedMapId = mapIds.has(snapshot.menu.mapId)
                ? snapshot.menu.mapId
                : [...mapIds][0] || null;
            snapshot.menu.confirmedMapId = null;
        }
        if (snapshot.menu.confirmedMapId && !mapIds.has(snapshot.menu.confirmedMapId)) {
            snapshot.menu.confirmedMapId = null;
        }
    }
    state.messageSpeed = Number.isFinite(snapshot.messageSpeed) ? Math.max(0.5, Math.min(2, snapshot.messageSpeed)) : 1;
    state.activePanel = snapshot.activePanel;
    state.brawlerStatusTab = snapshot.brawlerStatusTab;
    state.disciplineSidebarExpanded = snapshot.disciplineSidebarExpanded;
    state.eventLogMinimized = snapshot.eventLog.minimized;
    state.menuActive = snapshot.menu.active;
    state.menuScreen = snapshot.menu.screen;
    state.menuMapId = snapshot.menu.mapId;
    state.menuSelectedMapId = snapshot.menu.selectedMapId;
    state.menuConfirmedMapId = snapshot.menu.confirmedMapId;
    state.helpCategory = snapshot.help.category;
    state.helpTopic = snapshot.help.topic;
    state.minimapOpacity = snapshot.minimap.opacity;
    state.inventoryCategory = snapshot.inventory.category;
    state.inventorySort = snapshot.inventory.sort;
    state.merchantCategory = snapshot.merchant.category;

    // The service tray is intentionally transient and remains hidden by default.
    state.activeService = null;
    state.serviceTrayOpen = false;
    state.statusSessionExpanded = false;
    if (state.root) {
        render();
        toggleEventLog(state.eventLogMinimized ? "minimize" : "restore");
    }
    state.lastPersistenceSnapshotKey = JSON.stringify(getPersistenceState());
    notifyPersistenceSubscribers("presentation-restored");
    return getPersistenceState();
}

/* =========================================================
   START
   ========================================================= */

function start() {
    if (state.status === "started") return state.root;

    if (state.status !== "initialized") {
        throw new Error(
            `[XANADU] Cannot start Interface Authority: ${state.status}`
        );
    }

    render();
    state.status = "started";

    console.info(
        "[XANADU] Interface Authority started."
    );

    return state.root;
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
        activePanel: state.activePanel,
        activeService: state.activeService,
        worldCanvasAvailable: Boolean(state.worldCanvas),
        gameplayConnected: Boolean(state.gameplay),
        battleConnected: Boolean(state.battle),
        activeCombatActorId: state.activeCombatTurn?.actorId || null,
        battleTransitionActive: state.battleTransitionActive,
        error: state.error ? state.error.message : null
    });
}

/* =========================================================
   SHUTDOWN
   ========================================================= */

function shutdown() {
    cancelPresentationGate();
    cancelBattlePhaseTransition();
    if (state.diagnosticsFrameHandle !== null) cancelAnimationFrame(state.diagnosticsFrameHandle);
    state.diagnosticsFrameHandle = null;
    state.diagnosticsCapture = false;
    endCombatTargeting();
    if (state.minimapFrame) cancelAnimationFrame(state.minimapFrame);
    state.minimapFrame = 0;
    state.minimapDrag = null;
    state.minimapSuppressClick = false;
    state.eventLogDrag = null;
    state.eventLogSuppressClick = false;
    state.eventLogMinimized = false;
    state.minimapLastPosition = null;

    for (const listener of state.listeners) {
        listener.target.removeEventListener(
            listener.type,
            listener.handler,
            listener.options || false
        );
    }

    state.listeners.length = 0;
    state.commandListeners.length = 0;

    if (typeof state.unsubscribeGameplay === "function") {
        state.unsubscribeGameplay();
    }
    if (typeof state.unsubscribeBattle === "function") {
        state.unsubscribeBattle();
    }

    state.unsubscribeGameplay = null;
    state.gameplay = null;
    state.unsubscribeBattle = null;
    state.battle = null;
    state.rendering = null;
    state.yomaBattleAdapter = null;
    state.yomaInstanceAuthority = null;
    state.targetValidator = null;
    state.pressTurnSnapshot = null;
    state.world = null; state.eyeDrag = null;
    state.combatParticipants = [];
    state.soulEtcherAbsorbResult = null;
    state.soulEtcherHeartFlash = null;
    if (state.soulEtcherHeartFlashTimer !== null) clearTimeout(state.soulEtcherHeartFlashTimer);
    state.soulEtcherHeartFlashTimer = null;
    state.lastSoulEtcherPlayerHp = null;
    state.activeCombatTurn = null;

    restoreWorldCanvas();

    if (state.root?.parentNode) {
        state.root.parentNode.removeChild(state.root);
    }

    if (state.style?.parentNode) {
        state.style.parentNode.removeChild(state.style);
    }

    state.mount = null;
    state.root = null;
    state.style = null;
    state.data = null;

    state.activePanel = "ABILITIES";
    state.pendingDogTransfer = null;
    state.activeService = null;
    state.statusSessionExpanded = false;
    state.menuActive = true;
    state.menuScreen = "MAIN";
    state.menuMapId = null;
    state.menuSelectedMapId = null;
    state.minimapOpacity = 0.88;
    state.talkEncounter = null;
    state.optionsConfirmation = null;
    state.merchantCategory = "ALL";
    state.merchantSearch = "";
    state.inventoryCategory = "ALL";
    state.inventorySearch = "";
    state.inventorySort = "NAME";
    state.persistenceSubscribers.clear();
    state.persistenceRevision = 0;
    state.lastPersistenceSnapshotKey = null;
    state.status = "uninitialized";
    state.error = null;

    console.info(
        "[XANADU] Interface Authority shut down."
    );
}

/* =========================================================
   AUTHORITY EXPORT
   ========================================================= */

export const INTERFACE_AUTHORITY = Object.freeze({
    id: AUTHORITY_ID,
    version: AUTHORITY_VERSION,

    initialize,
    start,
    getStatus,
    shutdown,

    render,
    setState,
    patchState,
    getState,
    getPersistenceState,
    validatePersistenceState,
    restorePersistenceState,
    subscribePersistence,
    addLog,
    setRuntimeLogs,
    setWorldLogSnapshot,
    setUiuxLogs,
    loadUiuxLogs,
    refreshFromAuthorities,

    setPanel,
    getPanel,
    setTalkEncounter,
    setDoorPrompt,
    setInteractionButtonMode,
    openDoorKeyInventory,
    closeDoorKeyInventory,
    setCombatTurn,
    setCombatDataTarget,
    setPressTurnState,
    presentBattlePhaseTransition,
    presentCombatTurnPrompt,
    presentCombatActionDeclaration,
    cancelBattlePhaseTransition,
    dismissBattleResults,
    isBattleTransitionActive,

    mountWorldCanvas,
    onCommand
});

export {
    initialize,
    start,
    getStatus,
    shutdown,

    render,
    setState,
    patchState,
    getState,
    getPersistenceState,
    validatePersistenceState,
    restorePersistenceState,
    subscribePersistence,
    addLog,
    setRuntimeLogs,
    setWorldLogSnapshot,
    refreshFromAuthorities,

    setPanel,
    getPanel,
    setTalkEncounter,
    setCombatTurn,
    setCombatDataTarget,
    setPressTurnState,
    presentBattlePhaseTransition,
    cancelBattlePhaseTransition,
    isBattleTransitionActive,

    mountWorldCanvas,
    onCommand
};

export default INTERFACE_AUTHORITY;
