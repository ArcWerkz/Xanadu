"use strict";

/*
 * XANADU AUDIO EVENT ROUTER
 *
 * Maps semantic event identifiers to audio cue requests.
 * This module has no dependency on gameplay authorities and registers no
 * global listeners. Gameplay integration must explicitly call dispatch().
 */

import {
    playMusic,
    stopMusic,
    playSFX,
    playAmbience,
    stopAmbience
} from "./AUDIO_AUTHORITY.js";

const routes = new Map();
const MEDIA_KINDS = new Set(["music", "sfx", "ambience"]);
const OPERATIONS = new Set(["play", "stop"]);

function normalizeEventName(value) {
    return typeof value === "string" ? value.trim() : "";
}

function normalizeRoute(definition) {
    if (!definition || typeof definition !== "object") return null;
    const kind = definition.kind;
    const operation = definition.operation || "play";
    const cue = typeof definition.cue === "string" ? definition.cue.trim() : "";

    if (!MEDIA_KINDS.has(kind) || !OPERATIONS.has(operation)) return null;
    if (operation === "play" && !cue) return null;
    if (operation === "stop" && kind === "sfx") return null;

    const options = definition.options && typeof definition.options === "object"
        ? Object.freeze({ ...definition.options })
        : Object.freeze({});

    return Object.freeze({ kind, operation, cue, options });
}

/**
 * Register or replace a semantic event route.
 * Example:
 * registerRoute("player.footstep", {
 *   kind: "sfx",
 *   cue: "player.sfx.movement.footsteps.stone"
 * });
 */
export function registerRoute(eventName, definition) {
    const name = normalizeEventName(eventName);
    const route = normalizeRoute(definition);
    if (!name || !route) return false;
    routes.set(name, route);
    return true;
}

export function unregisterRoute(eventName) {
    const name = normalizeEventName(eventName);
    return name ? routes.delete(name) : false;
}

export function clearRoutes() {
    routes.clear();
    return true;
}

/**
 * Dispatch one semantic event through its registered route.
 * Payload is intentionally not forwarded into gameplay or interpreted as
 * gameplay state. Playback options are defined by the route registration.
 */
export async function dispatch(eventName) {
    const name = normalizeEventName(eventName);
    const route = routes.get(name);
    if (!route) {
        return Object.freeze({ handled: false, success: false, event: name || null, reason: "No audio route registered." });
    }

    try {
        let result = false;
        if (route.operation === "stop") {
            result = route.kind === "music"
                ? stopMusic(route.options)
                : stopAmbience(route.options);
        } else if (route.kind === "music") {
            result = await playMusic(route.cue, route.options);
        } else if (route.kind === "sfx") {
            result = await playSFX(route.cue, route.options);
        } else {
            result = await playAmbience(route.cue, route.options);
        }

        return Object.freeze({
            handled: true,
            success: Boolean(result),
            event: name,
            kind: route.kind,
            operation: route.operation,
            cue: route.cue || null
        });
    } catch (error) {
        console.warn("[XANADU] Audio event route failed for " + name + ".", error);
        return Object.freeze({
            handled: true,
            success: false,
            event: name,
            kind: route.kind,
            operation: route.operation,
            cue: route.cue || null,
            reason: error?.message || "Audio route failed."
        });
    }
}

export function getRoutes() {
    return Object.freeze(
        Array.from(routes, ([event, route]) => Object.freeze({
            event,
            kind: route.kind,
            operation: route.operation,
            cue: route.cue || null,
            options: route.options
        }))
    );
}

export const AUDIO_EVENT_ROUTER = Object.freeze({
    registerRoute,
    unregisterRoute,
    clearRoutes,
    dispatch,
    getRoutes
});

export default AUDIO_EVENT_ROUTER;
