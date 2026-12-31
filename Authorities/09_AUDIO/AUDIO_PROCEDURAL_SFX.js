"use strict";

/*
 * XANADU PROCEDURAL SFX PROVIDER
 *
 * Small, deterministic Web Audio effects used when a sampled cue is absent
 * or cannot be loaded. This provider does not own the AudioContext or buses.
 * All effects are short one-shots and must remain presentation-only.
 */

function clamp(value, fallback = 1) {
    const number = Number(value);
    return Number.isFinite(number) ? Math.max(0, Math.min(1, number)) : fallback;
}

function makeEnvelope(context, gain, start, peak, attack, duration, release = 0.04) {
    const end = start + Math.max(0.025, duration);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(Math.max(0.0001, peak), start + Math.max(0.002, attack));
    gain.gain.setValueAtTime(Math.max(0.0001, peak), Math.max(start + attack, end - release));
    gain.gain.exponentialRampToValueAtTime(0.0001, end);
    return end;
}

function tone(context, destination, {
    frequency = 440,
    endFrequency = frequency,
    type = "sine",
    duration = 0.09,
    volume = 0.12,
    delay = 0
} = {}) {
    const start = context.currentTime + delay;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(Math.max(20, frequency), start);
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, endFrequency), start + duration);
    makeEnvelope(context, gain, start, volume, 0.006, duration, Math.min(0.045, duration * 0.35));
    oscillator.connect(gain);
    gain.connect(destination);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.01);
    oscillator.onended = () => {
        try { oscillator.disconnect(); gain.disconnect(); } catch {}
    };
}

function noise(context, destination, {
    duration = 0.08,
    volume = 0.12,
    frequency = 900,
    type = "lowpass",
    delay = 0
} = {}) {
    const sampleRate = context.sampleRate || 44100;
    const length = Math.max(1, Math.ceil(sampleRate * duration));
    const buffer = context.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;

    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const gain = context.createGain();
    const start = context.currentTime + delay;
    source.buffer = buffer;
    filter.type = type;
    filter.frequency.setValueAtTime(Math.max(40, frequency), start);
    makeEnvelope(context, gain, start, volume, 0.003, duration, Math.min(0.05, duration * 0.45));
    source.connect(filter);
    filter.connect(gain);
    gain.connect(destination);
    source.start(start);
    source.stop(start + duration + 0.01);
    source.onended = () => {
        try { source.disconnect(); filter.disconnect(); gain.disconnect(); } catch {}
    };
}

