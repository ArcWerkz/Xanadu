
"use strict";

const SESSION_CACHE_VERSION = "1.0.0";

function createSessionCache() {
    const state = {
        active: true,
        entries: new Map(),
        objectUrls: new Set()
    };

    function assertActive() {
        if (!state.active) {
            throw new Error(
                "[XANADU] Material session cache is no longer active."
            );
        }
    }

    function register(key, value, options = {}) {
        assertActive();

        if (typeof key !== "string" || !key.trim()) {
            throw new TypeError(
                "[XANADU] Session cache requires a nonempty key."
            );
        }

        if (value == null) {
            throw new TypeError(
                `[XANADU] Cannot cache an empty value: ${key}.`
            );
        }

        const existing = state.entries.get(key);

        if (existing && existing.value !== value) {
            disposeValue(existing.value);
        }

        state.entries.set(key, {
            value,
            type: options.type || "resource",
            owned: options.owned !== false,
            metadata: options.metadata || null
        });

        return value;
    }

    function get(key) {
        assertActive();
        return state.entries.get(key)?.value ?? null;
    }

    function getEntry(key) {
        assertActive();

        const entry = state.entries.get(key);

        if (!entry) return null;

        return Object.freeze({
            key,
            type: entry.type,
            owned: entry.owned,
            metadata: entry.metadata,
            value: entry.value
        });
    }

    function has(key) {
        assertActive();
        return state.entries.has(key);
    }

    function remove(key) {
        assertActive();

        const entry = state.entries.get(key);

        if (!entry) return false;

        if (entry.owned) {
            disposeValue(entry.value);
        }

        state.entries.delete(key);

        return true;
    }

    function registerObjectUrl(blob, key) {
        assertActive();

        if (!(blob instanceof Blob)) {
            throw new TypeError(
                "[XANADU] Object URL registration requires a Blob."
            );
        }

        const url = URL.createObjectURL(blob);

        state.objectUrls.add(url);

        if (key) {
            register(key, url, {
                type: "object-url",
                owned: false
            });
        }

        return url;
    }

    function releaseObjectUrl(url) {
        if (!state.active || !state.objectUrls.has(url)) {
            return false;
        }

        URL.revokeObjectURL(url);
        state.objectUrls.delete(url);

        for (const [key, entry] of state.entries) {
            if (entry.value === url) {
                state.entries.delete(key);
            }
        }

        return true;
    }

    function disposeValue(value) {
        if (!value) return;

        if (value.isTexture && typeof value.dispose === "function") {
            value.dispose();
            return;
        }

        if (
            value.isMaterial &&
            typeof value.dispose === "function"
        ) {
            value.dispose();
            return;
        }

        if (
            typeof value.dispose === "function" &&
            !value.isObject3D
        ) {
            value.dispose();
        }
    }

    function clear(options = {}) {
        if (!state.active) return;

        const dispose = options.dispose !== false;

        for (const entry of state.entries.values()) {
            if (dispose && entry.owned) {
                disposeValue(entry.value);
            }
        }

        state.entries.clear();

        for (const url of state.objectUrls) {
            URL.revokeObjectURL(url);
        }

        state.objectUrls.clear();
    }

    function list() {
        assertActive();

        return Object.freeze(
            Array.from(state.entries.entries()).map(
                ([key, entry]) => Object.freeze({
                    key,
                    type: entry.type,
                    owned: entry.owned,
                    metadata: entry.metadata
                })
            )
        );
    }

    function getStatus() {
        return Object.freeze({
            version: SESSION_CACHE_VERSION,
            active: state.active,
            entries: state.entries.size,
            objectUrls: state.objectUrls.size
        });
    }

    function shutdown() {
        if (!state.active) return;

        clear();
        state.active = false;
    }

    return Object.freeze({
        register,
        get,
        getEntry,
        has,
        remove,
        registerObjectUrl,
        releaseObjectUrl,
        clear,
        list,
        getStatus,
        shutdown
    });
}

const SESSION_CACHE = Object.freeze({
    version: SESSION_CACHE_VERSION,
    create: createSessionCache
});

export {
    SESSION_CACHE_VERSION,
    createSessionCache,
    SESSION_CACHE
};

export default SESSION_CACHE;
