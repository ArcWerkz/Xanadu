
"use strict";

/* =========================================================
   XANADU
   YŌMA INSTANCE AUTHORITY

   Version: 1.1.0

   Responsibilities:
   - Obtain generated Yōma model templates.
   - Clone templates into independent instances.
   - Attach instances to the World root.
   - Apply caller-supplied transforms.
   - Track, retrieve, remove, and clear instances.
   - Preserve generator ownership of shared resources.

   Exclusions:
   - No encounter selection.
   - No spawning decisions or automatic spawning.
   - No combat, AI, or animation.
   - No player-facing generator controls.

   Resource ownership:
   - YOMA_GENERATOR owns template geometry/materials.
   - Instances share those resources through cloning.
   - This authority removes instances but does not dispose
     shared template resources.
   ========================================================= */

import {
    getYomaModelTemplate,
    getYomaGeneratorStatus
} from "./YOMA_GENERATOR.js";

const AUTHORITY_ID = "YOMA_INSTANCE";
const AUTHORITY_VERSION = "1.1.0";

const state = {
    status: "uninitialized",
    error: null,
    worldAuthority: null,
    worldRoot: null,
    instances: new Map(),
    nextInstanceNumber: 1
};

/* =========================================================
   VALIDATION
   ========================================================= */

function requireReady() {
    if (
        state.status !== "initialized" &&
        state.status !== "started"
    ) {
        throw new Error(
            `[XANADU] ${AUTHORITY_ID} is not ready. Current status: ${state.status}`
        );
    }
}

function validateObject3D(value, name) {
    if (
        !value ||
        typeof value.add !== "function" ||
        typeof value.remove !== "function"
    ) {
        throw new TypeError(
            `[XANADU] ${name} must be a Three.js Object3D-compatible container.`
        );
    }

    return value;
}

function validateFiniteNumber(value, name) {
    if (
        typeof value !== "number" ||
        !Number.isFinite(value)
    ) {
        throw new TypeError(
            `[XANADU] ${name} must be a finite number.`
        );
    }

    return value;
}

function normalizeVector3(value, defaults, name) {
    if (value === undefined || value === null) {
        return { ...defaults };
    }

    if (typeof value !== "object" || Array.isArray(value)) {
        throw new TypeError(
            `[XANADU] ${name} must be an object with x, y, and z values.`
        );
    }

    return {
        x: validateFiniteNumber(
            value.x ?? defaults.x,
            `${name}.x`
        ),
        y: validateFiniteNumber(
            value.y ?? defaults.y,
            `${name}.y`
        ),
        z: validateFiniteNumber(
            value.z ?? defaults.z,
            `${name}.z`
        )
    };
}

function normalizeScale(value) {
    if (value === undefined || value === null) {
        return { x: 1, y: 1, z: 1 };
    }

    if (typeof value === "number") {
        const scale = validateFiniteNumber(
            value,
            "Scale"
        );

        if (scale <= 0) {
            throw new RangeError(
                "[XANADU] Scale must be greater than zero."
            );
        }

        return {
            x: scale,
            y: scale,
            z: scale
        };
    }

    const scale = normalizeVector3(
        value,
        { x: 1, y: 1, z: 1 },
        "Scale"
    );

    if (
        scale.x <= 0 ||
        scale.y <= 0 ||
        scale.z <= 0
    ) {
        throw new RangeError(
            "[XANADU] Scale components must be greater than zero."
        );
    }

    return scale;
}

function normalizeTransform(transform = {}) {
    if (
        typeof transform !== "object" ||
        transform === null ||
        Array.isArray(transform)
    ) {
        throw new TypeError(
            "[XANADU] Transform must be an object."
        );
    }

    return {
        position: normalizeVector3(
            transform.position,
            { x: 0, y: 0, z: 0 },
            "Position"
        ),

        rotation: normalizeVector3(
            transform.rotation,
            { x: 0, y: 0, z: 0 },
            "Rotation"
        ),

        scale: normalizeScale(transform.scale)
    };
}

