
"use strict";

import {
    createMaterialBlob,
    MESHY_SOURCE,
    INPUT_TYPES
} from "./MATERIAL_BLOB.js";

const MATERIAL_RESOURCES_VERSION = "1.1.0";

const SOURCE_SET_IDS = Object.freeze({
    FLOOR: "SRC-FLOOR-001",
    WALL: "SRC-WALL-001"
});

const MESHY_TEXTURES = Object.freeze({
    floor: Object.freeze({
        name: "Beige Limestone Floor Tiles",
        page: "https://www.meshy.ai/textures/tiles/beige-limestone-tiles",
        diffuse:
            "https://cdn.meshy.ai/landing-assets/textures/tiles/beige-limestone-tiles/beige-limestone-tiles-color.webp"
    }),

    wall: Object.freeze({
        name: "Mossy Stone Wall",
        page: "https://www.meshy.ai/textures/stone/mossy-stone-wall",
        diffuse:
            "https://cdn.meshy.ai/landing-assets/textures/stone/mossy-stone-wall/mossy-stone-wall-color.webp"
    })
});

function createSourceSet(id, texture) {
    const blob = createMaterialBlob({
        id,
        name: texture.name,
        sourceUrl: texture.page
    });

    blob.assignInput(
        "diffuse",
        texture.diffuse,
        texture.page
    );

    return blob;
}

function createMaterialResources() {
    return Object.freeze({
        [SOURCE_SET_IDS.FLOOR]: createSourceSet(
            SOURCE_SET_IDS.FLOOR,
            MESHY_TEXTURES.floor
        ),

        [SOURCE_SET_IDS.WALL]: createSourceSet(
            SOURCE_SET_IDS.WALL,
            MESHY_TEXTURES.wall
        )
    });
}

function getStatus(resources) {
    const result = {};

    for (const [id, resource] of Object.entries(resources || {})) {
        result[id] = resource.getStatus();
    }

    return Object.freeze(result);
}

const MATERIAL_RESOURCES = Object.freeze({
    version: MATERIAL_RESOURCES_VERSION,
    sourceSetIds: SOURCE_SET_IDS,
    textures: MESHY_TEXTURES,
    create: createMaterialResources,
    getStatus
});

export {
    MATERIAL_RESOURCES_VERSION,
    SOURCE_SET_IDS,
    MESHY_TEXTURES,
    createMaterialResources,
    getStatus,
    MATERIAL_RESOURCES
};

export default MATERIAL_RESOURCES;
