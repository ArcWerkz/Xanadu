
/**
 * XANADU — CORE AUTHORITY
 * File: AUTHORITIES/00_CORE/BOOTSTRAP.js
 *
 * Responsibilities:
 * - Runtime initialization
 * - Authority registration
 * - Dependency resolution
 * - Shared configuration
 * - Asset registration
 * - Runtime lifecycle management
 *
 * Entry point: index.html
 */

const XANADU_BOOT = (() => {
    "use strict";

    // --------------------------------------------------
    // RUNTIME STATE
    // --------------------------------------------------

    const runtime = {
        status: "idle",
        progress: 0,
        message: "Awaiting initialization",
        error: null,
        startedAt: null,
        completedAt: null
    };

    const authorities = new Map();
    const dependencies = new Map();
    const configuration = new Map();
    const assets = new Map();

    const lifecycle = {
        initialized: [],
        started: [],
        initializing: false,
        running: false
    };

    let mountPoints = null;

    // --------------------------------------------------
    // SHARED UTILITIES
    // --------------------------------------------------

    function setStatus(status, message = "") {
        runtime.status = status;
        runtime.message = message;
    }

    function setProgress(value, message = "") {
        const progress = Number(value);

        if (!Number.isFinite(progress)) {
            throw new TypeError("Progress must be a finite number.");
        }

        runtime.progress = Math.max(0, Math.min(100, progress));

        if (message) {
            runtime.message = message;
        }
    }

    function complete(message = "Runtime ready") {
        runtime.status = "ready";
        runtime.progress = 100;
        runtime.message = message;
        runtime.completedAt = Date.now();
    }

    function fail(error) {
        const normalized = error instanceof Error
            ? error
            : new Error(String(error));

        runtime.status = "failed";
        runtime.error = normalized;
        runtime.message = normalized.message;

        console.error("[XANADU] Runtime failure:", normalized);

        return normalized;
    }

    function getState() {
        return {
            ...runtime,
            error: runtime.error
                ? runtime.error.message
                : null
        };
    }

    function getContext() {
        return {
            boot: API,
            mounts: mountPoints,
            configuration,
            assets,
            getAsset,
            getConfig,
            getState
        };
    }

    // --------------------------------------------------
    // MOUNT POINT REGISTRY
    // --------------------------------------------------

    function resolveMountPoints() {
        const required = {
            world: "#world-canvas",
            interface: "#interface-root",
            overlay: "#system-overlay-root"
        };

        const resolved = {};

        for (const [name, selector] of Object.entries(required)) {
            const element = document.querySelector(selector);

            if (!element) {
                throw new Error(
                    `Missing required mount point: ${selector}`
                );
            }

            resolved[name] = element;
        }

        mountPoints = Object.freeze(resolved);

        return mountPoints;
    }

    // --------------------------------------------------
    // AUTHORITY REGISTRATION
    // --------------------------------------------------

    function registerAuthority(name, authority, options = {}) {
        if (lifecycle.initializing || lifecycle.running) {
            throw new Error(
                "Cannot register authorities after initialization begins."
            );
        }

        if (!name || typeof name !== "string") {
            throw new TypeError("Authority requires a valid name.");
        }

        if (authorities.has(name)) {
            throw new Error(
                `Authority already registered: ${name}`
            );
        }

        if (!authority || typeof authority !== "object") {
            throw new TypeError(
                `Invalid authority definition: ${name}`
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
        const resolved = [];
        const visiting = new Set();
        const visited = new Set();

        function visit(name) {
            if (visited.has(name)) {
                return;
            }

            if (visiting.has(name)) {
                throw new Error(
                    `Circular authority dependency: ${name}`
                );
            }

            if (!authorities.has(name)) {
                throw new Error(
                    `Unregistered authority dependency: ${name}`
                );
            }

            visiting.add(name);

            for (const dependency of dependencies.get(name) ?? []) {
                visit(dependency);
            }

            visiting.delete(name);
            visited.add(name);

            resolved.push(name);
        }

        for (const name of authorities.keys()) {
            visit(name);
        }

        return resolved;
    }

    // --------------------------------------------------
    // SHARED CONFIGURATION
    // --------------------------------------------------

    function registerConfig(name, value) {
        if (!name || typeof name !== "string") {
            throw new TypeError("Configuration requires a name.");
        }

        if (configuration.has(name)) {
            throw new Error(
                `Configuration already registered: ${name}`
            );
        }

        configuration.set(name, value);

        return value;
    }

    function getConfig(name) {
        return configuration.has(name)
            ? configuration.get(name)
            : undefined;
    }

    // --------------------------------------------------
    // ASSET REGISTRY
    // --------------------------------------------------

    function registerAsset(name, asset) {
        if (!name || typeof name !== "string") {
            throw new TypeError("Asset requires a valid name.");
        }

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
    // RUNTIME INITIALIZATION
    // --------------------------------------------------

    async function initialize() {
        if (lifecycle.initializing || lifecycle.initialized.length) {
            throw new Error(
                "Runtime initialization has already begun."
            );
        }

        lifecycle.initializing = true;

        try {
            setStatus("initializing", "Resolving runtime dependencies");
            setProgress(5);

            resolveMountPoints();

            const executionOrder = resolveDependencies();
            const context = getContext();

            const total = Math.max(executionOrder.length, 1);

            for (let i = 0; i < executionOrder.length; i++) {
                const name = executionOrder[i];
                const authority = authorities.get(name);

                setStatus(
                    "initializing",
                    `Initializing authority: ${name}`
                );

                if (typeof authority.initialize === "function") {
                    await authority.initialize(context);
                }

                lifecycle.initialized.push(name);

                setProgress(
                    10 + ((i + 1) / total) * 70,
                    `Initialized: ${name}`
                );
            }

            lifecycle.initializing = false;

            setStatus("initialized", "Authorities initialized");
            setProgress(85);

            return true;

        } catch (error) {
            lifecycle.initializing = false;
            fail(error);

            throw error;
        }
    }

    // --------------------------------------------------
    // RUNTIME START
    // --------------------------------------------------

    async function start() {
        if (lifecycle.running) {
            throw new Error("Runtime is already running.");
        }

        if (lifecycle.initialized.length !== authorities.size) {
            throw new Error(
                "All authorities must initialize before runtime start."
            );
        }

        try {
            runtime.startedAt = Date.now();

            const context = getContext();
            const total = Math.max(lifecycle.initialized.length, 1);

            for (let i = 0; i < lifecycle.initialized.length; i++) {
                const name = lifecycle.initialized[i];
                const authority = authorities.get(name);

                setStatus(
                    "starting",
                    `Starting authority: ${name}`
                );

                if (typeof authority.start === "function") {
                    await authority.start(context);
                }

                lifecycle.started.push(name);

                setProgress(
                    85 + ((i + 1) / total) * 15,
                    `Started: ${name}`
                );
            }

            lifecycle.running = true;

            complete("Xanadu runtime operational");

            return true;

        } catch (error) {
            fail(error);

            await shutdown();

            throw error;
        }
    }

    // --------------------------------------------------
    // RUNTIME SHUTDOWN
    // --------------------------------------------------

    async function shutdown() {
        setStatus("stopping", "Shutting down runtime");

        const context = getContext();

        for (const name of [...lifecycle.started].reverse()) {
            const authority = authorities.get(name);

            try {
                if (typeof authority.shutdown === "function") {
                    await authority.shutdown(context);
                }
            } catch (error) {
                console.error(
                    `[XANADU] Shutdown error (${name}):`,
                    error
                );
            }
        }

        lifecycle.started.length = 0;
        lifecycle.initialized.length = 0;
        lifecycle.running = false;
        lifecycle.initializing = false;

        setStatus("stopped", "Runtime stopped");
        setProgress(0);
    }

    // --------------------------------------------------
    // PUBLIC BOOTSTRAP API
    // --------------------------------------------------

    const API = {
        get state() {
            return getState();
        },

        get mounts() {
            return mountPoints;
        },

        get running() {
            return lifecycle.running;
        },

        setStatus,
        setProgress,
        complete,
        fail,

        registerAuthority,
        getAuthority,
        getAuthorityNames,
        resolveDependencies,

        registerConfig,
        getConfig,

        registerAsset,
        getAsset,

        initialize,
        start,
        shutdown,

        getState
    };

    return API;

})();

// --------------------------------------------------
// GLOBAL ENTRY POINT
// --------------------------------------------------

if (typeof window !== "undefined") {
    if (window.XANADU_BOOT) {
        throw new Error(
            "[XANADU] Bootstrap has already been registered."
        );
    }

    window.XANADU_BOOT = XANADU_BOOT;
}

export default XANADU_BOOT;
