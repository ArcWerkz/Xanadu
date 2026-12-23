
"use strict";

import { createMaterialBlob } from "./MATERIAL_BLOB.js";

const MATERIAL_RESOURCES_VERSION = "1.7.0";

const SOURCE_SET_IDS = Object.freeze({
    FLOOR: "SRC-FLOOR-001",
    START_ROOM: "SRC-START-ROOM-001",
    WALL: "SRC-WALL-001"
});

/*
 * Repository-relative texture paths.
 *
 * Paths resolve against document.baseURI so they work
 * under the Xanadu GitHub Pages project directory.
 */
const MATERIAL_TEXTURES = Object.freeze({
    floor: Object.freeze({
        name: "Paving Stones",

        diffuse: "Authorities/03_GEOMETRY/04_MATERIAL/TEXTURES/floor/PavingStones150_1K-JPG_Color.jpg",
        ao: "Authorities/03_GEOMETRY/04_MATERIAL/TEXTURES/floor/PavingStones150_1K-JPG_AmbientOcclusion.jpg",
        normal: "Authorities/03_GEOMETRY/04_MATERIAL/TEXTURES/floor/PavingStones150_1K-JPG_NormalGL.jpg",

        page: null
    }),

    startRoom: Object.freeze({
        name: "Start Room Floor",

        // Assign the future texture file here. Null keeps the standard floor fallback active.
        src: null,
        ao: null,
        normal: null,

        page: null
    }),

    wall: Object.freeze({
        name: "Splitface Stone Bricks",

        diffuse: "Authorities/03_GEOMETRY/04_MATERIAL/TEXTURES/wall/StoneBricksSplitface001_COL_2K.jpg",
        ao: "Authorities/03_GEOMETRY/04_MATERIAL/TEXTURES/wall/StoneBricksSplitface001_AO_2K.jpg",
        normal: "Authorities/03_GEOMETRY/04_MATERIAL/TEXTURES/wall/StoneBricksSplitface001_NRM_2K.jpg",

        page: null
    })
});

/*
 * Resolve a repository-relative path into a browser URL.
 */
function resolveTextureUrl(path) {
    if (
        typeof document === "undefined" ||
        !document.baseURI
    ) {
        throw new Error(
            "[XANADU] Browser document base URL is unavailable."
        );
    }

    return new URL(
        path,
        document.baseURI
    ).href;
}

/*
 * Assign a texture input when a path is available.
 *
 * Optional maps are intentionally left unassigned when
 * their paths are absent. MATERIAL_BLOB handles them as null.
 */
function assignTextureInput(blob, inputType, path, page) {
    if (
        typeof path !== "string" ||
        path.trim() === ""
    ) {
        return false;
    }

    const textureUrl = resolveTextureUrl(path);

    blob.assignInput(
        inputType,
        textureUrl,
        page
    );

    return true;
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

    assignTextureInput(
        blob,
        "diffuse",
        texture.diffuse ?? texture.src ?? null,
        texture.page
    );

    assignTextureInput(
        blob,
        "ao",
        texture.ao,
        texture.page
    );

    assignTextureInput(
        blob,
        "normal",
        texture.normal,
        texture.page
    );

    /*
     * Specular is intentionally not assigned.
     * It remains an optional null input.
     */

    return blob;
}

/*
 * Build the registered material source containers.
 *
 * MAT-PILLAR-001 reuses SRC-WALL-001 through the registry.
 * START_ROOM has its own source slot and falls back to the floor texture.
 */
function createMaterialResources() {
    return Object.freeze({
        [SOURCE_SET_IDS.FLOOR]: createSourceSet(
            SOURCE_SET_IDS.FLOOR,
            MATERIAL_TEXTURES.floor
        ),

        [SOURCE_SET_IDS.START_ROOM]: createSourceSet(
            SOURCE_SET_IDS.START_ROOM,
            MATERIAL_TEXTURES.startRoom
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
