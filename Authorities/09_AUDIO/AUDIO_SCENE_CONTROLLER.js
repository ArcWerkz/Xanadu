"use strict";

/*
 * XANADU AUDIO SCENE CONTROLLER
 *
 * Owns default audio routes for committed presentation and encounter
 * boundaries. Gameplay calls its explicit entry methods; this module does
 * not own gameplay state or subscribe to gameplay authorities.
 */

import { initializeFromGesture as initializeAudioFromGesture } from "./AUDIO_AUTHORITY.js";
import { registerRoute, dispatch } from "./AUDIO_EVENT_ROUTER.js";

const SCENES = Object.freeze({
    frontEnd: Object.freeze({
        event: "presentation.front-end.entered",
        route: {
            kind: "ambience",
            cue: "frontEnd.ambience.plightOfTheNomad",
            options: { fadeSeconds: 1.1, fadeOutSeconds: 1.1, volume: 0.18 }
        }
    }),
    map: Object.freeze({
        event: "presentation.map.entered",
        route: {
            kind: "music",
            cue: "map.music.theLurkingBeast",
            options: { fadeSeconds: 1.2, fadeOutSeconds: 1.2 }
        }
    }),
    battle: Object.freeze({
        event: "battle.encounter.started",
        route: {
            kind: "music",
            cue: "battle.mob.music.shadowyFigures",
            options: { fadeSeconds: 1.1, fadeOutSeconds: 1.1 }
        }
    }),
    battleStalker: Object.freeze({
        event: "battle.encounter.stalker.started",
        route: {
            kind: "music",
            cue: "battle.stalker.music.trueForm",
            options: { fadeSeconds: 1.1, fadeOutSeconds: 1.9 }
        }
    }),
    battleBoss: Object.freeze({
        event: "battle.encounter.boss.started",
        route: {
            kind: "music",
            cue: "battle.boss.music.theUpperHand",
            options: { fadeSeconds: 1.1, fadeOutSeconds: 1.9 }
        }
    }),
    victory: Object.freeze({
        event: "battle.encounter.victory.presented",
        route: {
            kind: "music",
            cue: "battle.victory.music.fateOfTheNovice",
            options: { fadeSeconds: 1.25, fadeOutSeconds: 0.9 }
        }
    }),
    deathResults: Object.freeze({
        event: "presentation.death-results.entered",
        route: {
            kind: "music",
            cue: "death.music.pathToObscurity",
            options: { fadeSeconds: 1.25, fadeOutSeconds: 0.9 }
        }
    }),
    deathBitterWinds: Object.freeze({
        event: "battle.encounter.defeat.presented",
        route: {
            kind: "music",
            cue: "death.music.bitterWinds",
            options: { fadeSeconds: 1.25, fadeOutSeconds: 0.9 }
        }
    })
});

const TRANSITION_ROUTES = Object.freeze([
    ["presentation.front-end.ambience.stopped", {
        kind: "ambience",
        operation: "stop",
        options: { fadeSeconds: 0.9 }
    }]
]);

const UI_ROUTES = Object.freeze([
    ["presentation.front-end.menu.navigated", { kind: "sfx", cue: "frontEnd.sfx.ui.menu.navigate" }],
    ["presentation.front-end.menu.item.selected", { kind: "sfx", cue: "frontEnd.sfx.ui.menu.select" }],
    ["presentation.front-end.menu.confirmed", { kind: "sfx", cue: "frontEnd.sfx.ui.menu.confirm" }],
    ["presentation.front-end.menu.back", { kind: "sfx", cue: "frontEnd.sfx.ui.menu.back" }],
    ["presentation.front-end.menu.item.disabled", { kind: "sfx", cue: "frontEnd.sfx.ui.menu.disabled" }]
]);

const PLAYER_ROUTES = Object.freeze([
    ["player.footfall.contact", { kind: "sfx", cue: "player.sfx.movement.footsteps.generic" }],
    ["player.ability.activated", { kind: "sfx", cue: "player.sfx.combat.abilities.generic" }],
    ["player.reaction.hurt", { kind: "sfx", cue: "player.sfx.combat.reactions.hurt" }]
]);

let initialized = false;
let activeScene = null;
let requestedScene = null;
let transitionQueue = Promise.resolve();

function installRoutes() {
    for (const scene of Object.values(SCENES)) {
        if (!registerRoute(scene.event, scene.route)) {
            throw new Error("[XANADU] Could not register audio scene route: " + scene.event);
        }
    }
    for (const [event, route] of [...TRANSITION_ROUTES, ...UI_ROUTES, ...PLAYER_ROUTES]) {
        if (!registerRoute(event, route)) {
            throw new Error("[XANADU] Could not register audio route: " + event);
        }
    }
}

export async function initializeFromGesture(context) {
    if (!context || typeof context.createGain !== "function") {
        return Object.freeze({
            available: false,
            initialized: false,
            reason: "Audio context was not created from the launch gesture."
        });
    }

    const status = await initializeAudioFromGesture(context);
    if (!status?.initialized) return status;

    installRoutes();
    initialized = true;
    return status;
}

function transitionTo(sceneName) {
    const scene = SCENES[sceneName];
    if (!scene) {
        return Promise.resolve(Object.freeze({
            handled: false,
            success: false,
            reason: "Unknown audio scene."
        }));
    }

    if (!initialized) {
        return Promise.resolve(Object.freeze({
            handled: false,
            success: false,
            reason: "Audio scene controller is not initialized."
        }));
    }

    if (requestedScene === sceneName) return transitionQueue;
    requestedScene = sceneName;

    transitionQueue = transitionQueue
        .catch(() => null)
        .then(async () => {
            if (activeScene === sceneName) {
                return Object.freeze({
                    handled: true,
                    success: true,
                    scene: sceneName,
                    unchanged: true
                });
            }

            if (sceneName !== "frontEnd") {
                await dispatch("presentation.front-end.ambience.stopped");
            }
            const result = await dispatch(scene.event);
            if (result.success) {
                activeScene = sceneName;
            } else if (requestedScene === sceneName) {
                requestedScene = activeScene;
            }
            return Object.freeze({ ...result, scene: sceneName });
        });

    return transitionQueue;
}

export function enterFrontEnd() {
    return transitionTo("frontEnd");
}

export function enterMap() {
    return transitionTo("map");
}

export function enterBattle(category = "mob") {
    const normalized = String(category || "mob").trim().toLowerCase();
    const sceneName = normalized === "stalker"
        ? "battleStalker"
        : normalized === "boss"
            ? "battleBoss"
            : "battle";
    return transitionTo(sceneName);
}

export function enterVictory() {
    return transitionTo("victory");
}

export function enterDeathResults(track = "pathToObscurity") {
    return transitionTo(track === "bitterWinds" ? "deathBitterWinds" : "deathResults");
}

export function getState() {
    return Object.freeze({
        initialized,
        activeScene,
        requestedScene
    });
}

export const AUDIO_SCENE_CONTROLLER = Object.freeze({
    initializeFromGesture,
    enterFrontEnd,
    enterMap,
    enterBattle,
    enterVictory,
    enterDeathResults,
    getState
});

export default AUDIO_SCENE_CONTROLLER;
