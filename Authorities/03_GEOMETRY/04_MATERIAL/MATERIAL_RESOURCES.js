
"use strict";

import { createMaterialBlob } from "./MATERIAL_BLOB.js";

const MATERIAL_RESOURCES_VERSION = "1.4.0";

const SOURCE_SET_IDS = Object.freeze({
    FLOOR: "SRC-FLOOR-001",
    WALL: "SRC-WALL-001"
});

/*
 * Texture directories are relative to the deployed game page.
 * Subfolders inside either directory are supported.
 */
const TEXTURE_DIRECTORIES = Object.freeze({
    FLOOR: "materials/textures/floor/",
    WALL: "materials/textures/wall/"
});

/*
 * Local texture assignments.
 *
 * fileName may include nested subfolders.
 * Supported formats: JPG, JPEG, PNG, WebP, AVIF, BMP.
 */
const MATERIAL_TEXTURES = Object.freeze({
    floor: Object.freeze({
        name: "Beige Limestone Floor Tiles",
        page: "https://www.meshy.ai/textures/tiles/beige-limestone-tiles",
        directory: TEXTURE_DIRECTORIES.FLOOR,
        fileName: "beige-limestone-tiles-color.webp"
    }),

    wall: Object.freeze({
        name: "Mossy Stone Wall",
        page: "https://www.meshy.ai/textures/stone/mossy-stone-wall",
        directory: TEXTURE_DIRECTORIES.WALL,
        fileName: "mossy-stone-wall-color.webp"
    })
});

/*
 * Resolve local repository paths into browser-readable URLs.
 *
 * document.baseURI preserves the GitHub Pages project path:
 * https://arcwerkz.github.io/Xanadu/
 */
function resolveTextureUrl(texture) {
    if (
        typeof document === "undefined" ||
        !document.baseURI
    ) {
        throw new Error(
            "[XANADU] Browser document base URL is unavailable."
        );
    }

    const relativePath =
        `${texture.directory}${texture.fileName}`;

    return new URL(
        relativePath,
        document.baseURI
    ).href;
}

/*
 * Create one material source container.
 */
function createSourceSet(id, texture) {
    const blob = createMaterialBlob({
        id,
        name: texture.name,
        sourceUrl: texture.page
    });

    const textureUrl = resolveTextureUrl(texture);

    blob.assignInput(
        "diffuse",
        textureUrl,
        texture.page
    );

    return blob;
}

/*
 * Build the two source containers.
 *
 * Pillars reuse SRC-WALL-001 through the material registry.
 */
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

/*
 * Return the status of every registered material resource.
 *
 * This is the interface expected by GEOMETRY_AUTHORITY.js:
 * getStatus(state.materialBlobs)
 */
function getStatus(resources) {
    const result = {};

    for (const [sourceSetId, resource] of Object.entries(
        resources || {}
    )) {
        if (
            resource &&
            typeof resource.getStatus === "function"
        ) {
            result[sourceSetId] = resource.getStatus();
        } else {
            result[sourceSetId] = Object.freeze({
                id: sourceSetId,
                available: false,
                error: "Resource container or getStatus() is unavailable."
            });
        }
    }

    return Object.freeze(result);
}

const MATERIAL_RESOURCES = Object.freeze({
    version: MATERIAL_RESOURCES_VERSION,
    sourceSetIds: SOURCE_SET_IDS,
    textureDirectories: TEXTURE_DIRECTORIES,
    textures: MATERIAL_TEXTURES,
    create: createMaterialResources,
    getStatus
});

export {
    MATERIAL_RESOURCES_VERSION,
    SOURCE_SET_IDS,
    TEXTURE_DIRECTORIES,
    MATERIAL_TEXTURES,
    createMaterialResources,
    getStatus,
    MATERIAL_RESOURCES
};

export default MATERIAL_RESOURCES;
