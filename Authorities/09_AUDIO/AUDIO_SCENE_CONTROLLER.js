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
            options: {}
        }
    }),
    map: Object.freeze({
        event: "presentation.map.entered",
        route: {
            kind: "ambience",
            cue: "map.ambience.theLurkingBeast",
            options: {}
        }
    }),
    battle: Object.freeze({
        event: "battle.encounter.started",
        route: {
            kind: "ambience",
            cue: "battle.mob.ambience.shadowyFigures",
            options: {}
        }
    }),
    battleStalker: Object.freeze({
        event: "battle.encounter.stalker.started",
        route: {
            kind: "ambience",
            cue: "battle.stalker.ambience.trueForm",
            options: {}
        }
    }),
    battleBoss: Object.freeze({
        event: "battle.encounter.boss.started",
        route: {
            kind: "ambience",
            cue: "battle.boss.ambience.theUpperHand",
            options: {}
        }
    }),
    victory: Object.freeze({
        event: "battle.encounter.victory.presented",
        route: {
            kind: "ambience",
            cue: "battle.victory.ambience.fateOfTheNovice",
            options: {}
        }
    }),
    deathResults: Object.freeze({
        event: "presentation.death-results.entered",
        route: {
            kind: "ambience",
            cue: "death.ambience.pathToObscurity",
            options: {}
        }
    }),
    deathBitterWinds: Object.freeze({
        event: "battle.encounter.defeat.presented",
        route: {
            kind: "ambience",
            cue: "death.ambience.bitterWinds",
            options: {}
        }
    })
});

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

const WORLD_INTERACTION_ROUTES = Object.freeze([
    ["world.door.opened", { kind: "sfx", cue: "map.sfx.interactions.door.open" }],
    ["world.door.unlocked", { kind: "sfx", cue: "map.sfx.interactions.door.unlock" }],
    ["world.door.damaged", { kind: "sfx", cue: "map.sfx.interactions.door.damage" }],
    ["world.chest.opened", { kind: "sfx", cue: "map.sfx.interactions.chest.open" }],
    ["world.chest.destroyed", { kind: "sfx", cue: "map.sfx.interactions.chest.break" }],
    ["world.structure.false-wall.destroyed", { kind: "sfx", cue: "map.sfx.interactions.structure.falseWallBreak" }],
    ["world.candle.extinguished", { kind: "sfx", cue: "map.sfx.interactions.candle.extinguish" }]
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
    for (const [event, route] of [...UI_ROUTES, ...PLAYER_ROUTES, ...WORLD_INTERACTION_ROUTES]) {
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
            // Ignore queued intermediate scenes after a newer context claims focus.
            if (requestedScene !== sceneName) {
                return Object.freeze({
                    handled: true,
                    success: false,
                    scene: sceneName,
                    superseded: true
                });
            }
            if (activeScene === sceneName) {
                return Object.freeze({
                    handled: true,
                    success: true,
                    scene: sceneName,
                    unchanged: true
                });
            }

            // Audio Authority crossfades the outgoing area bed into this scene.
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
