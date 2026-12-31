"use strict";

import { AUDIO_MANIFEST } from "./AUDIO_MANIFEST.js";
import { playProceduralSFX } from "./AUDIO_PROCEDURAL_SFX.js";

const DEFAULT_VOLUME = Object.freeze({ master: 1, battle: 0.7, world: 0.7, sfx: 0.8 });
const buffers = new Map();
const pendingLoads = new Map();
const volumes = { ...DEFAULT_VOLUME };

let audioContext = null;
let masterGain = null;
let battleGain = null;
let worldGain = null;
let musicPlayback = null;
let ambiencePlayback = null;
let muted = false;
let initialized = false;

function getAudioContextConstructor() {
    if (typeof window === "undefined") return null;
    return window.AudioContext || window.webkitAudioContext || null;
}

function clamp(value, fallback = 0) {
    const number = Number(value);
    return Number.isFinite(number) ? Math.max(0, Math.min(1, number)) : fallback;
}

function applyVolumes() {
    if (!initialized) return;
    const now = audioContext.currentTime;
    masterGain.gain.setTargetAtTime(muted ? 0 : volumes.master, now, 0.025);
    battleGain.gain.setTargetAtTime(volumes.battle, now, 0.025);
    worldGain.gain.setTargetAtTime(volumes.world, now, 0.025);
}

export async function initializeFromGesture(suppliedContext = null) {
    if (initialized) {
        if (audioContext.state === "suspended") await audioContext.resume();
        return getStatus();
    }
    const Constructor = getAudioContextConstructor();
    const adoptedContext = suppliedContext &&
        typeof suppliedContext.createGain === "function" &&
        typeof suppliedContext.decodeAudioData === "function"
        ? suppliedContext
        : null;
    if (!adoptedContext && !Constructor) return { available: false, initialized: false, reason: "Web Audio API unavailable." };
    try {
        audioContext = adoptedContext || new Constructor();
        masterGain = audioContext.createGain();
        battleGain = audioContext.createGain();
        worldGain = audioContext.createGain();
        battleGain.connect(masterGain);
        worldGain.connect(masterGain);
        masterGain.connect(audioContext.destination);
        initialized = true;
        applyVolumes();
        if (audioContext.state === "suspended") await audioContext.resume();
        return getStatus();
    } catch (error) {
        console.warn("[XANADU] Audio initialization failed; gameplay will continue without audio.", error);
        shutdown();
        return { available: false, initialized: false, reason: error?.message || "Audio initialization failed." };
    }
}

function resolveCue(kind, key) {
    if (!["music", "sfx", "ambience"].includes(kind)) return null;
    const parts = String(key || "").split(".").filter(Boolean);
    if (!parts.length) return null;

    let node = AUDIO_MANIFEST;
    for (const part of parts) {
        node = node?.[part];
        if (!node) break;
    }
    if (node?.src) {
        let parent = AUDIO_MANIFEST;
        for (const part of parts.slice(0, -1)) parent = parent?.[part];
        return parts.length >= 2 && parts.slice(0, -1).includes(kind) && parent ? node : null;
    }
    if (parts.length !== 1) return null;

    const matches = [];
    const visit = (value, activeKind = null) => {
        if (!value || typeof value !== "object") return;
        for (const [name, child] of Object.entries(value)) {
            const nextKind = ["music", "sfx", "ambience"].includes(name) ? name : activeKind;
            if (name === parts[0] && child?.src && nextKind === kind) matches.push(child);
            else if (child && typeof child === "object") visit(child, nextKind);
        }
    };
    visit(AUDIO_MANIFEST);
    return matches.length === 1 ? matches[0] : null;
}

