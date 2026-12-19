
"use strict";

import * as THREE from
    "https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js";

import MATERIAL_REGISTRY from "./MATERIAL_REGISTRY.js";
import SESSION_CACHE from "./SESSION_CACHE.js";
import MATERIAL_PROCESSOR from "./MATERIAL_PROCESSOR.js";

const MATERIAL_AUTHORITY_VERSION = "1.0.0";

function createMaterialAuthority() {
    const state = {
        status: "uninitialized",
        world: null,
        scene: null,
        cache: null,
        processor: null,
        sourceSets: new Map(),
        error: null
    };

    function initialize(context = {}) {
        if (
            state.status === "initialized" ||
            state.status === "started"
        ) {
            return getStatus();
        }

        try {
            if (!context.world || !context.world.scene) {
                throw new Error(
                    "[XANADU] Material Authority requires a valid World instance."
                );
            }

            const validation = MATERIAL_REGISTRY.validate();

            if (!validation.valid) {
                throw new Error(
                    `[XANADU] Material Registry validation failed: ${validation.errors.join("; ")}`
                );
            }

            state.world = context.world;
            state.scene = context.world.scene;

            state.cache = SESSION_CACHE.create();

            state.processor = MATERIAL_PROCESSOR.create(
                state.cache
            );

            for (const sourceSet of MATERIAL_REGISTRY.listSourceSets()) {
                state.sourceSets.set(sourceSet.id, {
                    ...sourceSet,
                    maps: { ...sourceSet.maps }
                });
            }

            // Optional source overrides supplied by the caller.
            if (context.sources && typeof context.sources === "object") {
                for (const [sourceSetId, maps] of Object.entries(
                    context.sources
                )) {
                    const sourceSet = state.sourceSets.get(sourceSetId);

                    if (!sourceSet) continue;

                    Object.assign(sourceSet.maps, maps);
                }
            }

            state.status = "initialized";
            state.error = null;

            console.info(
                "[XANADU] Material Authority initialized.",
                {
                    materialProfiles:
                        MATERIAL_REGISTRY.listMaterialProfiles().length,
                    sourceSets: state.sourceSets.size,
                    sessionCache: true
                }
            );

            return getStatus();

        } catch (error) {
            state.status = "failed";
            state.error = error;
            throw error;
        }
    }

    function start() {
        if (state.status !== "initialized") {
            throw new Error(
                "[XANADU] Material Authority must be initialized before starting."
            );
        }

        state.status = "started";

        console.info("[XANADU] Material Authority started.");

        return getStatus();
    }

    function assertReady() {
        if (
            state.status !== "initialized" &&
            state.status !== "started"
        ) {
            throw new Error(
                "[XANADU] Material Authority is not ready."
            );
        }
    }

    function setSourceMap(materialId, mapType, url) {
        assertReady();

        const profile =
            MATERIAL_REGISTRY.getMaterialProfile(materialId);

        if (!profile) {
            throw new Error(
                `[XANADU] Unknown material identity: ${materialId}.`
            );
        }

        if (!["albedo", "specular", "ao", "normal", "roughness"].includes(mapType)) {
            throw new Error(
                `[XANADU] Unsupported texture map type: ${mapType}.`
            );
        }

        if (typeof url !== "string" || !url.trim()) {
            throw new TypeError(
                "[XANADU] Texture source must be a nonempty URL."
            );
        }

        const sourceSet = state.sourceSets.get(profile.sourceSet);

        if (!sourceSet) {
            throw new Error(
                `[XANADU] Source set is unavailable: ${profile.sourceSet}.`
            );
        }

        sourceSet.maps[mapType] = url.trim();

        return Object.freeze({
            materialId,
            sourceSet: profile.sourceSet,
            mapType,
            assigned: true
        });
    }

    function setSourceReference(materialId, sourceRef) {
        assertReady();

        const profile =
            MATERIAL_REGISTRY.getMaterialProfile(materialId);

        if (!profile) {
            throw new Error(
                `[XANADU] Unknown material identity: ${materialId}.`
            );
        }

        const sourceSet = state.sourceSets.get(profile.sourceSet);

        if (!sourceSet) {
            throw new Error(
                `[XANADU] Source set is unavailable: ${profile.sourceSet}.`
            );
        }

        sourceSet.sourceRef = sourceRef || null;

        return sourceSet.sourceRef;
    }

    async function loadMaterial(materialId) {
        assertReady();

        const profile =
            MATERIAL_REGISTRY.getMaterialProfile(materialId);

        if (!profile) {
            throw new Error(
                `[XANADU] Unknown material identity: ${materialId}.`
            );
        }

        const sourceSet = state.sourceSets.get(profile.sourceSet);

        if (!sourceSet) {
            throw new Error(
                `[XANADU] Source set is unavailable: ${profile.sourceSet}.`
            );
        }

        return state.processor.createMaterial(
            profile,
            sourceSet
        );
    }

    async function loadAllMaterials() {
        assertReady();

        const results = {};

        for (const profile of MATERIAL_REGISTRY.listMaterialProfiles()) {
            results[profile.id] = await loadMaterial(profile.id);
        }

        return Object.freeze(results);
    }

    function applyMaterial(mesh, materialId) {
        assertReady();

        if (!mesh || !mesh.isMesh) {
            throw new TypeError(
                "[XANADU] Material assignment requires a Three.js Mesh."
            );
        }

        const material = state.processor.getMaterial(materialId);

        if (!material) {
            throw new Error(
                `[XANADU] Material has not been loaded: ${materialId}.`
            );
        }

        mesh.material = material;

        // Three.js AO maps require a second UV attribute.
        if (
            material.aoMap &&
            mesh.geometry &&
            mesh.geometry.attributes.uv &&
            !mesh.geometry.attributes.uv2
        ) {
            mesh.geometry.setAttribute(
                "uv2",
                mesh.geometry.attributes.uv.clone()
            );
        }

        mesh.userData = {
            ...mesh.userData,
            xanaduMaterialId: materialId
        };

        return mesh;
    }

    function getProfile(materialId) {
        return MATERIAL_REGISTRY.getMaterialProfile(materialId);
    }

    function getProfiles() {
        return MATERIAL_REGISTRY.listMaterialProfiles();
    }

    function getCache() {
        return state.cache;
    }

    function getWarnings() {
        return state.processor
            ? state.processor.getWarnings()
            : [];
    }

    function getStatus() {
        return Object.freeze({
            id: "MATERIAL",
            version: MATERIAL_AUTHORITY_VERSION,
            status: state.status,
            ready:
                state.status === "initialized" ||
                state.status === "started",
            materialProfiles:
                MATERIAL_REGISTRY.listMaterialProfiles().length,
            sourceSets: state.sourceSets.size,
            processor: state.processor
                ? state.processor.getStatus()
                : null,
            cache: state.cache
                ? state.cache.getStatus()
                : null,
            warnings: getWarnings(),
            error: state.error
                ? state.error.message
                : null
        });
    }

    function shutdown() {
        if (state.processor) {
            state.processor.shutdown();
        }

        if (state.cache) {
            state.cache.shutdown();
        }

        state.sourceSets.clear();
        state.processor = null;
        state.cache = null;
        state.scene = null;
        state.world = null;
        state.error = null;
        state.status = "uninitialized";

        console.info("[XANADU] Material Authority shut down.");
    }

    return Object.freeze({
        initialize,
        start,
        setSourceMap,
        setSourceReference,
        loadMaterial,
        loadAllMaterials,
        applyMaterial,
        getProfile,
        getProfiles,
        getCache,
        getWarnings,
        getStatus,
        shutdown
    });
}

const MATERIAL_AUTHORITY = Object.freeze({
    version: MATERIAL_AUTHORITY_VERSION,
    create: createMaterialAuthority
});

export {
    MATERIAL_AUTHORITY_VERSION,
    createMaterialAuthority,
    MATERIAL_AUTHORITY
};

export default MATERIAL_AUTHORITY;
