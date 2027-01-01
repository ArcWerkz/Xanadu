
"use strict";

/* =========================================================
   XANADU
   CORE ENTRY

   Version: 1.9.218

   Responsibilities:
   - Register all runtime authorities.
   - Establish authority dependencies.
   - Start the runtime in dependency order.
   - Apply world materials after startup.
   - Connect battle and encounter systems.
   - Configure party participants for Yōma encounters.
   - Configure enemy formation placement.
   - Register and initialize turn management.
   - Register shared combat target validation.
   ========================================================= */

const XANADU_SOURCE_PARAMETERS = new URLSearchParams(window.XANADU_SOURCE_CONFIG || new URL(import.meta.url).searchParams);
const XANADU_SOURCE_REF = XANADU_SOURCE_PARAMETERS.get("xanaduRef") || "main";
const MAP_SOURCE_REF = (() => {
    const requested = XANADU_SOURCE_PARAMETERS.get("mapSource");
    return typeof requested === "string" && /^[A-Za-z0-9._/-]+$/.test(requested)
        ? requested.replace(/^\/+|\/+$/g, "")
        : XANADU_SOURCE_REF;
})();
const MAP_SOURCE_COMMIT = XANADU_SOURCE_PARAMETERS.get("mapSourceCommit") || "";
if (!/^[a-f0-9]{40}$/i.test(MAP_SOURCE_COMMIT)) {
    throw new Error("[XANADU] A valid immutable map-source commit is required.");
}
const HERO_SOURCE_AVAILABLE = XANADU_SOURCE_PARAMETERS.get("heroSourceAvailable") === "true";
const HERO_SOURCE_REF = XANADU_SOURCE_PARAMETERS.get("heroSourceRef") || "";
const HERO_SOURCE_COMMIT = XANADU_SOURCE_PARAMETERS.get("heroSourceCommit") || "";
const HERO_PROFILE_FILES = (() => {
    const raw = XANADU_SOURCE_PARAMETERS.get("characterProfilePackages") || "[]";
    let files;
    try { files = JSON.parse(raw); } catch { throw new Error("[XANADU] The Hero Profile inventory is not valid JSON."); }
    if (!Array.isArray(files) || files.some(name =>
        typeof name !== "string" || !/^[A-Za-z0-9][A-Za-z0-9._-]*\.xprofile$/.test(name) || name.includes("..")
    ) || new Set(files).size !== files.length) {
        throw new Error("[XANADU] The Hero Profile inventory contains invalid or duplicate filenames.");
    }
    if (HERO_SOURCE_AVAILABLE && (!/^[A-Za-z0-9._/-]+$/.test(HERO_SOURCE_REF) || !/^[a-f0-9]{40}$/i.test(HERO_SOURCE_COMMIT))) {
        throw new Error("[XANADU] A valid immutable Hero authoring source is required.");
    }
    if (!HERO_SOURCE_AVAILABLE && files.length) throw new Error("[XANADU] Hero packages were listed while the Hero source is unavailable.");
    return Object.freeze([...files].sort());
})();
const HERO_PROFILES_RAW_BASE = HERO_SOURCE_AVAILABLE
    ? "https://raw.githubusercontent.com/ArcWerkz/Xanadu/" + HERO_SOURCE_COMMIT + "/Data/Hero/Packages/"
    : null;
const HERO_AUTHORING_PACKAGE_AVAILABLE = XANADU_SOURCE_PARAMETERS.get("heroAuthoringPackageAvailable") === "true";
const SKILL_CHIP_DATABASE_AVAILABLE = XANADU_SOURCE_PARAMETERS.get("skillChipDatabaseAvailable") === "true";
const XMAP_ARCHIVE_FILES = (() => {
    const raw = XANADU_SOURCE_PARAMETERS.get("xmapArchives");
    if (raw === null) throw new Error("[XANADU] The source index did not provide an XMAP archive inventory.");
    let files;
    try { files = JSON.parse(raw); } catch { throw new Error("[XANADU] The XMAP archive inventory is not valid JSON."); }
    if (!Array.isArray(files) || files.some(name =>
        typeof name !== "string" || !/^[A-Za-z0-9]+(?:-[A-Za-z0-9]+)+\.xmap$/.test(name)
    ) || new Set(files).size !== files.length) {
        throw new Error("[XANADU] The XMAP archive inventory contains invalid or duplicate filenames.");
    }
    return Object.freeze([...files].sort());
})();
const LEGACY_BMP_FILES = (() => {
    const raw = XANADU_SOURCE_PARAMETERS.get("legacyBmpMaps");
    if (raw === null) throw new Error("[XANADU] The source index did not provide a legacy BMP inventory.");
    let files;
    try { files = JSON.parse(raw); } catch { throw new Error("[XANADU] The legacy BMP inventory is not valid JSON."); }
    if (!Array.isArray(files) || files.some(name =>
        typeof name !== "string" || !/^[A-Za-z0-9]+(?:-[A-Za-z0-9]+)+\.bmp$/.test(name)
    ) || new Set(files).size !== files.length) {
        throw new Error("[XANADU] The legacy BMP inventory contains invalid or duplicate filenames.");
    }
    return Object.freeze([...files].sort());
})();
const MAPS_RAW_BASE = "https://raw.githubusercontent.com/ArcWerkz/Xanadu/" +
    MAP_SOURCE_COMMIT + "/Authorities/03_GEOMETRY/MAPS/";

// Audio is an independently pinned dependency; it does not share the runtime or MAPS revision.
const AUDIO_SOURCE_PARAMETERS = XANADU_SOURCE_PARAMETERS;
const AUDIO_SOURCE_REF = AUDIO_SOURCE_PARAMETERS.get("audioSourceRef") || "";
const AUDIO_SOURCE_COMMIT = AUDIO_SOURCE_PARAMETERS.get("audioSourceCommit") || "";
const AUDIO_SOURCE_AVAILABLE = AUDIO_SOURCE_PARAMETERS.get("audioSourceAvailable") === "true";
const AUDIO_MODULE_FILES = (() => {
    const raw = AUDIO_SOURCE_PARAMETERS.get("audioModuleFiles");
    if (raw === null) return Object.freeze([]);
    let files;
    try { files = JSON.parse(raw); } catch { throw new Error("[XANADU] The Audio module inventory is not valid JSON."); }
    if (!Array.isArray(files) || files.some(name =>
        typeof name !== "string" || !/^[A-Za-z0-9._/-]+\.js$/.test(name) ||
        name.startsWith("/") || name.split("/").includes("..")
    ) || new Set(files).size !== files.length) {
        throw new Error("[XANADU] The Audio module inventory contains invalid or duplicate paths.");
    }
    return Object.freeze([...files].sort());
})();
const AUDIO_ASSET_FILES = (() => {
    const raw = AUDIO_SOURCE_PARAMETERS.get("audioAssetFiles");
    if (raw === null) return Object.freeze([]);
    let files;
    try { files = JSON.parse(raw); } catch { throw new Error("[XANADU] The Audio asset inventory is not valid JSON."); }
    if (!Array.isArray(files) || files.some(name =>
        typeof name !== "string" || !name || name.startsWith("/") ||
        name.split("/").includes("..")
    ) || new Set(files).size !== files.length) {
        throw new Error("[XANADU] The Audio asset inventory contains invalid or duplicate paths.");
    }
    return Object.freeze([...files].sort());
})();
let AUDIO_SCENE_CONTROLLER = null;
let AUDIO_EVENT_ROUTER = null;
let AUDIO_AUTHORITY = null;
let AUDIO_INITIALIZATION_PROMISE = null;

async function importPinnedAudioModuleSet(filenames) {
    const cdnBase = "https://cdn.jsdelivr.net/gh/ArcWerkz/Xanadu@" +
        AUDIO_SOURCE_COMMIT + "/Authorities/09_AUDIO/";
    const rawBase = "https://raw.githubusercontent.com/ArcWerkz/Xanadu/" +
        AUDIO_SOURCE_COMMIT + "/Authorities/09_AUDIO/";
    const importSet = baseUrl => Promise.all(filenames.map(filename => import(baseUrl + filename)));
    try {
        return await importSet(cdnBase);
    } catch (cdnError) {
        console.warn("[XANADU] Audio module CDN acquisition failed; retrying the complete module set from the same pinned revision through raw GitHub.", {
            audioSourceCommit: AUDIO_SOURCE_COMMIT,
            error: cdnError?.message || String(cdnError)
        });
        return importSet(rawBase);
    }
}

function installPinnedAudioAssetResolver() {
    const marker = "__xanaduPinnedAudioFetch";
    const assetBaseUrl = "https://raw.githubusercontent.com/ArcWerkz/Xanadu/" +
        AUDIO_SOURCE_COMMIT + "/";
    window.__xanaduAudioAssetBaseUrl = assetBaseUrl;
    if (window[marker] === true) return;
    const nativeFetch = window.fetch.bind(window);
    const audioFetch = function(input, init) {
        const requestUrl = typeof input === "string"
            ? input
            : input instanceof URL ? input.href : null;
        if (requestUrl && requestUrl.startsWith("./Assets/Audio/")) {
            const relativePath = requestUrl.slice(2);
            const rawUrl = new URL(relativePath, window.__xanaduAudioAssetBaseUrl).href;
            const cdnUrl = "https://cdn.jsdelivr.net/gh/ArcWerkz/Xanadu@" +
                AUDIO_SOURCE_COMMIT + "/" + relativePath;
            return nativeFetch(rawUrl, init).then(response =>
                response.ok ? response : nativeFetch(cdnUrl, init)
            ).catch(() => nativeFetch(cdnUrl, init));
        }
        return nativeFetch(input, init);
    };
    window.fetch = audioFetch;
    window[marker] = true;
}

const AUDIO_SETUP_PROMISE = (async () => {
    if (!AUDIO_SOURCE_AVAILABLE) {
        console.info("[XANADU] No Audio source is published for this runtime branch; audio remains optional.");
        return null;
    }
    const requiredAudioModules = [
        "AUDIO_AUTHORITY.js",
        "AUDIO_EVENT_CATALOGUE.js",
        "AUDIO_EVENT_ROUTER.js",
        "AUDIO_MANIFEST.js",
        "AUDIO_PROCEDURAL_SFX.js",
        "AUDIO_SCENE_CONTROLLER.js"
    ];
    if (!/^[a-f0-9]{40}$/i.test(AUDIO_SOURCE_COMMIT) ||
        !requiredAudioModules.every(filename => AUDIO_MODULE_FILES.includes(filename))) {
        throw new Error("[XANADU] The selected Audio source is missing a valid immutable revision or required module inventory.");
    }
    const [sceneModule, routerModule, manifestModule, authorityModule] = await importPinnedAudioModuleSet([
        "AUDIO_SCENE_CONTROLLER.js",
        "AUDIO_EVENT_ROUTER.js",
        "AUDIO_MANIFEST.js",
        "AUDIO_AUTHORITY.js"
    ]);
    AUDIO_SCENE_CONTROLLER = sceneModule.default || sceneModule.AUDIO_SCENE_CONTROLLER || null;
    AUDIO_EVENT_ROUTER = routerModule.default || routerModule.AUDIO_EVENT_ROUTER || null;
    AUDIO_AUTHORITY = authorityModule.default || authorityModule.AUDIO_AUTHORITY || null;
    const audioManifest = manifestModule.default || manifestModule.AUDIO_MANIFEST || null;
    if (!AUDIO_SCENE_CONTROLLER || typeof AUDIO_SCENE_CONTROLLER.initializeFromGesture !== "function" ||
        !AUDIO_EVENT_ROUTER || typeof AUDIO_EVENT_ROUTER.dispatch !== "function" ||
        !AUDIO_AUTHORITY || typeof AUDIO_AUTHORITY.setVolume !== "function" ||
        typeof AUDIO_AUTHORITY.setMuted !== "function" || typeof AUDIO_AUTHORITY.getStatus !== "function" ||
        !audioManifest || typeof audioManifest !== "object") {
        throw new Error("Pinned Audio modules did not expose the expected public API or manifest.");
    }

    const referencedAssets = [];
    const inspectManifest = value => {
        if (!value || typeof value !== "object") return;
        if (typeof value.src === "string") {
            const prefix = "./Assets/Audio/";
            if (!value.src.startsWith(prefix)) {
                referencedAssets.push(value.src);
            } else {
                try {
                    const relativePath = decodeURIComponent(value.src.slice(prefix.length));
                    if (!AUDIO_ASSET_FILES.includes(relativePath)) referencedAssets.push(relativePath);
                } catch {
                    referencedAssets.push(value.src);
                }
            }
        }
        for (const child of Object.values(value)) {
            if (child && typeof child === "object") inspectManifest(child);
        }
    };
    inspectManifest(audioManifest);
    if (referencedAssets.length) {
        console.warn("[XANADU] Audio manifest references assets absent from the pinned Audio inventory.", {
            audioSourceCommit: AUDIO_SOURCE_COMMIT,
            missingAssets: referencedAssets
        });
    }

    installPinnedAudioAssetResolver();
    window.XANADU_AUDIO_EVENT_ROUTER = AUDIO_EVENT_ROUTER;
    window.XANADU_AUDIO_AUTHORITY = AUDIO_AUTHORITY;
    console.info("[XANADU] Pinned Audio source acquired and substantiated.", {
        audioSourceRef: AUDIO_SOURCE_REF,
        audioSourceCommit: AUDIO_SOURCE_COMMIT,
        audioModuleCount: AUDIO_MODULE_FILES.length,
        audioAssetCount: AUDIO_ASSET_FILES.length
    });
    return AUDIO_SCENE_CONTROLLER;
})().catch(error => {
    AUDIO_SCENE_CONTROLLER = null;
    AUDIO_EVENT_ROUTER = null;
    AUDIO_AUTHORITY = null;
    window.XANADU_AUDIO_AUTHORITY = null;
    console.warn("[XANADU] Pinned Audio source could not be initialized; gameplay will continue without audio.", error);
    return null;
});

function dispatchAudioEvent(eventName) {
    const task = AUDIO_SETUP_PROMISE.then(async () => {
        if (!AUDIO_INITIALIZATION_PROMISE || !AUDIO_EVENT_ROUTER) return null;
        const status = await AUDIO_INITIALIZATION_PROMISE;
        if (!status?.initialized) return null;
        return AUDIO_EVENT_ROUTER.dispatch(eventName);
    });
    task.catch(error => console.warn("[XANADU] Audio event dispatch failed; gameplay will continue.", eventName, error));
    return task;
}

const WORLD_INTERACTION_AUDIO_EVENTS = Object.freeze({
    unlockDoor: "world.door.unlocked",
    openDoor: "world.door.opened",
    dispelDoor: "world.door.opened",
    demolishDoor: "world.door.opened",
    setDoorDamaged: "world.door.damaged",
    setChestEmpty: "world.chest.opened",
    destroyChest: "world.chest.destroyed",
    destroyFalseWall: "world.structure.false-wall.destroyed",
    extinguishCandle: "world.candle.extinguished"
});

function connectWorldAudioEvents(worldAuthority) {
    if (worldAudioUnsubscribe) return true;
    if (!worldAuthority || typeof worldAuthority.subscribe !== "function") {
        console.warn("[XANADU] World interaction audio was not connected: World Authority subscriptions are unavailable.");
        return false;
    }
    worldAudioUnsubscribe = worldAuthority.subscribe((snapshot, revision, operation) => {
        const eventName = WORLD_INTERACTION_AUDIO_EVENTS[operation?.method];
        if (!eventName) return;
        // World Authority publishes only after the object state has committed.
        // Audio dispatch is asynchronous and never participates in that commit.
        void dispatchAudioEvent(eventName);
    });
    return typeof worldAudioUnsubscribe === "function";
}

function transitionAudioScene(method, ...args) {
    const task = AUDIO_SETUP_PROMISE.then(async controller => {
        if (!controller || !AUDIO_INITIALIZATION_PROMISE) return null;
        const status = await AUDIO_INITIALIZATION_PROMISE;
        if (!status?.initialized || typeof controller[method] !== "function") return null;
        return controller[method](...args);
    });
    task.catch(error => console.warn("[XANADU] Audio scene transition failed; gameplay will continue.", method, error));
    return task;
}

console.info("[XANADU] Explicit MAPS source selected.", {
    runtimeBranch: XANADU_SOURCE_REF,
    mapSourceBranch: MAP_SOURCE_REF,
    mapSourceCommit: MAP_SOURCE_COMMIT,
    mapDirectory: "Authorities/03_GEOMETRY/MAPS/",
    mapBaseUrl: MAPS_RAW_BASE,
    requestedMapId: new URLSearchParams(window.location.search).get("map") || null,
    xmapArchives: XMAP_ARCHIVE_FILES,
    legacyBmpFiles: LEGACY_BMP_FILES
});

import "./BOOTSTRAP.js";

import { ensureSessionSeed, plantSessionSeed, getSessionSeed }
    from "./SESSION_SEED.js";

// Reuse the active run identity across browser reloads.
ensureSessionSeed();

// Skill-chip definitions are shared immutable resources; each loaded chip instance
// remains distinct. The pairing manager persists snapshots and caches definitions.
const SKILL_CHIP_PAIRING = createSkillChipPairing();
window.XANADU_SKILL_CHIP_PAIRING = SKILL_CHIP_PAIRING;

import CORE_AUTHORITY
    from "./CORE_AUTHORITY.js";

import GAME_STATE_AUTHORITY
    from "../07_GAMEPLAY/GAME_STATE_AUTHORITY.js";

import { createGameplayBlobRuntime }
    from "../07_GAMEPLAY/GAMEPLAY_BLOB_COMMIT_ADAPTER.js";

import { createHostileBlobRuntime }
    from "../07_GAMEPLAY/HOSTILE_BLOB_COMMIT_ADAPTER.js";

import { createWorldBlobRuntime }
    from "../01_WORLD/WORLD_BLOB_COMMIT_ADAPTER.js";

import { createBattleBlobRuntime }
    from "../07_GAMEPLAY/BATTLE_BLOB_COMMIT_ADAPTER.js";

import { createRuntimeBlobRuntime }
    from "./RUNTIME_BLOB_COMMIT_ADAPTER.js";

import { createSkillChipPairing }
    from "../07_GAMEPLAY/COMBAT/SKILL_CHIP_PAIRING.js";

import { createInteractUiuxBlobRuntime }
    from "../08_INTERFACE/INTERACT_UIUX_BLOB_COMMIT_ADAPTER.js";

import { PLAYER_CLASS_ABILITIES }
    from "../07_GAMEPLAY/COMBAT/COMBAT_ACTORS.js";

import { getAllSpellbooks, getSkill, getAllSkills }
    from "../07_GAMEPLAY/COMBAT/SKILL_POOL.js";

import { getSkillRules }
    from "../07_GAMEPLAY/COMBAT/SKILL_LEDGER.js";

import COMBAT_AUTHORITY
    from "../07_GAMEPLAY/COMBAT/COMBAT_AUTHORITY.js";

import BATTLE_AUTHORITY
    from "../07_GAMEPLAY/COMBAT/BATTLE_AUTHORITY.js";

import { createSkillExecutionAuthority }
    from "../07_GAMEPLAY/COMBAT/SKILL_EXECUTION_AUTHORITY.js";

import { createTurnAuthority }
    from "../07_GAMEPLAY/COMBAT/TURN_AUTHORITY.js";

import { createCombatTargetValidator }
    from "../07_GAMEPLAY/COMBAT/COMBAT_TARGET_VALIDATOR.js";

import BATTLE_FORMATION_AUTHORITY
    from "../07_GAMEPLAY/COMBAT/BATTLE_FORMATION.js";

import YOMA_INSTANCE_AUTHORITY
    from "../07_GAMEPLAY/COMBAT/Yoma/YOMA_INSTANCE_AUTHORITY.js";

import YOMA_ENCOUNTER_AUTHORITY
    from "../07_GAMEPLAY/COMBAT/Yoma/YOMA_ENCOUNTER_AUTHORITY.js";

import YOMA_BATTLE_ADAPTER
    from "../07_GAMEPLAY/COMBAT/Yoma/YOMA_BATTLE_ADAPTER.js";

import YOMA_MANIFESTATION_AUTHORITY
    from "../07_GAMEPLAY/COMBAT/Yoma/YOMA_MANIFESTATION_AUTHORITY.js";

import { getYomaDefinition, getYomaByCategory }
    from "../07_GAMEPLAY/COMBAT/Yoma/YOMA_ROSTER.js";

import WORLD_AUTHORITY
    from "../01_WORLD/WORLD_AUTHORITY.js";

import { installWorldInvestigator }
    from "../01_WORLD/WORLD_INVESTIGATOR.js";

import SPATIAL_AUTHORITY
    from "../02_SPATIAL/SPATIAL_AUTHORITY.js";

import GEOMETRY_AUTHORITY
    from "../03_GEOMETRY/GEOMETRY_AUTHORITY.js";

import {
    parseMapBitmap,
    parseMapObjectData,
    parseMapDataText,
    parseDungeonManifestText,
    parseXmapBuffer
} from "../03_GEOMETRY/DUNGEON_BUILDER.js";

import RENDERING_AUTHORITY
    from "../05_RENDERING/RENDERING_AUTHORITY.js";

import INTERFACE_AUTHORITY
    from "../08_INTERFACE/INTERFACE_AUTHORITY.js";

import { generateXmapSnapshots } from "../03_GEOMETRY/MAP_SNAPSHOT_CACHE.js";

import {
    createPlayerCombatAuthority
} from "../07_GAMEPLAY/COMBAT/Player/PLAYER_COMBAT_AUTHORITY.js";

import {
    createPlayerActionPipeline
} from "../07_GAMEPLAY/COMBAT/Player/PLAYER_ACTION_PIPELINE.js";

import {
    createDosaCombatAuthority
} from "../07_GAMEPLAY/COMBAT/Player/Classes/DOSA/DOSA_COMBAT_AUTHORITY.js";

import {
    createPlayerClassCombatAuthority
} from "../07_GAMEPLAY/COMBAT/Player/PLAYER_CLASS_COMBAT_AUTHORITY.js";

import {
    createCharmYomaAuthority
} from "../07_GAMEPLAY/COMBAT/Companions/Charms/CHARM_YOMA_AUTHORITY.js";

import {
    getCharmProfile,
    getSummonedYoma,
    CHARM_PROFILES,
    CHARM_YOMA_PROFILES
} from "../07_GAMEPLAY/COMBAT/Companions/Charms/CHARM_YOMA_PROFILE.js";
import {
    getUnresolvedCharmProfileEntries
} from "../07_GAMEPLAY/COMBAT/Companions/Charms/CHARM_YOMA_EFFECT_AUDIT.js";


let gameplayBlobRuntime = null;
let hostileBlobRuntime = null;
let worldBlobRuntime = null;
let battleBlobRuntime = null;
let runtimeBlobRuntime = null;
let interactUiuxBlobRuntime = null;
const interactUiuxModelReaders = new Map();
const interactUiuxModelSources = new Map();
let worldRestoreUnsubscribe = null;
let worldAudioUnsubscribe = null;
let talkerMapData = null;
const talkerRecords = new Map();
const mapPersistenceLedger = new Map();
const hostileMapPersistenceLedger = new Map();
let activeTalkerEncounter = null;
let lastBattlePhasePresentationKey = null;
let pendingDoorUnlock = null;
let pendingDeceptivePrompt = null;
const falseDoorSwitches = new Map();
const falseCandleDoorLinks = new Map();
const falseDoorWorldIds = new Map();
const falseDoorKeyById = new Map();
const falseDoorRequirementLedger = new Map();
const extinguishedFalseCandles = new Set();
let roomKeyLootProvider = null;
let activeDungeonBundle = null;
let activeDungeonFloorIndex = null;
let transitionInProgress = false;
const dungeonBundleCache = new Map();
const STALKER_AMBUSH_STEP_THRESHOLD = 11;
const LOW_CHANCE = 0.20;
const MEDIUM_CHANCE = 0.40;
const HIGH_CHANCE = 0.75;
const SOUL_ETCHER_DETONATE_BOND_CHANCE = 0.65;
// Bribe uses the Combat dossier's canonical High Chance tier (75%).
const BRIBE_HIGH_CHANCE = 0.75;
let activeStalkerMarkers = [];
let activeMapRoomLookup = new Map();
let lastStalkerRoomId = null;
let activeBattleRoomId = null;
let activeBattleIsStalkerFollowUp = false;
let activeBattleWorldContext = null;
let pendingBattleResults = null;
let lastAudioPlayerHp = null;
let loggedEncounterId = null;
let encounterFinalizationInProgress = false;
let encounterRewardBaseline = null;
let encounterExperienceAwarded = 0;
let activeBattleRoomTileKeys = null;
let activeBattleRoomTiles = null;
let stalkerEncounterNumber = 0;

function startGameplayBlobCapture() {
    const sessionId = getSessionSeed();
    if (!sessionId) {
        console.error("[XANADU] Gameplay persistence was not started because the canonical session seed is missing.");
        return null;
    }

    const previous = gameplayBlobRuntime;
    if (previous) {
        // close() unsubscribes synchronously before awaiting any queued writes.
        previous.close().catch(error => {
            console.error("[XANADU] Previous Gameplay blob capture did not close cleanly.", error);
        });
    }

    gameplayBlobRuntime = createGameplayBlobRuntime({
        authority: GAME_STATE_AUTHORITY,
        sessionId,
        captureInitialState: true,
        onError: (error, context) => {
            console.error("[XANADU] Gameplay persistence is unavailable or a capture failed.", context, error);
        }
    });

    if (!gameplayBlobRuntime.enabled) {
        console.warn("[XANADU] Gameplay persistence is disabled for this session.", gameplayBlobRuntime.error);
        return gameplayBlobRuntime;
    }

    console.info("[XANADU] Gameplay blob capture connected.", {
        sessionId,
        authorityVersion: GAME_STATE_AUTHORITY.version
    });
    return gameplayBlobRuntime;
}



let logBookRuntimeUnsubscribe = null;
let logBookWorldUnsubscribe = null;
async function syncLogBookModels() {
    try {
        const runtime = runtimeBlobRuntime?.receptacle;
        if (runtime) {
            const logs = {};
            for (const segment of ["Runtime_Talk","Runtime_Inspect","Runtime_Notification_Party"]) logs[segment] = await runtime.getSegmentLog(segment);
            INTERFACE_AUTHORITY.setRuntimeLogs(logs);
        }
        INTERFACE_AUTHORITY.setWorldLogSnapshot(WORLD_AUTHORITY.getState());
    } catch (error) {
        console.error("[XANADU] Log Book model injection failed.", error);
    }
}
function connectLogBookModels() {
    if (logBookRuntimeUnsubscribe) logBookRuntimeUnsubscribe();
    if (logBookWorldUnsubscribe) logBookWorldUnsubscribe();
    logBookRuntimeUnsubscribe = runtimeBlobRuntime?.subscribe?.(() => { syncLogBookModels(); }) || null;
    logBookWorldUnsubscribe = WORLD_AUTHORITY.subscribe?.(() => { INTERFACE_AUTHORITY.setWorldLogSnapshot(WORLD_AUTHORITY.getState()); }) || null;
    syncLogBookModels();
}
function startRuntimeBlobCapture() {
    if (runtimeBlobRuntime) {
        runtimeBlobRuntime.close().catch(error => console.error("[XANADU] Previous Runtime capture did not close cleanly.", error));
        runtimeBlobRuntime = null;
    }
    const sessionId = getSessionSeed();
    if (!sessionId) {
        console.error("[XANADU] Runtime persistence was not started because the canonical session seed is missing.");
        connectLogBookModels();
        return null;
    }
    runtimeBlobRuntime = createRuntimeBlobRuntime({
        sessionId,
        gameplayAuthority: GAME_STATE_AUTHORITY,
        onError: (error, context) => console.error("[XANADU] Runtime persistence capture failed.", context, error)
    });
    if (!runtimeBlobRuntime.enabled) {
        console.warn("[XANADU] Runtime persistence is disabled for this session.", runtimeBlobRuntime.error);
        connectLogBookModels();
        return runtimeBlobRuntime;
    }
    if (typeof window !== "undefined") {
        window.XANADU_RUNTIME_PERSISTENCE = Object.freeze({
            getStatus: () => runtimeBlobRuntime?.getStatus?.() || { enabled: false },
            getFile: () => runtimeBlobRuntime?.receptacle?.getCurrentFile?.(),
            getSegmentLog: segment => runtimeBlobRuntime?.receptacle?.getSegmentLog?.(segment),
            readBlob: token => runtimeBlobRuntime?.receptacle?.readBlob?.(token),
            readLatestRevisionRecord: () => runtimeBlobRuntime?.receptacle?.readLatestRevisionRecord?.(),
            restoreExact: async token => {
                const result = await runtimeBlobRuntime?.receptacle?.restoreExact?.(token);
                await interactUiuxBlobRuntime?.captureNow?.("runtime-exact-restore", "Runtime");
                return result;
            },
            flush: () => runtimeBlobRuntime?.flush?.()
        });
    }
    connectLogBookModels();
    console.info("[XANADU] Runtime segmented blob capture connected.", {
        sessionId,
        segments: ["Runtime_Talk", "Runtime_Inspect", "Runtime_Notification_Party"]
    });
    return runtimeBlobRuntime;
}

function registerInteractUiuxModelReader(modelId, reader, source = null) {
    if (typeof modelId !== "string" || !modelId.trim() || typeof reader !== "function") {
        throw new TypeError("[XANADU] Interact UI/UX model reader registration is invalid.");
    }
    if (source !== null && (!source || typeof source.subscribe !== "function")) {
        throw new TypeError("[XANADU] Interact UI/UX model source must expose subscribe().");
    }
    interactUiuxModelReaders.set(modelId, reader);
    if (source) {
        interactUiuxModelSources.set(modelId, source);
        interactUiuxBlobRuntime?.registerSource?.(source);
    }
    interactUiuxBlobRuntime?.captureNow?.("model-reader-registered", modelId)
        .catch(error => console.error("[XANADU] Interact UI/UX model registration capture failed.", error));
}

function interactUiuxFingerprint(value) {
    const input = JSON.stringify(value);
    let hash = 2166136261;
    for (let index = 0; index < input.length; index += 1) {
        hash ^= input.charCodeAt(index);
        hash = Math.imul(hash, 16777619);
    }
    return (hash >>> 0).toString(16).padStart(8, "0");
}

async function readInteractUiuxModelContext() {
    const context = {};
    for (const [modelId, reader] of interactUiuxModelReaders) {
        context[modelId] = await reader();
    }
    return context;
}

function configureInteractUiuxModelReaders() {
    registerInteractUiuxModelReader("Gameplay", () => {
        const snapshot = GAME_STATE_AUTHORITY.getState();
        return {
            authorityId: GAME_STATE_AUTHORITY.id,
            authorityVersion: GAME_STATE_AUTHORITY.version,
            revision: GAME_STATE_AUTHORITY.getRevision(),
            playerClass: snapshot.player?.class || null,
            playerLevel: snapshot.player?.level ?? null,
            playerHp: snapshot.player?.hp ?? null,
            playerMaxHp: snapshot.player?.maxHp ?? null,
            inventoryCount: Array.isArray(snapshot.inventory) ? snapshot.inventory.length : 0
        };
    });
    registerInteractUiuxModelReader("World", () => {
        const snapshot = WORLD_AUTHORITY.getState();
        return {
            authorityId: WORLD_AUTHORITY.id,
            authorityVersion: WORLD_AUTHORITY.version,
            revision: WORLD_AUTHORITY.getRevision(),
            mapId: snapshot.mapId || null,
            fieldObjectCount: Array.isArray(snapshot.fieldObjects) ? snapshot.fieldObjects.length : 0,
            runtimeRecordCount: Array.isArray(snapshot.runtimeRecords) ? snapshot.runtimeRecords.length : 0
        };
    });
    registerInteractUiuxModelReader("Hostile", () => {
        const encounter = YOMA_ENCOUNTER_AUTHORITY.getState();
        const manifestations = YOMA_MANIFESTATION_AUTHORITY.getState();
        return {
            categoryVersion: "0.1.0",
            encounterAuthorityVersion: YOMA_ENCOUNTER_AUTHORITY.version,
            manifestationAuthorityVersion: YOMA_MANIFESTATION_AUTHORITY.version,
            movementSteps: encounter.movementSteps,
            encounterNumber: encounter.encounterNumber,
            manifestationCount: manifestations.manifestationCount,
            activeManifestationCount: manifestations.availableCount,
            snapshotFingerprint: interactUiuxFingerprint({ encounter, manifestations, stalkerMarkers: activeStalkerMarkers }),
            stalkerMarkerCount: activeStalkerMarkers.length,
            mapId: WORLD_AUTHORITY.getMapData()?.id || null
        };
    });
    registerInteractUiuxModelReader("Runtime", async () => {
        const status = await runtimeBlobRuntime?.receptacle?.getStatus?.();
        return {
            receptacleVersion: "0.1.0",
            revision: status?.revision ?? null,
            eventCounts: status?.eventCounts || {
                Runtime_Talk: 0,
                Runtime_Inspect: 0,
                Runtime_Notification_Party: 0
            }
        };
    });
    registerInteractUiuxModelReader("Battle", () => {
        const snapshot = battleBlobRuntime?.authority?.getState?.() || null;
        const battle = snapshot?.battle || BATTLE_AUTHORITY.getPersistenceSnapshot();
        const turn = snapshot?.turn || TURN_AUTHORITY.getPersistenceSnapshot();
        return {
            persistenceVersion: "0.1.0",
            battleAuthorityVersion: BATTLE_AUTHORITY.version,
            turnAuthorityVersion: TURN_AUTHORITY.version,
            battleRevision: BATTLE_AUTHORITY.getRevision(),
            turnRevision: TURN_AUTHORITY.getRevision(),
            phase: battle.phase,
            encounterId: battle.encounterId,
            participantCount: Array.isArray(battle.participants) ? battle.participants.length : 0,
            turnPhase: turn.phase,
            turnRound: turn.round,
            activeActorId: turn.activeActorId
        };
    });
}

function startInteractUiuxBlobCapture() {
    if (interactUiuxBlobRuntime) {
        interactUiuxBlobRuntime.close().catch(error =>
            console.error("[XANADU] Previous Interact UI/UX capture did not close cleanly.", error)
        );
        interactUiuxBlobRuntime = null;
    }
    const sessionId = getSessionSeed();
    if (!sessionId) {
        console.error("[XANADU] Interact UI/UX persistence was not started because the canonical session seed is missing.");
        return null;
    }
    configureInteractUiuxModelReaders();
    const sources = Array.from(new Set([
        GAME_STATE_AUTHORITY,
        WORLD_AUTHORITY,
        hostileBlobRuntime,
        runtimeBlobRuntime,
        battleBlobRuntime?.authority,
        ...interactUiuxModelSources.values()
    ])).filter(source => source && typeof source.subscribe === "function");
    interactUiuxBlobRuntime = createInteractUiuxBlobRuntime({
        sessionId,
        interfaceAuthority: INTERFACE_AUTHORITY,
        readModels: readInteractUiuxModelContext,
        sources,
        onError: (error, context) =>
            console.error("[XANADU] Interact UI/UX persistence capture failed.", context, error)
    });
    if (!interactUiuxBlobRuntime.enabled) {
        console.warn("[XANADU] Interact UI/UX persistence is disabled for this session.", interactUiuxBlobRuntime.error);
        return interactUiuxBlobRuntime;
    }
    if (typeof window !== "undefined") {
        window.XANADU_INTERACT_UIUX_PERSISTENCE = Object.freeze({
            getStatus: () => interactUiuxBlobRuntime?.getStatus?.() || { enabled: false },
            getLatestEvent: () => interactUiuxBlobRuntime?.receptacle?.getLatestEvent?.() || null,
            getEvents: (limit = 100) => interactUiuxBlobRuntime?.receptacle?.getEvents?.(limit) || Promise.resolve([]),
            readBlob: token => interactUiuxBlobRuntime?.receptacle?.readBlob?.(token),
            restoreExact: token => interactUiuxBlobRuntime?.restoreExact?.(token),
            restorePresentation: token => interactUiuxBlobRuntime?.restorePresentation?.(token),
            captureNow: (reason, source) => interactUiuxBlobRuntime?.captureNow?.(reason, source),
            flush: () => interactUiuxBlobRuntime?.flush?.(),
            registerModelReader: registerInteractUiuxModelReader
        });
    }
    console.info("[XANADU] Interact UI/UX cross-model persistence connected.", {
        sessionId,
        models: [...interactUiuxModelReaders.keys()]
    });
    return interactUiuxBlobRuntime;
}

function addWorldReferences(result = {}) {
    const ids = new Set();
    for (const value of [result.talkerInstanceId, result.targetId, result.target?.id, result.talkerId === "door" ? result.doorId : null]) {
        if (typeof value === "string" && value.trim()) ids.add(value);
    }
    for (const reference of Array.isArray(result.worldReferences) ? result.worldReferences : []) {
        const id = typeof reference === "string" ? reference : reference?.id;
        if (typeof id === "string" && id.trim()) ids.add(id);
    }
    const references = [...ids].map(id => WORLD_AUTHORITY.getObjectReference?.(id)).filter(Boolean)
        .map(reference => ({ id: reference.id, label: reference.label }));
    return references.length ? { ...result, worldReferences: references } : result;
}
function recordRuntimeTalk(eventType, result = {}, source = "CORE_ENTRY") {
    return runtimeBlobRuntime?.headless?.Runtime_Talk?.({
        eventType, result: addWorldReferences(result), source
    }) || Promise.resolve(null);
}

function recordRuntimeInspect(eventType, result = {}, source = "CORE_ENTRY") {
    return runtimeBlobRuntime?.headless?.Runtime_Inspect?.({
        eventType, result: addWorldReferences(result), source
    }) || Promise.resolve(null);
}

function recordRuntimeNotificationParty(eventType, result = {}, source = "CORE_ENTRY") {
    return runtimeBlobRuntime?.headless?.Runtime_Notification_Party?.({
        eventType, result: addWorldReferences(result), source
    }) || Promise.resolve(null);
}

function startBattleBlobCapture(captureInitialState = true) {
    if (battleBlobRuntime) {
        battleBlobRuntime.close().catch(error => console.error("[XANADU] Previous Battle capture did not close cleanly.", error));
        battleBlobRuntime = null;
    }
    const sessionId = getSessionSeed();
    if (!sessionId) {
        console.error("[XANADU] Battle persistence was not started because the canonical session seed is missing.");
        return null;
    }
    battleBlobRuntime = createBattleBlobRuntime({
        battleAuthority: BATTLE_AUTHORITY,
        turnAuthority: TURN_AUTHORITY,
        sessionId,
        captureInitialState,
        onError: (error, context) => console.error("[XANADU] Battle persistence capture failed.", context, error)
    });
    if (!battleBlobRuntime.enabled) {
        console.warn("[XANADU] Battle persistence is disabled for this session.", battleBlobRuntime.error);
        return battleBlobRuntime;
    }
    if (typeof window !== "undefined") {
        window.XANADU_BATTLE_PERSISTENCE = Object.freeze({
            getStatus: () => battleBlobRuntime?.getStatus?.() || { enabled: false },
            readBlob: token => battleBlobRuntime?.receptacle?.readBlob?.(token),
            readLatestRevisionRecord: () => battleBlobRuntime?.receptacle?.readLatestRevisionRecord?.(),
            readRevisionRecord: sequence => battleBlobRuntime?.receptacle?.readRevisionRecord?.(sequence),
            restoreExact: token => battleBlobRuntime?.restoreExact?.(token)
        });
    }
    console.info("[XANADU] Battle blob capture connected.", {
        sessionId, battleAuthorityVersion: BATTLE_AUTHORITY.version,
        turnAuthorityVersion: TURN_AUTHORITY.version
    });
    return battleBlobRuntime;
}

function connectWorldRestoreProjection() {
    if (worldRestoreUnsubscribe) return;
    worldRestoreUnsubscribe = WORLD_AUTHORITY.subscribe((snapshot, revision, operation) => {
        if (operation?.method !== "restoreSnapshot") return;
        const restoredTalkers = new Map(
            (snapshot.fieldObjects || [])
                .filter(record => record.kind === "talker")
                .map(record => [record.id, record])
        );
        for (const record of [...talkerRecords.values()]) {
            const saved = restoredTalkers.get(record.id);
            if (!saved) {
                WORLD_AUTHORITY.removeObservationTarget(record.eyeObservationId || ("talker-eye-" + record.id));
                for (const targetId of record.inspectTargetIds || []) WORLD_AUTHORITY.removeInspectableTarget(targetId);
                if (record.inspectTargetId) WORLD_AUTHORITY.removeInspectableTarget(record.inspectTargetId);
                if (record.talkerId === "obelisk") record.model?.parent?.remove(record.model);
                else YOMA_INSTANCE_AUTHORITY.removeYomaInstance(record.id);
                talkerRecords.delete(record.id);
                continue;
            }
            record.position = { x: saved.x, z: saved.z };
            const transform = saved.metadata?.transform;
            const position = transform?.position || { x: saved.x + 0.5, y: 0, z: saved.z + 0.5 };
            record.model?.position.set(position.x, position.y, position.z);
            if (transform?.rotation) record.model.rotation.y = transform.rotation.y;
            if (transform?.scale) record.model.scale.set(transform.scale.x, transform.scale.y, transform.scale.z);
            record.model?.updateMatrixWorld(true);
            record.edges = Array.isArray(saved.metadata?.edges) ? saved.metadata.edges.map(edge => ({ ...edge })) : (record.edges || []);
            if (record.inspectTargetId) WORLD_AUTHORITY.updateInspectableTarget(record.inspectTargetId, saved.x, saved.z);
            for (const target of saved.metadata?.inspectTargets || []) {
                WORLD_AUTHORITY.updateInspectableTarget(target.id, target.x, target.z);
            }
            WORLD_AUTHORITY.updateObservationTarget("talker-eye-" + record.id, saved.x, saved.z);
        }
        for (const saved of restoredTalkers.values()) {
            if (talkerRecords.has(saved.id)) continue;
            const metadata = saved.metadata || {};
            const transform = metadata.transform || {};
            const modelPosition = transform.position || { x: saved.x + 0.5, y: 0, z: saved.z + 0.5 };
            const rotationY = Number.isFinite(transform.rotation?.y) ? transform.rotation.y : 0;
            const scale = transform.scale || { x: 1, y: 1, z: 1 };
            const inspectTargets = Array.isArray(metadata.inspectTargets) ? metadata.inspectTargets : [];
            const createModel = () => saved.talkerId === "obelisk"
                ? WORLD_AUTHORITY.createObelisk(saved.x, saved.z, saved.id)
                : YOMA_INSTANCE_AUTHORITY.createYomaInstance(saved.talkerId, {
                    instanceId: saved.id,
                    position: { ...modelPosition },
                    rotation: { x: 0, y: rotationY, z: 0 },
                    scale: { ...scale }
                });
            const restored = spawnTalkerInstance({
                instanceId: saved.id,
                talkerId: saved.talkerId,
                position: { x: saved.x, z: saved.z },
                inspectTargetId: metadata.inspectTargetId || ("talker-inspect-" + saved.id),
                inspectTargets,
                recordFields: { edges: Array.isArray(metadata.edges) ? metadata.edges.map(edge => ({ ...edge })) : [] },
                createModel,
                isPlacementValid: model => WORLD_AUTHORITY.isPlacementClear(model),
                onPlacementRejected: model => {
                    if (saved.talkerId === "obelisk") model?.parent?.remove(model);
                    else YOMA_INSTANCE_AUTHORITY.removeYomaInstance(saved.id);
                }
            });
            if (!restored) console.error("[XANADU] World restore could not recreate a retained Talker field object.", saved.id);
        }
        const runtimeRecords = new Map((snapshot.runtimeRecords || []).map(record => [record.key, record.value]));
        const savedCandles = runtimeRecords.get("extinguishedFalseCandles");
        if (Array.isArray(savedCandles)) {
            extinguishedFalseCandles.clear();
            for (const id of savedCandles) if (typeof id === "string") extinguishedFalseCandles.add(id);
        }
        const savedRequirements = runtimeRecords.get("falseDoorRequirementLedger");
        if (Array.isArray(savedRequirements)) {
            falseDoorRequirementLedger.clear();
            for (const entry of savedRequirements) {
                if (entry && typeof entry.key === "string" && Array.isArray(entry.value)) {
                    falseDoorRequirementLedger.set(entry.key, [...entry.value]);
                }
            }
        }
        const savedQueues = runtimeRecords.get("roomKeyLootQueues");
        if (talkerMapData && savedQueues && typeof savedQueues === "object") {
            roomKeyLootProvider = createRoomKeyLootProvider(talkerMapData, savedQueues);
        }
        if (talkerMapData) buildFalseCandleAssociations(talkerMapData);
    });
}

function startWorldBlobCapture(captureInitialState = true) {
    if (worldBlobRuntime) {
        worldBlobRuntime.close().catch(error => console.error("[XANADU] Previous World capture did not close cleanly.", error));
        worldBlobRuntime = null;
    }
    const sessionId = getSessionSeed();
    if (!sessionId) {
        console.error("[XANADU] World persistence was not started because the canonical session seed is missing.");
        return null;
    }
    worldBlobRuntime = createWorldBlobRuntime({
        authority: WORLD_AUTHORITY,
        sessionId,
        captureInitialState,
        onError: (error, context) => console.error("[XANADU] World persistence capture failed.", context, error)
    });
    if (!worldBlobRuntime.enabled) {
        console.warn("[XANADU] World persistence is disabled for this session.", worldBlobRuntime.error);
        return worldBlobRuntime;
    }
    console.info("[XANADU] World blob capture connected.", { sessionId, authorityVersion: WORLD_AUTHORITY.version });
    return worldBlobRuntime;
}

function startHostileBlobCapture(captureInitialState = true) {
    if (hostileBlobRuntime) {
        hostileBlobRuntime.close().catch(error => console.error("[XANADU] Previous Hostile capture did not close cleanly.", error));
        hostileBlobRuntime = null;
    }
    const sessionId = getSessionSeed();
    if (!sessionId) {
        console.error("[XANADU] Hostile persistence was not started because the canonical session seed is missing.");
        return null;
    }
    hostileBlobRuntime = createHostileBlobRuntime({
        sessionId,
        sources: [YOMA_ENCOUNTER_AUTHORITY, YOMA_MANIFESTATION_AUTHORITY],
        captureInitialState,
        getPayload: snapshots => {
            const encounter = snapshots[YOMA_ENCOUNTER_AUTHORITY.id] || {};
            const manifestations = snapshots[YOMA_MANIFESTATION_AUTHORITY.id] || {};
            return {
                encounter: {
                    movementSteps: encounter.movementSteps,
                    currentThreshold: encounter.currentThreshold,
                    minimumSteps: encounter.minimumSteps,
                    maximumSteps: encounter.maximumSteps,
                    encounterNumber: encounter.encounterNumber,
                    lastEncounter: encounter.lastEncounter
                },
                manifestations: manifestations.manifestations || [],
                lastTriggeredManifestation: manifestations.lastTriggeredManifestation || null,
                nextManifestationNumber: manifestations.nextManifestationNumber,
                stalkerMarkers: activeStalkerMarkers.map(marker => ({
                    ...marker,
                    position: marker.position ? { ...marker.position } : null
                })),
                mapId: WORLD_AUTHORITY.getMapData()?.id || null,
                stalkerEncounterNumber,
                lastStalkerRoomId
            };
        },
        onError: (error, context) => console.error("[XANADU] Hostile persistence capture failed.", context, error)
    });
    if (typeof window !== "undefined") {
        window.XANADU_HOSTILE_PERSISTENCE = Object.freeze({
            getStatus: () => hostileBlobRuntime?.getStatus?.() || { enabled: false },
            getLatestEvent: () => hostileBlobRuntime?.receptacle?.getLatestEvent?.() || null,
            readBlob: token => hostileBlobRuntime?.receptacle?.readBlob?.(token),
            restoreExact: token => restoreHostileBlobExact(token),
            flush: () => hostileBlobRuntime?.flush?.()
        });
    }
    console.info("[XANADU] Hostile blob capture connected.", {
        sessionId,
        category: "Hostile",
        sources: ["YOMA_ENCOUNTER", "YOMA_MANIFESTATION", "CORE_ENTRY"]
    });
    return hostileBlobRuntime;
}

async function reconnectInteractUiuxAfterHostileRestore() {
    const previous = interactUiuxBlobRuntime;
    interactUiuxBlobRuntime = null;
    if (previous) await previous.close();
    return startInteractUiuxBlobCapture();
}

async function restoreHostileBlobExact(blobToken) {
    if (!hostileBlobRuntime?.enabled) throw new Error("[XANADU] Hostile persistence is unavailable.");
    const previousRuntime = hostileBlobRuntime;
    await previousRuntime.close();
    hostileBlobRuntime = null;
    try {
        const result = await previousRuntime.receptacle.restoreExact(blobToken, {
        validate: async payload => {
            if (!payload || typeof payload !== "object" || payload.mapId !== (WORLD_AUTHORITY.getMapData()?.id || null)) {
                throw new Error("Hostile snapshot belongs to a different or unavailable map.");
            }
            const encounter = YOMA_ENCOUNTER_AUTHORITY.validateSnapshot(payload.encounter);
            const manifestations = YOMA_MANIFESTATION_AUTHORITY.validateSnapshot({
                manifestations: payload.manifestations,
                lastTriggeredManifestation: payload.lastTriggeredManifestation,
                nextManifestationNumber: payload.nextManifestationNumber
            });
            if (!Array.isArray(payload.stalkerMarkers) || !Number.isInteger(payload.stalkerEncounterNumber) || payload.stalkerEncounterNumber < 0 || (payload.lastStalkerRoomId !== null && typeof payload.lastStalkerRoomId !== "string")) {
                throw new TypeError("Hostile stalker state is invalid.");
            }
            const ids = new Set();
            const stalkerMarkers = payload.stalkerMarkers.map(marker => {
                if (!marker || typeof marker !== "object" || typeof marker.id !== "string" || !marker.id.trim() || ids.has(marker.id)) {
                    throw new TypeError("Hostile stalker marker identity is invalid.");
                }
                ids.add(marker.id);
                if (marker.position && (!Number.isFinite(marker.position.x) || !Number.isFinite(marker.position.z))) {
                    throw new TypeError("Hostile stalker marker position is invalid.");
                }
                return structuredClone(marker);
            });
            return {
                encounter,
                manifestations: manifestations.manifestations,
                lastTriggeredManifestation: manifestations.lastTriggeredManifestation,
                nextManifestationNumber: manifestations.nextManifestationNumber,
                stalkerMarkers,
                mapId: payload.mapId,
                stalkerEncounterNumber: payload.stalkerEncounterNumber,
                lastStalkerRoomId: payload.lastStalkerRoomId ?? null
            };
        },
        apply: async payload => {
            YOMA_ENCOUNTER_AUTHORITY.restoreSnapshot(payload.encounter);
            YOMA_MANIFESTATION_AUTHORITY.restoreSnapshot({
                manifestations: payload.manifestations,
                lastTriggeredManifestation: payload.lastTriggeredManifestation,
                nextManifestationNumber: payload.nextManifestationNumber
            });
            activeStalkerMarkers = structuredClone(payload.stalkerMarkers);
            stalkerEncounterNumber = payload.stalkerEncounterNumber;
            lastStalkerRoomId = payload.lastStalkerRoomId ?? null;
            return true;
        },
        read: async () => {
            const encounter = YOMA_ENCOUNTER_AUTHORITY.getState();
            const manifestations = YOMA_MANIFESTATION_AUTHORITY.getState();
            return {
                encounter: {
                    movementSteps: encounter.movementSteps,
                    currentThreshold: encounter.currentThreshold,
                    minimumSteps: encounter.minimumSteps,
                    maximumSteps: encounter.maximumSteps,
                    encounterNumber: encounter.encounterNumber,
                    lastEncounter: encounter.lastEncounter
                },
                manifestations: manifestations.manifestations || [],
                lastTriggeredManifestation: manifestations.lastTriggeredManifestation || null,
                nextManifestationNumber: manifestations.nextManifestationNumber,
                stalkerMarkers: activeStalkerMarkers.map(marker => ({
                    ...marker,
                    position: marker.position ? { ...marker.position } : null
                })),
                mapId: WORLD_AUTHORITY.getMapData()?.id || null,
                stalkerEncounterNumber,
                lastStalkerRoomId
            };
        }
        });
        startHostileBlobCapture(false);
        await reconnectInteractUiuxAfterHostileRestore();
        return result;
    } catch (error) {
        startHostileBlobCapture(false);
        await reconnectInteractUiuxAfterHostileRestore();
        throw error;
    }
}

function createRoomKeyLootProvider(mapData, persistentQueues = null) {
    const roomCells = new Map();
    const tileByKey = new Map((mapData.tiles || []).map(tile => [tile.x + "," + tile.z, tile]));
    const visited = new Set();
    let roomNumber = 0;

    for (const tile of mapData.tiles || []) {
        if (!["room", "startRoom"].includes(tile.terrain)) continue;
        const startKey = tile.x + "," + tile.z;
        if (visited.has(startKey)) continue;
        roomNumber++;
        const roomId = "room-" + roomNumber;
        const queue = [{ x: tile.x, z: tile.z }];
        visited.add(startKey);
        while (queue.length) {
            const current = queue.shift();
            roomCells.set(current.x + "," + current.z, roomId);
            for (const [dx,dz] of [[0,-1],[1,0],[0,1],[-1,0]]) {
                const nx = current.x + dx, nz = current.z + dz;
                const key = nx + "," + nz;
                if (visited.has(key) || !["room", "startRoom"].includes(tileByKey.get(key)?.terrain)) continue;
                visited.add(key);
                queue.push({ x: nx, z: nz });
            }
        }
    }

    const keyQueues = new Map();
    const keyTypes = { rustyKey: "rusty", silverKey: "silver", bossKey: "boss" };
    for (const placement of mapData.placements || []) {
        const keyType = keyTypes[placement.type];
        if (!keyType) continue;
        const roomId = roomCells.get(placement.x + "," + placement.z);
        if (!roomId) throw new Error("[XANADU] A key marker is not assigned to a room.");
        if (!keyQueues.has(roomId)) keyQueues.set(roomId, []);
        keyQueues.get(roomId).push(keyType);
    }

    if (persistentQueues && typeof persistentQueues === "object") {
        for (const [roomId, values] of Object.entries(persistentQueues)) {
            if (keyQueues.has(roomId) && Array.isArray(values)) keyQueues.set(roomId, values.filter(value => ["rusty", "silver", "boss"].includes(value)));
        }
    }
    const provider = position => {
        if (!position || !Number.isFinite(position.x) || !Number.isFinite(position.z)) return null;
        const roomId = roomCells.get(Math.floor(position.x) + "," + Math.floor(position.z));
        const queue = roomId ? keyQueues.get(roomId) : null;
        if (!queue?.length) return null;
        const value = queue.shift();
        WORLD_AUTHORITY.setWorldRuntimeRecord("roomKeyLootQueues", provider.getPersistentState());
        return value;
    };
    provider.getPersistentState = () => Object.freeze(Object.fromEntries(
        [...keyQueues.entries()].map(([roomId, queue]) => [roomId, Object.freeze([...queue])])
    ));
    WORLD_AUTHORITY.setWorldRuntimeRecord("roomKeyLootQueues", provider.getPersistentState());
    return provider;
}


function buildMapRoomLookup(mapData) {
    const tiles = new Map((mapData.tiles || []).map(tile => [tile.x + "," + tile.z, tile]));
    const lookup = new Map();
    let roomNumber = 0;
    for (const tile of mapData.tiles || []) {
        if (!["room", "startroom", "saferoom"].includes(String(tile.terrain || "").toLowerCase())) continue;
        const startKey = tile.x + "," + tile.z;
        if (lookup.has(startKey)) continue;
        const roomId = "room-" + (++roomNumber);
        const queue = [{ x: tile.x, z: tile.z }];
        lookup.set(startKey, roomId);
        while (queue.length) {
            const current = queue.shift();
            for (const [dx, dz] of [[0,-1],[1,0],[0,1],[-1,0]]) {
                const x = current.x + dx, z = current.z + dz;
                const key = x + "," + z;
                if (lookup.has(key) || !["room", "startroom", "saferoom"].includes(String(tiles.get(key)?.terrain || "").toLowerCase())) continue;
                lookup.set(key, roomId);
                queue.push({ x, z });
            }
        }
    }
    return lookup;
}

function getMapRoomId(position) {
    if (!position || !Number.isFinite(position.x) || !Number.isFinite(position.z)) return null;
    return activeMapRoomLookup.get(Math.floor(position.x) + "," + Math.floor(position.z)) || null;
}

function beginStalkerEncounter(marker, playerState, triggerType) {
    const encounterId = "map-" + marker.mapId + "-stalker-" + marker.index + "-" + triggerType + "-" + (++stalkerEncounterNumber);
    const result = YOMA_MANIFESTATION_AUTHORITY.beginManifestationEncounter({
        id: encounterId,
        yomaId: marker.yomaId,
        position: { x: playerState.x + 0.5, z: playerState.z + 0.5 },
        metadata: {
            mapMarkerType: marker.type || (marker.mimic ? "stalkerMimicChestMarker" : "stalkerSpawnMarker"),
            sourceMarkerId: marker.id,
            stalkerAmbush: triggerType === "room-ambush",
            stalkerFollowUp: triggerType === "post-battle-follow-up"
        }
    });
    if (result?.triggered) {
        if (triggerType === "room-ambush") marker.ambushTriggered = true;
        if (marker.footsteps) WORLD_AUTHORITY.removeStalkerFootprintDecal(marker.id);
        return true;
    }
    return false;
}

function isSafeRoom(playerState) {
    if (!playerState || !Number.isFinite(playerState.x) || !Number.isFinite(playerState.z)) return false;
    const x = Math.floor(playerState.x);
    const z = Math.floor(playerState.z);
    const tile = (talkerMapData?.tiles || []).find(entry => entry.x === x && entry.z === z);
    return String(tile?.terrain || "").toLowerCase() === "saferoom";
}

function updateStalkerFootsteps(marker, playerState, stepCount, onComplete = null) {
    if (!marker?.footsteps) return false;
    const directions = [
        { x: 0, z: -1 },
        { x: 1, z: 0 },
        { x: 0, z: 1 },
        { x: -1, z: 0 }
    ];
    let created = false;
    if (!marker.footstepsStartPosition) {
        const start = WORLD_AUTHORITY.findNearestWalkableTileOutsideView(
            playerState.x, playerState.z
        );
        if (!start) return false;
        const dxToPlayer = Math.floor(playerState.x) - start.x;
        const dzToPlayer = Math.floor(playerState.z) - start.z;
        const startDirection = Math.abs(dxToPlayer) >= Math.abs(dzToPlayer)
            ? (dxToPlayer >= 0 ? 1 : 3)
            : (dzToPlayer >= 0 ? 2 : 0);
        marker.footstepsStartPosition = start;
        marker.footstepsPath = [start];
        if (!WORLD_AUTHORITY.createStalkerFootprintDecal(
            marker.id, start.x, start.z, startDirection
        )) {
            marker.footstepsStartPosition = null;
            marker.footstepsPath = [];
            return false;
        }
        created = true;
    }
    if (!Array.isArray(marker.footstepsPath) || marker.footstepsPath.length === 0) {
        marker.footstepsPath = [marker.footstepsStartPosition];
    }
    const last = marker.footstepsPath[marker.footstepsPath.length - 1];
    const playerTile = { x: Math.floor(playerState.x), z: Math.floor(playerState.z) };
    const dx = playerTile.x - last.x;
    const dz = playerTile.z - last.z;
    const distance = Math.abs(dx) + Math.abs(dz);
    if (distance > 0 && (dx === 0 || dz === 0)) {
        const stepX = Math.sign(dx);
        const stepZ = Math.sign(dz);
        for (let index = 1; index <= distance; index++) {
            marker.footstepsPath.push({
                x: last.x + stepX * index,
                z: last.z + stepZ * index
            });
        }
    }
    const path = marker.footstepsPath;
    const segments = path.length - 1;
    if (segments <= 0) return false;
    const travel = Math.min(
        segments,
        Math.max(0, segments * (stepCount - 1) / STALKER_AMBUSH_STEP_THRESHOLD)
    );
    let targetX, targetZ, pathDirection = playerState.direction;
    let from, to, segmentProgress = 0;
    if (travel >= segments) {
        to = path[path.length - 1];
        from = path[path.length - 2];
        targetX = to.x;
        targetZ = to.z;
    } else {
        const segmentIndex = Math.floor(travel);
        segmentProgress = travel - segmentIndex;
        from = path[segmentIndex];
        to = path[segmentIndex + 1];
        targetX = from.x + (to.x - from.x) * segmentProgress;
        targetZ = from.z + (to.z - from.z) * segmentProgress;
    }
    const segmentX = to.x - from.x;
    const segmentZ = to.z - from.z;
    if (segmentX > 0) pathDirection = 1;
    else if (segmentX < 0) pathDirection = 3;
    else if (segmentZ > 0) pathDirection = 2;
    else if (segmentZ < 0) pathDirection = 0;
    if (!created) {
        const updated = WORLD_AUTHORITY.updateStalkerFootprintDecal(
            marker.id, targetX, targetZ, pathDirection, onComplete
        );
        if (updated) return true;
        if (!WORLD_AUTHORITY.createStalkerFootprintDecal(
            marker.id, targetX, targetZ, pathDirection
        )) return false;
        if (onComplete) onComplete();
        return true;
    }
    return WORLD_AUTHORITY.updateStalkerFootprintDecal(
        marker.id, targetX, targetZ, pathDirection, onComplete
    );
}

function processStalkerRoomStep(playerState) {
    const roomId = getMapRoomId(playerState);
    if (isSafeRoom(playerState)) {
        lastStalkerRoomId = roomId;
        hostileBlobRuntime?.captureNow?.("stalker-safe-room-step", "CORE_ENTRY");
        return true;
    }
    if (roomId !== lastStalkerRoomId) {
        const mimic = activeStalkerMarkers.find(marker => marker.roomId === roomId && marker.mimic && !marker.mimicHintShown);
        if (mimic) {
            GAME_STATE_AUTHORITY.addLog("The chest looks ordinary at first glance, but its proportions seem just a little wrong.", "exploration");
            mimic.mimicHintShown = true;
        }
        lastStalkerRoomId = roomId;
    }
    const pending = activeStalkerMarkers.find(marker => marker.armed && !marker.ambushTriggered);
    if (pending) {
        if (pending.footsteps && pending.ambushPending) return true;
        if (pending.footsteps) {
            pending.ambushPending = true;
            const arrivalStepCount = ++pending.stepsInsideRoom;
            let queued = false;
            try {
                queued = updateStalkerFootsteps(
                    pending,
                    playerState,
                    arrivalStepCount,
                    () => {
                        pending.ambushPending = false;
                        try {
                            if (!beginStalkerEncounter(pending, playerState, "room-ambush")) {
                                console.warn("[XANADU] Stalker Footsteps reached the Player but the manifestation did not begin.");
                            }
                        } catch (error) {
                            console.error("[XANADU] Stalker Footsteps encounter could not begin.", error);
                        } finally {
                            hostileBlobRuntime?.captureNow?.("stalker-footsteps-arrival", "CORE_ENTRY");
                        }
                    }
                );
            } catch (error) {
                console.error("[XANADU] Stalker Footsteps final approach failed.", error);
            }
            if (queued) return true;
            pending.ambushPending = false;
        }
        try {
            if (beginStalkerEncounter(pending, playerState, "room-ambush")) return true;
        } catch (error) {
            GAME_STATE_AUTHORITY.addLog("Something is approaching fast.", "exploration");
            console.error("[XANADU] Stalker room ambush could not begin.", error);
        }
    }
    if (!roomId) { hostileBlobRuntime?.captureNow?.("stalker-room-step", "CORE_ENTRY"); return false; }
    for (const marker of activeStalkerMarkers) {
        if (marker.roomId !== roomId || marker.armed || marker.ambushTriggered) continue;
        const nextStepCount = marker.stepsInsideRoom + 1;
        if (marker.footsteps) {
            try { updateStalkerFootsteps(marker, playerState, nextStepCount); }
            catch (error) { console.warn("[XANADU] Stalker footprint presentation could not update.", marker.id, error); }
        }
        marker.stepsInsideRoom = nextStepCount;
        if (marker.stepsInsideRoom >= STALKER_AMBUSH_STEP_THRESHOLD) {
            marker.armed = true;
            GAME_STATE_AUTHORITY.addLog("Something is approaching fast.", "exploration");
        }
    }
    hostileBlobRuntime?.captureNow?.("stalker-room-step", "CORE_ENTRY");
    return false;
}

function buildStalkerMarkers(mapData) {
    activeMapRoomLookup = buildMapRoomLookup(mapData);
    buildFalseCandleAssociations(mapData);
    activeStalkerMarkers = [];
    lastStalkerRoomId = null;
    const pool = new Set(YOMA_MANIFESTATION_AUTHORITY.getManifestationPool());
    const placements = (mapData.placements || []).filter(placement =>
        placement.type === "stalkerSpawnMarker" ||
        placement.type === "stalkerMimicChestMarker"
    );
    placements.forEach((placement, index) => {
        const roomId = activeMapRoomLookup.get(placement.x + "," + placement.z);
        const candidates = getYomaByCategory("Stalker").filter(yoma => pool.has(yoma.id));
        if (!roomId || !candidates.length) {
            console.warn("[XANADU] Stalker marker has no eligible room or Stalker Yōma.", placement);
            return;
        }
        const marker = {
            id: "map-" + mapData.id + "-stalker-" + (index + 1),
            mapId: mapData.id,
            index: index + 1,
            yomaId: candidates[Math.floor(Math.random() * candidates.length)].id,
            position: { x: placement.x, z: placement.z },
            roomId,
            type: placement.type,
            mimic: placement.type === "stalkerMimicChestMarker",
            footsteps: placement.type === "stalkerSpawnMarker",
            mimicHintShown: false,
            footstepsStartPosition: null,
            footstepsPath: [],
            ambushPending: false,
            stepsInsideRoom: 0,
            armed: false,
            ambushTriggered: false
        };
        activeStalkerMarkers.push(marker);
        if (marker.mimic) {
            try { WORLD_AUTHORITY.createMimicChest(placement.x, placement.z, marker.id); }
            catch (error) { console.warn("[XANADU] Mimic Chest model could not be placed.", placement, error); }
        }
    });
    hostileBlobRuntime?.captureNow?.("stalker-markers-registered", "CORE_ENTRY");
    console.info("[XANADU] Condition-driven Stalker room markers registered.", {
        mapId: mapData.id, markers: activeStalkerMarkers.length,
        ambushSteps: STALKER_AMBUSH_STEP_THRESHOLD,
        mimicChests: activeStalkerMarkers.filter(marker => marker.mimic).length,
        footsteps: activeStalkerMarkers.filter(marker => marker.footsteps).length
    });
}

function buildNurikabeRuns(edges) {
    const groups = new Map();

    for (const edge of edges || []) {
        if (edge.type !== "yoma") continue;

        const direction = String(edge.direction || "").toLowerCase();
        let axis;
        let fixed;
        let start;

        if (direction === "east" || direction === "west") {
            axis = "vertical";
            fixed = direction === "east" ? edge.x + 1 : edge.x;
            start = edge.z;
        } else if (direction === "north" || direction === "south") {
            axis = "horizontal";
            fixed = direction === "south" ? edge.z + 1 : edge.z;
            start = edge.x;
        } else {
            console.warn("[XANADU] Ignoring Nurikabe marker with an invalid edge direction.", edge);
            continue;
        }

        const key = axis + ":" + fixed + ":" + direction;
        if (!groups.has(key)) {
            groups.set(key, { axis, fixed, direction, starts: [] });
        }
        groups.get(key).starts.push(start);
    }

    const runs = [];

    for (const group of groups.values()) {
        const starts = [...new Set(group.starts)].sort((a, b) => a - b);
        let runStart = null;
        let previous = null;

        const commitRun = () => {
            if (runStart === null) return;
            runs.push({
                axis: group.axis,
                fixed: group.fixed,
                direction: group.direction,
                start: runStart,
                length: previous - runStart + 1
            });
        };

        for (const start of starts) {
            if (runStart === null) {
                runStart = start;
                previous = start;
            } else if (start === previous + 1) {
                previous = start;
            } else {
                commitRun();
                runStart = start;
                previous = start;
            }
        }

        commitRun();
    }

    return runs.sort((a, b) =>
        a.axis.localeCompare(b.axis) ||
        a.fixed - b.fixed ||
        a.start - b.start
    );
}


async function registerHeroProfileInventory(runtime) {
    const packages = Object.create(null);
    const entries = [];
    if (HERO_SOURCE_AVAILABLE) {
        for (const filename of HERO_PROFILE_FILES) {
            const url = new URL(encodeURIComponent(filename), HERO_PROFILES_RAW_BASE);
            let response = null;
            try { response = await fetch(url, { cache: "no-store" }); } catch {}
            if (!response?.ok) {
                const cdnUrl = "https://cdn.jsdelivr.net/gh/ArcWerkz/Xanadu@" +
                    HERO_SOURCE_COMMIT + "/Data/Hero/Packages/" + encodeURIComponent(filename);
                try { response = await fetch(cdnUrl, { cache: "no-store" }); } catch {}
            }
            if (!response?.ok) {
                throw new Error('[XANADU] Published Hero profile "' + filename +
                    '" could not be retrieved from pinned source ' + HERO_SOURCE_REF +
                    "@" + HERO_SOURCE_COMMIT + " (HTTP " + response.status + ").");
            }
            let packageData;
            try { packageData = await response.json(); }
            catch { throw new Error('[XANADU] Published Hero profile "' + filename + '" is not valid JSON.'); }
            if (!packageData || packageData.schema !== "xanadu.character-profile-package" ||
                packageData.schemaVersion !== "1.0.0" || typeof packageData.id !== "string" ||
                !packageData.id.trim() || !packageData.identityCard || !packageData.movementPackage) {
                throw new Error('[XANADU] Published Hero profile "' + filename + '" has an unsupported or incomplete package contract.');
            }
            if (Object.prototype.hasOwnProperty.call(packages, packageData.id)) {
                throw new Error('[XANADU] Duplicate published Character Profile ID "' + packageData.id + '".');
            }
            packages[packageData.id] = packageData;
            entries.push(Object.freeze({
                id: packageData.id,
                name: String(packageData.name || packageData.identityCard.lore?.name || packageData.id),
                filename,
                identityCardId: packageData.bindings?.identityCardId || packageData.identityCard.id || null,
                movementCardId: packageData.bindings?.movementCardId || packageData.movementPackage.card?.id || null,
                movementProfileId: packageData.profileId || "default"
            }));
        }
    }
    async function fetchOptionalHeroAuthoringFile(filename) {
        if (!HERO_SOURCE_AVAILABLE) return null;
        if (filename === "character-authoring-package.json" && !HERO_AUTHORING_PACKAGE_AVAILABLE) return null;
        if (filename === "skill-chip-database.json" && !SKILL_CHIP_DATABASE_AVAILABLE) return null;
        const rawUrl = "https://raw.githubusercontent.com/ArcWerkz/Xanadu/" +
            HERO_SOURCE_COMMIT + "/Data/Hero/Authoring/" + encodeURIComponent(filename);
        let response = await fetch(rawUrl, { cache: "no-store" });
        if (response.status === 404) return null;
        if (!response.ok) {
            const cdnUrl = "https://cdn.jsdelivr.net/gh/ArcWerkz/Xanadu@" +
                HERO_SOURCE_COMMIT + "/Data/Hero/Authoring/" + encodeURIComponent(filename);
            response = await fetch(cdnUrl, { cache: "no-store" });
        }
        if (response.status === 404) return null;
        if (!response.ok) throw new Error('[XANADU] Hero authoring data "' + filename +
            '" could not be retrieved from pinned source ' + HERO_SOURCE_REF + "@" + HERO_SOURCE_COMMIT + ".");
        try { return await response.json(); }
        catch { throw new Error('[XANADU] Hero authoring data "' + filename + '" is not valid JSON.'); }
    }

    const rawAuthoringPackage = await fetchOptionalHeroAuthoringFile("character-authoring-package.json");
    const authoringCollections = ["classes", "heroes", "companions", "creatures", "pendingSkills", "pendingConditions"];
    let authoringLedger;
    if (rawAuthoringPackage) {
        if (rawAuthoringPackage.schema !== "xanadu.character-authoring" ||
            rawAuthoringPackage.schemaVersion !== "2.0.0" ||
            authoringCollections.some(key => !Array.isArray(rawAuthoringPackage[key]))) {
            throw new Error("[XANADU] Published Hero authoring package has an unsupported schema or incomplete collections.");
        }
        for (const key of authoringCollections) {
            const ids = rawAuthoringPackage[key].map(item => item?.id);
            if (ids.some(id => typeof id !== "string" || !id.trim()) || new Set(ids).size !== ids.length) {
                throw new Error("[XANADU] Published Hero authoring collection " + key + " has missing or duplicate IDs.");
            }
        }
        authoringLedger = Object.freeze({
            available: true,
            sourceBranch: HERO_SOURCE_REF,
            sourceCommit: HERO_SOURCE_COMMIT,
            schema: rawAuthoringPackage.schema,
            schemaVersion: rawAuthoringPackage.schemaVersion,
            classes: Object.freeze(rawAuthoringPackage.classes),
            heroes: Object.freeze(rawAuthoringPackage.heroes),
            companions: Object.freeze(rawAuthoringPackage.companions),
            creatures: Object.freeze(rawAuthoringPackage.creatures),
            pendingSkills: Object.freeze(rawAuthoringPackage.pendingSkills),
            pendingConditions: Object.freeze(rawAuthoringPackage.pendingConditions)
        });
    } else {
        authoringLedger = Object.freeze({
            available: false,
            sourceBranch: HERO_SOURCE_REF || null,
            sourceCommit: HERO_SOURCE_COMMIT || null,
            classes: Object.freeze([]),
            heroes: Object.freeze([]),
            companions: Object.freeze([]),
            creatures: Object.freeze([]),
            pendingSkills: Object.freeze([]),
            pendingConditions: Object.freeze([])
        });
    }
    const rawSkillChipDatabase = await fetchOptionalHeroAuthoringFile("skill-chip-database.json");
    let skillChipDatabase;
    if (rawSkillChipDatabase) {
        if (rawSkillChipDatabase.schema !== "xanadu.skill-chip-database" ||
            rawSkillChipDatabase.version !== "1.0.0" || !Array.isArray(rawSkillChipDatabase.chips)) {
            throw new Error("[XANADU] Published Skill Chip database has an unsupported schema.");
        }
        const chipIds = rawSkillChipDatabase.chips.map(chip => chip?.id);
        if (chipIds.some(id => typeof id !== "string" || !id.trim()) || new Set(chipIds).size !== chipIds.length) {
            throw new Error("[XANADU] Published Skill Chip database has missing or duplicate IDs.");
        }
        skillChipDatabase = Object.freeze({
            available: true,
            sourceBranch: HERO_SOURCE_REF,
            sourceCommit: HERO_SOURCE_COMMIT,
            schema: rawSkillChipDatabase.schema,
            version: rawSkillChipDatabase.version,
            chips: Object.freeze(rawSkillChipDatabase.chips)
        });
    } else {
        skillChipDatabase = Object.freeze({
            available: false,
            sourceBranch: HERO_SOURCE_REF || null,
            sourceCommit: HERO_SOURCE_COMMIT || null,
            chips: Object.freeze([])
        });
    }

    entries.sort((a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id));
    const ledger = Object.freeze({
        sourceBranch: HERO_SOURCE_REF || null,
        sourceCommit: HERO_SOURCE_COMMIT || null,
        sourceDirectory: "Data/Hero/Packages/",
        discoveredAt: new Date().toISOString(),
        entries: Object.freeze(entries),
        packages: Object.freeze(packages)
    });
    runtime.registerAsset("characterProfileLedger", ledger);
    runtime.registerAsset("heroAuthoringLedger", authoringLedger);
    runtime.registerAsset("authoringClassCatalogue", authoringLedger.classes);
    runtime.registerAsset("authoringHeroCatalogue", authoringLedger.heroes);
    runtime.registerAsset("authoringCompanionCatalogue", authoringLedger.companions);
    runtime.registerAsset("authoringCreatureCatalogue", authoringLedger.creatures);
    runtime.registerAsset("authoringSkillCatalogue", authoringLedger.pendingSkills);
    runtime.registerAsset("authoringConditionCatalogue", authoringLedger.pendingConditions);
    runtime.registerAsset("skillChipDatabase", skillChipDatabase);
    console.info("[XANADU] Pinned Hero authoring data registered.", {
        authoringAvailable: authoringLedger.available,
        heroes: authoringLedger.heroes.length,
        customClasses: authoringLedger.classes.length,
        companions: authoringLedger.companions.length,
        creatures: authoringLedger.creatures.length,
        pendingSkills: authoringLedger.pendingSkills.length,
        pendingConditions: authoringLedger.pendingConditions.length,
        skillChipsAvailable: skillChipDatabase.available,
        skillChipCount: skillChipDatabase.chips.length
    });
    console.info("[XANADU] Pinned Hero Profile inventory registered.", {
        heroSourceBranch: HERO_SOURCE_REF || null,
        heroSourceCommit: HERO_SOURCE_COMMIT || null,
        packageCount: entries.length,
        packages: entries.map(entry => entry.filename)
    });
    return ledger;
}

async function registerStartingWorldMap(runtime, requestedMapId = null) {
    if (typeof runtime.registerAsset !== "function") {
        throw new Error("[XANADU] Runtime asset registration is unavailable.");
    }

    // The selected map-source commit is the content authority. The catalogue
    // supplies optional legacy BMP metadata only; XMAP archives are discovered
    // and registered directly from the selected branch inventory below.
    const catalogueUrl = new URL("catalogue.json", MAPS_RAW_BASE);
    let catalogueMaps = [];
    let catalogueDungeons = [];
    try {
        const catalogueResponse = await fetch(catalogueUrl, { cache: "no-store" });
        if (catalogueResponse.ok) {
            const catalogue = await catalogueResponse.json();
            if (catalogue && Array.isArray(catalogue.maps) && Array.isArray(catalogue.dungeons)) {
                catalogueMaps = catalogue.maps;
                catalogueDungeons = catalogue.dungeons;
            }
        }
    } catch {
        // Legacy metadata is optional. Its absence must not block XMAP loading.
    }

    const mapIds = new Set();
    const entries = catalogueMaps.filter(record => {
        if (
            !record ||
            typeof record.id !== "string" ||
            !/^[A-Za-z0-9_-]+$/.test(record.id) ||
            mapIds.has(record.id) ||
            !["auto", "mapdata", "objects", "none"].includes(record.sidecarFormat) ||
            !(record.dungeonId === null || typeof record.dungeonId === "string")
        ) return false;
        mapIds.add(record.id);
        return true;
    }).map(record => {
        return Object.freeze({
            id: record.id,
            bmp: new URL(record.id + ".bmp", MAPS_RAW_BASE).href,
            objects: record.sidecarFormat === "objects" || record.sidecarFormat === "auto"
                ? new URL(record.id + ".objects.json", MAPS_RAW_BASE).href
                : null,
            mapdata: record.sidecarFormat === "mapdata" || record.sidecarFormat === "auto"
                ? new URL(record.id + ".mapdata", MAPS_RAW_BASE).href
                : null,
            sidecarFormat: record.sidecarFormat,
            dungeonId: record.dungeonId,
            hasObjectData: record.sidecarFormat === "objects" || record.sidecarFormat === "auto",
            hasMapData: record.sidecarFormat === "mapdata" || record.sidecarFormat === "auto"
        });
    }).sort((a, b) => a.id.localeCompare(b.id));

    const discoveredLegacyMapIds = [];
    for (const filename of LEGACY_BMP_FILES) {
        const id = filename.slice(0, -4);
        if (mapIds.has(id)) continue;
        mapIds.add(id);
        discoveredLegacyMapIds.push(id);
        entries.push(Object.freeze({
            id,
            bmp: new URL(encodeURIComponent(filename), MAPS_RAW_BASE).href,
            objects: new URL(encodeURIComponent(id + ".objects.json"), MAPS_RAW_BASE).href,
            mapdata: new URL(encodeURIComponent(id + ".mapdata"), MAPS_RAW_BASE).href,
            sidecarFormat: "auto",
            dungeonId: null,
            hasObjectData: true,
            hasMapData: true
        }));
    }

    const discoveredDungeonIds = [];
    const discoveredArchives = new Map();
    for (const archiveName of XMAP_ARCHIVE_FILES) {
        const archiveUrl = new URL(encodeURIComponent(archiveName), MAPS_RAW_BASE).href;
        let archiveBuffer = null;
        let rawFailure = null;
        try {
            const archiveResponse = await fetch(archiveUrl, { cache: "no-store" });
            if (archiveResponse.ok) archiveBuffer = await archiveResponse.arrayBuffer();
            else rawFailure = "HTTP " + archiveResponse.status;
        } catch (error) {
            rawFailure = error?.message || String(error);
        }

        // Retry the same immutable archive revision through jsDelivr if raw
        // GitHub content is temporarily unavailable. No directory API fallback.
        if (!archiveBuffer) {
            const cdnUrl = "https://cdn.jsdelivr.net/gh/ArcWerkz/Xanadu@" +
                MAP_SOURCE_COMMIT + "/Authorities/03_GEOMETRY/MAPS/" +
                encodeURIComponent(archiveName);
            const cdnResponse = await fetch(cdnUrl, { cache: "no-store" });
            if (cdnResponse.ok) archiveBuffer = await cdnResponse.arrayBuffer();
            else {
                throw new Error('[XANADU] Discovered XMAP "' + archiveName +
                    '" could not be loaded (raw content: ' + rawFailure +
                    "; immutable CDN fallback: HTTP " + cdnResponse.status + ").");
            }
        }
        let archive;
        try {
            archive = await parseXmapBuffer(archiveBuffer);
        } catch (error) {
            console.error("[XANADU] Skipping an unreadable XMAP archive; other maps will continue loading.", {
                archive: archiveName,
                mapSourceCommit: MAP_SOURCE_COMMIT,
                error: error?.message || String(error)
            });
            continue;
        }
        for (const floor of archive.floors) {
            for (const warning of floor.warnings || []) {
                console.warn("[XANADU] XMAP floor loaded with a recovered map-data warning.", {
                    archive: archiveName, floorId: floor.id, ...warning
                });
            }
        }
        // The validated filename is a human-readable archive label. The XMAP
        // payload ID is authoritative for dungeon registration and lookup.
        if (discoveredArchives.has(archive.id)) {
            throw new Error('[XANADU] Multiple XMAP files declare the same internal dungeon ID "' + archive.id + '".');
        }
        discoveredDungeonIds.push(archive.id);
        discoveredArchives.set(archive.id, archive);
        for (const floor of archive.floors) {
            if (mapIds.has(floor.id)) throw new Error('[XANADU] XMAP floor ID "' + floor.id + '" conflicts with another registered map.');
            mapIds.add(floor.id);
            entries.push(Object.freeze({
                id: floor.id, bmp: null, objects: null, mapdata: null, sidecarFormat: "xmap",
                dungeonId: archive.id, archiveUrl, hasObjectData: false, hasMapData: false
            }));
        }
    }
    entries.sort((a, b) => a.id.localeCompare(b.id));

    const catalogueDungeonIds = [...new Set(catalogueDungeons)];
    if (
        catalogueDungeonIds.length !== catalogueDungeons.length ||
        catalogueDungeons.some(id => typeof id !== "string" || !/^[A-Za-z0-9_-]+$/.test(id))
    ) {
        catalogueDungeonIds.length = 0;
    }
    const dungeonIds = [...new Set([...catalogueDungeonIds, ...discoveredDungeonIds])];
    if (entries.some(entry => entry.dungeonId !== null && !dungeonIds.includes(entry.dungeonId))) {
        throw new Error("[XANADU] Map catalogue references an unknown dungeon.");
    }
    if (entries.length === 0) {
        throw new Error("[XANADU] The selected map source contains no loadable maps.");
    }

    const mapLedger = Object.freeze({
        source: catalogueUrl.href,
        sourceBranch: MAP_SOURCE_REF,
        sourceCommit: MAP_SOURCE_COMMIT,
        sourceDirectory: "Authorities/03_GEOMETRY/MAPS/", 
        dungeons: Object.freeze(dungeonIds.sort((a, b) => a.localeCompare(b))),
        discoveredAt: new Date().toISOString(),
        entries: Object.freeze(entries),
        maps: Object.freeze(entries.map(entry => entry.id))
    });

    runtime.registerAsset("mapLedger", mapLedger);
    runtime.registerAsset("mapCatalogue", mapLedger);
    runtime.registerAsset("xmapArchives", discoveredArchives);
    await registerHeroProfileInventory(runtime);

    let mapId;
    if (requestedMapId !== null && requestedMapId !== "") {
        if (!mapLedger.maps.includes(requestedMapId)) {
            throw new Error('[XANADU] Requested map "' + requestedMapId + '" was not found in the MAPS directory.');
        }
        mapId = requestedMapId;
    } else {
        mapId = mapLedger.maps[Math.floor(Math.random() * mapLedger.maps.length)];
    }

    const selectedEntry = entries.find(entry => entry.id === mapId);
    console.info("[XANADU] Runtime map selected from verified MAPS inventory.", {
        runtimeBranch: XANADU_SOURCE_REF,
        mapSourceBranch: MAP_SOURCE_REF,
        mapSourceCommit: MAP_SOURCE_COMMIT,
        mapCatalogueUrl: catalogueUrl.href,
        requestedMapId: requestedMapId || null,
        selectedMapId: mapId,
        selectedMapType: selectedEntry.sidecarFormat,
        selectedArchiveUrl: selectedEntry.archiveUrl || null,
        registeredMapCount: mapLedger.maps.length,
        discoveredLegacyMapIds,
        registeredMaps: mapLedger.maps
    });
    let dungeonMembership = null;
    let decoded;
    let placements = Object.freeze([]);
    let startPosition = null;
    let transitions = Object.freeze([]);
    let sourceUrl = null;
    let objectSource = null;
    let mapdataSource = null;
    let archiveSource = null;

    if (selectedEntry.archiveUrl) {
        const archive = discoveredArchives.get(selectedEntry.dungeonId);
        if (!archive || archive.id !== selectedEntry.dungeonId) throw new Error("[XANADU] Discovered XMAP archive is unavailable or has a mismatched identity.");
        decoded = archive.floors.find(floor => floor.id === mapId);
        if (!decoded) throw new Error('[XANADU] Map "' + mapId + '" is not present in its XMAP archive.');
        if (!Array.isArray(decoded.tiles) || decoded.tiles.length === 0) throw new Error('[XANADU] Selected world map "' + mapId + '" contains no walkable terrain.');
        placements = decoded.placements || Object.freeze([]);
        startPosition = decoded.startPosition || null;
        transitions = decoded.transitions || Object.freeze([]);
        sourceUrl = selectedEntry.archiveUrl;
        archiveSource = selectedEntry.archiveUrl;
        dungeonMembership = {
            manifest: { id: archive.id, floorCount: archive.floorCount, floors: archive.floors.map((floor, index) => ({ index, mapId: floor.id, sidecarFormat: "xmap" })) },
            floor: { index: decoded.floorIndex, mapId, sidecarFormat: "xmap" }
        };
    } else if (selectedEntry.dungeonId) {
        const manifestUrl = new URL(
            selectedEntry.dungeonId + ".dungeon",
            MAPS_RAW_BASE
        );
        const manifestResponse = await fetch(manifestUrl, { cache: "no-store" });
        if (!manifestResponse.ok) {
            throw new Error(
                '[XANADU] Dungeon manifest "' + selectedEntry.dungeonId +
                '" could not be loaded (HTTP ' + manifestResponse.status + ")."
            );
        }
        const manifest = parseDungeonManifestText(await manifestResponse.text());
        if (manifest.id !== selectedEntry.dungeonId) {
            throw new Error('[XANADU] Dungeon manifest ID does not match its filename: "' + selectedEntry.dungeonId + '".');
        }

        if (manifest.xmap) {
            if (selectedEntry.sidecarFormat !== "xmap") {
                throw new Error('[XANADU] Map "' + mapId + '" belongs to an XMAP dungeon but its catalogue entry is not marked xmap.');
            }
            const archiveUrl = new URL(manifest.xmap, MAPS_RAW_BASE);
            const archiveResponse = await fetch(archiveUrl, { cache: "no-store" });
            if (!archiveResponse.ok) {
                throw new Error('[XANADU] XMAP archive "' + manifest.xmap + '" could not be loaded (HTTP ' + archiveResponse.status + ").");
            }
            const archive = await parseXmapBuffer(await archiveResponse.arrayBuffer());
            if (archive.id !== manifest.id || archive.floorCount !== manifest.floorCount) {
                throw new Error("[XANADU] XMAP archive identity or floor count does not match its manifest.");
            }
            decoded = archive.floors.find(floor => floor.id === mapId);
            if (!decoded) {
                throw new Error('[XANADU] Map "' + mapId + '" is not present in its registered XMAP archive.');
            }
            if (!Array.isArray(decoded.tiles) || decoded.tiles.length === 0) {
                throw new Error('[XANADU] Selected world map "' + mapId + '" contains no walkable terrain.');
            }
            placements = decoded.placements || Object.freeze([]);
            startPosition = decoded.startPosition || null;
            transitions = decoded.transitions || Object.freeze([]);
            sourceUrl = archiveUrl.href;
            archiveSource = archiveUrl.href;
            dungeonMembership = {
                manifest,
                floor: { index: decoded.floorIndex, mapId, sidecarFormat: "xmap" }
            };
        } else {
            const floor = manifest.floors.find(entry => entry.mapId === mapId);
            if (!floor) {
                throw new Error('[XANADU] Map "' + mapId + '" is not present in its registered dungeon manifest.');
            }
            dungeonMembership = { manifest, floor };
        }
    } else if (selectedEntry.sidecarFormat === "xmap") {
        throw new Error('[XANADU] XMAP catalogue entry "' + mapId + '" must declare its dungeon ID.');
    }

    if (!decoded) {
        const mapUrl = new URL(mapId + ".bmp", MAPS_RAW_BASE);
        const mapResponse = await fetch(mapUrl, { cache: "no-store" });
        if (!mapResponse.ok) {
            throw new Error(
                '[XANADU] Selected world map "' + mapId +
                '" could not be loaded (HTTP ' + mapResponse.status + ")."
            );
        }
        decoded = parseMapBitmap(await mapResponse.arrayBuffer());
        if (!Array.isArray(decoded.tiles) || decoded.tiles.length === 0) {
            throw new Error(
                '[XANADU] Selected world map "' + mapId + '" contains no walkable terrain.'
            );
        }
        sourceUrl = mapUrl.href;
        const sidecarFormat = dungeonMembership?.floor.sidecarFormat || selectedEntry.sidecarFormat;
        const mapdataUrl = new URL(mapId + ".mapdata", MAPS_RAW_BASE);
        const objectUrl = new URL(mapId + ".objects.json", MAPS_RAW_BASE);
        const mapdataResponse = sidecarFormat === "objects" || sidecarFormat === "none"
            ? { ok: false, status: 404 }
            : await fetch(mapdataUrl, { cache: "no-store" });
        const objectResponse = sidecarFormat === "mapdata" || sidecarFormat === "none"
            ? null
            : mapdataResponse.ok
                ? null
                : await fetch(objectUrl, { cache: "no-store" });
        if (sidecarFormat === "mapdata" && !mapdataResponse.ok) {
            throw new Error('[XANADU] Map catalogue requires mapdata sidecar for "' + mapId + '" (HTTP ' + mapdataResponse.status + ").");
        }
        if (sidecarFormat === "objects" && !objectResponse?.ok) {
            throw new Error('[XANADU] Map catalogue requires JSON sidecar for "' + mapId + '" (HTTP ' + (objectResponse?.status ?? 404) + ").");
        }
        if (mapdataResponse.ok) {
            const parsed = parseMapDataText(await mapdataResponse.text(), decoded.tiles);
            placements = parsed.placements;
            startPosition = parsed.startPosition;
            transitions = parsed.transitions;
            mapdataSource = mapdataUrl.href;
        } else if (mapdataResponse.status !== 404) {
            throw new Error('[XANADU] Map data for "' + mapId + '" could not be loaded (HTTP ' + mapdataResponse.status + ").");
        } else if (objectResponse?.ok) {
            const objectData = parseMapObjectData(await objectResponse.json(), decoded.width, decoded.height, decoded.tiles);
            placements = objectData.placements;
            startPosition = objectData.startPosition;
            transitions = objectData.transitions || Object.freeze([]);
            objectSource = objectUrl.href;
        } else if (objectResponse && objectResponse.status !== 404) {
            throw new Error('[XANADU] Map object data for "' + mapId + '" could not be loaded (HTTP ' + objectResponse.status + ").");
        }
    }

    const mapAsset = Object.freeze({
        ...decoded,
        placements,
        startPosition,
        transitions,
        id: mapId,
        source: sourceUrl,
        objectSource,
        mapdataSource,
        archiveSource,
        dungeonId: dungeonMembership?.manifest.id || null,
        floorIndex: dungeonMembership?.floor.index ?? null,
        floorCount: dungeonMembership?.manifest.floorCount ?? null
    });

    runtime.registerAsset("worldMap", mapAsset);

    console.info("[XANADU] Runtime map catalogue registered.", {
        maps: mapLedger.maps,
        entries: mapLedger.entries.map(entry => ({
            id: entry.id,
            sidecarFormat: entry.sidecarFormat,
            dungeonId: entry.dungeonId
        }))
    });
    console.info("[XANADU] World map loaded for world construction.", {
        id: mapAsset.id,
        width: mapAsset.width,
        height: mapAsset.height,
        floors: mapAsset.tiles.length,
        edgeMarkers: mapAsset.edges.length,
        objectPlacements: mapAsset.placements.length,
        startPosition: mapAsset.startPosition,
        objectSource: mapAsset.objectSource,
        mapdataSource: mapAsset.mapdataSource,
        transitions: mapAsset.transitions.length
    });

    return mapAsset;
}

/* =========================================================
   TURN AUTHORITY

   Battle Authority owns battle participants and lifecycle.

   Turn Authority owns turn order and round progression.
   ========================================================= */

const SKILL_EXECUTION_AUTHORITY =
    createSkillExecutionAuthority({
        combatAuthority: COMBAT_AUTHORITY,
        battleAuthority: BATTLE_AUTHORITY,
        gameStateAuthority: GAME_STATE_AUTHORITY,
        getAccessoryInscriptionModifiers,
        getCurrentRound: () => Number(TURN_AUTHORITY.getState().round) || 1,
        isCompanionTurn: () => TURN_AUTHORITY.isDogTurn(),
        onDamage: ({ targetId, targetSide, damage, sourceActorId, remainingHP }) => {
            if (targetSide === "enemy" && remainingHP <= 0) {
                const attacker = sourceActorId ? BATTLE_AUTHORITY.getParticipant(sourceActorId) : null;
                if (attacker?.side === "party" && attacker.id !== "player") markAccessoryCompanionKill();
            }
            if (targetSide === "party" && targetId !== "player" && damage > 0) loadSharpshooterRound("devil");
            if (targetSide === "party" && targetId !== "player" && remainingHP <= 0) {
                resolveSoulEtcherPrimedCompanionDeath(targetId, sourceActorId);
                const deadCompanion = BATTLE_AUTHORITY.getParticipant(targetId);
                if (deadCompanion?.metadata?.soulEtcherClone === true) removeSoulEtcherCloneOnDeath(targetId);
            }
            if (targetId === "dog" && damage > 0) void resolveDogBraceDamageReaction({ targetId, damage, remainingHP });
            if (targetId === "player" && damage >= 3) loadSharpshooterRound("judgement");
            if (targetId === "hound" && targetSide === "party") {
                const hound = BATTLE_AUTHORITY.getParticipant("hound");
                if (hound) updateHound({ hp: hound.vitals.hp });
            }
        },
    });

const CHARM_YOMA_AUTHORITY =
    createCharmYomaAuthority({
        battleAuthority: BATTLE_AUTHORITY
    });

const abilityCooldowns = new Map();
const recordedEnemyDefeats = new Set();
let dogBonusActions = 0;
let spectreProtectionStepsRemaining = 0;
let hunterPoachSkipNextPlayerTurn = false;
let hunterShotCorrection = null;
let mercenarySedativeSkipNextPlayerTurn = false;
let resolvingPlayerClassAbility = false;
let encounterPersistenceSnapshot = null;

function resetEncounterRuntimeState() {
    pendingBattleResults = null;
    encounterFinalizationInProgress = false;
    abilityCooldowns.clear();
    recordedEnemyDefeats.clear();
    pendingEnemyRewardTransactions.length = 0;
    encounterRewardBaseline = null;
    encounterExperienceAwarded = 0;
    dogBonusActions = 0;
    spectreProtectionStepsRemaining = 0;
    hunterPoachSkipNextPlayerTurn = false;
    hunterShotCorrection = null;
    mercenarySedativeSkipNextPlayerTurn = false;
    resolvingPlayerClassAbility = false;
    gamblerCylinderState = null;
    gamblerTakeCoverTriggerState = null;
    companionTurnState = null;
    accessoryCompanionKillRound = null;
    accessoryCompanionKillEncounterId = null;
    accessoryPlayerHealKey = null;
    accessoryCompanionHealKeys.clear();
}

function logCombat(message) {
    if (BATTLE_AUTHORITY.getState().phase === "active") {
        BATTLE_AUTHORITY.addParticipantLog(message, "combat");
    }
    GAME_STATE_AUTHORITY.addLog(message, "combat");
}

function queueDogGreatHuntReward(reward) {
    if (!["mirror", "lantern"].includes(reward)) return false;
    const player = BATTLE_AUTHORITY.getParticipant("player");
    if (!player) return false;
    BATTLE_AUTHORITY.updateParticipant("player", {
        conditions: [...(player.conditions || []), { type: "dog_great_hunt_pending", sourceId: "dog", reward }]
    });
    return true;
}

async function resolveDogBraceDamageReaction({ targetId, damage, remainingHP }) {
    if (targetId !== "dog" || Number(damage) <= 0) return false;
    const dog = BATTLE_AUTHORITY.getParticipant("dog");
    const brace = (dog?.conditions || []).find(condition => condition.type === "brace_active" && Number(condition.remainingTurns) > 0);
    if (!dog || !brace) return false;
    const nextBrace = { ...brace, damageTaken: Math.max(0, Number(brace.damageTaken) || 0) + Number(damage) };
    BATTLE_AUTHORITY.updateParticipant("dog", {
        conditions: (dog.conditions || []).map(condition => condition === brace ? nextBrace : condition)
    });
    if (Number(remainingHP) <= 0 || Math.random() >= MEDIUM_CHANCE) return true;
    try {
        const result = await SKILL_EXECUTION_AUTHORITY.executeSkill({ actorId: "dog", skillId: "swipe", freeHpCost: true });
        if (result?.success) {
            recordSkillDefeats(result.targets);
            const swipeHit = (result.targets || []).some(entry => Number(entry.damage) > 0);
            const totalDamage = (result.targets || []).reduce((sum, entry) => sum + (Number(entry.damage) || 0), 0);
            logCombat("Brace reacted to damage with a Medium Chance Swipe: " + totalDamage + " damage.");
            if (swipeHit) {
                const balance = getDosaBalance();
                const reward = balance.light > balance.dark ? "mirror" : balance.dark > balance.light ? "lantern" : null;
                if (reward && Math.random() < HIGH_CHANCE) {
                    logCombat("Dog triggered Great Hunt.");
                    if (Math.random() < HIGH_CHANCE && queueDogGreatHuntReward(reward)) {
                        logCombat("Great Hunt found a " + reward.toUpperCase() + " for the start of the next Player turn.");
                    } else {
                        logCombat("Great Hunt found nothing this time.");
                    }
                }
            }
            flushPendingEnemyRewards();
            finishBattleIfResolved();
        }
    } catch (error) {
        logCombat("Brace's reactive Swipe could not resolve: " + error.message);
    }
    return true;
}

const GAMBLER_CHAMBERS = Object.freeze(["devil", "empress", "tower", "judgement", "hierophant", "fool"]);
let gamblerCylinderState = null;
let gamblerTakeCoverTriggerState = null;

function getGamblerTakeCoverTriggerState() {
    const battle = BATTLE_AUTHORITY.getState();
    if (battle?.phase !== "active" || GAME_STATE_AUTHORITY.getPlayerState().class !== "gambler") {
        gamblerTakeCoverTriggerState = null;
        return null;
    }
    if (!gamblerTakeCoverTriggerState || gamblerTakeCoverTriggerState.encounterId !== battle.encounterId) {
        gamblerTakeCoverTriggerState = {
            encounterId: battle.encounterId,
            pending: null,
            nextAllowedRound: { tower: 0, judgement: 0 }
        };
    }
    return gamblerTakeCoverTriggerState;
}

function queueGamblerTakeCoverEffect(effect) {
    const state = getGamblerTakeCoverTriggerState();
    if (!state || !["tower", "judgement"].includes(effect) || state.pending) return false;
    const round = Number(TURN_AUTHORITY.getState().round) || 1;
    if (round < Number(state.nextAllowedRound[effect] || 0)) return false;
    state.pending = { effect, queuedRound: round };
    logCombat(effect === "tower"
        ? "All In queued Tower for the start of the next Player turn."
        : "Double Down queued Judgement for the start of the next Player turn.");
    return true;
}

function activateGamblerTakeCoverEffect(effect) {
    const player = BATTLE_AUTHORITY.getParticipant("player");
    if (!player || player.vitals?.hp <= 0) return false;
    if (effect === "tower") {
        BATTLE_AUTHORITY.updateParticipant("player", {
            conditions: [...(player.conditions || []).filter(condition => condition.type !== "chamber_tower"),
                { type: "chamber_tower", sourceId: "player", incomingDamageReduction: 2, remainingTurns: 2 }]
        });
        logCombat("All In triggered Tower: incoming damage is reduced by 2 for 2 turns.");
        return true;
    }
    if (effect === "judgement") {
        let applied = false;
        for (const enemy of getLivingEnemies()) {
            const immediate = applyCombatDamage(enemy.id, 1, null, true, false, "soul");
            const afterHit = BATTLE_AUTHORITY.getParticipant(enemy.id);
            if (afterHit?.vitals?.hp > 0) {
                BATTLE_AUTHORITY.updateParticipant(enemy.id, {
                    conditions: [...(afterHit.conditions || []).filter(condition => condition.type !== "chamber_judgement"),
                        { type: "chamber_judgement", sourceId: "player", damagePerAction: 1, remainingTurns: 3 }]
                });
            }
            if (immediate.damage > 0 || afterHit?.vitals?.hp > 0) applied = true;
        }
        logCombat("Double Down triggered Judgement: all living enemies took 1 damage and are marked for 1 damage per Player action for 3 turns.");
        finishBattleIfResolved();
        return applied;
    }
    return false;
}

function resolvePendingGamblerTakeCoverEffect() {
    const state = getGamblerTakeCoverTriggerState();
    if (!state?.pending) return false;
    const pending = state.pending;
    state.pending = null;
    const round = Number(TURN_AUTHORITY.getState().round) || 1;
    state.nextAllowedRound[pending.effect] = round + 3;
    return activateGamblerTakeCoverEffect(pending.effect);
}

function publishGamblerCylinderState(cylinderState) {
    const participant = BATTLE_AUTHORITY.getParticipant("player");
    if (!participant || !cylinderState) return false;
    const slots = cylinderState.sharpshooterSlots.map(round => round
        ? { glyph: round.glyph, loadedAtRound: round.loadedAtRound }
        : null
    );
    const validator = cylinderState.validator
        ? { glyph: cylinderState.validator.glyph, chamberIndex: cylinderState.validator.chamberIndex }
        : null;
    const lastLanding = cylinderState.lastLanding
        ? { ...cylinderState.lastLanding, encounterId: cylinderState.encounterId }
        : null;
    if (
        JSON.stringify(participant.metadata?.gamblerCylinder) === JSON.stringify(slots) &&
        JSON.stringify(participant.metadata?.gamblerValidator ?? null) === JSON.stringify(validator) &&
        JSON.stringify(participant.metadata?.gamblerLastLanding ?? null) === JSON.stringify(lastLanding) &&
        Number(participant.metadata?.gamblerSpinSequence || 0) === Number(cylinderState.spinSequence || 0)
    ) return true;
    BATTLE_AUTHORITY.updateParticipant("player", {
        metadata: {
            ...(participant.metadata || {}),
            gamblerCylinder: slots,
            gamblerValidator: validator,
            gamblerLastLanding: lastLanding,
            gamblerSpinSequence: Number(cylinderState.spinSequence) || 0
        }
    });
    return true;
}

function getGamblerCylinderState() {
    const battle = BATTLE_AUTHORITY.getState();
    if (battle?.phase !== "active") {
        gamblerCylinderState = null;
        return null;
    }
    if (GAME_STATE_AUTHORITY.getPlayerState().class !== "gambler") return null;
    if (!gamblerCylinderState || gamblerCylinderState.encounterId !== battle.encounterId) {
        const player = BATTLE_AUTHORITY.getParticipant("player");
        const metadata = player?.metadata || {};
        gamblerCylinderState = {
            encounterId: battle.encounterId,
            sharpshooterSlots: Array.isArray(metadata.gamblerCylinder) ? metadata.gamblerCylinder.map(entry => entry ? { ...entry } : null) : Array(6).fill(null),
            validator: metadata.gamblerValidator ? { ...metadata.gamblerValidator } : null,
            lastLanding: metadata.gamblerLastLanding ? { ...metadata.gamblerLastLanding } : null,
            spinSequence: Math.max(0, Number(metadata.gamblerSpinSequence) || 0)
        };
    }
    publishGamblerCylinderState(gamblerCylinderState);
    return gamblerCylinderState;
}

function prepareGamblerValidator() {
    const state = getGamblerCylinderState();
    if (!state) return null;
    const round = Number(TURN_AUTHORITY.getState().round) || 1;
    if (round < Number(abilityCooldowns.get("twelve_chambers") || 0)) {
        if (state.validator) {
            state.validator = null;
            publishGamblerCylinderState(state);
        }
        return null;
    }
    if (!state.validator) {
        state.validator = {
            chamberIndex: Math.floor(Math.random() * 6),
            glyph: GAMBLER_CHAMBERS[Math.floor(Math.random() * GAMBLER_CHAMBERS.length)]
        };
        publishGamblerCylinderState(state);
    }
    return state.validator;
}

function loadSharpshooterRound(glyph) {
    const state = getGamblerCylinderState();
    if (!state || !GAMBLER_CHAMBERS.includes(glyph)) return false;
    if (["tower", "judgement"].includes(glyph) &&
        state.sharpshooterSlots.some(round => round?.glyph === glyph)) return false;
    const vacantChambers = state.sharpshooterSlots
        .map((round, index) => round ? -1 : index)
        .filter(index => index >= 0);
    if (vacantChambers.length === 0) return false;
    const chamberIndex = vacantChambers[Math.floor(Math.random() * vacantChambers.length)];
    state.sharpshooterSlots[chamberIndex] = { glyph, loadedAtRound: TURN_AUTHORITY.getState().round };
    publishGamblerCylinderState(state);
    logCombat("Sharpshooter randomly loaded vacant chamber " + (chamberIndex + 1) + " with a " + glyph.toUpperCase() + " round.");
    return true;
}

function resolveGamblerCommitment() {
    const state = getGamblerCylinderState();
    if (!state) return 0;
    const attempts = Math.random() < 0.20 ? 2 : 1;
    let loaded = 0;
    for (let i = 0; i < attempts; i++) {
        const glyph = GAMBLER_CHAMBERS[Math.floor(Math.random() * GAMBLER_CHAMBERS.length)];
        if (loadSharpshooterRound(glyph)) loaded++;
    }
    if (loaded > 0) logCombat("Gambler's Commitment generated " + loaded + " Sharpshooter round" + (loaded === 1 ? "" : "s") + " at the start of the Player turn.");
    return loaded;
}

function recordPlayerRegeneration(previousHp, currentHp) {
    if (Number(currentHp) > Number(previousHp)) loadSharpshooterRound("tower");
}

function applyGamblerActionTicks(applyDevil, applyJudgement) {
    if (applyDevil) {
        const damage = applyCombatDamage("player", 1);
        logCombat("Devil dealt " + damage.damage + " damage to the Player for the action taken.");
    }
    if (applyJudgement) {
        for (const enemy of getLivingEnemies()) {
            if (!(enemy.conditions || []).some(condition => condition.type === "chamber_judgement" && Number(condition.remainingTurns) > 0)) continue;
            const result = applyCombatDamage(enemy.id, 1, null, true, false, "soul");
            logCombat("Judgement dealt " + result.damage + " damage to " + enemy.name + " for the Player's action.");
        }
    }
    return (applyDevil || applyJudgement) ? finishBattleIfResolved() : false;
}

function getHoundState() {
    const player = GAME_STATE_AUTHORITY.getPlayerState();
    return {
        ...player.hound,
        humanForm: Number(player.hound.hp) <= 0 || player.hound.humanForm === true,
        level: player.level,
        stats: { ...player.stats }
    };
}

function updateHound(patch) {
    const player = GAME_STATE_AUTHORITY.getPlayerState();
    const nextHound = { ...player.hound, ...patch };
    if (Number(player.hound.hp) <= 0 && Number(nextHound.hp) > 0 && player.hound.humanForm !== true) nextHound.hp = 0;
    nextHound.humanForm = Number(nextHound.hp) <= 0 ? true : nextHound.humanForm === true;
    GAME_STATE_AUTHORITY.updatePlayer({ hound: nextHound });
    const participant = BATTLE_AUTHORITY.getParticipant("hound");
    if (participant) {
        const abilities = nextHound.humanForm
            ? ["guard", "eat"]
            : ["guard", "roar", "swipe"];
        const conditions = nextHound.humanForm
            ? (participant.conditions || []).filter(condition => condition.type !== "hound_wolf_frenzy")
            : participant.conditions || [];
        BATTLE_AUTHORITY.updateParticipant("hound", {
            vitals: {
                ...participant.vitals,
                hp: nextHound.hp,
                maxHp: nextHound.maxHp,
                mp: nextHound.mp,
                maxMp: nextHound.maxMp
            },
            abilities,
            conditions,
            metadata: { ...participant.metadata, humanForm: nextHound.humanForm }
        });
    }
    return getHoundState();
}

function getLivingEnemies() {
    return BATTLE_AUTHORITY.getParticipants("enemy")
        .filter(participant => Number(participant.vitals?.hp) > 0 && participant.vitals?.targetable !== false && participant.metadata?.targetable !== false);
}

function calculateEnemyGoldReward(enemy) {
    if (!enemy || enemy.side !== "enemy") return 0;
    const definition = getYomaDefinition(enemy.metadata?.yomaId);
    const size = definition?.size || enemy.metadata?.yomaSize;
    const category = definition?.combatCategory || enemy.metadata?.combatCategory;
    const sizeRanks = { Small: 1, Medium: 2, Large: 3, "X-Large": 4 };
    const categoryMultipliers = { Unit: 10, Swarm: 10, Stalker: 20, Boss: 30 };
    const sizeRank = sizeRanks[size];
    const multiplier = categoryMultipliers[category];
    return sizeRank && multiplier ? 5 * sizeRank * multiplier : 0;
}

function awardEnemyGold(enemy) {
    if (!enemy || enemy.side !== "enemy") return null;

    const conditions = Array.isArray(enemy.conditions) ? enemy.conditions : [];
    const lootForfeited = conditions.some(condition =>
        condition.deliberateCorpseCreation === true ||
        condition.normalCombatLoot === "forfeited"
    );
    if (lootForfeited) return `${enemy.name} forfeited normal combat loot.`;

    const baseGold = calculateEnemyGoldReward(enemy);
    if (baseGold <= 0) {
        console.warn("[XANADU] Gold reward skipped: enemy size or combat category is missing.", {
            enemyId: enemy.id,
            yomaId: enemy.metadata?.yomaId
        });
        return null;
    }
    const mirror = BATTLE_AUTHORITY.getParticipants("party").find(participant =>
        participant.metadata?.profileId === "cursed_mirror" &&
        participant.vitals?.hp > 0
    );
    const mirrorGoldEffect = mirror?.metadata?.effects?.find(effect =>
        effect.id === "double_kill_gold"
    );
    const goldMultiplier = Number(mirrorGoldEffect?.multiplier) > 0
        ? Number(mirrorGoldEffect.multiplier)
        : 1;
    const gold = Math.floor(baseGold * goldMultiplier);
    const player = GAME_STATE_AUTHORITY.getPlayerState();
    GAME_STATE_AUTHORITY.updatePlayer({ gold: player.gold + gold });
    return enemy.name + " dropped " + gold + " Gold" + (goldMultiplier > 1 ? " (Cursed Mirror: doubled)" : "") + ".";
}

function awardEnemyExperience(enemy) {
    if (!enemy || enemy.side !== "enemy") return [];
    const definition = getYomaDefinition(enemy.metadata?.yomaId);
    const size = definition?.size || enemy.metadata?.yomaSize;
    const sizeRanks = {
        Small: 1,
        Medium: 2,
        Large: 3,
        "X-Large": 4
    };
    const rank = sizeRanks[size];
    if (!rank) return [];
    const baseExperience = rank * 2;
    const cursedMirrorActive = BATTLE_AUTHORITY.getParticipants("party").some(participant =>
        participant.metadata?.profileId === "cursed_mirror" && participant.vitals?.hp > 0
    );
    const experience = cursedMirrorActive ? baseExperience * 0.5 : baseExperience;
    const progression = GAME_STATE_AUTHORITY.awardPlayerExperience(experience);
    encounterExperienceAwarded += experience;
    const messages = [
        `${enemy.name} granted ${experience} XP${cursedMirrorActive ? " (Cursed Mirror: 50%)" : ""}.`
    ];
    for (const increase of progression.statIncreases || []) {
        messages.push(`Player reached Level ${increase.level}: ${increase.stat.toUpperCase()} +${increase.amount}.`);
    }
    for (const increase of progression.resourceIncreases || []) {
        messages.push(`Player reached Level ${increase.level}: MAX HP +${increase.hp}, MAX MP +${increase.mp}; HP and MP fully restored.`);
    }
    return messages;
}

function completeDogSubsume(targetId) {
    const dog = BATTLE_AUTHORITY.getParticipant("dog");
    if (!dog) return false;
    const active = (dog.conditions || []).find(condition =>
        condition.type === "subsume_active" && condition.targetId === targetId
    );
    if (!active) return false;
    const dogState = GAME_STATE_AUTHORITY.getDogState();
    if (Number(dogState.hp) <= 0 || Number(dog.vitals?.hp) <= 0) return false;
    GAME_STATE_AUTHORITY.updateDog({ hp: dogState.maxHp });
    BATTLE_AUTHORITY.updateParticipant("dog", {
        vitals: { ...dog.vitals, hp: dogState.maxHp, targetable: true },
        conditions: [...(dog.conditions || []).filter(condition => condition.type !== "subsume_active"),
            { type: "subsume_frenzy", sourceId: "dog", damageMultiplier: 2 }]
    });
    logCombat("Subsume ended with the target's death. Dog returned to full HP and gained double damage for its next turn.");
    return true;
}

function expireDogTurnEffects() {
    const dog = BATTLE_AUTHORITY.getParticipant("dog");
    if (!dog) return;
    const conditions = (dog.conditions || []).filter(condition => condition.type !== "subsume_frenzy");
    if (conditions.length !== (dog.conditions || []).length) {
        BATTLE_AUTHORITY.updateParticipant("dog", { conditions });
    }
}

function awardEnemyKey(enemy) {
    const keyType = enemy?.metadata?.keyType;
    if (!keyType) return null;
    const conditions = Array.isArray(enemy.conditions) ? enemy.conditions : [];
    const lootForfeited = conditions.some(condition =>
        condition.deliberateCorpseCreation === true ||
        condition.normalCombatLoot === "forfeited"
    );
    if (lootForfeited) return null;
    const result = GAME_STATE_AUTHORITY.addKeyToInventory(keyType);
    return enemy.name + " dropped a " + result.item.name + ".";
}

const pendingEnemyRewardTransactions = [];
const ENEMY_DEATH_PROCESSING_GAP_MS = 120;
let enemyDeathProcessingCount = 0;
let enemyDeathPhaseGateToken = null;
let enemyRewardDrainPromise = Promise.resolve();

function queueEnemyDefeatRewards(enemy, eventMessage = null) {
    // Apply reward mechanics immediately, but do not publish per-enemy reward
    // messages. The consolidated result screen is the sole reward report.
    awardEnemyKey(enemy);
    awardEnemyGold(enemy);
    awardEnemyExperience(enemy);
    const messages = [eventMessage].filter(message =>
        typeof message === "string" && message.length > 0
    );
    pendingEnemyRewardTransactions.push({ enemyId: enemy.id, messages });
}

function flushPendingEnemyRewards() {
    if (pendingEnemyRewardTransactions.length === 0) return 0;
    const transactions = pendingEnemyRewardTransactions.splice(0);
    const messageCount = transactions.reduce((count, transaction) => count + transaction.messages.length, 0);
    enemyDeathProcessingCount += transactions.length;

    if (enemyDeathPhaseGateToken === null && BATTLE_AUTHORITY.getState().phase === "active") {
        enemyDeathPhaseGateToken = TURN_AUTHORITY.holdPhaseEntry();
    }

    enemyRewardDrainPromise = enemyRewardDrainPromise.then(async () => {
        for (const transaction of transactions) {
            await new Promise(resolve => setTimeout(resolve, ENEMY_DEATH_PROCESSING_GAP_MS));
            try {
                for (const message of transaction.messages) {
                    GAME_STATE_AUTHORITY.addLog(message, "combat");
                }
                completeDogSubsume(transaction.enemyId);
            } catch (error) {
                console.error("[XANADU] Enemy death processing failed for " + transaction.enemyId + ":", error);
            } finally {
                enemyDeathProcessingCount = Math.max(0, enemyDeathProcessingCount - 1);
            }
        }
    }).finally(() => {
        if (enemyDeathProcessingCount !== 0) return;
        const gateToken = enemyDeathPhaseGateToken;
        enemyDeathPhaseGateToken = null;
        if (BATTLE_AUTHORITY.getState().phase === "active") finishBattleIfResolved();
        if (gateToken !== null) TURN_AUTHORITY.releasePhaseEntry(gateToken);
    });

    return messageCount;
}

function createUnstableTalismanFromEmbalm(enemy) {
    const mark = (enemy?.conditions || []).find(condition =>
        condition.type === "embalm_mark" && Number(condition.remainingTurns) > 0
    );
    if (!mark || mark.unstableTalismanCreated === true) return false;
    GAME_STATE_AUTHORITY.addCollectionItem("inventory", {
        category: "UNSTABLE_TALISMAN", type: "UNSTABLE_TALISMAN", itemType: "UNSTABLE_TALISMAN",
        name: "Unstable Talisman", sourceYomaId: enemy.metadata?.yomaId || enemy.id,
        sourceYomaName: enemy.name, expiryStepsRemaining: 5, expiryStartsAfterBattle: true
    });
    BATTLE_AUTHORITY.updateParticipant(enemy.id, {
        conditions: (enemy.conditions || []).map(condition =>
            condition === mark ? { ...condition, unstableTalismanCreated: true } : condition
        )
    });
    logCombat(enemy.name + " left behind an Unstable Talisman.");
    return true;
}

function recordEnemyDefeat(participantId) {
    if (recordedEnemyDefeats.has(participantId)) return;
    const enemy = BATTLE_AUTHORITY.getParticipant(participantId);
    if (!enemy || enemy.side !== "enemy" || enemy.vitals?.hp > 0) return;
    createUnstableTalismanFromEmbalm(enemy);
    recordedEnemyDefeats.add(participantId);
    queueEnemyDefeatRewards(enemy, `${enemy.name} was defeated.`);
    const player = GAME_STATE_AUTHORITY.getPlayerState();
    GAME_STATE_AUTHORITY.updatePlayer({ kills: player.kills + 1 });
    GAME_STATE_AUTHORITY.incrementSession("enemiesKilled");
    BATTLE_AUTHORITY.removeParticipant(participantId);
    flushPendingEnemyRewards();
}

function recordSkillDefeats(targets = []) {
    for (const target of targets) {
        if (target && target.remainingHP <= 0) {
            recordEnemyDefeat(target.targetId);
        }
    }
}

function recordConsumedEnemy(enemy, actorName = "Dog") {
    if (!enemy || recordedEnemyDefeats.has(enemy.id)) return;
    if (enemy.side !== "enemy") {
        recordedEnemyDefeats.add(enemy.id);
        if (actorName !== "Player") markAccessoryCompanionKill();
        logCombat(`${enemy.name} was consumed by ${actorName}.`);
        const player = GAME_STATE_AUTHORITY.getPlayerState();
        GAME_STATE_AUTHORITY.updatePlayer({ kills: player.kills + 1 });
        GAME_STATE_AUTHORITY.incrementSession("enemiesKilled");
        return;
    }
    createUnstableTalismanFromEmbalm(enemy);
    recordedEnemyDefeats.add(enemy.id);
    if (actorName !== "Player") markAccessoryCompanionKill();
    queueEnemyDefeatRewards(enemy, `${enemy.name} was consumed by ${actorName}.`);
    const player = GAME_STATE_AUTHORITY.getPlayerState();
    GAME_STATE_AUTHORITY.updatePlayer({ kills: player.kills + 1 });
    GAME_STATE_AUTHORITY.incrementSession("enemiesKilled");
    BATTLE_AUTHORITY.removeParticipant(enemy.id);
    flushPendingEnemyRewards();
}

function getLivingParty() {
    return BATTLE_AUTHORITY.getParticipants("party")
        .filter(participant => Number(participant.vitals?.hp) > 0 &&
            participant.vitals?.targetable !== false && participant.metadata?.targetable !== false);
}

function getSoulEtcherLivingCompanions(excludeId = null) {
    return BATTLE_AUTHORITY.getParticipants("party").filter(participant =>
        participant.id !== "player" && participant.id !== excludeId &&
        Number(participant.vitals?.hp) > 0
    );
}

function removeSoulEtcherCloneOnDeath(participantId, reason = "was defeated") {
    const participant = BATTLE_AUTHORITY.getParticipant(participantId);
    if (!participant || participant.metadata?.soulEtcherClone !== true ||
        Number(participant.vitals?.hp) > 0) return false;
    const currentRound = Number(TURN_AUTHORITY.getState().round) || 1;
    if (participant.metadata?.soulEtcherStage === "organelle" &&
        Number(participant.metadata?.soulEtcherCreatedRound) === currentRound &&
        participant.metadata?.soulEtcherBioResilienceGranted !== true) {
        const player = BATTLE_AUTHORITY.getParticipant("player");
        if (player) {
            const bonusHp = Math.max(0, Number(participant.metadata?.organellePeakHp) || 2);
            if (bonusHp > 0) {
                const metadata = { ...(player.metadata || {}) };
                const existingBonusHp = Math.max(0, Number(metadata.soulEtcherBioResilienceHpRemaining) || 0);
                metadata.soulEtcherBioResilienceHpRemaining = existingBonusHp + bonusHp;
                metadata.soulEtcherBioResilienceExpiresRound = currentRound + 1;
                BATTLE_AUTHORITY.updateParticipant("player", {
                    vitals: { ...player.vitals, hp: Math.max(0, Number(player.vitals?.hp) || 0) + bonusHp },
                    metadata,
                    conditions: [
                        ...(player.conditions || []).filter(condition => condition.type !== "bio_resilience"),
                        { type: "bio_resilience", sourceId: participantId, bonusHp: existingBonusHp + bonusHp, remainingTurns: 1 }
                    ]
                });
                GAME_STATE_AUTHORITY.updatePlayer({ hp: Math.max(0, Number(player.vitals?.hp) || 0) + bonusHp });
                logCombat("The Organelle's death transferred " + bonusHp + " HP to Soul Etcher as temporary Bio Resilience.");
            }
        }
    }
    BATTLE_AUTHORITY.removeParticipant(participantId);
    logCombat(participant.name + " " + reason + ".");
    return true;
}

function resolveSoulEtcherSubstitution(incomingDamage, attackerId = null) {
    if (String(GAME_STATE_AUTHORITY.getPlayerState()?.class || "").toLowerCase() !== "soul_etcher" ||
        Number(incomingDamage) <= 0) return null;
    const candidates = getSoulEtcherCloneParticipants()
        .filter(clone => ["pound_of_flesh", "organelle"].includes(clone.metadata?.soulEtcherStage))
        .sort((a, b) => (Number(a.metadata?.companionSlot) || 99) - (Number(b.metadata?.companionSlot) || 99));
    for (const clone of candidates) {
        if (Math.random() >= MEDIUM_CHANCE) continue;
        const latest = BATTLE_AUTHORITY.getParticipant(clone.id);
        if (!latest) continue;
        BATTLE_AUTHORITY.updateParticipant(clone.id, { vitals: { ...latest.vitals, hp: 0 } });
        resolveSoulEtcherPrimedCompanionDeath(clone.id, attackerId, "Substitution");
        removeSoulEtcherCloneOnDeath(clone.id, "sacrificed itself through Substitution and absorbed the Player's damage");
        return { actorId: clone.id, actorName: clone.name, damage: Number(incomingDamage) };
    }
    return null;
}

function resolveSoulEtcherPrimedCompanionDeath(targetId, attackerId = null, trigger = "death") {
    const primeOwner = BATTLE_AUTHORITY.getParticipant("player");
    const primedIds = Array.isArray(primeOwner?.metadata?.soulEtcherPrimedCompanionIds)
        ? primeOwner.metadata.soulEtcherPrimedCompanionIds
        : [];
    if (primeOwner?.metadata?.soulEtcherPrimed !== true || !primedIds.includes(targetId)) return false;
    const target = BATTLE_AUTHORITY.getParticipant(targetId);
    if (!target) return false;
    const attacker = attackerId ? BATTLE_AUTHORITY.getParticipant(attackerId) : null;
    const canRetaliate = attacker && Number(attacker.vitals?.hp) > 0 &&
        attacker.id !== targetId && target.metadata?.soulEtcherPrimeDeathDetonated !== true;
    const nextMetadata = {
        ...(target.metadata || {}),
        soulEtcherPrimeDied: true,
        ...(canRetaliate ? { soulEtcherPrimeDeathDetonated: true } : {})
    };
    BATTLE_AUTHORITY.updateParticipant(targetId, { metadata: nextMetadata });
    if (canRetaliate) {
        const retaliation = applyCombatDamage(attacker.id, 1, null, true, false, false);
        logCombat(trigger === "Substitution"
            ? target.name + " detonated through Substitution while Primed, dealing " + retaliation.damage + " damage to " + attacker.name + "."
            : target.name + " detonated while Primed, dealing " + retaliation.damage + " damage to " + attacker.name + ".");
        if (attacker.side === "enemy" && retaliation.remainingHP !== null && retaliation.remainingHP <= 0) {
            recordEnemyDefeat(attacker.id);
        }
        if (retaliation.remainingHP !== null && retaliation.remainingHP <= 0) finishBattleIfResolved();
    }
    return true;
}

function getSoulEtcherCloneParticipants() {
    return BATTLE_AUTHORITY.getParticipants("party").filter(participant =>
        participant.metadata?.soulEtcherClone === true && Number(participant.vitals?.hp) > 0
    );
}

function getSoulEtcherSlotOccupants(clearDefeated = false) {
    const slots = [null, null];
    const participants = BATTLE_AUTHORITY.getParticipants("party").filter(participant =>
        participant.id !== "player"
    );
    for (const participant of participants) {
        const declared = Number(participant.metadata?.companionSlot);
        const slotIndex = Number.isInteger(declared) && declared >= 1 && declared <= 2
            ? declared - 1
            : participant.id === "dog" ? 0 : slots.findIndex(slot => slot === null);
        if (slotIndex < 0 || slotIndex >= slots.length || slots[slotIndex]) continue;
        if (Number(participant.vitals?.hp) <= 0 && clearDefeated) {
            if (CHARM_YOMA_AUTHORITY.getRegisteredYomaById(participant.id)) {
                CHARM_YOMA_AUTHORITY.removeSummonedYoma(participant.id);
            } else {
                BATTLE_AUTHORITY.removeParticipant(participant.id);
            }
            continue;
        }
        slots[slotIndex] = participant;
    }
    return slots;
}

function findAvailableCompanionSlot(requestedSlot = null) {
    const occupiedCompanionSlots = new Set(
        BATTLE_AUTHORITY.getParticipants("party")
            .filter(participant => participant.id !== "player")
            .map(participant => Number(participant.metadata?.companionSlot))
            .filter(slot => Number.isInteger(slot) && slot >= 1 && slot <= 2)
    );
    if (requestedSlot !== null) {
        return [1, 2].includes(requestedSlot) && !occupiedCompanionSlots.has(requestedSlot)
            ? requestedSlot
            : null;
    }
    return [1, 2].find(slot => !occupiedCompanionSlots.has(slot)) || null;
}

function findSoulEtcherFreeCompanionSlot() {
    const slots = getSoulEtcherSlotOccupants(true);
    const index = slots.findIndex(slot => slot === null);
    return index < 0 ? null : index + 1;
}

function findSoulEtcherSplitOffSlot() {
    getSoulEtcherSlotOccupants(true);
    return findAvailableCompanionSlot();
}

function createSoulEtcherClone(stage, companionSlot, options = {}) {
    const round = Number(TURN_AUTHORITY.getState().round) || 1;
    const encounterId = String(BATTLE_AUTHORITY.getState().encounterId || "encounter");
    const createdAfterPlayerTurn = options.createdAfterPlayerTurn === true;
    const bioResilienceBonusHp = Math.max(0, Number(options.bioResilienceBonusHp) || 0);
    const playerMaxHp = Math.max(0, Number(GAME_STATE_AUTHORITY.getPlayerState().maxHp) || 0);
    const stageData = {
        pound_of_flesh: { name: "Pound of Flesh", hp: playerMaxHp * 0.3, damage: 1, expiry: 2 },
        organelle: { name: "Organelle", hp: playerMaxHp * 0.6, damage: 1, expiry: 3 },
        perfect_clone: { name: "Perfect Clone", hp: 5, maxHp: 5, damage: 1, expiry: null }
    }[stage];
    if (!stageData || ![1, 2].includes(companionSlot)) throw new Error("Invalid Soul Etcher clone stage or Companion slot.");
    const startingHp = options.baseHpOverride === undefined
        ? stageData.hp
        : Math.max(0, Number(options.baseHpOverride) || 0);
    const id = "soul_etcher_clone_" + stage + "_" + encounterId + "_" + round + "_" + companionSlot + "_" + Date.now();
    BATTLE_AUTHORITY.addParticipant({
        id, name: stageData.name, side: "party", category: "companion",
        sourceAuthority: "SOUL_ETCHER_BODY_HORROR",
        vitals: { hp: startingHp + bioResilienceBonusHp, ...(stageData.maxHp ? { maxHp: stageData.maxHp } : {}), damage: stageData.damage },
        abilities: [],
        conditions: bioResilienceBonusHp > 0
            ? [{ type: "bio_resilience", sourceId: "player", bonusHp: bioResilienceBonusHp, remainingTurns: 1 }]
            : [],
        metadata: {
            soulEtcherClone: true, soulEtcherStage: stage, companionSlot,
            soulEtcherCreatedRound: round, soulEtcherCreatedAfterPlayerTurn: createdAfterPlayerTurn,
            soulEtcherExpiryTurnsRemaining: options.expiryTurnsRemaining ?? stageData.expiry,
            organelleHpGained: 0, organellePeakHp: startingHp, geneticHardeningDamage: 0,
            soulEtcherGrowthCheckedRound: null,
            soulEtcherOrganelleEvolutionPending: stage === "organelle",
            ...(bioResilienceBonusHp > 0 ? {
                soulEtcherBioResilienceHpRemaining: bioResilienceBonusHp,
                soulEtcherBioResilienceExpiresRound: round + 1
            } : {})
        }
    });
    return BATTLE_AUTHORITY.getParticipant(id);
}

function tickSoulEtcherAbsorbRegeneration(actorId) {
    const actor = BATTLE_AUTHORITY.getParticipant(actorId);
    const effect = (actor?.conditions || []).find(condition =>
        condition.type === "soul_etcher_absorb_regen" &&
        condition.sourceId === actorId &&
        Number(condition.remainingTurns) > 0
    );
    if (!actor || !effect || Number(actor.vitals?.hp) <= 0) return false;
    let hp;
    if (actorId === "player") {
        // Battle participant vitals are authoritative during combat.
        // Gameplay State mirrors the resulting HP for persistence outside battle.
        const player = GAME_STATE_AUTHORITY.getPlayerState();
        const currentPlayer = BATTLE_AUTHORITY.getParticipant("player");
        const currentHp = Number(currentPlayer?.vitals?.hp);
        if (!Number.isFinite(currentHp)) return false;
        hp = Math.min(Number(player?.maxHp) || currentHp, currentHp + 1);
        GAME_STATE_AUTHORITY.updatePlayer({ hp });
        if (currentPlayer) BATTLE_AUTHORITY.updateParticipant("player", { vitals: { ...currentPlayer.vitals, hp } });
    } else {
        hp = (Number(actor.vitals.hp) || 0) + 1;
        const latest = BATTLE_AUTHORITY.getParticipant(actorId);
        if (!latest) return false;
        const metadata = { ...latest.metadata };
        if (metadata.soulEtcherStage === "organelle") {
            metadata.organelleHpGained = Math.max(0, Number(metadata.organelleHpGained) || 0) + 1;
            metadata.organellePeakHp = Math.max(Number(metadata.organellePeakHp) || 2, hp);
        }
        BATTLE_AUTHORITY.updateParticipant(actorId, {
            vitals: { ...latest.vitals, hp, ...(latest.vitals.maxHp ? { maxHp: Math.max(latest.vitals.maxHp, hp) } : {}) },
            metadata
        });
    }
    const latest = BATTLE_AUTHORITY.getParticipant(actorId);
    BATTLE_AUTHORITY.updateParticipant(actorId, {
        conditions: (latest.conditions || []).map(condition =>
            condition.type === effect.type && condition.sourceId === actorId
                ? { ...condition, remainingTurns: Number(condition.remainingTurns) - 1 }
                : condition
        ).filter(condition => condition.type !== "soul_etcher_absorb_regen" || Number(condition.remainingTurns) > 0)
    });
    logCombat(actor.name + " recovered 1 HP from Absorb.");
    return true;
}

function getSoulEtcherCrystalShards(player = BATTLE_AUTHORITY.getParticipant("player")) {
    return Array.isArray(player?.metadata?.soulEtcherCrystalShards)
        ? player.metadata.soulEtcherCrystalShards.map(shard => ({ ...shard }))
        : [];
}

function isSoulEtcherCrystallizeWindowActive(player = BATTLE_AUTHORITY.getParticipant("player")) {
    return Number(player?.metadata?.soulEtcherCrystallizePlayerTurnsRemaining) > 0;
}

function clearSoulEtcherCrystalStacks() {
    const player = BATTLE_AUTHORITY.getParticipant("player");
    if (player) {
        BATTLE_AUTHORITY.updateParticipant("player", {
            metadata: { ...(player.metadata || {}), soulEtcherCrystalShards: [] }
        });
    }
    for (const participant of [
        ...BATTLE_AUTHORITY.getParticipants("enemy"),
        ...BATTLE_AUTHORITY.getParticipants("party")
    ]) {
        const conditions = (participant.conditions || []).filter(condition =>
            condition.type !== "soul_etcher_crystal" &&
            condition.type !== "soul_etcher_stun_chance"
        );
        if (conditions.length !== (participant.conditions || []).length) {
            BATTLE_AUTHORITY.updateParticipant(participant.id, { conditions });
        }
    }
}

function closeSoulEtcherCrystallizeWindow(reason, cooldownStartedRound = null) {
    const player = BATTLE_AUTHORITY.getParticipant("player");
    if (!player) return;
    const round = Number(TURN_AUTHORITY.getState().round) || 1;
    BATTLE_AUTHORITY.updateParticipant("player", {
        metadata: {
            ...(player.metadata || {}),
            soulEtcherCrystallizePlayerTurnsRemaining: 0,
            soulEtcherCrystallizeLastPlayerTurnRound: 0,
            soulEtcherCrystallizeCooldownTurnsRemaining: 1,
            soulEtcherCrystallizeCooldownStartedRound: cooldownStartedRound !== null && cooldownStartedRound !== undefined && Number.isFinite(Number(cooldownStartedRound)) ? Number(cooldownStartedRound) : round
        }
    });
    clearSoulEtcherCrystalStacks();
    logCombat(reason + " All Enemy Crystal Stacks, accumulated Stun buildup, and Player Crystal Facets were cleared; Crystallize entered its normal cooldown.");
}

function resolveSoulEtcherTripleShot(targetId, baseDamage, sourceId, damageStat = null) {
    const player = BATTLE_AUTHORITY.getParticipant("player");
    if (!player || getSoulEtcherCrystalShards(player).length < 3) return null;
    const damage = applyCombatDamage(targetId, Number(baseDamage), sourceId, false, false, damageStat, false, 3);
    closeSoulEtcherCrystallizeWindow("The Homunculus crystal reached capacity. The next Shoot dealt triple damage.");
    return damage;
}

function addSoulEtcherShootCrystal(targetId, sourceId) {
    if (String(GAME_STATE_AUTHORITY.getPlayerState()?.class || "").toLowerCase() !== "soul_etcher") return null;
    const player = BATTLE_AUTHORITY.getParticipant("player");
    if (!player) return null;
    const round = Number(TURN_AUTHORITY.getState().round) || 1;
    const crystallizeActive = isSoulEtcherCrystallizeWindowActive(player);
    const target = BATTLE_AUTHORITY.getParticipant(targetId);
    if (crystallizeActive && target && target.side === "enemy" && Number(target.vitals?.hp) > 0) {
        const previousStunChance = (target.conditions || []).find(condition =>
            condition.type === "soul_etcher_stun_chance" &&
            Number(condition.expiresRound) > round
        );
        const stunStacks = Math.max(0, Number(previousStunChance?.stacks) || 0) + 1;
        const stunChance = Math.min(1, stunStacks * 0.10);
        if (Math.random() < stunChance) {
            BATTLE_AUTHORITY.updateParticipant(targetId, {
                conditions: [
                    ...(target.conditions || []).filter(condition =>
                        condition.type !== "soul_etcher_stun" &&
                        condition.type !== "soul_etcher_stun_chance"
                    ),
                    { type: "soul_etcher_stun", sourceId: sourceId || "player", remainingTurns: 1 }
                ]
            });
            logCombat(target.name + " was Stunned by Crystallize (" + Math.round(stunChance * 100) + "% chance).");
        } else {
            BATTLE_AUTHORITY.updateParticipant(targetId, {
                conditions: [
                    ...(target.conditions || []).filter(condition => condition.type !== "soul_etcher_stun_chance"),
                    { type: "soul_etcher_stun_chance", sourceId: "player", stacks: stunStacks, expiresRound: round + 2 }
                ]
            });
            logCombat(target.name + " resisted Crystallize's stun (" + Math.round(stunChance * 100) + "% chance); its next-hit chance increased.");
        }
    }
    if (!crystallizeActive && Math.random() >= LOW_CHANCE) {
        return { shardCount: getSoulEtcherCrystalShards(player).length, stacks: 0, generated: false, chance: LOW_CHANCE };
    }

    const shards = getSoulEtcherCrystalShards(player);
    if (shards.length < 3) {
        shards.push({ createdRound: round, sourceId: sourceId || "player" });
        BATTLE_AUTHORITY.updateParticipant("player", {
            metadata: { ...(player.metadata || {}), soulEtcherCrystalShards: shards }
        });
        logCombat("The Player Crystal gained a facet (" + shards.length + "/3).");
    }

    if (!target || target.side !== "enemy" || Number(target.vitals?.hp) <= 0) {
        return { shardCount: shards.length, stacks: 0, generated: true, chance: crystallizeActive ? 1 : LOW_CHANCE };
    }
    const previous = (target.conditions || []).find(condition =>
        condition.type === "soul_etcher_crystal" &&
        Number(condition.expiresRound) > round
    );
    const stacks = Math.min(3, Math.max(0, Number(previous?.stacks) || 0) + 1);
    BATTLE_AUTHORITY.updateParticipant(targetId, {
        conditions: [
            ...(target.conditions || []).filter(condition => condition.type !== "soul_etcher_crystal"),
            { type: "soul_etcher_crystal", sourceId: "player", stacks, expiresRound: round + 2 }
        ]
    });
    logCombat(target.name + " gained an Enemy Crystal Stack (" + stacks + "/3) from " + (sourceId === "player" ? "Shoot" : "Perfect Clone Shoot") + ".");
    return { shardCount: shards.length, stacks, generated: true, chance: crystallizeActive ? 1 : LOW_CHANCE };
}

function resolveSoulEtcherCrystallizeFollowupShoot(targetId, sourceId, baseDamageOverride = null) {
    const target = BATTLE_AUTHORITY.getParticipant(targetId);
    if (!target || target.side !== "enemy" || Number(target.vitals?.hp) <= 0) return null;
    const source = sourceId === "player" ? "player" : sourceId;
    const baseDamage = baseDamageOverride !== null && baseDamageOverride !== undefined && Number.isFinite(Number(baseDamageOverride))
        ? Number(baseDamageOverride)
        : source === "player" ? 1 : Math.max(1, Number(BATTLE_AUTHORITY.getParticipant(source)?.vitals?.damage) || 1);
    const damageSourceId = source === "player" ? "player" : null;
    const tripleShot = resolveSoulEtcherTripleShot(targetId, baseDamage, damageSourceId, source === "player" ? "might" : null);
    const damage = tripleShot || applyCombatDamage(targetId, baseDamage, damageSourceId, false, false, source === "player" ? "might" : false);
    if (damage.damage > 0 && !tripleShot) addSoulEtcherShootCrystal(targetId, source);
    if (damage.remainingHP !== null && damage.remainingHP <= 0) recordEnemyDefeat(targetId);
    return { targetId, damage: damage.damage, tripleShot: Boolean(tripleShot) };
}

function resolveSoulEtcherCrystallizeShootProcs(targetId, sourceId, baseDamageOverride = null) {
    if (!isSoulEtcherCrystallizeWindowActive(BATTLE_AUTHORITY.getParticipant("player"))) return [];
    const results = [];
    if (Math.random() < HIGH_CHANCE) {
        const repeat = resolveSoulEtcherCrystallizeFollowupShoot(targetId, sourceId, baseDamageOverride);
        if (repeat) {
            results.push({ type: "crystallize_repeat_shot", ...repeat });
            logCombat("Crystallize fired an additional Shoot at the original target for " + repeat.damage + " damage.");
        }
    }
    if (!isSoulEtcherCrystallizeWindowActive(BATTLE_AUTHORITY.getParticipant("player"))) return results;
    if (Math.random() < MEDIUM_CHANCE) {
        logCombat("Crystallize Reverberated: Shoot struck every living enemy.");
        for (const enemy of getLivingEnemies()) {
            const hit = resolveSoulEtcherCrystallizeFollowupShoot(enemy.id, sourceId, baseDamageOverride);
            if (hit) results.push({ type: "crystallize_reverberate", ...hit });
        }
    }
    return results;
}

function syncSoulEtcherPlayerHp(hp) {
    GAME_STATE_AUTHORITY.updatePlayer({ hp });
    const participant = BATTLE_AUTHORITY.getParticipant("player");
    if (participant) BATTLE_AUTHORITY.updateParticipant("player", { vitals: { ...participant.vitals, hp } });
}

function resolveSoulEtcherCrystallize(action) {
    const player = GAME_STATE_AUTHORITY.getPlayerState();
    const participant = BATTLE_AUTHORITY.getParticipant("player");
    const round = Number(TURN_AUTHORITY.getState().round) || 1;
    const cooldownTurns = Number(participant?.metadata?.soulEtcherCrystallizeCooldownTurnsRemaining) || 0;
    if (isSoulEtcherCrystallizeWindowActive(participant)) throw new Error("Crystallize is already active.");
    if (cooldownTurns > 0) throw new Error("Crystallize is on cooldown for " + cooldownTurns + " more Player turn(s).");
    if (Number(player.mp) < 1) throw new Error("Crystallize requires 1 MP.");
    GAME_STATE_AUTHORITY.updatePlayer({ mp: Number(player.mp) - 1 });
    const latest = BATTLE_AUTHORITY.getParticipant("player");
    BATTLE_AUTHORITY.updateParticipant("player", {
        vitals: { ...latest.vitals, mp: Number(player.mp) - 1 },
        metadata: {
            ...(latest.metadata || {}),
            soulEtcherCrystallizePlayerTurnsRemaining: 3,
            soulEtcherCrystallizeLastPlayerTurnRound: round,
            soulEtcherCrystallizeCooldownTurnsRemaining: 0,
            soulEtcherCrystallizeCooldownStartedRound: 0
        }
    });
    logCombat("Soul Etcher opened a two-Player-turn Crystallize window. It remains active through the first two returns to Player control and expires on the third return.");
    return { outcome: "success", turnConsumed: true, effects: [{ type: "soul_etcher_crystallize", durationPlayerTurns: 2 }], resourceChanges: [{ resource: "mp", amount: -1 }] };
}

function resolveSoulEtcherProcess(action) {
    const explicitTargetId = getExplicitActionTargetId(action);
    const targetId = explicitTargetId || getLivingEnemies().find(enemy =>
        (enemy.conditions || []).some(condition => condition.type === "soul_etcher_crystal" && Number(condition.stacks) >= 3)
    )?.id || null;
    const target = targetId && BATTLE_AUTHORITY.getParticipant(targetId);
    const crystal = (target?.conditions || []).find(condition => condition.type === "soul_etcher_crystal");
    if (!target || target.side !== "enemy" || Number(target.vitals?.hp) <= 0 || Number(crystal?.stacks) < 3) {
        throw new Error("Process requires a living enemy with 3 Crystal stacks.");
    }
    BATTLE_AUTHORITY.updateParticipant(targetId, {
        vitals: { ...target.vitals, hp: 0 },
        conditions: (target.conditions || []).filter(condition => condition.type !== "soul_etcher_crystal")
    });
    recordEnemyDefeat(targetId);
    const player = GAME_STATE_AUTHORITY.getPlayerState();
    const currentPlayer = BATTLE_AUTHORITY.getParticipant("player");
    const currentHp = Number(currentPlayer?.vitals?.hp ?? player?.hp);
    const maxHp = Number(player?.maxHp) || currentHp;
    const playerHp = Math.min(maxHp, currentHp + 3);
    syncSoulEtcherPlayerHp(playerHp);
    const healed = [];
    for (const companion of getSoulEtcherLivingCompanions()) {
        const latest = BATTLE_AUTHORITY.getParticipant(companion.id);
        if (!latest) continue;
        const currentHp = Math.max(0, Number(latest.vitals?.hp) || 0);
        const maxHp = Number(latest.vitals?.maxHp);
        const hp = Number.isFinite(maxHp) && maxHp > 0 ? Math.min(maxHp, currentHp + 3) : currentHp + 3;
        BATTLE_AUTHORITY.updateParticipant(latest.id, { vitals: { ...latest.vitals, hp } });
        healed.push({ actorId: latest.id, amount: hp - currentHp });
    }
    logCombat("Process destroyed " + target.name + ". Healing mist restored 3 HP to Soul Etcher and each living Companion.");
    finishBattleIfResolved();
    return { outcome: "success", turnConsumed: true, effects: [{ type: "soul_etcher_process", targetId, playerHpRestored: playerHp - currentHp, companions: healed }], resourceChanges: [] };
}

function forceSoulEtcherEvolution(companion, sourceLabel = "Point cleared the Player's Crystal facets") {
    const latest = BATTLE_AUTHORITY.getParticipant(companion.id);
    if (!latest || latest.metadata?.soulEtcherClone !== true) return false;
    const stage = latest.metadata.soulEtcherStage;
    if (stage === "pound_of_flesh") {
        const inheritedHp = Math.max(0, Number(latest.vitals?.hp) || 0);
        const organelleBaseHp = Math.max(0, Number(GAME_STATE_AUTHORITY.getPlayerState().maxHp) || 0) * 0.6;
        const organelleHp = organelleBaseHp + inheritedHp;
        const round = Number(TURN_AUTHORITY.getState().round) || 1;
        const metadata = {
            ...latest.metadata, soulEtcherStage: "organelle",
            soulEtcherExpiryTurnsRemaining: Math.max(0, Number(latest.metadata.soulEtcherExpiryTurnsRemaining) || 2) + 1,
            organelleHpGained: 0, organellePeakHp: organelleHp, geneticHardeningDamage: 0,
            soulEtcherOrganelleEvolutionPending: true,
            soulEtcherBioResilienceHpRemaining: inheritedHp,
            soulEtcherBioResilienceExpiresRound: round + 1
        };
        const conditions = [
            ...(latest.conditions || []).filter(condition => condition.type !== "bio_resilience"),
            { type: "bio_resilience", sourceId: latest.id, bonusHp: inheritedHp, remainingTurns: 1 }
        ];
        BATTLE_AUTHORITY.updateParticipant(latest.id, {
            name: "Organelle",
            vitals: { hp: organelleHp, damage: 1 },
            conditions,
            metadata
        });
        logCombat((sourceLabel === "Split Off" ? "Split Off" : "Point") +
            " evolved Pound of Flesh into Organelle. Its " + inheritedHp +
            " current HP carried over as temporary Bio Resilience; the Organelle has " + organelleHp + " HP.");
        return true;
    }
    if (stage === "organelle") {
        const bonus = Math.max(0, (Number(latest.metadata.organellePeakHp) || Number(latest.vitals?.hp) || 2) - 3);
        BATTLE_AUTHORITY.updateParticipant(latest.id, {
            name: "Perfect Clone", vitals: { hp: 5, maxHp: 5, damage: 1 + bonus },
            metadata: { ...latest.metadata, soulEtcherStage: "perfect_clone", soulEtcherExpiryTurnsRemaining: null, geneticHardeningDamage: bonus }
        });
        logCombat(sourceLabel === "Split Off" ? "Split Off forced Organelle into Perfect Clone." : "Point cleared the Player's Crystal facets and forced Organelle into Perfect Clone.");
        return true;
    }
    return false;
}

function resolveSoulEtcherPointCrystal(target) {
    const crystal = (target?.conditions || []).find(condition =>
        condition.type === "soul_etcher_crystal" && Number(condition.stacks) >= 3
    );
    if (!crystal) return false;
    const player = BATTLE_AUTHORITY.getParticipant("player");
    if (player) BATTLE_AUTHORITY.updateParticipant("player", {
        metadata: { ...(player.metadata || {}), soulEtcherCrystalShards: [] }
    });
    logCombat("Point cleared the Player's accumulated Crystal facets. The enemy's Crystal Stacks remain until they expire or are otherwise resolved.");
    const companions = getSoulEtcherLivingCompanions().sort((a, b) =>
        (Number(a.metadata?.companionSlot) || 99) - (Number(b.metadata?.companionSlot) || 99)
    );
    const next = companions.find(companion => companion.metadata?.soulEtcherClone !== true ||
        companion.metadata?.soulEtcherStage !== "perfect_clone");
    if (next && next.metadata?.soulEtcherClone !== true) {
        const latest = BATTLE_AUTHORITY.getParticipant(next.id);
        if (latest) BATTLE_AUTHORITY.updateParticipant(next.id, { vitals: { ...latest.vitals, hp: 0 } });
        resolveSoulEtcherPrimedCompanionDeath(next.id, "player");
        getSoulEtcherSlotOccupants(true);
        logCombat("Point's Crystal interaction destroyed " + next.name + " without an evolution bonus.");
        return true;
    }
    if (next && forceSoulEtcherEvolution(next, "Point cleared the Player's Crystal facets")) return true;
    if (companions.length === 2 && companions.every(companion =>
        companion.metadata?.soulEtcherClone === true && companion.metadata?.soulEtcherStage === "perfect_clone"
    )) {
        const playerState = GAME_STATE_AUTHORITY.getPlayerState();
        const currentPlayer = BATTLE_AUTHORITY.getParticipant("player");
        const currentHp = Number(currentPlayer?.vitals?.hp ?? playerState?.hp);
        const maxHp = Number(playerState?.maxHp) || currentHp;
        syncSoulEtcherPlayerHp(Math.min(maxHp, currentHp + 1));
        logCombat("Point cleared the Player's Crystal facets. Both Companions were Perfect Clones; Soul Etcher recovered 1 HP instead.");
        return true;
    }
    logCombat("Point cleared the Player's Crystal facets, but no eligible Companion remained to receive its effect.");
    return true;
}

function resolveSoulEtcherPrimeDetonate(allowDetonate = false) {
    const player = BATTLE_AUTHORITY.getParticipant("player");
    if (!player) throw new Error("Soul Etcher is unavailable.");
    const metadata = player.metadata || {};
    const primed = metadata.soulEtcherPrimed === true;
    const round = Number(TURN_AUTHORITY.getState().round) || 1;

    if (!primed) {
        const companions = getSoulEtcherLivingCompanions();
        if (companions.length === 0) throw new Error("Prime requires at least one living Companion.");
        const playerState = GAME_STATE_AUTHORITY.getPlayerState();
        if (Number(playerState.mp) < 1) throw new Error("Prime requires 1 MP.");
        const remainingMp = Number(playerState.mp) - 1;
        const companionIds = companions.map(companion => companion.id);
        GAME_STATE_AUTHORITY.updatePlayer({ mp: remainingMp });
        const latestPlayer = BATTLE_AUTHORITY.getParticipant("player");
        BATTLE_AUTHORITY.updateParticipant("player", {
            vitals: { ...latestPlayer.vitals, mp: remainingMp },
            metadata: {
                ...(latestPlayer.metadata || {}),
                soulEtcherPrimed: true,
                soulEtcherPrimedRound: round,
                soulEtcherDetonateReady: false,
                soulEtcherPrimedCompanionIds: companionIds
            }
        });
        for (const companion of companions) {
            const latest = BATTLE_AUTHORITY.getParticipant(companion.id);
            if (!latest) continue;
            BATTLE_AUTHORITY.updateParticipant(companion.id, {
                metadata: {
                    ...(latest.metadata || {}),
                    soulEtcherPrimeDamageBonusRound: round,
                    soulEtcherPrimeDeathDetonated: false,
                    soulEtcherPrimeDied: false
                }
            });
        }
        logCombat("Soul Etcher spent 1 MP to Prime all living Companions. Their normal actions remain available and each gains +1 damage for its upcoming Companion turn; a Primed Companion killed before Detonate deals 1 damage to its attacker.");
        return {
            outcome: "success",
            turnConsumed: false,
            effects: [{ type: "soul_etcher_primed", companions: companionIds, companionDamageBonus: 1, duration: "next_companion_turn" }],
            resourceChanges: [{ resource: "mp", amount: -1 }]
        };
    }

    if (!allowDetonate) {
        throw new Error("Detonate must be invoked through its separate Action Command.");
    }
    if (metadata.soulEtcherDetonateReady !== true) {
        throw new Error("Detonate becomes available on the Player return after the Primed Companions complete their turn.");
    }
    const enemies = getLivingEnemies();
    if (!enemies.length) throw new Error("Detonate requires at least one living enemy.");
    const shards = getSoulEtcherCrystalShards(player);
    if (shards.length < 1) throw new Error("Detonate requires at least one Player Crystal facet.");
    const primedIds = Array.isArray(metadata.soulEtcherPrimedCompanionIds)
        ? metadata.soulEtcherPrimedCompanionIds
        : [];
    const companions = primedIds
        .map(id => BATTLE_AUTHORITY.getParticipant(id))
        .filter(companion => companion && Number(companion.vitals?.hp) > 0 &&
            companion.metadata?.soulEtcherPrimeDied !== true);
    const damageAmount = shards.length + companions.length;

    const latestPlayer = BATTLE_AUTHORITY.getParticipant("player");
    BATTLE_AUTHORITY.updateParticipant("player", {
        metadata: {
            ...(latestPlayer.metadata || {}),
            soulEtcherPrimed: false,
            soulEtcherPrimedRound: null,
            soulEtcherDetonateReady: false,
            soulEtcherPrimedCompanionIds: [],
            soulEtcherCrystalShards: []
        }
    });
    for (const companionId of primedIds) {
        const latest = BATTLE_AUTHORITY.getParticipant(companionId);
        if (!latest) continue;
        const nextMetadata = { ...(latest.metadata || {}) };
        delete nextMetadata.soulEtcherPrimeDamageBonusRound;
        delete nextMetadata.soulEtcherPrimeDeathDetonated;
        delete nextMetadata.soulEtcherPrimeDied;
        BATTLE_AUTHORITY.updateParticipant(companionId, { metadata: nextMetadata });
    }

    const effects = [];
    for (const enemy of enemies) {
        const latest = BATTLE_AUTHORITY.getParticipant(enemy.id);
        if (!latest || Number(latest.vitals?.hp) <= 0) continue;
        const result = applyCombatDamage(enemy.id, damageAmount, "player", true, false, false);
        effects.push({ type: "soul_etcher_detonation_damage", targetId: enemy.id, amount: result.damage });
        if (result.remainingHP !== null && result.remainingHP <= 0) recordEnemyDefeat(enemy.id);
    }
    for (const companion of companions) {
        const latest = BATTLE_AUTHORITY.getParticipant(companion.id);
        if (!latest || Number(latest.vitals?.hp) <= 0) continue;
        if (Math.random() >= LOW_CHANCE) {
            BATTLE_AUTHORITY.updateParticipant(companion.id, {
                vitals: { ...latest.vitals, hp: 0 }
            });
            getSoulEtcherSlotOccupants(true);
            logCombat(companion.name + " was consumed by the Detonation.");
            effects.push({ type: "detonation_companion_lost", actorId: companion.id });
            continue;
        }
        if (Math.random() < SOUL_ETCHER_DETONATE_BOND_CHANCE) {
            const previousPeak = Number(latest.metadata?.organellePeakHp) || Number(latest.vitals?.hp) || 3;
            const bonus = latest.metadata?.soulEtcherStage === "perfect_clone"
                ? Number(latest.metadata?.geneticHardeningDamage) || 0
                : Math.max(0, previousPeak - 3);
            const slot = Number(latest.metadata?.companionSlot) || (companions.indexOf(companion) + 1);
            BATTLE_AUTHORITY.updateParticipant(companion.id, {
                name: "Perfect Clone", category: "companion", sourceAuthority: "SOUL_ETCHER_BODY_HORROR",
                vitals: { hp: 5, maxHp: 5, damage: 1 + bonus },
                conditions: [],
                metadata: {
                    ...(latest.metadata || {}), soulEtcherClone: true, soulEtcherStage: "perfect_clone",
                    companionSlot: slot, soulEtcherExpiryTurnsRemaining: null,
                    geneticHardeningDamage: bonus, organellePeakHp: Math.max(3, previousPeak)
                }
            });
            logCombat(companion.name + " survived Detonation and bonded into a Perfect Clone.");
            effects.push({ type: "detonation_perfect_clone", actorId: companion.id, damageBonus: bonus });
        } else {
            logCombat(companion.name + " survived Detonation but failed the 65% bonding check.");
            effects.push({ type: "detonation_survivor", actorId: companion.id });
        }
    }
    logCombat("Detonation consumed " + shards.length + " Player Crystal facet(s) and " + companions.length +
        " surviving Primed Companion(s), dealing " + damageAmount + " damage to every enemy.");
    finishBattleIfResolved();
    return {
        outcome: "success",
        turnConsumed: true,
        effects,
        resourceChanges: [{ resource: "crystal_facets", amount: -shards.length }]
    };
}

function resolveSoulEtcherReGenesis() {
    const player = BATTLE_AUTHORITY.getParticipant("player");
    const playerState = GAME_STATE_AUTHORITY.getPlayerState();
    if (!player || player.metadata?.soulEtcherPrimed !== true ||
        player.metadata?.soulEtcherDetonateReady !== true) {
        throw new Error("Re-Genesis requires active Prime before Detonate is used.");
    }
    const currentHp = Number(player.vitals?.hp ?? playerState?.hp);
    const maxHp = Number(playerState?.maxHp) || Number(player.vitals?.maxHp) || currentHp;
    if (!Number.isFinite(currentHp) || !Number.isFinite(maxHp) || maxHp <= 0 ||
        currentHp > maxHp * 0.5) {
        throw new Error("Re-Genesis requires Soul Etcher to be Weakened (50% HP or less).");
    }
    if (getSoulEtcherCloneParticipants().length === 0) {
        throw new Error("Re-Genesis requires at least one living Soul Etcher flesh clone Companion.");
    }

    const companions = getSoulEtcherLivingCompanions();
    const effects = [];
    for (const companion of companions) {
        const latest = BATTLE_AUTHORITY.getParticipant(companion.id);
        if (!latest || Number(latest.vitals?.hp) <= 0) continue;
        BATTLE_AUTHORITY.updateParticipant(companion.id, {
            vitals: { ...latest.vitals, hp: 0 }
        });
        effects.push({ type: "soul_etcher_regenesis_companion_consumed", actorId: companion.id });
    }
    // Consumption is an instant removal, not an ordinary death event. In
    // particular, it must not trigger Organelle-death Bio Resilience.
    getSoulEtcherSlotOccupants(true);

    let consumedEnemy = null;
    const enemies = getLivingEnemies();
    if (enemies.length > 0 && Math.random() < MEDIUM_CHANCE) {
        const selected = enemies[Math.floor(Math.random() * enemies.length)];
        const latestEnemy = BATTLE_AUTHORITY.getParticipant(selected.id);
        if (latestEnemy && Number(latestEnemy.vitals?.hp) > 0) {
            const remainingHp = Math.max(0, Number(latestEnemy.vitals.hp) || 0);
            BATTLE_AUTHORITY.updateParticipant(selected.id, {
                vitals: { ...latestEnemy.vitals, hp: 0 }
            });
            recordEnemyDefeat(selected.id);
            consumedEnemy = { id: selected.id, name: selected.name, remainingHp };
            effects.push({
                type: "soul_etcher_regenesis_enemy_consumed",
                targetId: selected.id,
                remainingHp
            });
        }
    }

    const round = Number(TURN_AUTHORITY.getState().round) || 1;
    const latestPlayer = BATTLE_AUTHORITY.getParticipant("player");
    let restoredHp = 0;
    let mpLost = 0;
    let bioResilience = 0;
    if (consumedEnemy) {
        mpLost = Math.max(0, Number(playerState.mp) || 0);
        restoredHp = Math.max(0, maxHp - currentHp);
        if (Math.random() < MEDIUM_CHANCE) {
            bioResilience = consumedEnemy.remainingHp;
        }
        const metadata = { ...(latestPlayer?.metadata || {}) };
        const existingBonusHp = Math.max(0, Number(metadata.soulEtcherBioResilienceHpRemaining) || 0);
        if (bioResilience > 0) {
            metadata.soulEtcherBioResilienceHpRemaining = existingBonusHp + bioResilience;
            metadata.soulEtcherBioResilienceExpiresRound = round + 1;
        }
        BATTLE_AUTHORITY.updateParticipant("player", {
            vitals: {
                ...(latestPlayer?.vitals || {}),
                hp: maxHp + existingBonusHp + bioResilience,
                mp: 0
            },
            metadata,
            ...(bioResilience > 0 ? {
                conditions: [
                    ...(latestPlayer?.conditions || []).filter(condition => condition.type !== "bio_resilience"),
                    {
                        type: "bio_resilience",
                        sourceId: consumedEnemy.id,
                        bonusHp: existingBonusHp + bioResilience,
                        remainingTurns: 1
                    }
                ]
            } : {})
        });
        GAME_STATE_AUTHORITY.updatePlayer({ hp: maxHp + existingBonusHp + bioResilience, mp: 0 });
        logCombat("Re-Genesis consumed " + consumedEnemy.name + ", emptied Soul Etcher's MP, and restored HP to maximum." +
            (bioResilience > 0 ? " Bio Resilience added " + bioResilience + " temporary HP from the enemy's remaining HP." : ""));
    } else {
        restoredHp = Math.max(0, maxHp - currentHp) * 0.5;
        const nextHp = Math.min(maxHp, currentHp + restoredHp);
        restoredHp = nextHp - currentHp;
        syncSoulEtcherPlayerHp(nextHp);
        logCombat("Re-Genesis consumed all living Companions. No enemy was consumed; Soul Etcher recovered 50% of lost HP and gained no Bio Resilience.");
    }

    effects.push({
        type: "soul_etcher_regenesis_resolution",
        consumedEnemyId: consumedEnemy?.id || null,
        playerHpRestored: restoredHp,
        playerMpLost: mpLost,
        bioResilience
    });
    finishBattleIfResolved();
    return {
        outcome: "success",
        turnConsumed: true,
        effects,
        resourceChanges: [
            ...(restoredHp > 0 ? [{ resource: "hp", amount: restoredHp }] : []),
            ...(mpLost > 0 ? [{ resource: "mp", amount: -mpLost }] : []),
            ...(bioResilience > 0 ? [{ resource: "bio_resilience", amount: bioResilience }] : [])
        ]
    };
}

function resolveSoulEtcherAbsorb(casterId, automatic = false) {
    const caster = BATTLE_AUTHORITY.getParticipant(casterId);
    const targets = getSoulEtcherLivingCompanions(casterId);
    if (!caster || Number(caster.vitals?.hp) <= 0 || targets.length === 0) return false;
    const target = targets[Math.floor(Math.random() * targets.length)];
    if (Math.random() < MEDIUM_CHANCE) {
        const absorbedRemainingHp = Math.max(0, Number(target.vitals?.hp) || 0);
        const absorbedMaxHp = Math.max(0, Number(target.vitals?.maxHp) || absorbedRemainingHp);
        const immediateRecovery = Math.min(absorbedRemainingHp, Math.floor(absorbedMaxHp * 0.5));
        BATTLE_AUTHORITY.updateParticipant(target.id, { vitals: { ...target.vitals, hp: 0 } });
        resolveSoulEtcherPrimedCompanionDeath(target.id, casterId);
        getSoulEtcherSlotOccupants(true);
        logCombat(target.name + " was killed by Absorb.");
        const latestCaster = BATTLE_AUTHORITY.getParticipant(casterId);
        if (latestCaster && immediateRecovery > 0) {
            if (casterId === "player") {
                const playerState = GAME_STATE_AUTHORITY.getPlayerState();
                const currentHp = Number(latestCaster.vitals?.hp) || 0;
                const maxPlayerHp = Number(playerState?.maxHp) || Number(latestCaster.vitals?.maxHp) || currentHp;
                const restoredHp = Math.min(maxPlayerHp, currentHp + immediateRecovery);
                GAME_STATE_AUTHORITY.updatePlayer({ hp: restoredHp });
                BATTLE_AUTHORITY.updateParticipant(casterId, {
                    vitals: { ...latestCaster.vitals, hp: restoredHp }
                });
            } else {
                const restoredHp = (Number(latestCaster.vitals?.hp) || 0) + immediateRecovery;
                const metadata = { ...(latestCaster.metadata || {}) };
                if (metadata.soulEtcherStage === "organelle") {
                    metadata.organelleHpGained = Math.max(0, Number(metadata.organelleHpGained) || 0) + immediateRecovery;
                    metadata.organellePeakHp = Math.max(Number(metadata.organellePeakHp) || 2, restoredHp);
                }
                BATTLE_AUTHORITY.updateParticipant(casterId, {
                    vitals: { ...latestCaster.vitals, hp: restoredHp, ...(latestCaster.vitals.maxHp ? { maxHp: Math.max(latestCaster.vitals.maxHp, restoredHp) } : {}) },
                    metadata
                });
            }
        }
        const casterAfterRecovery = BATTLE_AUTHORITY.getParticipant(casterId);
        BATTLE_AUTHORITY.updateParticipant(casterId, {
            conditions: [
                ...(casterAfterRecovery.conditions || []).filter(condition =>
                    condition.type !== "soul_etcher_absorb_regen" && condition.type !== "guard"
                ),
                { type: "soul_etcher_absorb_regen", sourceId: casterId, remainingTurns: 2, hpPerTurn: 1 },
                { type: "guard", sourceId: casterId, remainingTurns: 1, maxIncomingDamage: 1 }
            ],
            ...(casterId === "player" ? {
                metadata: { ...(casterAfterRecovery.metadata || {}), soulEtcherAbsorbResult: "success" }
            } : {})
        });
        logCombat(caster.name + (automatic ? " automatically used" : " used") +
            " Absorb and killed " + target.name + ". " + caster.name + " recovered " +
            immediateRecovery + " HP from the target's remaining HP and will recover 1 HP " +
            "at the start of its next 2 turns.");
        return { success: true, targetId: target.id };
    }
    const damage = applyCombatDamage(casterId, 2, null, false, false, false);
    if (casterId === "player") {
        const latestCaster = BATTLE_AUTHORITY.getParticipant(casterId);
        if (latestCaster) BATTLE_AUTHORITY.updateParticipant(casterId, {
            metadata: { ...(latestCaster.metadata || {}), soulEtcherAbsorbResult: "failure" }
        });
    }
    logCombat(caster.name + " attempted Absorb but missed; " + damage.damage + " damage returned to the caster.");
    if (casterId === "player") finishBattleIfResolved();
    return { success: false, targetId: target.id, damage: damage.damage };
}

function attemptSoulEtcherGrowth(cloneId, round) {
    const clone = BATTLE_AUTHORITY.getParticipant(cloneId);
    if (!clone || Number(clone.vitals?.hp) <= 0 || clone.metadata?.soulEtcherClone !== true) return false;
    const stage = clone.metadata.soulEtcherStage;
    if (stage === "pound_of_flesh" && Number(clone.metadata.soulEtcherGrowthCheckedRound) !== round) {
        const metadata = { ...clone.metadata, soulEtcherGrowthCheckedRound: round };
        if (Math.random() < HIGH_CHANCE) {
            metadata.soulEtcherStage = "organelle";
            metadata.soulEtcherOrganelleEvolutionPending = true;
            metadata.soulEtcherExpiryTurnsRemaining = Math.max(0, Number(metadata.soulEtcherExpiryTurnsRemaining) || 2) + 1;
            metadata.organelleHpGained = 0;
            const inheritedHp = Math.max(0, Number(clone.vitals?.hp) || 0);
            const organelleBaseHp = Math.max(0, Number(GAME_STATE_AUTHORITY.getPlayerState().maxHp) || 0) * 0.6;
            const organelleHp = organelleBaseHp + inheritedHp;
            metadata.organellePeakHp = organelleHp;
            metadata.soulEtcherBioResilienceHpRemaining = inheritedHp;
            metadata.soulEtcherBioResilienceExpiresRound = round + 1;
            const conditions = [
                ...(clone.conditions || []).filter(condition => condition.type !== "bio_resilience"),
                { type: "bio_resilience", sourceId: cloneId, bonusHp: inheritedHp, remainingTurns: 1 }
            ];
            BATTLE_AUTHORITY.updateParticipant(cloneId, {
                name: "Organelle",
                vitals: { hp: organelleHp, damage: 1 },
                conditions,
                metadata
            });
            logCombat("Pound of Flesh evolved into Organelle. Its " + inheritedHp + " current HP carried over as temporary Bio Resilience; the Organelle has " + organelleHp + " HP.");
            return true;
        }
        BATTLE_AUTHORITY.updateParticipant(cloneId, { metadata });
        logCombat("Pound of Flesh failed its High Chance Wild Growth check.");
        return false;
    }
    if (stage === "organelle" && clone.metadata.soulEtcherOrganelleEvolutionPending === true) {
        const metadata = { ...clone.metadata, soulEtcherOrganelleEvolutionPending: false };
        BATTLE_AUTHORITY.updateParticipant(cloneId, { metadata });
        if (Math.random() < HIGH_CHANCE) {
            const bonus = Math.max(0, (Number(clone.metadata.organellePeakHp) || Number(clone.vitals.hp) || 2) - 3);
            BATTLE_AUTHORITY.updateParticipant(cloneId, {
                name: "Perfect Clone", vitals: { hp: 5, maxHp: 5, damage: 1 + bonus },
                metadata: { ...clone.metadata, soulEtcherStage: "perfect_clone", soulEtcherExpiryTurnsRemaining: null, geneticHardeningDamage: bonus }
            });
            logCombat("Organelle evolved into Perfect Clone. Genetic Hardening grants +" + bonus + " damage.");
            return true;
        }
        logCombat("Organelle failed its High Chance next-turn Perfect Clone evolution check.");
    }
    return false;
}

function expireSoulEtcherBioResilience(round) {
    const player = BATTLE_AUTHORITY.getParticipant("player");
    const playerExpiresRound = Number(player?.metadata?.soulEtcherBioResilienceExpiresRound) || 0;
    if (player && playerExpiresRound && round >= playerExpiresRound) {
        const remainingBonusHp = Math.max(0, Number(player.metadata?.soulEtcherBioResilienceHpRemaining) || 0);
        const hp = Math.max(0, Number(player.vitals?.hp) - remainingBonusHp);
        const metadata = { ...player.metadata };
        delete metadata.soulEtcherBioResilienceHpRemaining;
        delete metadata.soulEtcherBioResilienceExpiresRound;
        BATTLE_AUTHORITY.updateParticipant("player", {
            vitals: { ...player.vitals, hp },
            metadata,
            conditions: (player.conditions || []).filter(condition => condition.type !== "bio_resilience")
        });
        GAME_STATE_AUTHORITY.updatePlayer({ hp });
        logCombat("Soul Etcher lost " + remainingBonusHp + " remaining temporary Bio Resilience HP.");
    }
    for (const clone of getSoulEtcherCloneParticipants()) {
        const expiresRound = Number(clone.metadata?.soulEtcherBioResilienceExpiresRound) || 0;
        if (!expiresRound || round < expiresRound) continue;
        const remainingBonusHp = Math.max(0, Number(clone.metadata?.soulEtcherBioResilienceHpRemaining) || 0);
        const hp = Math.max(0, Number(clone.vitals?.hp) - remainingBonusHp);
        const metadata = { ...clone.metadata };
        delete metadata.soulEtcherBioResilienceHpRemaining;
        delete metadata.soulEtcherBioResilienceExpiresRound;
        BATTLE_AUTHORITY.updateParticipant(clone.id, {
            vitals: { ...clone.vitals, hp },
            metadata,
            conditions: (clone.conditions || []).filter(condition => condition.type !== "bio_resilience")
        });

        logCombat(clone.name + " lost " + remainingBonusHp + " remaining temporary Bio Resilience HP.");
        if (hp <= 0) removeSoulEtcherCloneOnDeath(clone.id, "dissolved when Bio Resilience expired");
    }
}

function resolveSoulEtcherPlayerTurnStart() {
    if (String(GAME_STATE_AUTHORITY.getPlayerState()?.class || "").toLowerCase() !== "soul_etcher") return;
    if (BATTLE_AUTHORITY.getState().phase !== "active" || activeTalkerEncounter) return;
    const returningRound = Number(TURN_AUTHORITY.getState().round) || 1;
    const returningPlayer = BATTLE_AUTHORITY.getParticipant("player");
    const crystallizeTurnsRemaining = Number(returningPlayer?.metadata?.soulEtcherCrystallizePlayerTurnsRemaining) || 0;
    const lastCrystallizePlayerTurnRound = Number(returningPlayer?.metadata?.soulEtcherCrystallizeLastPlayerTurnRound) || 0;
    if (crystallizeTurnsRemaining > 0 && returningRound > lastCrystallizePlayerTurnRound) {
        if (crystallizeTurnsRemaining <= 1) {
            closeSoulEtcherCrystallizeWindow(
                "Crystallize's two-Player-turn duration expired on the third return to Player control.",
                returningRound - 1
            );
        } else {
            BATTLE_AUTHORITY.updateParticipant("player", {
                metadata: {
                    ...(returningPlayer.metadata || {}),
                    soulEtcherCrystallizePlayerTurnsRemaining: crystallizeTurnsRemaining - 1,
                    soulEtcherCrystallizeLastPlayerTurnRound: returningRound
                }
            });
        }
    }
    tickSoulEtcherAbsorbRegeneration("player");
    if (finishBattleIfResolved()) return;
    const currentPlayer = BATTLE_AUTHORITY.getParticipant("player");
    const round = Number(TURN_AUTHORITY.getState().round) || 1;
    if (currentPlayer?.metadata?.soulEtcherPrimed === true &&
        currentPlayer.metadata?.soulEtcherDetonateReady !== true &&
        round > Number(currentPlayer.metadata?.soulEtcherPrimedRound)) {
        BATTLE_AUTHORITY.updateParticipant("player", {
            metadata: { ...(currentPlayer.metadata || {}), soulEtcherDetonateReady: true }
        });
        logCombat("The Primed Companions completed their turn. Detonate is now available.");
    }
    expireSoulEtcherBioResilience(round);
    const nextSplitOffRound = Number(currentPlayer?.metadata?.soulEtcherSplitOffReadyRound) || 0;
    if (round < nextSplitOffRound) {
        logCombat("Split Off is on cooldown for this Player turn.");
    } else {
        const slot = findSoulEtcherSplitOffSlot();
        const nextEvolution = !slot
            ? getSoulEtcherLivingCompanions().sort((a, b) =>
                (Number(a.metadata?.companionSlot) || 99) - (Number(b.metadata?.companionSlot) || 99)
            ).find(companion => companion.metadata?.soulEtcherClone === true &&
                ["pound_of_flesh", "organelle"].includes(companion.metadata?.soulEtcherStage))
            : null;
        if (!slot && !nextEvolution) {
            logCombat("Split Off could not trigger: both Companion slots are occupied and no flesh clone can evolve further.");
        } else if (!Number.isFinite(Number(currentPlayer?.vitals?.hp)) || Number(currentPlayer.vitals.hp) <= 1) {
            logCombat("Split Off did not trigger because Soul Etcher needs at least 2 HP.");
        } else {
            const hp = Number(currentPlayer.vitals.hp) - 1;
            GAME_STATE_AUTHORITY.updatePlayer({ hp });
            const latestPlayer = BATTLE_AUTHORITY.getParticipant("player");
            if (latestPlayer) BATTLE_AUTHORITY.updateParticipant("player", {
                vitals: { ...latestPlayer.vitals, hp },
                metadata: { ...(latestPlayer.metadata || {}), soulEtcherSplitOffReadyRound: round + 2 }
            });
            if (slot) {
                createSoulEtcherClone("pound_of_flesh", slot);
                logCombat("Split Off passively shed 1 HP and immediately placed Pound of Flesh in Companion slot " + slot + ". It will act on its scheduled Companion turn. Split Off is unavailable for the next Player turn.");
            } else {
                forceSoulEtcherEvolution(nextEvolution, "Split Off");
                logCombat("Split Off passively shed 1 HP and forced the next eligible Companion in slot order to evolve by one stage. Split Off is unavailable for the next Player turn.");
            }
        }
    }
    finishBattleIfResolved();
}

async function resolveSoulEtcherCloneTurn(cloneId) {
    const clone = BATTLE_AUTHORITY.getParticipant(cloneId);
    if (!clone || clone.metadata?.soulEtcherClone !== true || Number(clone.vitals?.hp) <= 0) return;
    const stage = clone.metadata.soulEtcherStage;
    const round = Number(TURN_AUTHORITY.getState().round) || 1;
    if (stage !== "perfect_clone" && Math.random() < MEDIUM_CHANCE) {
        const latest = BATTLE_AUTHORITY.getParticipant(cloneId);
        if (latest && Number(latest.vitals?.hp) > 0) {
            const hp = Number(latest.vitals.hp) + 1;
            const metadata = { ...(latest.metadata || {}) };
            if (stage === "organelle") {
                metadata.organelleHpGained = Math.max(0, Number(metadata.organelleHpGained) || 0) + 1;
                metadata.organellePeakHp = Math.max(Number(metadata.organellePeakHp) || 2, hp);
            }
            BATTLE_AUTHORITY.updateParticipant(cloneId, {
                vitals: { ...latest.vitals, hp, ...(latest.vitals.maxHp ? { maxHp: Math.max(Number(latest.vitals.maxHp), hp) } : {}) },
                metadata
            });
            logCombat(clone.name + " regenerated 1 HP at the start of its turn (Medium Chance).");
        }
    }
    if (stage === "pound_of_flesh") {
        logCombat("Pound of Flesh passive Substantiate triggered.");
        if (Math.random() < MEDIUM_CHANCE) {
            const latest = BATTLE_AUTHORITY.getParticipant(cloneId);
            if (latest) BATTLE_AUTHORITY.updateParticipant(cloneId, {
                vitals: { ...latest.vitals, hp: 0 }
            });
            resolveSoulEtcherPrimedCompanionDeath(cloneId);
            removeSoulEtcherCloneOnDeath(cloneId, "died when Substantiate failed");
            return;
        }
        logCombat("Pound of Flesh survived its Medium Chance Substantiate check.");
        const growthWasAvailable = Number(clone.metadata.soulEtcherGrowthCheckedRound) !== round;
        if (growthWasAvailable) {
            const evolved = attemptSoulEtcherGrowth(cloneId, round);
            if (evolved) return;
        }
        logCombat("Pound of Flesh survived Substantiate but did not evolve. It remains at " + (Number(BATTLE_AUTHORITY.getParticipant(cloneId)?.vitals?.hp) || 0) + " HP and takes no attack action.");
        return;
    }
    if (stage === "organelle") {
        tickSoulEtcherAbsorbRegeneration(cloneId);
        if (clone.metadata.soulEtcherOrganelleEvolutionPending === true) {
            attemptSoulEtcherGrowth(cloneId, round);
            return;
        }
        const otherCompanions = getSoulEtcherLivingCompanions(cloneId);
        if (otherCompanions.length > 0 && Math.random() < HIGH_CHANCE) {
            resolveSoulEtcherAbsorb(cloneId, true);
        } else {
            logCombat("Organelle held position this turn.");
        }
        return;
    }
    if (stage === "perfect_clone") {
        // Perfect Clones are manually commanded; their destabilization check
        // occurs before the command menu is presented in the Companion phase.
        return;
    }
}

function resolveSoulEtcherRoundEnd() {
    const round = Number(TURN_AUTHORITY.getState().round) || 1;
    const player = BATTLE_AUTHORITY.getParticipant("player");
    if (player) {
        const cooldownTurns = Number(player.metadata?.soulEtcherCrystallizeCooldownTurnsRemaining) || 0;
        if (cooldownTurns > 0 && Number(player.metadata?.soulEtcherCrystallizeCooldownStartedRound) < round) {
            const latestPlayer = BATTLE_AUTHORITY.getParticipant("player");
            BATTLE_AUTHORITY.updateParticipant("player", {
                metadata: {
                    ...(latestPlayer.metadata || {}),
                    soulEtcherCrystallizeCooldownTurnsRemaining: cooldownTurns - 1,
                    soulEtcherCrystallizeCooldownStartedRound: 0
                }
            });
        }
    }
    for (const participant of BATTLE_AUTHORITY.getParticipants()) {
        const currentConditions = Array.isArray(participant.conditions) ? participant.conditions : [];
        const expiredCrystalConditions = currentConditions.filter(condition =>
            ["soul_etcher_crystal", "soul_etcher_stun_chance"].includes(condition.type) &&
            Number(condition.expiresRound) > 0 && Number(condition.expiresRound) <= round
        );
        const nextConditions = currentConditions.filter(condition => !expiredCrystalConditions.includes(condition));
        const latest = BATTLE_AUTHORITY.getParticipant(participant.id);
        const nextMetadata = { ...(latest?.metadata || {}) };
        let metadataChanged = false;
        if (Number(nextMetadata.soulEtcherPrimeDamageBonusRound) > 0 &&
            Number(nextMetadata.soulEtcherPrimeDamageBonusRound) <= round) {
            delete nextMetadata.soulEtcherPrimeDamageBonusRound;
            metadataChanged = true;
        }
        if (expiredCrystalConditions.length || metadataChanged) {
            BATTLE_AUTHORITY.updateParticipant(participant.id, {
                ...(expiredCrystalConditions.length ? { conditions: nextConditions } : {}),
                ...(metadataChanged ? { metadata: nextMetadata } : {})
            });
            if (expiredCrystalConditions.length) {
                logCombat(participant.name + "'s enemy Crystal Stacks / Stun buildup expired after 2 turns.");
            }
        }
    }
    for (const clone of BATTLE_AUTHORITY.getParticipants("party").filter(participant =>
        participant.metadata?.soulEtcherClone === true
    )) {
        const metadata = { ...clone.metadata };
        if (Number(clone.vitals?.hp) <= 0) {
            BATTLE_AUTHORITY.removeParticipant(clone.id);
            logCombat(clone.name + " was lost.");
            continue;
        }
        if (metadata.soulEtcherCreatedAfterPlayerTurn === true &&
            Number(metadata.soulEtcherCreatedRound) === round) {
            metadata.soulEtcherCreatedAfterPlayerTurn = false;
            BATTLE_AUTHORITY.updateParticipant(clone.id, { metadata });
            continue;
        }
        if (metadata.soulEtcherStage === "perfect_clone" || metadata.soulEtcherExpiryTurnsRemaining === null) continue;
        const remaining = Math.max(0, Number(metadata.soulEtcherExpiryTurnsRemaining) - 1);
        if (remaining <= 0) {
            BATTLE_AUTHORITY.removeParticipant(clone.id);
            logCombat(clone.name + " dissolved when its Body Horror expiry ended.");
        } else {
            metadata.soulEtcherExpiryTurnsRemaining = remaining;
            BATTLE_AUTHORITY.updateParticipant(clone.id, { metadata });
        }
    }
}

function activateUnstableTalismanExpiry() {
    const inventory = GAME_STATE_AUTHORITY.getInventory();
    let changed = false;
    for (const item of inventory) {
        if (String(item?.category || item?.type || item?.itemType || "").toUpperCase() !== "UNSTABLE_TALISMAN") continue;
        if (item.expiryStartsAfterBattle !== true) continue;
        item.expiryStartsAfterBattle = false;
        changed = true;
    }
    if (changed) GAME_STATE_AUTHORITY.replaceCollection("inventory", inventory);
}

function advanceUnstableTalismanExpiry() {
    const inventory = GAME_STATE_AUTHORITY.getInventory();
    let changed = false;
    const next = [];
    for (const item of inventory) {
        if (String(item?.category || item?.type || item?.itemType || "").toUpperCase() !== "UNSTABLE_TALISMAN" ||
            item.expiryStartsAfterBattle === true) {
            next.push(item);
            continue;
        }
        const remaining = Math.max(0, Number(item.expiryStepsRemaining ?? 5) - 1);
        changed = true;
        if (remaining > 0) next.push({ ...item, expiryStepsRemaining: remaining });
        else GAME_STATE_AUTHORITY.addLog("The Unstable Talisman dissolved after five unused steps.", "exploration");
    }
    if (changed) GAME_STATE_AUTHORITY.replaceCollection("inventory", next);
}

function resolveCharmDurabilityForBattle() {
    const encounterId = BATTLE_AUTHORITY.getState().encounterId;
    const result = GAME_STATE_AUTHORITY.resolveCharmBattleUses(encounterId);
    for (const name of result.broken) {
        logCombat(name + " broke after its final summoned battle.");
    }
}

function removeEncounterTemporaryCompanions() {
    const temporaryClones = BATTLE_AUTHORITY.getParticipants("party").filter(participant =>
        participant.metadata?.soulEtcherClone === true
    );
    for (const clone of temporaryClones) {
        BATTLE_AUTHORITY.removeParticipant(clone.id);
    }
    companionTurnState = null;
    INTERFACE_AUTHORITY.setCombatTurn(null);
    return temporaryClones.length;
}

function summarizeInventoryDelta(before = [], after = []) {
    const keyFor = (item, index) => String(item?.id || [
        item?.category || item?.type || item?.itemType || "item",
        item?.name || "unnamed",
        index
    ].join(":"));
    const previous = new Map((Array.isArray(before) ? before : []).map((item, index) => [keyFor(item, index), item]));
    const current = new Map((Array.isArray(after) ? after : []).map((item, index) => [keyFor(item, index), item]));
    const changes = [];
    for (const key of new Set([...previous.keys(), ...current.keys()])) {
        const oldItem = previous.get(key) || null;
        const newItem = current.get(key) || null;
        if (JSON.stringify(oldItem) === JSON.stringify(newItem)) continue;
        const item = newItem || oldItem;
        const oldQuantity = Number(oldItem?.quantity ?? oldItem?.count ?? (oldItem ? 1 : 0));
        const newQuantity = Number(newItem?.quantity ?? newItem?.count ?? (newItem ? 1 : 0));
        changes.push({
            id: item?.id || null,
            name: item?.name || "Unknown item",
            category: item?.category || item?.type || item?.itemType || "ITEM",
            quantity: Math.abs(newQuantity - oldQuantity) || 1,
            change: !oldItem ? "added" : !newItem ? "removed" : "changed"
        });
    }
    return changes;
}

function buildBattleResultsRecord(outcome, reason) {
    // Session loot is persisted by Gameplay State Authority, independently of
    // the current inventory, so consumed or sold acquisitions remain in Run Results.
    const current = GAME_STATE_AUTHORITY.getState();
    const baseline = encounterRewardBaseline || {};
    const beforePlayer = baseline.player || {};
    const player = current.player || {};
    const loot = summarizeInventoryDelta(baseline.inventory, current.inventory);
    const rewards = {
        experience: Math.max(0, Number(encounterExperienceAwarded) || 0),
        gold: Math.max(0, Number(player.gold || 0) - Number(beforePlayer.gold || 0)),
        loot,
        levelsGained: Math.max(0, Number(player.level || 1) - Number(beforePlayer.level || 1)),
        level: Number(player.level) || 1
    };
    if (outcome === "victory") {
        return { kind: "combat", outcome, reason, rewards };
    }
    return {
        kind: "run",
        outcome,
        reason,
        runtime: {
            session: current.session || {},
            player: {
                level: Number(player.level) || 1,
                experience: Number(player.experience) || 0,
                gold: Number(player.gold) || 0,
                hp: Number(player.hp) || 0,
                maxHp: Number(player.maxHp) || 0,
                mp: Number(player.mp) || 0,
                maxMp: Number(player.maxMp) || 0,
                stats: player.stats || {}
            },
            dog: current.dog || null,
            inventory: Array.isArray(current.inventory) ? current.inventory : [],
            lootAcquired: Array.isArray(current.session?.lootAcquired) ? current.session.lootAcquired : [],
            equipment: Array.isArray(current.equipment) ? current.equipment : [],
            log: Array.isArray(current.log) ? current.log : [],
            encounterRewards: rewards
        }
    };
}

function finishBattleIfResolved() {
    if (encounterFinalizationInProgress) return false;
    flushPendingEnemyRewards();
    if (BATTLE_AUTHORITY.getState().phase !== "active") return false;
    if (enemyDeathProcessingCount > 0 || pendingEnemyRewardTransactions.length > 0) return false;

    const player = BATTLE_AUTHORITY.getParticipant("player");
    const outcome = !player || player.vitals?.hp <= 0
        ? "defeat"
        : getLivingEnemies().length === 0
            ? "victory"
            : getLivingParty().length === 0
                ? "defeat"
                : null;
    if (!outcome) return false;

    // Only one terminal path may run, even when damage, reward-drain, and
    // participant-removal callbacks converge on the same encounter result.
    encounterFinalizationInProgress = true;
    try {
        resolveCharmDurabilityForBattle();
        activateUnstableTalismanExpiry();
        removeEncounterTemporaryCompanions();
        const reason = outcome === "victory"
            ? "No hostile Yōma remain."
            : !player || player.vitals?.hp <= 0
                ? "The Player was defeated."
                : "The party was defeated.";
        const results = buildBattleResultsRecord(outcome, reason);
        BATTLE_AUTHORITY.finishBattle({
            outcome,
            reason,
            metadata: { results }
        });
        logCombat(outcome === "victory"
            ? "VICTORY — no hostile Yōma remain."
            : "DEFEAT — the party has fallen.");
        return true;
    } finally {
        encounterFinalizationInProgress = false;
    }
}

function getActionTargetId(action) {
    const targetId = action?.parameters?.targetId;
    if (typeof targetId === "string") return targetId;
    const target = action?.targets?.[0];
    if (typeof target === "string") return target;
    if (target && typeof target.id === "string") return target.id;
    return getLivingEnemies()[0]?.id || null;
}

function getExplicitActionTargetId(action) {
    const targetId = action?.parameters?.targetId;
    if (typeof targetId === "string" && targetId.trim()) return targetId;
    const target = action?.targets?.[0];
    if (typeof target === "string" && target.trim()) return target;
    if (target && typeof target.id === "string" && target.id.trim()) return target.id;
    return null;
}

function getDosaBalance() {
    const balance = GAME_STATE_AUTHORITY.getPlayerState().dosaBalance || {};
    return {
        light: Math.min(5, Math.max(0, Number(balance.light) || 0)),
        dark: Math.min(5, Math.max(0, Number(balance.dark) || 0)),
        capTurns: Math.max(0, Number(balance.capTurns) || 0),
        capSide: ["light", "dark"].includes(balance.capSide) ? balance.capSide : null
    };
}

function updateDosaBalance(patch = {}) {
    const current = getDosaBalance();
    const next = {
        light: Math.min(5, Math.max(0, Number(patch.light ?? current.light) || 0)),
        dark: Math.min(5, Math.max(0, Number(patch.dark ?? current.dark) || 0)),
        capTurns: Math.max(0, Number(patch.capTurns ?? current.capTurns) || 0),
        capSide: patch.capSide === "light" || patch.capSide === "dark" ? patch.capSide
            : patch.capSide === null ? null : current.capSide
    };
    const cappedSide = next.light >= 5 ? "light" : next.dark >= 5 ? "dark" : null;
    if (!cappedSide || (next.capSide && next.capSide !== cappedSide)) next.capTurns = 0;
    next.capSide = cappedSide;
    GAME_STATE_AUTHORITY.updatePlayer({ dosaBalance: next });
    return next;
}

function gainDosaBalance(side, amount = 1) {
    if (side !== "light" && side !== "dark") throw new Error("Dosa balance gain must be Light or Dark.");
    const gain = Math.max(0, Number(amount) || 0);
    const current = getDosaBalance();
    const opposingSide = side === "light" ? "dark" : "light";
    return updateDosaBalance({
        [side]: current[side] + gain,
        [opposingSide]: Math.max(0, current[opposingSide] - gain)
    });
}

function resolveDosaBalanceCapAtPlayerTurnStart() {
    if (String(GAME_STATE_AUTHORITY.getPlayerState()?.class || "").toLowerCase() !== "dosa") return false;
    const balance = getDosaBalance();
    const cappedSide = balance.light >= 5 ? "light" : balance.dark >= 5 ? "dark" : null;
    if (!cappedSide) {
        if (balance.capTurns || balance.capSide) updateDosaBalance({ capTurns: 0, capSide: null });
        return false;
    }
    if (balance.capSide !== cappedSide) {
        updateDosaBalance({ capTurns: 1, capSide: cappedSide });
        return false;
    }
    if (balance.capTurns < 2) {
        updateDosaBalance({ capTurns: balance.capTurns + 1, capSide: cappedSide });
        return false;
    }
    updateDosaBalance({ light: 0, dark: 0, capTurns: 0, capSide: null });
    const damage = applyCombatDamage("player", 1);
    logCombat("Dosa's " + cappedSide.toUpperCase() + " balance remained at its limit for two turns. The backlash dealt " + damage.damage + " damage; Light and Dark reset to 0.");
    finishBattleIfResolved();
    return true;
}

function isDosaLightDominant() {
    const balance = getDosaBalance();
    return balance.light > balance.dark;
}

function isDosaDarkDominant() {
    const balance = getDosaBalance();
    return balance.dark > balance.light;
}

function syncDosaPlayerBattleVitals() {
    const player = GAME_STATE_AUTHORITY.getPlayerState();
    const participant = BATTLE_AUTHORITY.getParticipant("player");
    if (participant) BATTLE_AUTHORITY.updateParticipant("player", {
        vitals: { ...participant.vitals, hp: player.hp, maxHp: player.maxHp, mp: player.mp, maxMp: player.maxMp }
    });
}

function getDosaCommandState() {
    const player = BATTLE_AUTHORITY.getParticipant("player");
    return (player?.conditions || []).find(condition => condition.type === "dosa_command_state") || null;
}

function updateDosaCommandState(patch = {}) {
    const player = BATTLE_AUTHORITY.getParticipant("player");
    if (!player) throw new Error("Dosa command state is unavailable outside battle.");
    const current = getDosaCommandState();
    if (!current) throw new Error("Dosa command charges were not initialized for this battle.");
    const next = { ...current, ...patch };
    BATTLE_AUTHORITY.updateParticipant("player", {
        conditions: [
            ...(player.conditions || []).filter(condition => condition.type !== "dosa_command_state"),
            next
        ]
    });
    return next;
}

function resolveDogGreatHuntAtPlayerTurnStart() {
    const player = BATTLE_AUTHORITY.getParticipant("player");
    if (!player || String(GAME_STATE_AUTHORITY.getPlayerState()?.class || "").toLowerCase() !== "dosa") return 0;
    const pending = (player.conditions || []).filter(condition => condition.type === "dog_great_hunt_pending");
    if (!pending.length) return 0;
    const commandState = getDosaCommandState();
    if (!commandState) return 0;
    const mirrorFinds = pending.filter(condition => condition.reward === "mirror").length;
    const lanternFinds = pending.filter(condition => condition.reward === "lantern").length;
    updateDosaCommandState({
        mirrorCharges: Math.max(0, Number(commandState.mirrorCharges) || 0) + mirrorFinds,
        lanternCharges: Math.max(0, Number(commandState.lanternCharges) || 0) + lanternFinds
    });
    const latestPlayer = BATTLE_AUTHORITY.getParticipant("player");
    BATTLE_AUTHORITY.updateParticipant("player", {
        conditions: (latestPlayer?.conditions || []).filter(condition => condition.type !== "dog_great_hunt_pending")
    });
    if (mirrorFinds) logCombat("Great Hunt: found " + mirrorFinds + " Mirror charge" + (mirrorFinds === 1 ? "" : "s") + ".");
    if (lanternFinds) logCombat("Great Hunt: found " + lanternFinds + " Lantern charge" + (lanternFinds === 1 ? "" : "s") + ".");
    return pending.length;
}

async function executeLantern(action) {
    const commandState = getDosaCommandState();
    if (!commandState) throw new Error("Lantern charges are only available in a Dosa battle.");
    if (Number(commandState.lanternCharges) <= 0) throw new Error("No Lantern charges remain for this battle.");
    const targetId = getActionTargetId(action);
    const target = targetId && BATTLE_AUTHORITY.getParticipant(targetId);
    if (!target || target.side !== "enemy" || target.vitals?.hp <= 0) {
        throw new Error("Lantern requires a living enemy target.");
    }

    updateDosaCommandState({ lanternCharges: Number(commandState.lanternCharges) - 1 });
    gainDosaBalance("dark", 1);
    const initialDamage = applyCombatDamage(targetId, 1, null, true, false, "might");
    const latestTarget = BATTLE_AUTHORITY.getParticipant(targetId);
    if (latestTarget && latestTarget.vitals?.hp > 0) {
        BATTLE_AUTHORITY.updateParticipant(targetId, {
            conditions: [
                ...(latestTarget.conditions || []).filter(condition =>
                    !(condition.type === "dosa_lantern_burn" && condition.sourceId === "player")
                ),
                { type: "dosa_lantern_burn", sourceId: "player", remainingTurns: 3 }
            ]
        });
    }
    logCombat("Dosa used Lantern on " + target.name + ": 1 immediate damage; Burn persists for 3 turns and scales with Dog's missing HP.");
    return {
        outcome: "success",
        turnConsumed: true,
        effects: [
            { type: "damage", targetId, amount: initialDamage.damage },
            { type: "dosa_lantern_burn", targetId, durationTurns: 3, baseDamagePerTurn: 1, dogMissingHpBonus: 1 }
        ],
        resourceChanges: [{ resource: "lantern_charges", amount: -1 }]
    };
}

async function executeMirror() {
    const commandState = getDosaCommandState();
    if (!commandState) throw new Error("Mirror charges are only available in a Dosa battle.");
    if (Number(commandState.mirrorCharges) <= 0) throw new Error("No Mirror charges remain for this battle.");
    if (commandState.mirrorArmed === true) throw new Error("Mirror is already prepared for the next incoming hit.");
    const remainingCharges = Number(commandState.mirrorCharges) - 1;
    const multiplier = Math.max(1, Number(commandState.reflectMultiplier) || 1);
    updateDosaCommandState({
        mirrorCharges: remainingCharges,
        mirrorArmed: true,
        armedReflectMultiplier: multiplier,
        ...(remainingCharges <= 0 ? { reflectMultiplier: 1, successfulDogHits: 0 } : {})
    });
    gainDosaBalance("light", 1);
    logCombat("Dosa prepared Mirror: the next incoming hit against Dosa or Dog is halved and the other half is reflected at x" + multiplier + ".");
    return {
        outcome: "success",
        turnConsumed: true,
        effects: [{ type: "dosa_mirror", target: "party", nextIncomingHit: true, damageReduction: 0.5, reflectMultiplier: multiplier }],
        resourceChanges: [{ resource: "mirror_charges", amount: -1 }]
    };
}

async function executeHoundDisciplineSkill(action) {
    const classId = String(GAME_STATE_AUTHORITY.getPlayerState().class || "").toLowerCase();
    const skillId = String(action?.actionId || "").toLowerCase();
    if (classId !== "hunter") throw new Error("Hound abilities are only available to the Hunter.");
    if (!["eat", "roar", "swipe"].includes(skillId)) {
        throw new Error("This action does not belong to Hound.");
    }

    const hound = getHoundState();
    if (skillId === "eat" && !hound.humanForm) {
        throw new Error("Eat is available only in human form.");
    }
    if (["roar", "swipe"].includes(skillId) && hound.humanForm) {
        throw new Error("Roar and Swipe are available only in wolf form.");
    }

    const targetId = getActionTargetId(action);
    const target = targetId ? BATTLE_AUTHORITY.getParticipant(targetId) : null;

    if (skillId === "eat") {
        if (!target || target.side !== "enemy" || target.vitals?.hp <= 0) {
            throw new Error("Eat requires a living enemy target.");
        }
        const success = Math.random() < HIGH_CHANCE;
        if (success) {
            const damage = applyCombatDamage(target.id, 1, "hound");
            const hpRestored = Math.min(3, hound.maxHp - hound.hp);
            const mpRestored = Math.min(1, hound.maxMp - hound.mp);
            updateHound({ hp: hound.hp + hpRestored, mp: hound.mp + mpRestored });
            logCombat("Hound used Eat on " + target.name + ": " + damage.damage + " damage; +" + hpRestored + " HP and +" + mpRestored + " MP.");
            return {
                outcome: "success",
                turnConsumed: true,
                effects: [{ type: "damage_and_leech", targetId, damage: damage.damage, hpRestored, mpRestored }],
                resourceChanges: [{ resource: "hound_hp", amount: hpRestored }, { resource: "hound_mp", amount: mpRestored }]
            };
        }
        logCombat("Hound attempted to Eat " + target.name + ", but the high-chance roll failed.");
        return { outcome: "failed", turnConsumed: true, effects: [], resourceChanges: [] };
    }

    if (skillId === "roar") {
        if (hound.hp <= 1) throw new Error("Roar requires at least 2 Hound HP.");
        updateHound({ hp: hound.hp - 1 });
        const success = Math.random() < 0.20;
        if (success) {
            for (const enemy of getLivingEnemies()) {
                const latest = BATTLE_AUTHORITY.getParticipant(enemy.id);
                BATTLE_AUTHORITY.updateParticipant(enemy.id, {
                    conditions: [...(latest.conditions || []).filter(condition => condition.type !== "roar_stagger"),
                        { type: "roar_stagger", sourceId: "hound", remainingTurns: 1 }]
                });
            }
        }
        logCombat(success ? "Hound used Roar. All enemies lost their next action." : "Hound used Roar, but the 20% chance failed.");
        return {
            outcome: success ? "success" : "failed",
            turnConsumed: true,
            effects: success ? [{ type: "stagger", targets: getLivingEnemies().map(enemy => enemy.id), durationTurns: 1 }] : [],
            resourceChanges: [{ resource: "hound_hp", amount: -1 }]
        };
    }

    if (skillId === "swipe") {
        if (hound.hp <= 1) throw new Error("Swipe requires at least 2 Hound HP.");
        updateHound({ hp: hound.hp - 1 });
        const hits = [];
        for (const enemy of getLivingEnemies()) {
            const result = applyCombatDamage(enemy.id, 1, "hound", true);
            hits.push({ type: "damage", targetId: enemy.id, amount: result.damage });
        }
        logCombat("Hound used Swipe against all enemies.");
        return { outcome: "success", turnConsumed: true, effects: hits, resourceChanges: [{ resource: "hound_hp", amount: -1 }] };
    }
}

function getHunterHideCount(inventory = GAME_STATE_AUTHORITY.getInventory()) {
    return (Array.isArray(inventory) ? inventory : []).reduce((count, item) => {
        const category = String(item?.category || item?.type || item?.itemType || "").toUpperCase();
        if (category !== "HIDE") return count;
        return count + Math.max(1, Math.floor(Number(item.quantity) || 1));
    }, 0);
}

async function executeHunterPoach(action) {
    const classId = String(action?.source?.id || "").toLowerCase();
    if (classId !== "hunter") throw new Error("Poach is only available to the Hunter.");
    const player = GAME_STATE_AUTHORITY.getPlayerState();
    const participant = BATTLE_AUTHORITY.getParticipant("player");
    if (!participant || participant.vitals?.hp <= 0) throw new Error("Hunter cannot Poach while defeated.");
    const targetId = getActionTargetId(action);
    const target = targetId && BATTLE_AUTHORITY.getParticipant(targetId);
    if (!target || target.side !== "enemy" || target.vitals?.hp <= 0) {
        throw new Error("Poach requires a living enemy target.");
    }
    const inventory = GAME_STATE_AUTHORITY.getInventory();
    if (getHunterHideCount(inventory) >= 9) {
        throw new Error("Hunter's Hide Collection is full (9/9). Sell a Hide to the Merchant before using Poach again.");
    }
    if (player.mp < 1) throw new Error("Poach requires 1 Hunter MP.");

    const nextMp = player.mp - 1;
    GAME_STATE_AUTHORITY.updatePlayer({ mp: nextMp });
    BATTLE_AUTHORITY.updateParticipant("player", {
        vitals: { ...participant.vitals, mp: nextMp }
    });

    const definition = getYomaDefinition(target.metadata?.yomaId);
    const combatCategory = String(definition?.combatCategory || target.metadata?.combatCategory || "").toLowerCase();
    const immuneTarget = combatCategory === "boss" || combatCategory === "stalker";
    const killSuccess = !immuneTarget && Math.random() < 0.40;

    if (!killSuccess) {
        hunterPoachSkipNextPlayerTurn = true;
        logCombat(immuneTarget
            ? "Poach cannot instantly kill Bosses or Stalkers. Hunter failed to Poach; the next Player turn will be forfeited."
            : "Hunter failed to Poach " + target.name + ". The next Player turn will be forfeited.");
        return {
            outcome: "failed",
            turnConsumed: true,
            effects: [{ type: "poach", targetId, killSuccess: false, immuneTarget, hideFound: false, tarotFound: false }],
            resourceChanges: [{ resource: "mp", amount: -1 }]
        };
    }

    BATTLE_AUTHORITY.updateParticipant(targetId, {
        vitals: { ...target.vitals, hp: 0 }
    });
    logCombat("Poach instantly killed " + target.name + ".");
    recordEnemyDefeat(targetId);

    const rawSize = definition?.size || target.metadata?.yomaSize || target.metadata?.size;
    const normalizedSize = ["Small", "Medium", "Large", "X-Large"].find(size =>
        size.toLowerCase() === String(rawSize || "").toLowerCase()
    ) || "Medium";
    const hideFound = Math.random() < 0.40;
    if (hideFound) {
        inventory.push({
            category: "HIDE",
            type: "HIDE",
            itemType: "HIDE",
            name: "Hide",
            quantity: 1,
            size: normalizedSize,
            sourceYomaId: target.metadata?.yomaId || target.id,
            sourceYomaName: target.name,
            sellValue: 10
        });
        GAME_STATE_AUTHORITY.replaceCollection("inventory", inventory);
        logCombat("Hunter collected a " + normalizedSize + " Hide. Each Hide sells to the Merchant for 10 Gold.");
    }

    const tarotSkills = (Array.isArray(target.abilities) ? target.abilities : [])
        .map(entry => typeof entry === "string" ? entry : entry?.id)
        .filter(entry => typeof entry === "string" && entry.trim());
    const fallbackSkills = Array.isArray(definition?.skills) ? definition.skills : [];
    const availableSkills = tarotSkills.length ? tarotSkills : fallbackSkills;
    let tarotFound = false;
    if (availableSkills.length > 0 && Math.random() < 0.20) {
        const skill = availableSkills[Math.floor(Math.random() * availableSkills.length)];
        GAME_STATE_AUTHORITY.addCollectionItem("inventory", {
            category: "TAROT",
            type: "TAROT",
            itemType: "TAROT",
            name: "Tarot",
            skill,
            sourceYomaId: target.metadata?.yomaId || target.id,
            sourceYomaName: target.name
        });
        tarotFound = true;
        logCombat("Hunter also poached a Tarot from " + target.name + " carrying " + skill + ".");
    }

    return {
        outcome: "success",
        turnConsumed: true,
        effects: [{ type: "poach", targetId, killSuccess: true, immuneTarget: false, hideFound, tarotFound, targetDefeated: true, hideSize: normalizedSize }],
        resourceChanges: [{ resource: "mp", amount: -1 }]
    };
}

async function executeHunterHuntSkill(action) {
    const classId = String(action?.source?.id || "").toLowerCase();
    const skillId = String(action?.actionId || "").toLowerCase();
    if (classId !== "hunter") throw new Error("Hunt discipline actions are only available to the Hunter.");

    const player = GAME_STATE_AUTHORITY.getPlayerState();
    const participant = BATTLE_AUTHORITY.getParticipant("player");
    const hound = getHoundState();
    if (!participant || participant.vitals?.hp <= 0) throw new Error("Hunter cannot use Hunt while defeated.");

    function spendHunterMp(cost) {
        if (player.mp < cost) throw new Error(skillId.toUpperCase() + " requires " + cost + " Hunter MP.");
        const nextMp = player.mp - cost;
        GAME_STATE_AUTHORITY.updatePlayer({ mp: nextMp });
        const latestPlayer = BATTLE_AUTHORITY.getParticipant("player");
        if (latestPlayer) {
            BATTLE_AUTHORITY.updateParticipant("player", {
                vitals: { ...latestPlayer.vitals, mp: nextMp }
            });
        }
        return nextMp;
    }

    if (skillId === "bodyguard") {
        if (hound.hp <= 0) throw new Error("Hound cannot intercept damage while at 0 HP.");
        if ((participant.conditions || []).some(condition => condition.type === "hound_bodyguard")) {
            throw new Error("Hound is already guarding Hunter.");
        }
        spendHunterMp(2);
        const latestPlayer = BATTLE_AUTHORITY.getParticipant("player");
        BATTLE_AUTHORITY.updateParticipant("player", {
            conditions: [...(latestPlayer?.conditions || []), { type: "hound_bodyguard", sourceId: "hunter" }]
        });
        logCombat("Hunter used Bodyguard. Hound will take the next blow intended for Hunter.");
        return {
            outcome: "success",
            turnConsumed: true,
            effects: [{ type: "damage_interception", targetId: "player", protectorId: "hound", nextHit: true }],
            resourceChanges: [{ resource: "mp", amount: -2 }]
        };
    }

    if (skillId === "assault") {
        const targetId = getActionTargetId(action);
        const target = targetId && BATTLE_AUTHORITY.getParticipant(targetId);
        if (!target || target.side !== "enemy" || target.vitals?.hp <= 0) {
            throw new Error("Assault requires a living enemy target.");
        }
        spendHunterMp(1);
        const marked = (target.conditions || []).some(condition => condition.type === "mark");
        const damage = applyCombatDamage(target.id, marked ? 3 : 2, "player", false, false, "soul");
        logCombat("Hunter used Assault on " + target.name + ": " + damage.damage + " damage.");
        return {
            outcome: "success",
            turnConsumed: true,
            effects: [{ type: "damage", targetId, amount: damage.damage }],
            resourceChanges: [{ resource: "mp", amount: -1 }]
        };
    }

    throw new Error("Unknown Hunt discipline action.");
}

async function executePlayerAbility(action) {
    const skillId = String(action?.actionId || "").toLowerCase();
    const player = BATTLE_AUTHORITY.getParticipant("player");
    const classId = String(GAME_STATE_AUTHORITY.getPlayerState()?.class || "").toLowerCase();
    if (skillId === "pummel") {
        if (classId !== "brawler") throw new Error("Pummel is only available to the Brawler.");
        if (!player || player.vitals?.hp <= 0) throw new Error("A defeated Brawler cannot use Pummel.");
        const targetId = getActionTargetId(action);
        const target = targetId && BATTLE_AUTHORITY.getParticipant(targetId);
        if (!target || target.side !== "enemy" || target.vitals?.hp <= 0) {
            throw new Error("Pummel requires a living enemy target.");
        }
        const stanceCondition = (player.conditions || []).find(condition => condition.type === "brawler_stance");
        const stance = stanceCondition?.stance || "neutral";
        const playerState = GAME_STATE_AUTHORITY.getPlayerState();
        let resourceChange = [];
        if (stance === "neutral") {
            if (Number(playerState.mp) < 1) throw new Error("Pummel requires 1 MP in Neutral stance.");
            GAME_STATE_AUTHORITY.updatePlayer({ mp: playerState.mp - 1 });
            const latestPlayer = BATTLE_AUTHORITY.getParticipant("player");
            if (latestPlayer) BATTLE_AUTHORITY.updateParticipant("player", {
                vitals: { ...latestPlayer.vitals, mp: playerState.mp - 1 }
            });
            resourceChange = [{ resource: "mp", amount: -1 }];
        } else if (stance === "guard") {
            const charges = Math.max(0, Number(stanceCondition?.cumulativeDamage) || 0);
            if (charges < 1) throw new Error("Pummel requires 1 Counter charge in Guard stance.");
            const latestPlayer = BATTLE_AUTHORITY.getParticipant("player");
            const conditions = (latestPlayer?.conditions || []).map(condition =>
                condition.type === "brawler_stance"
                    ? { ...condition, cumulativeDamage: Math.max(0, charges - 1) }
                    : condition
            );
            BATTLE_AUTHORITY.updateParticipant("player", { conditions });
        }
        const malice = stance === "guard" ? (player.conditions || []).find(condition => condition.type === "brawler_malice") : null;
        const maliceStacks = Math.max(0, Number(malice?.stacks) || 0);
        const rolledDamage = Math.floor(Math.random() * 4);
        if (rolledDamage === 0) {
            const latestPlayer = BATTLE_AUTHORITY.getParticipant("player");
            const hp = Math.max(0, Number(latestPlayer?.vitals?.hp) - 1);
            const gamePlayer = GAME_STATE_AUTHORITY.getPlayerState();
            GAME_STATE_AUTHORITY.updatePlayer({ hp });
            if (latestPlayer) BATTLE_AUTHORITY.updateParticipant("player", {
                vitals: { ...latestPlayer.vitals, hp }
            });
            logCombat("Brawler's Pummel missed and recoil dealt 1 damage.");
            return {
                outcome: "failed", turnConsumed: true,
                effects: [{ type: "pummel_miss", targetId, rolledDamage, recoilDamage: 1 }],
                resourceChanges: [...resourceChange, { resource: "hp", amount: -Math.min(1, Number(gamePlayer.hp) || 0) }]
            };
        }
        const hit = applyCombatDamage(targetId, rolledDamage + (stance === "guard" ? maliceStacks : 0), "player", false, false, "soul");
        let pummelStanceEffect = null;
        if (stance === "neutral" && rolledDamage > 0 && Math.random() < MEDIUM_CHANCE) {
            const latestTarget = BATTLE_AUTHORITY.getParticipant(targetId);
            if (latestTarget && latestTarget.vitals?.hp > 0) {
                const previous = (latestTarget.conditions || []).find(condition => condition.type === "brawler_concussed");
                const stacks = Math.min(3, Math.max(0, Number(previous?.stacks) || 0) + 1);
                const conditions = (latestTarget.conditions || []).filter(condition => condition.type !== "brawler_concussed");
                if (stacks < 3) conditions.push({ type: "brawler_concussed", sourceId: "player", stacks });
                BATTLE_AUTHORITY.updateParticipant(targetId, { conditions });
                pummelStanceEffect = { type: "concussed", stacks, ended: stacks >= 3 };
                logCombat(stacks >= 3 ? target.name + " reached the third Concussed stack; the effect ended and its counter reset." : target.name + " was Concussed (" + stacks + "/3).");
            }
        } else if (stance === "guard" && rolledDamage > 0) {
            const latestPlayer = BATTLE_AUTHORITY.getParticipant("player");
            if (latestPlayer) {
                const conditions = (latestPlayer.conditions || []).filter(condition => condition.type !== "brawler_malice");
                conditions.push({ type: "brawler_malice", sourceId: "player", stacks: maliceStacks });
                BATTLE_AUTHORITY.updateParticipant("player", { conditions });
                pummelStanceEffect = { type: "malice", stacks: maliceStacks };
            }
        } else if (stance === "killer" && rolledDamage > 0 && Math.random() < LOW_CHANCE) {
            const latestPlayer = BATTLE_AUTHORITY.getParticipant("player");
            if (latestPlayer) {
                BATTLE_AUTHORITY.updateParticipant("player", {
                    conditions: [...(latestPlayer.conditions || []).filter(condition => condition.type !== "brawler_controlled_breathing"),
                        { type: "brawler_controlled_breathing", sourceId: "player" }]
                });
                pummelStanceEffect = { type: "controlled_breathing", chance: LOW_CHANCE };
                logCombat("Controlled Breathing prepared: the next Skill costs 0 MP; a missed hit also clears its cooldown.");
            }
        }
        let bonusActionGranted = false;
        if (stance === "killer") {
            const latestPlayer = BATTLE_AUTHORITY.getParticipant("player");
            if (latestPlayer) {
                const conditions = (latestPlayer.conditions || []).filter(condition => condition.type !== "brawler_stance");
                conditions.push({ type: "brawler_stance", sourceId: "player", stance: "neutral" });
                conditions.push({ type: "brawler_neutral_initialized", sourceId: "player" });
                BATTLE_AUTHORITY.updateParticipant("player", { conditions });
            }
        }
        if (Math.random() < LOW_CHANCE) bonusActionGranted = TURN_AUTHORITY.grantPlayerBonusAction();
        logCombat("Brawler used Pummel on " + target.name + ": " + hit.damage +
            " damage. " + (stance === "killer" ? "Killer stance returned to Neutral. " : "") +
            (bonusActionGranted ? "A bonus Player action was granted." : "No bonus action."));
        return {
            outcome: "success", turnConsumed: true,
            effects: [{ type: "pummel_hit", targetId, rolledDamage, damage: hit.damage, bonusActionChance: LOW_CHANCE, bonusActionGranted, stanceChanged: stance === "killer" }, ...(pummelStanceEffect ? [pummelStanceEffect] : [])],
            resourceChanges: resourceChange
        };
    }
    if (skillId === "take_cover") {
        if (classId !== "gambler") throw new Error("Take Cover is only available to the Gambler.");
        if (!player || player.vitals?.hp <= 0) throw new Error("A defeated Gambler cannot use Take Cover.");
        const round = TURN_AUTHORITY.getState().round;
        if (round < (abilityCooldowns.get("take_cover") || 0)) throw new Error("Take Cover is on cooldown.");
        if ((player.conditions || []).some(condition => condition.type === "gambler_take_cover")) {
            throw new Error("Take Cover is already active and waiting for the next incoming damage instance.");
        }
        BATTLE_AUTHORITY.updateParticipant("player", {
            conditions: [...(player.conditions || []), {
                type: "gambler_take_cover",
                sourceId: "player",
                chance: MEDIUM_CHANCE
            }]
        });
        abilityCooldowns.set("take_cover", round + 2);
        logCombat("Gambler used Take Cover. The next incoming damage instance has a Medium Chance to be evaded.");
        return {
            outcome: "success",
            turnConsumed: true,
            effects: [{ type: "take_cover", targetId: "player", chance: MEDIUM_CHANCE, nextDamageInstance: true }],
            resourceChanges: []
        };
    }
    if (skillId !== "guard") throw new Error(`Unknown Player ability "${skillId || "unknown"}".`);

    if (classId === "gambler") throw new Error("The Gambler uses Take Cover instead of the shared Guard action.");
    if (!player || player.vitals.hp <= 0) throw new Error("Player cannot use Guard while defeated.");
    const conditions = Array.isArray(player.conditions) ? player.conditions : [];
    BATTLE_AUTHORITY.updateParticipant("player", {
        conditions: [
            ...conditions.filter(condition => condition.type !== "guard"),
            { type: "guard", sourceId: "player", remainingTurns: 1, maxIncomingDamage: 1 }
        ]
    });
    logCombat("Player used Guard: incoming damage is capped at 1 per hit for the next enemy turn.");
    return {
        outcome: "success",
        turnConsumed: true,
        effects: [{ type: "guard", targetId: "player", duration: 1, maxIncomingDamage: 1 }],
        resourceChanges: []
    };
}

function getMercenaryBulletArtsState() {
    const player = BATTLE_AUTHORITY.getParticipant("player");
    const condition = (player?.conditions || []).find(entry => entry.type === "mercenary_bullet_arts");
    return {
        count: Math.max(0, Math.min(4, Number(condition?.count) || 0)),
        lastElement: ["fire", "ice"].includes(condition?.lastElement) ? condition.lastElement : "neutral",
        streakElement: ["fire", "ice"].includes(condition?.streakElement) ? condition.streakElement : "neutral",
        streakCount: Math.max(0, Math.min(4, Number(condition?.streakCount) || 0))
    };
}

function setMercenaryBulletArtsState(nextState) {
    const player = BATTLE_AUTHORITY.getParticipant("player");
    if (!player) throw new Error("Mercenary Bullet Arts requires an active Player combatant.");
    const count = Math.max(0, Math.min(4, Math.floor(Number(nextState?.count) || 0)));
    const lastElement = ["fire", "ice"].includes(nextState?.lastElement) ? nextState.lastElement : "neutral";
    const streakElement = ["fire", "ice"].includes(nextState?.streakElement) ? nextState.streakElement : "neutral";
    const streakCount = Math.max(0, Math.min(4, Math.floor(Number(nextState?.streakCount) || 0)));
    const conditions = (player.conditions || []).filter(condition =>
        condition.type !== "mercenary_bullet_arts" &&
        !(count === 0 && condition.type === "adrenaline" && condition.whileBulletsRemain === true)
    );
    const adrenalineEnded = count === 0 && (player.conditions || []).some(condition => condition.type === "adrenaline");
    BATTLE_AUTHORITY.updateParticipant("player", {
        conditions: [
            ...conditions,
            { type: "mercenary_bullet_arts", sourceId: "player", count, lastElement, streakElement, streakCount }
        ]
    });
    if (adrenalineEnded) logCombat("Adrenaline ended: the Bullet Arts magazine is empty.");
    return { count, lastElement, streakElement, streakCount };
}

function getMercenarySedativeTarget() {
    return getLivingEnemies().find(enemy => {
        const definition = getYomaDefinition(enemy.metadata?.yomaId);
        const category = String(definition?.combatCategory || enemy.metadata?.combatCategory || "").toLowerCase();
        return category !== "boss" && category !== "stalker";
    }) || null;
}

function canUseHunterShotCorrection() {
    if (String(GAME_STATE_AUTHORITY.getPlayerState().class || "").toLowerCase() !== "hunter" || hunterShotCorrection) return false;
    const markedTarget = getLivingEnemies().find(enemy =>
        (enemy.conditions || []).some(condition => condition.type === "mark" && Number(condition.remainingTurns) > 0)
    );
    const hound = BATTLE_AUTHORITY.getParticipant("hound");
    return !!markedTarget && !!hound && (Number(hound.vitals?.hp) > 0 || getHoundState().humanForm === true);
}

async function resolveHunterShotCorrectionAtHoundTurn() {
    const queued = hunterShotCorrection;
    if (!queued) return false;
    hunterShotCorrection = null;
    const target = BATTLE_AUTHORITY.getParticipant(queued.targetId);
    const mark = (target?.conditions || []).find(condition => condition.type === "mark" && Number(condition.remainingTurns) > 0);
    if (!target || target.side !== "enemy" || target.vitals?.hp <= 0 || !mark) {
        logCombat("Shot Correction could not fire: its marked target is no longer available.");
        return false;
    }
    // Base Shoot (1) + Mark's Companion bonus (1) + Shot Correction bonus (1).
    const result = applyCombatDamage(target.id, 3, "player", false, false, "might");
    logCombat("Hunter's Shot Correction fired at the start of Hound's turn: " + result.damage + " damage to " + target.name + ".");
    flushPendingEnemyRewards();
    return true;
}

async function executePlayerClassAbility(action) {
    const classId = String(action?.source?.id || "").toLowerCase();
    const skillId = String(action?.actionId || "").toLowerCase();
    if (["eat", "roar", "swipe"].includes(skillId)) {
        throw new Error("Hound form abilities are available during Hound's Companion turn.");
    }
    const activePlayer = BATTLE_AUTHORITY.getParticipant("player");
    if ((activePlayer?.conditions || []).some(condition => condition.type === "chamber_fool_seal" && Number(condition.remainingTurns) > 0)) {
        logCombat("The Fool sealed the Player's abilities. The attempted action was lost.");
        return { outcome: "failed", turnConsumed: true, effects: [{ type: "abilities_sealed" }], resourceChanges: [] };
    }
    if (skillId === "poach") return executeHunterPoach(action);
    if (skillId === "shot_correction") {
        if (classId !== "hunter") throw new Error("Shot Correction is only available to the Hunter.");
        if (hunterShotCorrection) throw new Error("Shot Correction is already waiting for Hound's turn.");
        const targetId = getActionTargetId(action);
        const target = targetId && BATTLE_AUTHORITY.getParticipant(targetId);
        const mark = (target?.conditions || []).find(condition => condition.type === "mark" && Number(condition.remainingTurns) > 0);
        const hound = BATTLE_AUTHORITY.getParticipant("hound");
        if (!target || target.side !== "enemy" || target.vitals?.hp <= 0 || !mark) {
            throw new Error("Shot Correction requires a living enemy currently affected by Mark.");
        }
        if (!hound || (Number(hound.vitals?.hp) <= 0 && getHoundState().humanForm !== true)) {
            throw new Error("Shot Correction requires Hound to be present for the delayed shot.");
        }
        hunterShotCorrection = { targetId };
        logCombat("Hunter concentrated on " + target.name + ". Shot Correction will fire at the start of Hound's turn.");
        return { outcome: "success", turnConsumed: true, effects: [{ type: "shot_correction_queued", targetId, trigger: "hound_turn_start", damageBonus: 1, companionBonus: 1 }], resourceChanges: [] };
    }
    if (["bodyguard", "assault"].includes(skillId)) return executeHunterHuntSkill(action);

    if (skillId === "craft_bullet") {
        if (classId !== "mercenary") throw new Error("Craft Bullet is only available to the Mercenary.");
        const player = BATTLE_AUTHORITY.getParticipant("player");
        const lockout = (player?.conditions || []).find(condition =>
            condition.type === "mercenary_craft_lockout" && Number(condition.remainingTurns) > 0
        );
        if (lockout) throw new Error("Craft Bullet is unavailable for " + lockout.remainingTurns + " more turns after firing a grenade.");
        const state = getMercenaryBulletArtsState();
        if (state.count >= 4) throw new Error("Bullet Arts is already at maximum capacity.");
        const crafted = Math.random() < 0.40 ? 2 : 1;
        const added = Math.min(crafted, 4 - state.count);
        setMercenaryBulletArtsState({ ...state, count: state.count + added });
        logCombat("Mercenary crafted " + added + " Bullet Arts round" + (added === 1 ? "" : "s") + ".");
        return { outcome: "success", turnConsumed: true, effects: [{ type: "craft_bullet", amount: added, capacity: 4 }], resourceChanges: [] };
    }

    if (skillId === "fire_shot" || skillId === "ice_shot") {
        if (classId !== "mercenary") throw new Error("Elemental shots are only available to the Mercenary.");
        const state = getMercenaryBulletArtsState();
        if (state.count < 1) throw new Error("Bullet Arts has no remaining bullets.");
        const targetId = getActionTargetId(action);
        const target = targetId && BATTLE_AUTHORITY.getParticipant(targetId);
        if (!target || target.side !== "enemy" || target.vitals?.hp <= 0) throw new Error("Elemental Shot requires a living enemy target.");
        const fire = skillId === "fire_shot";
        const damage = applyCombatDamage(targetId, fire ? 2 : 1, "player", false, false, "might");
        const latestTarget = BATTLE_AUTHORITY.getParticipant(targetId);
        const effects = [{ type: "damage", targetId, amount: damage.damage, element: fire ? "fire" : "ice" }];
        if (latestTarget && latestTarget.vitals?.hp > 0 && fire && Math.random() < HIGH_CHANCE) {
            BATTLE_AUTHORITY.updateParticipant(targetId, {
                conditions: [...(latestTarget.conditions || []).filter(condition => condition.type !== "burn"), { type: "burn", sourceId: "player", damagePerTurn: 1, remainingTurns: 2, damageType: "fire" }]
            });
            effects.push({ type: "burn", targetId, damagePerTurn: 1, durationTurns: 2 });
        } else if (latestTarget && latestTarget.vitals?.hp > 0 && !fire && Math.random() < 0.40) {
            BATTLE_AUTHORITY.updateParticipant(targetId, {
                conditions: [...(latestTarget.conditions || []).filter(condition => condition.type !== "mercenary_freeze"), { type: "mercenary_freeze", sourceId: "player", remainingTurns: 2 }]
            });
            effects.push({ type: "freeze", targetId, durationTurns: 2 });
        }
        if (damage.remainingHP !== null && damage.remainingHP <= 0) recordEnemyDefeat(targetId);
        const element = fire ? "fire" : "ice";
        const nextStreakCount = state.streakElement === element ? Math.min(4, state.streakCount + 1) : 1;
        setMercenaryBulletArtsState({
            count: state.count - 1,
            lastElement: element,
            streakElement: element,
            streakCount: nextStreakCount
        });
        logCombat("Mercenary used " + (fire ? "Fire Shot" : "Ice Shot") + " on " + target.name + ": " + damage.damage + " damage. Matching shot streak: " + nextStreakCount + ".");
        return { outcome: "success", turnConsumed: true, effects, resourceChanges: [{ resource: "bullet_arts", amount: -1 }] };
    }

    if (skillId === "sedative") {
        if (classId !== "mercenary") throw new Error("Sedative is only available to the Mercenary's Combat Stim discipline.");
        const targetId = getActionTargetId(action);
        const target = targetId && BATTLE_AUTHORITY.getParticipant(targetId);
        const definition = target && getYomaDefinition(target.metadata?.yomaId);
        const category = String(definition?.combatCategory || target?.metadata?.combatCategory || "").toLowerCase();
        if (!target || target.side !== "enemy" || target.vitals?.hp <= 0 || category === "boss" || category === "stalker") {
            throw new Error("Sedative requires a living target other than a Boss or Stalker.");
        }
        const bulletArts = getMercenaryBulletArtsState();
        const blueRifle = bulletArts.lastElement === "ice";
        const blueBulletSpent = blueRifle && bulletArts.count > 0;
        const successChance = bulletArts.count <= 1 ? LOW_CHANCE :
            bulletArts.count === 2 ? MEDIUM_CHANCE : HIGH_CHANCE;
        if (blueBulletSpent) {
            setMercenaryBulletArtsState({
                ...bulletArts,
                count: bulletArts.count - 1,
                streakElement: "neutral",
                streakCount: 0
            });
        }
        if (Math.random() < successChance) {
            const abilities = (target.abilities || []).map(entry => typeof entry === "string" ? entry : entry?.id).filter(entry => typeof entry === "string" && entry.trim());
            const skill = abilities.length ? abilities[Math.floor(Math.random() * abilities.length)] : null;
            BATTLE_AUTHORITY.updateParticipant(targetId, { vitals: { ...target.vitals, hp: 0 } });
            recordEnemyDefeat(targetId);
            GAME_STATE_AUTHORITY.addCollectionItem("inventory", {
                category: "TAROT", type: "TAROT", itemType: "TAROT",
                name: target.name + " Tarot", skill,
                sourceYomaId: target.metadata?.yomaId || target.id,
                sourceYomaName: target.name
            });
            logCombat("Sedative subdued " + target.name + " (" + Math.round(successChance * 100) +
                "% success). The Yōma was converted into a Tarot." + (blueBulletSpent ? " Blue-rifle ammunition spent: 1." : ""));
            return {
                outcome: "success",
                turnConsumed: true,
                effects: [{ type: "sedative", targetId, convertedTo: "TAROT", skill, successChance, bulletSpent: blueBulletSpent }],
                resourceChanges: blueBulletSpent ? [{ resource: "bullet_arts", amount: -1 }] : []
            };
        }
        if (!blueRifle) mercenarySedativeSkipNextPlayerTurn = true;
        logCombat("Sedative failed against " + target.name + " (" + Math.round(successChance * 100) +
            "% success)." + (blueRifle
                ? (blueBulletSpent ? " The blue rifle prevented the usual missed-turn penalty; 1 bullet was spent." : " The blue rifle prevented the usual missed-turn penalty; no ammunition was available to spend.")
                : " The next Player turn will be forfeited."));
        return {
            outcome: "failed",
            turnConsumed: true,
            effects: [{ type: "sedative_miss", targetId, successChance, forfeitsNextPlayerTurn: !blueRifle, bulletSpent: blueBulletSpent }],
            resourceChanges: blueBulletSpent ? [{ resource: "bullet_arts", amount: -1 }] : []
        };
    }

    if (skillId === "shoot") {
        if (classId === "mercenary" && getMercenaryBulletArtsState().count > 0) {
            throw new Error("Choose Fire Shot or Ice Shot while Bullet Arts ammunition remains.");
        }
        if (!["mercenary", "hunter", "gambler", "soul_etcher"].includes(classId)) {
            throw new Error("Shoot is not available to this class.");
        }

        const targetId = getActionTargetId(action);
        const target = targetId && BATTLE_AUTHORITY.getParticipant(targetId);
        if (!target || target.side !== "enemy" || target.vitals.hp <= 0) {
            throw new Error("Shoot requires a living enemy target.");
        }

        const player = BATTLE_AUTHORITY.getParticipant("player");
        const wager = (player?.conditions || []).find(condition =>
            condition.type === "coin_toss" && Number(condition.remainingTurns) > 0
        );
        let amount = 1;
        if (wager?.result === "heads") amount += 1;

        const tripleShot = classId === "soul_etcher"
            ? resolveSoulEtcherTripleShot(targetId, amount, "player", "might")
            : null;
        const damage = tripleShot || applyCombatDamage(targetId, amount, "player", false, false, "might");
        if (classId === "soul_etcher" && damage.damage > 0 && !tripleShot) addSoulEtcherShootCrystal(targetId, "player");
        const phosphorous = (player?.conditions || []).find(condition => condition.type === "phosphorous_ready");
        if (phosphorous) {
            const latestTarget = BATTLE_AUTHORITY.getParticipant(targetId);
            if (latestTarget && latestTarget.vitals?.hp > 0) {
                BATTLE_AUTHORITY.updateParticipant(targetId, {
                    conditions: [...(latestTarget.conditions || []).filter(condition => condition.type !== "phosphorous_burn"),
                        { type: "phosphorous_burn", sourceId: "player", damagePerTurn: 1, remainingTurns: 3, damageType: "fire" }]
                });
            }
            const latestPlayer = BATTLE_AUTHORITY.getParticipant("player");
            if (latestPlayer) BATTLE_AUTHORITY.updateParticipant("player", {
                conditions: (latestPlayer.conditions || []).filter(condition => condition.type !== "phosphorous_ready")
            });
            logCombat("Phosphorous ignited " + target.name + " for 1 damage per turn over 3 turns.");
        }
        if (wager?.result === "heads") {
            const playerState = GAME_STATE_AUTHORITY.getPlayerState();
            const hp = Math.max(0, playerState.hp - 1);
            GAME_STATE_AUTHORITY.updatePlayer({ hp });
            const currentPlayer = BATTLE_AUTHORITY.getParticipant("player");
            if (currentPlayer) {
                BATTLE_AUTHORITY.updateParticipant("player", {
                    vitals: { ...currentPlayer.vitals, hp }
                });
            }
        }

        const followupShots = classId === "soul_etcher" && damage.damage > 0 && !tripleShot
            ? resolveSoulEtcherCrystallizeShootProcs(targetId, "player", amount)
            : [];
        logCombat(`Player used Shoot on ${target.name}: ${damage.damage} damage.`);

        return {
            outcome: "success",
            turnConsumed: true,
            effects: [{ type: "damage", targetId, amount: damage.damage }, ...followupShots],
            resourceChanges: wager?.result === "heads"
                ? [{ resource: "hp", amount: -1 }]
                : []
        };
    }

    if (skillId === "grenade") {
        if (classId !== "mercenary") throw new Error("Grenade is only available to the Mercenary.");
        const state = getMercenaryBulletArtsState();
        if (state.streakCount < 2 || !["fire", "ice"].includes(state.streakElement)) {
            throw new Error("A Grenade requires at least two consecutive successful shots of the same element.");
        }
        const enemies = getLivingEnemies();
        if (enemies.length === 0) throw new Error("Grenade requires at least one living enemy.");
        const element = state.streakElement;
        const fullCharge = state.streakCount >= 4;
        const baseDamage = element === "fire" ? 3 : 4;
        const immediateDamage = baseDamage * (fullCharge ? 2 : 1);
        const effects = [];
        for (const enemy of enemies) {
            const damage = applyCombatDamage(enemy.id, immediateDamage, "player", true, false, "might");
            effects.push({ type: "grenade_damage", targetId: enemy.id, amount: damage.damage, element, fullCharge });
            if (damage.remainingHP !== null && damage.remainingHP <= 0) {
                recordEnemyDefeat(enemy.id);
                continue;
            }
            const latest = BATTLE_AUTHORITY.getParticipant(enemy.id);
            if (!latest || latest.vitals?.hp <= 0) continue;
            if (element === "fire") {
                const damagePerTurn = fullCharge ? 2 : 1;
                BATTLE_AUTHORITY.updateParticipant(enemy.id, {
                    conditions: [
                        ...(latest.conditions || []).filter(condition => condition.type !== "grenade_burn"),
                        { type: "grenade_burn", sourceId: "player", damagePerTurn, remainingTurns: 2 }
                    ]
                });
                effects.push({ type: "damage_over_time", targetId: enemy.id, amount: damagePerTurn, durationTurns: 2 });
            } else {
                BATTLE_AUTHORITY.updateParticipant(enemy.id, {
                    conditions: [
                        ...(latest.conditions || []).filter(condition => condition.type !== "mercenary_stasis"),
                        { type: "mercenary_stasis", sourceId: "player", mpDrainPerTurn: 1, remainingTurns: 3 }
                    ]
                });
                effects.push({ type: "mp_drain", targetId: enemy.id, amount: 1, durationTurns: 3 });
            }
        }
        setMercenaryBulletArtsState({
            ...state,
            count: 0,
            streakElement: "neutral",
            streakCount: 0
        });
        const currentPlayer = BATTLE_AUTHORITY.getParticipant("player");
        if (currentPlayer) BATTLE_AUTHORITY.updateParticipant("player", {
            conditions: [
                ...(currentPlayer.conditions || []).filter(condition => condition.type !== "mercenary_craft_lockout"),
                { type: "mercenary_craft_lockout", sourceId: "player", remainingTurns: 3, createdRound: TURN_AUTHORITY.getState().round }
            ]
        });
        logCombat("Mercenary launched a " + (element === "fire" ? "Incendiary" : "Stasis") +
            " Grenade" + (fullCharge ? " at full charge" : "") + ": " + immediateDamage +
            " immediate damage to each living enemy. The magazine is empty; Craft Bullet is locked for the next 2 Player turns.");
        return {
            outcome: "success",
            turnConsumed: true,
            effects: [...effects, { type: "grenade_launched", element, fullCharge, ammunitionCleared: true, craftBulletLockoutTurns: 2 }],
            resourceChanges: []
        };
    }

    if (skillId === "mark") {
        if (classId !== "hunter") throw new Error("Mark is only available to the Hunter.");
        const round = TURN_AUTHORITY.getState().round;
        if (round < (abilityCooldowns.get("mark") || 0)) throw new Error("Mark is on cooldown.");
        const targetId = getActionTargetId(action);
        const target = targetId && BATTLE_AUTHORITY.getParticipant(targetId);
        if (!target || target.side !== "enemy" || target.vitals?.hp <= 0) throw new Error("Mark requires a living enemy target.");
        for (const enemy of BATTLE_AUTHORITY.getParticipants("enemy")) {
            const conditions = (enemy.conditions || []).filter(condition => condition.type !== "mark");
            if (conditions.length !== (enemy.conditions || []).length) BATTLE_AUTHORITY.updateParticipant(enemy.id, { conditions });
        }
        const markedTarget = BATTLE_AUTHORITY.getParticipant(targetId);
        BATTLE_AUTHORITY.updateParticipant(targetId, { conditions: [...(markedTarget?.conditions || []), { type: "mark", sourceId: "player", remainingTurns: 2 }] });
        abilityCooldowns.set("mark", round + 2);
        logCombat("Hunter marked " + target.name + " for 2 turns. Charm Yoma and companions deal +1 damage to the target.");
        return { outcome: "success", turnConsumed: true, effects: [{ type: "mark", targetId, companionDamageBonus: 1 }], resourceChanges: [] };
    }

    if (skillId === "coin_toss") {
        if (classId !== "gambler") {
            throw new Error("Coin Toss is only available to the Gambler.");
        }
        const round = TURN_AUTHORITY.getState().round;
        if (round < (abilityCooldowns.get("coin_toss") || 0)) throw new Error("Coin Toss is on cooldown after Take Cover.");
        const player = GAME_STATE_AUTHORITY.getPlayerState();
        const participant = BATTLE_AUTHORITY.getParticipant("player");
        if (!participant) throw new Error("Player battle participant is unavailable.");
        const haggle = (participant.conditions || []).find(condition => condition.type === "haggle" && Number(condition.remainingTurns) > 0);
        const mpCost = haggle ? 0.5 : 1;
        const goldCost = haggle ? 2.5 : 5;
        if (player.mp < mpCost || player.gold < goldCost) {
            throw new Error(`Coin Toss requires ${mpCost} MP and ${goldCost} Gold${haggle ? " after Haggle" : ""}.`);
        }

        const result = Math.random() < 0.5 ? "heads" : "tails";
        GAME_STATE_AUTHORITY.updatePlayer({
            mp: player.mp - mpCost,
            gold: player.gold - goldCost
        });

        const conditions = (participant.conditions || []).filter(condition => condition.type !== "coin_toss" && condition.type !== "haggle");
        conditions.push({ type: "coin_toss", sourceId: "player", result, remainingTurns: 2, ...(result === "tails" ? { bluffSuccessChance: 0.5 } : {}) });
        BATTLE_AUTHORITY.updateParticipant("player", { conditions, vitals: { ...participant.vitals, mp: player.mp - mpCost } });

        logCombat(`Player used Coin Toss: ${result.toUpperCase()} for 2 turns${haggle ? " after Haggle" : ""}.`);
        return {
            outcome: "success", turnConsumed: true,
            effects: [{ type: "coin_toss", result, duration: 2, haggleApplied: Boolean(haggle) }],
            resourceChanges: [{ resource: "mp", amount: -mpCost }, { resource: "gold", amount: -goldCost }]
        };
    }

    if (skillId === "haggle") {
        if (classId !== "gambler") throw new Error("Haggle is only available to the Gambler Miser discipline.");
        const player = GAME_STATE_AUTHORITY.getPlayerState();
        const participant = BATTLE_AUTHORITY.getParticipant("player");
        if (!participant || participant.vitals?.hp <= 1 || player.hp <= 1) throw new Error("Haggle requires more than 1 Player HP.");
        if (player.gold < 1) throw new Error("Haggle requires 1 Gold.");
        GAME_STATE_AUTHORITY.updatePlayer({ hp: player.hp - 1, gold: player.gold - 1 });
        BATTLE_AUTHORITY.updateParticipant("player", {
            vitals: { ...participant.vitals, hp: player.hp - 1 },
            conditions: [...(participant.conditions || []).filter(condition => condition.type !== "haggle"), { type: "haggle", sourceId: "player", costMultiplier: 0.5, remainingTurns: 1 }]
        });
        logCombat("Gambler used Haggle. Gambler Class Ability costs are halved for this turn.");
        return { outcome: "success", turnConsumed: false, effects: [{ type: "skill_cost_modifier", multiplier: 0.5, durationTurns: 1 }], resourceChanges: [{ resource: "hp", amount: -1 }, { resource: "gold", amount: -1 }] };
    }

    if (skillId === "bribe") {
        if (classId !== "gambler") throw new Error("Bribe is only available to the Gambler's Miser discipline.");
        const targetId = getActionTargetId(action);
        const target = targetId && BATTLE_AUTHORITY.getParticipant(targetId);
        const definition = target && getYomaDefinition(target.metadata?.yomaId);
        const combatCategory = String(definition?.combatCategory || "").toLowerCase();
        const goldOffer = Number(action?.parameters?.goldOffer);
        if (!target || target.side !== "enemy" || target.vitals?.hp <= 0 || target.vitals?.targetable === false || target.metadata?.targetable === false || !definition ||
            !["unit", "swarm", "stalker"].includes(combatCategory)) {
            throw new Error("Bribe requires a living Unit, Swarm, or Stalker Yōma. Bosses and other targets are ineligible.");
        }
        if (![333, 666, 999].includes(goldOffer)) {
            throw new Error("Bribe requires a 333, 666, or 999 Gold offer.");
        }
        const playerState = GAME_STATE_AUTHORITY.getPlayerState();
        const availableGold = Math.max(0, Number(playerState.gold) || 0);
        if (availableGold < goldOffer) throw new Error("Bribe requires " + goldOffer + " Gold.");
        const maxHp = Math.max(0, Number(playerState.maxHp) || 0);
        const currentHp = Math.max(0, Number(playerState.hp) || 0);
        const hpRatio = maxHp > 0 ? Math.min(1, currentHp / maxHp) : 0;
        const tier = goldOffer === 333
            ? { unit: MEDIUM_CHANCE, swarm: LOW_CHANCE, stalker: 0 }
            : goldOffer === 666
                ? { unit: BRIBE_HIGH_CHANCE, swarm: MEDIUM_CHANCE, stalker: LOW_CHANCE }
                : { unit: 1, swarm: BRIBE_HIGH_CHANCE, stalker: LOW_CHANCE };
        const baseChance = tier[combatCategory];
        const successChance = baseChance * hpRatio;
        GAME_STATE_AUTHORITY.updatePlayer({ gold: availableGold - goldOffer });
        const success = Math.random() < successChance;
        if (success) {
            BATTLE_AUTHORITY.removeParticipant(targetId);
            logCombat("Bribe succeeded: " + target.name + " fled after the Player paid " + goldOffer +
                " Gold (" + Math.round(successChance * 100) + "% effective chance).");
        } else {
            logCombat("Bribe failed: " + target.name + " refused " + goldOffer +
                " Gold (" + Math.round(successChance * 100) + "% effective chance). The Gold was spent.");
        }
        return {
            outcome: success ? "success" : "failed",
            turnConsumed: true,
            effects: [{ type: success ? "enemy_departure" : "bribe_failed", targetId, goldOffer, combatCategory: definition.combatCategory, baseChance, hpRatio, successChance }],
            resourceChanges: [{ resource: "gold", amount: -goldOffer }]
        };
    }

    if (skillId === "extort") {
        if (classId !== "gambler") throw new Error("Extort is only available to the Gambler's Miser discipline.");
        const targetId = getActionTargetId(action);
        const target = targetId && BATTLE_AUTHORITY.getParticipant(targetId);
        const definition = target && getYomaDefinition(target.metadata?.yomaId);
        const maxHp = Number(target?.vitals?.maxHp) || 0;
        if (!target || target.side !== "enemy" || target.vitals?.hp <= 0 || !definition || maxHp <= 0 || target.vitals.hp / maxHp > 0.30) {
            throw new Error("Extort requires a living Yōma at 30% HP or less.");
        }
        const player = GAME_STATE_AUTHORITY.getPlayerState();
        const participant = BATTLE_AUTHORITY.getParticipant("player");
        if (player.mp < 3) throw new Error("Extort requires 3 MP.");
        GAME_STATE_AUTHORITY.updatePlayer({ mp: player.mp - 3 });
        if (participant) BATTLE_AUTHORITY.updateParticipant("player", { vitals: { ...participant.vitals, mp: player.mp - 3 } });
        const effects = [];
        let standardReward = false;
        if (Math.random() < 0.40) {
            const recordedSkills = Array.isArray(target.abilities) && target.abilities.length > 0
                ? target.abilities
                : definition.skills;
            const skills = (Array.isArray(recordedSkills) ? recordedSkills : [])
                .map(entry => typeof entry === "string" ? entry : entry?.id)
                .filter(skill => typeof skill === "string" && skill.trim());
            const chooseTarot = skills.length > 0 && Math.random() < 0.5;
            if (chooseTarot) {
                const skill = skills[Math.floor(Math.random() * skills.length)];
                const inventory = GAME_STATE_AUTHORITY.getInventory();
                inventory.push({
                    category: "TAROT", type: "TAROT", itemType: "TAROT",
                    name: "Tarot", skill,
                    sourceYomaId: definition.id,
                    sourceYomaName: definition.name
                });
                GAME_STATE_AUTHORITY.replaceCollection("inventory", inventory);
                effects.push({ type: "extort_tarot", skill, sourceYomaId: definition.id });
                standardReward = true;
                logCombat("Extort succeeded: Gambler took a Tarot carrying " + skill + " from " + target.name + ".");
            } else {
                const gold = calculateEnemyGoldReward(target);
                if (gold > 0) {
                    GAME_STATE_AUTHORITY.updatePlayer({ gold: GAME_STATE_AUTHORITY.getPlayerState().gold + gold });
                    effects.push({ type: "extort_gold", amount: gold, size: definition.size, combatCategory: definition.combatCategory });
                    standardReward = true;
                    logCombat("Extort succeeded: Gambler took " + gold + " Gold from " + target.name + " using its size and combat-category ledger values.");
                }
            }
        }
        const charmFound = Math.random() < 0.20;
        if (charmFound) {
            const offers = GAME_STATE_AUTHORITY.getMerchantInventory().filter(offer =>
                offer?.category === "CHARM" && offer?.resource === "TAROT" && typeof offer.charmId === "string"
            );
            if (offers.length > 0) {
                const offer = offers[Math.floor(Math.random() * offers.length)];
                const charmProfile = getCharmProfile(offer.charmId);
                const durabilityByRarity = { Apprentice: 3, Novice: 7, Herald: 10, Master: null };
                if (charmProfile && Object.prototype.hasOwnProperty.call(durabilityByRarity, offer.rarity)) {
                    const inventory = GAME_STATE_AUTHORITY.getInventory();
                    inventory.push({
                        id: "charm-extort-" + Date.now() + "-" + Math.floor(Math.random() * 1000000),
                        category: "CHARM", type: "CHARM", itemType: "CHARM",
                        charmId: charmProfile.id,
                        name: charmProfile.name,
                        rarity: offer.rarity,
                        battlesRemaining: durabilityByRarity[offer.rarity],
                        battlesSummoned: 0
                    });
                    GAME_STATE_AUTHORITY.replaceCollection("inventory", inventory);
                    effects.push({ type: "extort_charm", charmId: charmProfile.id, rarity: offer.rarity });
                    logCombat("Extort also secured a " + offer.rarity + " " + charmProfile.name + " Charm.");
                }
            }
        }
        if (!standardReward && !charmFound) logCombat("Extort failed against " + target.name + ".");
        else if (!standardReward && charmFound && effects.length === 0) logCombat("Extort's Charm attempt found no available Charm.");
        return {
            outcome: effects.length > 0 ? "success" : "failed",
            turnConsumed: true,
            effects,
            resourceChanges: [{ resource: "mp", amount: -3 }]
        };
    }

    if (skillId === "twelve_chambers") {
        if (classId !== "gambler") throw new Error("12 Chambers is only available to the Gambler.");
        const round = TURN_AUTHORITY.getState().round;
        if (round < (abilityCooldowns.get("twelve_chambers") || 0)) throw new Error("12 Chambers is on cooldown.");
        const cylinder = getGamblerCylinderState();
        if (!cylinder) throw new Error("12 Chambers requires an active Gambler combat encounter.");

        const validator = prepareGamblerValidator();
        if (!validator) throw new Error("12 Chambers is not ready.");
        const gamblerChamberIndex = validator.chamberIndex;
        const validatorGlyph = validator.glyph;
        const sharpshooterChamberIndex = Math.floor(Math.random() * 6);
        const sharpshooterRound = cylinder.sharpshooterSlots[sharpshooterChamberIndex];
        const sharpshooterGlyph = sharpshooterRound?.glyph || null;

        cylinder.validator = null;
        cylinder.spinSequence += 1;
        cylinder.lastLanding = {
            chamberIndex: sharpshooterChamberIndex,
            glyph: sharpshooterGlyph,
            validatorChamberIndex: gamblerChamberIndex,
            validatorGlyph,
            spinSequence: cylinder.spinSequence
        };
        abilityCooldowns.set("twelve_chambers", round + 3);
        publishGamblerCylinderState(cylinder);
        logCombat("Gambler's cylinder completed one clockwise revolution and locked chamber " +
            (gamblerChamberIndex + 1) + " as " + validatorGlyph.toUpperCase() + ".");
        logCombat("Sharpshooter's cylinder completed three counterclockwise revolutions and stopped on chamber " +
            (sharpshooterChamberIndex + 1) + (sharpshooterGlyph ? ": " + sharpshooterGlyph.toUpperCase() + "." : ": EMPTY."));

        const effects = [{
            type: "twelve_chambers_spin",
            gambler: { revolutions: 1, direction: "clockwise", chamberIndex: gamblerChamberIndex, glyph: validatorGlyph },
            sharpshooter: { revolutions: 3, direction: "counterclockwise", chamberIndex: sharpshooterChamberIndex, glyph: sharpshooterGlyph }
        }];
        if (validatorGlyph !== sharpshooterGlyph) {
            logCombat("12 Chambers mismatch: " + validatorGlyph.toUpperCase() + " did not match " +
                (sharpshooterGlyph ? sharpshooterGlyph.toUpperCase() : "an empty chamber") + ".");
            return { outcome: "failed", turnConsumed: true, effects: [...effects, {
                type: "tumbler_mismatch", actualTumbler: validatorGlyph, ghostTumbler: sharpshooterGlyph
            }], resourceChanges: [] };
        }

        const chamber = validatorGlyph;
        effects.push({ type: "tumbler_match", chamber, actualTumbler: validatorGlyph, ghostTumbler: sharpshooterGlyph });
        for (const enemy of getLivingEnemies()) {
            const current = BATTLE_AUTHORITY.getParticipant(enemy.id);
            if (!current || current.vitals?.hp <= 0) continue;
            const result = applyCombatDamage(enemy.id, current.vitals.hp * 0.5, null, true, false, "soul");
            effects.push({ type: "chamber_explosion", targetId: enemy.id, amount: result.damage });
        }

        const currentPlayer = BATTLE_AUTHORITY.getParticipant("player");
        if (chamber === "devil") {
            BATTLE_AUTHORITY.updateParticipant("player", {
                conditions: [...(currentPlayer?.conditions || []).filter(condition => condition.type !== "chamber_devil"),
                    { type: "chamber_devil", sourceId: "player", damageBonus: 1, remainingTurns: 2 }]
            });
            effects.push({ type: "chamber_effect", chamber, damageBonus: 1, selfDamagePerAction: 1, durationTurns: 2 });
        } else if (chamber === "empress") {
            BATTLE_AUTHORITY.updateParticipant("player", {
                conditions: [...(currentPlayer?.conditions || []).filter(condition => condition.type !== "chamber_empress"),
                    { type: "chamber_empress", sourceId: "player", remainingTurns: 1 }]
            });
            effects.push({ type: "chamber_effect", chamber, enemiesIgnorePlayer: true, durationTurns: 1 });
        } else if (chamber === "tower") {
            BATTLE_AUTHORITY.updateParticipant("player", {
                conditions: [...(currentPlayer?.conditions || []).filter(condition => condition.type !== "chamber_tower"),
                    { type: "chamber_tower", sourceId: "player", incomingDamageReduction: 2, remainingTurns: 2 }]
            });
            effects.push({ type: "chamber_effect", chamber, incomingDamageReduction: 2, durationTurns: 2 });
        } else if (chamber === "judgement") {
            for (const enemy of getLivingEnemies()) {
                const latest = BATTLE_AUTHORITY.getParticipant(enemy.id);
                if (!latest) continue;
                const immediate = applyCombatDamage(enemy.id, 1, null, true, false, "soul");
                const afterHit = BATTLE_AUTHORITY.getParticipant(enemy.id);
                if (afterHit?.vitals?.hp > 0) BATTLE_AUTHORITY.updateParticipant(enemy.id, {
                    conditions: [...(afterHit.conditions || []).filter(condition => condition.type !== "chamber_judgement"),
                        { type: "chamber_judgement", sourceId: "player", damagePerAction: 1, remainingTurns: 3 }]
                });
                effects.push({ type: "chamber_judgement", targetId: enemy.id, immediateDamage: immediate.damage, damagePerAction: 1, durationTurns: 3 });
            }
        } else if (chamber === "hierophant") {
            const player = GAME_STATE_AUTHORITY.getPlayerState();
            const mpRestored = Math.max(0, Number(player.hp) || 0);
            const mp = (Number(player.mp) || 0) + mpRestored;
            const previousMaxMp = Math.max(0, Number(player.maxMp) || 0);
            const overflow = Math.max(0, mp - previousMaxMp);
            const maxMp = previousMaxMp + overflow;
            GAME_STATE_AUTHORITY.updatePlayer({ mp, maxMp });
            if (currentPlayer) BATTLE_AUTHORITY.updateParticipant("player", {
                vitals: { ...currentPlayer.vitals, mp, maxMp }
            });
            const extraActionGranted = TURN_AUTHORITY.grantPlayerBonusAction();
            effects.push({
                type: "chamber_effect", chamber, mpRestored, mpOverflow: overflow,
                previousMaxMp, maxMp, hpConsumed: 0, extraActionGranted
            });
            logCombat("Hierophant restored " + mpRestored + " MP from current HP without consuming HP; " +
                overflow + " overflow increased maximum MP to " + maxMp +
                ". One additional Player action was granted.");
        } else if (chamber === "fool") {
            BATTLE_AUTHORITY.updateParticipant("player", {
                conditions: [...(currentPlayer?.conditions || []).filter(condition => !["chamber_fool_seal", "chamber_fool_bonus"].includes(condition.type)),
                    { type: "chamber_fool_seal", sourceId: "player", remainingTurns: 1, createdRound: TURN_AUTHORITY.getState().round },
                    { type: "chamber_fool_bonus", sourceId: "player", damageBonus: 3 }]
            });
            effects.push({ type: "chamber_effect", chamber, sealsAbilitiesForTurns: 1, nextAbilityDamageBonus: 3 });
        }
        logCombat("12 Chambers matched " + chamber.toUpperCase() + ". The explosion struck all living enemies for half their current HP.");
        return { outcome: "success", turnConsumed: true, effects, resourceChanges: [] };
    }

    if (skillId === "adrenaline") {
        if (classId !== "mercenary") throw new Error("Adrenaline is only available to the Mercenary Combat Stim discipline.");
        const round = TURN_AUTHORITY.getState().round;
        const bulletArts = getMercenaryBulletArtsState();
        const redRifle = bulletArts.lastElement === "fire";
        const target = BATTLE_AUTHORITY.getParticipant("player");
        if (!target || target.vitals?.hp <= 0) throw new Error("Adrenaline requires a living Mercenary.");
        const prepared = (target.conditions || []).some(condition => condition.type === "mercenary_adrenaline_prepared");
        const coolingDown = round < (abilityCooldowns.get("adrenaline") || 0);
        if (redRifle && bulletArts.count < 1) throw new Error("Red-rifle Adrenaline requires one Bullet Arts round to spend.");
        if (!redRifle && coolingDown) throw new Error("Adrenaline is on cooldown.");
        if (!redRifle && !prepared) {
            BATTLE_AUTHORITY.updateParticipant("player", {
                conditions: [
                    ...(target.conditions || []).filter(condition => condition.type !== "mercenary_adrenaline_prepared"),
                    { type: "mercenary_adrenaline_prepared", sourceId: "player", preparedRound: round }
                ]
            });
            logCombat("Mercenary began preparing Adrenaline. It will be ready on the next Player turn.");
            return { outcome: "success", turnConsumed: true, effects: [{ type: "adrenaline_preparation", targetId: "player", readyNextPlayerTurn: true }], resourceChanges: [] };
        }
        const previousAdrenaline = (target.conditions || []).find(condition => condition.type === "adrenaline");
        const stackCount = redRifle ? Math.min(4, Math.max(0, Number(previousAdrenaline?.damageBonus) || 0) + 1) : 1;
        const remainingBullets = redRifle ? bulletArts.count - 1 : bulletArts.count;
        if (redRifle) setMercenaryBulletArtsState({ ...bulletArts, count: remainingBullets });
        const latestPlayer = BATTLE_AUTHORITY.getParticipant("player");
        if (latestPlayer && (!redRifle || remainingBullets > 0)) {
            BATTLE_AUTHORITY.updateParticipant("player", {
                conditions: [
                    ...(latestPlayer.conditions || []).filter(condition => condition.type !== "adrenaline" && condition.type !== "mercenary_adrenaline_prepared"),
                    redRifle
                        ? { type: "adrenaline", sourceId: "player", damageBonus: stackCount, stackCount, classAbilitiesOnly: true, whileBulletsRemain: true }
                        : { type: "adrenaline", sourceId: "player", damageBonus: 1, stackCount: 1, classAbilitiesOnly: true, remainingTurns: 1 }
                ]
            });
        }
        abilityCooldowns.set("adrenaline", round + 2);
        logCombat(redRifle
            ? "Mercenary instant-cast Adrenaline through the red rifle. One Bullet Arts round spent; damage bonus is now " + (remainingBullets > 0 ? stackCount + "x" : "inactive because the magazine is empty") + ". The normal cooldown was overridden."
            : "Mercenary completed Adrenaline preparation. Class Abilities gain +1 damage for 1 Player turn; no Bullet Arts ammunition is required.");
        return {
            outcome: "success", turnConsumed: true,
            effects: [{ type: "class_ability_damage_bonus", targetId: "player", amount: redRifle && remainingBullets === 0 ? 0 : stackCount, stacks: stackCount, maxStacks: 4, duration: redRifle ? "while_bullets_remain" : "1_player_turn", bulletsSpent: redRifle ? 1 : 0, bulletsRemaining: remainingBullets, instantCast: redRifle, cooldownOverridden: redRifle }],
            resourceChanges: redRifle ? [{ resource: "bullet_arts", amount: -1 }] : []
        };
    }

    if (skillId === "panacea") {
        if (classId !== "mercenary") throw new Error("Panacea is only available to the Mercenary Combat Stim discipline.");
        const targetId = getExplicitActionTargetId(action) || "player";
        const target = BATTLE_AUTHORITY.getParticipant(targetId);
        if (!target || target.side !== "party" || target.vitals?.hp <= 0) throw new Error("Panacea requires one living friendly target.");
        const success = Math.random() < 0.40;
        if (success) {
            const conditions = (target.conditions || []).filter(condition =>
                !["burn", "phosphorous_burn", "grenade_burn", "poison", "damage_over_time"].includes(condition.type) &&
                !(Number(condition.damagePerTurn) > 0)
            );
            BATTLE_AUTHORITY.updateParticipant(targetId, { conditions });
        }
        logCombat(success ? "Mercenary used Panacea on " + target.name + ": all damage-per-turn effects ended." : "Mercenary used Panacea on " + target.name + ", but the treatment chance failed.");
        return { outcome: success ? "success" : "failed", turnConsumed: true, effects: success ? [{ type: "remove_damage_over_time", targetId }] : [], resourceChanges: [] };
    }

    if (skillId === "phosphorous") {
        if (classId !== "mercenary") throw new Error("Phosphorous is only available to the Mercenary Bullet discipline.");
        const player = GAME_STATE_AUTHORITY.getPlayerState();
        if (player.mp < 1) throw new Error("Phosphorous requires 1 MP.");
        GAME_STATE_AUTHORITY.updatePlayer({ mp: player.mp - 1 });
        const currentPlayer = BATTLE_AUTHORITY.getParticipant("player");
        if (currentPlayer) BATTLE_AUTHORITY.updateParticipant("player", {
            vitals: { ...currentPlayer.vitals, mp: player.mp - 1 },
            conditions: [...(currentPlayer.conditions || []).filter(condition => condition.type !== "phosphorous_ready"), { type: "phosphorous_ready", sourceId: "player", damageType: "fire" }]
        });
        logCombat("Mercenary loaded Phosphorous. The next Shoot ignites its target for 1 damage per turn over 3 turns.");
        return { outcome: "success", turnConsumed: true, effects: [{ type: "next_shoot_fire", damagePerTurn: 1, durationTurns: 3 }], resourceChanges: [{ resource: "mp", amount: -1 }] };
    }

    if (skillId === "ironhide") {
        if (classId !== "mercenary") throw new Error("Ironhide is only available to the Mercenary's Combat Stim discipline.");
        const targetId = getExplicitActionTargetId(action) || "player";
        const target = BATTLE_AUTHORITY.getParticipant(targetId);
        if (!target || target.side !== "party" || target.vitals?.hp <= 0) {
            throw new Error("Ironhide requires a living friendly target.");
        }
        const player = GAME_STATE_AUTHORITY.getPlayerState();
        if (player.mp < 2) throw new Error("Ironhide requires 2 MP.");
        GAME_STATE_AUTHORITY.updatePlayer({ mp: player.mp - 2 });
        const currentTarget = BATTLE_AUTHORITY.getParticipant(target.id);
        BATTLE_AUTHORITY.updateParticipant(target.id, {
            conditions: [...(currentTarget.conditions || []).filter(condition => condition.type !== "ironhide"),
                { type: "ironhide", sourceId: "player", incomingDamageMultiplier: 0.5, remainingTurns: 2 }]
        });
        const currentPlayer = BATTLE_AUTHORITY.getParticipant("player");
        if (currentPlayer) BATTLE_AUTHORITY.updateParticipant("player", {
            vitals: { ...currentPlayer.vitals, mp: player.mp - 2 }
        });
        logCombat("Mercenary used Ironhide: " + target.name + " takes half damage for 2 turns.");
        return {
            outcome: "success", turnConsumed: true,
            effects: [{ type: "incoming_damage_modifier", targetId, multiplier: 0.5, durationTurns: 2 }],
            resourceChanges: [{ resource: "mp", amount: -2 }]
        };
    }

    if (skillId === "diamond_rain") {
        if (classId !== "mercenary") throw new Error("Diamond Rain is only available to the Mercenary's Bullet discipline.");
        const player = GAME_STATE_AUTHORITY.getPlayerState();
        if (player.mp < 4) throw new Error("Diamond Rain requires 4 MP.");
        const enemies = getLivingEnemies();
        if (enemies.length === 0) throw new Error("Diamond Rain requires at least one living enemy.");
        GAME_STATE_AUTHORITY.updatePlayer({ mp: player.mp - 4 });
        const doubled = Math.random() < 0.20;
        const hits = [];
        for (const enemy of enemies) {
            const damage = applyCombatDamage(enemy.id, doubled ? 2 : 1, "player", true, false, "soul");
            hits.push({ targetId: enemy.id, amount: damage.damage });
        }
        const currentPlayer = BATTLE_AUTHORITY.getParticipant("player");
        if (currentPlayer) BATTLE_AUTHORITY.updateParticipant("player", {
            vitals: { ...currentPlayer.vitals, mp: player.mp - 4 }
        });
        logCombat("Mercenary used Diamond Rain: " + (doubled ? "double damage" : "1 damage") + " to all enemies.");
        return {
            outcome: "success", turnConsumed: true,
            effects: hits.map(hit => ({ type: "damage", ...hit })),
            resourceChanges: [{ resource: "mp", amount: -4 }]
        };
    }

    if (skillId === "athletics") {
        if (classId !== "brawler") throw new Error("Athletics is only available to the Brawler.");
        const player = BATTLE_AUTHORITY.getParticipant("player");
        if (!player || player.vitals?.hp <= 0) throw new Error("A defeated Brawler cannot use Athletics.");
        const stance = (player.conditions || []).find(condition => condition.type === "brawler_stance")?.stance || "neutral";
        if (stance !== "neutral") {
            logCombat("Athletics requires Neutral stance.");
            throw new Error("Athletics requires Neutral stance.");
        }
        if ((player.conditions || []).some(condition => condition.type === "brawler_athletics" && Number(condition.remainingTurns) > 0)) {
            throw new Error("Athletics is already active.");
        }
        const conditions = (player.conditions || []).filter(condition => condition.type !== "brawler_athletics");
        conditions.push({
            type: "brawler_athletics",
            sourceId: "player",
            remainingTurns: 2,
            createdRound: TURN_AUTHORITY.getState().round
        });
        BATTLE_AUTHORITY.updateParticipant("player", { conditions });
        logCombat("Brawler used Athletics in Neutral stance: 20% evade chance for 2 turns. The first two non-evaded enemy hits each trigger Counter; the first is Stage 1 (2 damage), and the second is Stage 1 (2 damage) with a Medium Chance (40%) to become Stage 2 (4 damage).");
        return { outcome: "success", turnConsumed: true, effects: [{ type: "athletics", durationTurns: 2, evadeChance: 0.20, counterTriggerHits: [1, 2], counterStage: 1, counterDamage: 2, secondHitStage2Chance: MEDIUM_CHANCE, stage2Damage: 4 }], resourceChanges: [] };
    }

    if (skillId === "release") {
        if (classId !== "brawler") throw new Error("Release is only available to the Brawler.");
        const player = BATTLE_AUTHORITY.getParticipant("player");
        if (!player || player.vitals?.hp <= 0) throw new Error("A defeated Brawler cannot use Release.");
        const currentStance = (player.conditions || []).find(condition => condition.type === "brawler_stance")?.stance || "neutral";
        if (currentStance === "neutral") throw new Error("Release is unavailable in Neutral stance.");
        const counterGauge = Math.max(0, Math.min(3, Number((player.conditions || []).find(condition => condition.type === "brawler_stance")?.cumulativeDamage) || 0));
        const targetId = getActionTargetId(action);
        const target = targetId ? BATTLE_AUTHORITY.getParticipant(targetId) : null;
        if (currentStance === "guard" && counterGauge >= 3) {
            const clearedConditionCount = (player.conditions || []).filter(condition => !["brawler_stance", "brawler_neutral_initialized"].includes(condition.type)).length;
            const counter = releaseBrawlerCounter(3, target && target.side === "enemy" && target.vitals?.hp > 0 ? target.id : null, "manual_guard");
            logCombat("Brawler used Release at full Guard gauge: full Counter triggered and all ongoing conditions were cleared.");
            return { outcome: "success", turnConsumed: true, effects: [{ type: "release", stance: "neutral", clearedConditions: clearedConditionCount }, { type: "counter", stage: 3, damage: 6, targetId: target?.side === "enemy" ? target.id : null, manual: true }], resourceChanges: [] };
        }
        const clearedConditionCount = (player.conditions || []).filter(condition => !["brawler_stance", "brawler_neutral_initialized"].includes(condition.type)).length;
        BATTLE_AUTHORITY.updateParticipant("player", {
            conditions: [
                { type: "brawler_stance", sourceId: "player", stance: "neutral", cumulativeDamage: 0, turnsActive: 0 },
                { type: "brawler_neutral_initialized", sourceId: "player" }
            ]
        });
        logCombat("Brawler used Release: returned to Neutral and cleared all " + clearedConditionCount + " ongoing conditions.");
        return { outcome: "success", turnConsumed: true, effects: [{ type: "release", stance: "neutral", clearedConditions: clearedConditionCount }], resourceChanges: [] };
    }

    if (skillId === "guard_stance" || skillId === "killer_stance") {
        if (classId !== "brawler") throw new Error("Stances are only available to the Brawler.");
        const stance = skillId === "guard_stance" ? "guard" : "killer";
        const player = BATTLE_AUTHORITY.getParticipant("player");
        if (!player || player.vitals?.hp <= 0) throw new Error("A defeated Brawler cannot change stance.");
        const previous = (player.conditions || []).find(condition => condition.type === "brawler_stance");
        if (previous?.stance === stance) throw new Error("That Brawler stance is already active.");
        const conditions = (player.conditions || []).filter(condition =>
            !["brawler_stance", "brawler_athletics", "brawler_malice"].includes(condition.type)
        );
        const cooldown = (player.conditions || []).find(condition =>
            condition.type === "brawler_guard_cooldown" && Number(condition.remainingTurns) > 0
        );
        if (stance === "guard" && cooldown) throw new Error("Guard is recovering for " + cooldown.remainingTurns + " more turn(s).");
        conditions.push({
            type: "brawler_stance",
            sourceId: "player",
            stance,
            cumulativeDamage: 0,
            turnsActive: 0
        });
        BATTLE_AUTHORITY.updateParticipant("player", { conditions });
        logCombat("Brawler entered " + (stance === "guard" ? "Guard Stance (Grit)" : "Killer Stance (Grin)") + ". Athletics requires Neutral stance.");
        return { outcome: "success", turnConsumed: true, effects: [{ type: "stance", stance }], resourceChanges: [] };
    }

    if (skillId === "stinger") {
        if (classId !== "brawler") throw new Error("Stinger is only available to the Brawler.");
        const player = GAME_STATE_AUTHORITY.getPlayerState();
        if (player.mp < 1) throw new Error("Stinger requires 1 MP.");
        const currentPlayer = BATTLE_AUTHORITY.getParticipant("player");
        if (!currentPlayer || currentPlayer.vitals?.hp <= 0) throw new Error("A defeated Brawler cannot use Stinger.");
        GAME_STATE_AUTHORITY.updatePlayer({ mp: player.mp - 1 });
        BATTLE_AUTHORITY.updateParticipant("player", { vitals: { ...currentPlayer.vitals, mp: player.mp - 1 } });
        const effects = [];
        let nextBaseDamage = 1;
        for (let jab = 0; jab < 4; jab += 1) {
            const targets = getLivingEnemies();
            if (targets.length === 0) break;
            const target = targets[Math.floor(Math.random() * targets.length)];
            if (Math.random() < 0.20) {
                const doubled = Math.random() < 0.40;
                const baseDamage = nextBaseDamage;
                const attackDamage = doubled ? baseDamage * 2 : baseDamage;
                const result = applyCombatDamage(target.id, attackDamage, "player", false, true, "soul");
                effects.push({ type: "stinger_hit", jab: jab + 1, targetId: target.id, damage: result.damage, baseDamage, doubled, doubleChance: 0.40, resistancePierced: true });
                nextBaseDamage += 1;
            } else {
                effects.push({ type: "stinger_miss", jab: jab + 1, targetId: target.id, damage: 0, hitChance: 0.20 });
            }
        }
        const landed = effects.filter(effect => effect.type === "stinger_hit").length;
        logCombat("Brawler used Stinger: " + landed + " of 4 rapid jabs landed; each successful jab increases the base damage of later jabs, with a Medium Chance to deal double damage.");
        return { outcome: landed > 0 ? "success" : "failed", turnConsumed: true, effects, resourceChanges: [{ resource: "mp", amount: -1 }] };
    }

    if (skillId === "crystallize") {
        if (classId !== "soul_etcher") throw new Error("Crystallize is only available to the Soul Etcher.");
        return resolveSoulEtcherCrystallize(action);
    }

    if (skillId === "process") {
        if (classId !== "soul_etcher") throw new Error("Process is only available to the Soul Etcher.");
        return resolveSoulEtcherProcess(action);
    }

    if (skillId === "prime") {
        if (classId !== "soul_etcher") throw new Error("Prime is only available to the Soul Etcher.");
        return resolveSoulEtcherPrimeDetonate();
    }

    if (skillId === "detonate") {
        if (classId !== "soul_etcher") throw new Error("Detonate is only available to the Soul Etcher.");
        return resolveSoulEtcherPrimeDetonate(true);
    }

    if (skillId === "re_genesis") {
        if (classId !== "soul_etcher") throw new Error("Re-Genesis is only available to the Soul Etcher.");
        return resolveSoulEtcherReGenesis();
    }

    if (skillId === "absorb") {
        if (classId !== "soul_etcher") throw new Error("Absorb is only available to the Soul Etcher.");
        const result = resolveSoulEtcherAbsorb("player", false);
        if (!result) throw new Error("Absorb requires at least one living Companion.");
        return {
            outcome: result.success ? "success" : "failed",
            turnConsumed: true,
            effects: [{ type: "soul_etcher_absorb", casterId: "player", targetId: result.targetId, success: result.success, damage: result.damage || 0, regenerationTurns: result.success ? 2 : 0 }],
            resourceChanges: result.success ? [] : [{ resource: "hp", amount: -2 }]
        };
    }

    if (skillId === "point") {
        if (classId !== "soul_etcher") throw new Error("Point is only available to the Soul Etcher.");
        const playerState = GAME_STATE_AUTHORITY.getPlayerState();
        const playerVitals = BATTLE_AUTHORITY.getParticipant("player")?.vitals;
        const currentHp = Number(playerVitals?.hp ?? playerState.hp);
        if (!Number.isFinite(currentHp) || currentHp <= 1) throw new Error("Point requires at least 2 Player HP.");
        const targetId = getActionTargetId(action);
        const target = targetId && BATTLE_AUTHORITY.getParticipant(targetId);
        if (!target || target.side !== "enemy" || Number(target.vitals?.hp) <= 0) throw new Error("Point requires a living enemy target.");
        const companionsBeforeCrystal = getSoulEtcherLivingCompanions();
        const pointCrystalInteraction = resolveSoulEtcherPointCrystal(target);
        const companions = getSoulEtcherLivingCompanions();
        const currentPlayer = BATTLE_AUTHORITY.getParticipant("player");
        const hp = Number(currentPlayer?.vitals?.hp) - 1;
        if (!currentPlayer || !Number.isFinite(hp) || hp < 1) throw new Error("Point requires at least 2 current Player HP.");
        GAME_STATE_AUTHORITY.updatePlayer({ hp });
        BATTLE_AUTHORITY.updateParticipant("player", { vitals: { ...currentPlayer.vitals, hp } });
        if (companionsBeforeCrystal.length > 0) {
            const effects = [];
            for (const companion of companions) {
                const latestTarget = BATTLE_AUTHORITY.getParticipant(targetId);
                if (!latestTarget || Number(latestTarget.vitals?.hp) <= 0) break;
                const damage = applyCombatDamage(targetId, 1, null, false, false, false);
                effects.push({ type: "companion_point_attack", actorId: companion.id, targetId, damage: damage.damage });
                logCombat("Point commanded " + companion.name + " to strike " + target.name + ": " + damage.damage + " damage.");
                if (damage.remainingHP <= 0) {
                    recordEnemyDefeat(targetId);
                    break;
                }
            }
            return { outcome: "success", turnConsumed: true, effects: [...(pointCrystalInteraction ? [{ type: "soul_etcher_point_crystal", targetId }] : []), ...effects], resourceChanges: [{ resource: "hp", amount: -1 }] };
        }
        const slot = findSoulEtcherFreeCompanionSlot();
        if (!slot) throw new Error("Point cannot place an Organelle because both Companion slots are occupied.");
        const organelle = createSoulEtcherClone("organelle", slot, {
            baseHpOverride: 2,
            createdAfterPlayerTurn: true,
            expiryTurnsRemaining: 3,
            bioResilienceBonusHp: hp * 0.5
        });
        const strikeDamage = Math.max(0, hp / 2);
        const strike = applyCombatDamage(targetId, strikeDamage, null, false, false, false);
        logCombat("Point generated an Organelle. It struck " + target.name + " for " + strike.damage +
            " damage and will enter Companion slot " + slot + " after the Player turn.");
        if (strike.remainingHP <= 0) recordEnemyDefeat(targetId);
        return {
            outcome: "success",
            turnConsumed: true,
            effects: [{ type: "point_organelle_strike", actorId: organelle.id, targetId, damage: strike.damage, entersCompanionSlotAfterPlayerTurn: true }],
            resourceChanges: [{ resource: "hp", amount: -1 }]
        };
    }

    if (skillId === "body_horror_heart") {
        if (classId !== "soul_etcher") throw new Error("The Body Horror Heart is only available to the Soul Etcher.");
        const currentPlayer = BATTLE_AUTHORITY.getParticipant("player");
        const currentHp = Number(currentPlayer?.vitals?.hp);
        if (!currentPlayer || !Number.isFinite(currentHp) || currentHp <= 1) throw new Error("The Heart requires at least 2 current Player HP.");
        const round = Number(TURN_AUTHORITY.getState().round) || 1;
        if (Number(currentPlayer?.metadata?.soulEtcherHeartCastRound) === round) {
            throw new Error("The Heart can only be used once per Player turn.");
        }
        const companions = getSoulEtcherLivingCompanions();
        let organelle = null;
        if (companions.length === 0) {
            const slot = findSoulEtcherFreeCompanionSlot();
            if (!slot) throw new Error("The Heart cannot create an Organelle because no Companion slot is available.");
            organelle = createSoulEtcherClone("organelle", slot);
        }
        const hp = currentHp - 1;
        GAME_STATE_AUTHORITY.updatePlayer({ hp });
        BATTLE_AUTHORITY.updateParticipant("player", {
            vitals: { ...currentPlayer.vitals, hp },
            metadata: { ...(currentPlayer.metadata || {}), soulEtcherHeartCastRound: round }
        });
        const healed = [];
        for (const companion of companions) {
            const latest = BATTLE_AUTHORITY.getParticipant(companion.id);
            if (!latest || Number(latest.vitals?.hp) <= 0) continue;
            const nextHp = Number(latest.vitals.hp) + 1;
            const metadata = { ...latest.metadata };
            if (metadata.soulEtcherClone === true && metadata.soulEtcherStage === "organelle") {
                metadata.organelleHpGained = Math.max(0, Number(metadata.organelleHpGained) || 0) + 1;
                metadata.organellePeakHp = Math.max(Number(metadata.organellePeakHp) || 2, nextHp);
            }
            BATTLE_AUTHORITY.updateParticipant(companion.id, {
                vitals: { ...latest.vitals, hp: nextHp },
                metadata
            });
            healed.push({ targetId: companion.id, amount: 1, hp: nextHp });
        }
        if (organelle) {
            logCombat("Body Horror Heart spent 1 Player HP and triggered Split Off, creating an Organelle in Companion slot " + organelle.metadata.companionSlot + ".");
        } else {
            logCombat("Body Horror Heart spent 1 Player HP and overhealed " + healed.length + " living Companion" + (healed.length === 1 ? "" : "s") + " by 1 HP each.");
        }
        finishBattleIfResolved();
        return {
            outcome: "success",
            turnConsumed: false,
            effects: [{
                type: organelle ? "body_horror_heart_split_off" : "body_horror_heart_overheal",
                playerHpCost: 1,
                organelleId: organelle?.id || null,
                companions: healed
            }],
            resourceChanges: [{ resource: "hp", amount: -1 }]
        };
    }

    if (skillId === "salpeter") {
        if (classId !== "mercenary") throw new Error("Salpeter is only available to the Mercenary's Bullet discipline.");
        const player = GAME_STATE_AUTHORITY.getPlayerState();
        if (player.mp < 2) throw new Error("Salpeter requires 2 MP.");
        const targetId = getActionTargetId(action);
        const target = targetId && BATTLE_AUTHORITY.getParticipant(targetId);
        const definition = target && getYomaDefinition(target.metadata?.yomaId);
        const category = definition?.combatCategory || target?.metadata?.combatCategory;
        if (!target || target.side !== "enemy" || target.vitals.hp <= 0 || String(category || "").toLowerCase() !== "unit") {
            throw new Error("Salpeter requires a living Unit-class enemy Yōma.");
        }
        GAME_STATE_AUTHORITY.updatePlayer({ mp: player.mp - 2 });
        const updated = BATTLE_AUTHORITY.updateParticipant(targetId, {
            vitals: { ...target.vitals, hp: 0 }
        });
        recordEnemyDefeat(targetId);
        logCombat("Mercenary used Salpeter: " + target.name + " was killed in one shot.");
        return {
            outcome: "success",
            turnConsumed: true,
            effects: [{ type: "instant_kill", targetId }],
            resourceChanges: [{ resource: "mp", amount: -2 }]
        };
    }

    throw new Error(`Class ability "${skillId}" is registered but its runtime effect is not yet implemented.`);
}

async function executePlayerSpell(action) {
    const skillId = String(action?.actionId || "").trim().toLowerCase();
    const activePlayer = BATTLE_AUTHORITY.getParticipant("player");
    if ((activePlayer?.conditions || []).some(condition => condition.type === "chamber_fool_seal" && Number(condition.remainingTurns) > 0)) {
        logCombat("The Fool sealed the Player's abilities. The attempted action was lost.");
        return { outcome: "failed", turnConsumed: true, effects: [{ type: "abilities_sealed" }], resourceChanges: [] };
    }
    const targetId = getActionTargetId(action);
    const player = GAME_STATE_AUTHORITY.getPlayerState();
    const battlePlayer = BATTLE_AUTHORITY.getParticipant("player");
    if (!battlePlayer || battlePlayer.vitals?.hp <= 0) {
        throw new Error("The Player cannot cast a Spell while defeated.");
    }

    if (skillId === "restore") {
        if (player.mp < 2) throw new Error("Restore requires 2 MP.");
        const healed = Math.min(4, player.maxHp - player.hp);
        GAME_STATE_AUTHORITY.updatePlayer({ mp: player.mp - 2, hp: player.hp + healed });
        BATTLE_AUTHORITY.updateParticipant("player", {
            vitals: { ...battlePlayer.vitals, hp: player.hp + healed, mp: player.mp - 2 }
        });
        logCombat("Player cast Restore: " + healed + " HP restored.");
        GAME_STATE_AUTHORITY.incrementSession("spellsCast");
        return {
            outcome: "success", turnConsumed: true,
            effects: [{ type: "heal", targetId: "player", amount: healed }],
            resourceChanges: [{ resource: "mp", amount: -2 }, { resource: "hp", amount: healed }]
        };
    }

    if (skillId === "renew") {
        const target = targetId && BATTLE_AUTHORITY.getParticipant(targetId);
        if (!target || target.side !== "party" || target.id === "dog" ||
            target.category !== "unit" || !target.metadata?.profileId || target.vitals?.hp <= 0) {
            throw new Error("Renew requires one living friendly Charm Yōma. Dog and class-based Companions are ineligible.");
        }
        const healed = player.maxHp * 0.30;
        if (CHARM_YOMA_AUTHORITY.getRegisteredYomaById(target.id)) {
            CHARM_YOMA_AUTHORITY.removeSummonedYoma(target.id);
        } else {
            BATTLE_AUTHORITY.removeParticipant(target.id);
        }
        const nextHp = Math.min(player.maxHp, player.hp + healed);
        GAME_STATE_AUTHORITY.updatePlayer({ hp: nextHp });
        BATTLE_AUTHORITY.updateParticipant("player", {
            vitals: { ...battlePlayer.vitals, hp: nextHp }
        });
        logCombat("Player cast Renew, consumed " + target.name + ", and restored " + (nextHp - player.hp) + " HP.");
        GAME_STATE_AUTHORITY.incrementSession("spellsCast");
        return {
            outcome: "success", turnConsumed: true,
            effects: [{ type: "consume_companion", targetId }, { type: "heal", targetId: "player", amount: nextHp - player.hp }],
            resourceChanges: [{ resource: "hp", amount: nextHp - player.hp }]
        };
    }

    if (skillId === "embolden") {
        const recipients = BATTLE_AUTHORITY.getParticipants("party").filter(participant =>
            participant.id !== "player" && participant.vitals?.hp > 0
        );
        for (const companion of recipients) {
            BATTLE_AUTHORITY.updateParticipant(companion.id, {
                conditions: [...(companion.conditions || []).filter(condition => condition.type !== "embolden"),
                    { type: "embolden", sourceId: "player", damageBonus: 1, remainingTurns: 1 }]
            });
        }
        logCombat("Player cast Embolden: all friendly Companions gain +1 damage during their next turn.");
        GAME_STATE_AUTHORITY.incrementSession("spellsCast");
        return {
            outcome: "success", turnConsumed: true,
            effects: recipients.map(participant => ({ type: "damage_bonus", targetId: participant.id, amount: 1, duration: "next_companion_turn" })),
            resourceChanges: []
        };
    }

    if (skillId === "vigilance" || skillId === "inspired") {
        const conditionType = skillId;
        const condition = skillId === "vigilance"
            ? { type: conditionType, sourceId: "player", chancePerHit: 0.50, remainingTurns: 1 }
            : { type: conditionType, sourceId: "player", damageBonus: 1, mpPerTurn: 1, remainingTurns: 2 };
        BATTLE_AUTHORITY.updateParticipant("player", {
            conditions: [...(battlePlayer.conditions || []).filter(entry => entry.type !== conditionType), condition]
        });
        logCombat(skillId === "vigilance"
            ? "Player cast Vigilance: each incoming hit has an independent 50% chance to be dodged for 1 turn."
            : "Player cast Inspired: +1 MP per turn and +1 damage for 2 turns.");
        GAME_STATE_AUTHORITY.incrementSession("spellsCast");
        return {
            outcome: "success", turnConsumed: true,
            effects: [{ type: conditionType, targetId: "player", duration: condition.remainingTurns }],
            resourceChanges: []
        };
    }

    if (skillId === "entice" || skillId === "enthrall") {
        const target = targetId && BATTLE_AUTHORITY.getParticipant(targetId);
        if (!target || target.side !== "enemy" || target.vitals?.hp <= 0) {
            throw new Error(skillId + " requires one living enemy target.");
        }
        const success = Math.random() < 0.20;
        if (success) {
            const type = skillId;
            BATTLE_AUTHORITY.updateParticipant(target.id, {
                conditions: [...(target.conditions || []).filter(condition =>
                    condition.type !== "entice" && condition.type !== "enthrall"),
                    { type, sourceId: "player", persistentUntilDeath: true }]
            });
            logCombat("Player cast " + (skillId === "entice" ? "Entice" : "Enthrall") + " on " + target.name + ".");
        } else {
            logCombat(skillId + " failed to affect " + target.name + ".");
        }
        GAME_STATE_AUTHORITY.incrementSession("spellsCast");
        return {
            outcome: success ? "success" : "missed",
            turnConsumed: true,
            effects: success ? [{ type: skillId, targetId, persistsUntil: "target_death" }] : [],
            resourceChanges: []
        };
    }

    throw new Error(`Spell "${skillId}" is registered but its runtime effect is not implemented.`);
}

function applyDogBite(targetId) {
    const dogState = GAME_STATE_AUTHORITY.getDogState();
    if (dogState.form < 3) return 0;

    const dog = BATTLE_AUTHORITY.getParticipant("dog");
    const target = BATTLE_AUTHORITY.getParticipant(targetId);
    if (
        !dog ||
        dog.vitals?.hp <= 0 ||
        !target ||
        target.side !== "enemy" ||
        target.vitals?.hp <= 0
    ) {
        return 0;
    }

    const bite = applyCombatDamage(targetId, 1, "dog");
    if (bite.damage > 0) {
        logCombat("Dog followed the Player's hit with Bite: 1 damage to " + target.name + ".");
    }
    return bite.damage;
}

let accessoryCompanionKillRound = null;
let accessoryCompanionKillEncounterId = null;
let accessoryPlayerHealKey = null;
const accessoryCompanionHealKeys = new Set();
function getAccessoryCompanions() {
    return BATTLE_AUTHORITY.getParticipants("party").filter(p => p.id !== "player" &&
        (p.id === "dog" || p.id === "hound" || p.category === "unit" || p.category === "companion"));
}
function isAccessoryInscriptionActive(item) {
    const round = TURN_AUTHORITY.getState().round;
    const battle = BATTLE_AUTHORITY.getState();
    const encounterId = battle.encounterId || battle.metadata?.encounterId || "active";
    const player = GAME_STATE_AUTHORITY.getPlayerState();
    const companions = getAccessoryCompanions();
    const suffix = item.inscriptionSuffix;
    if (suffix === "Yours") return player.maxHp > 0 && player.hp <= player.maxHp * 0.5;
    if (suffix === "For You") return companions.every(p => Number(p.vitals?.hp) <= 0);
    if (suffix === "With You") return round >= 1 && round <= 2;
    if (suffix === "Of The Day") return player.maxHp > 0 && player.hp < player.maxHp * 0.5;
    if (suffix === "For A Time") return accessoryCompanionKillEncounterId === encounterId && accessoryCompanionKillRound === round;
    if (suffix === "For Now") return companions.some(p => Number(p.vitals?.hp) > 0 && Number(p.vitals?.maxHp) > 0 &&
        Math.abs(Number(p.vitals.hp) / Number(p.vitals.maxHp) - 0.5) < 0.001);
    return false;
}
function getAccessoryInscriptionModifiers({ source, target } = {}) {
    let outgoingDamageBonus = 0;
    let incomingDamageReduction = 0;
    if (source?.id === "player") {
        outgoingDamageBonus += getActiveAccessoryInscriptionCount("player", "Madly") * 2;
        outgoingDamageBonus += getActiveAccessoryInscriptionCount("companion", "Dream");
        outgoingDamageBonus -= getActiveAccessoryInscriptionCount("companion", "Remembrance");
    } else if (source?.side === "party") {
        outgoingDamageBonus += getActiveAccessoryInscriptionCount("companion", "Remembrance");
        outgoingDamageBonus += getActiveAccessoryInscriptionCount("companion", "Dream") * 2;
    }
    if (target?.id === "player") incomingDamageReduction = getActiveAccessoryInscriptionCount("player", "Eternally");
    return { outgoingDamageBonus, incomingDamageReduction };
}

function getActiveAccessoryInscriptionCount(family, prefix) {
    return GAME_STATE_AUTHORITY.getEquipment().filter(item =>
        String(item.category || item.type || item.itemType || "").toUpperCase() === "ACCESSORY" &&
        item.inscriptionFamily === family && item.inscriptionPrefix === prefix && isAccessoryInscriptionActive(item)).length;
}
function markAccessoryCompanionKill() {
    const battle = BATTLE_AUTHORITY.getState();
    accessoryCompanionKillEncounterId = battle.encounterId || battle.metadata?.encounterId || "active";
    accessoryCompanionKillRound = TURN_AUTHORITY.getState().round + 1;
}
function resolveAccessoryPlayerTurn(phase) {
    const battle = BATTLE_AUTHORITY.getState();
    const encounterId = battle.encounterId || battle.metadata?.encounterId || "active";
    const key = encounterId + ":" + phase.round;
    if (accessoryPlayerHealKey === key) return;
    accessoryPlayerHealKey = key;
    const healing = getActiveAccessoryInscriptionCount("player", "Only");
    if (healing <= 0) return;
    const player = GAME_STATE_AUTHORITY.getPlayerState();
    const hp = Math.min(player.maxHp, player.hp + healing);
    if (hp <= player.hp) return;
    GAME_STATE_AUTHORITY.updatePlayer({ hp });
    const participant = BATTLE_AUTHORITY.getParticipant("player");
    if (participant) BATTLE_AUTHORITY.updateParticipant("player", { vitals: { ...participant.vitals, hp, maxHp: player.maxHp } });
}
function resolveAccessoryCompanionTurn(companion) {
    const battle = BATTLE_AUTHORITY.getState();
    const encounterId = battle.encounterId || battle.metadata?.encounterId || "active";
    const round = TURN_AUTHORITY.getState().round;
    const key = encounterId + ":" + round + ":" + companion.id;
    if (accessoryCompanionHealKeys.has(key)) return;
    accessoryCompanionHealKeys.add(key);
    const healing = getActiveAccessoryInscriptionCount("companion", "Hope");
    if (healing <= 0) return;
    const current = BATTLE_AUTHORITY.getParticipant(companion.id);
    const hp = Number(current?.vitals?.hp), maxHp = Number(current?.vitals?.maxHp);
    if (!current || hp <= 0 || maxHp <= 0 || hp >= maxHp) return;
    const nextHp = Math.min(maxHp, hp + healing);
    if (current.id === "dog") GAME_STATE_AUTHORITY.updateDog({ hp: nextHp });
    if (current.id === "hound") updateHound({ hp: nextHp });
    BATTLE_AUTHORITY.updateParticipant(current.id, { vitals: { ...current.vitals, hp: nextHp } });
}
function getAccessoryAdjustedPlayerMpCost(baseCost) {
    return Math.max(0, Number(baseCost) - getActiveAccessoryInscriptionCount("companion", "Hope"));
}

function getPlayerDamageStatBonus(statKey) {
    const stats = GAME_STATE_AUTHORITY.getPlayerState()?.stats || {};
    const wit = Math.max(0, Number(stats.wit) || 0);
    const soul = Math.max(0, Number(stats.soul) || 0);
    const might = Math.max(0, Number(stats.might) || 0);
    const humanity = Math.max(0, Number(stats.humanity) || 0);
    switch (String(statKey || "").toLowerCase()) {
        case "wit":
        case "spell": return wit * 0.5;
        case "soul":
        case "discipline": return wit * 0.5 + might * 0.20;
        case "might":
        case "class": return might * 0.25;
        case "companion": return soul * 0.25;
        // Dog's Light Embody retains its separately documented Humanity × 0.10 bonus.
        case "humanity": return humanity * 0.10;
        default: return 0;
    }
}

function releaseBrawlerCounter(stage, attackerId, reason = "gauge") {
    const player = BATTLE_AUTHORITY.getParticipant("player");
    if (!player) return { damage: 0 };
    const damage = Math.max(1, Math.min(3, Number(stage) || 1)) * 2;
    const existingAthletics = (player.conditions || []).find(condition => condition.type === "brawler_athletics");
    const conditions = reason === "manual_guard"
        ? []
        : (player.conditions || []).filter(condition =>
            !["brawler_stance", "brawler_athletics", "brawler_malice"].includes(condition.type)
        );
    conditions.push({ type: "brawler_stance", sourceId: "player", stance: "neutral" });
    conditions.push({ type: "brawler_neutral_initialized", sourceId: "player" });
    if (reason === "athletics" && existingAthletics) conditions.push(existingAthletics);
    if (["guard", "excessive_force", "manual_guard"].includes(reason)) conditions.push({ type: "brawler_guard_cooldown", sourceId: "player", remainingTurns: 2, createdRound: TURN_AUTHORITY.getState().round });
    BATTLE_AUTHORITY.updateParticipant("player", { conditions });
    let result = { damage: 0 };
    const attacker = attackerId ? BATTLE_AUTHORITY.getParticipant(attackerId) : null;
    if (attacker && attacker.side === "enemy" && attacker.vitals?.hp > 0) {
        result = applyCombatDamage(attacker.id, damage, "player", false, false, false, true);
    }
    logCombat("Brawler released " + (reason === "excessive_force" ? "Stage 1 Counter" : "Stage " + Math.max(1, Math.min(3, Number(stage) || 1)) + " Counter") + " for " + damage + " damage.");
    return result;
}

function applyCombatDamage(targetId, baseAmount, sourceActorId = null, suppressWildInstinct = false, pierceResistance = false, damageStat = null, ignoreBrawlerOutgoing = false, damageMultiplier = 1) {
    let target = BATTLE_AUTHORITY.getParticipant(targetId);
    if (!target || !Number.isFinite(target.vitals?.hp) || target.vitals.hp <= 0) {
        return { damage: 0, remainingHP: target?.vitals?.hp ?? null };
    }

    const source = sourceActorId ? BATTLE_AUTHORITY.getParticipant(sourceActorId) : null;
    const sourceConditions = Array.isArray(source?.conditions) ? source.conditions : [];
    if (source?.id === "player" && target.side === "enemy" &&
        sourceConditions.some(condition => condition.type === "spellbook_condition" && condition.conditionId === "confused") &&
        Math.random() < (Number(getSkillRules("confused")?.effect?.chance) || 0)) {
        const friendlyYoma = BATTLE_AUTHORITY.getParticipants("party").filter(participant =>
            participant.id !== "player" && participant.vitals?.hp > 0 &&
            (participant.metadata?.yomaOrigin === true || participant.category === "unit" || participant.category === "companion") &&
            participant.vitals?.targetable !== false && participant.metadata?.targetable !== false
        );
        if (friendlyYoma.length > 0) {
            target = friendlyYoma[Math.floor(Math.random() * friendlyYoma.length)];
            targetId = target.id;
            logCombat("Confused caused the Player's attack to strike " + target.name + " instead.");
        }
    }
    const targetConditions = Array.isArray(target.conditions) ? target.conditions : [];
    let gamblerTakeCoverOutcome = null;
    const empress = target.id === "player" && source?.side === "enemy" &&
        targetConditions.some(condition => condition.type === "chamber_empress" && Number(condition.remainingTurns) > 0);
    if (empress) {
        const alternate = BATTLE_AUTHORITY.getParticipants("party").find(participant =>
            participant.id !== "player" && participant.vitals?.hp > 0 && participant.vitals?.targetable !== false &&
            participant.metadata?.targetable !== false
        );
        if (!alternate) return { damage: 0, remainingHP: target.vitals.hp, ignored: true };
        return applyCombatDamage(alternate.id, baseAmount, sourceActorId, suppressWildInstinct, pierceResistance, damageStat);
    }
    const resolvedDamageStat = damageStat === false ? null : damageStat || (source?.side === "party" && source.id !== "player" ? "companion" : null);
    let outgoingDamage = baseAmount + (resolvedDamageStat ? getPlayerDamageStatBonus(resolvedDamageStat) : 0);
    if (source?.side === "enemy") {
        const concussed = sourceConditions.find(condition => condition.type === "brawler_concussed");
        outgoingDamage = Math.max(0, outgoingDamage - Math.max(0, Number(concussed?.stacks) || 0));
    }
    const playerInscription = source?.id === "player" ? {
        madly: getActiveAccessoryInscriptionCount("player", "Madly"),
        remembrance: getActiveAccessoryInscriptionCount("companion", "Remembrance"),
        dream: getActiveAccessoryInscriptionCount("companion", "Dream")
    } : null;
    const companionInscription = source?.side === "party" && source.id !== "player" ? {
        remembrance: getActiveAccessoryInscriptionCount("companion", "Remembrance"),
        dream: getActiveAccessoryInscriptionCount("companion", "Dream")
    } : null;
    if (playerInscription) outgoingDamage = Math.max(0, outgoingDamage +
        playerInscription.madly * 2 + playerInscription.dream - playerInscription.remembrance);
    if (companionInscription) outgoingDamage += companionInscription.remembrance + companionInscription.dream * 2;
    const sourceStance = sourceConditions.find(condition => condition.type === "brawler_stance");
    if (!ignoreBrawlerOutgoing && source?.id === "player" && sourceStance?.stance === "guard") {
        outgoingDamage = Math.max(0, outgoingDamage - (1 + Math.max(0, Number(sourceStance.turnsActive) || 0)));
    }
    if (source?.id === "player" && sourceStance?.stance === "killer") {
        const kills = Math.max(0, Number(GAME_STATE_AUTHORITY.getPlayerState()?.kills) || 0);
        outgoingDamage += kills * 0.01;
    }
    if (source?.id === "player") {
        outgoingDamage += sourceConditions
            .filter(condition => condition.type === "chamber_devil" || condition.type === "chamber_fool_bonus")
            .reduce((total, condition) => total + (Number(condition.damageBonus) || 0), 0);
    }
    for (const condition of sourceConditions) {
        if (condition.type === "inspired" || condition.type === "embolden" || condition.type === "hound_wolf_frenzy") outgoingDamage += Number(condition.damageBonus) || 0;
        if (condition.type === "adrenaline" && (condition.classAbilitiesOnly !== true || resolvingPlayerClassAbility)) outgoingDamage += Number(condition.damageBonus) || 0;
        if (condition.type === "subsume_frenzy") outgoingDamage *= Number(condition.damageMultiplier) || 2;
    }
    const dosaPlayerState = GAME_STATE_AUTHORITY.getPlayerState();
    const dosaBalance = dosaPlayerState.dosaBalance || {};
    const dosaDarkDominant = String(dosaPlayerState.class || "").toLowerCase() === "dosa" &&
        Number(dosaBalance.dark) > Number(dosaBalance.light);
    if (dosaDarkDominant && source?.id === "dog" && target.side === "enemy") outgoingDamage += 1;
    if (dosaDarkDominant && target.id === "dog" && source?.side === "enemy") outgoingDamage = Math.max(0, outgoingDamage - 1);
    const dogEmbody = source?.id === "dog"
        ? sourceConditions.find(condition => condition.type === "dog_embody")
        : null;
    if (dogEmbody && target.side === "enemy") {
        if (dogEmbody.dominance === "light") outgoingDamage += getPlayerDamageStatBonus("humanity");
        else if (dogEmbody.dominance === "dark") outgoingDamage += 1;
    }
    const sadFluteActive = BATTLE_AUTHORITY.getParticipants("party").some(participant =>
        participant.metadata?.profileId === "sad_flute" &&
        Number(participant.vitals?.hp) > 0
    );
    if (source?.side === "party" && source.id !== "player" && sadFluteActive) outgoingDamage *= 2;
    if (source && source.side === "party" && source.id !== "player" && target.side === "enemy" && targetConditions.some(condition => condition.type === "mark")) outgoingDamage += 1;
    if (source?.id === "player" && sourceConditions.some(condition => condition.type === "spellbook_condition" && condition.conditionId === "frenzied")) outgoingDamage *= Number(getSkillRules("frenzied")?.effect?.outgoingDamageMultiplier) || 1;
    const currentCombatRound = Number(TURN_AUTHORITY.getState().round) || 1;
    if (source?.side === "party" && source.id !== "player" && TURN_AUTHORITY.isDogTurn() &&
        Number(source.metadata?.soulEtcherPrimeDamageBonusRound) === currentCombatRound) {
        outgoingDamage += 1;
    }
    outgoingDamage *= Math.max(1, Number(damageMultiplier) || 1);
    if (target.id === "player") {
        const houndGuard = targetConditions.find(condition => condition.type === "hound_bodyguard");
        if (houndGuard) {
            const hound = getHoundState();
            if (hound.hp > 0) {
                const houndDamage = Math.max(0, Number(outgoingDamage) || 0);
                updateHound({ hp: Math.max(0, hound.hp - houndDamage) });
                const latestPlayer = BATTLE_AUTHORITY.getParticipant("player");
                if (latestPlayer) BATTLE_AUTHORITY.updateParticipant("player", {
                    conditions: (latestPlayer.conditions || []).filter(condition => condition.type !== "hound_bodyguard")
                });
                logCombat("Hound intercepted the next blow for Hunter, taking " + houndDamage + " damage.");
                if (getHoundState().hp <= 0) logCombat("Hound was knocked out while protecting Hunter.");
                return { damage: 0, remainingHP: target.vitals.hp, redirected: true, targetId: "hound", houndDamage };
            }
            const latestPlayer = BATTLE_AUTHORITY.getParticipant("player");
            if (latestPlayer) BATTLE_AUTHORITY.updateParticipant("player", {
                conditions: (latestPlayer.conditions || []).filter(condition => condition.type !== "hound_bodyguard")
            });
        }
    if (target.id === "player" && outgoingDamage > 0) {
        const takeCover = targetConditions.find(condition => condition.type === "gambler_take_cover");
        if (takeCover) {
            const latestPlayer = BATTLE_AUTHORITY.getParticipant("player");
            if (latestPlayer) BATTLE_AUTHORITY.updateParticipant("player", {
                conditions: (latestPlayer.conditions || []).filter(condition => condition.type !== "gambler_take_cover")
            });
            const chance = Math.max(0, Math.min(1, Number(takeCover.chance) || MEDIUM_CHANCE));
            if (Math.random() < chance) {
                gamblerTakeCoverOutcome = "evaded";
                queueGamblerTakeCoverEffect("judgement");
                logCombat("Take Cover succeeded: Gambler evaded the incoming damage instance.");
                return { damage: 0, remainingHP: target.vitals.hp, dodged: true, takeCover: true };
            }
            gamblerTakeCoverOutcome = "exposed";
            logCombat("Take Cover failed: Gambler remained exposed to the incoming damage instance.");
        }
    }

        const vigilance = targetConditions.find(condition =>
            condition.type === "vigilance" && Number(condition.remainingTurns) > 0
        );
        if (vigilance && Math.random() < Number(vigilance.chancePerHit ?? 0.50)) {
            if (gamblerTakeCoverOutcome) queueGamblerTakeCoverEffect("judgement");
            logCombat("Vigilance dodged an incoming hit.");
            return { damage: 0, remainingHP: target.vitals.hp, dodged: true };
        }
    }

    const spectreActive = BATTLE_AUTHORITY.getParticipants("party").some(participant =>
        participant.metadata?.profileId === "spectre" &&
        Number(participant.vitals?.hp) > 0
    );
    const shield = targetConditions.find(condition => condition.type === "shield" && condition.remainingTurns > 0);
    const ironhide = targetConditions.find(condition => condition.type === "ironhide" && Number(condition.remainingTurns) > 0);
    const chamberTower = targetConditions.find(condition => condition.type === "chamber_tower" && Number(condition.remainingTurns) > 0);
    const guard = target.side === "party" && targetConditions.find(condition =>
        condition.type === "guard" && condition.remainingTurns > 0
    );
    const targetStance = target.id === "player" ? targetConditions.find(condition => condition.type === "brawler_stance") : null;
    const guardStanceActive = targetStance?.stance === "guard";
    const killerStanceActive = targetStance?.stance === "killer";
    const athletics = target.id === "player" ? targetConditions.find(condition =>
        condition.type === "brawler_athletics" && Number(condition.remainingTurns) > 0
    ) : null;
    let stanceAdjustedDamage = outgoingDamage;
    if (killerStanceActive) stanceAdjustedDamage += 2;
    if (athletics && source?.side === "enemy" && Math.random() < 0.20) {
        logCombat("Brawler's Athletics completely evaded the incoming attack.");
        return { damage: 0, remainingHP: target.vitals.hp, dodged: true };
    }
    const athleticsCounterRelease = Boolean(athletics && source?.side === "enemy");
    const killerMpRedirect = killerStanceActive && stanceAdjustedDamage >= 5 && source?.side === "enemy";
    const afterSpectre = spectreActive ? Math.max(0, stanceAdjustedDamage - 1) : stanceAdjustedDamage;
    const spellbookStalwart = target.id === "player" && targetConditions.some(condition => condition.type === "spellbook_condition" && condition.conditionId === "stalwart");
    const stalwartReduction = spellbookStalwart ? Math.max(0, Number(getSkillRules("stalwart")?.effect?.amount) || 0) : 0;
    const spellbookFrenzied = target.id === "player" && targetConditions.some(condition => condition.type === "spellbook_condition" && condition.conditionId === "frenzied");
    const spellbookCurseWord = target.id === "player" && targetConditions.some(condition => condition.type === "spellbook_condition" && condition.conditionId === "curse_word");
    const afterFlatReduction = Math.max(0, afterSpectre -
        (Number(shield?.incomingDamageReduction) || 0) -
        (Number(chamberTower?.incomingDamageReduction) || 0) -
        (target.id === "player" ? getActiveAccessoryInscriptionCount("player", "Eternally") : 0) -
        stalwartReduction);
    const mitigatedDamage = afterFlatReduction *
        (shield?.incomingDamageMultiplier ?? 1) *
        (ironhide?.incomingDamageMultiplier ?? 1) *
        (spellbookFrenzied ? Number(getSkillRules("frenzied")?.effect?.incomingDamageMultiplier) || 1 : 1) *
        (spellbookCurseWord ? Number(getSkillRules("curse_word")?.effect?.incomingDamageMultiplier) || 1 : 1);
    const brace = target.id === "dog" ? targetConditions.find(condition => condition.type === "brace_active" && Number(condition.remainingTurns) > 0) : null;
    let damage = guardStanceActive
        ? (mitigatedDamage > 0 ? (mitigatedDamage <= 3 ? 1 : mitigatedDamage - 3) : 0)
        : pierceResistance && target.side === "enemy" ? Math.max(0, outgoingDamage)
        : guard ? Math.min(guard.maxIncomingDamage || 1, mitigatedDamage)
        : killerMpRedirect ? 0 : mitigatedDamage;
    let dosaMirrorReflection = 0;
    let dosaMirrorMultiplier = 1;
    if (target.side === "party" && source?.side === "enemy") {
        const mirrorState = getDosaCommandState();
        if (mirrorState?.mirrorArmed === true) {
            const splitDamage = Math.max(0, damage) / 2;
            damage = splitDamage;
            dosaMirrorMultiplier = Math.max(1, Number(mirrorState.armedReflectMultiplier) || 1);
            dosaMirrorReflection = splitDamage * dosaMirrorMultiplier;
            const resetStrength = dosaMirrorMultiplier >= 6 || Number(mirrorState.mirrorCharges) <= 0;
            updateDosaCommandState({
                mirrorArmed: false,
                armedReflectMultiplier: 1,
                ...(resetStrength ? { reflectMultiplier: 1, successfulDogHits: 0 } : {})
            });
        }
    }
    if (target.id === "player" && damage > 0) {
        const substitution = resolveSoulEtcherSubstitution(damage, sourceActorId);
        if (substitution) {
            logCombat("Substitution redirected " + substitution.damage + " incoming damage to " + substitution.actorName + ".");
            return { damage: 0, remainingHP: target.vitals.hp, redirected: true, substitution: true, substituteId: substitution.actorId };
        }
    }
    if (target.id === "player" && damage > 0) {
        const might = Math.max(0, Number(GAME_STATE_AUTHORITY.getPlayerState()?.stats?.might) || 0);
        damage *= 1 - Math.min(1, might * 0.0001);
    }
    let hp = Math.max(0, target.vitals.hp - damage);
    if (killerMpRedirect) hp = target.vitals.hp;
    let resolvedTargetConditions = targetConditions;
    const bakanekoCoinIndex = target.id === "player"
        ? targetConditions.findIndex(condition => condition.type === "dosa_bakaneko_coin")
        : -1;
    if (target.id === "player" && source?.side === "enemy" && bakanekoCoinIndex >= 0) {
        const bakanekoCoin = targetConditions[bakanekoCoinIndex];
        const criticalHp = Math.max(0, Number(target.vitals.maxHp) || Number(GAME_STATE_AUTHORITY.getPlayerState()?.maxHp) || 0) * 0.2;
        if (bakanekoCoin.rolled === true) {
            if (hp <= 0) hp = 1;
        } else if (damage > 0 && hp < criticalHp) {
            if (Math.random() < MEDIUM_CHANCE) {
                resolvedTargetConditions = targetConditions.map((condition, index) =>
                    index === bakanekoCoinIndex ? { ...condition, rolled: true } : condition
                );
                if (hp <= 0) hp = 1;
                logCombat("Bakaneko Coin transformed fatal fortune: the Player survived the Enemy turn.");
            } else {
                resolvedTargetConditions = targetConditions.filter((condition, index) => index !== bakanekoCoinIndex);
                logCombat("Bakaneko Coin dissolved without reversing the Player's misfortune.");
            }
        }
    }
    let enteredDogHibernation = target.id === "dog" && hp <= 0;
    if (target.id === "player" && killerMpRedirect) {
        const playerState = GAME_STATE_AUTHORITY.getPlayerState();
        const mp = Math.max(0, Number(playerState.mp) - stanceAdjustedDamage);
        GAME_STATE_AUTHORITY.updatePlayer({ mp });
        const latest = BATTLE_AUTHORITY.getParticipant("player");
        const conditions = (latest?.conditions || []).filter(condition =>
            !["brawler_stance", "brawler_athletics"].includes(condition.type)
        );
        conditions.push({ type: "brawler_stance", sourceId: "player", stance: "neutral" });
        conditions.push({ type: "brawler_neutral_initialized", sourceId: "player" });
        BATTLE_AUTHORITY.updateParticipant("player", {
            vitals: { ...latest.vitals, hp, mp },
            conditions
        });
        logCombat("Killer's excessive hit redirected " + stanceAdjustedDamage + " damage to MP; Brawler returned to Neutral.");
        return { damage: 0, mpDamage: stanceAdjustedDamage, remainingHP: hp, redirected: true };
    }
    if (target.id === "player") GAME_STATE_AUTHORITY.updatePlayer({ hp });
    else if (target.id === "dog") GAME_STATE_AUTHORITY.updateDog({
        hp,
        ...(enteredDogHibernation ? { hibernating: true, hibernationTurnsRemaining: 2 } : {})
    });
    else if (target.id === "hound") updateHound({ hp });
    if (target.id === "dog") {
        BATTLE_AUTHORITY.updateParticipant("dog", {
            vitals: { ...target.vitals, hp },
            conditions: [
                ...targetConditions.filter(condition => !["brace_active", "dog_hibernating"].includes(condition.type)),
                ...(enteredDogHibernation
                    ? [{ type: "dog_hibernating", sourceId: "dog", remainingTurns: 2 }]
                    : brace ? [brace] : [])
            ]
        });
        if (enteredDogHibernation) logCombat("Dog took fatal damage and entered Hibernate.");
        if (damage > 0 && brace) void resolveDogBraceDamageReaction({ targetId: "dog", damage, remainingHP: hp });
    } else {
        const bioResilienceRemaining = Math.max(0, Number(target.metadata?.soulEtcherBioResilienceHpRemaining) || 0);
        const bioResilienceSpent = Math.min(bioResilienceRemaining, Math.max(0, Number(damage) || 0));
        const metadata = bioResilienceRemaining > 0
            ? { ...target.metadata, soulEtcherBioResilienceHpRemaining: bioResilienceRemaining - bioResilienceSpent }
            : target.metadata;
        const conditions = bioResilienceRemaining > 0 && bioResilienceRemaining - bioResilienceSpent <= 0
            ? resolvedTargetConditions.filter(condition => condition.type !== "bio_resilience")
            : resolvedTargetConditions;
        BATTLE_AUTHORITY.updateParticipant(target.id, {
            vitals: { ...target.vitals, hp },
            ...(metadata ? { metadata } : {}),
            ...(conditions !== targetConditions ? { conditions } : {})
        });
    }
    if (hp <= 0 && target.side === "party" && target.id !== "player") {
        resolveSoulEtcherPrimedCompanionDeath(target.id, source?.id || null);
    }
    if (target.metadata?.soulEtcherClone === true && hp <= 0) {
        removeSoulEtcherCloneOnDeath(target.id);
    }
    if (dosaMirrorReflection > 0 && source?.side === "enemy" && source.vitals?.hp > 0) {
        const reflected = applyCombatDamage(source.id, dosaMirrorReflection, null, true, false, false);
        logCombat("Mirror reflected " + reflected.damage + " damage at " + source.name + " (x" + dosaMirrorMultiplier + ").");
    }
    if (damage > 0 && source?.id === "dog" && target.side === "enemy") {
        const mirrorState = getDosaCommandState();
        if (mirrorState && Number(mirrorState.mirrorCharges) > 0) {
            const nextMultiplier = Number(mirrorState.reflectMultiplier) >= 3 ? 6 : 3;
            updateDosaCommandState({
                reflectMultiplier: nextMultiplier,
                successfulDogHits: Math.max(0, Number(mirrorState.successfulDogHits) || 0) + 1,
                ...(mirrorState.mirrorArmed === true ? { armedReflectMultiplier: nextMultiplier } : {})
            });
        }
    }
    if (target.id === "player" && damage > 0 && gamblerTakeCoverOutcome === "exposed") {
        queueGamblerTakeCoverEffect("tower");
    }
    if (target.id === "player" && damage > 0 &&
        String(GAME_STATE_AUTHORITY.getPlayerState()?.class || "").toLowerCase() === "gambler") {
        const latestPlayer = BATTLE_AUTHORITY.getParticipant("player");
        if (latestPlayer) {
            BATTLE_AUTHORITY.updateParticipant("player", {
                conditions: [
                    ...(latestPlayer.conditions || []).filter(condition => condition.type !== "coin_toss"),
                    { type: "coin_toss", sourceId: "player", result: "tails", remainingTurns: 2, bluffSuccessChance: 0.5, automatic: true }
                ]
            });
        }
        abilityCooldowns.set("coin_toss", TURN_AUTHORITY.getState().round + 2);
        logCombat("Damage triggered Coin Toss Tails automatically. Its escape effect is active, and the normal Coin Toss skill is on a 1-turn cooldown.");
    }
    if (damage > 0 && target.side === "party" && target.id !== "player") loadSharpshooterRound("devil");
    if (damage >= 3 && target.id === "player") loadSharpshooterRound("judgement");
    if (target.id === "player" && guardStanceActive && damage > 0) {
        const latestTarget = BATTLE_AUTHORITY.getParticipant("player");
        if (latestTarget) {
            const conditions = [...(latestTarget.conditions || [])];
            const stanceIndex = conditions.findIndex(condition => condition.type === "brawler_stance" && condition.stance === "guard");
            if (stanceIndex >= 0) {
                const previousGauge = Math.max(0, Number(conditions[stanceIndex].cumulativeDamage) || 0);
                const nextGauge = Math.min(3, previousGauge + 1);
                conditions[stanceIndex] = {
                    ...conditions[stanceIndex],
                    cumulativeDamage: nextGauge
                };
                BATTLE_AUTHORITY.updateParticipant("player", { conditions });
                if (previousGauge < 3 && nextGauge >= 3) {
                    const counterTarget = source?.side === "enemy" && source.vitals?.hp > 0
                        ? source.id
                        : getLivingEnemies()[0]?.id || null;
                    releaseBrawlerCounter(3, counterTarget, "guard");
                    logCombat("Brawler's Guard Counter reached full charge: automatic Stage 3 Counter triggered, and Brawler returned to Neutral.");
                }
            }
        }
    }
    if (target.id === "player" && guardStanceActive && source?.side === "enemy" && damage > 0) {
        const latestPlayer = BATTLE_AUTHORITY.getParticipant("player");
        const malice = (latestPlayer?.conditions || []).find(condition => condition.type === "brawler_malice");
        if (malice && Math.random() < LOW_CHANCE) {
            const retaliationRoll = Math.floor(Math.random() * 4);
            if (retaliationRoll > 0 && source.vitals?.hp > 0) {
                const retaliation = applyCombatDamage(source.id, retaliationRoll + Math.max(0, Number(malice.stacks) || 0), "player", false, false, "soul");
                logCombat("Malice retaliated with Pummel for " + retaliation.damage + " damage.");
            } else {
                logCombat("Malice's retaliatory Pummel missed.");
            }
        }
    }
    if (target.id === "player" && athleticsCounterRelease) {
        const latestPlayer = BATTLE_AUTHORITY.getParticipant("player");
        const activeAthletics = (latestPlayer?.conditions || []).find(condition =>
            condition.type === "brawler_athletics" && Number(condition.remainingTurns) > 0
        );
        const hitsReceived = Math.max(0, Number(activeAthletics?.hitsReceived) || 0);
        if (activeAthletics && hitsReceived < 2) {
            const nextHit = hitsReceived + 1;
            const updatedAthletics = {
                ...activeAthletics,
                hitsReceived: nextHit
            };
            BATTLE_AUTHORITY.updateParticipant("player", {
                conditions: (latestPlayer.conditions || []).map(condition =>
                    condition === activeAthletics ? updatedAthletics : condition
                )
            });
            const counterStage = nextHit === 2 && Math.random() < MEDIUM_CHANCE ? 2 : 1;
            logCombat("Athletics' " + (nextHit === 1 ? "first" : "second") + " hit triggered Stage " + counterStage + " Counter (" + (counterStage * 2) + " damage). The 2-turn Athletics duration continues.");
            releaseBrawlerCounter(counterStage, source?.id, "athletics");
        }
    }
    if (hp <= 0 && target.side === "enemy") {
        if (source?.side === "party" && source.id !== "player") markAccessoryCompanionKill();
        recordEnemyDefeat(target.id);
    }

    let remainingHP = hp;
    if (sourceActorId === "player" && damage > 0 && hp > 0) {
        applyDogBite(target.id);
        remainingHP = BATTLE_AUTHORITY.getParticipant(target.id)?.vitals?.hp ?? hp;
    }
    return { damage, remainingHP, splash: [] };
}

function getCompanionAutomaticActionId(companion) {
    const profileId = companion?.metadata?.profileId;
    if (profileId === "inugami") {
        const target = getLivingEnemies()[0];
        return target && target.vitals.hp / (target.vitals.maxHp || target.vitals.hp || 1) <= 0.3 &&
            (companion.abilities || []).includes("devour") ? "devour" : "gnash";
    }
    if (profileId === "raven") {
        const enemies = getLivingEnemies();
        if (enemies.length >= 2 && (companion.abilities || []).includes("needle_rain")) return "needle_rain";
        if ((companion.abilities || []).includes("snipe")) return "snipe";
    }
    return "attack";
}

function getCompanionAutomaticActionName(companion) {
    const id = getCompanionAutomaticActionId(companion);
    return id.replace(/[_-]+/g, " ").replace(/\b\w/g, letter => letter.toUpperCase());
}

async function resolveCompanionSlot(companion) {
    const current = BATTLE_AUTHORITY.getParticipant(companion.id);
    if (!current || current.vitals?.hp <= 0) return;
    resolveAccessoryCompanionTurn(current);
    const stagger = (current.conditions || []).find(condition =>
        condition.type === "roar_stagger" && Number(condition.remainingTurns) > 0
    );
    if (stagger) {
        logCombat(current.name + " lost its action to Roar.");
        return;
    }
    if (current.category !== "unit" || current.vitals?.hp <= 0) return;
    const profileId = current.metadata?.profileId;
    if (profileId === "inugami") {
        const target = getLivingEnemies()[0];
        if (!target) return;
        const devourThreshold = target.vitals.hp / (target.vitals.maxHp || target.vitals.hp || 1);
        const skillId = current.abilities.includes("devour") && devourThreshold <= 0.3 ? "devour" : "gnash";
        const result = await SKILL_EXECUTION_AUTHORITY.executeSkill({ actorId: current.id, skillId, targetId: target.id });
        if (result.success && skillId === "devour" && result.outcome === "success") {
            recordConsumedEnemy(target, "Inugami");
            logCombat("Inugami Devoured " + target.name + ".");
        } else if (result.success && skillId === "devour") {
            logCombat("Inugami's Devour failed.");
        } else if (result.success) {
            recordSkillDefeats(result.targets);
            const damage = (result.targets || []).reduce((sum, entry) => sum + (entry.damage || 0), 0);
            logCombat("Inugami used Gnash: " + damage + " damage.");
        } else {
            logCombat("Inugami could not act: " + (result.reason || "no valid skill") + ".");
        }
    } else if (profileId === "raven") {
        const enemies = getLivingEnemies();
        if (enemies.length) {
            const target = enemies[Math.floor(Math.random() * enemies.length)];
            const assigned = Array.isArray(current.abilities) ? current.abilities : [];
            const skillId = enemies.length >= 2 && assigned.includes("needle_rain")
                ? "needle_rain"
                : assigned.includes("snipe")
                    ? "snipe"
                    : null;
            const result = skillId
                ? await SKILL_EXECUTION_AUTHORITY.executeSkill({ actorId: current.id, skillId, targetId: target.id })
                : { success: false, reason: "no assigned Raven skill" };
            if (result.success) {
                recordSkillDefeats(result.targets);
                if (skillId === "needle_rain") {
                    logCombat("Raven used Needle Rain: " + result.successfulHits + " projectile hits.");
                } else {
                    logCombat("Raven used Snipe on " + target.name + ": " + (result.targets?.[0]?.damage || 0) + " damage.");
                }
            } else {
                const damage = applyCombatDamage(target.id, Number(current.metadata?.baseDamage) || 1, current.id);
                logCombat("Raven used a basic attack on " + target.name + ": " + damage.damage + " damage.");
            }
        }
    } else {
        const target = getLivingEnemies()[0];
        if (target) {
            const baseDamage = Math.max(1, Number(current.metadata?.baseDamage) || 1);
            const damage = applyCombatDamage(target.id, baseDamage, current.id);
            logCombat(current.name + " made an automatic basic attack on " + target.name + ": " + damage.damage + " damage. Its passive effects remain active.");
        } else {
            logCombat(current.name + " held position; its passive effects remain active.");
        }
    }
    flushPendingEnemyRewards();
}

let companionTurnState = null;

function resolveDogEmbodyTurn() {
    const dog = BATTLE_AUTHORITY.getParticipant("dog");
    const embody = (dog?.conditions || []).find(condition => condition.type === "dog_embody");
    if (!dog || !embody) return;
    const balance = getDosaBalance();
    const dominance = balance.light > balance.dark ? "light" : balance.dark > balance.light ? "dark" : "neutral";
    if (dominance !== embody.dominance) {
        BATTLE_AUTHORITY.updateParticipant("dog", {
            conditions: (dog.conditions || []).filter(condition => condition.type !== "dog_embody")
        });
        logCombat("Dog's Embody ended because Dosa's balance shifted away from " + String(embody.dominance).toUpperCase() + ".");
        return;
    }
    if (dominance === "light") {
        const state = GAME_STATE_AUTHORITY.getDogState();
        const hp = Math.min(state.maxHp, state.hp + 1);
        if (hp > state.hp) {
            GAME_STATE_AUTHORITY.updateDog({ hp });
            const latest = BATTLE_AUTHORITY.getParticipant("dog");
            if (latest) BATTLE_AUTHORITY.updateParticipant("dog", {
                vitals: { ...latest.vitals, hp }
            });
            logCombat("Light Embody restored 1 Dog HP.");
        }
    } else if (dominance === "dark") {
        const state = GAME_STATE_AUTHORITY.getDogState();
        const hp = Math.max(0, Number(state.hp) - 1);
        const enteredHibernate = hp <= 0;
        GAME_STATE_AUTHORITY.updateDog({
            hp,
            ...(enteredHibernate ? { hibernating: true, hibernationTurnsRemaining: 2 } : {})
        });
        const latest = BATTLE_AUTHORITY.getParticipant("dog");
        if (latest) BATTLE_AUTHORITY.updateParticipant("dog", {
            vitals: { ...latest.vitals, hp },
            conditions: [
                ...(latest.conditions || []).filter(condition => !["brace_active", "dog_hibernating"].includes(condition.type)),
                ...(enteredHibernate ? [{ type: "dog_hibernating", sourceId: "dog", remainingTurns: 2 }] : [])
            ]
        });
        logCombat("Dark Embody cost Dog 1 HP.");
        if (enteredHibernate) logCombat("Dark Embody drove Dog into Hibernate.");
    }
}

async function continueCompanionTurn() {
    const turn = companionTurnState;
    if (!turn || turn.processing) return;
    turn.processing = true;
    try {
        while (turn.index < turn.companions.length) {
            await enemyRewardDrainPromise;
            if (BATTLE_AUTHORITY.getState().phase !== "active") {
                companionTurnState = null;
                return;
            }
            const companion = turn.companions[turn.index];
            if (!companion) {
                // Empty companion slot: check the next slot without consuming an action.
                turn.index += 1;
                continue;
            }
            const current = BATTLE_AUTHORITY.getParticipant(companion.id);
            if (current) TURN_AUTHORITY.setActiveActor(current.id);
            const houndHumanForm = current?.id === "hound" && getHoundState().humanForm;
            const hibernatingDog = current?.id === "dog" && GAME_STATE_AUTHORITY.getDogState().hibernating === true;
            if (!current || (current.vitals?.hp <= 0 && !houndHumanForm && !hibernatingDog)) {
                turn.index += 1;
                continue;
            }
            await TURN_AUTHORITY.presentActorPrompt(current);
            resolveAccessoryCompanionTurn(current);
            if (current.id === "hound" && hunterShotCorrection) {
                await TURN_AUTHORITY.runDeclaredAction("hound", {
                    actionId: "shot_correction",
                    actionName: "Shot Correction"
                }, () => resolveHunterShotCorrectionAtHoundTurn());
                if (finishBattleIfResolved()) {
                    companionTurnState = null;
                    return;
                }
            }
            if (hibernatingDog && !turn.awaitingDog) {
                if (!TURN_AUTHORITY.consumePressTurnAction("party", current.id)) {
                    turn.index += 1;
                    continue;
                }
                const dogState = GAME_STATE_AUTHORITY.getDogState();
                const maxHp = Math.max(1, Number(dogState.maxHp) || 1);
                const healedHp = Math.min(maxHp, Math.max(0, Number(dogState.hp) || 0) + Math.ceil(maxHp * 0.25));
                const revived = healedHp >= Math.ceil(maxHp * 0.5);
                const storedTurns = Number(dogState.hibernationTurnsRemaining);
                const remaining = Number.isFinite(storedTurns) ? Math.max(0, storedTurns - 1) : 1;
                GAME_STATE_AUTHORITY.updateDog({
                    hp: healedHp,
                    hibernating: !revived,
                    hibernationTurnsRemaining: revived ? 0 : remaining
                });
                const latestDog = BATTLE_AUTHORITY.getParticipant("dog");
                if (latestDog) BATTLE_AUTHORITY.updateParticipant("dog", {
                    vitals: { ...latestDog.vitals, hp: healedHp },
                    conditions: revived
                        ? (latestDog.conditions || []).filter(condition => condition.type !== "dog_hibernating")
                        : (latestDog.conditions || []).map(condition => condition.type === "dog_hibernating"
                            ? { ...condition, remainingTurns: remaining }
                            : condition)
                });
                if (revived) {
                    logCombat("Dog reached half of his maximum HP, revived, and immediately uses Swipe.");
                    turn.awaitingDog = true;
                    turn.dogActionsRemaining = 1;
                    turn.processing = false;
                    await executeDogAction("swipe", { automatic: true, freeHpCost: true });
                    return;
                }
                logCombat("Dog remains in a stupor and cannot attack. Hibernate restored " + healedHp + "/" + maxHp + " HP.");
                expireDogTurnEffects(); dogBonusActions = 0; turn.dogActionsRemaining = 0;
                turn.index += 1; continue;
            }
            if (current.id === "dog" && !hibernatingDog && !turn.awaitingDog) {
                resolveDogEmbodyTurn();
                const dogAfterEmbody = GAME_STATE_AUTHORITY.getDogState();
                if (dogAfterEmbody.hibernating === true || Number(dogAfterEmbody.hp) <= 0) {
                    if (!TURN_AUTHORITY.consumePressTurnAction("party", current.id)) {
                        turn.index += 1;
                        continue;
                    }
                    turn.index += 1;
                    continue;
                }
            }
            const playerConditions = BATTLE_AUTHORITY.getParticipant("player")?.conditions || [];
            const dissonance = playerConditions.find(condition =>
                condition.type === "spellbook_condition" && condition.conditionId === "dissonance" && Number(condition.remainingTurns) > 0
            );
            const dissonanceBlocked = current.vitals?.hp <= 0 ||
                (current.conditions || []).some(condition => condition.type === "roar_stagger" && Number(condition.remainingTurns) > 0) ||
                (current.id === "dog" && (current.conditions || []).some(condition => condition.type === "subsume_active"));
            if (dissonance && !dissonanceBlocked &&
                (current.metadata?.yomaOrigin === true || current.category === "unit" || current.id === "hound") &&
                Math.random() < (Number(getSkillRules("dissonance")?.effect?.chance) || 0)) {
                if (!TURN_AUTHORITY.consumePressTurnAction("party", current.id)) {
                    turn.index += 1;
                    continue;
                }
                const dissonanceDamage = Math.max(0, Number(getSkillRules("dissonance")?.effect?.damage) || 0);
                const damage = applyCombatDamage("player", dissonanceDamage, current.id);
                logCombat(current.name + " was overcome by Dissonance and struck the Player for " + damage.damage + " damage.");
                if (current.id === "dog") expireDogTurnEffects();
                turn.index += 1;
                continue;
            }
            const stagger = (current.conditions || []).find(condition =>
                condition.type === "roar_stagger" && Number(condition.remainingTurns) > 0
            );
            if (stagger) {
                if (!TURN_AUTHORITY.consumePressTurnAction("party", current.id)) {
                    turn.index += 1;
                    continue;
                }
                logCombat(current.name + " lost its action to Roar.");
                if (current.id === "dog") dogBonusActions = 0;
                turn.index += 1;
                continue;
            }
            if (current.metadata?.soulEtcherClone === true) {
                if (current.metadata?.soulEtcherStage !== "perfect_clone") {
                    await TURN_AUTHORITY.runDeclaredAction(current.id, {
                        actionId: "growth",
                        actionName: "Growth"
                    }, async () => {
                        if (!TURN_AUTHORITY.consumePressTurnAction("party", current.id)) return false;
                        await resolveSoulEtcherCloneTurn(current.id);
                        return true;
                    });
                    if (finishBattleIfResolved()) {
                        companionTurnState = null;
                        return;
                    }
                    turn.index += 1;
                    continue;
                }
                if (Math.random() < LOW_CHANCE) {
                    if (!TURN_AUTHORITY.consumePressTurnAction("party", current.id)) {
                        turn.index += 1;
                        continue;
                    }
                    BATTLE_AUTHORITY.removeParticipant(current.id);
                    logCombat("Perfect Clone destabilized and died instantly at the start of its Companion turn.");
                    turn.index += 1;
                    continue;
                }
                logCombat("Perfect Clone stabilized and awaits a commanded action.");
                turn.awaitingCompanion = true;
                INTERFACE_AUTHORITY.setCombatTurn({
                    phase: "dog",
                    actorId: current.id,
                    kind: "soul_etcher_clone",
                    participant: current,
                    skills: ["shoot", "absorb"]
                });
                return;
            }
            if (current.id === "dog") {
                if ((current.conditions || []).some(condition => condition.type === "subsume_active")) {
                    if (!TURN_AUTHORITY.consumePressTurnAction("party", current.id)) {
                        turn.index += 1;
                        continue;
                    }
                    logCombat("Dog cannot act while Subsume is active.");
                    turn.index += 1;
                    continue;
                }
                if (!turn.awaitingDog) {
                    // Scratch Fleas is Dog's 20% passive action interruption.
                    // It consumes the entire Dog slot, including any Pester bonus actions.
                    if (Math.random() < 0.2) {
                        if (!TURN_AUTHORITY.consumePressTurnAction("party", current.id)) {
                            turn.index += 1;
                            continue;
                        }
                        const dogState = GAME_STATE_AUTHORITY.getDogState();
                        const restoredMp = Math.min(1, dogState.maxMp - dogState.mp);
                        const hpLimit = dogState.hibernating ? Math.ceil(dogState.maxHp * 0.5) : dogState.maxHp;
                        const restoredHp = Math.random() < 0.2
                            ? Math.min(1, hpLimit - dogState.hp)
                            : 0;
                        if (restoredMp > 0 || restoredHp > 0) {
                            GAME_STATE_AUTHORITY.updateDog({
                                ...(restoredMp > 0 ? { mp: dogState.mp + restoredMp } : {}),
                                ...(restoredHp > 0 ? { hp: dogState.hp + restoredHp } : {})
                            });
                        }
                        logCombat(`Dog scratched at his fleas and wasted his turn. +${restoredMp} MP, +${restoredHp} HP.`);
                        expireDogTurnEffects();
                        dogBonusActions = 0;
                        turn.dogActionsRemaining = 0;
                        turn.index += 1;
                        continue;
                    }

                    turn.dogActionsRemaining = 1 + dogBonusActions;
                    dogBonusActions = 0;
                    turn.awaitingDog = true;
                }
                INTERFACE_AUTHORITY.setCombatTurn({
                    phase: "dog",
                    actorId: current.id,
                    kind: "dog",
                    participant: current,
                    skills: Array.isArray(current.abilities) ? current.abilities : []
                });
                return;
            }
            if (current.id === "hound") {
                const houndState = getHoundState();
                const frenzy = (current.conditions || []).find(condition =>
                    condition.type === "hound_wolf_frenzy" && Number(condition.remainingTurns) > 0
                );
                if (!houndState.humanForm && frenzy && houndState.hp < houndState.maxHp) {
                    updateHound({ hp: Math.min(houndState.maxHp, houndState.hp + 1) });
                    logCombat("Hound's wolf form regenerated 1 HP.");
                }
                const latest = BATTLE_AUTHORITY.getParticipant("hound") || current;
                const skills = houndState.humanForm
                    ? ["guard", "eat", ...(houndState.hp >= Math.ceil(houndState.maxHp * 0.5) ? ["revert"] : [])]
                    : ["guard", "roar", "swipe"];
                turn.awaitingCompanion = true;
                INTERFACE_AUTHORITY.setCombatTurn({
                    phase: "dog",
                    actorId: "hound",
                    kind: "hound",
                    participant: latest,
                    skills
                });
                return;
            }
            turn.awaitingCompanion = true;
            INTERFACE_AUTHORITY.setCombatTurn({
                phase: "dog",
                actorId: current.id,
                kind: "automatic",
                participant: current,
                skills: Array.isArray(current.abilities) ? current.abilities : []
            });
            return;
        }
        const complete = turn.payload.complete;
        companionTurnState = null;
        if (BATTLE_AUTHORITY.getState().phase === "active") await complete();
    } catch (error) {
        logCombat("Companion phase recovered from an execution error: " + error.message);
        companionTurnState = null;
        if (BATTLE_AUTHORITY.getState().phase === "active" && TURN_AUTHORITY.isDogTurn()) {
            try {
                await turn.payload.complete();
            } catch (completionError) {
                console.error("[XANADU] Companion phase recovery could not advance Turn Authority.", completionError);
            }
        }
    } finally {
        flushPendingEnemyRewards();
        if (companionTurnState === turn) turn.processing = false;
    }
}

async function runDogTurn(payload) {
    if (TURN_AUTHORITY.getState().round === 1) abilityCooldowns.delete("brace");
    const participants = [...(payload.participants || [payload.participant].filter(Boolean))];
    // Always check both companion slots in order. Dog occupies slot 1 when present;
    // another companion falls into the next available slot.
    const companions = [null, null];
    for (const participant of participants) {
        if (!participant) continue;
        const declaredSlot = Number(participant.metadata?.companionSlot);
        const slotIndex = Number.isInteger(declaredSlot) && declaredSlot >= 1 && declaredSlot <= 2
            ? declaredSlot - 1
            : participant.id === "dog"
                ? 0
                : companions.findIndex(slot => slot === null);
        if (slotIndex >= 0 && slotIndex < companions.length && companions[slotIndex] === null) {
            companions[slotIndex] = participant;
        }
    }
    if (getLivingEnemies().length === 0) {
        finishBattleIfResolved();
        return;
    }
    companionTurnState = {
        payload,
        companions,
        index: 0,
        dogActionsRemaining: 0,
        awaitingDog: false,
        awaitingCompanion: false,
        processing: false,
        dogActionProcessing: false
    };
    await continueCompanionTurn();
}

function expireHoundFrenzyTurn() {
    const hound = BATTLE_AUTHORITY.getParticipant("hound");
    if (!hound) return;
    const frenzy = (hound.conditions || []).find(condition => condition.type === "hound_wolf_frenzy");
    if (!frenzy) return;
    const remainingTurns = Math.max(0, Number(frenzy.remainingTurns) - 1);
    BATTLE_AUTHORITY.updateParticipant("hound", {
        conditions: remainingTurns > 0
            ? (hound.conditions || []).map(condition => condition.type === "hound_wolf_frenzy"
                ? { ...condition, remainingTurns }
                : condition)
            : (hound.conditions || []).filter(condition => condition.type !== "hound_wolf_frenzy")
    });
    if (remainingTurns === 0) logCombat("Hound's wolf-form surge ended.");
}

async function executeSoulEtcherCloneAction(skillId, targetId = null) {
    const turn = companionTurnState;
    const clone = turn?.companions?.[turn.index];
    if (!clone) return false;
    const target = targetId ? BATTLE_AUTHORITY.getParticipant(targetId) : null;
    return TURN_AUTHORITY.runDeclaredAction(clone.id, {
        actionId: skillId,
        actionName: skillId,
        targetName: target?.name || null
    }, () => executeSoulEtcherCloneActionInternal(skillId, targetId));
}

async function executeSoulEtcherCloneActionInternal(skillId, targetId = null) {
    const turn = companionTurnState;
    const clone = turn?.companions?.[turn.index];
    if (!TURN_AUTHORITY.isDogTurn() || !turn || turn.processing || !turn.awaitingCompanion ||
        !clone || clone.metadata?.soulEtcherClone !== true || clone.metadata?.soulEtcherStage !== "perfect_clone") {
        logCombat("Perfect Clone commands can only resolve during its active Companion turn.");
        return false;
    }
    if (!["shoot", "absorb"].includes(skillId)) {
        logCombat("Perfect Clone only has Shoot and Absorb.");
        return false;
    }
    const latestClone = BATTLE_AUTHORITY.getParticipant(clone.id);
    if (!latestClone || Number(latestClone.vitals?.hp) <= 0) return false;
    if (skillId === "shoot") {
        const target = BATTLE_AUTHORITY.getParticipant(targetId);
        if (!target || target.side !== "enemy" || Number(target.vitals?.hp) <= 0) {
            logCombat("Perfect Clone Shoot requires a selected living enemy.");
            return false;
        }
    } else if (getSoulEtcherLivingCompanions(clone.id).length === 0) {
        logCombat("Perfect Clone Absorb requires another living Companion.");
        return false;
    }
    if (!TURN_AUTHORITY.consumePressTurnAction("party", clone.id)) {
        logCombat("Perfect Clone has no available Party Press Turn icon.");
        return false;
    }
    turn.awaitingCompanion = false;
    try {
        if (skillId === "absorb") {
            resolveSoulEtcherAbsorb(clone.id, false);
        } else {
            const round = Number(TURN_AUTHORITY.getState().round) || 1;
            const baseDamage = Number(latestClone.vitals?.damage) || 1;
            const primeDamageBonus = Number(latestClone.metadata?.soulEtcherPrimeDamageBonusRound) === round ? 1 : 0;
            const shotDamage = baseDamage + primeDamageBonus;
            const target = BATTLE_AUTHORITY.getParticipant(targetId);
            const tripleShot = resolveSoulEtcherTripleShot(targetId, shotDamage, null, null);
            const damage = tripleShot || applyCombatDamage(targetId, shotDamage, null, false, false, false);
            if (damage.damage > 0 && !tripleShot) {
                addSoulEtcherShootCrystal(targetId, clone.id);
                resolveSoulEtcherCrystallizeShootProcs(targetId, clone.id, shotDamage);
            }
            logCombat("Perfect Clone used Shoot on " + target.name + ": " + damage.damage + " damage.");
            if (damage.remainingHP <= 0) recordEnemyDefeat(targetId);
        }
    } catch (error) {
        logCombat("Perfect Clone could not use " + skillId.toUpperCase() + ": " + error.message);
    }
    flushPendingEnemyRewards();
    if (finishBattleIfResolved()) {
        companionTurnState = null;
        return true;
    }
    turn.index += 1;
    await continueCompanionTurn();
    return true;
}

async function executeActiveCompanionGuard() {
    const turn = companionTurnState;
    const companion = turn?.companions?.[turn.index];
    if (!companion) return false;
    return TURN_AUTHORITY.runDeclaredAction(companion.id, {
        actionId: "guard",
        actionName: "Guard"
    }, () => executeActiveCompanionGuardInternal());
}

async function executeActiveCompanionGuardInternal() {
    const turn = companionTurnState;
    if (!TURN_AUTHORITY.isDogTurn() || !turn || turn.processing) return false;
    const companion = turn.companions[turn.index];
    if (!companion || companion.id === "dog" || !turn.awaitingCompanion) {
        logCombat("No non-Dog companion is awaiting Guard.");
        return false;
    }
    const current = BATTLE_AUTHORITY.getParticipant(companion.id);
    const humanHound = current?.id === "hound" && getHoundState().humanForm;
    if (!current || current.side !== "party" || (current.vitals?.hp <= 0 && !humanHound)) return false;
    if (!Array.isArray(current.abilities) || !current.abilities.includes("guard")) {
        logCombat(current.name + " does not have Guard.");
        return false;
    }
    const conditions = Array.isArray(current.conditions) ? current.conditions : [];
    if (!TURN_AUTHORITY.consumePressTurnAction("party", current.id)) return false;
    BATTLE_AUTHORITY.updateParticipant(current.id, {
        conditions: [...conditions.filter(condition => condition.type !== "guard"),
            { type: "guard", sourceId: current.id, remainingTurns: 1, maxIncomingDamage: 1 }]
    });
    logCombat(current.name + " used Guard: incoming damage is capped at 1 per hit for the next enemy turn.");
    turn.awaitingCompanion = false;
    turn.index += 1;
    await continueCompanionTurn();
    return true;
}

async function executeHoundTurnAction(skillId, targetId = null) {
    const target = targetId ? BATTLE_AUTHORITY.getParticipant(targetId) : null;
    return TURN_AUTHORITY.runDeclaredAction("hound", {
        actionId: skillId,
        actionName: skillId,
        targetName: target?.name || null
    }, () => executeHoundTurnActionInternal(skillId, targetId));
}

async function executeHoundTurnActionInternal(skillId, targetId = null) {
    const turn = companionTurnState;
    if (!TURN_AUTHORITY.isDogTurn() || !turn || turn.processing || !turn.awaitingCompanion ||
        turn.companions[turn.index]?.id !== "hound") {
        logCombat("Hound abilities can only resolve during Hound's active Companion turn.");
        return false;
    }
    const hound = getHoundState();
    const allowed = hound.humanForm
        ? ["guard", "eat", "revert"]
        : ["guard", "roar", "swipe"];
    if (!allowed.includes(skillId)) {
        logCombat("Hound cannot use " + skillId.toUpperCase() + " in its current form.");
        return false;
    }
    if (skillId === "guard") return executeActiveCompanionGuardInternal();
    if (skillId === "revert") {
        const threshold = Math.ceil(hound.maxHp * 0.5);
        if (!hound.humanForm || hound.hp < threshold) {
            logCombat("Hound can only Revert after the human-form gauge reaches 50%.");
            return false;
        }
        if (!TURN_AUTHORITY.consumePressTurnAction("party", "hound")) return false;
        updateHound({ humanForm: false });
        const participant = BATTLE_AUTHORITY.getParticipant("hound");
        const fullGauge = hound.hp >= hound.maxHp;
        BATTLE_AUTHORITY.updateParticipant("hound", {
            conditions: [
                ...(participant?.conditions || []).filter(condition => condition.type !== "hound_wolf_frenzy"),
                ...(fullGauge ? [{ type: "hound_wolf_frenzy", sourceId: "hound", remainingTurns: 2, damageBonus: 2, hpRegen: 1 }] : [])
            ]
        });
        logCombat(fullGauge
            ? "Hound filled the human-form gauge and reverted to wolf form: +2 damage and +1 HP regeneration for 2 Hound turns."
            : "Hound reverted to wolf form and regained its full skill set.");
        turn.awaitingCompanion = false;
        turn.index += 1;
        await continueCompanionTurn();
        return true;
    }
    const targetRule = getSkillRules(skillId)?.target;
    const selectedTargetId = targetId || (
        ["single_enemy", "single_living_enemy", "living_enemy", "enemy", "single_eligible_enemy",
            "single_unit_class_yoma", "single_marked_enemy", "single_fully_crystallized_enemy",
            "hunter_indicated_enemy"].includes(targetRule)
            ? null
            : getLivingEnemies()[0]?.id || null
    );
    if (["single_enemy", "single_living_enemy", "living_enemy", "enemy", "single_eligible_enemy",
        "single_unit_class_yoma", "single_marked_enemy", "single_fully_crystallized_enemy",
        "hunter_indicated_enemy"].includes(targetRule) && !targetId) {
        logCombat("Hound's " + skillId.toUpperCase() + " requires an explicitly selected target.");
        return false;
    }
    if (!TURN_AUTHORITY.consumePressTurnAction("party", "hound")) return false;
    turn.awaitingCompanion = false;
    try {
        await executeHoundDisciplineSkill({ actionId: skillId, targets: selectedTargetId ? [selectedTargetId] : [] });
    } catch (error) {
        logCombat("Hound could not use " + skillId.toUpperCase() + ": " + error.message);
    }
    flushPendingEnemyRewards();
    if (finishBattleIfResolved()) {
        companionTurnState = null;
        return true;
    }
    turn.index += 1;
    await continueCompanionTurn();
    return true;
}

async function resolveActiveCompanionAction() {
    const turn = companionTurnState;
    if (!TURN_AUTHORITY.isDogTurn() || !turn || turn.processing) return false;
    const companion = turn.companions[turn.index];
    if (!companion || companion.id === "dog" || !turn.awaitingCompanion) {
        logCombat("No non-Dog companion is awaiting its normal action.");
        return false;
    }
    try {
        const declared = await TURN_AUTHORITY.runDeclaredAction(companion.id, {
            actionId: getCompanionAutomaticActionId(companion),
            actionName: getCompanionAutomaticActionName(companion)
        }, async () => {
            if (!TURN_AUTHORITY.consumePressTurnAction("party", companion.id)) return false;
            turn.awaitingCompanion = false;
            await resolveCompanionSlot(companion);
            return true;
        });
        if (declared === false || declared === null) return false;
    } catch (error) {
        turn.awaitingCompanion = false;
        logCombat(companion.name + " could not complete its automatic action: " + error.message);
    }
    flushPendingEnemyRewards();
    if (finishBattleIfResolved()) {
        companionTurnState = null;
        return true;
    }
    turn.index += 1;
    await continueCompanionTurn();
    return true;
}

async function executeDogBrace() {
    return TURN_AUTHORITY.runDeclaredAction("dog", {
        actionId: "brace",
        actionName: "Brace"
    }, () => executeDogBraceInternal());
}

async function executeDogBraceInternal() {
    const turn = companionTurnState;
    if (!TURN_AUTHORITY.isDogTurn() || !turn || !turn.awaitingDog || turn.companions[turn.index]?.id !== "dog") throw new Error("Brace can only be used during Dog's active Companion turn.");
    const dog = BATTLE_AUTHORITY.getParticipant("dog");
    const dogState = GAME_STATE_AUTHORITY.getDogState();
    if (!dog || dog.vitals?.hp <= 0 || dogState.hibernating) throw new Error("Dog cannot use Brace in his current condition.");
    const round = TURN_AUTHORITY.getState().round;
    const rules = getSkillRules("brace");
    if (round < (abilityCooldowns.get("brace") || 0)) throw new Error("Brace is on cooldown.");
    const durationTurns = Math.max(1, Number(rules?.effect?.durationTurns) || 1);
    if (!TURN_AUTHORITY.consumePressTurnAction("party", "dog")) {
        throw new Error("Dog cannot Brace without an available Party Press Turn icon.");
    }
    BATTLE_AUTHORITY.updateParticipant("dog", {
        conditions: [
            ...(dog.conditions || []).filter(condition => condition.type !== "brace_active"),
            { type: "brace_active", sourceId: "dog", remainingTurns: durationTurns, damageTaken: 0 }
        ]
    });
    abilityCooldowns.set("brace", round + Math.max(1, Number(rules?.cooldownTurns) || 2));
    logCombat("Dog used Brace: 0 MP. For 1 turn, each damaging hit has a Medium Chance to trigger a free Swipe; a hit can trigger Great Hunt, which may find a Mirror under Light or a Lantern under Dark for the next Player turn.");
    expireDogTurnEffects(); turn.dogActionsRemaining = 0; turn.awaitingDog = false; turn.index += 1;
    await continueCompanionTurn(); return true;
}

async function executeDogAction(skillId, options = {}) {
    const target = options.targetId ? BATTLE_AUTHORITY.getParticipant(options.targetId) : null;
    return TURN_AUTHORITY.runDeclaredAction("dog", {
        actionId: skillId,
        actionName: skillId,
        targetName: target?.name || null
    }, () => executeDogActionInternal(skillId, options));
}

async function executeDogActionInternal(skillId, options = {}) {
    const turn = companionTurnState;
    if (!TURN_AUTHORITY.isDogTurn() || !turn || !turn.awaitingDog || turn.dogActionsRemaining <= 0) {
        logCombat("Dog abilities can only resolve during Dog's active companion slot.");
        return false;
    }
    if (turn.dogActionProcessing) return false;
    turn.dogActionProcessing = true;
    const skillTargetRule = getSkillRules(skillId)?.target;
    const singleTargetRules = ["single_enemy", "single_living_enemy", "living_enemy", "enemy",
        "single_eligible_enemy", "single_unit_class_yoma", "single_marked_enemy",
        "single_fully_crystallized_enemy", "hunter_indicated_enemy"];
    if (singleTargetRules.includes(skillTargetRule) && !options.targetId && options.automatic !== true) {
        turn.dogActionProcessing = false;
        logCombat("Dog's " + skillId.toUpperCase() + " requires an explicitly selected target.");
        return false;
    }
    if (!TURN_AUTHORITY.consumePressTurnAction("party", "dog")) {
        turn.dogActionProcessing = false;
        logCombat("Dog has no available Party Press Turn icon.");
        return false;
    }

    const dog = BATTLE_AUTHORITY.getParticipant("dog");
    if (!dog || dog.vitals?.hp <= 0) {
        turn.dogActionProcessing = false;
        logCombat("Dog cannot act because it is not an active living companion.");
        turn.dogActionsRemaining = 0;
        turn.awaitingDog = false;
        turn.index += 1;
        await continueCompanionTurn();
        return false;
    }
    const targetId = options.targetId || getLivingEnemies()[0]?.id;
    const targetBefore = targetId ? BATTLE_AUTHORITY.getParticipant(targetId) : null;
    const dogFormBefore = GAME_STATE_AUTHORITY.getDogState().form;
    try {
        if (skillId === "embody") {
            const validation = COMBAT_AUTHORITY.validateSkillUse("dog", "embody");
            if (!validation?.valid) throw new Error(validation?.reason || "Embody is not available to Dog.");
            const balance = getDosaBalance();
            const dominance = balance.light > balance.dark ? "light" : balance.dark > balance.light ? "dark" : "neutral";
            if (dominance === "neutral") throw new Error("Embody requires either Light or Dark to dominate.");
            if ((dog.conditions || []).some(condition => condition.type === "dog_embody")) {
                throw new Error("Dog is already Embodying the current balance.");
            }
            BATTLE_AUTHORITY.updateParticipant("dog", {
                conditions: [
                    ...(dog.conditions || []).filter(condition => condition.type !== "dog_embody"),
                    { type: "dog_embody", sourceId: "dog", dominance }
                ]
            });
            logCombat("Dog used Embody: " + dominance.toUpperCase() + " attunement remains until the balance shifts.");
        } else {
            const dosaBalance = String(GAME_STATE_AUTHORITY.getPlayerState()?.class || "").toLowerCase() === "dosa" ? getDosaBalance() : null;
            const gnashDominance = skillId === "gnash" && dosaBalance
                ? dosaBalance.dark > dosaBalance.light ? "dark" : dosaBalance.light > dosaBalance.dark ? "light" : "neutral"
                : "neutral";
            let result = await SKILL_EXECUTION_AUTHORITY.executeSkill({
                actorId: "dog", skillId, targetId,
                freeHpCost: options.freeHpCost === true && skillId === "swipe"
            });
            if (!result.success && skillId === "gnash") {
                result = await SKILL_EXECUTION_AUTHORITY.executeSkill({ actorId: "dog", skillId: "swipe" });
            } else if (result.success && skillId === "gnash" && gnashDominance !== "neutral") {
                updateDosaBalance(gnashDominance === "dark"
                    ? { dark: 0, capTurns: 0, capSide: null }
                    : { light: 0, capTurns: 0, capSide: null });
                const firstHit = (result.targets || []).some(entry => Number(entry.damage) > 0);
                if (gnashDominance === "dark" && Math.random() < LOW_CHANCE) {
                    const secondTargetId = getLivingEnemies().some(enemy => enemy.id === targetId) ? targetId : null;
                    if (secondTargetId) {
                        const secondHit = await SKILL_EXECUTION_AUTHORITY.executeSkill({ actorId: "dog", skillId: "gnash", targetId: secondTargetId, freeHpCost: true });
                        if (secondHit.success) {
                            // Skill Execution results are immutable; compose a new
                            // result rather than assigning to the frozen result.
                            result = {
                                ...result,
                                targets: [...(result.targets || []), ...(secondHit.targets || [])],
                                gnashSecondHit: true
                            };
                            logCombat("Dark Gnash triggered a second hit.");
                        }
                    }
                } else if (gnashDominance === "light" && firstHit && Math.random() < LOW_CHANCE) {
                    const ps = GAME_STATE_AUTHORITY.getPlayerState();
                    const heal = Math.min(1, Math.max(0, Number(ps.maxHp) - Number(ps.hp)));
                    if (heal > 0) {
                        GAME_STATE_AUTHORITY.updatePlayer({ hp: Number(ps.hp) + heal });
                        syncDosaPlayerBattleVitals();
                        logCombat("Light Gnash restored 1 Dosa HP.");
                    }
                }
            }
            if (result.success) {
                recordSkillDefeats(result.targets);
                if (skillId === "devour" && result.outcome === "success") {
                    recordConsumedEnemy(targetBefore);
                    logCombat("Dog successfully Devoured " + (targetBefore?.name || "the target") + ".");
                    const dogAfter = GAME_STATE_AUTHORITY.getDogState();
                    if (dogAfter.form > dogFormBefore) {
                        logCombat("Dog evolved to Form " + dogAfter.form + ". GP reset to 0.");
                        if ((dogAfter.pendingSpellbookLearnings || []).includes(dogAfter.form)) {
                            logCombat("Dog reached Spellbook learning milestone Form " + dogAfter.form + ". A Spellbook spell can now be learned.");
                        }
                    }
                } else if (skillId === "devour") {
                    logCombat("Dog's Devour failed; accumulated GP was lost.");
                } else if (skillId === "subsume") {
                    logCombat("Dog used Subsume on " + (targetBefore?.name || "the target") + " for 2 turns.");
                } else if (skillId === "swipe") {
                    const damage = (result.targets || []).reduce((sum, entry) => sum + (entry.damage || 0), 0);
                    logCombat("Dog used Swipe: " + damage + " damage.");
                } else {
                    const damage = (result.targets || []).reduce((sum, entry) => sum + (entry.damage || 0), 0);
                    logCombat(options.automatic === true ? "Dog automatically used Swipe: " + damage + " damage." : "Dog used " + skillId.toUpperCase() + ": " + damage + " damage.");
                }
            } else {
                logCombat("Dog could not act: " + (result.reason || "no valid skill") + ".");
            }
        }
    } catch (error) {
        logCombat("Dog could not act: " + error.message);
    }
    turn.dogActionProcessing = false;
    // Each selection consumes one opportunity; Pester grants two more in this same slot next turn.
    turn.dogActionsRemaining -= 1;
    if (turn.dogActionsRemaining > 0) TURN_AUTHORITY.grantCompanionBonusAction(1, "dog");
    flushPendingEnemyRewards();
    if (finishBattleIfResolved()) {
        companionTurnState = null;
        return true;
    }
    if (turn.dogActionsRemaining > 0) return true;
    expireDogTurnEffects();
    turn.awaitingDog = false;
    turn.index += 1;
    await continueCompanionTurn();
    return true;
}

function getPartyThreat(participant) {
    if (Number.isFinite(participant.metadata?.baseDamage)) return participant.metadata.baseDamage;
    if (Number.isFinite(participant.vitals?.damage)) return participant.vitals.damage;
    if (participant.id === "dog") return 2;
    if (participant.id === "player") return 1;
    return 0;
}

function selectEnemyTarget(enemy, party) {
    const mirror = party.find(participant =>
        participant.metadata?.profileId === "cursed_mirror" &&
        Number(participant.vitals?.hp) > 0
    );
    if (mirror) return mirror;
    const player = party.find(participant => participant.id === "player");
    if ((player?.conditions || []).some(condition => condition.type === "spellbook_condition" && condition.conditionId === "curse_word" && Number(condition.remainingTurns) > 0)) return player;

    const organelles = party.filter(participant =>
        participant.metadata?.soulEtcherClone === true &&
        participant.metadata?.soulEtcherStage === "organelle" &&
        Number(participant.vitals?.hp) > 0
    );
    if (organelles.length > 0 && Math.random() < MEDIUM_CHANCE) {
        return organelles[Math.floor(Math.random() * organelles.length)];
    }

    const category = String(enemy.metadata?.yomaCategory || "").toLowerCase();
    const strategic = category === "stalker" || category === "boss";
    if (strategic) {
        const weakest = [...party].sort((a, b) => {
            const aRatio = a.vitals.hp / (a.vitals.maxHp || a.vitals.hp || 1);
            const bRatio = b.vitals.hp / (b.vitals.maxHp || b.vitals.hp || 1);
            return aRatio - bRatio;
        })[0];
        const weakestRatio = weakest.vitals.hp / (weakest.vitals.maxHp || weakest.vitals.hp || 1);
        if (weakestRatio <= 0.5) return weakest;
        return [...party].sort((a, b) => getPartyThreat(b) - getPartyThreat(a))[0];
    }

    return party[Math.floor(Math.random() * party.length)];
}

function selectEnemySkill(enemy, assigned, party = []) {
    const maxHp = enemy.vitals.maxHp || enemy.vitals.hp || 1;
    const healthRatio = enemy.vitals.hp / maxHp;

    // Devour is a conditional finisher, not a random attack.
    if (assigned.includes("pester") && party.some(target => target.id === "dog")) return "pester";

    if (assigned.includes("split") && !BATTLE_AUTHORITY.getParticipants("enemy").some(participant =>
        participant.metadata?.splitSourceId === enemy.id && participant.vitals?.hp > 0
    )) return "split";

    if (assigned.includes("devour")) {
        const weakenedTarget = party.find(target => {
            const targetMax = target.vitals.maxHp || target.vitals.hp || 1;
            return target.vitals.hp / targetMax <= 0.3;
        });
        if (weakenedTarget) return "devour";
    }

    if (healthRatio <= 0.5 && assigned.includes("shield") &&
        !(enemy.conditions || []).some(condition => condition.type === "shield" && condition.remainingTurns > 0)) return "shield";
    if (assigned.includes("needle_rain") && party.length >= 2) return "needle_rain";
    if (assigned.includes("snipe")) return "snipe";
    if (assigned.includes("roar") && party.some(target =>
        target.id === "dog" || target.category === "unit"
    )) return "roar";
    if (assigned.includes("reflex") &&
        !(enemy.conditions || []).some(condition => condition.type === "reflex" && condition.remainingTurns > 0)) return "reflex";

    if (healthRatio <= 0.5 && assigned.includes("swipe")) return "swipe";
    if (assigned.includes("gnash")) return "gnash";
    return null;
}

function advanceSplitOffUtilityTurn(participantId) {
    const clone = BATTLE_AUTHORITY.getParticipant(participantId);
    if (!clone || !clone.metadata?.splitSourceId || Number(clone.vitals?.hp) <= 0) return;
    const remaining = Math.max(0, Number(clone.metadata.splitRemainingTurns) || 0) - 1;
    if (remaining <= 0) {
        BATTLE_AUTHORITY.removeParticipant(clone.id);
        logCombat(clone.name + " dissolved as its Split utility-turn duration expired.");
        return;
    }
    BATTLE_AUTHORITY.updateParticipant(clone.id, {
        metadata: { ...clone.metadata, splitRemainingTurns: remaining }
    });
}

async function runEnemyTurn(payload) {
    try {
    if (String(GAME_STATE_AUTHORITY.getPlayerState().class || "").toLowerCase() === "dosa" && isDosaDarkDominant()) {
        const livingEnemies = getLivingEnemies();
        if (livingEnemies.length > 0 && Math.random() < MEDIUM_CHANCE) {
            const target = livingEnemies[Math.floor(Math.random() * livingEnemies.length)];
            const damage = applyCombatDamage(target.id, 1, null, false, false, false);
            logCombat("Dark Balance struck " + target.name + " for " + damage.damage + " damage at the start of the enemy turn.");
            if (damage.remainingHP <= 0) {
                recordEnemyDefeat(target.id);
                flushPendingEnemyRewards();
                if (finishBattleIfResolved()) return;
            }
        }
    }
    for (const enemy of payload.participants) {
        try {
        await enemyRewardDrainPromise;
        if (BATTLE_AUTHORITY.getState().phase !== "active") return;
        const current = BATTLE_AUTHORITY.getParticipant(enemy.id);
        if (!current || current.vitals.hp <= 0) continue;
        TURN_AUTHORITY.setActiveActor(current.id);
        await TURN_AUTHORITY.presentActorPrompt(current);
        const mercenaryFreeze = (current.conditions || []).find(condition => condition.type === "mercenary_freeze" && Number(condition.remainingTurns) > 0);
        if (mercenaryFreeze) {
            if (!TURN_AUTHORITY.consumePressTurnAction("enemy", enemy.id)) continue;
            const remainingTurns = Number(mercenaryFreeze.remainingTurns) - 1;
            BATTLE_AUTHORITY.updateParticipant(current.id, {
                conditions: remainingTurns > 0
                    ? (current.conditions || []).map(condition => condition === mercenaryFreeze ? { ...condition, remainingTurns } : condition)
                    : (current.conditions || []).filter(condition => condition !== mercenaryFreeze)
            });
            logCombat(current.name + " was Frozen and lost its action.");
            continue;
        }
        const soulEtcherStun = (current.conditions || []).find(condition => condition.type === "soul_etcher_stun" && Number(condition.remainingTurns) > 0);
        if (soulEtcherStun) {
            if (!TURN_AUTHORITY.consumePressTurnAction("enemy", enemy.id)) continue;
            BATTLE_AUTHORITY.updateParticipant(current.id, {
                conditions: (current.conditions || []).filter(condition => condition !== soulEtcherStun)
            });
            logCombat(current.name + " was Stunned by Crystallize and lost its action.");
            continue;
        }
        const hiddenPotentialStun = (current.conditions || []).find(condition => condition.type === "hidden_potential_stun" && Number(condition.remainingTurns) > 0);
        if (hiddenPotentialStun) {
            if (!TURN_AUTHORITY.consumePressTurnAction("enemy", enemy.id)) continue;
            const remainingTurns = Number(hiddenPotentialStun.remainingTurns) - 1;
            BATTLE_AUTHORITY.updateParticipant(current.id, { conditions: remainingTurns > 0 ? (current.conditions || []).map(condition => condition === hiddenPotentialStun ? { ...condition, remainingTurns } : condition) : (current.conditions || []).filter(condition => condition !== hiddenPotentialStun) });
            logCombat(current.name + " was stunned by Hidden Potential and lost its action."); continue;
        }
        const roarStagger = (current.conditions || []).find(condition => condition.type === "roar_stagger" && Number(condition.remainingTurns) > 0);
        if (roarStagger) {
            if (!TURN_AUTHORITY.consumePressTurnAction("enemy", enemy.id)) continue;
            BATTLE_AUTHORITY.updateParticipant(current.id, { conditions: (current.conditions || []).filter(condition => condition !== roarStagger) });
            logCombat(current.name + " lost its action to Hound Roar.");
            continue;
        }

        const subsumed = (current.conditions || []).find(condition => condition.type === "subsume_latched");
        if (subsumed) {
            if (!TURN_AUTHORITY.consumePressTurnAction("enemy", enemy.id)) continue;
            const damage = applyCombatDamage(current.id, 1, "dog");
            const latest = BATTLE_AUTHORITY.getParticipant(current.id);
            if (latest && latest.vitals.hp > 0) {
                const remainingTurns = Number(subsumed.remainingTurns) - 1;
                if (remainingTurns > 0) {
                    BATTLE_AUTHORITY.updateParticipant(current.id, {
                        conditions: [...(latest.conditions || []).filter(condition => condition.type !== "subsume_latched"),
                            { ...subsumed, remainingTurns }]
                    });
                } else {
                    BATTLE_AUTHORITY.updateParticipant(current.id, {
                        conditions: (latest.conditions || []).filter(condition => condition.type !== "subsume_latched")
                    });
                    const dog = BATTLE_AUTHORITY.getParticipant("dog");
                    if (dog) BATTLE_AUTHORITY.updateParticipant("dog", {
                        vitals: { ...dog.vitals, targetable: true },
                        conditions: (dog.conditions || []).filter(condition => condition.type !== "subsume_active")
                    });
                    logCombat("Subsume expired. Dog can act and be targeted again.");
                }
            }
            logCombat("Subsume dealt " + damage.damage + " damage to " + current.name + "; the target lost its action.");
            if (finishBattleIfResolved()) return;
            continue;
        }

        const compulsion = (current.conditions || []).find(condition =>
            condition.type === "entice" || condition.type === "enthrall"
        );
        if (compulsion) {
            await TURN_AUTHORITY.runDeclaredAction(current.id, {
                actionId: compulsion.type,
                actionName: compulsion.type
            }, async () => {
                if (!TURN_AUTHORITY.consumePressTurnAction("enemy", enemy.id)) return false;
                const ownTargets = getLivingEnemies().filter(participant => participant.id !== current.id);
                if (ownTargets.length > 0) {
                    const target = ownTargets[0];
                    const damage = applyCombatDamage(target.id, Number(current.vitals?.damage) || 1, current.id);
                    logCombat(current.name + " was compelled to attack its own side and hit " + target.name + ": " + damage.damage + " damage.");
                } else if (compulsion.type === "enthrall") {
                    BATTLE_AUTHORITY.updateParticipant(current.id, {
                        vitals: { ...current.vitals, hp: 0 }
                    });
                    recordEnemyDefeat(current.id);
                    logCombat(current.name + " was compelled by Enthrall to kill itself.");
                } else {
                    const damage = applyCombatDamage(current.id, Number(current.vitals?.damage) || 1, current.id);
                    logCombat(current.name + " was compelled by Entice and attacked itself: " + damage.damage + " damage.");
                }
    
            });
            if (finishBattleIfResolved()) return;
            continue;
        }

        const party = getLivingParty();
        if (party.length === 0) {
            TURN_AUTHORITY.consumePressTurnAction("enemy", enemy.id);
            break;
        }
        const assigned = (current.abilities || []).map(entry =>
            typeof entry === "string" ? entry : entry?.id
        ).filter(Boolean);
        const skillId = selectEnemySkill(current, assigned, party);
        const taunt = (current.conditions || []).find(condition => condition.type === "taunt" && condition.sourceId === "player");
        let target = taunt
            ? BATTLE_AUTHORITY.getParticipant("player")
            : selectEnemyTarget(current, party);
        if (taunt) {
            BATTLE_AUTHORITY.updateParticipant(current.id, {
                conditions: (current.conditions || []).filter(condition => condition.type !== "taunt")
            });
        }
        if (skillId === "devour") {
            target = party.find(participant => {
                const maxHp = participant.vitals.maxHp || participant.vitals.hp || 1;
                return participant.vitals.hp / maxHp <= 0.3;
            }) || target;
        }
        const before = new Map(party.map(participant => [participant.id, participant.vitals.hp]));

        await TURN_AUTHORITY.runDeclaredAction(current.id, {
            actionId: skillId || "attack",
            actionName: skillId || "Attack",
            targetName: target?.name || null
        }, async () => {
            if (!TURN_AUTHORITY.consumePressTurnAction("enemy", enemy.id)) return false;
            if (!skillId) {
                const damage = applyCombatDamage(target.id, Number(current.vitals?.damage) || 1, current.id);
                logCombat(`${current.name} attacked ${target.name}: ${damage.damage} damage.`);
                if (damage.remainingHP <= 0) logCombat(`${target.name} was defeated.`);
            } else {
                const result = await SKILL_EXECUTION_AUTHORITY.executeSkill({
                    actorId: current.id, skillId, targetId: target.id
                });
                if (result.success) {
                    if (skillId === "pester") {
                        const dogForm = GAME_STATE_AUTHORITY.getDogState().form;
                        if (dogForm >= 5) {
                            dogBonusActions += Number(result.additionalDogActions) || 0;
                            logCombat(`${current.name} used Pester. Dog gains 2 additional action opportunities next turn.`);
                        } else {
                            logCombat(`${current.name} used Pester, but Dog has not reached Form 5.`);
                        }
                    } else if (skillId === "roar") {
                        logCombat(result.outcome === "success"
                            ? `${current.name} used Roar. The party is staggered for 1 turn.`
                            : `${current.name} used Roar, but its 20% chance failed.`);
                    } else if (skillId === "shield") {
                        logCombat(`${current.name} activated Shield: 50% damage reduction and 1 HP recovery per round for 2 turns.`);
                    } else if (skillId === "reflex") {
                        logCombat(`${current.name} activated Reflex for 2 turns.`);
                    } else if (skillId === "needle_rain") {
                        logCombat(`${current.name} used Needle Rain: ${result.successfulHits} projectile hits.`);
                        recordSkillDefeats(result.targets);
                    } else if (skillId === "snipe") {
                        logCombat(`${current.name} used Snipe on ${target.name}: ${result.targets?.[0]?.damage || 0} damage.`);
                        recordSkillDefeats(result.targets);
                    } else if (skillId === "split") {
                        const splitClone = BATTLE_AUTHORITY.getParticipant(result.cloneId);
                        if (splitClone) {
                            BATTLE_AUTHORITY.updateParticipant(result.cloneId, {
                                metadata: {
                                    ...splitClone.metadata,
                                    splitCreatedRound: TURN_AUTHORITY.getState().round
                                }
                            });
                        }
                        logCombat(`${current.name} used Split and created ${result.cloneName} (${result.cloneHP}/${result.cloneMaxHP} HP, ${result.cloneDamage} damage) for 2 turns.`);
                    } else if (skillId === "devour") {
                        if (result.outcome === "success") {
                            recordConsumedEnemy(target, current.name);
                            logCombat(`${current.name} used Devour and consumed ${target.name}.`);
                        } else {
                            logCombat(`${current.name} attempted Devour on ${target.name}, but the target was not weakened enough.`);
                        }
                    } else {
                        recordSkillDefeats(result.targets);
                        const damage = (result.targets || []).reduce((sum, entry) => sum + (entry.damage || 0), 0);
                        logCombat(`${current.name} used ${skillId}: ${damage} damage.`);
                    }
                } else {
                    const damage = applyCombatDamage(target.id, Number(current.vitals?.damage) || 1, current.id);
                    logCombat(`${current.name} used a basic attack: ${damage.damage} damage (${skillId} unavailable).`);
                }
            }
    
            for (const [partyId, previousHP] of before) {
                const partyMember = BATTLE_AUTHORITY.getParticipant(partyId);
                if (!partyMember || partyMember.vitals.hp >= previousHP) continue;
                if (partyMember.metadata?.profileId === "granny") {
                    for (const hostile of getLivingEnemies()) {
                        const retaliation = applyCombatDamage(hostile.id, 2, partyMember.id);
                        if (retaliation.damage > 0) {
                            logCombat(`Granny retaliated against ${hostile.name}: ${retaliation.damage} damage.`);
                        }
                    }
                }
                if (
                    partyMember.metadata?.profileId === "cursed_mirror" &&
                    previousHP > 0 &&
                    partyMember.vitals.hp <= 0
                ) {
                    const attacker = BATTLE_AUTHORITY.getParticipant(current.id);
                    if (attacker && attacker.vitals.hp > 0) {
                        const shatter = applyCombatDamage(current.id, attacker.vitals.hp * 0.5, partyMember.id);
                        logCombat(`Cursed Mirror shattered: ${shatter.damage} damage to ${current.name}.`);
                    }
                }
            }
    
    
        });
        flushPendingEnemyRewards();
        if (finishBattleIfResolved()) return;
        } catch (error) {
            logCombat(enemy.name + " could not complete its Enemy action: " + error.message);
        } finally {
            try {
                advanceSplitOffUtilityTurn(enemy.id);
            } catch (error) {
                logCombat("Enemy utility-turn cleanup failed for " + enemy.id + ": " + error.message);
            }
        }
    }
    flushPendingEnemyRewards();
    await enemyRewardDrainPromise;
    if (BATTLE_AUTHORITY.getState().phase === "active" && TURN_AUTHORITY.getState().phase === "enemy") {
        await payload.complete();
    }

    } finally {
        flushPendingEnemyRewards();
        if (BATTLE_AUTHORITY.getState().phase === "active" && TURN_AUTHORITY.getState().phase === "enemy") {
            try {
                await payload.complete();
            } catch (error) {
                console.error("[XANADU] Enemy phase recovery could not advance Turn Authority.", error);
            }
        }
    }
}


function resolvePlayerRoundStartDurations() {
    if (BATTLE_AUTHORITY.getState().phase !== "active") return;
    const round = Number(TURN_AUTHORITY.getState().round) || 1;
    const playerRoundTypes = new Set([
        "chamber_devil", "chamber_empress", "chamber_tower",
        "haggle", "coin_toss", "inspired", "vigilance",
        "embolden", "adrenaline", "ironhide", "shield",
        "guard", "reflex", "brawler_athletics", "hound_wolf_frenzy", "subsume_active"
    ]);
    for (const participant of BATTLE_AUTHORITY.getParticipants()) {
        if (!Array.isArray(participant.conditions) || participant.vitals?.hp <= 0) continue;
        let conditions = [...participant.conditions];
        for (const condition of participant.conditions) {
            if (!playerRoundTypes.has(condition.type) || !Number.isFinite(Number(condition.remainingTurns))) continue;
            if (condition.type === "brawler_athletics" &&
                round <= Number(condition.createdRound ?? -1)) continue;
            if (condition.type === "inspired" && participant.id === "player") {
                const playerState = GAME_STATE_AUTHORITY.getPlayerState();
                const nextMp = Math.min(playerState.maxMp, playerState.mp + (Number(condition.mpPerTurn) || 1));
                if (nextMp > playerState.mp) {
                    GAME_STATE_AUTHORITY.updatePlayer({ mp: nextMp });
                    const currentPlayer = BATTLE_AUTHORITY.getParticipant("player");
                    if (currentPlayer) BATTLE_AUTHORITY.updateParticipant("player", {
                        vitals: { ...currentPlayer.vitals, mp: nextMp }
                    });
                    logCombat("Inspired restored 1 Player MP.");
                }
            }
            if (condition.type === "shield" && participant.id === "player" &&
                Number(condition.recoveryRemainingTurns) > 0) {
                const playerState = GAME_STATE_AUTHORITY.getPlayerState();
                const healed = Math.min(Number(condition.recoveryPerTurn) || 1, playerState.maxHp - playerState.hp);
                if (healed > 0) {
                    GAME_STATE_AUTHORITY.updatePlayer({ hp: playerState.hp + healed });
                    recordPlayerRegeneration(playerState.hp, playerState.hp + healed);
                    const current = BATTLE_AUTHORITY.getParticipant("player");
                    if (current) BATTLE_AUTHORITY.updateParticipant("player", {
                        vitals: { ...current.vitals, hp: playerState.hp + healed }
                    });
                    logCombat("Shield restored " + healed + " Player HP.");
                }
            }
            conditions = conditions.filter(item => item !== condition);
            const remainingTurns = Number(condition.remainingTurns) - 1;
            if (remainingTurns > 0) {
                conditions.push({
                    ...condition,
                    remainingTurns,
                    ...(condition.type === "shield"
                        ? { recoveryRemainingTurns: Math.max(0, Number(condition.recoveryRemainingTurns) - 1) }
                        : {})
                });
            } else if (["vigilance", "chamber_devil", "haggle"].includes(condition.type)) {
                logCombat(condition.type === "chamber_devil" ? "Devil's effect expired." :
                    condition.type === "haggle" ? "Haggle expired." : "Vigilance expired.");
            }
        }
        if (JSON.stringify(participant.conditions) !== JSON.stringify(conditions)) {
            BATTLE_AUTHORITY.updateParticipant(participant.id, {
                conditions,
                ...(participant.id === "dog" &&
                    (participant.conditions || []).some(condition => condition.type === "subsume_active") &&
                    !conditions.some(condition => condition.type === "subsume_active")
                    ? { vitals: { ...participant.vitals, targetable: true } }
                    : {})
            });
            if (participant.id === "hound" && !conditions.some(condition => condition.type === "hound_wolf_frenzy") &&
                (participant.conditions || []).some(condition => condition.type === "hound_wolf_frenzy")) {
                logCombat("Hound's wolf-form surge ended.");
            }
            if (participant.id === "dog" && !conditions.some(condition => condition.type === "subsume_active") &&
                (participant.conditions || []).some(condition => condition.type === "subsume_active")) {
                logCombat("Subsume's Player-round restraint expired. Dog can be targeted again.");
            }
        }
    }
}

function resolvePlayerTurnEndDurations() {
    const player = BATTLE_AUTHORITY.getParticipant("player");
    if (!player || player.vitals?.hp <= 0) return;
    let conditions = [...(player.conditions || [])];
    for (const condition of player.conditions || []) {
        if (condition.type === "spellbook_condition" && Number(condition.remainingTurns) > 0) {
            const rules = getSkillRules(condition.conditionId)?.effect || {};
            const durationUnit = rules.combat?.durationUnit || rules.durationUnit || "player_turns";
            if (durationUnit !== "player_turns") continue;
            if (condition.conditionId === "burned") {
                const damage = Math.max(0, Number(getSkillRules("burned")?.effect?.combat?.damagePerTurn) || 0);
                const result = applyCombatDamage("player", damage);
                logCombat("Burned dealt " + result.damage + " damage to the Player.");
            }
            const advanced = GAME_STATE_AUTHORITY.advanceSpellbookConditionTurn(condition.conditionId, condition.source || "player");
            conditions = conditions.filter(item => item !== condition);
            if (advanced.condition) conditions.push({
                ...condition,
                remainingTurns: advanced.condition.remainingTurns,
                ...(Number.isInteger(advanced.condition.remainingSteps) ? { remainingSteps: advanced.condition.remainingSteps } : {})
            });
            else logCombat(condition.conditionName + " expired.");
        } else if (condition.type === "dosa_purify_cooldown" &&
            Number(condition.remainingTurns) > 0 &&
            Number(condition.createdRound ?? -1) < (Number(TURN_AUTHORITY.getState().round) || 1)) {
            conditions = conditions.filter(item => item !== condition);
            const remainingTurns = Number(condition.remainingTurns) - 1;
            if (remainingTurns > 0) conditions.push({ ...condition, remainingTurns });
            else logCombat("Purify is available again.");
        } else if (["roar_stagger", "chamber_fool_seal"].includes(condition.type) &&
            Number(condition.remainingTurns) > 0 &&
            !(condition.type === "chamber_fool_seal" &&
                Number(condition.createdRound ?? -1) >= (Number(TURN_AUTHORITY.getState().round) || 1))) {
            conditions = conditions.filter(item => item !== condition);
            const remainingTurns = Number(condition.remainingTurns) - 1;
            if (remainingTurns > 0) conditions.push({ ...condition, remainingTurns });
            else if (condition.type === "chamber_fool_seal") logCombat("Fool's seal expired.");
        } else if (condition.type === "mercenary_craft_lockout" &&
            Number(condition.remainingTurns) > 0 &&
            Number(condition.createdRound ?? -1) < (Number(TURN_AUTHORITY.getState().round) || 1)) {
            conditions = conditions.filter(item => item !== condition);
            const remainingTurns = Number(condition.remainingTurns) - 1;
            if (remainingTurns > 0) conditions.push({ ...condition, remainingTurns });
            else logCombat("Craft Bullet is available again.");
        }
    }
    const latest = BATTLE_AUTHORITY.getParticipant("player");
    if (latest && JSON.stringify(latest.conditions) !== JSON.stringify(conditions)) {
        BATTLE_AUTHORITY.updateParticipant("player", { conditions });
    }
}

function resolveBakanekoCoinRoundEnd() {
    const player = BATTLE_AUTHORITY.getParticipant("player");
    const coin = (player?.conditions || []).find(condition => condition.type === "dosa_bakaneko_coin");
    if (!player || !coin) return false;

    const playerState = GAME_STATE_AUTHORITY.getPlayerState();
    const criticalHp = Math.max(0, Number(player.vitals?.maxHp) || Number(playerState.maxHp) || 0) * 0.2;
    const currentHp = Math.max(0, Number(player.vitals?.hp) || 0);
    if (coin.rolled === true && currentHp < criticalHp) {
        GAME_STATE_AUTHORITY.updatePlayer({ hp: criticalHp });
        const latest = BATTLE_AUTHORITY.getParticipant("player");
        if (latest) BATTLE_AUTHORITY.updateParticipant("player", {
            vitals: { ...latest.vitals, hp: criticalHp },
            conditions: (latest.conditions || []).filter(condition => condition.type !== "dosa_bakaneko_coin")
        });
        logCombat("Bakaneko Coin reversed misfortune: Player HP returned to exactly 20% MAX HP.");
        return true;
    }

    BATTLE_AUTHORITY.updateParticipant("player", {
        conditions: (player.conditions || []).filter(condition => condition.type !== "dosa_bakaneko_coin")
    });
    logCombat(coin.rolled === true
        ? "Bakaneko Coin dissolved after the Enemy turn."
        : "Unused Bakaneko Coin dissolved as the Enemy turn ended.");
    return true;
}

async function resolveRoundEffects() {
    try {
    if (BATTLE_AUTHORITY.getState().phase !== "active") return;

    resolveSoulEtcherRoundEnd();

    for (const participant of BATTLE_AUTHORITY.getParticipants()) {
        if (participant.vitals?.hp <= 0 || !Array.isArray(participant.conditions)) continue;
        let conditions = [...participant.conditions];
        for (const condition of participant.conditions) {
            if (condition.type === "brace_active" && participant.id === "dog") {
                conditions = conditions.filter(item => item !== condition);
                if (Number(condition.remainingTurns) > 1) {
                    conditions.push({ ...condition, remainingTurns: Number(condition.remainingTurns) - 1 });
                } else {
                    logCombat("Dog's Brace expired.");
                }
            }
            if (condition.type === "spellbook_condition" && participant.id === "player" && Number(condition.remainingTurns) > 0) {
                const rules = getSkillRules(condition.conditionId)?.effect || {};
                const durationUnit = rules.combat?.durationUnit || rules.durationUnit;
                if (durationUnit === "player_rounds") {
                    const advanced = GAME_STATE_AUTHORITY.advanceSpellbookConditionTurn(condition.conditionId, condition.source || "player");
                    conditions = conditions.filter(item => item !== condition);
                    if (advanced.condition) conditions.push({
                        ...condition,
                        remainingTurns: advanced.condition.remainingTurns,
                        ...(Number.isInteger(advanced.condition.remainingSteps) ? { remainingSteps: advanced.condition.remainingSteps } : {})
                    });
                    else logCombat(condition.conditionName + " expired.");
                }
            }
            if (condition.type === "mark" && participant.side === "enemy") {
                conditions = conditions.filter(item => item !== condition);
                if (Number(condition.remainingTurns) > 1) {
                    conditions.push({ ...condition, remainingTurns: Number(condition.remainingTurns) - 1 });
                } else {
                    logCombat("Mark expired on " + participant.name + ".");
                    if (hunterShotCorrection?.targetId === participant.id) {
                        hunterShotCorrection = null;
                        logCombat("Shot Correction expired with Mark.");
                    }
                }
            }
            if (condition.type === "roar_stagger" && participant.id !== "player") {
                conditions = conditions.filter(item => item !== condition);
                if (condition.remainingTurns > 1) {
                    conditions.push({ ...condition, remainingTurns: condition.remainingTurns - 1 });
                }
            }
        }
        for (const condition of conditions) {
            if (condition.type === "chamber_devil" && participant.id === "player" && false) {
                conditions = conditions.filter(item => item !== condition);
                if (Number(condition.remainingTurns) > 1) conditions.push({ ...condition, remainingTurns: Number(condition.remainingTurns) - 1 });
                else logCombat("Devil's two-turn effect expired.");
            }
            if (condition.type === "chamber_judgement" && participant.side === "enemy") {
                conditions = conditions.filter(item => item !== condition);
                if (Number(condition.remainingTurns) > 1) {
                    conditions.push({ ...condition, remainingTurns: Number(condition.remainingTurns) - 1 });
                } else logCombat("Judgement's three-turn effect expired on " + participant.name + ".");
            }
            if (["chamber_empress", "chamber_tower", "chamber_fool_seal"].includes(condition.type) && participant.side !== "party") {
                conditions = conditions.filter(item => item !== condition);
                if (Number(condition.remainingTurns) > 1) conditions.push({ ...condition, remainingTurns: Number(condition.remainingTurns) - 1 });
            }
            if (condition.type === "haggle" && participant.id === "player" && false) {
                conditions = conditions.filter(item => item !== condition);
                logCombat("Haggle expired.");
            }
            if (condition.type === "coin_toss" && false) {
                conditions = conditions.filter(item => item !== condition);
                if (condition.remainingTurns > 1) {
                    conditions.push({ ...condition, remainingTurns: condition.remainingTurns - 1 });
                }
            }
            if (condition.type === "mercenary_craft_lockout" && participant.id === "player" && false) {}
            if (condition.type === "inspired" && participant.id === "player" && false) {
                const playerState = GAME_STATE_AUTHORITY.getPlayerState();
                const nextMp = Math.min(playerState.maxMp, playerState.mp + (Number(condition.mpPerTurn) || 1));
                if (nextMp > playerState.mp) {
                    GAME_STATE_AUTHORITY.updatePlayer({ mp: nextMp });
                    const currentPlayer = BATTLE_AUTHORITY.getParticipant("player");
                    if (currentPlayer) BATTLE_AUTHORITY.updateParticipant("player", {
                        vitals: { ...currentPlayer.vitals, mp: nextMp }
                    });
                    logCombat("Inspired restored 1 Player MP.");
                }
                conditions = conditions.filter(item => item !== condition);
                if (condition.remainingTurns > 1) conditions.push({ ...condition, remainingTurns: condition.remainingTurns - 1 });
            }
            if (["vigilance", "embolden", "adrenaline", "ironhide"].includes(condition.type) && condition.remainingTurns > 0 && false) {
                conditions = conditions.filter(item => item !== condition);
                if (condition.remainingTurns > 1) conditions.push({ ...condition, remainingTurns: condition.remainingTurns - 1 });
                else if (condition.type === "vigilance") logCombat("Vigilance expired.");
            }
            if (condition.type === "embalm_mark" && participant.side === "enemy") {
                const current = BATTLE_AUTHORITY.getParticipant(participant.id);
                if (current && current.vitals?.hp > 0) {
                    const damageResult = applyCombatDamage(participant.id, 1, null, false, false, "soul");
                    logCombat("Embalm dealt " + damageResult.damage + " damage to " + participant.name + ".");
                    if (damageResult.remainingHP > 0) {
                        conditions = conditions.filter(item => item !== condition);
                        if (Number(condition.remainingTurns) > 1) conditions.push({ ...condition, remainingTurns: Number(condition.remainingTurns) - 1 });
                        else logCombat("Embalm expired on " + participant.name + ".");
                    }
                } else conditions = conditions.filter(item => item !== condition);
            }
            if (["burn", "phosphorous_burn", "grenade_burn", "dosa_lantern_burn"].includes(condition.type) && participant.side === "enemy") {
                const current = BATTLE_AUTHORITY.getParticipant(participant.id);
                if (!current || current.vitals.hp <= 0) continue;
                let damageAmount = Number(condition.damagePerTurn) || 1;
                let damageStat = condition.type === "phosphorous_burn" ? "soul" : "might";
                if (condition.type === "dosa_lantern_burn") {
                    const dog = BATTLE_AUTHORITY.getParticipant("dog") || GAME_STATE_AUTHORITY.getDogState();
                    const missingDogHp = Math.max(0, Number(dog?.vitals?.maxHp ?? dog?.maxHp ?? 0) - Number(dog?.vitals?.hp ?? dog?.hp ?? 0));
                    damageAmount = 1 + missingDogHp;
                    damageStat = "might";
                }
                const damageResult = applyCombatDamage(participant.id, damageAmount, null, false, false, damageStat);
                const hp = damageResult.remainingHP;
                conditions = conditions.filter(item => item !== condition);
                if (condition.remainingTurns > 1 && hp > 0) {
                    conditions.push({ ...condition, remainingTurns: condition.remainingTurns - 1 });
                }
                // applyCombatDamage records and removes a defeated enemy
                // immediately. Do not write its remaining Conditions back
                // after that removal; doing so would throw and interrupt the
                // round-end death/reward processing queue.
                if (hp > 0) {
                    BATTLE_AUTHORITY.updateParticipant(participant.id, { conditions });
                }
                const sourceLabel = condition.type === "dosa_lantern_burn" ? "Lantern" :
                    condition.type === "phosphorous_burn" ? "Phosphorous" :
                    condition.type === "grenade_burn" ? "Incendiary grenade" : "Burn";
                logCombat(sourceLabel + " dealt " + damageResult.damage + " damage to " + participant.name + ".");
                if (hp <= 0) logCombat(participant.name + " was defeated by damage over time.");
            }
            if (condition.type === "mercenary_stasis" && participant.side === "enemy") {
                const current = BATTLE_AUTHORITY.getParticipant(participant.id);
                if (!current || current.vitals.hp <= 0) continue;
                const mpBefore = Math.max(0, Number(current.vitals?.mp) || 0);
                const mpAfter = Math.max(0, mpBefore - Math.max(0, Number(condition.mpDrainPerTurn) || 1));
                conditions = conditions.filter(item => item !== condition);
                if (Number(condition.remainingTurns) > 1) {
                    conditions.push({ ...condition, remainingTurns: Number(condition.remainingTurns) - 1 });
                }
                BATTLE_AUTHORITY.updateParticipant(participant.id, {
                    vitals: { ...current.vitals, mp: mpAfter },
                    conditions
                });
                logCombat("Stasis grenade drained " + Math.min(mpBefore, mpBefore - mpAfter) + " MP from " + participant.name + ".");
            }
            if (condition.type === "shield" && false) {
                if (participant.id === "player" && Number(condition.recoveryRemainingTurns) > 0) {
                    const playerState = GAME_STATE_AUTHORITY.getPlayerState();
                    const healed = Math.min(condition.recoveryPerTurn || 1, playerState.maxHp - playerState.hp);
                    if (healed > 0) {
                        GAME_STATE_AUTHORITY.updatePlayer({ hp: playerState.hp + healed });
                        recordPlayerRegeneration(playerState.hp, playerState.hp + healed);
                        const current = BATTLE_AUTHORITY.getParticipant("player");
                        if (current) BATTLE_AUTHORITY.updateParticipant("player", {
                            vitals: { ...current.vitals, hp: playerState.hp + healed }
                        });
                        logCombat(`Shield restored ${healed} Player HP.`);
                    }
                }
                conditions = conditions.filter(item => item !== condition);
                if (condition.remainingTurns > 1) {
                    conditions.push({
                        ...condition,
                        remainingTurns: condition.remainingTurns - 1,
                        recoveryRemainingTurns: Math.max(0, Number(condition.recoveryRemainingTurns) - 1)
                    });
                }
            }
            if (condition.type === "guard" && participant.side === "party" && false) {
                conditions = conditions.filter(item => item !== condition);
                if (condition.remainingTurns > 1) {
                    conditions.push({ ...condition, remainingTurns: condition.remainingTurns - 1 });
                }
                else {
                    logCombat(participant.name + "'s Guard expired.");
                }
            }
        }
        const current = BATTLE_AUTHORITY.getParticipant(participant.id);
        if (current && JSON.stringify(current.conditions) !== JSON.stringify(conditions)) {
            BATTLE_AUTHORITY.updateParticipant(participant.id, { conditions });
        }
    }

    const brawler = BATTLE_AUTHORITY.getParticipant("player");
    if (brawler && brawler.vitals?.hp > 0) {
        let conditions = [...(brawler.conditions || [])];
        const stanceIndex = conditions.findIndex(condition => condition.type === "brawler_stance");
        if (stanceIndex >= 0 && conditions[stanceIndex].stance === "guard") {
            const stance = conditions[stanceIndex];
            const playerState = GAME_STATE_AUTHORITY.getPlayerState();
            const hp = Math.max(0, Number(playerState.hp) - 1);
            GAME_STATE_AUTHORITY.updatePlayer({ hp });
            conditions[stanceIndex] = { ...stance, turnsActive: (Number(stance.turnsActive) || 0) + 1 };
            const maliceIndex = conditions.findIndex(condition => condition.type === "brawler_malice");
            if (maliceIndex >= 0) {
                const stacks = Math.min(3, Math.max(0, Number(conditions[maliceIndex].stacks) || 0) + 1);
                if (stacks >= 3) {
                    conditions.splice(maliceIndex, 1);
                    logCombat("Malice reached its third stack; the effect ended and its counter reset.");
                } else {
                    conditions[maliceIndex] = { ...conditions[maliceIndex], stacks };
                }
            }
            BATTLE_AUTHORITY.updateParticipant("player", {
                vitals: { ...brawler.vitals, hp },
                conditions: hp > 0 ? conditions : conditions.filter(condition => !["brawler_stance", "brawler_malice"].includes(condition.type))
            });
            logCombat("Guard maintenance cost 1 HP; outgoing damage penalty is now " + (1 + (Number(stance.turnsActive) || 0) + 1) + ".");
            if (hp <= 0) logCombat("Brawler could not maintain Guard and was defeated.");
        } else {
            const currentRound = TURN_AUTHORITY.getState().round;
            const next = conditions.map(condition => {
                if (["brawler_guard_cooldown"].includes(condition.type) &&
                    Number(condition.remainingTurns) > 0 && currentRound > Number(condition.createdRound ?? -1)) {
                    return { ...condition, remainingTurns: Number(condition.remainingTurns) - 1 };
                }
                return condition;
            }).filter(condition => !(
                ["brawler_guard_cooldown", "brawler_athletics"].includes(condition.type) &&
                Number(condition.remainingTurns) <= 0
            ));
            BATTLE_AUTHORITY.updateParticipant("player", { conditions: next });
        }
    }

    flushPendingEnemyRewards();

    for (const registration of CHARM_YOMA_AUTHORITY.getRegisteredYoma()) {
        const charm = BATTLE_AUTHORITY.getParticipant(registration.id);
        if (!charm || charm.vitals?.hp <= 0) continue;

        if (charm.metadata?.profileId === "prodigy_child") {
            const player = GAME_STATE_AUTHORITY.getPlayerState();
            if (player.mp < player.maxMp) {
                GAME_STATE_AUTHORITY.updatePlayer({ mp: player.mp + 1 });
                logCombat("Prodigy Child restored 1 Player MP.");
            }
        }

        if (charm.metadata?.profileId === "cursed_pot") {
            const turns = Number(charm.metadata.roundEndCount) || 0;
            const curseAlreadyTriggered = charm.metadata.curseTriggered === true;
            if (turns < 2) {
                const player = GAME_STATE_AUTHORITY.getPlayerState();
                const paymentSucceeded = Number(player.gold) >= 1000;

                if (paymentSucceeded) {
                    GAME_STATE_AUTHORITY.updatePlayer({ gold: player.gold - 1000 });
                    logCombat("Cursed Pot collected 1,000 Gold for this combat turn.");
                } else {
                    logCombat("Cursed Pot could not collect its 1,000 Gold.");
                }

                const nextTurnCount = turns + 1;
                const shouldTriggerCurse =
                    !curseAlreadyTriggered &&
                    (!paymentSucceeded || nextTurnCount >= 2);

                if (shouldTriggerCurse) {
                    const targets = BATTLE_AUTHORITY.getParticipants().filter(participant =>
                        participant.id !== charm.id &&
                        Number.isFinite(participant.vitals?.hp) &&
                        participant.vitals.hp > 0 &&
                        participant.vitals.targetable !== false &&
                        participant.metadata?.targetable !== false
                    );
                    if (targets.length) {
                        const target = targets[Math.floor(Math.random() * targets.length)];
                        const damage = Math.ceil(target.vitals.hp * 0.5);
                        const applied = applyCombatDamage(target.id, damage, charm.id);
                        logCombat("Cursed Pot's curse struck " + target.name + " for " + applied.damage + " damage.");
                    } else {
                        logCombat("Cursed Pot's curse found no valid target.");
                    }
                }

                BATTLE_AUTHORITY.updateParticipant(charm.id, {
                    metadata: {
                        ...charm.metadata,
                        roundEndCount: nextTurnCount,
                        curseTriggered: curseAlreadyTriggered || shouldTriggerCurse
                    }
                });

                if (nextTurnCount >= 2) {
                    CHARM_YOMA_AUTHORITY.removeSummonedYoma(charm.id);
                    logCombat("Cursed Pot departed after 2 combat turns.");
                }
            }
        }
    }

    const dog = BATTLE_AUTHORITY.getParticipant("dog");
    if (dog && (dog.conditions || []).some(condition => condition.type === "brace_active")) {
        const brace = (dog.conditions || []).find(condition => condition.type === "brace_active");
        const remaining = Math.max(0, Number(brace.remainingTurns) || 1) - 1;
        const conditions = (dog.conditions || []).filter(condition => condition.type !== "brace_active");
        if (remaining > 0) {
            conditions.push({ ...brace, remainingTurns: remaining });
            BATTLE_AUTHORITY.updateParticipant("dog", { conditions });
        } else {
            BATTLE_AUTHORITY.updateParticipant("dog", { conditions });
            logCombat("Dog's Brace expired.");
        }
    }
    resolveBakanekoCoinRoundEnd();
    flushPendingEnemyRewards();
    finishBattleIfResolved();

    } finally {
        flushPendingEnemyRewards();
    }
}

function getBattlePhasePresentationKey(phase) {
    if (!phase || typeof phase !== "object") return null;
    // Actor identity changes update glyph presentation, not the phase-transition lifecycle; the key is phase + round.
    return [
        phase.phase || "idle",
        Number(phase.round) || 0
    ].join("|");
}

function handleTurnPhaseChange(phase) {
    INTERFACE_AUTHORITY.setPressTurnState(phase);
    const battle = BATTLE_AUTHORITY.getState();
    if (!battle || battle.phase !== "active" || !phase ||
        phase.phase === "idle" || phase.phase === "loss") {
        lastBattlePhasePresentationKey = null;
        INTERFACE_AUTHORITY.cancelBattlePhaseTransition();
        TURN_AUTHORITY.cancelPhaseEntry();
        // Never leave the last actor's command menu or target selection alive
        // after the encounter has entered a terminal state.
        INTERFACE_AUTHORITY.setCombatTurn(null);
        INTERFACE_AUTHORITY.setCombatDataTarget(null);
        INTERFACE_AUTHORITY.setPressTurnState(null);
        if (battle?.phase !== "active") {
            INTERFACE_AUTHORITY.setDoorPrompt(null);
            INTERFACE_AUTHORITY.setInteractionButtonMode("INSPECT");
        }
        return;
    }

    const key = getBattlePhasePresentationKey(phase);
    const previousKey = lastBattlePhasePresentationKey;
    if (key === previousKey) return;
    lastBattlePhasePresentationKey = key;

    // Talk encounters remain a single Player offering phase and do not use
    // combat phase transitions. The first combat phase also opens directly.
    if (!previousKey || battle.metadata?.encounterType === "talk") {
        handleTurnPhaseEntry(phase);
        const afterEntry = TURN_AUTHORITY.getState();
        if (BATTLE_AUTHORITY.getState().phase === "active" &&
            afterEntry.phase === phase.phase &&
            afterEntry.round === phase.round &&
            afterEntry.activeActorId === phase.activeActorId &&
            afterEntry.stage === "turn_prompt") {
            if (battle.metadata?.encounterType === "talk") {
                TURN_AUTHORITY.setActionStage("action_selection");
            } else {
                TURN_AUTHORITY.presentActorPrompt(TURN_AUTHORITY.getActiveActor());
            }
        }
        return;
    }

    const gateToken = TURN_AUTHORITY.holdPhaseEntry();
    INTERFACE_AUTHORITY.presentBattlePhaseTransition(phase).then(() => {
        const current = TURN_AUTHORITY.getState();
        const currentKey = getBattlePhasePresentationKey(current);
        if (!TURN_AUTHORITY.isPhaseEntryHeld(gateToken) ||
            BATTLE_AUTHORITY.getState().phase !== "active" ||
            currentKey !== key) {
            TURN_AUTHORITY.cancelPhaseEntry(gateToken);
            return;
        }
        handleTurnPhaseEntry(phase);
        const afterEntry = TURN_AUTHORITY.getState();
        if (afterEntry.phase === phase.phase &&
            afterEntry.round === phase.round &&
            afterEntry.stage === "turn_prompt") {
            TURN_AUTHORITY.setActionStage("action_selection");
        }
        TURN_AUTHORITY.releasePhaseEntry(gateToken);
    }).catch(error => {
        console.error("[XANADU] Battle phase transition presentation failed.", error);
        const current = TURN_AUTHORITY.getState();
        if (TURN_AUTHORITY.isPhaseEntryHeld(gateToken) &&
            BATTLE_AUTHORITY.getState().phase === "active" &&
            getBattlePhasePresentationKey(current) === key) {
            handleTurnPhaseEntry(phase);
            const afterEntry = TURN_AUTHORITY.getState();
            if (afterEntry.phase === phase.phase &&
                afterEntry.round === phase.round &&
                afterEntry.stage === "turn_prompt") {
                TURN_AUTHORITY.setActionStage("action_selection");
            }
            TURN_AUTHORITY.releasePhaseEntry(gateToken);
        } else {
            TURN_AUTHORITY.cancelPhaseEntry(gateToken);
        }
    });
}

function handleTurnPhaseEntry(phase) {
    if (phase?.phase === "player" && phase.activeActorId === "player") {
        resolvePlayerRoundStartDurations();
        resolveDosaBalanceCapAtPlayerTurnStart();
        resolveDogGreatHuntAtPlayerTurnStart();
        resolveSoulEtcherPlayerTurnStart();
        if (BATTLE_AUTHORITY.getState().phase !== "active") return;
    }
    if (activeTalkerEncounter) {
        if (phase?.phase === "player" && phase.activeActorId === "player") {
            INTERFACE_AUTHORITY.setCombatTurn({
                phase: "player",
                actorId: "player",
                kind: "player",
                participant: BATTLE_AUTHORITY.getParticipant("player")
            });
        } else {
            INTERFACE_AUTHORITY.setCombatTurn(null);
        }
        return;
    }
    if (phase?.phase === "player" && phase.activeActorId === "player") {
        resolvePendingGamblerTakeCoverEffect();
        if (String(GAME_STATE_AUTHORITY.getPlayerState()?.class || "").toLowerCase() === "gambler") {
            prepareGamblerValidator();
            resolveGamblerCommitment();
        }
    }
    if (phase?.phase === "player" && phase.activeActorId === "player") {
        INTERFACE_AUTHORITY.setCombatTurn({
            phase: "player",
            actorId: "player",
            kind: "player",
            participant: BATTLE_AUTHORITY.getParticipant("player"),
            skills: canUseHunterShotCorrection() ? ["shot_correction"] : []
        });
    } else {
        INTERFACE_AUTHORITY.setCombatTurn(null);
    }
    const playerClass = String(GAME_STATE_AUTHORITY.getPlayerState()?.class || "").toLowerCase();
    const brawlerAtTurnStart = BATTLE_AUTHORITY.getParticipant("player");
    if (playerClass === "brawler" && brawlerAtTurnStart &&
        !(brawlerAtTurnStart.conditions || []).some(condition => condition.type === "brawler_neutral_initialized")) {
        BATTLE_AUTHORITY.updateParticipant("player", {
            conditions: [...(brawlerAtTurnStart.conditions || []),
                { type: "brawler_stance", sourceId: "player", stance: "neutral" },
                { type: "brawler_neutral_initialized", sourceId: "player" }]
        });
    }
    if (phase?.phase !== "player" || phase.activeActorId !== "player") return;
    resolveAccessoryPlayerTurn(phase);
    const player = BATTLE_AUTHORITY.getParticipant("player");
    const stagger = (player?.conditions || []).find(condition =>
        condition.type === "roar_stagger" && Number(condition.remainingTurns) > 0
    );
    if (hunterPoachSkipNextPlayerTurn) {
        hunterPoachSkipNextPlayerTurn = false;
        if (!TURN_AUTHORITY.consumePressTurnAction("party", "player")) return;
        logCombat("Hunter forfeited the Player turn after failing to Poach.");
        TURN_AUTHORITY.completeAction("player");
        return;
    }
    if (mercenarySedativeSkipNextPlayerTurn) {
        mercenarySedativeSkipNextPlayerTurn = false;
        if (!TURN_AUTHORITY.consumePressTurnAction("party", "player")) return;
        logCombat("Mercenary forfeited the Player turn after Sedative failed.");
        TURN_AUTHORITY.completeAction("player");
        return;
    }
    if (!stagger) return;

    if (!TURN_AUTHORITY.consumePressTurnAction("party", "player")) return;
    logCombat("Player lost the action to Roar.");
    TURN_AUTHORITY.completeAction("player");
}

const TURN_AUTHORITY =
    createTurnAuthority({
        battleAuthority: BATTLE_AUTHORITY,
        onPlayerTurn: handleTalkerPlayerTurn,
        onPlayerTurnEnd: resolvePlayerTurnEndDurations,
        onDogTurn: runDogTurn,
        onEnemyTurn: runEnemyTurn,
        onRoundEnd: resolveRoundEffects,
        onPhaseChange: handleTurnPhaseChange,
        onActorPrompt: payload => INTERFACE_AUTHORITY.presentCombatTurnPrompt(payload),
        onActionDeclaration: payload => INTERFACE_AUTHORITY.presentCombatActionDeclaration(payload)
    });


/* =========================================================
   COMBAT TARGET VALIDATOR

   Uses Battle Authority as the source of participant data.

   Validates whether submitted targets are eligible.
   Does not execute actions or apply effects.
   ========================================================= */

const COMBAT_TARGET_VALIDATOR =
    createCombatTargetValidator({
        battleAuthority: BATTLE_AUTHORITY
    });


/* =========================================================
   PLAYER ACTION SYSTEM
   ========================================================= */

const DOSA_COMBAT_AUTHORITY =
    createDosaCombatAuthority({
        validateSkill: action =>
            COMBAT_AUTHORITY.validateSkillUse(
                "player",
                action.actionId
            )
    });

const PLAYER_CLASS_COMBAT_AUTHORITY =
    createPlayerClassCombatAuthority({
        gameStateAuthority: GAME_STATE_AUTHORITY
    });

async function executePlayerActionWithFoolBonus(handler, action) {
    try {
        const before = BATTLE_AUTHORITY.getParticipant("player");
        const playerStateBefore = GAME_STATE_AUTHORITY.getPlayerState();
        const accessoryMpDiscount = getActiveAccessoryInscriptionCount("companion", "Hope");
        const controlledPlayer = BATTLE_AUTHORITY.getParticipant("player");
        const controlledBreathing = [executePlayerClassAbility, executePlayerSpell].includes(handler) &&
            (controlledPlayer?.conditions || []).some(condition => condition.type === "brawler_controlled_breathing");
        const controlledMpBefore = GAME_STATE_AUTHORITY.getPlayerState();
        if (controlledBreathing) {
            GAME_STATE_AUTHORITY.updatePlayer({ mp: 999 });
            if (controlledPlayer) BATTLE_AUTHORITY.updateParticipant("player", {
                vitals: { ...controlledPlayer.vitals, mp: 999 }
            });
        }
        const hadFoolBonus = (before?.conditions || []).some(condition => condition.type === "chamber_fool_bonus");
        const hadDevil = (before?.conditions || []).some(condition => condition.type === "chamber_devil" && Number(condition.remainingTurns) > 0);
        const hadJudgement = BATTLE_AUTHORITY.getParticipants("enemy").some(enemy =>
            (enemy.conditions || []).some(condition => condition.type === "chamber_judgement" && Number(condition.remainingTurns) > 0)
        );
        let result;
        try {
            result = await handler(action);
        } catch (error) {
            if (controlledBreathing) {
                GAME_STATE_AUTHORITY.updatePlayer({ mp: controlledMpBefore.mp });
                const latestPlayer = BATTLE_AUTHORITY.getParticipant("player");
                if (latestPlayer) BATTLE_AUTHORITY.updateParticipant("player", {
                    vitals: { ...latestPlayer.vitals, mp: controlledMpBefore.mp }
                });
            }
            throw error;
        }
        if (controlledBreathing) {
            const skillExecuted = Boolean(result?.turnConsumed);
            const missedHit = (result?.effects || []).some(effect =>
                String(effect?.type || "").toLowerCase().includes("miss") ||
                effect?.landed === false || effect?.hit === false
            ) || result?.outcome === "missed" || result?.outcome === "failed";
            GAME_STATE_AUTHORITY.updatePlayer({ mp: controlledMpBefore.mp });
            const latestPlayer = BATTLE_AUTHORITY.getParticipant("player");
            if (latestPlayer) BATTLE_AUTHORITY.updateParticipant("player", {
                vitals: { ...latestPlayer.vitals, mp: controlledMpBefore.mp },
                ...(skillExecuted ? { conditions: (latestPlayer.conditions || []).filter(condition => condition.type !== "brawler_controlled_breathing") } : {})
            });
            if (skillExecuted && missedHit) {
                abilityCooldowns.delete(String(action?.actionId || "").toLowerCase());
                logCombat("Controlled Breathing cleared the Skill cooldown after a missed hit.");
            }
        }
        if (accessoryMpDiscount > 0) {
            const afterCost = GAME_STATE_AUTHORITY.getPlayerState();
            const spent = Math.max(0, playerStateBefore.mp - afterCost.mp);
            const refund = Math.min(spent, accessoryMpDiscount);
            if (refund > 0) {
                const mp = Math.min(afterCost.maxMp, afterCost.mp + refund);
                GAME_STATE_AUTHORITY.updatePlayer({ mp });
                const participant = BATTLE_AUTHORITY.getParticipant("player");
                if (participant) BATTLE_AUTHORITY.updateParticipant("player", { vitals: { ...participant.vitals, mp, maxMp: afterCost.maxMp } });
            }
        }
        const wasSealed = (result?.effects || []).some(effect => effect.type === "abilities_sealed");
        let battleEnded = false;
        if (result?.turnConsumed) {
            const playerStateAfter = GAME_STATE_AUTHORITY.getPlayerState();
            recordPlayerRegeneration(playerStateBefore.hp, playerStateAfter.hp);
            if (playerStateBefore.mp > 0 && playerStateAfter.mp <= 0) loadSharpshooterRound("fool");
            if (handler === executePlayerSpell) loadSharpshooterRound("hierophant");
            const missed = result?.outcome === "missed" ||
                (result?.effects || []).some(effect => effect.type === "stinger_miss") ||
                (action?.actionId === "grenade" && result?.outcome === "failed");
            if (missed) loadSharpshooterRound("empress");
            battleEnded = applyGamblerActionTicks(hadDevil, hadJudgement);
        }
        if (hadFoolBonus && !wasSealed) {
            const player = BATTLE_AUTHORITY.getParticipant("player");
            if (player) BATTLE_AUTHORITY.updateParticipant("player", {
                conditions: (player.conditions || []).filter(condition => condition.type !== "chamber_fool_bonus")
            });
        }
        if (result?.turnConsumed) void dispatchAudioEvent("player.ability.activated");
        return battleEnded ? { ...result, turnConsumed: false } : result;
    } finally {
        flushPendingEnemyRewards();
    }
}

const PLAYER_ACTION_PIPELINE =
    createPlayerActionPipeline({
        dosaAuthority: DOSA_COMBAT_AUTHORITY,
        classAuthority: PLAYER_CLASS_COMBAT_AUTHORITY,
        combatAuthority: COMBAT_AUTHORITY,
        gameStateAuthority: GAME_STATE_AUTHORITY,
        dosaHandlers: {
            lantern: async action => {
                try {
                    return await executeLantern(action);
                } finally {
                    flushPendingEnemyRewards();
                }
            },
            mirror: executeMirror
        },
        validateAbility: action => ["guard", "pummel", "take_cover"].includes(action?.actionId) &&
            action?.source?.id === "player" &&
            (action.actionId !== "pummel" || String(GAME_STATE_AUTHORITY.getPlayerState()?.class || "").toLowerCase() === "brawler") &&
            (action.actionId !== "take_cover" || String(GAME_STATE_AUTHORITY.getPlayerState()?.class || "").toLowerCase() === "gambler") &&
            !(action.actionId === "guard" && String(GAME_STATE_AUTHORITY.getPlayerState()?.class || "").toLowerCase() === "gambler")
            ? { valid: true }
            : { valid: false, reason: "Unknown Player ability." },
        ability: action => executePlayerActionWithFoolBonus(executePlayerAbility, action),
        classSkill: action => executePlayerActionWithFoolBonus(executePlayerClassAbility, action),
        playerSkill: action => executePlayerActionWithFoolBonus(executePlayerSpell, action)
    });

const PLAYER_COMBAT_AUTHORITY =
    createPlayerCombatAuthority({
        turnAuthority: TURN_AUTHORITY,
        combatAuthority: COMBAT_AUTHORITY,
        gameStateAuthority: GAME_STATE_AUTHORITY,
        targetValidator: COMBAT_TARGET_VALIDATOR,

        validateAction:
            PLAYER_ACTION_PIPELINE.validateAction,

        resolveAction:
            PLAYER_ACTION_PIPELINE.resolveAction
    });

/* =========================================================
   PARTY PARTICIPANT PROVIDER
   ========================================================= */

function getBattlePartyParticipants() {
    const player =
        GAME_STATE_AUTHORITY.getPlayerState();

    const dog =
        GAME_STATE_AUTHORITY.getDogState();

    if (!player) {
        throw new Error(
            "Player state is unavailable for battle."
        );
    }

    const participants = [
        {
            id: "player",
            name: player.name || "Dosa",
            side: "party",
            category: "player",
            actorFamily: "player",
            controlMode: "player",
            ownerId: "player",
            sourceAuthority: "GAME_STATE",

            vitals: {
                hp: player.hp,
                maxHp: player.maxHp,
                mp: player.mp,
                maxMp: player.maxMp
            },

            abilities: [],
            conditions: [
                ...GAME_STATE_AUTHORITY.getActiveSpellbookConditions().map(condition => ({
                    type: "spellbook_condition",
                    conditionId: condition.id,
                    conditionName: condition.name,
                    spellbookId: condition.spellbookId,
                    source: condition.source,
                    sourceId: condition.source === "dog" ? "dog" : "player",
                    ...(Number.isInteger(condition.remainingTurns) ? { remainingTurns: condition.remainingTurns } : {}),
                    ...(Number.isInteger(condition.remainingSteps) ? { remainingSteps: condition.remainingSteps } : {})
                })),
                ...(player.class === "dosa" ? [{
                    type: "dosa_command_state",
                    sourceId: "player",
                    lanternCharges: 3,
                    mirrorCharges: 2,
                    mirrorArmed: false,
                    armedReflectMultiplier: 1,
                    reflectMultiplier: 1,
                    successfulDogHits: 0
                }] : [])
            ],

            metadata: {
                actorType: "player"
            }
        }
    ];

    if (player.class === "dosa" && dog && dog.present === true) {
        participants.push({
            id: "dog",
            name: dog.name || "Dog",
            side: "party",
            category: "companion",
            actorFamily: "companion",
            controlMode: "player_commanded",
            slot: 1,
            ownerId: "dog",
            sourceAuthority: "GAME_STATE",

            vitals: {
                hp: dog.hp,
                maxHp: dog.maxHp,
                gp: dog.gp
            },

            abilities: [...new Set([
                "gnash",
                "swipe",
                "embody",
                ...(Array.isArray(dog.acquiredSkills) ? dog.acquiredSkills : []),
                ...(Array.isArray(dog.spellbookSkills) ? dog.spellbookSkills : []),
                "brace"
            ])],
            conditions: [
                ...(dog.hibernating ? [{ type: "dog_hibernating", sourceId: "dog", remainingTurns: Number(dog.hibernationTurnsRemaining) || 2 }] : []),
                ...(dog.spellbookConditionSlot ? [{
                    type: "spellbook_condition",
                    conditionId: dog.spellbookConditionSlot.id,
                    conditionName: dog.spellbookConditionSlot.name,
                    spellbookId: dog.spellbookConditionSlot.spellbookId,
                    source: "dog",
                    sourceId: "dog",
                    ...(Number.isInteger(dog.spellbookConditionSlot.remainingTurns) ? { remainingTurns: dog.spellbookConditionSlot.remainingTurns } : {}),
                    ...(Number.isInteger(dog.spellbookConditionSlot.remainingSteps) ? { remainingSteps: dog.spellbookConditionSlot.remainingSteps } : {})
                }] : [])
            ],

            metadata: {
                actorType: "companion",
                yomaOrigin: true,
                companionSlot: 1,
                companionSlotCost: 1
            }
        });
    }

    if (player.class === "hunter" && player.hound) {
        const houndHumanForm = Number(player.hound.hp) <= 0 || player.hound.humanForm === true;
        participants.push({
            id: "hound",
            name: "Hound",
            side: "party",
            category: "companion",
            actorFamily: "companion",
            controlMode: "player_commanded",
            slot: 1,
            ownerId: "hound",
            sourceAuthority: "GAME_STATE",
            vitals: {
                hp: player.hound.hp,
                maxHp: player.hound.maxHp,
                mp: player.hound.mp,
                maxMp: player.hound.maxMp,
                gp: 0
            },
            abilities: houndHumanForm
                ? ["guard", "eat"]
                : ["guard", "roar", "swipe"],
            conditions: [],
            metadata: {
                actorType: "companion",
                companionSlot: 1,
                companionSlotCost: 1,
                controlledBy: "player",
                discipline: "hound",
                humanForm: houndHumanForm
            }
        });
    }

    return participants;
}

function getTalkerDemand(talkerId) {
    const options = talkerId === "yamauba"
        ? ["tarot", "lucky_tarot", "gold"]
        : ["spellbook", "tarot", "charm"];
    let type = options[Math.floor(Math.random() * options.length)];
    if (type === "spellbook") {
        const books = getAllSpellbooks();
        if (books.length === 0) type = "tarot";
        else {
            const book = books[Math.floor(Math.random() * books.length)];
            return { type, spellbookId: book.id, name: book.name };
        }
    }
    return { type };
}

function getTalkerDemandLabel(demand) {
    if (demand.type === "spellbook") return demand.name + " Spellbook";
    if (demand.type === "tarot") return "Tarot";
    if (demand.type === "lucky_tarot") return "Lucky Tarot";
    if (demand.type === "charm") return "Yōma Charm";
    return "Gold";
}

function getTalkerName(record) {
    return record.talkerId === "door" ? "Door" : record.talkerId === "yamauba" ? "Old Hag" : record.talkerId === "obelisk" ? "Obelisk" : "Nurikabe";
}

function getCanonicalTarotSkill(item) {
    const value = typeof item?.skill === "string" ? item.skill.trim() : "";
    if (!value) return null;
    const normalized = value.toLowerCase().replace(/[\s-]+/g, "_");
    return getSkill(normalized) || getAllSkills().find(skill =>
        skill.name?.toLowerCase() === value.toLowerCase()
    ) || null;
}

function getCanonicalCharm(item) {
    const id = item?.charmId || item?.charm || item?.id;
    const direct = typeof id === "string" ? getCharmProfile(id) : null;
    if (direct) return direct;
    const name = String(item?.name || "").trim().toLowerCase();
    return Object.values(CHARM_PROFILES).find(profile =>
        profile.name.toLowerCase() === name
    ) || null;
}

function isTalkItemMatch(item, demand) {
    if (!item || typeof item !== "object" || !demand) return false;
    const category = String(item.category || item.type || item.itemType || "")
        .trim().toUpperCase();
    if (demand.type === "tarot") {
        return category === "TAROT" && Boolean(getCanonicalTarotSkill(item));
    }
    if (demand.type === "lucky_tarot") {
        return category === "LUCKY TAROT" && Boolean(getCanonicalTarotSkill(item));
    }
    if (demand.type === "spellbook") {
        return category === "SPELLBOOK" &&
            item.spellbookId === demand.spellbookId &&
            getAllSpellbooks().some(book => book.id === item.spellbookId);
    }
    if (demand.type === "charm") {
        return category === "CHARM" && Boolean(getCanonicalCharm(item));
    }
    return false;
}

function hasTalkItem(record) {
    if (record.demand.type === "gold") {
        return GAME_STATE_AUTHORITY.getPlayerState().gold > 0;
    }
    return GAME_STATE_AUTHORITY.getInventory().some(item =>
        isTalkItemMatch(item, record.demand)
    );
}

function getTalkInterfaceState(optionsVisible = false, inventoryMode = false) {
    const record = activeTalkerEncounter?.record;
    if (!record) return null;
    return {
        active: true,
        optionsVisible,
        inventoryMode,
        talkerName: getTalkerName(record),
        talkerId: record.talkerId,
        doorId: record.talkerId === "door" ? record.doorId : null,
        demandLabel: record.demand ? getTalkerDemandLabel(record.demand) : null,
        demandType: record.demand?.type || null,
        demandId: record.demand?.spellbookId || null,
        moodLabel: getTalkerMood(record),
        hasRequestedItem: record.talkerId === "obelisk" || record.talkerId === "door" ? false : hasTalkItem(record)
    };
}

function handleTalkerPlayerTurn() {
    const active = activeTalkerEncounter;
    if (!active) return;
    const record = active.record;
    recordRuntimeTalk("talk.player_turn", {
        talkerId: record.talkerId, talkerInstanceId: record.id,
        demand: record.demand || null
    });
    if (record.talkerId === "door") {
        INTERFACE_AUTHORITY.setTalkEncounter(getTalkInterfaceState(false, false));
        return;
    }
    if (record.talkerId === "obelisk") {
        GAME_STATE_AUTHORITY.addLog("The Obelisk remains silent. Its glow pulses beside the bone-and-wire altar.", "interaction");
        INTERFACE_AUTHORITY.setTalkEncounter(getTalkInterfaceState(false, false));
        return;
    }
    const demand = getTalkerDemandLabel(record.demand);
    const offering = record.talkerId === "yamauba"
        ? 'The Old Hag eyes you from beneath her white hair. "Bring me ' + demand + '."'
        : "Nurikabe's green eyes turn toward you. It demands " + demand + ".";
    GAME_STATE_AUTHORITY.addLog(offering, "interaction");
    INTERFACE_AUTHORITY.setTalkEncounter(getTalkInterfaceState(false, false));
}

function getRoomComponents(mapData, includeSpecialRooms = false) {
    const roomTiles = (mapData?.tiles || []).filter(tile => tile.terrain === "room" || (includeSpecialRooms && ["startRoom", "safeRoom"].includes(tile.terrain)));
    const byKey = new Map(roomTiles.map(tile => [tile.x + "," + tile.z, tile]));
    const componentByKey = new Map();
    let component = 0;

    for (const tile of roomTiles) {
        const startKey = tile.x + "," + tile.z;
        if (componentByKey.has(startKey)) continue;
        component += 1;
        const queue = [tile];
        componentByKey.set(startKey, component);
        while (queue.length) {
            const current = queue.shift();
            for (const [dx, dz] of [[0,-1],[1,0],[0,1],[-1,0]]) {
                const key = (current.x + dx) + "," + (current.z + dz);
                const neighbor = byKey.get(key);
                if (neighbor && !componentByKey.has(key)) {
                    componentByKey.set(key, component);
                    queue.push(neighbor);
                }
            }
        }
    }
    return { roomTiles, componentByKey };
}

function relocateTalkerToAnotherRoom(record, successMessage, failureMessage) {
    if (!talkerMapData || !record?.model) return false;
    const { roomTiles, componentByKey } = getRoomComponents(talkerMapData);
    if (roomTiles.length === 0) return false;

    const previous = {
        x: record.model.position.x,
        y: record.model.position.y,
        z: record.model.position.z
    };
    const currentKey = Math.floor(previous.x) + "," + Math.floor(previous.z);
    const currentComponent = componentByKey.get(currentKey) ?? null;
    const candidates = roomTiles.filter(tile =>
        componentByKey.get(tile.x + "," + tile.z) !== currentComponent &&
        (tile.x !== Math.floor(previous.x) || tile.z !== Math.floor(previous.z))
    );

    for (let i = candidates.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
    }

    for (const tile of candidates) {
        const occupiedByTalker = [...talkerRecords.values()].some(other =>
            other.id !== record.id && other.position?.x === tile.x && other.position?.z === tile.z
        );
        if (occupiedByTalker) continue;
        record.model.position.set(tile.x + 0.5, 0, tile.z + 0.5);
        record.model.updateMatrixWorld(true);
        if (!WORLD_AUTHORITY.isPlacementClear(record.model)) continue;
        record.position = { x: tile.x, z: tile.z };
        WORLD_AUTHORITY.updateInspectableTarget(record.inspectTargetId, tile.x, tile.z);
        WORLD_AUTHORITY.updateFieldObject(record.id, { x: tile.x, z: tile.z });
        GAME_STATE_AUTHORITY.addLog(successMessage, "interaction");
        return true;
    }

    record.model.position.set(previous.x, previous.y, previous.z);
    record.model.updateMatrixWorld(true);
    GAME_STATE_AUTHORITY.addLog(failureMessage, "system");
    return false;
}

function relocateYamauba(record) {
    return relocateTalkerToAnotherRoom(
        record,
        "The Old Hag reappears in another room. Her demand has not changed.",
        "The Old Hag vanishes, but no clear room elsewhere on this floor is available."
    );
}

function relocateObelisk(record) {
    if (record?.talkerId !== "obelisk") return false;
    return relocateTalkerToAnotherRoom(
        record,
        "The Obelisk folds inward, then reappears in another room on this floor.",
        "The Obelisk's light fades, but no clear room elsewhere on this floor is available."
    );
}

function finishTalkerEncounter(outcome) {
    const active = activeTalkerEncounter;
    if (!active) return false;
    const record = active.record;
    const name = getTalkerName(record);

    if (record.talkerId === "obelisk") {
        if (outcome !== "relocated") GAME_STATE_AUTHORITY.addLog("The Obelisk's glow recedes. Its altar remains silent.", "interaction");
    } else if (outcome === "refused") {
        if (record.talkerId === "yamauba") {
            GAME_STATE_AUTHORITY.addLog(
                'The Old Hag sneers, "Then keep your trinkets. You are as dull as you look."',
                "interaction"
            );
            relocateYamauba(record);
        } else {
            GAME_STATE_AUTHORITY.addLog(
                "Nurikabe recoils from your refusal, but the wall remains sealed.",
                "interaction"
            );
        }
    } else if (outcome === "neutral") {
        GAME_STATE_AUTHORITY.addLog(
            record.talkerId === "yamauba"
                ? 'The Old Hag chuckles. "Such viciousness. How very entertaining."'
                : "Nurikabe's constellation eyes dim. The wall seems momentarily intimidated.",
            "interaction"
        );
    } else if (outcome === "satisfied") {
        if (record.talkerId === "yamauba") {
            const comments = [
                'The Old Hag accepts the offering. "The tower remembers every step you take. Try not to get lost counting them."',
                'The Old Hag accepts the offering. "Some doors open only after you have forgotten why you sought them. Not that I expect you to remember."',
                'The Old Hag accepts the offering. "What follows you is not always behind you. But you were never good at looking ahead."'
            ];
            GAME_STATE_AUTHORITY.addLog(
                comments[Math.floor(Math.random() * comments.length)],
                "interaction"
            );
        } else {
            GAME_STATE_AUTHORITY.addLog(
                "Nurikabe rejoices. Its stone-and-flesh body crumbles away, leaving the passage open.",
                "interaction"
            );
            for (const edge of record.edges || []) {
                WORLD_AUTHORITY.setYomaEdgeBlocked(edge.x, edge.z, edge.direction, false);
            }
            for (const targetId of record.inspectTargetIds || []) {
                WORLD_AUTHORITY.removeInspectableTarget(targetId);
            }
            YOMA_INSTANCE_AUTHORITY.removeYomaInstance(record.id);
            WORLD_AUTHORITY.removeFieldObject(record.id);
            talkerRecords.delete(record.id);
        }
    }

    if (BATTLE_AUTHORITY.getStatus().active) {
        resolveCharmDurabilityForBattle();
        BATTLE_AUTHORITY.finishBattle({
            outcome: "escaped",
            reason: name + " talk encounter ended: " + outcome + ".",
            metadata: { talkOutcome: outcome, talkerId: record.talkerId }
        });
    }
    recordRuntimeTalk("talk.encounter.finished", {
        outcome,
        talkerId: record.talkerId,
        talkerInstanceId: record.id,
        demand: record.demand || null
    });
    activeTalkerEncounter = null;
    INTERFACE_AUTHORITY.setTalkEncounter(null);
    return true;
}

function beginDoorEncounter(doorId, doorClass) {
    if (!doorId || activeTalkerEncounter || BATTLE_AUTHORITY.getStatus().active) return false;
    const record = { id: doorId, talkerId: "door", doorId, doorClass };
    const encounterId = "talk-door-" + doorId + "-" + Date.now();
    activeTalkerEncounter = { encounterId, record };
    try {
        BATTLE_AUTHORITY.beginBattle({
            encounterId,
            source: "scripted",
            metadata: { encounterType: "talk", talkerId: "door", doorId },
            participants: [
                ...getBattlePartyParticipants(),
                { id: "talker-" + doorId, name: "Door", side: "enemy", category: "talker", sourceAuthority: "DOOR_INTERACTION", abilities: [], conditions: [], metadata: { encounterType: "talk", talkerId: "door", doorId } }
            ]
        });
        recordRuntimeTalk("talk.encounter.started", { encounterId, talkerId: "door", talkerInstanceId: doorId, doorClass });
        INTERFACE_AUTHORITY.setTalkEncounter(getTalkInterfaceState(false, false));
        return true;
    } catch (error) {
        activeTalkerEncounter = null;
        throw error;
    }
}

function beginTalkerEncounter(talkerId) {
    const record = talkerRecords.get(talkerId);
    if (!record || activeTalkerEncounter || BATTLE_AUTHORITY.getStatus().active) return false;

    const encounterId = "talk-" + record.id + "-" + Date.now();
    activeTalkerEncounter = { encounterId, record };
    try {
        BATTLE_AUTHORITY.beginBattle({
            encounterId,
            source: "scripted",
            metadata: {
                encounterType: "talk",
                talkerId: record.talkerId,
                talkerInstanceId: record.id,
                demand: record.demand
            },
            participants: [
                ...getBattlePartyParticipants(),
                {
                    id: "talker-" + record.id,
                    name: getTalkerName(record),
                    side: "enemy",
                    category: "talker",
                    sourceAuthority: "TALKER_INTERACTION",
                    abilities: [],
                    conditions: [],
                    metadata: {
                        encounterType: "talk",
                        talkerId: record.talkerId,
                        talkerInstanceId: record.id
                    }
                }
            ]
        });
        recordRuntimeTalk("talk.encounter.started", {
            encounterId, talkerId: record.talkerId, talkerInstanceId: record.id,
            demand: record.demand || null
        });
        INTERFACE_AUTHORITY.setTalkEncounter(getTalkInterfaceState(false, false));
        return true;
    } catch (error) {
        activeTalkerEncounter = null;
        throw error;
    }
}

function giveTalkItem(inventoryIndex) {
    const active = activeTalkerEncounter;
    if (!active || !TURN_AUTHORITY.isPlayerTurn()) return false;
    const inventory = GAME_STATE_AUTHORITY.getInventory();
    const item = inventory[inventoryIndex];

    if (!isTalkItemMatch(item, active.record.demand)) {
        GAME_STATE_AUTHORITY.addLog(
            "The " + getTalkerName(active.record) + " does not want that item. Nothing is consumed.",
            "interaction"
        );
        return false;
    }

    const quantityKey = Number.isInteger(item.quantity)
        ? "quantity"
        : Number.isInteger(item.count) ? "count" : null;
    const quantity = quantityKey ? item[quantityKey] : 1;
    if (quantity < 1) return false;
    if (quantityKey && quantity > 1) item[quantityKey] = quantity - 1;
    else inventory.splice(inventoryIndex, 1);

    GAME_STATE_AUTHORITY.replaceCollection("inventory", inventory);
    recordRuntimeTalk("talk.item.offered", {
        talkerId: active.record.talkerId, itemName: item.name || null,
        itemId: item.id || null, remainingQuantity: quantityKey ? item[quantityKey] : 0
    });
    finishTalkerEncounter("satisfied");
    return true;
}

function giveTalkGold() {
    const active = activeTalkerEncounter;
    if (!active || active.record.demand.type !== "gold" ||
        !TURN_AUTHORITY.isPlayerTurn()) return false;
    const player = GAME_STATE_AUTHORITY.getPlayerState();
    if (player.gold < 1) {
        GAME_STATE_AUTHORITY.addLog("You do not have the requested Gold.", "interaction");
        return false;
    }
    GAME_STATE_AUTHORITY.updatePlayer({ gold: player.gold - 1 });
    recordRuntimeTalk("talk.gold.offered", { talkerId: active.record.talkerId, goldDelta: -1 });
    finishTalkerEncounter("satisfied");
    return true;
}

function getTalkerMood(record) {
    return record.talkerId === "yamauba"
        ? "impatient and expectant"
        : record.talkerId === "obelisk" ? "silent and luminous" : "wary and insistent";
}

function getCombatConditionPhrases(participant) {
    const conditions = Array.isArray(participant?.conditions) ? participant.conditions : [];
    const phrases = new Set();
    const active = conditions.filter(condition =>
        !Number.isFinite(Number(condition.remainingTurns)) || Number(condition.remainingTurns) > 0
    );
    for (const condition of active) {
        switch (condition.type) {
            case "burn":
            case "phosphorous_burn":
            case "grenade_burn":
            case "damage_over_time":
            case "poison":
                phrases.add("suffering from a lingering injury");
                break;
            case "mercenary_freeze":
                phrases.add("frozen and unable to act");
                break;
            case "mercenary_stasis":
                phrases.add("trapped in stasis");
                break;
            case "stagger":
            case "roar_stagger":
                phrases.add("staggered and struggling to act");
                break;
            case "shield":
            case "ironhide":
            case "chamber_tower":
            case "guard":
            case "hound_bodyguard":
            case "damage_interception":
                phrases.add("protected against incoming blows");
                break;
            case "mark":
                phrases.add("marked and easier for your side to pressure");
                break;
                phrases.add("caught in burial sand");
                break;
            case "entice":
            case "enthrall":
                phrases.add("under a bewitching influence");
                break;
            case "taunt":
                phrases.add("focused on the Player");
                break;
            case "chamber_judgement":
                phrases.add("under a looming judgement");
                break;
            case "subsume_active":
            case "subsume_latched":
            case "subsumption":
                phrases.add("being consumed by a terrible force");
                break;
            case "adrenaline":
            case "embolden":
            case "inspired":
            case "hound_wolf_frenzy":
            case "damage_bonus":
                phrases.add("fighting with increased ferocity");
                break;
            case "vigilance":
                phrases.add("watchful and ready to react");
                break;
            case "brawler_stance":
                phrases.add(condition.stance === "killer"
                    ? "in an aggressive fighting stance"
                    : "holding a defensive stance");
                break;
            case "spellbook_condition":
                phrases.add("under the influence of a Spellbook effect");
                break;
            default:
                break;
        }
    }
    return [...phrases];
}

function describeCombatantCondition(participant) {
    const vitals = participant?.vitals || {};
    const hp = Number(vitals.hp);
    const maxHp = Number(vitals.maxHp);
    let condition;
    if (participant?.metadata?.humanForm === true) {
        condition = "in human form and unable to fight normally";
    } else if (Number.isFinite(hp) && hp <= 0) {
        condition = "fallen";
    } else if (Number.isFinite(hp) && Number.isFinite(maxHp) && maxHp > 0) {
        const ratio = hp / maxHp;
        condition = ratio <= 0.25 ? "near defeat" :
            ratio <= 0.5 ? "badly wounded" :
            ratio <= 0.75 ? "wounded" : "in good condition";
    } else {
        condition = "still standing";
    }
    const details = getCombatConditionPhrases(participant);
    return details.length ? condition + ", " + details.join(", and ") : condition;
}

function inspectCombatConditions() {
    const battle = BATTLE_AUTHORITY.getState();
    if (!battle || battle.phase !== "active") return false;
    const enemies = battle.participants.filter(participant => participant.side === "enemy");
    const allies = battle.participants.filter(participant => participant.side === "party");
    const lines = ["You take stock of the fight."];
    if (allies.length) {
        lines.push("Your side: " + allies.map(participant =>
            participant.name + " is " + describeCombatantCondition(participant)
        ).join("; ") + ".");
    }
    if (enemies.length) {
        lines.push("Enemy: " + enemies.map(participant =>
            participant.name + " is " + describeCombatantCondition(participant)
        ).join("; ") + ".");
    }
    GAME_STATE_AUTHORITY.addLog(lines.join(" "), "interaction");
    return true;
}

function handleObeliskTalkCommand(command) {
    const active = activeTalkerEncounter;
    if (!active || active.record.talkerId !== "obelisk") return false;
    recordRuntimeTalk("talk.obelisk.command", { command, talkerId: "obelisk", talkerInstanceId: active.record.id });
    if (!TURN_AUTHORITY.isPlayerTurn()) return true;
    const record = active.record;
    if (command === "ability.inspect") {
        recordRuntimeInspect("inspect.obelisk", { talkerId: "obelisk", talkerInstanceId: active.record.id });
        recordRuntimeTalk("talk.inspect", { talkerId: "obelisk", talkerInstanceId: active.record.id });
        GAME_STATE_AUTHORITY.addLog("The Obelisk is silent. Its surface glows from within, pulsing beside an altar of bone and wire.", "interaction");
        INTERFACE_AUTHORITY.setTalkEncounter({ ...getTalkInterfaceState(true, false), obeliskMenu: true, shopMode: false });
        INTERFACE_AUTHORITY.setPanel("ABILITIES");
        return true;
    }
    if (command === "talk.obelisk.shop") {
        INTERFACE_AUTHORITY.setTalkEncounter({ ...getTalkInterfaceState(true, false), obeliskMenu: false, shopMode: true, obeliskMode: "craft" });
        INTERFACE_AUTHORITY.setPanel("MERCHANT");
        return true;
    }
    if (command === "talk.obelisk.leave") {
        finishTalkerEncounter("left");
        INTERFACE_AUTHORITY.setPanel("ABILITIES");
        return true;
    }
    const shopTabMatch = /^talk\.obelisk\.tab\.(craft|fuse|distill|transmog)$/.exec(command);
    if (shopTabMatch) {
        INTERFACE_AUTHORITY.setTalkEncounter({ ...getTalkInterfaceState(true, false), obeliskMenu: false, shopMode: true, obeliskMode: shopTabMatch[1] });
        INTERFACE_AUTHORITY.setPanel("MERCHANT");
        return true;
    }
    if (command === "talk.obelisk.craft") {
        try {
            const result = GAME_STATE_AUTHORITY.obeliskCraftTarot();
            GAME_STATE_AUTHORITY.addLog(
                result.success
                    ? "The Obelisk forms a Tarot: " + result.item.skill + ". 500 Gold spent."
                    : "The Obelisk's light gutters. The Craft failed; 500 Gold was spent and nothing was produced.",
                "resource"
            );
        } catch (error) { GAME_STATE_AUTHORITY.addLog(error.message, "resource"); }
        return true;
    }
    if (command === "talk.obelisk.fuse") {
        try {
            const result = GAME_STATE_AUTHORITY.obeliskFuseTarot();
            GAME_STATE_AUTHORITY.addLog(
                result.success
                    ? "The Obelisk fuses a Lucky Tarot carrying " + result.item.skill + ". 1,100 Gold spent."
                    : "The Obelisk cannot stabilize the fusion. A regular Tarot carrying " + result.item.skill + " forms instead. 1,100 Gold spent.",
                "resource"
            );
        } catch (error) { GAME_STATE_AUTHORITY.addLog(error.message, "resource"); }
        return true;
    }
    if (command === "talk.obelisk.back") {
        INTERFACE_AUTHORITY.setTalkEncounter({ ...getTalkInterfaceState(true, false), obeliskMenu: true, shopMode: false });
        INTERFACE_AUTHORITY.setPanel("ABILITIES");
        return true;
    }
    const distillMatch = /^talk\.obelisk\.distill\.(\d+)$/.exec(command);
    if (distillMatch) {
        try {
            const result = GAME_STATE_AUTHORITY.obeliskDistillTarot(Number(distillMatch[1]));
            GAME_STATE_AUTHORITY.addLog(
                "The Tarot dissolves into healing mist. Restored " + result.hpRestored + " HP and " + result.mpRestored + " MP.",
                "resource"
            );
            INTERFACE_AUTHORITY.setTalkEncounter(getTalkInterfaceState(false, false));
            INTERFACE_AUTHORITY.setPanel("ABILITIES");
        } catch (error) { GAME_STATE_AUTHORITY.addLog(error.message, "resource"); }
        return true;
    }
    const transmogMatch = /^talk\.obelisk\.transmog\.(\d+)\.(\d+)$/.exec(command);
    if (transmogMatch) {
        try {
            const result = GAME_STATE_AUTHORITY.obeliskTransmog(Number(transmogMatch[1]), Number(transmogMatch[2]));
            if (result.outcome === "accessory") {
                GAME_STATE_AUTHORITY.addLog("The Obelisk transfigures the offerings into " + result.item.name + " (" + result.item.rarity + ").", "resource");
            } else if (result.outcome === "spellbook") {
                GAME_STATE_AUTHORITY.addLog("The Obelisk transfigures the offerings into a new Spellbook: " + result.item.name + ".", "resource");
            } else {
                GAME_STATE_AUTHORITY.addLog("The Transmog fails. The Obelisk closes its shop and relocates.", "interaction");
                relocateObelisk(record);
                finishTalkerEncounter("relocated");
                INTERFACE_AUTHORITY.setPanel("ABILITIES");
                return true;
            }
            INTERFACE_AUTHORITY.setTalkEncounter(getTalkInterfaceState(false, false));
            INTERFACE_AUTHORITY.setPanel("ABILITIES");
        } catch (error) { GAME_STATE_AUTHORITY.addLog(error.message, "resource"); }
        return true;
    }
    return true;
}

function handleTalkerCommand(command) {
    if (!activeTalkerEncounter) return false;
    recordRuntimeTalk("talk.command", {
        command,
        talkerId: activeTalkerEncounter.record.talkerId,
        talkerInstanceId: activeTalkerEncounter.record.id
    });
    if (activeTalkerEncounter.record.talkerId === "door") {
        if (command !== "talk.door.open") return true;
        if (!TURN_AUTHORITY.isPlayerTurn()) return true;
        const door = activeTalkerEncounter.record;
        if (!WORLD_AUTHORITY.openDoor(door.doorId)) {
            GAME_STATE_AUTHORITY.addLog("The door cannot be opened from this side.", "interaction");
            return true;
        }
        GAME_STATE_AUTHORITY.addLog("You open the " + (door.doorClass || "door") + " and pass through.", "interaction");
        finishTalkerEncounter("opened");
        return true;
    }
    if (activeTalkerEncounter.record.talkerId === "obelisk") return handleObeliskTalkCommand(command);
    if (command === "ability.inspect") {
        if (TURN_AUTHORITY.isPlayerTurn()) {
            const record = activeTalkerEncounter.record;
            recordRuntimeInspect("inspect.talker", { talkerId: record.talkerId, talkerInstanceId: record.id });
            recordRuntimeTalk("talk.inspect", { talkerId: record.talkerId, talkerInstanceId: record.id });
            const mood = getTalkerMood(record);
            const demand = getTalkerDemandLabel(record.demand);
            GAME_STATE_AUTHORITY.addLog(
                "You inspect " + getTalkerName(record) + ". It seems " + mood +
                " and still wants " + demand + ".",
                "interaction"
            );
            INTERFACE_AUTHORITY.setTalkEncounter(
                getTalkInterfaceState(true, false)
            );
        }
        return true;
    }
    if (command === "talk.attack") {
        if (TURN_AUTHORITY.isPlayerTurn()) finishTalkerEncounter("neutral");
        return true;
    }
    if (command === "talk.refuse") {
        finishTalkerEncounter("refused");
        return true;
    }
    if (command === "talk.giveItem") {
        if (!TURN_AUTHORITY.isPlayerTurn()) return true;
        INTERFACE_AUTHORITY.setTalkEncounter(getTalkInterfaceState(true, true));
        INTERFACE_AUTHORITY.setPanel("BAG");
        return true;
    }    if (command === "talk.shop") {
        if (activeTalkerEncounter.record.talkerId !== "yamauba" || !TURN_AUTHORITY.isPlayerTurn()) return true;
        INTERFACE_AUTHORITY.setTalkEncounter({ ...getTalkInterfaceState(true, false), shopMode: true });
        INTERFACE_AUTHORITY.setPanel("MERCHANT");
        return true;
    }
    if (command === "talk.shopBack") {
        if (activeTalkerEncounter.record.talkerId !== "yamauba") return true;
        INTERFACE_AUTHORITY.setTalkEncounter(getTalkInterfaceState(true, false));
        INTERFACE_AUTHORITY.setPanel("ABILITIES");
        return true;
    }
    if (command === "talk.back") {
        if (!hasTalkItem(activeTalkerEncounter.record)) {
            GAME_STATE_AUTHORITY.addLog(
                "You cannot offer the requested item. The encounter ends without an offering.",
                "interaction"
            );
            finishTalkerEncounter("refused");
            return true;
        }
        INTERFACE_AUTHORITY.setTalkEncounter(getTalkInterfaceState(true, false));
        INTERFACE_AUTHORITY.setPanel("ABILITIES");
        return true;
    }
    if (command === "talk.giveGold") {
        giveTalkGold();
        return true;
    }
    if (command.startsWith("talk.giveItem.")) {
        const inventoryIndex = Number(command.slice("talk.giveItem.".length));
        if (Number.isInteger(inventoryIndex)) giveTalkItem(inventoryIndex);
        return true;
    }

    const combatAttempt =
        command.startsWith("spell.") ||
        command.startsWith("ability.") ||
        command.startsWith("occult.") ||
        command.startsWith("purification.") ||
        command.startsWith("dog.") ||
        command.startsWith("hound.") ||
        command.startsWith("companion.") ||
        command.startsWith("attack.") ||
        /^(inventory\.(feedDogTalisman|infuseTarot|callCharm|readSpellbook|transferSpellbook))\./.test(command);
    if (combatAttempt) {
        finishTalkerEncounter("neutral");
        return true;
    }
    return false;
}


/* =========================================================
   BATTLE FORMATION POSITION RESOLVER
   ========================================================= */

function getBattleRoomRegion(tiles, player) {
    if (!Array.isArray(tiles) || !player) return null;
    const tileMap = new Map(tiles.map(tile => [tile.x + "," + tile.z, tile]));
    const start = tileMap.get(Math.floor(player.x) + "," + Math.floor(player.z));
    if (!start || !["battleRoom", "bossRoom", "stalkerRoom"].includes(start.terrain)) return null;
    const visited = new Set(), queue = [{ x: start.x, z: start.z }], region = [];
    visited.add(start.x + "," + start.z);
    while (queue.length) {
        const current = queue.shift(), tile = tileMap.get(current.x + "," + current.z);
        if (tile) region.push(tile);
        for (const [dx, dz] of [[0,-1],[1,0],[0,1],[-1,0]]) {
            const x = current.x + dx, z = current.z + dz, key = x + "," + z, next = tileMap.get(key);
            if (next && next.terrain === start.terrain && !visited.has(key)) { visited.add(key); queue.push({ x, z }); }
        }
    }
    if (!region.length) return null;
    const xs = region.map(tile => tile.x), zs = region.map(tile => tile.z);
    const bounds = { minX: Math.min(...xs), maxX: Math.max(...xs), minZ: Math.min(...zs), maxZ: Math.max(...zs) };
    const spanX = bounds.maxX - bounds.minX + 1, spanZ = bounds.maxZ - bounds.minZ + 1;
    const direction = player.direction;
    const perpendicularSpan = direction === 0 || direction === 2 ? spanX : spanZ;
    const forwardDepth = direction === 0 ? player.z - bounds.minZ + 0.5
        : direction === 1 ? bounds.maxX - player.x + 0.5
        : direction === 2 ? bounds.maxZ - player.z + 0.5
        : player.x - bounds.minX + 0.5;
    const minimumSpan = Math.min(spanX, spanZ);
    const maxSize = minimumSpan >= 9 ? "X-Large" : minimumSpan >= 7 ? "Large" : minimumSpan >= 5 ? "Medium" : "Small";
    return { tiles: region, bounds, spanX, spanZ, perpendicularSpan, forwardDepth, tileCount: region.length, occupancyBudget: Math.max(1, Math.floor((region.length - 1) * 0.5)), maxSize, roomType: start.terrain };
}

function getBattleRoomProfile() {
    const floor = activeDungeonBundle?.floors?.find(entry => entry.role === "battleMap");
    if (!floor?.battlePosition) return null;
    return getBattleRoomRegion(floor.tiles, floor.battlePosition);
}

function resolveBattleFormationOptions(snapshot, enemies) {
    const mapData = WORLD_AUTHORITY.getMapData(), player = WORLD_AUTHORITY.getPlayerState();
    const room = getBattleRoomRegion(mapData?.tiles, player);
    if (!room) { activeBattleRoomTileKeys = null; activeBattleRoomTiles = null; return {}; }
    const ranks = { Small: 1, Medium: 2, Large: 3, "X-Large": 4 };
    const roomRank = ranks[room.maxSize] || 1;
    const dimensions = { Small: { depth: 0.8 }, Medium: { depth: 1.3 }, Large: { depth: 2 }, "X-Large": { depth: 3 } };
    if (enemies.some(enemy => getYomaDefinition(enemy.yomaId)?.category === "Boss") && room.roomType !== "bossRoom") throw new Error("Boss Yōma require the authored red Boss Room terrain.");
    if (enemies.some(enemy => getYomaDefinition(enemy.yomaId)?.category === "Stalker") && room.roomType !== "stalkerRoom") throw new Error("Stalker Yōma require the authored dark-grey Stalker Room terrain.");
    if (room.roomType === "stalkerRoom" && !enemies.some(enemy => getYomaDefinition(enemy.yomaId)?.category === "Stalker")) throw new Error("Dark-grey Stalker Rooms are reserved for Stalker encounters.");
    const largest = enemies.reduce((size, enemy) => (ranks[enemy.size] || 99) > (ranks[size] || 0) ? enemy.size : size, "Small");
    if ((ranks[largest] || 99) > roomRank) throw new RangeError("Battle Room is too small for " + largest + " Yōma; minimum room span is " + (largest === "Medium" ? 5 : largest === "Large" ? 7 : 9) + " tiles.");
    const maximumDepth = Math.max(...enemies.map(enemy => dimensions[enemy.size]?.depth || dimensions.Medium.depth));
    if (room.forwardDepth < maximumDepth + 0.2) throw new RangeError("Battle Room has insufficient clear depth in front of the Battle Player for the selected Yōma.");
    activeBattleRoomTiles = room.tiles.map(tile => ({ x: tile.x, z: tile.z }));
    activeBattleRoomTileKeys = new Set(activeBattleRoomTiles.map(tile => tile.x + "," + tile.z));
    return {
        maximumColumns: 2,
        maximumRows: 2,
        maximumWidth: Math.max(0.5, room.perpendicularSpan - 0.2),
        horizontalSpacing: 0.18,
        depthSpacing: 0.18,
        baseDepth: -(room.forwardDepth / 2)
    };
}

function resolveBattleEnemyPosition(formationPosition, enemy, index, reservedFootprints = []) {
    const player = WORLD_AUTHORITY.getPlayerState();

    if (!player) {
        throw new Error(
            "World player position is unavailable."
        );
    }

    const localPosition = formationPosition.position;

    if (
        !localPosition ||
        !Number.isFinite(localPosition.x) ||
        !Number.isFinite(localPosition.y) ||
        !Number.isFinite(localPosition.z)
    ) {
        throw new TypeError(
            "Battle formation returned invalid position coordinates."
        );
    }

    const yaw = -player.direction * Math.PI / 2;
    const cosine = Math.cos(yaw);
    const sine = Math.sin(yaw);

    const worldOffsetX =
        localPosition.x * cosine +
        localPosition.z * sine;

    const worldOffsetZ =
        -localPosition.x * sine +
        localPosition.z * cosine;

    const position = { x: player.x + 0.5 + worldOffsetX, y: localPosition.y, z: player.z + 0.5 + worldOffsetZ };
    const rotation = {
        x: formationPosition.rotation?.x ?? 0,
        y: yaw + (formationPosition.rotation?.y ?? 0),
        z: formationPosition.rotation?.z ?? 0
    };
    const dimensions = formationPosition.dimensions;
    if (!dimensions || !Number.isFinite(dimensions.width) || !Number.isFinite(dimensions.depth))
        throw new Error("Yōma formation is missing size-derived footprint dimensions.");
    const isInsideBattleRoom = footprint => !activeBattleRoomTileKeys || footprint.tiles.every(key => activeBattleRoomTileKeys.has(key));
    let resolvedPosition = position;
    let validation = WORLD_AUTHORITY.validateYomaFootprint(resolvedPosition, dimensions.width, dimensions.depth, rotation.y, reservedFootprints);
    if ((!validation.valid || !isInsideBattleRoom(validation)) && Array.isArray(activeBattleRoomTiles)) {
        const forward = [{ x: 0, z: -1 }, { x: 1, z: 0 }, { x: 0, z: 1 }, { x: -1, z: 0 }][player.direction];
        const minimumForward = Math.max(dimensions.width, dimensions.depth) / 2 + 0.2;
        const candidates = activeBattleRoomTiles.map(tile => ({ x: tile.x + 0.5, y: localPosition.y, z: tile.z + 0.5 }))
            .filter(candidate => (candidate.x - (player.x + 0.5)) * forward.x + (candidate.z - (player.z + 0.5)) * forward.z >= minimumForward)
            .sort((a, b) => (a.x - position.x) ** 2 + (a.z - position.z) ** 2 - ((b.x - position.x) ** 2 + (b.z - position.z) ** 2));
        for (const candidate of candidates) {
            const attempt = WORLD_AUTHORITY.validateYomaFootprint(candidate, dimensions.width, dimensions.depth, rotation.y, reservedFootprints);
            if (attempt.valid && isInsideBattleRoom(attempt)) { resolvedPosition = candidate; validation = attempt; break; }
        }
    }
    if (!validation.valid || !isInsideBattleRoom(validation)) {
        throw new Error(`Yōma ${enemy?.yomaId || enemy?.participantId || index} cannot fit at formation slot ${formationPosition.slot?.row || "?"}:${formationPosition.slot?.column || "?"} inside the authored Battle Room (${validation.reason || "outside-battle-room"}).`);
    }
    return { position: resolvedPosition, rotation, scale: formationPosition.scale ?? 1, footprint: validation };
}

function rebindActiveWorld(mapData, playerPosition, persistence, dungeonBundle, floorIndex, options = {}) {
    for(const candleId of persistence?.extinguishedFalseCandles||[])extinguishedFalseCandles.add(candleId);
    WORLD_AUTHORITY.replaceWorld(mapData, playerPosition, persistence?.worldState || null);
    const world = WORLD_AUTHORITY.getWorld();
    SPATIAL_AUTHORITY.rebindWorld(world);
    GEOMETRY_AUTHORITY.rebindWorld(world);
    RENDERING_AUTHORITY.rebindWorld();
    YOMA_INSTANCE_AUTHORITY.rebindWorldRoot(world.getWorldRoot());
    activeDungeonBundle = dungeonBundle;
    activeDungeonFloorIndex = floorIndex;
    activateMapContent(mapData, persistence, options);
    restoreMapContentPersistence(persistence);
    return world;
}

function prepareBattleMapForEncounter(encounter) {
    if (encounter?.metadata?.encounterType === "talk") return false;
    if (activeBattleWorldContext) {
        throw new Error("[XANADU] A Battle Map transition is already active.");
    }

    const explorationMap = WORLD_AUTHORITY.getMapData();
    const explorationPlayer = { ...WORLD_AUTHORITY.getPlayerState() };
    const dungeonBundle = activeDungeonBundle;
    if (!explorationMap || !dungeonBundle || !Array.isArray(dungeonBundle.floors)) {
        return false;
    }

    const battleFloorIndex = dungeonBundle.floors.findIndex(floor =>
        floor.role === "battleMap"
    );
    if (battleFloorIndex < 0) return false;

    const battleMap = dungeonBundle.floors[battleFloorIndex];
    const arrival = battleMap.battlePosition;
    const arrivalTile = arrival && battleMap.tiles.find(tile => tile.x === arrival.x && tile.z === arrival.z);
    if (!arrival || !Number.isInteger(arrival.x) || !Number.isInteger(arrival.z) ||
        !Number.isInteger(arrival.direction) || arrival.direction < 0 || arrival.direction > 3 ||
        !arrivalTile || !["battleRoom", "bossRoom", "stalkerRoom"].includes(arrivalTile.terrain)) {
        throw new Error("[XANADU] The authored Battle Map requires a valid Battle Player marker on Battle Room or Boss Room terrain.");
    }
    const roomProfile = getBattleRoomRegion(battleMap.tiles, arrival);
    const encounterYoma = getYomaDefinition(encounter?.metadata?.yomaId);
    if (encounterYoma?.category === "Boss" && arrivalTile.terrain !== "bossRoom") {
        throw new Error("[XANADU] Boss encounters require the authored red Boss Room.");
    }
    if (encounterYoma?.category === "Stalker" && arrivalTile.terrain !== "stalkerRoom") {
        throw new Error("[XANADU] Stalker encounters require the authored dark-grey Stalker Room.");
    }
    if (arrivalTile.terrain === "stalkerRoom" && encounterYoma?.category !== "Stalker") {
        throw new Error("[XANADU] Dark-grey Stalker Battle Rooms are reserved for Stalker encounters.");
    }
    const sizeRanks = { Small: 1, Medium: 2, Large: 3, "X-Large": 4 };
    const roomRank = sizeRanks[roomProfile?.maxSize] || 0;
    if (encounterYoma?.size && (sizeRanks[encounterYoma.size] || 99) > roomRank) {
        throw new Error("[XANADU] The authored Battle Room is too small for " + encounterYoma.name + ".");
    }

    const persistence = captureMapPersistence(explorationMap);
    const previousFloorIndex = activeDungeonFloorIndex;
    const sourceRoomId = getMapRoomId(explorationPlayer);
    WORLD_AUTHORITY.setMovementLocked(true);

    try {
        mapPersistenceLedger.set(explorationMap.id, persistence);
        clearMapContent(explorationMap.id);
        rebindActiveWorld(
            battleMap,
            { x: arrival.x, z: arrival.z, direction: arrival.direction },
            null,
            dungeonBundle,
            battleFloorIndex,
            { playExplorationAmbience: false }
        );

        activeBattleWorldContext = {
            explorationMap,
            explorationPlayer,
            persistence,
            dungeonBundle,
            floorIndex: previousFloorIndex,
            battleMapId: battleMap.id,
            sourceRoomId
        };

        const materialTask = RENDERING_AUTHORITY.applyWorldMaterials();
        Promise.resolve(materialTask).catch(error => {
            console.error("[XANADU] Battle Map material application failed.", error);
        });

        console.info("[XANADU] Battle Map entered before combat manifestation.", {
            encounterId: encounter.encounterId,
            from: explorationMap.id,
            to: battleMap.id,
            arrival: WORLD_AUTHORITY.getPlayerState()
        });
        return true;
    } catch (error) {
        try {
            clearMapContent(battleMap.id);
            rebindActiveWorld(
                explorationMap,
                explorationPlayer,
                persistence,
                dungeonBundle,
                previousFloorIndex
            );
            activeBattleRoomTileKeys = null;
            activeBattleRoomTiles = null;
            WORLD_AUTHORITY.setMovementLocked(false);
            const materialTask = RENDERING_AUTHORITY.applyWorldMaterials();
            Promise.resolve(materialTask).catch(restoreError => {
                console.error("[XANADU] Exploration material restoration failed.", restoreError);
            });
        } catch (restoreError) {
            WORLD_AUTHORITY.setMovementLocked(true);
            throw new AggregateError(
                [error, restoreError],
                "[XANADU] Battle Map entry failed and exploration could not be restored."
            );
        }
        throw error;
    }
}

function restoreExplorationAfterBattle() {
    const context = activeBattleWorldContext;
    if (!context) {
        // Some scripted encounters do not replace the active map. They still
        // must release the exploration movement gate when their battle ends.
        WORLD_AUTHORITY.setMovementLocked(false);
        return false;
    }

    WORLD_AUTHORITY.setMovementLocked(true);
    try {
        clearMapContent(context.battleMapId);
        rebindActiveWorld(
            context.explorationMap,
            context.explorationPlayer,
            context.persistence,
            context.dungeonBundle,
            context.floorIndex
        );
        WORLD_AUTHORITY.setMovementLocked(false);
        activeBattleWorldContext = null;
        activeBattleRoomTileKeys = null;
        activeBattleRoomTiles = null;

        const materialTask = RENDERING_AUTHORITY.applyWorldMaterials();
        Promise.resolve(materialTask).catch(error => {
            console.error("[XANADU] Exploration material restoration failed.", error);
        });

        console.info("[XANADU] Exploration floor restored after battle.", {
            mapId: context.explorationMap.id,
            player: WORLD_AUTHORITY.getPlayerState()
        });
        return true;
    } catch (error) {
        WORLD_AUTHORITY.setMovementLocked(true);
        console.error("[XANADU] Could not restore exploration after battle.", error);
        throw error;
    }
}


function completeBattleWorldReturn(options = {}) {
    const endedRoomId = options.endedRoomId || null;
    const wasStalkerFollowUp = options.wasStalkerFollowUp === true;
    const restored = restoreExplorationAfterBattle();
    if (!restored && activeBattleWorldContext) {
        throw new Error("Exploration could not be restored after the encounter.");
    }

    companionTurnState = null;
    INTERFACE_AUTHORITY.setCombatTurn(null);
    INTERFACE_AUTHORITY.setCombatDataTarget(null);
    INTERFACE_AUTHORITY.setPressTurnState(null);
    INTERFACE_AUTHORITY.setInteractionButtonMode("INSPECT");
    INTERFACE_AUTHORITY.setDoorPrompt(null);
    INTERFACE_AUTHORITY.closeDoorKeyInventory();
    INTERFACE_AUTHORITY.setTalkEncounter(null);
    pendingDoorUnlock = null;
    pendingDeceptivePrompt = null;
    INTERFACE_AUTHORITY.dismissBattleResults?.();

    pendingBattleResults = null;
    loggedEncounterId = null;
    activeBattleRoomId = null;
    activeBattleIsStalkerFollowUp = false;
    encounterPersistenceSnapshot = null;

    if (options.allowStalkerFollowUp === true && !wasStalkerFollowUp && endedRoomId) {
        const eligible = activeStalkerMarkers.filter(marker => marker.roomId === endedRoomId);
        if (eligible.length && Math.random() < LOW_CHANCE) {
            const marker = eligible[Math.floor(Math.random() * eligible.length)];
            try {
                const playerPosition = WORLD_AUTHORITY.getPlayerState();
                GAME_STATE_AUTHORITY.addLog("Before you can catch your breath, something moves nearby.", "exploration");
                YOMA_MANIFESTATION_AUTHORITY.beginManifestationEncounter({
                    id: "map-" + marker.mapId + "-stalker-follow-up-" + (++stalkerEncounterNumber),
                    yomaId: marker.yomaId,
                    position: { x: playerPosition.x + 0.5, z: playerPosition.z + 0.5 },
                    metadata: {
                        mapMarkerType: marker.type || (marker.mimic ? "stalkerMimicChestMarker" : "stalkerSpawnMarker"),
                        sourceMarkerId: marker.id,
                        stalkerFollowUp: true
                    }
                });
            } catch (error) {
                console.error("[XANADU] Stalker post-battle follow-up failed.", error);
            }
        }
    }
    return true;
}

/* =========================================================
   ENCOUNTER SYSTEM CONNECTION
   ========================================================= */

function connectBattleSystems(runtime) {
    const world =
        runtime.getAuthority("world");

    const battle =
        runtime.getAuthority("battle");

    const randomEncounter =
        runtime.getAuthority("yoma-encounter");

    const manifestation =
        runtime.getAuthority("yoma-manifestation");

    if (!world || !battle || !randomEncounter || !manifestation) {
        throw new Error(
            "One or more battle encounter authorities are unavailable."
        );
    }

    connectWorldAudioEvents(world);

    if (
        typeof randomEncounter.setPartyProvider !== "function" ||
        typeof randomEncounter.setBattleRoomProvider !== "function" ||
        typeof manifestation.setPartyProvider !== "function"
    ) {
        throw new Error(
            "Encounter party-provider interfaces are unavailable."
        );
    }

    if (
        typeof world.connectEncounterSystems !== "function"
    ) {
        throw new Error(
            "World encounter integration is unavailable."
        );
    }

    if (
        typeof YOMA_BATTLE_ADAPTER.setPositionResolver !== "function"
    ) {
        throw new Error(
            "Yōma battle position resolver is unavailable."
        );
    }

    if (typeof battle.setBeforeBattleStartHandler !== "function") {
        throw new Error("Battle Authority does not expose its pre-start lifecycle hook.");
    }
    battle.setBeforeBattleStartHandler(prepareBattleMapForEncounter);

    randomEncounter.setPartyProvider(
        getBattlePartyParticipants
    );
    randomEncounter.setBattleRoomProvider(getBattleRoomProfile);

    randomEncounter.setEnemyMetadataProvider(() => {
        const keyType = roomKeyLootProvider?.(world.getPlayerState());
        return keyType ? { keyType } : {};
    });

    manifestation.setPartyProvider(
        getBattlePartyParticipants
    );

    manifestation.setEnemyMetadataProvider(position => {
        const keyType = roomKeyLootProvider?.(position);
        return keyType ? { keyType } : {};
    });

    YOMA_BATTLE_ADAPTER.setPositionResolver(
        resolveBattleEnemyPosition
    );
    YOMA_BATTLE_ADAPTER.setFormationOptionsResolver(resolveBattleFormationOptions);

    world.connectEncounterSystems({
        battle,
        randomEncounter,
        manifestation
    });

    battle.subscribe(snapshot => {
        // Battle notifications may be nested: an earlier subscriber can finish
        // this encounter before this callback receives its older snapshot.
        // Ignore stale phase/encounter events rather than mutating a finished battle.
        const currentBattle = battle.getState();
        if (!snapshot || !currentBattle ||
            snapshot.phase !== currentBattle.phase ||
            snapshot.encounterId !== currentBattle.encounterId) {
            return;
        }

        if (snapshot.phase === "initializing") {
            lastAudioPlayerHp = null;
        } else if (snapshot.phase === "active") {
            const currentPlayer = battle.getParticipant("player");
            const currentHp = Number(currentPlayer?.vitals?.hp);
            if (Number.isFinite(currentHp)) {
                if (lastAudioPlayerHp !== null && currentHp < lastAudioPlayerHp) {
                    void dispatchAudioEvent("player.reaction.hurt");
                }
                lastAudioPlayerHp = currentHp;
            }
        } else if (snapshot.phase === "ended") {
            lastAudioPlayerHp = null;
        }

        if (snapshot?.phase === "initializing" && snapshot.encounterId) {
            if (!encounterPersistenceSnapshot || encounterPersistenceSnapshot.encounterId !== snapshot.encounterId) {
                encounterPersistenceSnapshot = {
                    encounterId: snapshot.encounterId,
                    state: GAME_STATE_AUTHORITY.getState()
                };
            }
            resetEncounterRuntimeState();
            encounterRewardBaseline = GAME_STATE_AUTHORITY.getState();
            encounterExperienceAwarded = 0;
        }
        if (snapshot?.phase === "active" && snapshot.encounterId !== loggedEncounterId) {
            loggedEncounterId = snapshot.encounterId;
            const isTalkEncounter = snapshot.metadata?.encounterType === "talk";
            const sourceMarker = activeStalkerMarkers.find(marker => marker.id === snapshot.metadata?.sourceMarkerId);
            activeBattleRoomId = sourceMarker?.roomId || activeBattleWorldContext?.sourceRoomId || getMapRoomId(WORLD_AUTHORITY.getPlayerState());
            activeBattleIsStalkerFollowUp = snapshot.metadata?.stalkerFollowUp === true;
            if (!isTalkEncounter) {
                flushPendingEnemyRewards(); recordedEnemyDefeats.clear();
                abilityCooldowns.clear();
                hunterPoachSkipNextPlayerTurn = false; hunterShotCorrection = null;
                mercenarySedativeSkipNextPlayerTurn = false;

                const conditions = GAME_STATE_AUTHORITY.getConditions().map(condition =>
                    condition.pendingCombatActivation
                        ? { ...condition, active: true, pendingCombatActivation: false }
                        : condition
                ).filter(condition => condition.id !== "temperance");
                GAME_STATE_AUTHORITY.replaceCollection("conditions", conditions);
                const dogState = GAME_STATE_AUTHORITY.getDogState();
                if (dogState.spellbookConditionSlot?.pendingCombatActivation) {
                    GAME_STATE_AUTHORITY.updateDog({
                        spellbookConditionSlot: { ...dogState.spellbookConditionSlot, active: true, pendingCombatActivation: false }
                    });
                }

                const player = battle.getParticipant("player");
                if (player) {
                    const spellbookConditions = GAME_STATE_AUTHORITY.getActiveSpellbookConditions().map(condition => ({
                        type: "spellbook_condition",
                        conditionId: condition.id,
                        conditionName: condition.name,
                        spellbookId: condition.spellbookId,
                        source: condition.source,
                        sourceId: condition.source === "dog" ? "dog" : "player",
                        ...(Number.isInteger(condition.remainingTurns) ? { remainingTurns: condition.remainingTurns } : {}),
                        ...(Number.isInteger(condition.remainingSteps) ? { remainingSteps: condition.remainingSteps } : {})
                    }));
                    battle.updateParticipant("player", {
                        conditions: [
                            ...(player.conditions || []).filter(condition => condition.type !== "spellbook_condition"),
                            ...spellbookConditions
                        ]
                    });
                }
            }
            if (!isTalkEncounter && String(GAME_STATE_AUTHORITY.getPlayerState()?.class || "").toLowerCase() === "gambler") {
                prepareGamblerValidator();
            }
            const enemy = snapshot.participants?.find(participant => participant.side === "enemy");
            if (!isTalkEncounter) {
                const encounterCategory = String(enemy?.metadata?.yomaCategory || "Mob");
                void transitionAudioScene("enterBattle", encounterCategory);
                logCombat(`Encounter started: ${enemy?.name || "Hostile Yōma"}.`);
            }
        } else if (snapshot?.phase === "ended" && loggedEncounterId) {
            const isTalkEncounter = snapshot.metadata?.encounterType === "talk";
            const endedRoomId = activeBattleRoomId;
            const wasStalkerFollowUp = activeBattleIsStalkerFollowUp;
            const outcome = snapshot.result?.outcome || "escaped";

            companionTurnState = null;
            if (!isTalkEncounter) {
                CHARM_YOMA_AUTHORITY.clearRegistrations();
                abilityCooldowns.clear();
                hunterPoachSkipNextPlayerTurn = false;
                hunterShotCorrection = null;
                mercenarySedativeSkipNextPlayerTurn = false;
                INTERFACE_AUTHORITY.setCombatTurn(null);
                INTERFACE_AUTHORITY.setCombatDataTarget(null);
                INTERFACE_AUTHORITY.setPressTurnState(null);
                INTERFACE_AUTHORITY.setInteractionButtonMode("INSPECT");
            }

            if (!isTalkEncounter && (outcome === "victory" || outcome === "defeat")) {
                // Terminal presentation music begins with the corresponding
                // results screen; it never changes the resolved battle outcome.
                if (outcome === "victory") void transitionAudioScene("enterVictory");
                else void transitionAudioScene("enterDeathResults");

                // Keep the encounter context until the player has reviewed the
                // appropriate terminal report and explicitly continues.
                pendingBattleResults = {
                    encounterId: snapshot.encounterId,
                    endedRoomId,
                    wasStalkerFollowUp,
                    outcome
                };
                encounterRewardBaseline = null;
                return;
            }

            if (!isTalkEncounter) {
                try {
                    completeBattleWorldReturn({
                        endedRoomId,
                        wasStalkerFollowUp,
                        allowStalkerFollowUp: false
                    });
                } catch (error) {
                    console.error("[XANADU] Battle ended without a successful exploration-floor restore.", error);
                }
            } else {
                loggedEncounterId = null;
                activeBattleRoomId = null;
                activeBattleIsStalkerFollowUp = false;
            }
        }
    });

    console.info(
        "[XANADU] Battle encounter systems connected."
    );

    console.info(
        "[XANADU] Battle party provider ready.",
        getBattlePartyParticipants()
    );

    console.info(
        "[XANADU] Yōma battle position resolver ready."
    );
}


/* =========================================================
   RUNTIME STARTUP
   ========================================================= */


function spawnTalkerInstance({
    instanceId, talkerId, position, createModel,
    demand = getTalkerDemand(talkerId),
    inspectTargetId = null, inspectTargets = [],
    recordFields = {}, isPlacementValid = null, onPlacementRejected = null
}) {
    const model = createModel();
    if (!model) return null;
    if (typeof isPlacementValid === "function" && !isPlacementValid(model)) {
        if (typeof onPlacementRejected === "function") onPlacementRejected(model);
        return null;
    }
    const record = {
        id: instanceId, talkerId, model, demand, position, inspectTargetId,
        inspectTargetIds: inspectTargets.map(target => target.id),
        edges: [], ...recordFields
    };
    talkerRecords.set(instanceId, record);
    WORLD_AUTHORITY.registerFieldObject({
        id: instanceId, kind: "talker", talkerId,
        x: position.x, z: position.z, encounterStart: "talk",
        metadata: {
            inspectTargetId,
            inspectTargets: inspectTargets.map(target => ({
                id: target.id, x: target.x, z: target.z,
                ...(target.direction ? { direction: target.direction } : {})
            })),
            edges: (record.edges || []).map(edge => ({ ...edge })),
            transform: {
                position: { x: model.position.x, y: model.position.y, z: model.position.z },
                rotation: { y: model.rotation.y },
                scale: { x: model.scale.x, y: model.scale.y, z: model.scale.z }
            }
        }
    });
    const eyeTargetId="talker-eye-"+instanceId;
    WORLD_AUTHORITY.registerObservationTarget({id:eyeTargetId,type:"talker",object:model,x:position.x,z:position.z,label:getTalkerName({talkerId}),metadata:{talkerId:instanceId},describe:()=>getTalkerName({talkerId})+" is here. Hold the Eye to acquire this character."});
    record.eyeObservationId=eyeTargetId;
    for (const target of inspectTargets) {
        WORLD_AUTHORITY.registerInspectableTarget({
            id: target.id, type: "talker", x: target.x, z: target.z,
            ...(target.direction ? { direction: target.direction } : {}),
            inspect: () => ({ talkerId: instanceId })
        });
    }
    if (inspectTargetId) {
        WORLD_AUTHORITY.registerInspectableTarget({
            id: inspectTargetId, type: "talker", x: position.x, z: position.z,
            inspect: () => ({ talkerId: instanceId })
        });
    }
    return record;
}

function buildFalseCandleAssociations(mapData) {
    falseDoorSwitches.clear(); falseCandleDoorLinks.clear(); falseDoorWorldIds.clear(); falseDoorKeyById.clear();
    const world=WORLD_AUTHORITY.getWorld();
    for(const candleId of extinguishedFalseCandles)WORLD_AUTHORITY.extinguishCandle(candleId);
    const floors=Array.isArray(activeDungeonBundle?.floors)&&activeDungeonBundle.floors.length
        ? activeDungeonBundle.floors.map((floor,index)=>({floor,index}))
        : [{floor:mapData,index:0}];
    const doors=[],candles=[];
    for(const {floor,index} of floors){
        const floorId=floor.id||mapData.id, floorIndex=Number.isInteger(floor.floorIndex)?floor.floorIndex:index;
        for(const entry of floor.deceptions||[])if(entry.state==="falseDoor"&&entry.target.startsWith("e:")){
            const [x,z,side]=entry.target.slice(2).split(",");
            doors.push({key:floorId+"|"+entry.target.slice(2),floorId,floorIndex,x:Number(x),z:Number(z),side});
        }
        for(const entry of floor.deceptions||[])if(entry.state==="falseCandle"&&entry.target.startsWith("p:")){
            const [x,z]=entry.target.slice(2).split(",");
            candles.push({id:"candle_map_"+floorId+"_"+Number(x)+"_"+Number(z),floorId,floorIndex,x:Number(x),z:Number(z)});
        }
    }
    for(const door of doors){
        const candidates=candles.filter(candle=>Math.abs(candle.floorIndex-door.floorIndex)<=1&&Math.hypot(candle.x-door.x,candle.z-door.z)<=75);
        const overlappingDoors=doors.filter(other=>other.key!==door.key&&candidates.some(candle=>Math.abs(candle.floorIndex-other.floorIndex)<=1&&Math.hypot(candle.x-other.x,candle.z-other.z)<=75));
        const ledgerKey=(activeDungeonBundle?.manifest?.id||mapData.id)+":"+door.key;
        let required=falseDoorRequirementLedger.get(ledgerKey);
        if(!required){
            if(overlappingDoors.length===0)required=candidates.map(candle=>candle.id);
            else if(candidates.length){
                const minimum=candles.length>doors.length?2:1;
                const count=Math.min(candidates.length,minimum+Math.floor(Math.random()*Math.max(1,candidates.length-minimum+1)));
                required=[...candidates].sort(()=>Math.random()-0.5).slice(0,count).map(candle=>candle.id);
            }else required=[];
            falseDoorRequirementLedger.set(ledgerKey,required);
            WORLD_AUTHORITY.setWorldRuntimeRecord("falseDoorRequirementLedger", [...falseDoorRequirementLedger.entries()].map(([key, value]) => ({ key, value: [...value] })));
        }
        falseDoorSwitches.set(door.key,required);
        for(const candleId of required){if(!falseCandleDoorLinks.has(candleId))falseCandleDoorLinks.set(candleId,[]);falseCandleDoorLinks.get(candleId).push(door.key);}
        if(door.floorId===mapData.id){
            const liveDoor=world?.getDoorAtEdge?.(door.x,door.z,door.side);
            if(liveDoor?.id){falseDoorWorldIds.set(door.key,liveDoor.id);falseDoorKeyById.set(liveDoor.id,door.key);}
        }
    }
    for(const [doorKey,doorId] of falseDoorWorldIds){
        const required=falseDoorSwitches.get(doorKey)||[];
        if(required.length&&required.every(candleId=>extinguishedFalseCandles.has(candleId)))WORLD_AUTHORITY.demolishDoor(doorId);
        world?.setObservationTargetAction?.(doorId,required.length?"ANALYZE":"LOCKPICK");
    }
}
function getEyeActionForType(type,target=null) {
    if(type==="false_door"){
        const doorId=target?.metadata?.doorId||target?.id;
        const doorKey=falseDoorKeyById.get(doorId);
        return (doorKey&&(falseDoorSwitches.get(doorKey)||[]).length>0)?"ANALYZE":"LOCKPICK";
    }
    return ({false_wall:"DEMOLISH",booby_trapped_chest:"DISARM",booby_trapped_door:"LOCKPICK",false_candle:"EXTINGUISH",magically_sealed_door:"DISPEL"})[type]||"INTERACT";
}
function spawnFalseCandleRoomChest(target) {
    const map=WORLD_AUTHORITY.getMapData(),roomId=activeMapRoomLookup.get(target.x+","+target.z);
    if(!roomId||!map)return false;
    const candidates=(map.tiles||[]).filter(tile=>activeMapRoomLookup.get(tile.x+","+tile.z)===roomId&&(tile.x!==target.x||tile.z!==target.z));
    for(const tile of candidates.sort(()=>Math.random()-0.5)){
        const id="false-candle-chest-"+map.id+"-"+tile.x+"-"+tile.z+"-"+Date.now();
        if(WORLD_AUTHORITY.getWorld()?.spawnNormalChest?.(tile.x,tile.z,id)){
            GAME_STATE_AUTHORITY.addLog("The extinguished candle reveals an ordinary chest in the room.","exploration");return true;
        }
    }
    GAME_STATE_AUTHORITY.addLog("The candle's effect is felt, but no clear floor space can hold a chest.","exploration");return false;
}
function drawFalseCandleStalker(target) {
    const pool=new Set(YOMA_MANIFESTATION_AUTHORITY.getManifestationPool());
    const candidates=getYomaByCategory("Stalker").filter(yoma=>pool.has(yoma.id));
    const roomId=activeMapRoomLookup.get(target.x+","+target.z);
    if(!roomId||!candidates.length){GAME_STATE_AUTHORITY.addLog("The candle gutters out. Nothing answers the call.","exploration");return false;}
    const yoma=candidates[Math.floor(Math.random()*candidates.length)];
    const marker={id:"false-candle-stalker-"+(++stalkerEncounterNumber),index:stalkerEncounterNumber,mapId:WORLD_AUTHORITY.getMapData()?.id||"map",yomaId:yoma.id,position:{x:target.x,z:target.z},roomId,mimic:false,armed:false,ambushTriggered:false,mimicTriggered:false};
    try{return beginStalkerEncounter(marker,WORLD_AUTHORITY.getPlayerState(),"false-candle");}
    catch(error){console.error("[XANADU] False Candle Stalker draw failed.",error);return false;}
}
function getWorldEventHumanityBonus() {
    const humanity = Math.max(0, Number(GAME_STATE_AUTHORITY.getPlayerState()?.stats?.humanity) || 0);
    return humanity * 0.0001;
}
function rollWorldEventOutcome(outcomes) {
    const entries = Array.isArray(outcomes) ? outcomes.map(entry => ({ ...entry })) : [];
    const positiveCount = entries.filter(entry => entry.polarity === "positive").length;
    const negativeCount = entries.filter(entry => entry.polarity === "negative").length;
    if (!entries.length) return null;
    const requestedBonus = getWorldEventHumanityBonus();
    const negativeTotal = entries.filter(entry => entry.polarity === "negative")
        .reduce((sum, entry) => sum + Math.max(0, Number(entry.chance) || 0), 0);
    const appliedBonus = positiveCount > 0
        ? Math.min(requestedBonus, negativeTotal / positiveCount)
        : 0;
    const totalPositiveBonus = appliedBonus * positiveCount;
    const negativeReduction = negativeCount ? totalPositiveBonus / negativeCount : 0;
    for (const entry of entries) {
        if (entry.polarity === "positive") entry.chance += appliedBonus;
        else if (entry.polarity === "negative") entry.chance -= negativeReduction;
        entry.chance = Math.max(0, Number(entry.chance) || 0);
    }
    const total = entries.reduce((sum, entry) => sum + entry.chance, 0);
    if (total <= 0) return entries[entries.length - 1].id;
    let roll = Math.random() * total;
    for (const entry of entries) {
        roll -= entry.chance;
        if (roll < 0) return entry.id;
    }
    return entries[entries.length - 1].id;
}
function resolveFalseCandleEvent(target) {
    const outcome = rollWorldEventOutcome([
        { id: "chest", chance: LOW_CHANCE, polarity: "positive" },
        { id: "stalker", chance: LOW_CHANCE, polarity: "negative" },
        { id: "nothing", chance: MEDIUM_CHANCE, polarity: "neutral" },
        { id: "unclear", chance: 1 - LOW_CHANCE * 2 - MEDIUM_CHANCE, polarity: "neutral" }
    ]);
    if (outcome === "chest") { spawnFalseCandleRoomChest(target); return; }
    if (outcome === "stalker") { drawFalseCandleStalker(target); return; }
    if (outcome === "nothing") { GAME_STATE_AUTHORITY.addLog("The candle goes dark. Nothing else happens.","exploration"); return; }
    GAME_STATE_AUTHORITY.addLog("The candle goes dark, but its effect is unclear.","exploration");
}
function awardSpecialChestLoot() {
    const reward=Math.floor(Math.random()*3);
    if(reward===0){
        const yomas=["Unit","Swarm","Stalker","Boss"].flatMap(category=>getYomaByCategory(category));
        const candidates=yomas.flatMap(yoma=>(Array.isArray(yoma.skills)?yoma.skills:[]).map(skill=>({yoma,skill:typeof skill==="string"?skill:skill?.id}))).filter(entry=>typeof entry.skill==="string"&&entry.skill);
        if(candidates.length){const chosen=candidates[Math.floor(Math.random()*candidates.length)];GAME_STATE_AUTHORITY.addCollectionItem("inventory",{category:"TAROT",type:"TAROT",itemType:"TAROT",name:"Tarot",skill:chosen.skill,sourceYomaId:chosen.yoma.id,sourceYomaName:chosen.yoma.name});GAME_STATE_AUTHORITY.addLog("The chest yields a Tarot carrying "+chosen.skill+".","exploration");return;}
    }else if(reward===1){
        const spellbooks=getAllSpellbooks();
        if(spellbooks.length){const spellbook=spellbooks[Math.floor(Math.random()*spellbooks.length)];GAME_STATE_AUTHORITY.addSpellbookToInventory(spellbook.id);GAME_STATE_AUTHORITY.addLog("The chest yields a "+spellbook.name+" Spellbook.","exploration");return;}
    }
    const gold=2000+Math.floor(Math.random()*3001),player=GAME_STATE_AUTHORITY.getPlayerState();
    GAME_STATE_AUTHORITY.updatePlayer({gold:player.gold+gold});
    GAME_STATE_AUTHORITY.addLog("The chest yields "+gold.toLocaleString("en-US")+" Gold.","exploration");
}
function resolveDeceptivePrompt(accepted) {
    const pending=pendingDeceptivePrompt;pendingDeceptivePrompt=null;INTERFACE_AUTHORITY.setDoorPrompt(null);
    if(!pending)return;
    const world=WORLD_AUTHORITY.getWorld(),target=pending.target;
    if(!accepted){WORLD_AUTHORITY.turn(2);GAME_STATE_AUTHORITY.addLog("You turn away from the "+pending.kind.replaceAll("_"," ")+".","interaction");INTERFACE_AUTHORITY.setInteractionButtonMode("INSPECT");return;}
    if(pending.kind==="magically_sealed_door"){
        const player=GAME_STATE_AUTHORITY.getPlayerState();
        if(player.mp<1){GAME_STATE_AUTHORITY.addLog("Dispel requires 1 MP.","interaction");}
        else{
            GAME_STATE_AUTHORITY.updatePlayer({mp:player.mp-1});
            const dispelOutcome=rollWorldEventOutcome([
                {id:"success",chance:MEDIUM_CHANCE,polarity:"positive"},
                {id:"failure",chance:1-MEDIUM_CHANCE,polarity:"negative"}
            ]);
            if(dispelOutcome==="success"){
                const afterCost=GAME_STATE_AUTHORITY.getPlayerState();
                const surcharge=afterCost.mp>0&&Math.random()<LOW_CHANCE;
                if(surcharge)GAME_STATE_AUTHORITY.updatePlayer({mp:afterCost.mp-1});
                if(WORLD_AUTHORITY.dispelDoor(target.metadata?.doorId))GAME_STATE_AUTHORITY.addLog("The seal breaks and the door opens."+(surcharge?" The attempt consumes an additional 1 MP." : ""),"interaction");
                else GAME_STATE_AUTHORITY.addLog("The seal fades, but the door cannot open.","interaction");
            }else GAME_STATE_AUTHORITY.addLog("The dispel fails. The seal remains.","interaction");
        }
    }else if(pending.kind==="booby_trapped_chest"){
        const pool=new Set(YOMA_MANIFESTATION_AUTHORITY.getManifestationPool());
        const stalkers=getYomaByCategory("Stalker").filter(yoma=>pool.has(yoma.id));
        const chestOutcome=rollWorldEventOutcome([
            {id:"stalker",chance:MEDIUM_CHANCE,polarity:"negative"},
            {id:"reward",chance:0.35,polarity:"positive"},
            {id:"self_destruct",chance:0.25,polarity:"negative"}
        ]);
        let encounterStarted=false;
        if(chestOutcome==="stalker"){
            if(stalkers.length){
                const yoma=stalkers[Math.floor(Math.random()*stalkers.length)];
                const playerState=WORLD_AUTHORITY.getPlayerState();
                const marker={id:"booby-chest-stalker-"+(++stalkerEncounterNumber),index:stalkerEncounterNumber,mapId:WORLD_AUTHORITY.getMapData()?.id||"map",yomaId:yoma.id,position:{x:target.x,z:target.z},roomId:getMapRoomId({x:target.x,z:target.z}),mimic:false,armed:false,ambushTriggered:false};
                encounterStarted=beginStalkerEncounter(marker,{x:target.x,z:target.z},"booby-chest");
            }
            if(encounterStarted){
                WORLD_AUTHORITY.setChestEmpty(target.metadata?.chestId);
                GAME_STATE_AUTHORITY.addLog("A Stalker emerges from the chest. It will drop Gold when defeated.","exploration");
            }else{
                GAME_STATE_AUTHORITY.addLog("The chest shudders, but the Stalker cannot emerge. The chest remains active.","system");
            }
        }else if(chestOutcome==="reward"){
            awardSpecialChestLoot();
            WORLD_AUTHORITY.setChestEmpty(target.metadata?.chestId);
        }else{
            WORLD_AUTHORITY.destroyChest(target.metadata?.chestId);
            const player=GAME_STATE_AUTHORITY.getPlayerState();
            GAME_STATE_AUTHORITY.updatePlayer({hp:Math.max(0,player.hp-1)});
            GAME_STATE_AUTHORITY.addLog("The chest is destroyed and its trap deals 1 damage.","interaction");
        }
    }else if(pending.kind==="booby_trapped_door"){
        const outcome=rollWorldEventOutcome([
            {id:"open",chance:MEDIUM_CHANCE,polarity:"positive"},
            {id:"damaged",chance:MEDIUM_CHANCE,polarity:"negative"},
            {id:"failed",chance:1-MEDIUM_CHANCE*2,polarity:"neutral"}
        ]);
        if(outcome==="open"){if(WORLD_AUTHORITY.dispelDoor(target.metadata?.doorId))GAME_STATE_AUTHORITY.addLog("The trapped door opens without harming you.","interaction");else GAME_STATE_AUTHORITY.addLog("The door resists the lockpick.","interaction");}
        else if(outcome==="damaged"){WORLD_AUTHORITY.setDoorDamaged(target.metadata?.doorId);GAME_STATE_AUTHORITY.addLog("The lockpick damages the door. It is now blocked.","interaction");}
        else GAME_STATE_AUTHORITY.addLog("The lockpick catches, but the door does not yield.","interaction");
    }
    INTERFACE_AUTHORITY.setInteractionButtonMode("INSPECT");
}
function resolveEyeTargetAction(targetId,action) {
    const world=WORLD_AUTHORITY.getWorld(),target=world?.getObservationTarget?.(targetId);
    if(!target){GAME_STATE_AUTHORITY.addLog("That object is no longer available.","exploration");INTERFACE_AUTHORITY.setInteractionButtonMode("INSPECT");return;}
    if(action==="DISARM"&&target.type==="booby_trapped_chest"){
        pendingDeceptivePrompt={kind:"booby_trapped_chest",target};
        INTERFACE_AUTHORITY.setDoorPrompt({kicker:"BOOBY TRAPPED CHEST",message:"A suspicious chest waits beneath the Eye.",question:"Attempt to disarm it?",yesCommand:"deception.confirm",noCommand:"deception.decline"});
        INTERFACE_AUTHORITY.setInteractionButtonMode("INSPECT");return;
    }
    if(action==="LOCKPICK"&&target.type==="booby_trapped_door"){
        if(target.metadata?.damaged){GAME_STATE_AUTHORITY.addLog("The damaged door is blocked and cannot be lockpicked again.","interaction");INTERFACE_AUTHORITY.setInteractionButtonMode("INSPECT");return;}
        pendingDeceptivePrompt={kind:"booby_trapped_door",target};
        INTERFACE_AUTHORITY.setDoorPrompt({kicker:"BOOBY TRAPPED DOOR",message:"The lock may yield cleanly, or the door may become blocked.",question:"Attempt to lockpick it?",yesCommand:"deception.confirm",noCommand:"deception.decline"});
        INTERFACE_AUTHORITY.setInteractionButtonMode("INSPECT");return;
    }
    if(action==="DISPEL"&&target.type==="magically_sealed_door"){
        pendingDeceptivePrompt={kind:"magically_sealed_door",target};
        INTERFACE_AUTHORITY.setDoorPrompt({kicker:"MAGICALLY SEALED DOOR",message:"A magical seal bars the doorway.",question:"Attempt to dispel the seal for 1 MP?",yesCommand:"deception.confirm",noCommand:"deception.decline"});
        INTERFACE_AUTHORITY.setInteractionButtonMode("INSPECT");return;
    }
    if(action==="EXTINGUISH"&&target.type==="false_candle"){
        const candleId=target.metadata?.candleId;
        if(!WORLD_AUTHORITY.extinguishCandle(candleId)){GAME_STATE_AUTHORITY.addLog("The candle is already extinguished.","exploration");return;}
        extinguishedFalseCandles.add(candleId);
        WORLD_AUTHORITY.setWorldRuntimeRecord("extinguishedFalseCandles", [...extinguishedFalseCandles]);
        const doorKeys=falseCandleDoorLinks.get(candleId)||[];
        if(doorKeys.length){
            let opened=0,waiting=0,remoteReady=0;
            for(const doorKey of doorKeys){const required=falseDoorSwitches.get(doorKey)||[];const complete=required.length>0&&required.every(id=>extinguishedFalseCandles.has(id));const doorId=falseDoorWorldIds.get(doorKey);if(complete&&doorId){if(WORLD_AUTHORITY.demolishDoor(doorId))opened++;}else if(complete)remoteReady++;else waiting++;}
            GAME_STATE_AUTHORITY.addLog(opened?"The extinguished candle releases a hidden door.":remoteReady?"The linked switches are satisfied; a hidden door on another floor is released when reached.":"The candle goes dark. Other linked candles must also be extinguished.", "interaction");
            if(waiting)GAME_STATE_AUTHORITY.addLog(waiting+" linked door(s) still await their switches.","exploration");
        }else resolveFalseCandleEvent(target);
        INTERFACE_AUTHORITY.setInteractionButtonMode("INSPECT");return;
    }
    if(action==="ANALYZE"&&target.type==="false_door"){
        GAME_STATE_AUTHORITY.addLog("A hidden switch controls this false door. The switch must be found elsewhere.","interaction");
        INTERFACE_AUTHORITY.setInteractionButtonMode("INSPECT");return;
    }
    if(action==="LOCKPICK"&&target.type==="false_door"){
        const doorId=target.metadata?.doorId;
        if(target.metadata?.damaged){GAME_STATE_AUTHORITY.addLog("The damaged false door is blocked and cannot be lockpicked again.","interaction");INTERFACE_AUTHORITY.setInteractionButtonMode("INSPECT");return;}
        const outcome=rollWorldEventOutcome([
            {id:"open",chance:MEDIUM_CHANCE,polarity:"positive"},
            {id:"damaged",chance:MEDIUM_CHANCE,polarity:"negative"},
            {id:"failed",chance:1-MEDIUM_CHANCE*2,polarity:"neutral"}
        ]);
        if(outcome==="open"){
            if(WORLD_AUTHORITY.dispelDoor(doorId))GAME_STATE_AUTHORITY.addLog("The false door opens.","interaction");
            else GAME_STATE_AUTHORITY.addLog("The false door resists the lockpick.","interaction");
        }else if(outcome==="damaged"){
            WORLD_AUTHORITY.setDoorDamaged(doorId);
            GAME_STATE_AUTHORITY.addLog("The false door is damaged and becomes impassable.","interaction");
        }else GAME_STATE_AUTHORITY.addLog("The lockpick fails. The false door remains closed.","interaction");
        INTERFACE_AUTHORITY.setInteractionButtonMode("INSPECT");return;
    }
    if(action==="DEMOLISH"&&target.type==="false_wall"){
        if(WORLD_AUTHORITY.destroyFalseWall(target.id))GAME_STATE_AUTHORITY.addLog("You demolish the false wall, exposing the passage.","interaction");
        else GAME_STATE_AUTHORITY.addLog("The false wall cannot be demolished from here.","interaction");
        INTERFACE_AUTHORITY.setInteractionButtonMode("INSPECT");return;
    }
    if(action==="INTERACT"&&target.type==="stalker_mimic_chest"){
        const marker=activeStalkerMarkers.find(entry=>entry.id===target.metadata?.markerId&&entry.mimic);
        if(!marker){GAME_STATE_AUTHORITY.addLog("The chest no longer responds.","exploration");return;}
        if(marker.mimicTriggered||marker.ambushTriggered){GAME_STATE_AUTHORITY.addLog("The chest has already fallen still.","exploration");return;}
        try{if(beginStalkerEncounter(marker,WORLD_AUTHORITY.getPlayerState(),"mimic-chest")){marker.mimicTriggered=true;marker.ambushTriggered=true;marker.armed=false;WORLD_AUTHORITY.setChestEmpty(marker.id);hostileBlobRuntime?.captureNow?.("stalker-mimic-triggered", "CORE_ENTRY");GAME_STATE_AUTHORITY.addLog("The chest snaps open. Something inside lunges at you!","exploration");}else GAME_STATE_AUTHORITY.addLog("The chest remains motionless.","exploration");}
        catch(error){GAME_STATE_AUTHORITY.addLog("The chest stirs, but the encounter cannot begin.","system");console.error("[XANADU] Mimic Chest encounter could not begin.",error);}
        INTERFACE_AUTHORITY.setInteractionButtonMode("INSPECT");return;
    }
    if(action==="INTERACT"&&target.type==="loot_chest"){
        const inspection=world.inspectTarget(target.id);
        recordRuntimeInspect("inspect.target.result", {
            success: Boolean(inspection.success), targetId: target.id,
            targetType: target.type || null, result: inspection.result || null,
            reason: inspection.reason || null
        });
        if(!inspection.success){GAME_STATE_AUTHORITY.addLog(inspection.reason||"The chest cannot be opened.","exploration");return;}
        if(inspection.result?.alreadyOpened){GAME_STATE_AUTHORITY.addLog("The chest has already been opened.","exploration");return;}
        if(inspection.result?.opened!==true){GAME_STATE_AUTHORITY.addLog("The chest could not be opened.","interaction");return;}
        const gold=Math.floor(Math.random()*991)+10,player=GAME_STATE_AUTHORITY.getPlayerState();
        GAME_STATE_AUTHORITY.updatePlayer({gold:player.gold+gold});
        let spellbookName=null;
        if(Math.random()<0.40){const spellbooks=getAllSpellbooks();if(spellbooks.length){const spellbook=spellbooks[Math.floor(Math.random()*spellbooks.length)];GAME_STATE_AUTHORITY.addSpellbookToInventory(spellbook.id);spellbookName=spellbook.name;}}
        let accessoryItem=null;const accessoryType=inspection.result.accessoryType||"random",accessoryRarity=inspection.result.accessoryRarity||"random";
        if(accessoryType!=="random"||accessoryRarity!=="random"||Math.random()<0.20){accessoryItem=GAME_STATE_AUTHORITY.addChestAccessory(accessoryType,accessoryRarity).item;}
        GAME_STATE_AUTHORITY.incrementSession("chestsOpened",1);
        const lootSummary=["+"+gold+" Gold",spellbookName?spellbookName+" Spellbook":null,accessoryItem?accessoryItem.rarity+" "+accessoryItem.name:null].filter(Boolean);
        GAME_STATE_AUTHORITY.addLog("Opened chest: "+lootSummary.join(" and ")+".","exploration");
        INTERFACE_AUTHORITY.setInteractionButtonMode("INSPECT");return;
    }
    if(action==="INTERACT"&&target.type==="blocked_door"){
        GAME_STATE_AUTHORITY.addLog("The door won't budge.","interaction");
        INTERFACE_AUTHORITY.setInteractionButtonMode("INSPECT");return;
    }
    if(action==="INTERACT"&&target.type==="locked_door"){
        const doorId=target.metadata?.doorId,doorClass=target.metadata?.doorClass||"door";
        if(!doorId){GAME_STATE_AUTHORITY.addLog("The inspected door has no door identity.","system");return;}
        if(!target.metadata?.unlocked){
            const inventory=GAME_STATE_AUTHORITY.getInventory(),keyIndex=inventory.findIndex(item=>GAME_STATE_AUTHORITY.getInventoryKeyType(item)===target.metadata?.keyType);
            if(keyIndex<0){WORLD_AUTHORITY.turn(2);GAME_STATE_AUTHORITY.addLog("You're missing the matching key.","interaction");return;}
            if(!WORLD_AUTHORITY.unlockDoor(doorId,target.metadata.keyType)){GAME_STATE_AUTHORITY.addLog("The matching key cannot unlock this door.","interaction");return;}
            GAME_STATE_AUTHORITY.removeCollectionItem("inventory",keyIndex);
            GAME_STATE_AUTHORITY.addLog("The matching key is consumed. The "+doorClass+" door is unlocked.","interaction");
        }
        if(WORLD_AUTHORITY.openDoor(doorId))GAME_STATE_AUTHORITY.addLog("You open the "+doorClass+" door.","interaction");
        else GAME_STATE_AUTHORITY.addLog("The "+doorClass+" door cannot be opened.","interaction");
        INTERFACE_AUTHORITY.setInteractionButtonMode("INSPECT");return;
    }
    if(action==="INTERACT"&&target.metadata?.talkerId){
        if(!beginTalkerEncounter(target.metadata.talkerId))GAME_STATE_AUTHORITY.addLog("That character cannot be engaged right now.","interaction");
        INTERFACE_AUTHORITY.setInteractionButtonMode("INSPECT");return;
    }
    GAME_STATE_AUTHORITY.addLog(target.message||("You interact with "+target.label+"."),"interaction");
    INTERFACE_AUTHORITY.setInteractionButtonMode("INSPECT");
}

function activateMapContent(mapData, persistence = null, options = {}) {
    if (!mapData || typeof mapData.id !== "string") {
        throw new TypeError("[XANADU] Map content activation requires decoded map data.");
    }

    roomKeyLootProvider = createRoomKeyLootProvider(mapData, persistence?.keyLootQueues || null);
    INTERFACE_AUTHORITY.setTalkEncounter(null);
    talkerMapData = mapData;
    for (const record of talkerRecords.values()) WORLD_AUTHORITY.removeFieldObject(record.id);
    talkerRecords.clear();
    activeTalkerEncounter = null;
    activeMapRoomLookup = buildMapRoomLookup(mapData);
    const oldHagPlacements = mapData.placements
        .filter(placement => placement.type === "oldHag");

    oldHagPlacements.forEach((placement, index) => {
        const tile = mapData.tiles.find(entry =>
            entry.x === placement.x && entry.z === placement.z
        );
        const terrain = String(tile?.terrain || "").toLowerCase();
        if (!tile || !["room", "corridor", "startroom"].includes(terrain)) {
            console.warn("[XANADU] Old Hag placement rejected: marker is not on valid floor terrain.", placement);
            return;
        }

        const instanceId = "map-" + mapData.id + "-old-hag-" + (index + 1);
        spawnTalkerInstance({
            instanceId, talkerId: "yamauba",
            position: { x: placement.x, z: placement.z },
            inspectTargetId: "talker-inspect-" + instanceId,
            createModel: () => YOMA_INSTANCE_AUTHORITY.createYomaInstance("yamauba", {
                instanceId,
                position: { x: placement.x + 0.5, y: 0, z: placement.z + 0.5 }
            }),
            isPlacementValid: model => WORLD_AUTHORITY.isPlacementClear(model),
            onPlacementRejected: () => {
                YOMA_INSTANCE_AUTHORITY.removeYomaInstance(instanceId);
                console.warn("[XANADU] Old Hag placement rejected: occupied wall, pillar, or chest geometry.", placement);
            }
        });
    });

    if (oldHagPlacements.length > 0) {
        console.info("[XANADU] Validated map Old Hag instances placed.", {
            mapId: mapData.id,
            count: [...talkerRecords.values()].filter(record => record.talkerId === "yamauba").length
        });
    }

    const obeliskPlacements = (mapData.placements || []).filter(placement => placement.type === "obelisk");
    obeliskPlacements.forEach((placement, index) => {
        const tile = mapData.tiles.find(entry => entry.x === placement.x && entry.z === placement.z);
        const terrain = String(tile?.terrain || "").toLowerCase();
        if (!tile || !["room", "corridor", "startroom", "saferoom"].includes(terrain)) {
            console.warn("[XANADU] Obelisk placement rejected: marker is not on valid floor terrain.", placement);
            return;
        }
        const instanceId = "map-" + mapData.id + "-obelisk-" + (index + 1);
        spawnTalkerInstance({
            instanceId, talkerId: "obelisk",
            position: { x: placement.x, z: placement.z },
            demand: null,
            inspectTargetId: "talker-inspect-" + instanceId,
            createModel: () => WORLD_AUTHORITY.createObelisk(placement.x, placement.z, instanceId)
        });
    });
    if (obeliskPlacements.length > 0) {
        console.info("[XANADU] Obelisk Talk NPCs registered.", {
            mapId: mapData.id,
            count: [...talkerRecords.values()].filter(record => record.talkerId === "obelisk").length
        });
    }

    const bossMarkers = (mapData.placements || []).filter(placement => placement.type === "bossMarker");
    const manifestationPool = new Set(YOMA_MANIFESTATION_AUTHORITY.getManifestationPool());
    bossMarkers.forEach((placement, index) => {
        const candidates = getYomaByCategory("Boss").filter(yoma => manifestationPool.has(yoma.id));
        if (!candidates.length) {
            console.warn("[XANADU] No eligible Boss Yōma for map marker.", placement);
            return;
        }
        const yoma = candidates[Math.floor(Math.random() * candidates.length)];
        const instanceId = "map-" + mapData.id + "-boss-" + (index + 1);
        const model = YOMA_INSTANCE_AUTHORITY.createYomaInstance(yoma.id, {
            instanceId,
            position: { x: placement.x + 0.5, y: 0, z: placement.z + 0.5 }
        });
        YOMA_MANIFESTATION_AUTHORITY.registerManifestation({
            id: instanceId, yomaId: yoma.id,
            position: { x: placement.x + 0.5, z: placement.z + 0.5 },
            metadata: { mapMarkerType: placement.type, physicalMapInstance: true }
        });
    });
    buildStalkerMarkers(mapData);
    if (bossMarkers.length) console.info("[XANADU] Physical Boss Yōma and contact encounters registered.", { mapId: mapData.id, count: bossMarkers.length });

    const nurikabeRuns = buildNurikabeRuns(mapData.edges);
    nurikabeRuns.forEach((run, index) => {
        const length = run.length;
        const position = run.axis === "horizontal"
            ? { x: run.start + length / 2, y: 0, z: run.fixed }
            : { x: run.fixed, y: 0, z: run.start + length / 2 };
        const rotationY = run.axis === "horizontal"
            ? (run.direction === "north" ? 0 : Math.PI)
            : (run.direction === "west" ? Math.PI / 2 : -Math.PI / 2);
        const instanceId = "map-" + mapData.id + "-nurikabe-" + (index + 1);
        const edges = [];
        const inspectTargets = [];
        for (let offset = 0; offset < length; offset++) {
            let edge;
            let targetX;
            let targetZ;
            if (run.axis === "vertical") {
                const x = run.direction === "east" ? run.fixed - 1 : run.fixed;
                const z = run.start + offset;
                edge = { x, z, direction: run.direction };
                targetX = run.direction === "east" ? x + 1 : x - 1;
                targetZ = z;
            } else {
                const x = run.start + offset;
                const z = run.direction === "south" ? run.fixed - 1 : run.fixed;
                edge = { x, z, direction: run.direction };
                targetX = x;
                targetZ = run.direction === "south" ? z + 1 : z - 1;
            }
            edges.push(edge);
            const targetId = "talker-inspect-" + instanceId + "-" + offset;
            const reverseDirection = {
                north: "south", east: "west", south: "north", west: "east"
            }[run.direction];
            inspectTargets.push(
                { id: targetId + "-forward", x: targetX, z: targetZ, direction: run.direction },
                { id: targetId + "-reverse", x: edge.x, z: edge.z, direction: reverseDirection }
            );
        }
        const record = spawnTalkerInstance({
            instanceId, talkerId: "nurikabe",
            position: { x: Math.floor(position.x), z: Math.floor(position.z) },
            inspectTargets,
            recordFields: { edges },
            createModel: () => YOMA_INSTANCE_AUTHORITY.createYomaInstance("nurikabe", {
                instanceId, position,
                rotation: { x: 0, y: rotationY, z: 0 },
                scale: { x: length / 1.65, y: 1, z: 1 }
            })
        });
        if (record) {
            for (const edge of edges) {
                WORLD_AUTHORITY.setYomaEdgeBlocked(edge.x, edge.z, edge.direction, true);
            }
        }
    });

    if (nurikabeRuns.length > 0) {
        console.info("[XANADU] Map Nurikabe wall runs instantiated and movement-blocking.", {
            mapId: mapData.id,
            runs: nurikabeRuns.length,
            totalMarkedEdges: nurikabeRuns.reduce((sum, run) => sum + run.length, 0),
            spans: nurikabeRuns.map(run => run.length)
        });
    }

    // Map data is also prepared behind the front-end menu during startup.
    // Only an explicit world activation may replace the front-end ambience.
    if (options.playExplorationAmbience !== false) {
        void transitionAudioScene("enterMap");
    }
}


function captureHostileMapPersistence(mapData) {
    if (!mapData?.id) return null;
    const prefix = "map-" + mapData.id + "-";
    const snapshot = {
        mapId: mapData.id,
        manifestations: YOMA_MANIFESTATION_AUTHORITY.getAllManifestations({
            includeInactive: true,
            includeTriggered: true
        }).filter(record => record.id.startsWith(prefix)),
        stalkerMarkers: activeStalkerMarkers.map(marker => ({
            ...marker,
            position: marker.position ? { ...marker.position } : null
        })),
        lastStalkerRoomId
    };
    hostileMapPersistenceLedger.set(mapData.id, structuredClone(snapshot));
    hostileBlobRuntime?.captureNow?.("hostile-map-state-commit", "CORE_ENTRY");
    return snapshot;
}

function restoreHostileMapPersistence(mapId) {
    if (!mapId) return false;
    const saved = hostileMapPersistenceLedger.get(mapId);
    if (!saved) return false;
    const prefix = "map-" + mapId + "-";
    const current = YOMA_MANIFESTATION_AUTHORITY.getAllManifestations({
        includeInactive: true,
        includeTriggered: true
    });
    const retained = current.filter(record => !record.id.startsWith(prefix));
    const restored = [...retained, ...saved.manifestations];
    const state = YOMA_MANIFESTATION_AUTHORITY.getState();
    activeStalkerMarkers = structuredClone(saved.stalkerMarkers);
    lastStalkerRoomId = saved.lastStalkerRoomId ?? null;
    YOMA_MANIFESTATION_AUTHORITY.restoreSnapshot({
        manifestations: restored,
        lastTriggeredManifestation: state.lastTriggeredManifestation,
        nextManifestationNumber: state.nextManifestationNumber
    });
    return true;
}

function restoreMapContentPersistence(persistence) {
    if (!persistence || typeof persistence !== "object") return false;
    for(const candleId of persistence.extinguishedFalseCandles||[])extinguishedFalseCandles.add(candleId);
    restoreHostileMapPersistence(persistence.mapData?.id);

    const savedTalkers = new Map((persistence.talkers || []).map(record => [record.id, record]));
    for (const record of [...talkerRecords.values()]) {
        const saved = savedTalkers.get(record.id);
        if (record.talkerId === "nurikabe" && !saved) {
            for (const edge of record.edges || []) WORLD_AUTHORITY.setYomaEdgeBlocked(edge.x, edge.z, edge.direction, false);
            for (const targetId of record.inspectTargetIds || []) WORLD_AUTHORITY.removeInspectableTarget(targetId);
            YOMA_INSTANCE_AUTHORITY.removeYomaInstance(record.id);
            WORLD_AUTHORITY.removeFieldObject(record.id);
            talkerRecords.delete(record.id);
            continue;
        }
        if (!saved) continue;
        if (saved.demand) record.demand = { ...saved.demand };
        if (saved.position && record.talkerId !== "nurikabe") {
            record.position = { ...saved.position };
            record.model?.position.set(saved.position.x + 0.5, 0, saved.position.z + 0.5);
            record.model?.updateMatrixWorld(true);
            if (record.inspectTargetId) WORLD_AUTHORITY.updateInspectableTarget(record.inspectTargetId, saved.position.x, saved.position.z);
            WORLD_AUTHORITY.updateFieldObject(record.id, saved.position);
        }
    }
    return true;
}

function clearMapContent(mapId) {
    YOMA_INSTANCE_AUTHORITY.clearYomaInstances();
    activeStalkerMarkers = [];
    activeMapRoomLookup = new Map();
    lastStalkerRoomId = null;
    activeBattleRoomId = null;
    activeBattleIsStalkerFollowUp = false;
    if (typeof mapId === "string" && mapId) {
        const prefix = "map-" + mapId + "-";
        for (const manifestation of YOMA_MANIFESTATION_AUTHORITY.getAllManifestations({
            includeInactive: true,
            includeTriggered: true
        })) {
            if (manifestation.id.startsWith(prefix)) {
                YOMA_MANIFESTATION_AUTHORITY.removeManifestation(manifestation.id);
            }
        }
    }
    talkerRecords.clear();
    activeTalkerEncounter = null;
    INTERFACE_AUTHORITY.setTalkEncounter(null);
}

async function loadDungeonBundle(dungeonId) {
    if (dungeonBundleCache.has(dungeonId)) {
        return dungeonBundleCache.get(dungeonId);
    }
    const xmapArchives = window.XANADU_RUNTIME?.getAsset?.("xmapArchives");
    const bundle = await GEOMETRY_AUTHORITY.loadDungeon(dungeonId, {
        mapSourceBase: MAPS_RAW_BASE,
        xmapArchive: xmapArchives instanceof Map ? xmapArchives.get(dungeonId) || null : null
    });
    dungeonBundleCache.set(dungeonId, bundle);
    return bundle;
}

async function findDungeonBundleForMap(mapId) {
    if (activeDungeonBundle?.floors.some(floor => floor.id === mapId)) {
        return activeDungeonBundle;
    }
    const ledger = window.XANADU_RUNTIME?.getAsset?.("mapLedger");
    const dungeonIds = Array.isArray(ledger?.dungeons) ? ledger.dungeons : [];
    const matches = [];
    for (const dungeonId of dungeonIds) {
        try {
            const bundle = await loadDungeonBundle(dungeonId);
            if (bundle.floors.some(floor => floor.id === mapId)) {
                matches.push(bundle);
            }
        } catch (error) {
            console.warn("[XANADU] Dungeon manifest could not be considered for map lookup.", {
                dungeonId,
                error: error.message
            });
        }
    }
    if (matches.length > 1) {
        throw new Error("[XANADU] Map belongs to more than one dungeon manifest; transition destination is ambiguous.");
    }
    return matches[0] || null;
}

const CARDINAL_INDEX = Object.freeze({
    north: 0,
    east: 1,
    south: 2,
    west: 3
});
const OPPOSITE_CARDINAL = Object.freeze({
    north: "south",
    east: "west",
    south: "north",
    west: "east"
});

function transitionMatchesPlayer(transition, player) {
    if (!transition || !player) return false;
    if (transition.kind === "area") {
        // Area transitions are paired portal tiles, not a line or facing gate.
        return (player.x === transition.x && player.z === transition.z) ||
            (player.x === transition.x2 && player.z === transition.z2);
    }
    if (transition.kind === "up" || transition.kind === "down") {
        return player.direction === CARDINAL_INDEX[transition.facing] &&
            player.x === transition.x && player.z === transition.z;
    }
    return false;
}

async function resolveTransitionDestination(transition, currentMap, currentPlayer) {
    if (transition.kind === "up" || transition.kind === "down") {
        const bundle = await findDungeonBundleForMap(currentMap.id);
        if (!bundle) {
            throw new Error("These stairs are not part of a loaded dungeon manifest.");
        }
        const currentIndex = bundle.floors.findIndex(floor => floor.id === currentMap.id);
        const destinationIndex = currentIndex + (transition.kind === "up" ? 1 : -1);
        const destinationMap = bundle.floors[destinationIndex];
        if (!destinationMap) {
            throw new Error("The stair transition points beyond the dungeon's floor range.");
        }
        const counterpartKind = transition.kind === "up" ? "down" : "up";
        const candidates = destinationMap.transitions.filter(candidate =>
            candidate.kind === counterpartKind &&
            candidate.x === transition.x &&
            candidate.z === transition.z
        );
        const paired = candidates.find(candidate =>
            candidate.generatedFrom === transition.id ||
            transition.generatedFrom === candidate.id
        ) || (candidates.length === 1 ? candidates[0] : null);
        if (!paired) {
            throw new Error("The matching stair on the destination floor is missing or ambiguous.");
        }
        return {
            mapData: destinationMap,
            playerPosition: {
                x: paired.x,
                z: paired.z,
                direction: CARDINAL_INDEX[paired.facing]
            },
            dungeonBundle: bundle,
            floorIndex: destinationIndex
        };
    }

    const destination = transition.destination;
    if (transition.kind === "area" && !destination) {
        const atFirstPoint = currentPlayer.x === transition.x && currentPlayer.z === transition.z;
        return {
            mapData: currentMap,
            playerPosition: {
                x: atFirstPoint ? transition.x2 : transition.x,
                z: atFirstPoint ? transition.z2 : transition.z,
                direction: currentPlayer.direction
            },
            dungeonBundle: activeDungeonBundle,
            floorIndex: activeDungeonFloorIndex
        };
    }
    if (!destination) {
        throw new Error("This Area Transition has no assigned destination.");
    }

    const destinationFloor = destination.floor ?? null;
    let bundle = null;
    let destinationMap = null;
    let floorIndex = null;
    const ledger = window.XANADU_RUNTIME?.getAsset?.("mapLedger");
    const dungeonIds = Array.isArray(ledger?.dungeons) ? ledger.dungeons : [];

    if (destination.mapId && dungeonIds.includes(destination.mapId)) {
        bundle = await loadDungeonBundle(destination.mapId);
        floorIndex = destinationFloor ?? 0;
        destinationMap = bundle.floors[floorIndex] || null;
    } else if (destination.mapId) {
        bundle = await findDungeonBundleForMap(destination.mapId);
        if (bundle) {
            floorIndex = destinationFloor ??
                bundle.floors.findIndex(floor => floor.id === destination.mapId);
            destinationMap = bundle.floors[floorIndex] || null;
        } else {
            if (destinationFloor !== null) {
                throw new Error("A destination floor was supplied, but the destination map is not in a dungeon manifest.");
            }
            destinationMap = await GEOMETRY_AUTHORITY.loadMap(destination.mapId, { mapSourceBase: MAPS_RAW_BASE });
        }
    } else if (destinationFloor !== null) {
        bundle = await findDungeonBundleForMap(currentMap.id);
        if (!bundle) {
            throw new Error("A destination floor was supplied, but the current map is not in a dungeon manifest.");
        }
        floorIndex = destinationFloor;
        destinationMap = bundle.floors[floorIndex] || null;
    } else if (destination.transitionId) {
        destinationMap = currentMap;
        bundle = activeDungeonBundle;
        floorIndex = bundle?.floors.findIndex(floor => floor.id === currentMap.id) ?? null;
    }

    if (!destinationMap) {
        throw new Error("The Area Transition destination could not be resolved.");
    }

    let playerPosition = destinationMap.startPosition
        ? { ...destinationMap.startPosition }
        : null;
    if (destination.transitionId) {
        const arrival = destinationMap.transitions.find(item =>
            item.id === destination.transitionId
        );
        if (!arrival) {
            throw new Error("The destination transition ID does not exist on the selected destination floor.");
        }
        playerPosition = {
            x: arrival.x,
            z: arrival.z,
            direction: CARDINAL_INDEX[OPPOSITE_CARDINAL[arrival.facing]]
        };
    }

    return {
        mapData: destinationMap,
        playerPosition,
        dungeonBundle: bundle,
        floorIndex
    };
}

function captureMapPersistence(mapData) {
    captureHostileMapPersistence(mapData);
    return Object.freeze({
        mapData: WORLD_AUTHORITY.getMapData() || mapData,
        worldState: WORLD_AUTHORITY.getPersistentState(),
        extinguishedFalseCandles: Object.freeze([...extinguishedFalseCandles].filter(id=>id.startsWith("candle_map_"+mapData.id+"_"))),
        keyLootQueues: roomKeyLootProvider?.getPersistentState?.() || null,
        talkers: Object.freeze([...talkerRecords.values()].map(record => Object.freeze({
            id: record.id,
            talkerId: record.talkerId,
            position: record.position ? Object.freeze({ ...record.position }) : null,
            demand: record.demand ? Object.freeze({ ...record.demand }) : null
        })))
    });
}

async function replaceActiveWorld(mapData, playerPosition, dungeonBundle = null, floorIndex = null) {
    const battleState = BATTLE_AUTHORITY.getState();
    if (battleState.phase !== "idle" && battleState.phase !== "ended") {
        throw new Error("The active battle must finish before changing maps.");
    }
    if (activeTalkerEncounter) {
        throw new Error("The active Talk encounter must finish before changing maps.");
    }

    const previousMap = WORLD_AUTHORITY.getMapData();
    const previousPosition = WORLD_AUTHORITY.getPlayerState();
    const previousDungeonBundle = activeDungeonBundle;
    const previousFloorIndex = activeDungeonFloorIndex;
    if (!previousMap) throw new Error("The current World map data is unavailable.");

    const previousPersistence = captureMapPersistence(previousMap);
    mapPersistenceLedger.set(previousMap.id, previousPersistence);
    const destinationPersistence = mapPersistenceLedger.get(mapData.id) || null;
    const destinationMap = destinationPersistence?.mapData || mapData;

    WORLD_AUTHORITY.setMovementLocked(true);
    let replacementAttempted = false;

    try {
        clearMapContent(previousMap.id);
        replacementAttempted = true;
        WORLD_AUTHORITY.replaceWorld(destinationMap, playerPosition, destinationPersistence?.worldState || null);
        const world = WORLD_AUTHORITY.getWorld();
        SPATIAL_AUTHORITY.rebindWorld(world);
        GEOMETRY_AUTHORITY.rebindWorld(world);
        RENDERING_AUTHORITY.rebindWorld();
        YOMA_INSTANCE_AUTHORITY.rebindWorldRoot(world.getWorldRoot());
        for(const candleId of destinationPersistence?.extinguishedFalseCandles||[])extinguishedFalseCandles.add(candleId);
        activeDungeonBundle = dungeonBundle;
        activeDungeonFloorIndex = floorIndex;
        activateMapContent(destinationMap, destinationPersistence);
        restoreMapContentPersistence(destinationPersistence);
        await RENDERING_AUTHORITY.applyWorldMaterials();
        WORLD_AUTHORITY.setMovementLocked(false);

        console.info("[XANADU] Active world transition completed.", {
            from: previousMap.id,
            to: destinationMap.id,
            dungeonId: dungeonBundle?.manifest.id || null,
            floorIndex,
            player: WORLD_AUTHORITY.getPlayerState()
        });
        return true;
    } catch (error) {
        if (!replacementAttempted) {
            try {
                clearMapContent(previousMap.id);
                activateMapContent(previousMap, previousPersistence);
                restoreMapContentPersistence(previousPersistence);
                WORLD_AUTHORITY.setMovementLocked(false);
            } catch (restoreContentError) {
                WORLD_AUTHORITY.setMovementLocked(true);
                throw new AggregateError(
                    [error, restoreContentError],
                    "[XANADU] Map content cleanup failed and the previous map content could not be restored."
                );
            }
            throw error;
        }
        try {
            clearMapContent(mapData?.id);
            WORLD_AUTHORITY.replaceWorld(previousMap, previousPosition, previousPersistence.worldState);
            const restoredWorld = WORLD_AUTHORITY.getWorld();
            SPATIAL_AUTHORITY.rebindWorld(restoredWorld);
            GEOMETRY_AUTHORITY.rebindWorld(restoredWorld);
            RENDERING_AUTHORITY.rebindWorld();
            YOMA_INSTANCE_AUTHORITY.rebindWorldRoot(restoredWorld.getWorldRoot());
            activateMapContent(previousMap, previousPersistence);
            restoreMapContentPersistence(previousPersistence);
            await RENDERING_AUTHORITY.applyWorldMaterials();
            activeDungeonBundle = previousDungeonBundle;
            activeDungeonFloorIndex = previousFloorIndex;
            WORLD_AUTHORITY.setMovementLocked(false);
        } catch (restoreError) {
            WORLD_AUTHORITY.setMovementLocked(true);
            throw new AggregateError(
                [error, restoreError],
                "[XANADU] World transition failed and the previous world could not be fully restored."
            );
        }
        throw error;
    }
}

function handlePlayerStep(playerState) {
    advanceUnstableTalismanExpiry();
    const nearbyInteraction = WORLD_AUTHORITY.inspect();
    INTERFACE_AUTHORITY.setInteractionButtonMode(
        nearbyInteraction.success && nearbyInteraction.target.type === "locked_door" ? "OPEN" :
        nearbyInteraction.success && nearbyInteraction.target.type === "talker" ? "TALK" :
        "INSPECT"
    );
    const dogState = GAME_STATE_AUTHORITY.getDogState();
    if (dogState?.hibernating === true && BATTLE_AUTHORITY.getState().phase !== "active") {
        const maxHp = Math.max(1, Number(dogState.maxHp) || 1);
        const healedHp = Math.min(maxHp, Math.max(0, Number(dogState.hp) || 0) + 1);
        const revived = healedHp >= Math.ceil(maxHp * 0.5);
        GAME_STATE_AUTHORITY.updateDog({
            hp: healedHp,
            hibernating: !revived,
            hibernationTurnsRemaining: revived ? 0 : Number(dogState.hibernationTurnsRemaining) || 2
        });
        GAME_STATE_AUTHORITY.addLog(
            revived
                ? "Dog has recovered half of his maximum HP and revived."
                : "Dog recovers 1 HP while hibernating (" + healedHp + "/" + maxHp + ").",
            "exploration"
        );
    }
    if (transitionInProgress) return true;
    const safeRoomStep = isSafeRoom(playerState);
    const stalkerStepHandled = processStalkerRoomStep(playerState);
    if (!safeRoomStep && stalkerStepHandled) return true;
    const worldMapData = WORLD_AUTHORITY.getMapData();
    const mapData = activeDungeonBundle?.floors.find(floor =>
        floor.id === worldMapData?.id
    ) || worldMapData;
    const transitions = Array.isArray(mapData?.transitions) ? mapData.transitions : [];
    const matches = transitions.filter(transition =>
        transitionMatchesPlayer(transition, playerState)
    );
    if (matches.length === 0) return safeRoomStep;
    // A portal tile is the explicit contact trigger when it shares a tile with stairs.
    const portalMatches = matches.filter(transition => transition.kind === "area");
    const selectedMatches = portalMatches.length ? portalMatches : matches;
    if (selectedMatches.length > 1) {
        console.warn("[XANADU] Multiple authored transitions of the same priority occupy the Player's current position; no transition was selected.", {
            mapId: mapData.id,
            transitionIds: selectedMatches.map(item => item.id)
        });
        return false;
    }

    const transition = selectedMatches[0];
    transitionInProgress = true;
    WORLD_AUTHORITY.setMovementLocked(true);
    void (async () => {
        try {
            const destination = await resolveTransitionDestination(transition, mapData, playerState);
            if (destination.mapData.id === mapData.id) {
                WORLD_AUTHORITY.setPlayerPosition(destination.playerPosition);
                        WORLD_AUTHORITY.setMovementLocked(false);
            } else {
                await replaceActiveWorld(
                    destination.mapData,
                    destination.playerPosition,
                    destination.dungeonBundle,
                    destination.floorIndex
                );
            }
            GAME_STATE_AUTHORITY.addLog(
                transition.kind === "up" ? "You descend to the connected floor." :
                transition.kind === "down" ? "You ascend to the connected floor." :
                "You pass through the Area Transition.",
                "interaction"
            );
        } catch (error) {
            if (WORLD_AUTHORITY.getStatus().ready) {
                WORLD_AUTHORITY.setMovementLocked(false);
            }
            GAME_STATE_AUTHORITY.addLog("The transition could not be completed: " + error.message, "system");
            console.error("[XANADU] Player transition failed.", error);
        } finally {
            transitionInProgress = false;
        }
    })();
    return true;
}

async function startXanadu() {
    const runtime =
        window.XANADU_RUNTIME;

    const shell =
        window.XANADU_BOOT;

    try {
        if (!runtime) {
            throw new Error(
                "XANADU_RUNTIME is unavailable."
            );
        }

        if (
            typeof runtime.registerAuthority !== "function"
        ) {
            throw new Error(
                "Runtime authority registration is unavailable."
            );
        }

        if (
            typeof runtime.start !== "function"
        ) {
            throw new Error(
                "Runtime startup function is unavailable."
            );
        }

        const launchParameters = new URLSearchParams(window.location.search);
        const requestedClassParameter = launchParameters.get("class");
        // Preserve compatibility with existing links and saved launch URLs.
        // "dosa" remains the canonical runtime class ID.
        const requestedClassId = requestedClassParameter === "onmyoji"
            ? "dosa"
            : requestedClassParameter;
        const requestedMapId = launchParameters.get("map");
        const classNames = {
            dosa: "Dosa",
            mercenary: "Mercenary",
            hunter: "Hunter",
            brawler: "Brawler",
            gambler: "Gambler",
            soul_etcher: "Soul Etcher"
        };

        if (requestedClassId !== null) {
            if (!Object.prototype.hasOwnProperty.call(PLAYER_CLASS_ABILITIES, requestedClassId)) {
                throw new Error('[XANADU] Requested Player class "' + requestedClassParameter + '" is invalid.');
            }
            GAME_STATE_AUTHORITY.updatePlayer({
                class: requestedClassId,
                name: classNames[requestedClassId]
            });
            GAME_STATE_AUTHORITY.updateDog({
                present: requestedClassId === "dosa"
            });
        }

        const startingMap = await registerStartingWorldMap(runtime, requestedMapId);


        /* =================================================
           CORE
           ================================================= */

        runtime.registerAuthority(
            "core",
            CORE_AUTHORITY,
            { requires: [] }
        );


        /* =================================================
           GAMEPLAY STATE
           ================================================= */

        runtime.registerAuthority(
            "gameplay",
            GAME_STATE_AUTHORITY,
            { requires: ["core"] }
        );


        /* =================================================
           COMBAT
           ================================================= */

        runtime.registerAuthority(
            "combat",
            COMBAT_AUTHORITY,
            { requires: ["gameplay"] }
        );


        /* =================================================
           BATTLE
           ================================================= */

        runtime.registerAuthority(
            "battle",
            BATTLE_AUTHORITY,
            { requires: ["gameplay"] }
        );

        runtime.registerAuthority(
            "charm-yoma",
            CHARM_YOMA_AUTHORITY,
            { requires: ["battle"] }
        );

        /* =================================================
           SKILL EXECUTION
           ================================================= */

        runtime.registerAuthority(
            "skill-execution",
            SKILL_EXECUTION_AUTHORITY,
            {
                requires: [
                    "gameplay",
                    "combat",
                    "battle"
                ]
            }
        );


        /* =================================================
           COMBAT TARGET VALIDATION
           ================================================= */

        runtime.registerAuthority(
            "targetValidator",
            COMBAT_TARGET_VALIDATOR,
            { requires: ["battle"] }
        );

        console.info(
            "[XANADU] Combat Target Validator registered."
        );


        /* =================================================
           TURN MANAGEMENT
           ================================================= */

        runtime.registerAuthority(
            "turn",
            TURN_AUTHORITY,
            { requires: ["battle"] }
        );

        console.info(
            "[XANADU] Turn Authority registered."
        );

       /* =================================================
   PLAYER ACTION PIPELINE
   ================================================= */

runtime.registerAuthority(
    "player-action-pipeline",
    PLAYER_ACTION_PIPELINE,
    {
        requires: ["combat"]
    }
);

console.info(
    "[XANADU] Player Action Pipeline registered."
);


/* =================================================
   PLAYER COMBAT
   ================================================= */

runtime.registerAuthority(
    "player-combat",
    PLAYER_COMBAT_AUTHORITY,
    {
        requires: [
            "gameplay",
            "combat",
            "battle",
            "targetValidator",
            "turn",
            "player-action-pipeline"
        ]
    }
);

console.info(
    "[XANADU] Player Combat Authority registered."
);

        /* =================================================
           YŌMA MANIFESTATIONS
           ================================================= */

        runtime.registerAuthority(
            "yoma-manifestation",
            YOMA_MANIFESTATION_AUTHORITY,
            { requires: ["battle"] }
        );


        /* =================================================
           BATTLE FORMATION
           ================================================= */

        runtime.registerAuthority(
            "battle-formation",
            BATTLE_FORMATION_AUTHORITY,
            { requires: ["battle"] }
        );


        /* =================================================
           YŌMA ENCOUNTERS
           ================================================= */

        runtime.registerAuthority(
            "yoma-encounter",
            YOMA_ENCOUNTER_AUTHORITY,
            { requires: ["battle"] }
        );


        /* =================================================
           WORLD
           ================================================= */

        runtime.registerAuthority(
            "world",
            WORLD_AUTHORITY,
            { requires: ["core"] }
        );


        /* =================================================
           YŌMA INSTANCES
           ================================================= */

        runtime.registerAuthority(
            "yoma-instance",
            YOMA_INSTANCE_AUTHORITY,
            { requires: ["world"] }
        );


        /* =================================================
           YŌMA BATTLE ADAPTER
           ================================================= */

        runtime.registerAuthority(
            "yoma-battle-adapter",
            YOMA_BATTLE_ADAPTER,
            {
                requires: [
                    "battle",
                    "battle-formation",
                    "yoma-instance"
                ]
            }
        );


        /* =================================================
           SPATIAL
           ================================================= */

        runtime.registerAuthority(
            "spatial",
            SPATIAL_AUTHORITY,
            { requires: ["world"] }
        );


        /* =================================================
           GEOMETRY
           ================================================= */

        runtime.registerAuthority(
            "geometry",
            GEOMETRY_AUTHORITY,
            { requires: ["spatial"] }
        );


        /* =================================================
           RENDERING
           ================================================= */

        runtime.registerAuthority(
            "rendering",
            RENDERING_AUTHORITY,
            { requires: ["geometry"] }
        );


        /* =================================================
           INTERFACE
           ================================================= */

        runtime.registerAuthority(
            "interface",
            INTERFACE_AUTHORITY,
            {
                requires: [
                    "world",
                    "rendering",
                    "gameplay",
                    "combat"
                ]
            }
        );


        /* =================================================
           START AUTHORITIES
           ================================================= */

        await runtime.start();

        AUDIO_SETUP_PROMISE.then(audioController => {
            const launchAudioContext = shell?.state?.audioContext || null;
            if (!audioController || !launchAudioContext) {
                console.warn("[XANADU] Audio initialization skipped: launcher did not provide its gesture-primed AudioContext.", {
                    controllerAvailable: Boolean(audioController),
                    contextAvailable: Boolean(launchAudioContext),
                    launcherStateAvailable: Boolean(shell?.state)
                });
                return null;
            }

            AUDIO_INITIALIZATION_PROMISE = (async () => {
                try {
                    const audioStatus = await audioController.initializeFromGesture(launchAudioContext);
                    console.info("[XANADU] Audio initialization result.", audioStatus);
                    if (audioStatus?.initialized) await audioController.enterFrontEnd();
                    return audioStatus;
                } catch (error) {
                    console.warn("[XANADU] Audio initialization or front-end scene transition failed; gameplay will continue without audio.", error);
                    return { available: false, initialized: false, reason: error?.message || "Audio initialization failed." };
                }
            })();
            return AUDIO_INITIALIZATION_PROMISE;
        });

        installWorldInvestigator({
            worldAuthority: WORLD_AUTHORITY,
            gameStateAuthority: GAME_STATE_AUTHORITY,
            battleAuthority: BATTLE_AUTHORITY,
            runtime,
            geometryAuthority: GEOMETRY_AUTHORITY,
            renderingAuthority: RENDERING_AUTHORITY,
            canvas: document.getElementById("world-canvas")
        });

        console.info(
            "[XANADU] Runtime startup completed."
        );

        // Gameplay is initialized now; capture its initial committed baseline.
        startGameplayBlobCapture();
        startRuntimeBlobCapture();
                    startHostileBlobCapture();
                    startWorldBlobCapture();

        const xmapArchives = runtime.getAsset("xmapArchives");
        if (xmapArchives instanceof Map && xmapArchives.size) {
            const geometryAuthority = runtime.getAuthority("geometry");
            const materialAuthority = geometryAuthority?.getMaterialAuthority?.();
            await generateXmapSnapshots(xmapArchives, materialAuthority);
        }

        extinguishedFalseCandles.clear();
        falseDoorRequirementLedger.clear();
        if (startingMap.dungeonId) {
            activeDungeonBundle = await loadDungeonBundle(startingMap.dungeonId);
            activeDungeonFloorIndex = startingMap.floorIndex;
        }
        activateMapContent(startingMap, null, { playExplorationAmbience: false });

        /* =================================================
           APPLY WORLD MATERIALS
           ================================================= */

        const materialResults =
            await RENDERING_AUTHORITY.applyWorldMaterials();

        console.info(
            "[XANADU] World materials applied.",
            materialResults
        );


        /* =================================================
           CONNECT BATTLE SYSTEMS
           ================================================= */

        connectBattleSystems(runtime);
        startBattleBlobCapture();
        startInteractUiuxBlobCapture();
        WORLD_AUTHORITY.setStepHandler(handlePlayerStep);
        WORLD_AUTHORITY.setEncounterStepModifier(() => {
            if (spectreProtectionStepsRemaining <= 0) return 1;
            spectreProtectionStepsRemaining = Math.max(0, spectreProtectionStepsRemaining - 1);
            if (spectreProtectionStepsRemaining === 0) {
                GAME_STATE_AUTHORITY.addLog("Spectre’s encounter protection has faded.", "exploration");
            }
            return 0.25;
        });
        for (const unresolved of getUnresolvedCharmProfileEntries(CHARM_YOMA_PROFILES)) {
            GAME_STATE_AUTHORITY.addLog(
                "UNRESOLVED CHARM " + unresolved.kind.toUpperCase() + ": " +
                unresolved.profileName + " declares " + unresolved.id +
                " (trigger: " + unresolved.trigger + "). No runtime handler is registered.",
                "system"
            );
        }

        /* =================================================
           DOG TAROT FEED COMMAND
           ================================================= */

        INTERFACE_AUTHORITY.onCommand(async ({ command }) => {
            if (INTERFACE_AUTHORITY.isBattleTransitionActive() || TURN_AUTHORITY.isPhaseEntryHeld()) return;
            const eyeAcquire=/^eye\.acquire:(.+)$/.exec(command);
            if(eyeAcquire){const target=WORLD_AUTHORITY.getWorld()?.getObservationTarget?.(eyeAcquire[1]);if(target){const action=getEyeActionForType(target.type,target);GAME_STATE_AUTHORITY.addLog(target.message+" Action: "+action+". Hold the Eye until its acquisition ring completes, then release to commit.","interaction");}return;}
            const eyeAction=/^eye\.action:(.+):([A-Z]+)$/.exec(command);
            if(eyeAction){resolveEyeTargetAction(eyeAction[1],eyeAction[2]);return;}
            if(command==="deception.confirm"){resolveDeceptivePrompt(true);return;}
            if(command==="deception.decline"){resolveDeceptivePrompt(false);return;}
            if (command === "door.confirmUseKey") {
                if (!pendingDoorUnlock) return;
                INTERFACE_AUTHORITY.setDoorPrompt(null);
                INTERFACE_AUTHORITY.openDoorKeyInventory();
                return;
            }
            if (command === "door.decline") {
                const pending = pendingDoorUnlock;
                pendingDoorUnlock = null;
                INTERFACE_AUTHORITY.setDoorPrompt(null);
                if (pending) {
                    WORLD_AUTHORITY.turn(2);
                    GAME_STATE_AUTHORITY.addLog("You turn away from the locked door.", "interaction");
                }
                return;
            }
            if (command === "door.cancelKeySelection") {
                pendingDoorUnlock = null;
                INTERFACE_AUTHORITY.closeDoorKeyInventory();
                return;
            }
            const doorKeySelection = /^door\.useKey\.(\d+)$/.exec(command);
            if (doorKeySelection) {
                try {
                    if (!pendingDoorUnlock) throw new Error("There is no locked door awaiting a key.");
                    const inventoryIndex = Number(doorKeySelection[1]);
                    const item = GAME_STATE_AUTHORITY.getInventory()[inventoryIndex];
                    const keyType = GAME_STATE_AUTHORITY.getInventoryKeyType(item);
                    if (!keyType) throw new Error("That item is not a recognized dungeon key.");
                    if (keyType !== pendingDoorUnlock.requiredKey) {
                        const requiredName = { rusty: "Rusty Key", silver: "Silver Key", boss: "Boss Key" }[pendingDoorUnlock.requiredKey] || "matching key";
                        GAME_STATE_AUTHORITY.addLog("That key does not fit this door. It requires a " + requiredName + ".", "interaction");
                        return;
                    }
                    if (!WORLD_AUTHORITY.unlockDoor(pendingDoorUnlock.doorId, keyType)) {
                        throw new Error("The door could not be unlocked with that key.");
                    }
                    const openedClass = pendingDoorUnlock.doorClass;
                    const unlockedDoorId = pendingDoorUnlock.doorId;
                    GAME_STATE_AUTHORITY.removeCollectionItem("inventory", inventoryIndex);
                    pendingDoorUnlock = null;
                    INTERFACE_AUTHORITY.closeDoorKeyInventory();
                    GAME_STATE_AUTHORITY.addLog("The matching key turns. The " + openedClass + " door is now unlocked; choose OPEN.", "interaction");
                    beginDoorEncounter(unlockedDoorId, openedClass);
                } catch (error) {
                    GAME_STATE_AUTHORITY.addLog(error.message, "system");
                }
                return;
            }
            if (command === "session.resetRun") {
                try {
                    flushPendingEnemyRewards();
                    BATTLE_AUTHORITY.resetBattle();
                    pendingDoorUnlock = null;
                    pendingDeceptivePrompt = null;
                    INTERFACE_AUTHORITY.setDoorPrompt(null);
                    INTERFACE_AUTHORITY.closeDoorKeyInventory();
                    INTERFACE_AUTHORITY.setTalkEncounter(null);
                    if (gameplayBlobRuntime) {
                        gameplayBlobRuntime.close().catch(error => console.error("[XANADU] Gameplay capture close failed during run reset.", error));
                        gameplayBlobRuntime = null;
                    }
                    if (hostileBlobRuntime) {
                        hostileBlobRuntime.close().catch(error => console.error("[XANADU] Hostile capture close failed during fresh-session reset.", error));
                        hostileBlobRuntime = null;
                    }
                    if (worldBlobRuntime) {
                        worldBlobRuntime.close().catch(error => console.error("[XANADU] World capture close failed during fresh-session reset.", error));
                        worldBlobRuntime = null;
                    }
                    if (battleBlobRuntime) {
                        battleBlobRuntime.close().catch(error => console.error("[XANADU] Battle capture close failed during fresh-session reset.", error));
                        battleBlobRuntime = null;
                    }
                    if (runtimeBlobRuntime) {
                        runtimeBlobRuntime.close().catch(error => console.error("[XANADU] Runtime capture close failed during fresh-session reset.", error));
                        runtimeBlobRuntime = null;
                    }
                    GAME_STATE_AUTHORITY.resetSession();
                    plantSessionSeed();
                    startGameplayBlobCapture();
                    startRuntimeBlobCapture();
                    hostileMapPersistenceLedger.clear();
                    roomKeyLootProvider=createRoomKeyLootProvider(talkerMapData);
                    WORLD_AUTHORITY.resetSession();
                    if (talkerMapData) buildStalkerMarkers(talkerMapData);
                    YOMA_ENCOUNTER_AUTHORITY.resetEncounterCounter();
                    for(const manifestation of YOMA_MANIFESTATION_AUTHORITY.getAllManifestations({includeInactive:true,includeTriggered:true})){YOMA_MANIFESTATION_AUTHORITY.setManifestationActive(manifestation.id,true);YOMA_MANIFESTATION_AUTHORITY.rearmManifestation(manifestation.id);}
                    CHARM_YOMA_AUTHORITY.clearRegistrations(); recordedEnemyDefeats.clear(); abilityCooldowns.clear(); dogBonusActions=0;
                    hunterPoachSkipNextPlayerTurn=false; hunterShotCorrection=null; mercenarySedativeSkipNextPlayerTurn=false; gamblerCylinderState=null; companionTurnState=null; spectreProtectionStepsRemaining=0; activeTalkerEncounter=null;
                    startHostileBlobCapture();
                    startWorldBlobCapture();
                    startBattleBlobCapture();
        startInteractUiuxBlobCapture();
                    GAME_STATE_AUTHORITY.addLog("Run reset. The instance has returned to its beginning.","system");
                    console.info("[XANADU] Run reset to the current instance starting position.");
                } catch(error){GAME_STATE_AUTHORITY.addLog("Run reset failed: "+error.message,"system");console.error("[XANADU] Run reset failed.",error);}
                return;
            }
            if (command === "session.returnToMenu") {
                try {
                    flushPendingEnemyRewards();
                    BATTLE_AUTHORITY.resetBattle();
                    pendingDoorUnlock = null;
                    pendingDeceptivePrompt = null;extinguishedFalseCandles.clear();falseDoorRequirementLedger.clear();falseDoorSwitches.clear();falseCandleDoorLinks.clear();falseDoorWorldIds.clear();falseDoorKeyById.clear();mapPersistenceLedger.clear();hostileMapPersistenceLedger.clear();
                    INTERFACE_AUTHORITY.setDoorPrompt(null);
                    INTERFACE_AUTHORITY.closeDoorKeyInventory();
                    INTERFACE_AUTHORITY.setTalkEncounter(null);
                    if (gameplayBlobRuntime) {
                        gameplayBlobRuntime.close().catch(error => console.error("[XANADU] Gameplay capture close failed during menu reset.", error));
                        gameplayBlobRuntime = null;
                    }
                    if (hostileBlobRuntime) {
                        hostileBlobRuntime.close().catch(error => console.error("[XANADU] Hostile capture close failed during fresh-session reset.", error));
                        hostileBlobRuntime = null;
                    }
                    if (worldBlobRuntime) {
                        worldBlobRuntime.close().catch(error => console.error("[XANADU] World capture close failed during menu reset.", error));
                        worldBlobRuntime = null;
                    }
                    if (battleBlobRuntime) {
                        battleBlobRuntime.close().catch(error => console.error("[XANADU] Battle capture close failed during menu reset.", error));
                        battleBlobRuntime = null;
                    }
                    if (runtimeBlobRuntime) {
                        runtimeBlobRuntime.close().catch(error => console.error("[XANADU] Runtime capture close failed during menu reset.", error));
                        runtimeBlobRuntime = null;
                    }
                    GAME_STATE_AUTHORITY.resetSession();
                    plantSessionSeed();
                    startGameplayBlobCapture();
                    startRuntimeBlobCapture();
                    roomKeyLootProvider = createRoomKeyLootProvider(talkerMapData);
                    WORLD_AUTHORITY.resetSession();
                    if (talkerMapData) buildStalkerMarkers(talkerMapData);
                    YOMA_ENCOUNTER_AUTHORITY.resetEncounterCounter();
                    for (const manifestation of YOMA_MANIFESTATION_AUTHORITY.getAllManifestations({
                        includeInactive: true,
                        includeTriggered: true
                    })) {
                        YOMA_MANIFESTATION_AUTHORITY.setManifestationActive(manifestation.id, true);
                        YOMA_MANIFESTATION_AUTHORITY.rearmManifestation(manifestation.id);
                    }
                    CHARM_YOMA_AUTHORITY.clearRegistrations();
                    recordedEnemyDefeats.clear();
                    abilityCooldowns.clear();
                    dogBonusActions = 0;
                    hunterPoachSkipNextPlayerTurn = false; hunterShotCorrection = null;
                    mercenarySedativeSkipNextPlayerTurn = false;
                    gamblerCylinderState = null;
                    companionTurnState = null;
                    spectreProtectionStepsRemaining = 0;
                    activeTalkerEncounter = null;
                    startHostileBlobCapture();
                    startWorldBlobCapture();
                    startBattleBlobCapture();
        startInteractUiuxBlobCapture();
                    console.info("[XANADU] Fresh gameplay session prepared at the map's authored starting position.", {
                        player: GAME_STATE_AUTHORITY.getPlayerState(),
                        world: WORLD_AUTHORITY.getPlayerState()
                    });
                } catch (error) {
                    GAME_STATE_AUTHORITY.addLog("Fresh session reset failed: " + error.message, "system");
                    console.error("[XANADU] Fresh session reset failed.", error);
                }
                return;
            }
            if (command === "battle.returnToWorld") {
                try {
                    if (!pendingBattleResults ||
                        pendingBattleResults.encounterId !== BATTLE_AUTHORITY.getState().encounterId ||
                        !["victory", "defeat"].includes(pendingBattleResults.outcome)) {
                        throw new Error("There is no pending battle result to return from.");
                    }
                    completeBattleWorldReturn({
                        endedRoomId: pendingBattleResults.endedRoomId,
                        wasStalkerFollowUp: pendingBattleResults.wasStalkerFollowUp,
                        allowStalkerFollowUp: pendingBattleResults.outcome === "victory"
                    });
                } catch (error) {
                    GAME_STATE_AUTHORITY.addLog("The world transition could not be completed: " + error.message, "system");
                    console.error("[XANADU] Return from battle results failed.", error);
                }
                return;
            }
            if (command === "battle.retry") {
                try {
                    const endedBattle = BATTLE_AUTHORITY.getState();
                    if (!encounterPersistenceSnapshot || encounterPersistenceSnapshot.encounterId !== endedBattle.encounterId) {
                        throw new Error("The original encounter persistence snapshot is unavailable.");
                    }
                    if (activeBattleWorldContext && !restoreExplorationAfterBattle()) {
                        throw new Error("The battle map could not be exited before retry.");
                    }
                    pendingBattleResults = null;
                    pendingDoorUnlock = null;
                    pendingDeceptivePrompt = null;
                    INTERFACE_AUTHORITY.setDoorPrompt(null);
                    INTERFACE_AUTHORITY.closeDoorKeyInventory();
                    INTERFACE_AUTHORITY.dismissBattleResults?.();
                    loggedEncounterId = null;
                    activeBattleRoomId = null;
                    activeBattleIsStalkerFollowUp = false;
                    GAME_STATE_AUTHORITY.restoreSnapshot(encounterPersistenceSnapshot.state, { preserveLog: true });
                    resetEncounterRuntimeState();
                    const restarted = BATTLE_AUTHORITY.retryBattle();
                    const restoredPlayer = restarted.participants.find(x => x.id === "player");
                    const restoredDog = restarted.participants.find(x => x.id === "dog");
                    const restoredHound = restarted.participants.find(x => x.id === "hound");
                    if (restoredPlayer) {
                        const playerState = GAME_STATE_AUTHORITY.getPlayerState();
                        if (Number(playerState.hp) !== Number(restoredPlayer.vitals.hp) ||
                            Number(playerState.maxHp) !== Number(restoredPlayer.vitals.maxHp) ||
                            Number(playerState.mp) !== Number(restoredPlayer.vitals.mp) ||
                            Number(playerState.maxMp) !== Number(restoredPlayer.vitals.maxMp)) {
                            throw new Error("Retry restored Player HP/MP vitals do not match the encounter snapshot.");
                        }
                    }
                    if (restoredDog) {
                        const dogState = GAME_STATE_AUTHORITY.getDogState();
                        if (Number(dogState.hp) !== Number(restoredDog.vitals.hp) ||
                            Number(dogState.maxHp) !== Number(restoredDog.vitals.maxHp) ||
                            Number(dogState.gp) !== Number(restoredDog.vitals.gp)) {
                            throw new Error("Retry restored Dog vitals do not match the encounter snapshot.");
                        }
                    }
                    if (restoredHound) {
                        const houndState = GAME_STATE_AUTHORITY.getPlayerState().hound;
                        if (Number(houndState?.hp) !== Number(restoredHound.vitals.hp) ||
                            Number(houndState?.maxHp) !== Number(restoredHound.vitals.maxHp) ||
                            Number(houndState?.mp) !== Number(restoredHound.vitals.mp) ||
                            Number(houndState?.maxMp) !== Number(restoredHound.vitals.maxMp) ||
                            (houndState?.hp <= 0 || houndState?.humanForm === true) !== (restoredHound.metadata?.humanForm === true)) {
                            throw new Error("Retry restored Hound vitals do not match the encounter snapshot.");
                        }
                    }
                    GAME_STATE_AUTHORITY.addLog("Battle restarted from its original encounter and Player-state snapshot.", "combat");
                } catch (error) {
                    GAME_STATE_AUTHORITY.addLog(error.message, "system");
                }
                return;
            }
            if (handleTalkerCommand(command)) return;
            const merchantBuyMatch = /^merchant\.buy\.([a-z0-9_]+)$/.exec(command);
            if (merchantBuyMatch) {
                try {
                    const offer = GAME_STATE_AUTHORITY.getMerchantInventory().find(item => item.id === merchantBuyMatch[1]);
                    if (offer?.category === "CHARM") {
                        const result = GAME_STATE_AUTHORITY.buyMerchantCharm(merchantBuyMatch[1]);
                        GAME_STATE_AUTHORITY.addLog(
                            "Acquired " + result.item.name + " (" + result.item.rarity + ") for " +
                            result.tarotCost + " " + result.tarotType + ".",
                            "resource"
                        );
                    } else {
                        const result = GAME_STATE_AUTHORITY.buyMerchantSpellbook(merchantBuyMatch[1]);
                        GAME_STATE_AUTHORITY.addLog(
                            "Purchased " + result.item.name + " Spellbook (" + result.item.rarity +
                            ") for " + result.price + " Gold.",
                            "resource"
                        );
                    }
                } catch (error) {
                    GAME_STATE_AUTHORITY.addLog(error.message, "system");
                }
                return;
            }
            const sellHideMatch = /^merchant\.sellHide\.(\d+)$/.exec(command);
            if (sellHideMatch) {
                try {
                    if (INTERFACE_AUTHORITY.getPanel() !== "MERCHANT") throw new Error("Hides can only be sold at the Merchant.");
                    const index = Number(sellHideMatch[1]);
                    const inventory = GAME_STATE_AUTHORITY.getInventory();
                    const hide = inventory[index];
                    if (!hide || String(hide.category || hide.type || hide.itemType || "").toUpperCase() !== "HIDE") throw new Error("Select a Hide from inventory.");
                    const quantity = Number(hide.quantity) || 1;
                    if (quantity > 1) hide.quantity = quantity - 1;
                    else inventory.splice(index, 1);
                    const player = GAME_STATE_AUTHORITY.getPlayerState();
                    GAME_STATE_AUTHORITY.updatePlayer({ gold: player.gold + 10 });
                    GAME_STATE_AUTHORITY.replaceCollection("inventory", inventory);
                    GAME_STATE_AUTHORITY.addLog("Sold 1 Hide to the Merchant for 10 Gold.", "resource");
                } catch (error) {
                    GAME_STATE_AUTHORITY.addLog(error.message, "system");
                }
                return;
            }

            const accessoryBuyMatch = /^accessory\.buy\.(head_face|ring|earring|brooch|amulet)$/.exec(command);
            const accessoryEquipMatch = /^equipment\.equip\.(\d+)$/.exec(command);
            const accessoryUnequipMatch = /^equipment\.unequip\.(\d+)$/.exec(command);
            if (accessoryBuyMatch || accessoryEquipMatch || accessoryUnequipMatch) {
                try {
                    const inBattle = BATTLE_AUTHORITY.getStatus().active;
                    if (inBattle && !TURN_AUTHORITY.isPlayerTurn()) throw new Error("Equipment interactions require the active Player turn.");
                    if (accessoryBuyMatch) {
                        if (activeTalkerEncounter?.record?.talkerId !== "yamauba") throw new Error("Only the Old Hag sells accessories.");
                        const result = GAME_STATE_AUTHORITY.buyAccessory(accessoryBuyMatch[1]);
                        GAME_STATE_AUTHORITY.addLog("Purchased " + result.item.name + ": " + result.item.stat.toUpperCase() + " +" + result.item.statBonus + " for 500 Gold.", "resource");
                    } else if (accessoryEquipMatch) {
                        const result = GAME_STATE_AUTHORITY.equipAccessory(Number(accessoryEquipMatch[1]));
                        if (inBattle) {
                            const player = GAME_STATE_AUTHORITY.getPlayerState();
                            const participant = BATTLE_AUTHORITY.getParticipant("player");
                            if (participant) BATTLE_AUTHORITY.updateParticipant("player", { vitals: { ...participant.vitals, hp: player.hp, maxHp: player.maxHp, mp: player.mp, maxMp: player.maxMp } });
                        }
                        GAME_STATE_AUTHORITY.addLog("Equipped " + result.item.name + ". " + result.item.stat.toUpperCase() + " +" + result.item.statBonus + " is now active.", "resource");
                    } else {
                        const result = GAME_STATE_AUTHORITY.unequipAccessory(Number(accessoryUnequipMatch[1]));
                        if (inBattle) {
                            const player = GAME_STATE_AUTHORITY.getPlayerState();
                            const participant = BATTLE_AUTHORITY.getParticipant("player");
                            if (participant) BATTLE_AUTHORITY.updateParticipant("player", { vitals: { ...participant.vitals, hp: player.hp, maxHp: player.maxHp, mp: player.mp, maxMp: player.maxMp } });
                        }
                        GAME_STATE_AUTHORITY.addLog("Unequipped " + result.item.name + ". Its bonuses are no longer active.", "resource");
                    }
                } catch (error) {
                    GAME_STATE_AUTHORITY.addLog(error.message, "system");
                }
                return;
            }
            const fuseTarotsMatch = /^inventory\.fuseTarots\.(\d+)\.(\d+)$/.exec(command);
            if (fuseTarotsMatch) {
                try {
                    if (BATTLE_AUTHORITY.getStatus().active) throw new Error("Fuse Tarots can only be used outside battle.");
                    const firstIndex = Number(fuseTarotsMatch[1]);
                    const secondIndex = Number(fuseTarotsMatch[2]);
                    if (firstIndex === secondIndex) throw new Error("Fuse Tarots requires two different Tarot items.");
                    const inventory = GAME_STATE_AUTHORITY.getInventory();
                    const first = inventory[firstIndex];
                    const second = inventory[secondIndex];
                    const isRegularTarot = item =>
                        item && String(item.category || item.type || item.itemType || "").toUpperCase() === "TAROT";
                    if (!isRegularTarot(first) || !isRegularTarot(second)) {
                        throw new Error("Fuse Tarots requires two regular Tarots.");
                    }
                    if (typeof first.skill !== "string" || !first.skill.trim() ||
                        typeof second.skill !== "string" || !second.skill.trim()) {
                        throw new Error("Each Tarot must contain exactly one skill.");
                    }
                    const selectedTarot = Math.random() < 0.5 ? first : second;
                    const skill = selectedTarot.skill;
                    const sourceNames = [first.sourceYomaName, second.sourceYomaName].filter(Boolean);
                    inventory.splice(Math.max(firstIndex, secondIndex), 1);
                    inventory.splice(Math.min(firstIndex, secondIndex), 1);
                    inventory.push({
                        category: "LUCKY TAROT",
                        type: "LUCKY TAROT",
                        itemType: "LUCKY TAROT",
                        name: "Lucky Tarot",
                        skill,
                        sourceYomaId: selectedTarot.sourceYomaId || null,
                        sourceYomaName: selectedTarot.sourceYomaName || null,
                        fusedFrom: sourceNames
                    });
                    GAME_STATE_AUTHORITY.replaceCollection("inventory", inventory);
                    GAME_STATE_AUTHORITY.addLog("Fused two Tarots into a Lucky Tarot containing " + skill + ".", "resource");
                } catch (error) {
                    GAME_STATE_AUTHORITY.addLog(error.message, "system");
                }
                return;
            }

            const feedUnstableTalismanMatch = /^inventory\.feedDogTalisman\.(\d+)$/.exec(command);
            const infuseMatch = /^inventory\.infuseTarot\.(\d+)$/.exec(command);

            const invokeCharmMatch = /^inventory\.invokeCharm\.(\d+)$/.exec(command);
            if (invokeCharmMatch) {
                try {
                    if (BATTLE_AUTHORITY.getStatus().active) throw new Error("Charm Invoke is only available outside combat.");
                    if (activeTalkerEncounter) throw new Error("Charm Invoke is unavailable during a Talk encounter.");
                    const inventoryIndex = Number(invokeCharmMatch[1]);
                    const item = GAME_STATE_AUTHORITY.getInventory()[inventoryIndex];
                    if (!item || String(item.category || item.type || item.itemType || "").toUpperCase() !== "CHARM") {
                        throw new Error("Selected inventory item is not a Charm.");
                    }
                    const namedCharm = Object.values(CHARM_PROFILES).find(profile =>
                        profile.name.toLowerCase() === String(item.name || "").toLowerCase()
                    );
                    const charmId = item.charmId || item.charm || item.id || namedCharm?.id;
                    const charm = getCharmProfile(charmId) || namedCharm;
                    const summonedProfile = charm ? getSummonedYoma(charm.id) : null;
                    if (!summonedProfile?.outsideCombat?.active) throw new Error("This Charm has no outside-combat effect to Invoke.");
                    const use = GAME_STATE_AUTHORITY.consumeCharmUse(inventoryIndex);
                    if (summonedProfile.id === "spectre") {
                        spectreProtectionStepsRemaining = Number(summonedProfile.outsideCombat.durationSteps) || 6;
                        GAME_STATE_AUTHORITY.addLog(
                            "Spectre was Invoked. Random encounter progress is reduced to one quarter for the next " +
                            spectreProtectionStepsRemaining + " successful movement steps.",
                            "exploration"
                        );
                    } else {
                        GAME_STATE_AUTHORITY.addLog(summonedProfile.name + " was Invoked.", "exploration");
                    }
                    if (use.broken) GAME_STATE_AUTHORITY.addLog((item.name || "Charm") + " has exhausted its durability and broken.", "resource");
                } catch (error) {
                    GAME_STATE_AUTHORITY.addLog(error.message, "system");
                }
                return;
            }
            const charmMatch = /^inventory\.callCharm\.(\d+)(?::([12]))?\.confirmed$/.exec(command);
            if (charmMatch) {
                try {
                    if (!TURN_AUTHORITY.isPlayerTurn()) {
                        throw new Error("Charm Call requires the Player's active turn.");
                    }
                    if (!BATTLE_AUTHORITY.getStatus().active) {
                        throw new Error("Charm Yōma can only be called into an active battle.");
                    }
                    const requestedSlot = charmMatch[2] ? Number(charmMatch[2]) : null;
                    const companionSlot = findAvailableCompanionSlot(requestedSlot);
                    if (!companionSlot) throw new Error("The selected Companion slot is no longer vacant.");
                    const inventory = GAME_STATE_AUTHORITY.getInventory();
                    const inventoryIndex = Number(charmMatch[1]);
                    const item = inventory[inventoryIndex];
                    if (!item || String(item.category || item.type || item.itemType || "").toUpperCase() !== "CHARM") {
                        throw new Error("Selected inventory item is not a Charm.");
                    }
                    const namedCharm = Object.values(CHARM_PROFILES).find(profile =>
                        profile.name.toLowerCase() === String(item.name || "").toLowerCase()
                    );
                    const charmId = item.charmId || item.charm || item.id || namedCharm?.id;
                    const charm = getCharmProfile(charmId) || namedCharm;
                    if (!charm) throw new Error("Charm does not identify a known Yōma.");
                    const playerMp = GAME_STATE_AUTHORITY.getPlayerState().mp;
                    const callMpCost = 3;
                    if (!Number.isFinite(playerMp) || playerMp < callMpCost) {
                        throw new Error("Call requires " + callMpCost + " MP.");
                    }
                    await TURN_AUTHORITY.runDeclaredAction("player", {
                        actionId: "call",
                        actionName: "Call"
                    }, async () => {
                        if (!TURN_AUTHORITY.consumePressTurnAction("party", "player")) {
                            throw new Error("Charm Call could not consume the Player's Press Turn icon.");
                        }
                        const encounterId = BATTLE_AUTHORITY.getState().encounterId;
                        const participantId = `charm-${encounterId}-${charm.id}-${companionSlot}`;
                        CHARM_YOMA_AUTHORITY.summonCharm({
                            charmId: charm.id,
                            participantId,
                            metadata: { companionSlot, companionSlotCost: 1 }
                        });
                        const updatedInventory = GAME_STATE_AUTHORITY.getInventory();
                        const summonedCharmIndex = updatedInventory.findIndex(entry => entry.id === item.id && entry.charmId === charmId);
                        if (summonedCharmIndex >= 0) {
                            GAME_STATE_AUTHORITY.markCharmSummoned(summonedCharmIndex, encounterId);
                        }
                        GAME_STATE_AUTHORITY.updatePlayer({ mp: playerMp - callMpCost });
                        if (playerMp > 0 && playerMp - callMpCost <= 0) loadSharpshooterRound("fool");
                        logCombat(`Player called ${charm.name.replace(" Charm", "")} into Companion slot ${companionSlot}. ${callMpCost} MP consumed.`);
    
                    });
                    await TURN_AUTHORITY.completeAction("player");
                } catch (error) {
                    GAME_STATE_AUTHORITY.addLog(error.message, "system");
                }
                return;
            }
            if (command === "ability.inspect") {
                try {
                    if (BATTLE_AUTHORITY.getStatus().active) {
                        if (inspectCombatConditions()) {
                            recordRuntimeInspect("inspect.combat.conditions", { success: true, scope: "active-battle" });
                            return;
                        }
                    }
                    const inspection = WORLD_AUTHORITY.inspect();
                    recordRuntimeInspect("inspect.world.result", {
                        success: Boolean(inspection.success),
                        reason: inspection.reason || null,
                        target: inspection.target ? { id: inspection.target.id || null, type: inspection.target.type || null } : null,
                        result: inspection.result || null
                    });
                    if (inspection.success && inspection.target.type === "talker") {
                        if (!beginTalkerEncounter(inspection.result?.talkerId)) {
                            GAME_STATE_AUTHORITY.addLog("That Talker cannot be engaged right now.", "interaction");
                        }
                        return;
                    }
                    if (!inspection.success) {
                        GAME_STATE_AUTHORITY.addLog(inspection.reason || "There is nothing to inspect.", "exploration");
                        return;
                    }
                    if (inspection.target.type === "stalker_mimic_chest") {
                        const marker = activeStalkerMarkers.find(entry =>
                            entry.id === inspection.result?.markerId && entry.mimic
                        );
                        if (!marker) {
                            GAME_STATE_AUTHORITY.addLog("The chest no longer responds.", "exploration");
                            return;
                        }
                        if (marker.mimicTriggered || marker.ambushTriggered) {
                            GAME_STATE_AUTHORITY.addLog("The chest has already fallen still.", "exploration");
                            return;
                        }
                        try {
                            if (beginStalkerEncounter(marker, WORLD_AUTHORITY.getPlayerState(), "mimic-chest")) {
                                marker.mimicTriggered = true;
                                marker.ambushTriggered = true;
                                marker.armed = false;
                                WORLD_AUTHORITY.setChestEmpty(marker.id);
                                hostileBlobRuntime?.captureNow?.("stalker-mimic-triggered", "CORE_ENTRY");
                                GAME_STATE_AUTHORITY.addLog("The chest snaps open. Something inside lunges at you!", "exploration");
                            } else {
                                GAME_STATE_AUTHORITY.addLog("The chest remains motionless.", "exploration");
                            }
                        } catch (error) {
                            GAME_STATE_AUTHORITY.addLog("The chest stirs, but the encounter cannot begin.", "system");
                            console.error("[XANADU] Mimic Chest encounter could not begin.", error);
                        }
                        return;
                    }
                    if (inspection.target.type === "locked_door") {
                        if (inspection.result?.opened === true) {
                            GAME_STATE_AUTHORITY.addLog(inspection.result.message || "The door stands open.", "interaction");
                            return;
                        }
                        const doorId = inspection.result?.doorId;
                        const doorClass = inspection.result?.doorClass || "door";
                        if (!doorId) throw new Error("The inspected door has no door ID.");
                        if (inspection.result?.unlocked !== true) {
                            const requiredKey = inspection.result?.keyType;
                            const inventory = GAME_STATE_AUTHORITY.getInventory();
                            const keyIndex = inventory.findIndex(item =>
                                GAME_STATE_AUTHORITY.getInventoryKeyType(item) === requiredKey
                            );
                            if (keyIndex < 0) {
                                WORLD_AUTHORITY.turn(2);
                                const requiredName = { rusty: "Rusty", silver: "Silver", boss: "Boss" }[requiredKey] || "matching";
                                GAME_STATE_AUTHORITY.addLog("You're missing the " + requiredName + " key.", "interaction");
                                return;
                            }
                            const keyName = { rusty: "Rusty", silver: "Silver", boss: "Boss" }[requiredKey] || "matching";
                            if (!WORLD_AUTHORITY.unlockDoor(doorId, requiredKey)) {
                                throw new Error("The door could not be unlocked with that key.");
                            }
                            GAME_STATE_AUTHORITY.removeCollectionItem("inventory", keyIndex);
                            GAME_STATE_AUTHORITY.addLog("You used " + keyName + " key. It was destroyed.", "interaction");
                        }
                        if (!WORLD_AUTHORITY.openDoor(doorId)) {
                            GAME_STATE_AUTHORITY.addLog("The " + doorClass + " door cannot be opened from this side.", "interaction");
                            return;
                        }
                        GAME_STATE_AUTHORITY.addLog("You open the " + doorClass + " door.", "interaction");
                        return;
                    }
                    if (inspection.target.type !== "loot_chest") {
                        GAME_STATE_AUTHORITY.addLog(
                            inspection.result?.message || "You inspect " + inspection.target.id + ".",
                            "interaction"
                        );
                        return;
                    }
                    if (inspection.result?.alreadyOpened) {
                        GAME_STATE_AUTHORITY.addLog(
                            "The chest in " + inspection.result.roomId + " has already been opened.",
                            "exploration"
                        );
                        return;
                    }
                    if (inspection.result?.opened !== true) {
                        throw new Error("The chest could not be opened.");
                    }

                    const gold = Math.floor(Math.random() * 991) + 10;
                    const player = GAME_STATE_AUTHORITY.getPlayerState();
                    GAME_STATE_AUTHORITY.updatePlayer({ gold: player.gold + gold });

                    let spellbookName = null;
                    if (Math.random() < 0.40) {
                        const spellbooks = getAllSpellbooks();
                        if (spellbooks.length > 0) {
                            const spellbook = spellbooks[Math.floor(Math.random() * spellbooks.length)];
                            GAME_STATE_AUTHORITY.addSpellbookToInventory(spellbook.id);
                            spellbookName = spellbook.name;
                        }
                    }

                    let accessoryItem = null;
                    const accessoryType = inspection.result.accessoryType || "random";
                    const accessoryRarity = inspection.result.accessoryRarity || "random";
                    const accessoryConfigured = accessoryType !== "random" || accessoryRarity !== "random";
                    if (accessoryConfigured || Math.random() < 0.20) {
                        const result = GAME_STATE_AUTHORITY.addChestAccessory(accessoryType, accessoryRarity);
                        accessoryItem = result.item;
                    }
                    GAME_STATE_AUTHORITY.incrementSession("chestsOpened", 1);
                    const lootSummary = ["+" + gold + " Gold",
                        spellbookName ? spellbookName + " Spellbook" : null,
                        accessoryItem ? accessoryItem.rarity + " " + accessoryItem.name : null
                    ].filter(Boolean);
                    GAME_STATE_AUTHORITY.addLog(
                        "Opened chest in " + inspection.result.roomId + ": " + lootSummary.join(" and ") + ".",
                        "exploration"
                    );
                } catch (error) {
                    GAME_STATE_AUTHORITY.addLog(error.message, "system");
                }
                return;
            }

            const readSpellbookMatch = command.match(/^inventory\.readSpellbook\.(\d+)$/);
            const transferSpellbookMatch = command.match(/^inventory\.transferSpellbook\.(\d+)(?:\.([a-z_]+))?(?:\.(yes|no))?$/);
            if (readSpellbookMatch || transferSpellbookMatch) {
                try {
                    const inBattle = BATTLE_AUTHORITY.getStatus().active;
                    if (inBattle && !TURN_AUTHORITY.isPlayerTurn()) {
                        throw new Error("Spellbook interaction requires the active Player turn.");
                    }

                    if (transferSpellbookMatch) {
                        const player = GAME_STATE_AUTHORITY.getPlayerState();
                        const classId = String(player.class || "dosa").toLowerCase().replace(/[ōö]/g, "o").replace(/[\s-]+/g, "_");
                        if (classId !== "dosa") throw new Error("Dosa Transfer is unavailable to the current class.");
                    }

                    if (readSpellbookMatch) {
                        const result = GAME_STATE_AUTHORITY.readSpellbook(Number(readSpellbookMatch[1]));
                        if (result.outcome.type === "spell") {
                            GAME_STATE_AUTHORITY.addLog(
                                `Read ${result.spellbookName}: learned ${result.outcome.name}. The Spellbook was consumed.`,
                                "system"
                            );
                        } else {
                            GAME_STATE_AUTHORITY.addLog(
                                `Read ${result.spellbookName}: acquired the ${result.outcome.name} Condition. The Spellbook was consumed.`,
                                "system"
                            );
                            const battleState = BATTLE_AUTHORITY.getState();
                            const isCombatEncounter = inBattle && battleState?.metadata?.encounterType !== "talk";
                            if (isCombatEncounter && result.outcome.id === "confused") {
                                const acquired = GAME_STATE_AUTHORITY.getConditions().map(condition =>
                                    condition.id === "confused"
                                        ? { ...condition, active: true, pendingCombatActivation: false }
                                        : condition
                                );
                                GAME_STATE_AUTHORITY.replaceCollection("conditions", acquired);
                            }
                            if (isCombatEncounter) {
                                const participant = BATTLE_AUTHORITY.getParticipant("player");
                                if (participant) {
                                    const conditions = GAME_STATE_AUTHORITY.getActiveSpellbookConditions().map(condition => ({
                                        type: "spellbook_condition",
                                        conditionId: condition.id,
                                        conditionName: condition.name,
                                        spellbookId: condition.spellbookId,
                                        source: condition.source,
                                        sourceId: condition.source === "dog" ? "dog" : "player",
                                        ...(Number.isInteger(condition.remainingTurns) ? { remainingTurns: condition.remainingTurns } : {}),
                                        ...(Number.isInteger(condition.remainingSteps) ? { remainingSteps: condition.remainingSteps } : {})
                                    }));
                                    BATTLE_AUTHORITY.updateParticipant("player", {
                                        conditions: [
                                            ...(participant.conditions || []).filter(condition => condition.type !== "spellbook_condition"),
                                            ...conditions
                                        ]
                                    });
                                }
                            }
                        }
                    } else {
                        const confirmation = transferSpellbookMatch[3] === "yes" ? true :
                            transferSpellbookMatch[3] === "no" ? false : undefined;
                        const result = GAME_STATE_AUTHORITY.equipDogSpellbook(Number(transferSpellbookMatch[1]), transferSpellbookMatch[2] || null, confirmation);
                        if (result.requiresConditionSelection) {
                            const choices = result.options.map(option => option.name + " (inventory.transferSpellbook." + transferSpellbookMatch[1] + "." + option.id + ")").join(" / ");
                            GAME_STATE_AUTHORITY.addLog("Choose one Condition from " + result.spellbookName + ": " + choices + ".", "system");
                            return;
                        }
                        if (result.requiresReplacementConfirmation) {
                            GAME_STATE_AUTHORITY.addLog("Replace " + result.replaced.name + " with " + result.conditionName + "? Yes: inventory.transferSpellbook." +
                                transferSpellbookMatch[1] + "." + result.conditionId + ".yes. No: inventory.transferSpellbook." +
                                transferSpellbookMatch[1] + "." + result.conditionId + ".no.", "system");
                            return;
                        }
                        if (result.cancelled) {
                            GAME_STATE_AUTHORITY.addLog("Transfer cancelled. The equipped Spellbook and Inventory are unchanged.", "system");
                            return;
                        }
                        if (inBattle && result.conditionId === "confused" && BATTLE_AUTHORITY.getState()?.metadata?.encounterType !== "talk") {
                            const slot = GAME_STATE_AUTHORITY.getDogState().spellbookConditionSlot;
                            GAME_STATE_AUTHORITY.updateDog({ spellbookConditionSlot: { ...slot, active: true, pendingCombatActivation: false } });
                        }
                        if (inBattle) {
                            const activeConditions = GAME_STATE_AUTHORITY.getActiveSpellbookConditions().map(condition => ({
                                type: "spellbook_condition", conditionId: condition.id, conditionName: condition.name,
                                spellbookId: condition.spellbookId, source: condition.source,
                                sourceId: condition.source === "dog" ? "dog" : "player",
                                ...(Number.isInteger(condition.remainingTurns) ? { remainingTurns: condition.remainingTurns } : {}),
                                ...(Number.isInteger(condition.remainingSteps) ? { remainingSteps: condition.remainingSteps } : {})
                            }));
                            const playerParticipant = BATTLE_AUTHORITY.getParticipant("player");
                            if (playerParticipant) BATTLE_AUTHORITY.updateParticipant("player", {
                                conditions: [...(playerParticipant.conditions || []).filter(condition => condition.type !== "spellbook_condition"), ...activeConditions]
                            });
                            const dogParticipant = BATTLE_AUTHORITY.getParticipant("dog");
                            const slot = GAME_STATE_AUTHORITY.getDogState().spellbookConditionSlot;
                            if (dogParticipant && slot) BATTLE_AUTHORITY.updateParticipant("dog", {
                                conditions: [...(dogParticipant.conditions || []).filter(condition => condition.type !== "spellbook_condition"), {
                                    type: "spellbook_condition", conditionId: slot.id, conditionName: slot.name,
                                    spellbookId: slot.spellbookId, source: "dog", sourceId: "dog",
                                    ...(Number.isInteger(slot.remainingTurns) ? { remainingTurns: slot.remainingTurns } : {}),
                                    ...(Number.isInteger(slot.remainingSteps) ? { remainingSteps: slot.remainingSteps } : {})
                                }]
                            });
                        }
                        GAME_STATE_AUTHORITY.addLog("Equipped " + result.spellbookName + ": " + result.conditionName +
                            " is now Dog's Condition aura." + (result.replaced ? " The previous equipped Spellbook was destroyed." : ""), "system");
                    }
                } catch (error) {
                    GAME_STATE_AUTHORITY.addLog(error.message, "system");
                }
                return;
            }
            if (command.startsWith("spell.")) {
                const [requestedSkillId, requestedTargetId] =
                    command.slice("spell.".length).split(":");
                const actionId = requestedSkillId.trim().toLowerCase().replace(/[\\s-]+/g, "_");
                const target = requestedTargetId
                    ? BATTLE_AUTHORITY.getParticipant(requestedTargetId)
                    : actionId === "renew"
                        ? BATTLE_AUTHORITY.getParticipants("party").find(participant =>
                            participant.id !== "dog" && participant.category === "unit" &&
                            participant.metadata?.profileId && participant.vitals?.hp > 0
                        )
                        : getLivingEnemies()[0];
                const targetId = requestedTargetId ||
                    (["renew", "entice", "enthrall"].includes(actionId)
                        ? target?.id || null
                        : null);
                const action = {
                    actorId: "player",
                    actionType: "skill",
                    actionId,
                    source: { type: "player", id: "player" },
                    targets: targetId ? [targetId] : [],
                    parameters: targetId ? { targetId } : {}
                };
                const result = await PLAYER_COMBAT_AUTHORITY.executeAction(action);
                if (!result.success) logCombat("Spell rejected: " + (result.reason || "unknown error") + ".");
                return;
            }
            if (command.startsWith("ability.")) {
                const player = GAME_STATE_AUTHORITY.getPlayerState();
                const classId = String(player.class || "dosa")
                    .trim().toLowerCase()
                    .replace(/[ōö]/g, "o")
                    .replace(/[\s-]+/g, "_");
                const commandParts = command.slice("ability.".length).split(":");
                const actionId = commandParts[0];
                const requestedValue = commandParts[1] || null;
                const requestedAmount = commandParts[2] ? Number(commandParts[2]) : null;
                const requestedTargetId = ["absorb", "body_horror_heart"].includes(actionId) ? null : requestedValue;
                const friendlyTargetActions = ["adrenaline"];
                const needsEnemyTarget = [
                    "lantern", "shoot", "point", "fire_shot", "ice_shot", "sedative", "mark", "eat", "bribe", "extort", "assault", "poach"
                ].includes(actionId);
                const weakenedEnemy = getLivingEnemies().find(enemy => {
                    const maxHp = Number(enemy.vitals?.maxHp) || 0;
                    return maxHp > 0 && enemy.vitals.hp / maxHp <= 0.30;
                });
                const extortEnemy = getLivingEnemies().find(enemy => {
                    const maxHp = Number(enemy.vitals?.maxHp) || 0;
                    return typeof enemy.metadata?.yomaId === "string" && maxHp > 0 && enemy.vitals.hp / maxHp <= 0.30;
                });
                const sedativeTarget = actionId === "sedative" ? getMercenarySedativeTarget() : null;
                const targetId = requestedTargetId ||
                    (friendlyTargetActions.includes(actionId)
                        ? null
                        : needsEnemyTarget
                            ? (actionId === "eat" ? weakenedEnemy?.id : actionId === "extort" ? extortEnemy?.id : actionId === "sedative" ? sedativeTarget?.id : getLivingEnemies()[0]?.id) || null
                            : null);
                const action = {
                    actorId: "player",
                    actionType: "ability",
                    actionId,
                    source: ["guard", "pummel", "take_cover"].includes(actionId) ? { type: "player", id: "player" } : { type: "class", id: classId },
                    targets: targetId ? [targetId] : [],
                    parameters: actionId === "bribe"
                        ? { targetId, goldOffer: requestedAmount }
                        : targetId ? { targetId } : {}
                };
                let result;
                resolvingPlayerClassAbility = action.source.type === "class";
                try {
                    result = await PLAYER_COMBAT_AUTHORITY.executeAction(action);
                } finally {
                    resolvingPlayerClassAbility = false;
                }
                if (!result.success) {
                    logCombat(`Player action rejected: ${result.reason || "unknown error"}.`);
                }
                return;
            }
            if (command.startsWith("occult.") || command.startsWith("purification.")) {
                const player = GAME_STATE_AUTHORITY.getPlayerState();
                const classId = String(player.class || "dosa")
                    .trim().toLowerCase()
                    .replace(/[ōö]/g, "o")
                    .replace(/[\s-]+/g, "_");
                if (classId !== "dosa") {
                    GAME_STATE_AUTHORITY.addLog("Dosa disciplines are unavailable to the current class.", "system");
                    return;
                }
                const inBattle = BATTLE_AUTHORITY.getStatus().active;
                const requirePlayerTurn = () => {
                    if (inBattle && !TURN_AUTHORITY.isPlayerTurn()) {
                        throw new Error("This Dosa discipline requires the Player's active turn.");
                    }
                };

                try {
                    if (command === "purification.osmose") {
                        requirePlayerTurn();
                        if (!inBattle) throw new Error("Osmose can only restore Dosa Action Command charges during an active battle.");
                        const current = GAME_STATE_AUTHORITY.getPlayerState();
                        if (current.hp < 1) throw new Error("Osmose requires at least 1 HP.");
                        if (current.mp < 1) throw new Error("Osmose requires at least 1 MP.");
                        const commandState = getDosaCommandState();
                        if (!commandState) throw new Error("Osmose requires active Dosa battle charges.");
                        const lanternCharges = Math.min(3, Number(commandState.lanternCharges) + 1);
                        const mirrorCharges = Math.min(2, Number(commandState.mirrorCharges) + 1);
await TURN_AUTHORITY.runDeclaredAction("player", {"actionId":"osmose","actionName":"Osmose"}, async () => {
                            if (!TURN_AUTHORITY.consumePressTurnAction("party", "player")) {
                                throw new Error("Osmose could not consume the Player's Press Turn icon.");
                            }
                            GAME_STATE_AUTHORITY.updatePlayer({ hp: current.hp - 1, mp: current.mp - 1 });
                            syncDosaPlayerBattleVitals();
                            updateDosaCommandState({
                                lanternCharges,
                                mirrorCharges,
                                ...(mirrorCharges <= 0 ? { reflectMultiplier: 1, successfulDogHits: 0 } : {})
                            });
                            if (isDosaLightDominant()) {
                                const playerAfterCost = GAME_STATE_AUTHORITY.getPlayerState();
                                GAME_STATE_AUTHORITY.updatePlayer({ hp: Math.min(playerAfterCost.maxHp, playerAfterCost.hp + 2) });
                                const dog = GAME_STATE_AUTHORITY.getDogState();
                                GAME_STATE_AUTHORITY.updateDog({
                                    hp: Math.min(dog.maxHp, dog.hp + 1),
                                    mp: Math.min(dog.maxMp, dog.mp + 1)
                                });
                                const dogParticipant = BATTLE_AUTHORITY.getParticipant("dog");
                                const dogAfter = GAME_STATE_AUTHORITY.getDogState();
                                if (dogParticipant) BATTLE_AUTHORITY.updateParticipant("dog", {
                                    vitals: { ...dogParticipant.vitals, hp: dogAfter.hp, mp: dogAfter.mp }
                                });
                                syncDosaPlayerBattleVitals();
                                logCombat("Light Balance empowered Osmose: +2 Player HP, +1 Dog HP, and +1 Dog MP.");
                            }
                            logCombat("Dosa used Osmose: sacrificed 1 HP and 1 MP to restore 1 Lantern charge and 1 Mirror charge.");
    
});
                                                await TURN_AUTHORITY.completeAction("player");
                        return;
                    }

                    const embalmMatch = /^occult\.embalm(?:\.(.+))?$/.exec(command);
                    if (embalmMatch) {
                        requirePlayerTurn();
                        if (!inBattle) throw new Error("Embalm can only target an enemy in an active encounter.");
                        const requestedTargetId = embalmMatch[1] || null;
                        const eligibleTargets = getLivingEnemies().filter(enemy =>
                            enemy.vitals.hp > 0 &&
                            !(enemy.conditions || []).some(condition => condition.type === "embalm_mark" && Number(condition.remainingTurns) > 0)
                        );
                        const target = requestedTargetId
                            ? eligibleTargets.find(enemy => enemy.id === requestedTargetId)
                            : eligibleTargets.length === 1 ? eligibleTargets[0] : null;
                        if (!target) throw new Error(eligibleTargets.length === 0
                            ? "Embalm requires a living enemy without an active Embalm mark."
                            : "Select an eligible Embalm target using occult.embalm.<participantId>.");
await TURN_AUTHORITY.runDeclaredAction("player", {"actionId":"embalm","actionName":"Embalm"}, async () => {
                            if (!TURN_AUTHORITY.consumePressTurnAction("party", "player")) {
                                throw new Error("Embalm could not consume the Player's Press Turn icon.");
                            }
                            BATTLE_AUTHORITY.updateParticipant(target.id, {
                                conditions: [
                                    ...(target.conditions || []),
                                    { type: "embalm_mark", sourceId: "player", damagePerTurn: 1, remainingTurns: 2, unstableTalismanOnDeath: true }
                                ]
                            });
                            gainDosaBalance("dark", 2);
                            logCombat("Dosa used Embalm on " + target.name + ". It will deal 1 damage per turn for 2 turns; a death from any source during that window leaves an Unstable Talisman. Dark Balance increased.");
    
});
                                                await TURN_AUTHORITY.completeAction("player");
                        return;
                    }

                    const purifyMatch = /^purification\.purify(?:\.(.+))?$/.exec(command);
                    if (purifyMatch) {
                        requirePlayerTurn();
                        if (!inBattle) throw new Error("Purify requires an active battle.");
                        const balance = getDosaBalance();
                        const cooldown = (BATTLE_AUTHORITY.getParticipant("player")?.conditions || [])
                            .find(condition => condition.type === "dosa_purify_cooldown" && Number(condition.remainingTurns) > 0);
                        if (cooldown) throw new Error("Purify is on cooldown for " + cooldown.remainingTurns + " more Player turn(s).");
                        if (balance.light < 5) throw new Error("Purify requires all 5 Light charges.");

                        const requestedTargetId = purifyMatch[1] || null;
                        const target = requestedTargetId
                            ? getLivingEnemies().find(enemy => enemy.id === requestedTargetId)
                            : getLivingEnemies()[0];
                        if (!target) throw new Error("Purify requires a living enemy target.");
await TURN_AUTHORITY.runDeclaredAction("player", {"actionId":"purify","actionName":"Purify"}, async () => {
                            if (!TURN_AUTHORITY.consumePressTurnAction("party", "player")) {
                                throw new Error("Purify could not consume the Player's Press Turn icon.");
                            }
    
                            const currentRound = Number(TURN_AUTHORITY.getState().round) || 1;
                            GAME_STATE_AUTHORITY.updatePlayer({ mp: 0 });
                            syncDosaPlayerBattleVitals();
                            updateDosaBalance({ light: 0, capTurns: 0, capSide: null });
    
                            const playerParticipant = BATTLE_AUTHORITY.getParticipant("player");
                            BATTLE_AUTHORITY.updateParticipant("player", {
                                conditions: [
                                    ...(playerParticipant?.conditions || []).filter(condition => condition.type !== "dosa_purify_cooldown"),
                                    { type: "dosa_purify_cooldown", remainingTurns: 3, createdRound: currentRound }
                                ]
                            });
    
                            // Resolve both chance branches independently before applying either effect.
                            const instantKillSucceeded = Math.random() < MEDIUM_CHANCE;
                            const yomaBacklashSucceeded = Math.random() < LOW_CHANCE;
                            let purifyKilled = false;
    
                            if (instantKillSucceeded) {
                                const latestTarget = BATTLE_AUTHORITY.getParticipant(target.id);
                                if (latestTarget?.vitals?.hp > 0) {
                                    BATTLE_AUTHORITY.updateParticipant(target.id, {
                                        vitals: { ...latestTarget.vitals, hp: 0 }
                                    });
                                    recordEnemyDefeat(target.id);
                                    purifyKilled = true;
                                    logCombat("Purify transformed fortune: " + target.name + " was instantly destroyed.");
                                }
                            } else {
                                logCombat("Purify's instant destruction did not manifest against " + target.name + ".");
                            }
    
                            if (yomaBacklashSucceeded) {
                                const yomaTargets = [
                                    ...BATTLE_AUTHORITY.getParticipants("enemy").filter(participant => participant.vitals?.hp > 0),
                                    BATTLE_AUTHORITY.getParticipant("dog")
                                ].filter((participant, index, all) =>
                                    participant && participant.vitals?.hp > 0 &&
                                    all.findIndex(item => item.id === participant.id) === index
                                );
                                for (const yoma of yomaTargets) {
                                    const beforeHp = Number(yoma.vitals.hp) || 0;
                                    const maxHp = Number(yoma.vitals.maxHp) || beforeHp;
                                    if (maxHp <= 0) continue;
                                    applyCombatDamage(yoma.id, maxHp * 0.5, null, true, true, false, true);
                                    const after = BATTLE_AUTHORITY.getParticipant(yoma.id);
                                    if (yoma.side === "enemy" && beforeHp > 0 && Number(after?.vitals?.hp) <= 0) {
                                        recordEnemyDefeat(yoma.id);
                                        purifyKilled = true;
                                    }
                                }
                                logCombat("Purify's misfortune spread through every living Yōma, including Dog, for 50% MAX HP.");
                            } else {
                                logCombat("Purify's Yōma backlash did not manifest.");
                            }
    
                            flushPendingEnemyRewards();
                            if (purifyKilled && Math.random() < HIGH_CHANCE) {
                                const latestPlayer = BATTLE_AUTHORITY.getParticipant("player");
                                BATTLE_AUTHORITY.updateParticipant("player", {
                                    conditions: [
                                        ...(latestPlayer?.conditions || []).filter(condition => condition.type !== "dosa_bakaneko_coin"),
                                        { type: "dosa_bakaneko_coin", sourceId: "purify", createdRound: currentRound, rolled: false }
                                    ]
                                });
                                logCombat("Purify left a Bakaneko Coin: a fleeting reversal of fortune waits for the coming Enemy turn.");
                            }
    
    
});
                                                await TURN_AUTHORITY.completeAction("player");
                        return;
                    }

                    if (command === "purification.callDog") {
                        throw new Error("Call summons a Yōma from a Charm. Select CALL on a Charm in Inventory.");
                    }
                } catch (error) {
                    GAME_STATE_AUTHORITY.addLog(error.message, "system");
                }
                return;
            }
            if (command === "dog.brace") { try { await executeDogBrace(); } catch (error) { logCombat("Dog could not Brace: " + error.message); } return; }
            if (command === "companion.guard") {
                await executeActiveCompanionGuard();
                return;
            }
            const soulEtcherCloneActionMatch = /^soul_etcher_clone\.(shoot|absorb)(?::([^:]+))?$/.exec(command);
            if (soulEtcherCloneActionMatch) {
                await executeSoulEtcherCloneAction(soulEtcherCloneActionMatch[1], soulEtcherCloneActionMatch[2] || null);
                return;
            }
            const houndActionMatch = /^hound\.(guard|eat|roar|swipe|revert)(?::([^:]+))?$/.exec(command);
            if (houndActionMatch) {
                await executeHoundTurnAction(houndActionMatch[1], houndActionMatch[2] || null);
                return;
            }
            if (command === "companion.end_turn") {
                await resolveActiveCompanionAction();
                return;
            }
            if (/^dog\.(gnash|swipe|devour|subsume|embody)(?::[^:]+)?$/.test(command)) {
                if (GAME_STATE_AUTHORITY.getPlayerState().class !== "dosa") {
                    logCombat("Dog skills are exclusive to the Dosa.");
                    return;
                }
                const [skillId, targetId] = command.slice("dog.".length).split(":");
                await executeDogAction(skillId, { targetId: targetId || null });
                return;
            }
            if (!feedUnstableTalismanMatch && !infuseMatch) return;

            try {
                if (feedUnstableTalismanMatch) {
                    if (BATTLE_AUTHORITY.getStatus().active) throw new Error("Dog can only be fed outside battle.");
                    if (activeTalkerEncounter) throw new Error("Dog cannot be fed during a Talk encounter.");
                    const gpAward = Math.random() < MEDIUM_CHANCE ? 3 : 1;
                    const result = GAME_STATE_AUTHORITY.feedDogUnstableTalisman(Number(feedUnstableTalismanMatch[1]), gpAward);
                    recordRuntimeNotificationParty("party.dog.feed", {
                        inventoryIndex: Number(feedUnstableTalismanMatch[1]),
                        revived: Boolean(result.revived), hpRestored: result.hpRestored,
                        gpAward: result.gpAward, evolved: Boolean(result.evolved), form: result.form || null
                    });
                    GAME_STATE_AUTHORITY.addLog(
                        result.revived
                            ? `Dog awakened from Hibernate at ${result.hpRestored} HP. +${result.gpAward} GP.`
                            : `Dog was fed an Unstable Talisman and restored ${result.hpRestored} HP. +${result.gpAward} GP.`,
                        "system"
                    );
                    if (result.evolved) GAME_STATE_AUTHORITY.addLog(`Dog evolved to Form ${result.form}. GP reset to 0.`, "system");
                    return;
                }

                const result = GAME_STATE_AUTHORITY.infuseDogTarot(
                    Number(infuseMatch[1])
                );
                recordRuntimeNotificationParty("party.dog.infuse", {
                    inventoryIndex: Number(infuseMatch[1]), skill: result.skill,
                    itemName: result.item?.name || null
                });
                GAME_STATE_AUTHORITY.addLog(
                    `Dog learned ${result.skill} through Infuse. ${result.item.name || "Tarot"} consumed.`,
                    "system"
                );
            } catch (error) {
                GAME_STATE_AUTHORITY.addLog(
                    error.message,
                    "system"
                );
            }
        });


        /* =================================================
           COMBAT STATUS
           ================================================= */

        console.info(
            "[XANADU] Combat system ready.",
            COMBAT_AUTHORITY.getStatus()
        );

        console.info(
            "[XANADU] Combat readiness.",
            COMBAT_AUTHORITY.getCombatReadiness()
        );


        /* =================================================
           BATTLE STATUS
           ================================================= */

        console.info(
            "[XANADU] Battle system ready.",
            BATTLE_AUTHORITY.getState()
        );


        /* =================================================
           TARGET VALIDATOR STATUS
           ================================================= */

        console.info(
            "[XANADU] Combat Target Validator ready.",
            COMBAT_TARGET_VALIDATOR.getStatus()
        );


        /* =================================================
           TURN STATUS
           ================================================= */

        console.info(
            "[XANADU] Turn system ready.",
            TURN_AUTHORITY.getStatus()
        );

/* =========================================================
   PLAYER ACTION STATUS
   ========================================================= */

console.info(
    "[XANADU] Player Action Pipeline ready.",
    PLAYER_ACTION_PIPELINE.getStatus()
);

console.info(
    "[XANADU] Player Combat Authority ready.",
    PLAYER_COMBAT_AUTHORITY.getStatus()
);

       
        /* =================================================
           YŌMA INSTANCE STATUS
           ================================================= */

        console.info(
            "[XANADU] Yōma Instance system ready.",
            YOMA_INSTANCE_AUTHORITY.getStatus()
        );


        /* =================================================
           YŌMA ENCOUNTER STATUS
           ================================================= */

        console.info(
            "[XANADU] Yōma Encounter system ready.",
            YOMA_ENCOUNTER_AUTHORITY.getStatus()
        );


        /* =================================================
           YŌMA MANIFESTATION STATUS
           ================================================= */

        console.info(
            "[XANADU] Yōma Manifestation system ready.",
            YOMA_MANIFESTATION_AUTHORITY.getStatus()
        );


        /* =================================================
           YŌMA BATTLE ADAPTER STATUS
           ================================================= */

        console.info(
            "[XANADU] Yōma Battle Adapter ready.",
            YOMA_BATTLE_ADAPTER.getState()
        );

    } catch (error) {
        console.error(
            "[XANADU] Core entry point failed:",
            error
        );

        if (
            shell &&
            typeof shell.fail === "function"
        ) {
            shell.fail(error);
        }

        throw error;
    }
}


/* =========================================================
   EXECUTION
   ========================================================= */

startXanadu();

export {
    startXanadu,
    getBattlePartyParticipants,
    resolveBattleEnemyPosition,
    connectBattleSystems,
    TURN_AUTHORITY,
    COMBAT_TARGET_VALIDATOR,
   PLAYER_ACTION_PIPELINE,
PLAYER_COMBAT_AUTHORITY
};

export default startXanadu;
