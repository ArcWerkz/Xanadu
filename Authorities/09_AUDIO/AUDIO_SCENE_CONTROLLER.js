"use strict";

/*
 * XANADU AUDIO SCENE CONTROLLER
 *
 * Owns the default music routes for the currently implemented scenes.
 * It does not own scene state, subscribe to gameplay, or block gameplay.
 * CORE calls its explicit scene-entry methods at committed scene boundaries.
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
            operation: "stop",
            options: { fadeSeconds: 0.9 }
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
    for (const [event, route] of [...TRANSITION_ROUTES, ...UI_ROUTES]) {
        if (!registerRoute(event, route)) throw new Error("[XANADU] Could not register audio route: " + event);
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

export function enterBattle() {
    return transitionTo("battle");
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
    getState
});

export default AUDIO_SCENE_CONTROLLER;
