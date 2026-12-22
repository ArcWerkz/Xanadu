
"use strict";

const MATERIAL_BLOB_VERSION = "1.2.0";

const MESHY_SOURCE = "https://www.meshy.ai/";

const INPUT_TYPES = Object.freeze([
    "diffuse",
    "specular",
    "ao",
    "normal"
]);

const REQUIRED_INPUTS = Object.freeze([
    "diffuse"
]);

const OPTIONAL_INPUTS = Object.freeze([
    "specular",
    "ao",
    "normal"
]);

const VALID_IMAGE_TYPES = Object.freeze({
    "image/png": ".png",
    "image/jpeg": ".jpg",
    "image/webp": ".webp",
    "image/avif": ".avif",
    "image/bmp": ".bmp"
});

function createMaterialBlob(options = {}) {
    const id = options.id || createId();
    const name = options.name || id;
    const sourceUrl = options.sourceUrl || MESHY_SOURCE;

    const inputs = {
        diffuse: null,
        specular: null,
        ao: null,
        normal: null
    };

    const references = {
        diffuse: null,
        specular: null,
        ao: null,
        normal: null
    };

    let sealed = false;

    function assertInput(input) {
        if (!INPUT_TYPES.includes(input)) {
            throw new Error(
                `[XANADU] Unsupported material input: ${input}`
            );
        }

        if (sealed) {
            throw new Error(
                "[XANADU] Material Blob is sealed for this session."
            );
        }
    }

    function normalizeSource(source) {
        if (typeof File !== "undefined" && source instanceof File) {
            return normalizeImageBlob(source, source.name);
        }

        if (typeof Blob !== "undefined" && source instanceof Blob) {
            return normalizeImageBlob(source, null);
        }

        if (typeof source === "string") {
            const url = source.trim();

            if (!isHttpUrl(url)) {
                throw new Error(
                    "[XANADU] Material source must be an HTTP or HTTPS URL."
                );
            }

            return Object.freeze({
                kind: "url",
                url,
                fileName: getFileNameFromUrl(url),
                mimeType: getMimeTypeFromUrl(url)
            });
        }

        if (source && typeof source === "object") {
            if (source.blob instanceof Blob) {
                return normalizeImageBlob(
                    source.blob,
                    source.fileName || source.name || null,
                    source.mimeType || null
                );
            }

            if (typeof source.url === "string") {
                const url = source.url.trim();

                if (!isHttpUrl(url)) {
                    throw new Error(
                        "[XANADU] Material source URL must use HTTP or HTTPS."
                    );
                }

                return Object.freeze({
                    kind: "url",
                    url,
                    fileName: source.fileName ||
                        source.name ||
                        getFileNameFromUrl(url),
                    mimeType: source.mimeType ||
                        getMimeTypeFromUrl(url)
                });
            }
        }

        throw new Error(
            "[XANADU] Material input requires an image File, Blob, or direct image URL."
        );
    }

    function normalizeImageBlob(
        blob,
        fileName = null,
        declaredMimeType = null
    ) {
        const mimeType = normalizeMimeType(
            declaredMimeType || blob.type
        );

        const resolvedFileName = normalizeFileName(
            fileName,
            mimeType
        );

        validateImageFormat(resolvedFileName, mimeType);

        return Object.freeze({
            kind: "blob",
            blob,
            fileName: resolvedFileName,
            mimeType
        });
    }

    function normalizeMimeType(value) {
        if (!value) {
            return null;
        }

        const mimeType = String(value)
            .split(";")[0]
            .trim()
            .toLowerCase();

        if (!Object.prototype.hasOwnProperty.call(
            VALID_IMAGE_TYPES,
            mimeType
        )) {
            throw new Error(
                `[XANADU] Unsupported image MIME type: ${mimeType}`
            );
        }

        return mimeType;
    }

    function normalizeFileName(fileName, mimeType) {
        let result = fileName
            ? String(fileName).trim()
            : "";

        if (!result) {
            const extension = mimeType
                ? VALID_IMAGE_TYPES[mimeType]
                : ".png";

            result = `material_texture${extension}`;
        }

        result = result.replace(/[\\/]/g, "_");

        const extension = getExtension(result);

        if (!extension && mimeType) {
            result += VALID_IMAGE_TYPES[mimeType];
        }

        return result;
    }

    function validateImageFormat(fileName, mimeType) {
        const extension = getExtension(fileName);

        const extensionTypes = {
            ".png": "image/png",
            ".jpg": "image/jpeg",
            ".jpeg": "image/jpeg",
            ".webp": "image/webp",
            ".avif": "image/avif",
            ".bmp": "image/bmp"
        };

        const extensionType = extensionTypes[extension];

        if (extension && !extensionType) {
            throw new Error(
                `[XANADU] Unsupported image file extension: ${extension}`
            );
        }

        if (
            mimeType &&
            extensionType &&
            extensionType !== mimeType
        ) {
            throw new Error(
                `[XANADU] Image filename extension ${extension} does not match MIME type ${mimeType}.`
            );
        }

        if (!mimeType && !extensionType) {
            throw new Error(
                "[XANADU] Image format could not be identified."
            );
        }
    }

    function assignInput(input, source, reference = null) {
        assertInput(input);

        const resource = normalizeSource(source);

        inputs[input] = resource;

        references[input] = reference
            ? String(reference)
            : resource.kind === "url"
                ? resource.url
                : resource.fileName;

        return getInput(input);
    }

    function getInput(input) {
        assertKnownInput(input);

        const resource = inputs[input];

        if (!resource) {
            return null;
        }

        return Object.freeze({
            kind: resource.kind,
            blob: resource.kind === "blob"
                ? resource.blob
                : null,
            url: resource.kind === "url"
                ? resource.url
                : null,
            fileName: resource.fileName || null,
            mimeType: resource.mimeType || null,
            reference: references[input]
        });
    }

    function getInputs() {
        return Object.freeze({
            diffuse: getInput("diffuse"),
            specular: getInput("specular"),
            ao: getInput("ao"),
            normal: getInput("normal")
        });
    }

    function getInputBlob(input) {
        assertKnownInput(input);

        const resource = inputs[input];

        return resource && resource.kind === "blob"
            ? resource.blob
            : null;
    }

    function getInputUrl(input) {
        assertKnownInput(input);

        const resource = inputs[input];

        return resource && resource.kind === "url"
            ? resource.url
            : null;
    }

    function getInputFileName(input) {
        assertKnownInput(input);

        const resource = inputs[input];

        return resource
            ? resource.fileName || null
            : null;
    }

    function getInputMimeType(input) {
        assertKnownInput(input);

        const resource = inputs[input];

        return resource
            ? resource.mimeType || null
            : null;
    }

    function hasInput(input) {
        if (!INPUT_TYPES.includes(input)) {
            return false;
        }

        return inputs[input] !== null;
    }

    function getStatus() {
        const assigned = INPUT_TYPES.filter(
            input => inputs[input] !== null
        );

        const missingRequired = REQUIRED_INPUTS.filter(
            input => inputs[input] === null
        );

        const missingOptional = OPTIONAL_INPUTS.filter(
            input => inputs[input] === null
        );

        return Object.freeze({
            id,
            name,
            version: MATERIAL_BLOB_VERSION,
            sealed,
            sourceUrl,

            assignedInputs: Object.freeze(assigned),

            missingInputs: Object.freeze(missingRequired),

            missingOptionalInputs: Object.freeze(
                missingOptional
            ),

            optionalInputs: OPTIONAL_INPUTS,

            complete: missingRequired.length === 0
        });
    }

    function seal() {
        if (sealed) {
            return getStatus();
        }

        sealed = true;

        return getStatus();
    }

    function createManifest() {
        const manifestInputs = {};

        for (const input of INPUT_TYPES) {
            const resource = inputs[input];

            manifestInputs[input] = resource
                ? {
                    kind: resource.kind,
                    fileName: resource.fileName || null,
                    url: resource.kind === "url"
                        ? resource.url
                        : null,
                    mimeType: resource.mimeType || null,
                    reference: references[input]
                }
                : null;
        }

        return Object.freeze({
            format: "XANADU_MATERIAL_BLOB",
            version: MATERIAL_BLOB_VERSION,
            id,
            name,
            sourceUrl,
            sealed,
            requiredInputs: REQUIRED_INPUTS,
            optionalInputs: OPTIONAL_INPUTS,
            inputs: Object.freeze(manifestInputs)
        });
    }

    function exportManifest() {
        return new Blob(
            [JSON.stringify(createManifest(), null, 2)],
            {
                type: "application/json"
            }
        );
    }

    function getResource(input) {
        assertKnownInput(input);

        return inputs[input];
    }

    function assertKnownInput(input) {
        if (!INPUT_TYPES.includes(input)) {
            throw new Error(
                `[XANADU] Unknown material input: ${input}`
            );
        }
    }

    return Object.freeze({
        id,
        name,
        version: MATERIAL_BLOB_VERSION,
        sourceUrl,

        assignInput,
        getInput,
        getInputs,
        getInputBlob,
        getInputUrl,
        getInputFileName,
        getInputMimeType,
        getResource,
        hasInput,

        getStatus,
        createManifest,
        exportManifest,
        seal
    });
}

