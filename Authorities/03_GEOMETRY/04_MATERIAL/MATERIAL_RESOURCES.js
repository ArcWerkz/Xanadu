
"use strict";

import { createMaterialBlob } from "./MATERIAL_BLOB.js";

const MATERIAL_RESOURCES_VERSION = "1.5.0";

const SOURCE_SET_IDS = Object.freeze({
    FLOOR: "SRC-FLOOR-001",
    WALL: "SRC-WALL-001"
});

/*
 * Repository-relative texture paths.
 *
 * These paths are resolved against document.baseURI so they
 * work under the Xanadu GitHub Pages project directory.
 */
const MATERIAL_TEXTURES = Object.freeze({
    floor: Object.freeze({
        name: "Paving Stones",
        path: "Authorities/03_GEOMETRY/04_MATERIAL/TEXTURES/floor/PavingStones150_1K-JPG_Color.jpg",
        page: null
    }),

    wall: Object.freeze({
        name: "Splitface Stone Bricks",
        path: "Authorities/03_GEOMETRY/04_MATERIAL/TEXTURES/wall/StoneBricksSplitface001_COL_2K.jpg",
        page: null
    })
});

/*
 * Resolve a repository-relative path into a browser URL.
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

    return new URL(
        texture.path,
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
 * Build the two material source containers.
 *
 * MAT-PILLAR-001 reuses SRC-WALL-001 through the registry.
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
 * Report the status of registered material resources.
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
    textures: MATERIAL_TEXTURES,
    create: createMaterialResources,
    getStatus
});

export {
    MATERIAL_RESOURCES_VERSION,
    SOURCE_SET_IDS,
    MATERIAL_TEXTURES,
    createMaterialResources,
    getStatus,
    MATERIAL_RESOURCES
};

export default MATERIAL_RESOURCES;
