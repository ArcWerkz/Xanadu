
/**
 * XANADU
 * CORE AUTHORITY — BOOTSTRAP
 *
 * File:
 * AUTHORITIES/00_CORE/BOOTSTRAP.js
 *
 * Responsibilities:
 * - Runtime initialization
 * - Authority registration
 * - Dependency resolution
 * - Shared configuration
 * - Asset registration
 * - Runtime lifecycle
 *
 * Shell communication:
 * window.XANADU_BOOT
 *
 * Runtime API:
 * window.XANADU_RUNTIME
 */

const XANADU_RUNTIME = (() => {
    "use strict";

    // --------------------------------------------------
    // RUNTIME STATE
    // --------------------------------------------------

    const state = {
        status: "loading",
        progress: 0,
        message: "Initializing core authority",
        error: null,
        startedAt: null,
        completedAt: null
    };

    const authorities = new Map();
    const dependencies = new Map();
    const configuration = new Map();
    const assets = new Map();

    const initialized = new Set();
    const started = new Set();

    let mounts = null;
    let prepared = false;
    let initializing = false;
    let running = false;

    // --------------------------------------------------
    // SHELL COMMUNICATION
    // --------------------------------------------------

    function shell() {
        return window.XANADU_BOOT ?? null;
    }

    function setStatus(message) {
        state.message = message;
        shell()?.setStatus(message);
    }

    function setProgress(value) {
        state.progress = Math.max(
            0,
            Math.min(100, Number(value) || 0)
        );

        shell()?.setProgress(state.progress);
    }

    function fail(error) {
        const normalized = error instanceof Error
            ? error
            : new Error(String(error));

        state.status = "failed";
        state.error = normalized.message;
        state.message = normalized.message;

        shell()?.fail(normalized);

        console.error("[XANADU RUNTIME]", normalized);

        return normalized;
    }

    // --------------------------------------------------
    // MOUNT REGISTRY
    // --------------------------------------------------

    function resolveMounts() {
        const selectors = {
            world: "#world-canvas",
            interface: "#interface-root",
            overlay: "#system-overlay-root"
        };

        const resolved = {};

        for (const [name, selector] of Object.entries(selectors)) {
            const element = document.querySelector(selector);

            if (!element) {
                throw new Error(
                    `Required mount point missing: ${selector}`
                );
            }

            resolved[name] = element;
        }

        mounts = Object.freeze(resolved);

        return mounts;
    }

    // --------------------------------------------------
    // AUTHORITY REGISTRATION
    // --------------------------------------------------

    function registerAuthority(name, authority, options = {}) {
        if (running || initializing) {
            throw new Error(
                "Cannot register authorities during runtime execution."
            );
        }

        if (typeof name !== "string" || !name.trim()) {
            throw new TypeError("Invalid authority name.");
        }

        if (authorities.has(name)) {
            throw new Error(
                `Authority already registered: ${name}`
            );
        }

        if (!authority || typeof authority !== "object") {
            throw new TypeError(
                `Invalid authority: ${name}`
            );
        }

        const requires = options.requires ?? [];

        if (!Array.isArray(requires)) {
            throw new TypeError(
                `Dependencies must be an array: ${name}`
            );
        }

        authorities.set(name, authority);
        dependencies.set(name, [...requires]);

        return authority;
    }

    function getAuthority(name) {
        return authorities.get(name) ?? null;
    }

    function getAuthorityNames() {
        return [...authorities.keys()];
    }

    // --------------------------------------------------
    // DEPENDENCY RESOLUTION
    // --------------------------------------------------

    function resolveDependencies() {
        const order = [];
        const visiting = new Set();
        const visited = new Set();

        function visit(name) {
            if (visited.has(name)) return;

            if (visiting.has(name)) {
                throw new Error(
                    `Circular dependency detected: ${name}`
                );
            }

            if (!authorities.has(name)) {
                throw new Error(
                    `Missing authority dependency: ${name}`
                );
            }

            visiting.add(name);

            for (const dependency of dependencies.get(name)) {
                visit(dependency);
            }

            visiting.delete(name);
            visited.add(name);

            order.push(name);
        }

        for (const name of authorities.keys()) {
            visit(name);
        }

        return order;
    }

    // --------------------------------------------------
    // CONFIGURATION REGISTRY
    // --------------------------------------------------

    function registerConfig(name, value) {
        if (configuration.has(name)) {
            throw new Error(
                `Configuration already registered: ${name}`
            );
        }

        configuration.set(name, value);

        return value;
    }

    function getConfig(name) {
        return configuration.get(name);
    }

    // --------------------------------------------------
    // ASSET REGISTRY
    // --------------------------------------------------

    function registerAsset(name, asset) {
        if (assets.has(name)) {
            throw new Error(
                `Asset already registered: ${name}`
            );
        }

        assets.set(name, asset);

        return asset;
    }

    function getAsset(name) {
        return assets.get(name) ?? null;
    }

    // --------------------------------------------------
    // SHARED AUTHORITY CONTEXT
    // --------------------------------------------------

    function getContext() {
        return {
            runtime: API,
            mounts,
            configuration,
            assets,
            getConfig,
            getAsset,
            getAuthority
        };
    }

    // --------------------------------------------------
    // CORE PREPARATION
    // --------------------------------------------------

    function prepare() {
        if (prepared) return true;

        try {
            setStatus("Preparing runtime mounts");
            setProgress(5);

            resolveMounts();

            prepared = true;

            state.status = "prepared";
            state.message = "Core authority prepared";

            setProgress(10);

            return true;

        } catch (error) {
            fail(error);
            throw error;
        }
    }

    // --------------------------------------------------
    // AUTHORITY INITIALIZATION
    // --------------------------------------------------

    async function initialize() {
        if (running) {
            throw new Error("Runtime is already running.");
        }

        if (initializing) {
            throw new Error(
                "Runtime initialization is already underway."
            );
        }

        initializing = true;

        try {
            prepare();

            const order = resolveDependencies();
            const context = getContext();

            const pending = order.filter(
                name => !initialized.has(name)
            );

            const total = Math.max(pending.length, 1);

            for (let i = 0; i < pending.length; i++) {
                const name = pending[i];
                const authority = authorities.get(name);

                setStatus(`Initializing: ${name}`);

                if (typeof authority.initialize === "function") {
                    await authority.initialize(context);
                }

                initialized.add(name);

                setProgress(
                    10 + ((i + 1) / total) * 70
                );
            }

            state.status = "initialized";
            state.message = "Authorities initialized";

            return true;

        } catch (error) {
            fail(error);
            throw error;

        } finally {
            initializing = false;
        }
    }

    // --------------------------------------------------
    // RUNTIME START
    // --------------------------------------------------

    async function start() {
        if (running) {
            throw new Error("Runtime already running.");
        }

        try {
            await initialize();

            const order = resolveDependencies();
            const context = getContext();

            state.startedAt = Date.now();

            const total = Math.max(order.length, 1);

            for (let i = 0; i < order.length; i++) {
                const name = order[i];

                if (started.has(name)) continue;

                const authority = authorities.get(name);

                setStatus(`Starting: ${name}`);

                if (typeof authority.start === "function") {
                    await authority.start(context);
                }

                started.add(name);

                setProgress(
                    80 + ((i + 1) / total) * 20
                );
            }

            running = true;

            state.status = "running";
            state.message = "Xanadu runtime operational";
            state.completedAt = Date.now();

            shell()?.complete();

            return true;

        } catch (error) {
            await shutdown();
            fail(error);
            throw error;
        }
    }

    // --------------------------------------------------
    // RUNTIME SHUTDOWN
    // --------------------------------------------------

    async function shutdown() {
        setStatus("Shutting down runtime");

        const context = getContext();
        const order = [...started].reverse();

        for (const name of order) {
            const authority = authorities.get(name);

            try {
                if (typeof authority.shutdown === "function") {
                    await authority.shutdown(context);
                }
            } catch (error) {
                console.error(
                    `[XANADU] Shutdown failed: ${name}`,
                    error
                );
            }
        }

        started.clear();
        initialized.clear();

        running = false;
        initializing = false;

        state.status = "stopped";
        state.progress = 0;
        state.message = "Runtime stopped";

        return true;
    }

    // --------------------------------------------------
    // STATE ACCESS
    // --------------------------------------------------

    function getState() {
        return {
            ...state,
            error: state.error,
            running,
            prepared,
            authorities: getAuthorityNames(),
            initialized: [...initialized],
            started: [...started]
        };
    }

    // --------------------------------------------------
    // PUBLIC API
    // --------------------------------------------------

    const API = Object.freeze({
        prepare,
        initialize,
        start,
        shutdown,

        registerAuthority,
        getAuthority,
        getAuthorityNames,
        resolveDependencies,

        registerConfig,
        getConfig,

        registerAsset,
        getAsset,

        getState,

        get mounts() {
            return mounts;
        },

        get running() {
            return running;
        }
    });

    return API;

})();

// --------------------------------------------------
// GLOBAL RUNTIME REGISTRATION
// --------------------------------------------------

if (window.XANADU_RUNTIME) {
    throw new Error(
        "[XANADU] Runtime authority already exists."
    );
}

window.XANADU_RUNTIME = XANADU_RUNTIME;

// --------------------------------------------------
// INITIAL CORE PREPARATION
// --------------------------------------------------

try {
    XANADU_RUNTIME.prepare();

    window.XANADU_BOOT?.setStatus(
        "CORE AUTHORITY READY"
    );

    window.XANADU_BOOT?.setProgress(10);

    console.info(
        "[XANADU] Core authority loaded.",
        XANADU_RUNTIME.getState()
    );

} catch (error) {
    window.XANADU_BOOT?.fail(error);
    throw error;
}

export default XANADU_RUNTIME;