async function loadBuffer(url) {
    if (buffers.has(url)) return buffers.get(url);
    if (pendingLoads.has(url)) return pendingLoads.get(url);
    const contextAtStart = audioContext;
    const task = (async () => {
        const response = await fetch(url);
        if (!response.ok) throw new Error("Audio asset request failed (" + response.status + "): " + url);
        const data = await response.arrayBuffer();
        const decoded = await contextAtStart.decodeAudioData(data);
        if (audioContext === contextAtStart && initialized) buffers.set(url, decoded);
        return decoded;
    })();
    pendingLoads.set(url, task);
    try {
        return await task;
    } finally {
        if (pendingLoads.get(url) === task) pendingLoads.delete(url);
    }
}

function fadeOutPlayback(playback, duration, now = audioContext?.currentTime || 0) {
    if (!playback || !audioContext) return false;
    const fadeSeconds = Math.max(0, Number(duration) || 0);
    try {
        if (typeof playback.gain.gain.cancelAndHoldAtTime === "function") {
            playback.gain.gain.cancelAndHoldAtTime(now);
        } else {
            playback.gain.gain.cancelScheduledValues(now);
            playback.gain.gain.setValueAtTime(playback.gain.gain.value, now);
        }
        if (fadeSeconds === 0) {
            playback.source.stop();
            playback.source.disconnect();
            playback.gain.disconnect();
        } else {
            playback.gain.gain.linearRampToValueAtTime(0, now + fadeSeconds);
            playback.source.stop(now + fadeSeconds + 0.02);
            playback.source.onended = () => {
                try { playback.source.disconnect(); playback.gain.disconnect(); } catch {}
            };
        }
    } catch {}
    return true;
}

function stopPlayback(slot, options = {}) {
    const playback = slot === "music" ? musicPlayback : ambiencePlayback;
    if (!playback || !audioContext) return false;
    if (slot === "music") musicPlayback = null;
    else ambiencePlayback = null;

    const duration = options.fadeSeconds ?? playback.profile?.fadeOutSeconds ?? 0.4;
    return fadeOutPlayback(playback, duration);
}

async function startLoop(kind, key, options = {}) {
    if (!initialized || !audioContext || audioContext.state !== "running") return false;
    const entry = resolveCue(kind, key);
    if (!entry?.src) return false;
    const profile = kind === "ambience" && entry.profile && typeof entry.profile === "object" ? entry.profile : {};
    try {
        const buffer = await loadBuffer(entry.src);
        if (!initialized || audioContext.state !== "running") return false;
        const slot = kind === "music" ? "music" : "ambience";
        const currentPlayback = slot === "music" ? musicPlayback : ambiencePlayback;
        if (currentPlayback?.key === key) return true;

        const source = audioContext.createBufferSource();
        const gain = audioContext.createGain();
        source.buffer = buffer;
        source.loop = entry.loop !== false;
        const now = audioContext.currentTime;
        const fadeInSeconds = Math.max(0, Number(
            options.fadeInSeconds ?? options.fadeSeconds ?? profile.fadeInSeconds ?? 0.8
        ) || 0);
        const fadeOutSeconds = Math.max(0, Number(
            options.fadeOutSeconds ?? options.crossfadeSeconds ?? profile.fadeOutSeconds ??
            currentPlayback?.profile?.fadeOutSeconds ?? fadeInSeconds
        ) || 0);
        const targetVolume = clamp(options.volume ?? profile.volume, 1);

        gain.gain.setValueAtTime(fadeInSeconds === 0 ? targetVolume : 0, now);
        source.connect(gain);
        const categoryGain = String(key).toLowerCase().startsWith("battle.")
            ? battleGain
            : worldGain;
        gain.connect(categoryGain);
        source.start(now);

        const playback = { source, gain, key, url: entry.src, profile };
        if (slot === "music") musicPlayback = playback;
        else ambiencePlayback = playback;

        // Start the incoming cue and retire the outgoing cue on the same
        // AudioContext clock so area changes are true crossfades, not gaps.
        if (currentPlayback) fadeOutPlayback(currentPlayback, fadeOutSeconds, now);
        if (fadeInSeconds > 0) {
            gain.gain.linearRampToValueAtTime(targetVolume, now + fadeInSeconds);
        }

        source.onended = () => {
            const current = slot === "music" ? musicPlayback : ambiencePlayback;
            if (current === playback) {
                if (slot === "music") musicPlayback = null;
                else ambiencePlayback = null;
            }
            try { source.disconnect(); gain.disconnect(); } catch {}
        };
        return true;
    } catch (error) {
        console.warn("[XANADU] " + kind + ' cue "' + key + '" could not be played.', error);
        return false;
    }
}

