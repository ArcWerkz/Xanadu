
"use strict";

import * as THREE from
    "https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js";

const MATERIAL_PROCESSOR_VERSION = "1.2.0";

const MAP_TYPES = Object.freeze([
    "diffuse",
    "specular",
    "ao"
]);

function createMaterialProcessor(cache) {
    if (!cache || typeof cache.register !== "function") {
        throw new TypeError(
            "[XANADU] Material Processor requires a session cache."
        );
    }

    const loader = new THREE.TextureLoader();

    const state = {
        active: true,
        materials: new Map(),
        warnings: [],
        blobIds: new WeakMap(),
        nextBlobId: 1
    };

    function assertActive() {
        if (!state.active) {
            throw new Error(
                "[XANADU] Material Processor has been shut down."
            );
        }
    }

    function isBlob(source) {
        return (
            typeof Blob !== "undefined" &&
            source instanceof Blob
        );
    }

    function getSourceIdentity(source) {
        if (typeof source === "string") {
            return `url:${source}`;
        }

        if (isBlob(source)) {
            let id = state.blobIds.get(source);

            if (!id) {
                id = state.nextBlobId++;
                state.blobIds.set(source, id);
            }

            return `blob:${id}`;
        }

        throw new TypeError(
            "[XANADU] Unsupported material source resource."
        );
    }

    function loadTexture(url) {
        return new Promise((resolve, reject) => {
            loader.load(
                url,
                resolve,
                undefined,
                error => reject(error)
            );
        });
    }

    async function loadBlobTexture(blob) {
        if (!isBlob(blob)) {
            throw new TypeError(
                "[XANADU] Blob texture source is invalid."
            );
        }

        const objectUrl = URL.createObjectURL(blob);

        try {
            return await loadTexture(objectUrl);
        } finally {
            URL.revokeObjectURL(objectUrl);
        }
    }

    function resolveSource(sourceSet, mapType) {
        const resource = sourceSet.resources?.[mapType];

        if (resource) {
            if (resource.kind === "blob") {
                // Supports both the revised MATERIAL_BLOB format
                // and the earlier Material Authority descriptor.
                const blob = resource.blob || resource.source;

                if (isBlob(blob)) {
                    return {
                        kind: "blob",
                        source: blob,
                        fileName: resource.fileName || null,
                        mimeType: resource.mimeType || blob.type || null
                    };
                }

                throw new TypeError(
                    `[XANADU] ${mapType} resource does not contain a valid image Blob.`
                );
            }

            if (resource.kind === "url") {
                const url = resource.url || resource.source;

                if (typeof url === "string" && url.trim()) {
                    return {
                        kind: "url",
                        source: url.trim(),
                        fileName: resource.fileName || null,
                        mimeType: resource.mimeType || null
                    };
                }

                throw new TypeError(
                    `[XANADU] ${mapType} resource does not contain a valid image URL.`
                );
            }
        }

        const url = sourceSet.maps?.[mapType];

        if (typeof url === "string" && url.trim()) {
            return {
                kind: "url",
                source: url.trim(),
                fileName: getFileNameFromUrl(url),
                mimeType: getMimeTypeFromFileName(url)
            };
        }

        return null;
    }

    function configureTexture(texture, mapType, profile) {
        texture.wrapS = THREE.RepeatWrapping;
        texture.wrapT = THREE.RepeatWrapping;

        texture.repeat.set(
            profile.repeat?.x ?? 1,
            profile.repeat?.y ?? 1
        );

        texture.rotation = profile.rotation ?? 0;
        texture.center.set(0.5, 0.5);
        texture.flipY = profile.flipY ?? true;

        texture.colorSpace =
            mapType === "diffuse"
                ? THREE.SRGBColorSpace
                : THREE.NoColorSpace;

        texture.needsUpdate = true;

        return texture;
    }

    async function getSourceTexture(
        sourceSet,
        mapType,
        resource
    ) {
        const source = resource.source;
        const identity = getSourceIdentity(source);

        const key =
            `source:${sourceSet.id}:${mapType}:${identity}`;

        if (cache.has(key)) {
            return cache.get(key);
        }

        const texture =
            resource.kind === "blob"
                ? await loadBlobTexture(source)
                : await loadTexture(source);

        if (resource.fileName) {
            texture.name = resource.fileName;
        }

        cache.register(key, texture, {
            type: "source-texture",
            owned: true,
            metadata: {
                sourceSet: sourceSet.id,
                mapType,
                sourceKind: resource.kind,
                fileName: resource.fileName,
                mimeType: resource.mimeType
            }
        });

        return texture;
    }

    async function prepareMaps(sourceSet, profile) {
        const prepared = {};

        for (const mapType of MAP_TYPES) {
            const resource = resolveSource(
                sourceSet,
                mapType
            );

            if (!resource) {
                if (mapType === "diffuse") {
                    state.warnings.push(
                        `${profile.id}: diffuse input has not been assigned.`
                    );
                }

                continue;
            }

            try {
                const sourceTexture = await getSourceTexture(
                    sourceSet,
                    mapType,
                    resource
                );

                const texture = sourceTexture.clone();

                configureTexture(
                    texture,
                    mapType,
                    profile
                );

                if (resource.fileName) {
                    texture.name = resource.fileName;
                }

                cache.register(
                    `material:${profile.id}:${mapType}`,
                    texture,
                    {
                        type: "material-texture",
                        owned: true,
                        metadata: {
                            materialId: profile.id,
                            mapType,
                            fileName: resource.fileName,
                            mimeType: resource.mimeType
                        }
                    }
                );

                prepared[mapType] = texture;

            } catch (error) {
                const message =
                    `${profile.id}: failed to load ${mapType} input: ` +
                    error.message;

                if (mapType === "diffuse") {
                    throw new Error(message);
                }

                state.warnings.push(message);
            }
        }

        return prepared;
    }

    function resolveSpecularMap(profile, maps) {
        if (!maps.specular) {
            return {
                colorMap: null,
                intensityMap: null
            };
        }

        switch (profile.specularInterpretation) {
            case "color":
                return {
                    colorMap: maps.specular,
                    intensityMap: null
                };

            case "intensity":
                return {
                    colorMap: null,
                    intensityMap: maps.specular
                };

            default:
                state.warnings.push(
                    `${profile.id}: Specular input loaded but not applied; ` +
                    "its interpretation has not been defined."
                );

                return {
                    colorMap: null,
                    intensityMap: null
                };
        }
    }

    function createThreeMaterial(profile, maps) {
        const specular = resolveSpecularMap(profile, maps);

        const material = new THREE.MeshPhysicalMaterial({
            color: profile.color ?? 0xffffff,
            roughness: profile.roughness ?? 0.8,
            metalness: profile.metalness ?? 0,

            map: maps.diffuse || null,

            aoMap: maps.ao || null,
            aoMapIntensity: profile.aoStrength ?? 1,

            specularColorMap: specular.colorMap,
            specularIntensityMap: specular.intensityMap,

            specularIntensity:
                profile.specularIntensity ?? 0.5
        });

        material.name = profile.id;

        material.userData = {
            xanaduMaterialId: profile.id,
            xanaduSourceSet: profile.sourceSet,
            xanaduCategory: profile.category,
            xanaduPrimaryInputs: [...MAP_TYPES],
            xanaduSpecularInterpretation:
                profile.specularInterpretation || null,
            xanaduSpecularLoaded: Boolean(maps.specular),
            xanaduSpecularApplied: Boolean(
                specular.colorMap || specular.intensityMap
            )
        };

        return material;
    }

    async function createMaterial(profile, sourceSet) {
        assertActive();

        if (!profile || !profile.id || !sourceSet) {
            throw new TypeError(
                "[XANADU] Material Processor received an invalid profile or source set."
            );
        }

        const existing = state.materials.get(profile.id);

        if (existing) {
            return existing;
        }

        const maps = await prepareMaps(sourceSet, profile);

        const material = createThreeMaterial(profile, maps);

        cache.register(
            `material:${profile.id}`,
            material,
            {
                type: "pbr-material",
                owned: true,
                metadata: {
                    sourceSet: sourceSet.id,
                    materialId: profile.id
                }
            }
        );

        state.materials.set(profile.id, material);

        return material;
    }

    function getMaterial(id) {
        assertActive();
        return state.materials.get(id) || null;
    }

    function getWarnings() {
        return Object.freeze([...state.warnings]);
    }

    function getStatus() {
        return Object.freeze({
            version: MATERIAL_PROCESSOR_VERSION,
            active: state.active,
            materialCount: state.materials.size,
            primaryInputs: [...MAP_TYPES],
            warnings: state.warnings.length
        });
    }

    function shutdown() {
        if (!state.active) return;

        state.materials.clear();
        state.warnings.length = 0;
        state.active = false;
    }

    return Object.freeze({
        createMaterial,
        getMaterial,
        getWarnings,
        getStatus,
        shutdown
    });
}

function getFileNameFromUrl(value) {
    try {
        const url = new URL(value);
        return url.pathname.split("/").pop() || null;
    } catch {
        return null;
    }
}

function getMimeTypeFromFileName(value) {
    const fileName = getFileNameFromUrl(value);

    if (!fileName) {
        return null;
    }

    const extension = fileName
        .split(".")
        .pop()
        .toLowerCase();

    const types = {
        png: "image/png",
        jpg: "image/jpeg",
        jpeg: "image/jpeg",
        webp: "image/webp",
        avif: "image/avif",
        bmp: "image/bmp"
    };

    return types[extension] || null;
}

const MATERIAL_PROCESSOR = Object.freeze({
    version: MATERIAL_PROCESSOR_VERSION,
    create: createMaterialProcessor
});

export {
    MATERIAL_PROCESSOR_VERSION,
    MAP_TYPES,
    createMaterialProcessor,
    MATERIAL_PROCESSOR
};

export default MATERIAL_PROCESSOR;
