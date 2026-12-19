
"use strict";

import MATERIAL_REGISTRY from "./MATERIAL_REGISTRY.js";
import SESSION_CACHE from "./SESSION_CACHE.js";
import MATERIAL_PROCESSOR from "./MATERIAL_PROCESSOR.js";

const MATERIAL_AUTHORITY_VERSION = "1.2.0";

const PRIMARY_INPUTS = Object.freeze([
    "diffuse",
    "specular",
    "ao"
]);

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
                    maps: { ...sourceSet.maps },
                    resources: {
                        diffuse: null,
                        specular: null,
                        ao: null
                    }
                });
            }

            if (
                context.sources &&
                typeof context.sources === "object"
            ) {
                for (const [sourceSetId, inputs] of Object.entries(
                    context.sources
                )) {
                    const sourceSet = state.sourceSets.get(sourceSetId);

                    if (!sourceSet) continue;

                    for (const input of PRIMARY_INPUTS) {
                        if (inputs[input] !== undefined) {
                            assignSourceInput(
                                sourceSet,
                                input,
                                inputs[input]
                            );
                        }
                    }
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
                    primaryInputs: [...PRIMARY_INPUTS],
                    inputsLocked: false,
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

        console.info(
            "[XANADU] Material Authority started. Material inputs locked."
        );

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

    function assertInputsUnlocked() {
        if (state.status !== "initialized") {
            throw new Error(
                "[XANADU] Material inputs are locked. " +
                "Inputs can only be assigned before the session starts."
            );
        }
    }

    function getSourceSet(materialId) {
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

        return {
            profile,
            sourceSet
        };
    }

    function assignSourceInput(sourceSet, input, source) {
        if (!PRIMARY_INPUTS.includes(input)) {
            throw new Error(
                `[XANADU] Unsupported primary material input: ${input}.`
            );
        }

        if (typeof source === "string") {
            if (!source.trim()) {
                throw new TypeError(
                    `[XANADU] ${input} source URL cannot be empty.`
                );
            }

            sourceSet.maps[input] = source.trim();

            sourceSet.resources[input] = Object.freeze({
                input,
                kind: "url",
                source: source.trim()
            });

            return;
        }

        if (
            typeof Blob !== "undefined" &&
            source instanceof Blob
        ) {
            sourceSet.maps[input] = null;

            sourceSet.resources[input] = Object.freeze({
                input,
                kind: "blob",
                source
            });

            return;
        }

        if (
            source &&
            typeof source === "object" &&
            typeof source.url === "string" &&
            source.url.trim()
        ) {
            sourceSet.maps[input] = source.url.trim();

            sourceSet.resources[input] = Object.freeze({
                input,
                kind: "url",
                source: source.url.trim(),
                label: source.label || null
            });

            return;
        }

        throw new TypeError(
            `[XANADU] ${input} requires a URL, Blob, or URL resource descriptor.`
        );
    }

    function setSourceInput(materialId, input, source) {
        assertInputsUnlocked();

        const { sourceSet } = getSourceSet(materialId);

        assignSourceInput(sourceSet, input, source);

        return Object.freeze({
            materialId,
            sourceSet: sourceSet.id,
            input,
            assigned: true,
            kind: sourceSet.resources[input].kind
        });
    }

    function setSourceMap(materialId, mapType, url) {
        return setSourceInput(materialId, mapType, url);
    }

    function setSourceBlob(materialId, input, blob) {
        return setSourceInput(materialId, input, blob);
    }

    function setSourceReference(materialId, sourceRef) {
        assertInputsUnlocked();

        const { sourceSet } = getSourceSet(materialId);

        sourceSet.sourceRef = sourceRef || null;

        return sourceSet.sourceRef;
    }

    function getSourceInputs(materialId) {
        assertReady();

        const { sourceSet } = getSourceSet(materialId);

        const result = {};

        for (const input of PRIMARY_INPUTS) {
            const resource = sourceSet.resources[input];

            result[input] = Object.freeze({
                kind: resource
                    ? resource.kind
                    : null,
                assigned: Boolean(resource),
                label: resource?.label || null
            });
        }

        return Object.freeze(result);
    }

    async function loadMaterial(materialId) {
        assertReady();

        const { profile, sourceSet } = getSourceSet(materialId);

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
            inputsLocked: state.status === "started",
            materialProfiles:
                MATERIAL_REGISTRY.listMaterialProfiles().length,
            sourceSets: state.sourceSets.size,
            primaryInputs: [...PRIMARY_INPUTS],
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

        console.info(
            "[XANADU] Material Authority shut down. Session resources cleared."
        );
    }

    return Object.freeze({
        initialize,
        start,
        setSourceInput,
        setSourceMap,
        setSourceBlob,
        setSourceReference,
        getSourceInputs,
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
    PRIMARY_INPUTS,
    createMaterialAuthority,
    MATERIAL_AUTHORITY
};

export default MATERIAL_AUTHORITY;
