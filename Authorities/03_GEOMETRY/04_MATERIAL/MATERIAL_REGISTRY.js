
"use strict";

const MATERIAL_REGISTRY_VERSION = "1.4.0";

const MATERIAL_IDS = Object.freeze({
    FLOOR: "MAT-FLOOR-001",
    START_ROOM: "MAT-FLOOR-START-001",
    WALL: "MAT-WALL-001",
    PILLAR: "MAT-PILLAR-001"
});

const REQUIRED_INPUTS = Object.freeze([
    "diffuse"
]);

const OPTIONAL_INPUTS = Object.freeze([
    "specular",
    "ao",
    "normal"
]);

const PRIMARY_INPUTS = Object.freeze([
    ...REQUIRED_INPUTS,
    ...OPTIONAL_INPUTS
]);

// Source maps are separate from material identities.
// Wall and pillar share the same source-map set.
const SOURCE_SETS = Object.freeze({
    FLOOR: Object.freeze({
        id: "SRC-FLOOR-001",
        source: "Meshy AI Texture Generator",
        sourceRef: null,
        maps: Object.freeze({
            diffuse: null,
            specular: null,
            ao: null,
            normal: null
        })
    }),

    START_ROOM: Object.freeze({
        id: "SRC-START-ROOM-001",
        source: "Dungeon Map Start Room",
        sourceRef: null,
        maps: Object.freeze({
            diffuse: null,
            specular: null,
            ao: null,
            normal: null
        })
    }),

    WALL: Object.freeze({
        id: "SRC-WALL-001",
        source: "Meshy AI Texture Generator",
        sourceRef: null,
        maps: Object.freeze({
            diffuse: null,
            specular: null,
            ao: null,
            normal: null
        })
    })
});

const MATERIAL_PROFILES = Object.freeze({
    [MATERIAL_IDS.FLOOR]: Object.freeze({
        id: MATERIAL_IDS.FLOOR,
        name: "Charcoal and Pale Checkerboard Marble",
        sourceSet: SOURCE_SETS.FLOOR.id,
        category: "floor",

        color: 0xffffff,
        roughness: 0.24,
        metalness: 0.05,

        normalScale: 0.35,
        aoStrength: 0.8,

        specularIntensity: 0.5,
        specularInterpretation: null,

        repeat: Object.freeze({
            x: 0.5,
            y: 0.5
        }),

        rotation: 0,
        flipY: true,

        description:
            "Checkerboard marble with grout, pale veining, and a polished surface."
    }),

    [MATERIAL_IDS.START_ROOM]: Object.freeze({
        id: MATERIAL_IDS.START_ROOM,
        name: "Start Room Floor",
        sourceSet: SOURCE_SETS.START_ROOM.id,
        category: "floor",

        color: 0xffffff,
        roughness: 0.92,
        metalness: 0.02,

        normalScale: 1,
        aoStrength: 1,

        specularIntensity: 0.5,
        specularInterpretation: null,

        repeat: Object.freeze({ x: 1, y: 1 }),
        rotation: 0,
        flipY: true,

        description:
            "Dedicated start-room floor source; uses the standard floor fallback until a texture file is assigned."
    }),

    [MATERIAL_IDS.WALL]: Object.freeze({
        id: MATERIAL_IDS.WALL,
        name: "Weathered Cool Grey Masonry",
        sourceSet: SOURCE_SETS.WALL.id,
        category: "wall",

        color: 0xffffff,
        roughness: 0.88,
        metalness: 0,

        normalScale: 0.78,
        aoStrength: 1,

        specularIntensity: 0.18,
        specularInterpretation: null,

        repeat: Object.freeze({
            x: 1,
            y: 1
        }),

        rotation: 0,
        flipY: true,

        description:
            "Cool grey aged masonry with sand erosion and irregular surface detail."
    }),

    [MATERIAL_IDS.PILLAR]: Object.freeze({
        id: MATERIAL_IDS.PILLAR,
        name: "Weathered Vertical Masonry",
        sourceSet: SOURCE_SETS.WALL.id,
        category: "pillar",

        color: 0xffffff,
        roughness: 0.88,
        metalness: 0,

        normalScale: 0.78,
        aoStrength: 1,

        specularIntensity: 0.18,
        specularInterpretation: null,

        repeat: Object.freeze({
            x: 1,
            y: 1
        }),

        rotation: 0,
        flipY: true,

        description:
            "Vertical masonry derived from the wall source, with distinct vertical UV treatment and base erosion."
    })
});

function getMaterialProfile(id) {
    return MATERIAL_PROFILES[id] || null;
}

function getSourceSet(id) {
    return Object.values(SOURCE_SETS).find(
        (sourceSet) => sourceSet.id === id
    ) || null;
}

function getMaterialSourceSet(materialId) {
    const profile = getMaterialProfile(materialId);

    if (!profile) return null;

    return getSourceSet(profile.sourceSet);
}

function listMaterialProfiles() {
    return Object.values(MATERIAL_PROFILES);
}

function listSourceSets() {
    return Object.values(SOURCE_SETS);
}

function validateRegistry() {
    const errors = [];

    for (const sourceSet of Object.values(SOURCE_SETS)) {
        for (const input of REQUIRED_INPUTS) {
            if (!(input in sourceSet.maps)) {
                errors.push(
                    `Missing required ${input} input in source set ${sourceSet.id}.`
                );
            }
        }

        for (const input of OPTIONAL_INPUTS) {
            if (!(input in sourceSet.maps)) {
                errors.push(
                    `Missing optional ${input} input definition in source set ${sourceSet.id}.`
                );
            }
        }
    }

    for (const profile of Object.values(MATERIAL_PROFILES)) {
        if (!getSourceSet(profile.sourceSet)) {
            errors.push(
                `Missing source set for material ${profile.id}.`
            );
        }

        if (
            !Number.isFinite(profile.roughness) ||
            profile.roughness < 0 ||
            profile.roughness > 1
        ) {
            errors.push(
                `Invalid roughness for material ${profile.id}.`
            );
        }

        if (
            !Number.isFinite(profile.normalScale) ||
            profile.normalScale < 0
        ) {
            errors.push(
                `Invalid normal scale for material ${profile.id}.`
            );
        }

        if (
            !Number.isFinite(profile.aoStrength) ||
            profile.aoStrength < 0
        ) {
            errors.push(
                `Invalid AO strength for material ${profile.id}.`
            );
        }
    }

    return Object.freeze({
        valid: errors.length === 0,
        errors: Object.freeze(errors)
    });
}

const MATERIAL_REGISTRY = Object.freeze({
    version: MATERIAL_REGISTRY_VERSION,
    ids: MATERIAL_IDS,

    primaryInputs: PRIMARY_INPUTS,
    requiredInputs: REQUIRED_INPUTS,
    optionalInputs: OPTIONAL_INPUTS,

    sourceSets: SOURCE_SETS,
    profiles: MATERIAL_PROFILES,

    getMaterialProfile,
    getSourceSet,
    getMaterialSourceSet,

    listMaterialProfiles,
    listSourceSets,

    validate: validateRegistry
});

export {
    MATERIAL_REGISTRY_VERSION,
    MATERIAL_IDS,

    PRIMARY_INPUTS,
    REQUIRED_INPUTS,
    OPTIONAL_INPUTS,

    SOURCE_SETS,
    MATERIAL_PROFILES,

    getMaterialProfile,
    getSourceSet,
    getMaterialSourceSet,

    listMaterialProfiles,
    listSourceSets,

    validateRegistry,
    MATERIAL_REGISTRY
};

export default MATERIAL_REGISTRY;
