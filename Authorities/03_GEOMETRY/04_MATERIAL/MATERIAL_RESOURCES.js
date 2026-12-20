
"use strict";

import {
    createMaterialBlob,
    MESHY_SOURCE,
    INPUT_TYPES
} from "./MATERIAL_BLOB.js";

const MATERIAL_RESOURCES_VERSION = "1.0.0";

const SOURCE_SET_IDS = Object.freeze({
    FLOOR: "SRC-FLOOR-001",
    WALL: "SRC-WALL-001"
});

// Image files exported from Meshy and placed in the
// corresponding TEXTURES directories.
//
// Replace .png with .jpg if the exported image is JPEG.
// These are file references, not generated image data.

const DEFAULT_FILES = Object.freeze({
    "SRC-FLOOR-001": Object.freeze({
        diffuse: "./TEXTURES/FLOOR/floor_diffuse.png",
        specular: "./TEXTURES/FLOOR/floor_specular.png",
        ao: "./TEXTURES/FLOOR/floor_ao.png"
    }),

    "SRC-WALL-001": Object.freeze({
        diffuse: "./TEXTURES/WALL/wall_diffuse.png",
        specular: "./TEXTURES/WALL/wall_specular.png",
        ao: "./TEXTURES/WALL/wall_ao.png"
    })
});

function resolveAssetUrl(path, baseUrl) {
    if (typeof path !== "string" || !path.trim()) {
        throw new TypeError(
            "[XANADU] Material resource path must be a nonempty string."
        );
    }

    let url;

    try {
        url = new URL(path.trim(), baseUrl);
    } catch {
        throw new Error(
            `[XANADU] Invalid material resource path: ${path}`
        );
    }

    if (
        url.protocol !== "http:" &&
        url.protocol !== "https:"
    ) {
        throw new Error(
            "[XANADU] Material resources must use HTTP or HTTPS."
        );
    }

    return url.href;
}

function createSourceSetBlob(sourceSetId, files, baseUrl) {
    const blob = createMaterialBlob({
        id: sourceSetId,
        name: sourceSetId,
        sourceUrl: MESHY_SOURCE
    });

    const sourceFiles = files[sourceSetId] || {};

    for (const input of INPUT_TYPES) {
        const path = sourceFiles[input];

        if (!path) {
            continue;
        }

        const url = resolveAssetUrl(path, baseUrl);

        blob.assignInput(input, url);
    }

    return blob;
}

function createMaterialResources(options = {}) {
    const baseUrl = options.baseUrl || import.meta.url;
    const files = options.files || DEFAULT_FILES;

    const resources = {
        [SOURCE_SET_IDS.FLOOR]: createSourceSetBlob(
            SOURCE_SET_IDS.FLOOR,
            files,
            baseUrl
        ),

        [SOURCE_SET_IDS.WALL]: createSourceSetBlob(
            SOURCE_SET_IDS.WALL,
            files,
            baseUrl
        )
    };

    return Object.freeze(resources);
}

function getDefaultFiles() {
    return DEFAULT_FILES;
}

function getStatus(resources) {
    const result = {};

    for (const [sourceSetId, blob] of Object.entries(resources || {})) {
        result[sourceSetId] = blob.getStatus();
    }

    return Object.freeze(result);
}

const MATERIAL_RESOURCES = Object.freeze({
    version: MATERIAL_RESOURCES_VERSION,
    sourceSetIds: SOURCE_SET_IDS,
    defaultFiles: DEFAULT_FILES,
    create: createMaterialResources,
    getDefaultFiles,
    getStatus
});

export {
    MATERIAL_RESOURCES_VERSION,
    SOURCE_SET_IDS,
    DEFAULT_FILES,
    createMaterialResources,
    getDefaultFiles,
    getStatus,
    MATERIAL_RESOURCES
};

export default MATERIAL_RESOURCES;
