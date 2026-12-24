
"use strict";

const AUTHORITY_ID = "RENDERING";
const AUTHORITY_VERSION = "1.2.0";

const MATERIAL_GROUPS = Object.freeze([
    Object.freeze({
        id: "MAT-FLOOR-001",
        name: "floor",
        target: "floor"
    }),
    Object.freeze({
        id: "MAT-FLOOR-START-001",
        name: "startRoom",
        target: "startRoom"
    }),
    Object.freeze({
        id: "MAT-WALL-001",
        name: "wall",
        target: "wall"
    }),
    Object.freeze({
        id: "MAT-PILLAR-001",
        name: "pillar",
        target: "pillar"
    })
]);

const state = {
    status: "uninitialized",
    geometry: null,
    world: null,
    scene: null,
    camera: null,
    renderer: null,
    materialAuthority: null,
    materialApplication: null,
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

        if (
            typeof materialAuthority.loadMaterial !== "function" ||
            typeof materialAuthority.applyMaterial !== "function"
        ) {
            throw new Error(
                "[XANADU] Material Authority does not expose the required material methods."
            );
        }

        if (typeof world.getMaterialTargets !== "function") {
            throw new Error(
                "[XANADU] World does not expose registered material targets."
            );
        }

        state.geometry = geometry;
        state.world = world;
        state.scene = world.scene;
        state.camera = world.camera || null;
        state.renderer = world.renderer || null;
        state.materialAuthority = materialAuthority;

        state.materialApplication = Object.freeze({
            status: "pending",
            groups: Object.freeze({}),
            totalMeshes: 0,
            appliedMeshes: 0,
            error: null
        });

        state.status = "initialized";
        state.error = null;

        console.info(
            "[XANADU] Rendering Authority initialized.",
            {
                scene: true,
                camera: Boolean(state.camera),
                renderer: Boolean(state.renderer),
                geometry: true,
                materialAuthority: true,
                materialGroups: MATERIAL_GROUPS.length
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
    assertStarted();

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

async function applyWorldMaterials() {
    assertStarted();

    if (state.materialApplication.status === "complete") {
        return state.materialApplication;
    }

    if (state.materialApplication.status === "loading") {
        throw new Error(
            "[XANADU] World material application is already in progress."
        );
    }

    state.materialApplication = Object.freeze({
        status: "loading",
        groups: Object.freeze({}),
        totalMeshes: 0,
        appliedMeshes: 0,
        error: null
    });

    const groupResults = {};
    let totalMeshes = 0;
    let appliedMeshes = 0;

    try {
        const targets = state.world.getMaterialTargets();

        if (!targets || typeof targets !== "object") {
            throw new Error(
                "[XANADU] World material targets are unavailable."
            );
        }

        for (const group of MATERIAL_GROUPS) {
            // World Instance indexes target arrays by material ID.
            const meshes = targets[group.id];

            if (!Array.isArray(meshes)) {
                throw new Error(
                    `[XANADU] World material target "${group.id}" for group "${group.name}" is unavailable. Available targets: ${Object.keys(targets).join(", ")}`
                );
            }

            totalMeshes += meshes.length;

            if (meshes.length === 0) {
                groupResults[group.target] = Object.freeze({
                    materialId: group.id,
                    meshCount: 0,
                    applied: 0,
                    status: "empty"
                });

                continue;
            }

            // Load each registered material once.
            await state.materialAuthority.loadMaterial(group.id);

            let groupApplied = 0;

            for (const mesh of meshes) {
                if (!mesh) {
                    continue;
                }

                await state.materialAuthority.applyMaterial(
                    mesh,
                    group.id
                );

                groupApplied++;
                appliedMeshes++;
            }

            groupResults[group.target] = Object.freeze({
                materialId: group.id,
                meshCount: meshes.length,
                applied: groupApplied,
                status: groupApplied === meshes.length
                    ? "complete"
                    : "partial"
            });

            console.info(
                `[XANADU] ${group.name} material applied.`,
                {
                    materialId: group.id,
                    applied: groupApplied,
                    total: meshes.length
                }
            );
        }

        state.materialApplication = Object.freeze({
            status: "complete",
            groups: Object.freeze(groupResults),
            totalMeshes,
            appliedMeshes,
            error: null
        });

        console.info(
            "[XANADU] World material application completed.",
            {
                groups: Object.keys(groupResults).length,
                totalMeshes,
                appliedMeshes
            }
        );

        return state.materialApplication;

    } catch (error) {
        state.materialApplication = Object.freeze({
            status: "failed",
            groups: Object.freeze(groupResults),
            totalMeshes,
            appliedMeshes,
            error: error.message
        });

        console.error(
            "[XANADU] World material application failed.",
            error
        );

        throw error;
    }
}

function assertStarted() {
    if (state.status !== "started") {
        throw new Error(
            "[XANADU] Rendering Authority is not started."
        );
    }
}

function rebindWorld() {
    if (state.status !== "started") {
        throw new Error("[XANADU] Rendering world rebinding requires a started Rendering Authority.");
    }
    if (!state.geometry || typeof state.geometry.getSystems !== "function") {
        throw new Error("[XANADU] Rendering cannot resolve the active Geometry systems.");
    }

    const geometrySystems = state.geometry.getSystems();
    const world = geometrySystems.world;
    const materialAuthority = geometrySystems.materialAuthority;

    if (!world || !world.scene || !world.camera || !world.renderer ||
        !materialAuthority ||
        typeof world.getMaterialTargets !== "function" ||
        typeof materialAuthority.loadMaterial !== "function" ||
        typeof materialAuthority.applyMaterial !== "function") {
        throw new TypeError("[XANADU] Replacement Geometry systems do not expose a complete renderable world.");
    }

    state.world = world;
    state.scene = world.scene;
    state.camera = world.camera;
    state.renderer = world.renderer;
    state.materialAuthority = materialAuthority;
    state.materialApplication = Object.freeze({
        status: "pending",
        groups: Object.freeze({}),
        totalMeshes: 0,
        appliedMeshes: 0,
        error: null
    });

    console.info("[XANADU] Rendering references rebound to replacement World Instance.");
    return getSystems();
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

function getMaterialApplication() {
    return state.materialApplication;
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
        materialAuthority: Boolean(state.materialAuthority),
        materialApplication: state.materialApplication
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
    state.materialApplication = null;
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
    applyWorldMaterials,
    rebindWorld,
    getSystems,
    getScene,
    getCamera,
    getRenderer,
    getMaterialAuthority,
    getMaterialApplication,
    getStatus,
    shutdown
});

export {
    AUTHORITY_ID,
    AUTHORITY_VERSION,
    MATERIAL_GROUPS,
    initialize,
    start,
    loadAndApplyMaterial,
    applyWorldMaterials,
    rebindWorld,
    getSystems,
    getScene,
    getCamera,
    getRenderer,
    getMaterialAuthority,
    getMaterialApplication,
    getStatus,
    shutdown,
    RENDERING_AUTHORITY
};

export default RENDERING_AUTHORITY;
