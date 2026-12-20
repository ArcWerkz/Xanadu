
"use strict";

const MATERIAL_BLOB_VERSION = "1.0.0";

const MESHY_SOURCE = "https://www.meshy.ai/";

const INPUT_TYPES = Object.freeze([
    "diffuse",
    "specular",
    "ao"
]);

const VALID_IMAGE_TYPES = Object.freeze([
    "image/png",
    "image/jpeg",
    "image/webp",
    "image/avif",
    "image/bmp"
]);

function createMaterialBlob(options = {}) {
    const id = options.id || createId();
    const name = options.name || id;
    const sourceUrl = options.sourceUrl || MESHY_SOURCE;

    const inputs = {
        diffuse: null,
        specular: null,
        ao: null
    };

    const references = {
        diffuse: null,
        specular: null,
        ao: null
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
        if (source instanceof Blob) {
            if (
                source.type &&
                !VALID_IMAGE_TYPES.includes(source.type)
            ) {
                throw new Error(
                    `[XANADU] Unsupported image Blob type: ${source.type}`
                );
            }

            return Object.freeze({
                kind: "blob",
                blob: source,
                mimeType: source.type || "application/octet-stream"
            });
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
                mimeType: null
            });
        }

        if (
            source &&
            typeof source === "object" &&
            typeof source.url === "string"
        ) {
            const url = source.url.trim();

            if (!isHttpUrl(url)) {
                throw new Error(
                    "[XANADU] Material source URL must use HTTP or HTTPS."
                );
            }

            return Object.freeze({
                kind: "url",
                url,
                mimeType: source.mimeType || null
            });
        }

        throw new Error(
            "[XANADU] Material input requires an image Blob or direct image URL."
        );
    }

    function assignInput(input, source, reference = null) {
        assertInput(input);

        const resource = normalizeSource(source);

        inputs[input] = resource;

        references[input] = reference
            ? String(reference)
            : resource.kind === "url"
                ? resource.url
                : null;

        return getInput(input);
    }

    function getInput(input) {
        if (!INPUT_TYPES.includes(input)) {
            throw new Error(
                `[XANADU] Unknown material input: ${input}`
            );
        }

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
            mimeType: resource.mimeType,
            reference: references[input]
        });
    }

    function getInputs() {
        return Object.freeze({
            diffuse: getInput("diffuse"),
            specular: getInput("specular"),
            ao: getInput("ao")
        });
    }

    function getInputBlob(input) {
        if (!INPUT_TYPES.includes(input)) {
            throw new Error(
                `[XANADU] Unknown material input: ${input}`
            );
        }

        const resource = inputs[input];

        return resource && resource.kind === "blob"
            ? resource.blob
            : null;
    }

    function getInputUrl(input) {
        if (!INPUT_TYPES.includes(input)) {
            throw new Error(
                `[XANADU] Unknown material input: ${input}`
            );
        }

        const resource = inputs[input];

        return resource && resource.kind === "url"
            ? resource.url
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

        return Object.freeze({
            id,
            name,
            version: MATERIAL_BLOB_VERSION,
            sealed,
            sourceUrl,
            assignedInputs: Object.freeze(assigned),
            missingInputs: Object.freeze(
                INPUT_TYPES.filter(input => inputs[input] === null)
            ),
            complete: assigned.length === INPUT_TYPES.length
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
                    url: resource.kind === "url"
                        ? resource.url
                        : null,
                    mimeType: resource.mimeType,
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
            inputs: Object.freeze(manifestInputs)
        });
    }

    function exportManifest() {
        const manifest = createManifest();

        return new Blob(
            [JSON.stringify(manifest, null, 2)],
            {
                type: "application/json"
            }
        );
    }

    function getResource(input) {
        if (!INPUT_TYPES.includes(input)) {
            throw new Error(
                `[XANADU] Unknown material input: ${input}`
            );
        }

        return inputs[input];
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
    create: createMaterialBlob
});

export {
    MATERIAL_BLOB_VERSION,
    MESHY_SOURCE,
    INPUT_TYPES,
    createMaterialBlob,
    MATERIAL_BLOB
};

export default MATERIAL_BLOB;
