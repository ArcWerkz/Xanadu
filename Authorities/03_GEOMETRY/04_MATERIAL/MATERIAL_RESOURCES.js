
"use strict";

import { createMaterialBlob } from "./MATERIAL_BLOB.js";

const MATERIAL_RESOURCES_VERSION = "1.2.0";

const SOURCE_SET_IDS = Object.freeze({
    FLOOR: "SRC-FLOOR-001",
    WALL: "SRC-WALL-001"
});

const MATERIAL_TEXTURES = Object.freeze({
    floor: Object.freeze({
        name: "Beige Limestone Floor Tiles",
        page: "https://www.meshy.ai/textures/tiles/beige-limestone-tiles",
        diffuse: "./materials/textures/floor/beige-limestone-tiles-color.webp"
    }),

    wall: Object.freeze({
        name: "Mossy Stone Wall",
        page: "https://www.meshy.ai/textures/stone/mossy-stone-wall",
        diffuse: "./materials/textures/wall/mossy-stone-wall-color.webp"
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
            MATERIAL_TEXTURES.floor
        ),

        [SOURCE_SET_IDS.WALL]: createSourceSet(
            SOURCE_SET_IDS.WALL,
            MATERIAL_TEXTURES.wall
        )
    });
}

const MATERIAL_RESOURCES = Object.freeze({
    version: MATERIAL_RESOURCES_VERSION,
    sourceSetIds: SOURCE_SET_IDS,
    textures: MATERIAL_TEXTURES,
    create: createMaterialResources
});

export {
    MATERIAL_RESOURCES_VERSION,
    SOURCE_SET_IDS,
    MATERIAL_TEXTURES,
    createMaterialResources,
    MATERIAL_RESOURCES
};

export default MATERIAL_RESOURCES;