function createInstanceId(requestedId) {
    if (requestedId !== undefined && requestedId !== null) {
        if (
            typeof requestedId !== "string" ||
            requestedId.trim().length === 0
        ) {
            throw new TypeError(
                "[XANADU] Instance ID must be a non-empty string."
            );
        }

        if (state.instances.has(requestedId)) {
            throw new Error(
                `[XANADU] Yōma instance ID already exists: ${requestedId}`
            );
        }

        return requestedId;
    }

    let id;

    do {
        id = `yoma-instance-${state.nextInstanceNumber++}`;
    } while (state.instances.has(id));

    return id;
}

/* =========================================================
   WORLD ACCESS
   ========================================================= */

function requireWorldRoot() {
    return validateObject3D(
        state.worldRoot,
        "World root"
    );
}

/* =========================================================
   INITIALIZATION
   ========================================================= */

function initialize(context = {}) {
    if (
        state.status === "initialized" ||
        state.status === "started"
    ) {
        return getStatus();
    }

    if (state.status === "failed") {
        throw state.error;
    }

    try {
        const worldAuthority =
            context.getAuthority?.("world") ||
            context.runtime?.getAuthority?.("world") ||
            null;

        if (
            !worldAuthority ||
            typeof worldAuthority.getWorldRoot !== "function"
        ) {
            throw new Error(
                "[XANADU] World Authority must expose getWorldRoot() before Yōma instances can be initialized."
            );
        }

        const worldRoot = validateObject3D(
            worldAuthority.getWorldRoot(),
            "World root"
        );

        state.worldAuthority = worldAuthority;
        state.worldRoot = worldRoot;
        state.error = null;
        state.status = "initialized";

        console.info(
            "[XANADU] Yōma Instance Authority initialized.",
            {
                worldConnected: true,
                generator: getYomaGeneratorStatus(),
                activeInstances: state.instances.size
            }
        );

        return getStatus();

    } catch (error) {
        state.status = "failed";
        state.error = error;
        state.worldAuthority = null;
        state.worldRoot = null;

        throw error;
    }
}

/* =========================================================
   START
   ========================================================= */

function start() {
    if (state.status === "started") {
        return getStatus();
    }

    if (state.status !== "initialized") {
        throw new Error(
            `[XANADU] Cannot start Yōma Instance Authority: ${state.status}`
        );
    }

    requireWorldRoot();

    state.status = "started";

    console.info(
        "[XANADU] Yōma Instance Authority started.",
        {
            activeInstances: state.instances.size
        }
    );

    return getStatus();
}

/* =========================================================
   INSTANCE CREATION
   ========================================================= */

function createYomaInstance(yomaId, options = {}) {
    requireReady();

    if (
        typeof yomaId !== "string" ||
        yomaId.trim().length === 0
    ) {
        throw new TypeError(
            "[XANADU] A valid Yōma ID is required."
        );
    }

    if (
        typeof options !== "object" ||
        options === null ||
        Array.isArray(options)
    ) {
        throw new TypeError(
            "[XANADU] Instance options must be an object."
        );
    }

    const worldRoot = requireWorldRoot();

    const instanceId = createInstanceId(
        options.instanceId
    );

   const transform = normalizeTransform(
    options.transform ?? {
        position: options.position,
        rotation: options.rotation,
        scale: options.scale
    }
);

    const template = getYomaModelTemplate(yomaId);

    if (
        !template ||
        typeof template.clone !== "function"
    ) {
        throw new Error(
            `[XANADU] No generated model template is available for Yōma: ${yomaId}`
        );
    }

    const model = template.clone(true);

    model.name = instanceId;

    model.position.set(
        transform.position.x,
        transform.position.y,
        transform.position.z
    );

    model.rotation.set(
        transform.rotation.x,
        transform.rotation.y,
        transform.rotation.z
    );

    model.scale.set(
        transform.scale.x,
        transform.scale.y,
        transform.scale.z
    );

    model.userData = {
        ...model.userData,
        xanaduYomaInstance: true,
        yomaId,
        instanceId,
        instanceAuthority: AUTHORITY_ID
    };

    const record = {
        id: instanceId,
        yomaId,
        model,
        parent: worldRoot,
        createdAt: Date.now()
    };

    try {
        worldRoot.add(model);
        state.instances.set(instanceId, record);

    } catch (error) {
        if (model.parent) {
            model.parent.remove(model);
        }

        throw error;
    }

    console.info(
        "[XANADU] Yōma instance created.",
        {
            instanceId,
            yomaId,
            position: transform.position,
            activeInstances: state.instances.size
        }
    );

    return model;
}