export function playMusic(key, options = {}) { return startLoop("music", key, options); }
export function stopMusic(options = {}) { return stopPlayback("music", options); }
export function playAmbience(key, options = {}) { return startLoop("ambience", key, options); }
export function stopAmbience(options = {}) { return stopPlayback("ambience", options); }

export async function playSFX(key, options = {}) {
    if (!initialized || !audioContext || audioContext.state !== "running") return false;

    const entry = resolveCue("sfx", key);
    if (entry?.src) {
        try {
            const buffer = await loadBuffer(entry.src);
            if (!initialized || audioContext.state !== "running") return false;
            const source = audioContext.createBufferSource();
            const gain = audioContext.createGain();
            source.buffer = buffer;
            const rate = Number(options.playbackRate ?? 1);
            source.playbackRate.value = Number.isFinite(rate) ? Math.max(0.5, Math.min(2, rate)) : 1;
            gain.gain.value = clamp(options.volume, 1) * volumes.sfx;
            source.connect(gain);
            const categoryGain = String(key).toLowerCase().startsWith("battle.")
                ? battleGain
                : worldGain;
            gain.connect(categoryGain);
            source.onended = () => {
                try { source.disconnect(); gain.disconnect(); } catch {}
            };
            source.start();
            return true;
        } catch (error) {
            console.warn('[XANADU] Sampled SFX cue "' + key + '" failed; trying procedural fallback.', error);
        }
    }

    // A committed sample always takes precedence. Procedural synthesis is used
    // only when no sample is registered or the registered sample cannot load.
    const categoryGain = String(key).toLowerCase().startsWith("battle.")
        ? battleGain
        : worldGain;
    return playProceduralSFX(audioContext, categoryGain, key, {
        ...options,
        volume: clamp(options.volume, 1) * volumes.sfx
    });
}

export function setVolume(bus, value) {
    if (!Object.prototype.hasOwnProperty.call(volumes, bus)) return false;
    volumes[bus] = clamp(value, volumes[bus]);
    applyVolumes();
    return true;
}

export function setMuted(value) {
    muted = Boolean(value);
    applyVolumes();
    return true;
}

export function getStatus() {
    return Object.freeze({
        available: Boolean(getAudioContextConstructor()),
        initialized,
        state: audioContext?.state || "uninitialized",
        muted,
        musicKey: musicPlayback?.key || null,
        ambienceKey: ambiencePlayback?.key || null,
        volumes: Object.freeze({ ...volumes }),
        loadedBufferCount: buffers.size,
        pendingLoadCount: pendingLoads.size
    });
}

export function shutdown() {
    try { stopMusic({ fadeSeconds: 0 }); } catch {}
    try { stopAmbience({ fadeSeconds: 0 }); } catch {}
    const context = audioContext;
    audioContext = null;
    masterGain = null;
    battleGain = null;
    worldGain = null;
    musicPlayback = null;
    ambiencePlayback = null;
    buffers.clear();
    pendingLoads.clear();
    initialized = false;
    if (context && context.state !== "closed") context.close().catch(() => {});
}

export const AUDIO_AUTHORITY = Object.freeze({
    id: "audio",
    name: "Audio Authority",
    version: "0.4.1",
    initializeFromGesture,
    playMusic,
    stopMusic,
    playAmbience,
    stopAmbience,
    playSFX,
    setVolume,
    setMuted,
    getStatus,
    shutdown
});

export default AUDIO_AUTHORITY;
