
"use strict";

import * as THREE from
    "https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js";

const MATERIAL_PROCESSOR_VERSION = "1.0.0";

const MAP_TYPES = Object.freeze([
    "albedo",
    "specular",
    "ao",
    "normal",
    "roughness"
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
        warnings: []
    };

    function assertActive() {
        if (!state.active) {
            throw new Error(
                "[XANADU] Material Processor has been shut down."
            );
        }
    }

    function loadTexture(url) {
        return new Promise((resolve, reject) => {
            loader.load(
                url,
                resolve,
                undefined,
                (error) => reject(error)
            );
        });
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

        if (mapType === "albedo") {
            texture.colorSpace = THREE.SRGBColorSpace;
        } else {
            texture.colorSpace = THREE.NoColorSpace;
        }

        texture.needsUpdate = true;

        return texture;
    }

    async function getSourceTexture(sourceSet, mapType, url) {
        const key = `source:${sourceSet.id}:${mapType}`;

        if (cache.has(key)) {
            return cache.get(key);
        }

        const texture = await loadTexture(url);

        cache.register(key, texture, {
            type: "source-texture",
            owned: true,
            metadata: {
                sourceSet: sourceSet.id,
                mapType
            }
        });

        return texture;
    }

    async function prepareMaps(sourceSet, profile) {
        const prepared = {};

        for (const mapType of MAP_TYPES) {
            const url = sourceSet.maps?.[mapType];

            if (!url) {
                if (mapType === "albedo" || mapType === "specular") {
                    state.warnings.push(
                        `${profile.id}: ${mapType} map has not been assigned.`
                    );
                }

                continue;
            }

            try {
                const sourceTexture = await getSourceTexture(
                    sourceSet,
                    mapType,
                    url
                );

                const texture = sourceTexture.clone();

                configureTexture(texture, mapType, profile);

                cache.register(
                    `material:${profile.id}:${mapType}`,
                    texture,
                    {
                        type: "material-texture",
                        owned: true,
                        metadata: {
                            materialId: profile.id,
                            mapType
                        }
                    }
                );

                prepared[mapType] = texture;

            } catch (error) {
                const message =
                    `${profile.id}: failed to load ${mapType} map: ` +
                    error.message;

                if (mapType === "albedo") {
                    throw new Error(message);
                }

                state.warnings.push(message);
            }
        }

        return prepared;
    }

    function createThreeMaterial(profile, maps) {
        const material = new THREE.MeshPhysicalMaterial({
            color: profile.color ?? 0xffffff,
            roughness: profile.roughness ?? 0.8,
            metalness: profile.metalness ?? 0,
            map: maps.albedo || null,
            aoMap: maps.ao || null,
            aoMapIntensity: profile.aoStrength ?? 1,
            normalMap: maps.normal || null,
            normalScale: new THREE.Vector2(
                profile.normalScale ?? 1,
                profile.normalScale ?? 1
            ),
            roughnessMap: maps.roughness || null,
            specularIntensity: profile.specularIntensity ?? 0.5,
            specularIntensityMap:
                profile.specularInterpretation === "intensity"
                    ? maps.specular || null
                    : null
        });

        material.name = profile.id;

        material.userData = {
            xanaduMaterialId: profile.id,
            xanaduSourceSet: profile.sourceSet,
            xanaduCategory: profile.category,
            xanaduSpecularInterpretation:
                profile.specularInterpretation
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
