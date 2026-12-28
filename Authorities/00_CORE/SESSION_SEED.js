"use strict";

/*
 * XANADU — SESSION SEED
 * Version: 1.0.0
 *
 * Owns the canonical stable identifier for the active Gameplay session.
 * The seed is persisted in localStorage so a browser reload reuses the
 * same identity. Explicit fresh-session initialization plants a new seed.
 */

const STORAGE_KEY = "xanadu.session.seed.v1";

function createSeed() {
    if (globalThis.crypto?.randomUUID) {
        return "xanadu-" + globalThis.crypto.randomUUID();
    }

    if (globalThis.crypto?.getRandomValues) {
        const bytes = new Uint8Array(16);
        globalThis.crypto.getRandomValues(bytes);
        return "xanadu-" + Array.from(bytes, value =>
            value.toString(16).padStart(2, "0")
        ).join("");
    }

    throw new Error("[XANADU] Secure random generation is unavailable; cannot create a canonical session seed.");
}

function readStoredSeed() {
    try {
        const value = globalThis.localStorage?.getItem(STORAGE_KEY);
        return typeof value === "string" && value.trim() ? value : null;
    } catch (error) {
        throw new Error("[XANADU] Session seed storage is unavailable: " + error.message);
    }
}

function writeStoredSeed(seed) {
    try {
        if (!globalThis.localStorage) {
            throw new Error("localStorage is unavailable.");
        }
        globalThis.localStorage.setItem(STORAGE_KEY, seed);
        const verified = globalThis.localStorage.getItem(STORAGE_KEY);
        if (verified !== seed) {
            throw new Error("The stored session seed could not be verified.");
        }
        return seed;
    } catch (error) {
        throw new Error("[XANADU] Could not persist canonical session seed: " + error.message);
    }
}

function ensureSessionSeed() {
    const existing = readStoredSeed();
    return existing || writeStoredSeed(createSeed());
}

function plantSessionSeed() {
    return writeStoredSeed(createSeed());
}

function getSessionSeed() {
    return readStoredSeed();
}

export {
    ensureSessionSeed,
    plantSessionSeed,
    getSessionSeed
};

export default Object.freeze({
    ensureSessionSeed,
    plantSessionSeed,
    getSessionSeed
});