/* =========================================================
   INSTANCE RETRIEVAL
   ========================================================= */

function getYomaInstance(instanceId) {
    requireReady();

    const record = state.instances.get(instanceId);

    return record ? record.model : null;
}

function getYomaInstanceRecord(instanceId) {
    requireReady();

    const record = state.instances.get(instanceId);

    if (!record) {
        return null;
    }

    return Object.freeze({
        id: record.id,
        yomaId: record.yomaId,
        model: record.model,
        createdAt: record.createdAt
    });
}

function getAllYomaInstances() {
    requireReady();

    return Object.freeze(
        Array.from(
            state.instances.values(),
            record => record.model
        )
    );
}

function getYomaInstanceRecords() {
    requireReady();

    return Object.freeze(
        Array.from(
            state.instances.values(),
            record => Object.freeze({
                id: record.id,
                yomaId: record.yomaId,
                model: record.model,
                createdAt: record.createdAt
            })
        )
    );
}

function getYomaInstanceCount() {
    return state.instances.size;
}

/* =========================================================
   INSTANCE REMOVAL
   ========================================================= */

function removeYomaInstance(instanceId) {
    requireReady();

    const record = state.instances.get(instanceId);

    if (!record) {
        return false;
    }

    if (record.model.parent) {
        record.model.parent.remove(record.model);
    }

    state.instances.delete(instanceId);

    console.info(
        "[XANADU] Yōma instance removed.",
        {
            instanceId,
            yomaId: record.yomaId,
            activeInstances: state.instances.size
        }
    );

    return true;
}

function clearYomaInstances() {
    requireReady();

    const instanceIds = Array.from(
        state.instances.keys()
    );

    for (const instanceId of instanceIds) {
        removeYomaInstance(instanceId);
    }

    return instanceIds.length;
}

function rebindWorldRoot(worldRoot) {
    requireReady();
    const nextRoot = validateObject3D(worldRoot, "Replacement world root");
    const removedInstances = clearYomaInstances();
    state.worldRoot = nextRoot;

    console.info("[XANADU] Yōma Instance Authority rebound to replacement world root.", {
        removedInstances
    });
    return getStatus();
}

/* =========================================================
   STATUS
   ========================================================= */

function getStatus() {
    return Object.freeze({
        id: AUTHORITY_ID,
        version: AUTHORITY_VERSION,
        status: state.status,

        ready:
            state.status === "initialized" ||
            state.status === "started",

        worldConnected: Boolean(state.worldRoot),

        activeInstances: state.instances.size,

        generator: getYomaGeneratorStatus(),

        error: state.error
            ? state.error.message
            : null
    });
}

/* =========================================================
   SHUTDOWN
   ========================================================= */

function shutdown() {
    if (state.instances.size > 0 && state.worldRoot) {
        for (const record of state.instances.values()) {
            if (record.model.parent) {
                record.model.parent.remove(record.model);
            }
        }
    }

    state.instances.clear();
    state.worldRoot = null;
    state.worldAuthority = null;
    state.error = null;
    state.status = "uninitialized";

    console.info(
        "[XANADU] Yōma Instance Authority shut down."
    );
}

/* =========================================================
   AUTHORITY EXPORT
   ========================================================= */

export const YOMA_INSTANCE_AUTHORITY = Object.freeze({
    id: AUTHORITY_ID,
    version: AUTHORITY_VERSION,

    initialize,
    start,

    createYomaInstance,

    getYomaInstance,
    getYomaInstanceRecord,
    getAllYomaInstances,
    getYomaInstanceRecords,
    getYomaInstanceCount,

    removeYomaInstance,
    clearYomaInstances,
    rebindWorldRoot,

    getStatus,
    shutdown
});

export {
    initialize,
    start,

    createYomaInstance,

    getYomaInstance,
    getYomaInstanceRecord,
    getAllYomaInstances,
    getYomaInstanceRecords,
    getYomaInstanceCount,

    removeYomaInstance,
    clearYomaInstances,
    rebindWorldRoot,

    getStatus,
    shutdown
};

export default YOMA_INSTANCE_AUTHORITY;
