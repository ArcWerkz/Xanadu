"use strict";

/*
 * XANADU AUDIO AUTHORITY
 * Initial foundation: browser audio lifecycle, music playback and one-shot SFX.
 *
 * Audio is optional. Callers must not await audio for gameplay progression.
 * Browser audio must be unlocked from a user gesture.
 */

import { AUDIO_MANIFEST } from "./AUDIO_MANIFEST.js";

const DEFAULT_VOLUME = Object.freeze({ master: 1, music: 0.7, sfx: 0.8 });

let audioContext = null;
let masterGain = null;
let musicGain = null;
let sfxGain = null;
let musicSource = null;
let musicBuffer = null;
let musicKey = null;
let initialized = false;

const buffers = new Map();
const pendingLoads = new Map();
const volumes = { ...DEFAULT_VOLUME };

function getAudioContextConstructor() {
    if (typeof window === "undefined") return null;
    return window.AudioContext || window.webkitAudioContext || null;
}

function applyVolumes() {
    if (!initialized) return;
    const now = audioContext.currentTime;
    masterGain.gain.setTargetAtTime(volumes.master, now, 0.025);
    musicGain.gain.setTargetAtTime(volumes.music, now, 0.025);
    sfxGain.gain.setTargetAtTime(volumes.sfx, now, 0.025);
}

export async function initializeFromGesture() {
    if (initialized) {
        if (audioContext.state === "suspended") await audioContext.resume();
        return getStatus();
    }

    const AudioContextConstructor = getAudioContextConstructor();
    if (!AudioContextConstructor) {
        return { available: false, initialized: false, reason: "Web Audio API unavailable." };
    }

    try {
        audioContext = new AudioContextConstructor();
        masterGain = audioContext.createGain();
        musicGain = audioContext.createGain();
        sfxGain = audioContext.createGain();

        musicGain.connect(masterGain);
        sfxGain.connect(masterGain);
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
    const parts = String(key || "").split(".").filter(Boolean);
    if (!parts.length) return null;

    // Explicit dotted paths address an exact gameplay area/category/cue.
    let node = AUDIO_MANIFEST;
    for (const part of parts) {
        node = node?.[part];
        if (!node) break;
    }
    if (node?.src) return node;

    // A bare cue key is accepted when it is unique across the manifest.
    const matches = [];
    const visit = value => {
        if (!value || typeof value !== "object") return;
        for (const [name, child] of Object.entries(value)) {
            if (name === parts[0] && child?.src) matches.push(child);
            else if (child && typeof child === "object") visit(child);
        }
    };
    visit(AUDIO_MANIFEST);
    return matches.length === 1 ? matches[0] : null;
}

async function loadBuffer(key, url) {
    if (buffers.has(key)) return buffers.get(key);
    if (pendingLoads.has(key)) return pendingLoads.get(key);

    const task = (async () => {
        const response = await fetch(url);
        if (!response.ok) throw new Error(`Audio asset request failed (${response.status}): ${url}`);
        const data = await response.arrayBuffer();
        const decoded = await audioContext.decodeAudioData(data);
        buffers.set(key, decoded);
        return decoded;
    })();

    pendingLoads.set(key, task);
    try {
        return await task;
    } finally {
        pendingLoads.delete(key);
    }
}

export async function playMusic(key, { loop = true, fadeSeconds = 0.8 } = {}) {
    if (!initialized || !audioContext || audioContext.state !== "running") return false;
    const entry = resolveCue("music", key);
    if (!entry?.src) return false;

    try {
        const buffer = await loadBuffer(`music:${key}`, entry.src);
        if (!initialized || audioContext.state !== "running") return false;

        stopMusic({ fadeSeconds: 0 });
        const source = audioContext.createBufferSource();
        const gain = audioContext.createGain();
        source.buffer = buffer;
        source.loop = Boolean(loop);
        gain.gain.setValueAtTime(0, audioContext.currentTime);
        source.connect(gain);
        gain.connect(musicGain);
        source.start();

        gain.gain.setTargetAtTime(1, audioContext.currentTime, Math.max(0.01, fadeSeconds / 3));
        musicSource = source;
        musicBuffer = buffer;
        musicKey = key;
        source.onended = () => {
            if (musicSource === source) {
                musicSource = null;
                musicBuffer = null;
                musicKey = null;
            }
        };
        return true;
    } catch (error) {
        console.warn(`[XANADU] Music cue "${key}" could not be played.`, error);
        return false;
    }
}

export function stopMusic({ fadeSeconds = 0.5 } = {}) {
    if (!musicSource || !audioContext) return false;
    const source = musicSource;
    const now = audioContext.currentTime;
    const duration = Math.max(0, Number(fadeSeconds) || 0);

    try {
        if (duration === 0) {
            source.stop();
        } else {
            const fade = audioContext.createGain();
            source.disconnect();
            source.connect(fade);
            fade.connect(musicGain);
            fade.gain.setValueAtTime(1, now);
            fade.gain.setTargetAtTime(0, now, duration / 3);
            source.stop(now + duration);
        }
    } catch {}
    musicSource = null;
    musicBuffer = null;
    musicKey = null;
    return true;
}

export async function playSFX(key, { playbackRate = 1, volume = 1 } = {}) {
    if (!initialized || !audioContext || audioContext.state !== "running") return false;
    const entry = resolveCue("sfx", key);
    if (!entry?.src) return false;

    try {
        const buffer = await loadBuffer(`sfx:${key}`, entry.src);
        if (!initialized || audioContext.state !== "running") return false;
        const source = audioContext.createBufferSource();
        const gain = audioContext.createGain();
        source.buffer = buffer;
        source.playbackRate.value = Math.max(0.5, Math.min(2, Number(playbackRate) || 1));
        gain.gain.value = Math.max(0, Math.min(1, Number(volume) || 0));
        source.connect(gain);
        gain.connect(sfxGain);
        source.start();
        source.onended = () => {
            try { source.disconnect(); gain.disconnect(); } catch {}
        };
        return true;
    } catch (error) {
        console.warn(`[XANADU] SFX cue "${key}" could not be played.`, error);
        return false;
    }
}

export function setVolume(bus, value) {
    if (!(bus in volumes)) return false;
    volumes[bus] = Math.max(0, Math.min(1, Number(value) || 0));
    applyVolumes();
    return true;
}

export function getStatus() {
    return Object.freeze({
        available: Boolean(getAudioContextConstructor()),
        initialized,
        state: audioContext?.state || "uninitialized",
        musicKey,
        volumes: Object.freeze({ ...volumes }),
        loadedBufferCount: buffers.size
    });
}

export function shutdown() {
    try { stopMusic({ fadeSeconds: 0 }); } catch {}
    const context = audioContext;
    audioContext = null;
    masterGain = null;
    musicGain = null;
    sfxGain = null;
    musicSource = null;
    musicBuffer = null;
    musicKey = null;
    buffers.clear();
    pendingLoads.clear();
    initialized = false;
    if (context && context.state !== "closed") context.close().catch(() => {});
}

export const AUDIO_AUTHORITY = Object.freeze({
    id: "audio",
    name: "Audio Authority",
    version: "0.1.0",
    initializeFromGesture,
    playMusic,
    stopMusic,
    playSFX,
    setVolume,
    getStatus,
    shutdown
});

export default AUDIO_AUTHORITY;