function createId() {
    if (
        typeof crypto !== "undefined" &&
        typeof crypto.randomUUID === "function"
    ) {
        return `MATBLOB-${crypto.randomUUID()}`;
    }

    return `MATBLOB-${Date.now()}-${Math.floor(
        Math.random() * 1000000
    )}`;
}

function getExtension(fileName) {
    const index = fileName.lastIndexOf(".");

    return index >= 0
        ? fileName.slice(index).toLowerCase()
        : "";
}

function getFileNameFromUrl(value) {
    try {
        const url = new URL(value);
        const segment = url.pathname.split("/").pop();

        return segment || null;
    } catch {
        return null;
    }
}

function getMimeTypeFromUrl(value) {
    const fileName = getFileNameFromUrl(value);

    if (!fileName) {
        return null;
    }

    const extension = getExtension(fileName);

    const types = {
        ".png": "image/png",
        ".jpg": "image/jpeg",
        ".jpeg": "image/jpeg",
        ".webp": "image/webp",
        ".avif": "image/avif",
        ".bmp": "image/bmp"
    };

    return types[extension] || null;
}

function isHttpUrl(value) {
    try {
        const url = new URL(value);

        return (
            url.protocol === "https:" ||
            url.protocol === "http:"
        );
    } catch {
        return false;
    }
}

const MATERIAL_BLOB = Object.freeze({
    version: MATERIAL_BLOB_VERSION,
    source: MESHY_SOURCE,
    inputs: INPUT_TYPES,
    requiredInputs: REQUIRED_INPUTS,
    optionalInputs: OPTIONAL_INPUTS,
    create: createMaterialBlob
});

export {
    MATERIAL_BLOB_VERSION,
    MESHY_SOURCE,
    INPUT_TYPES,
    REQUIRED_INPUTS,
    OPTIONAL_INPUTS,
    createMaterialBlob,
    MATERIAL_BLOB
};

export default MATERIAL_BLOB;