const CUES = Object.freeze({
    "frontEnd.sfx.ui.menu.navigate": (context, bus, volume) => {
        tone(context, bus, { frequency: 620, endFrequency: 760, duration: 0.045, volume: 0.075 * volume });
    },
    "frontEnd.sfx.ui.menu.select": (context, bus, volume) => {
        tone(context, bus, { frequency: 720, endFrequency: 940, type: "triangle", duration: 0.065, volume: 0.09 * volume });
    },
    "frontEnd.sfx.ui.menu.confirm": (context, bus, volume) => {
        tone(context, bus, { frequency: 520, endFrequency: 1040, duration: 0.12, volume: 0.1 * volume });
        tone(context, bus, { frequency: 780, endFrequency: 1170, duration: 0.09, volume: 0.045 * volume, delay: 0.035 });
    },
    "frontEnd.sfx.ui.menu.back": (context, bus, volume) => {
        tone(context, bus, { frequency: 520, endFrequency: 310, type: "triangle", duration: 0.09, volume: 0.085 * volume });
    },
    "frontEnd.sfx.ui.menu.disabled": (context, bus, volume) => {
        tone(context, bus, { frequency: 190, endFrequency: 145, type: "square", duration: 0.055, volume: 0.035 * volume });
    },
    "player.sfx.movement.footsteps.generic": (context, bus, volume) => {
        noise(context, bus, { duration: 0.075, volume: 0.19 * volume, frequency: 520, type: "lowpass" });
        tone(context, bus, { frequency: 105, endFrequency: 58, type: "sine", duration: 0.085, volume: 0.12 * volume });
    },
    "player.sfx.combat.attacks.generic": (context, bus, volume) => {
        noise(context, bus, { duration: 0.11, volume: 0.16 * volume, frequency: 1500, type: "lowpass" });
        tone(context, bus, { frequency: 240, endFrequency: 75, type: "sawtooth", duration: 0.095, volume: 0.055 * volume });
    },
    "player.sfx.combat.status.burn": (context, bus, volume) => {
        noise(context, bus, { duration: 0.19, volume: 0.13 * volume, frequency: 2100, type: "bandpass" });
        tone(context, bus, { frequency: 180, endFrequency: 330, type: "sine", duration: 0.16, volume: 0.055 * volume });
    },
    "player.sfx.combat.abilities.generic": (context, bus, volume) => {
        tone(context, bus, { frequency: 180, endFrequency: 880, type: "sawtooth", duration: 0.18, volume: 0.055 * volume });
        noise(context, bus, { duration: 0.12, volume: 0.045 * volume, frequency: 2600, type: "highpass", delay: 0.035 });
    },
    "player.sfx.combat.reactions.hurt": (context, bus, volume) => {
        noise(context, bus, { duration: 0.12, volume: 0.1 * volume, frequency: 420, type: "lowpass" });
        tone(context, bus, { frequency: 150, endFrequency: 82, duration: 0.11, volume: 0.07 * volume });
    },
    "map.sfx.interactions.door.open": (context, bus, volume) => {
        noise(context, bus, { duration: 0.34, volume: 0.13 * volume, frequency: 680, type: "bandpass" });
        tone(context, bus, { frequency: 118, endFrequency: 62, type: "sawtooth", duration: 0.31, volume: 0.055 * volume });
        tone(context, bus, { frequency: 720, endFrequency: 310, type: "triangle", duration: 0.22, volume: 0.025 * volume, delay: 0.045 });
    },
    "map.sfx.interactions.door.unlock": (context, bus, volume) => {
        tone(context, bus, { frequency: 1180, endFrequency: 840, type: "triangle", duration: 0.075, volume: 0.07 * volume });
        tone(context, bus, { frequency: 690, endFrequency: 520, type: "sine", duration: 0.09, volume: 0.06 * volume, delay: 0.055 });
    },
    "map.sfx.interactions.door.damage": (context, bus, volume) => {
        noise(context, bus, { duration: 0.18, volume: 0.2 * volume, frequency: 1250, type: "highpass" });
        tone(context, bus, { frequency: 190, endFrequency: 48, type: "sawtooth", duration: 0.16, volume: 0.1 * volume });
    },
    "map.sfx.interactions.chest.open": (context, bus, volume) => {
        noise(context, bus, { duration: 0.2, volume: 0.12 * volume, frequency: 920, type: "bandpass" });
        tone(context, bus, { frequency: 260, endFrequency: 145, type: "triangle", duration: 0.22, volume: 0.055 * volume });
        tone(context, bus, { frequency: 980, endFrequency: 720, type: "sine", duration: 0.065, volume: 0.025 * volume, delay: 0.13 });
    },
    "map.sfx.interactions.chest.break": (context, bus, volume) => {
        noise(context, bus, { duration: 0.24, volume: 0.22 * volume, frequency: 740, type: "lowpass" });
        noise(context, bus, { duration: 0.12, volume: 0.075 * volume, frequency: 2300, type: "highpass", delay: 0.025 });
        tone(context, bus, { frequency: 135, endFrequency: 42, type: "sawtooth", duration: 0.19, volume: 0.085 * volume });
    },
    "map.sfx.interactions.structure.falseWallBreak": (context, bus, volume) => {
        noise(context, bus, { duration: 0.42, volume: 0.2 * volume, frequency: 540, type: "lowpass" });
        noise(context, bus, { duration: 0.25, volume: 0.09 * volume, frequency: 1800, type: "highpass", delay: 0.06 });
        tone(context, bus, { frequency: 92, endFrequency: 34, type: "sawtooth", duration: 0.3, volume: 0.085 * volume });
    },
    "map.sfx.interactions.candle.extinguish": (context, bus, volume) => {
        noise(context, bus, { duration: 0.16, volume: 0.07 * volume, frequency: 1850, type: "highpass" });
        tone(context, bus, { frequency: 520, endFrequency: 180, type: "sine", duration: 0.14, volume: 0.035 * volume });
    }
});

export function hasProceduralSFX(key) {
    return typeof key === "string" && Object.prototype.hasOwnProperty.call(CUES, key);
}

export function playProceduralSFX(context, destination, key, options = {}) {
    if (!context || context.state !== "running" || !destination || !hasProceduralSFX(key)) return false;
    try {
        const volume = clamp(options.volume, 1);
        CUES[key](context, destination, volume);
        return true;
    } catch (error) {
        console.warn('[XANADU] Procedural SFX cue "' + key + '" failed.', error);
        return false;
    }
}

export const PROCEDURAL_SFX_CUES = Object.freeze(Object.keys(CUES));

export default Object.freeze({ hasProceduralSFX, playProceduralSFX, PROCEDURAL_SFX_CUES });
