
"use strict";

const AUTHORITY_ID = "RENDERING";
const AUTHORITY_VERSION = "1.0.0";

const state = {
    status: "uninitialized",
    geometry: null,
    world: null,
    scene: null,
    camera: null,
    renderer: null,
    materialAuthority: null,
    error: null
};

function initialize(context = {}) {
    if (
        state.status === "initialized" ||
        state.status === "started"
    ) {
        return getSystems();
    }

    if (state.status === "failed") {
        throw state.error;
    }

    try {
        if (typeof context.getAuthority !== "function") {
            throw new Error(
                "[XANADU] Rendering requires runtime authority access."
            );
        }

        const geometry = context.getAuthority("geometry");

        if (!geometry) {
            throw new Error(
                "[XANADU] Geometry Authority is unavailable."
            );
        }

        if (typeof geometry.getSystems !== "function") {
            throw new Error(
                "[XANADU] Geometry Authority does not expose its systems."
            );
        }

        const geometrySystems = geometry.getSystems();
        const world = geometrySystems.world;

        if (!world || !world.scene) {
            throw new Error(
                "[XANADU] Rendering could not access the World scene."
            );
        }

        const materialAuthority =
            typeof geometry.getMaterialAuthority === "function"
                ? geometry.getMaterialAuthority()
                : geometrySystems.materialAuthority;

        if (!materialAuthority) {
            throw new Error(
                "[XANADU] Material Authority is unavailable."
            );
        }

        state.geometry = geometry;
        state.world = world;
        state.scene = world.scene;
        state.camera = world.camera || null;
        state.renderer = world.renderer || null;
        state.materialAuthority = materialAuthority;

        state.status = "initialized";
        state.error = null;

        console.info(
            "[XANADU] Rendering Authority initialized.",
            {
                scene: true,
                camera: Boolean(state.camera),
                renderer: Boolean(state.renderer),
                geometry: true,
                materialAuthority: true
            }
        );

        return getSystems();

    } catch (error) {
        state.status = "failed";
        state.error = error;
        throw error;
    }
}

function start() {
    if (state.status !== "initialized") {
        throw new Error(
            "[XANADU] Rendering Authority must be initialized before starting."
        );
    }

    if (!state.scene) {
        throw new Error(
            "[XANADU] Rendering scene is unavailable."
        );
    }

    state.status = "started";

    console.info(
        "[XANADU] Rendering Authority started."
    );

    return getSystems();
}

async function loadAndApplyMaterial(mesh, materialId) {
    if (state.status !== "started") {
        throw new Error(
            "[XANADU] Rendering Authority is not started."
        );
    }

    if (!mesh || !materialId) {
        throw new Error(
            "[XANADU] A mesh and material ID are required."
        );
    }

    await state.materialAuthority.loadMaterial(materialId);

    return state.materialAuthority.applyMaterial(
        mesh,
        materialId
    );
}

function getSystems() {
    return Object.freeze({
        geometry: state.geometry,
        world: state.world,
        scene: state.scene,
        camera: state.camera,
        renderer: state.renderer,
        materialAuthority: state.materialAuthority
    });
}

function getScene() {
    return state.scene;
}

function getCamera() {
    return state.camera;
}

function getRenderer() {
    return state.renderer;
}

function getMaterialAuthority() {
    return state.materialAuthority;
}

function getStatus() {
    return Object.freeze({
        id: AUTHORITY_ID,
        version: AUTHORITY_VERSION,
        status: state.status,
        ready:
            state.status === "initialized" ||
            state.status === "started",
        error: state.error
            ? state.error.message
            : null,
        scene: Boolean(state.scene),
        camera: Boolean(state.camera),
        renderer: Boolean(state.renderer),
        materialAuthority: Boolean(state.materialAuthority)
    });
}

function shutdown() {
    // Rendering does not own the World renderer,
    // scene, camera, Geometry, or Material Authority.

    state.geometry = null;
    state.world = null;
    state.scene = null;
    state.camera = null;
    state.renderer = null;
    state.materialAuthority = null;
    state.error = null;
    state.status = "uninitialized";

    console.info(
        "[XANADU] Rendering Authority shut down."
    );
}

const RENDERING_AUTHORITY = Object.freeze({
    id: AUTHORITY_ID,
    version: AUTHORITY_VERSION,
    initialize,
    start,
    loadAndApplyMaterial,
    getSystems,
    getScene,
    getCamera,
    getRenderer,
    getMaterialAuthority,
    getStatus,
    shutdown
});

export {
    AUTHORITY_ID,
    AUTHORITY_VERSION,
    initialize,
    start,
    loadAndApplyMaterial,
    getSystems,
    getScene,
    getCamera,
    getRenderer,
    getMaterialAuthority,
    getStatus,
    shutdown,
    RENDERING_AUTHORITY
};

export default RENDERING_AUTHORITY;
