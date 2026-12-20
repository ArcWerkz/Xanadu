
"use strict";

import * as THREE from
    "https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js";

const MATERIAL_PROCESSOR_VERSION = "1.5.0";

const MAP_TYPES = Object.freeze([
    "diffuse",
    "specular",
    "ao",
    "normal"
]);

const REQUIRED_MAP_TYPES = Object.freeze([
    "diffuse"
]);

const OPTIONAL_MAP_TYPES = Object.freeze([
    "specular",
    "ao",
    "normal"
]);

const FALLBACK_PROFILES = Object.freeze({
    floor: Object.freeze({
        filename: "xanadu-fallback-floor.png",
        color: 0x77736b,
        roughness: 0.92,
        metalness: 0.02
    }),
    masonry: Object.freeze({
        filename: "xanadu-fallback-masonry.png",
        color: 0x625a50,
        roughness: 0.96,
        metalness: 0
    })
});

const IMAGE_TYPES = Object.freeze([
    "image/png",
    "image/jpeg",
    "image/webp",
    "image/avif",
    "image/bmp"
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
        warnings: [],
        outcomes: new Map(),
        sourceBlobs: new Map(),
        sourceTextures: new Map(),
        fallbackBlobs: new Map(),
        fallbackTextures: new Map(),
        blobIds: new WeakMap(),
        nextBlobId: 1,
        acquisitionTimeout: 15000
    };

    function assertActive() {
        if (!state.active) {
            throw new Error(
                "[XANADU] Material Processor has been shut down."
            );
        }
    }

    function warn(message) {
        state.warnings.push(message);
        console.warn("[XANADU] Material warning:", message);
    }

    function getSourceIdentity(source) {
        if (typeof source === "string") {
            return `url:${source}`;
        }

        if (
            typeof Blob !== "undefined" &&
            source instanceof Blob
        ) {
            let id = state.blobIds.get(source);

            if (!id) {
                id = state.nextBlobId++;
                state.blobIds.set(source, id);
            }

            return `blob:${id}`;
        }

        if (source && typeof source === "object") {
            if (
                typeof Blob !== "undefined" &&
                source.blob instanceof Blob
            ) {
                return getSourceIdentity(source.blob);
            }

            if (typeof source.url === "string") {
                return `url:${source.url}`;
            }

            if (typeof source.source === "string") {
                return `url:${source.source}`;
            }

            if (
                typeof Blob !== "undefined" &&
                source.source instanceof Blob
            ) {
                return getSourceIdentity(source.source);
            }
        }

        throw new TypeError(
            "[XANADU] Unsupported material source resource."
        );
    }

    function inferMimeType(
        url,
        responseType,
        descriptorMimeType = null
    ) {
        const declared = String(responseType || "")
            .split(";")[0]
            .trim()
            .toLowerCase();

        if (IMAGE_TYPES.includes(declared)) {
            return declared;
        }

        const descriptorDeclared = String(
            descriptorMimeType || ""
        )
            .split(";")[0]
            .trim()
            .toLowerCase();

        if (IMAGE_TYPES.includes(descriptorDeclared)) {
            return descriptorDeclared;
        }

        let pathname = "";

        try {
            pathname = new URL(
                url,
                document.baseURI
            ).pathname;
        } catch {
            pathname = String(url).split("?")[0];
        }

        const extension = pathname
            .split(".")
            .pop()
            .toLowerCase();

        const extensionTypes = {
            png: "image/png",
            jpg: "image/jpeg",
            jpeg: "image/jpeg",
            webp: "image/webp",
            avif: "image/avif",
            bmp: "image/bmp"
        };

        return extensionTypes[extension] || null;
    }

    function validateImageBlob(blob, filename, mimeType) {
        if (!(blob instanceof Blob)) {
            throw new TypeError(
                "[XANADU] Acquired material data is not a Blob."
            );
        }

        if (blob.size <= 0) {
            throw new Error(
                `[XANADU] Image resource is empty: ${filename}.`
            );
        }

        const normalizedMime = String(
            mimeType || blob.type || ""
        ).toLowerCase();

        if (!IMAGE_TYPES.includes(normalizedMime)) {
            throw new Error(
                `[XANADU] Unsupported image MIME type "${normalizedMime}" for ${filename}.`
            );
        }

        return normalizedMime;
    }

    function createNamedImageFile(blob, filename, mimeType) {
        if (typeof File !== "undefined") {
            return new File(
                [blob],
                filename,
                {
                    type: mimeType,
                    lastModified: Date.now()
                }
            );
        }

        return new Blob(
            [blob],
            { type: mimeType }
        );
    }

    async function acquireImageBlob(
        source,
        sourceSet,
        mapType
    ) {
        if (
            typeof Blob !== "undefined" &&
            source instanceof Blob
        ) {
            const filename =
                source.name ||
                `${sourceSet.id}-${mapType}.image`;

            const mimeType = validateImageBlob(
                source,
                filename,
                source.type
            );

            return {
                blob: source,
                filename,
                mimeType,
                sourceKind: "blob",
                sourceReference: null
            };
        }

        let url = null;
        let descriptor = null;

        if (typeof source === "string") {
            url = source;
        } else if (source && typeof source === "object") {
            descriptor = source;

            if (
                typeof Blob !== "undefined" &&
                source.blob instanceof Blob
            ) {
                return acquireImageBlob(
                    source.blob,
                    sourceSet,
                    mapType
                );
            }

            url =
                typeof source.url === "string"
                    ? source.url
                    : typeof source.source === "string"
                        ? source.source
                        : null;
        }

        if (!url || !url.trim()) {
            throw new Error(
                `[XANADU] No usable image source exists for ${sourceSet.id}/${mapType}.`
            );
        }

        const controller = new AbortController();

        const timeout = setTimeout(
            () => controller.abort(),
            state.acquisitionTimeout
        );

        try {
            const response = await fetch(
                url,
                {
                    method: "GET",
                    mode: "cors",
                    credentials: "omit",
                    cache: "force-cache",
                    signal: controller.signal
                }
            );

            if (!response.ok) {
                throw new Error(
                    `HTTP ${response.status} ${response.statusText}`
                );
            }

            const responseMime =
                response.headers.get("content-type");

            const mimeType = inferMimeType(
                url,
                responseMime,
                descriptor?.mimeType
            );

            if (!mimeType) {
                throw new Error(
                    `Source did not identify a supported image format. Received: ${responseMime || "unknown MIME type"}.`
                );
            }

            const responseBlob = await response.blob();

            const normalizedBlob = new Blob(
                [responseBlob],
                { type: mimeType }
            );

            const pathname = new URL(
                url,
                document.baseURI
            ).pathname;

            const originalFilename =
                descriptor?.fileName ||
                descriptor?.filename ||
                pathname.split("/").pop() ||
                `${sourceSet.id}-${mapType}`;

            const extension =
                mimeType === "image/jpeg"
                    ? ".jpg"
                    : mimeType === "image/png"
                        ? ".png"
                        : mimeType === "image/webp"
                            ? ".webp"
                            : mimeType === "image/avif"
                                ? ".avif"
                                : ".bmp";

            const filename = /\.[a-z0-9]+$/i.test(
                originalFilename
            )
                ? originalFilename
                : `${originalFilename}${extension}`;

            validateImageBlob(
                normalizedBlob,
                filename,
                mimeType
            );

            const file = createNamedImageFile(
                normalizedBlob,
                filename,
                mimeType
            );

            console.info(
                "[XANADU] Material image acquired.",
                {
                    sourceSet: sourceSet.id,
                    mapType,
                    filename,
                    mimeType,
                    bytes: file.size
                }
            );

            return {
                blob: file,
                filename,
                mimeType,
                sourceKind: "url",
                sourceReference: url
            };

        } catch (error) {
            if (error.name === "AbortError") {
                throw new Error(
                    `Image acquisition timed out after ${state.acquisitionTimeout}ms: ${url}`
                );
            }

            throw new Error(
                `Image acquisition failed for ${url}: ${error.message}`
            );

        } finally {
            clearTimeout(timeout);
        }
    }

    /*
     * Read an input from the registered MATERIAL_BLOB container.
     *
     * MATERIAL_AUTHORITY stores the original container at:
     * sourceSet.resourceContainer
     *
     * The source set itself remains a compatibility fallback.
     */
    function resolveMaterialBlobInput(sourceSet, mapType) {
        if (!sourceSet) {
            return null;
        }

        const container =
            sourceSet.resourceContainer || sourceSet;

        if (
            typeof container.hasInput !== "function" ||
            !container.hasInput(mapType)
        ) {
            return null;
        }

        const blob =
            typeof container.getInputBlob === "function"
                ? container.getInputBlob(mapType)
                : null;

        if (
            typeof Blob !== "undefined" &&
            blob instanceof Blob
        ) {
            return blob;
        }

        const url =
            typeof container.getInputUrl === "function"
                ? container.getInputUrl(mapType)
                : null;

        const filename =
            typeof container.getInputFileName === "function"
                ? container.getInputFileName(mapType)
                : null;

        const mimeType =
            typeof container.getInputMimeType === "function"
                ? container.getInputMimeType(mapType)
                : null;

        if (typeof url === "string" && url.trim()) {
            return {
                url: url.trim(),
                fileName: filename || null,
                filename: filename || null,
                mimeType: mimeType || null
            };
        }

        const input =
            typeof container.getInput === "function"
                ? container.getInput(mapType)
                : null;

        if (
            typeof Blob !== "undefined" &&
            input instanceof Blob
        ) {
            return input;
        }

        if (input && typeof input === "object") {
            if (
                typeof Blob !== "undefined" &&
                input.blob instanceof Blob
            ) {
                return input;
            }

            if (
                typeof input.url === "string" ||
                typeof input.source === "string"
            ) {
                return {
                    ...input,
                    fileName:
                        input.fileName ||
                        input.filename ||
                        filename ||
                        null,
                    mimeType:
                        input.mimeType ||
                        mimeType ||
                        null
                };
            }
        }

        if (typeof input === "string" && input.trim()) {
            return {
                url: input.trim(),
                fileName: filename || null,
                filename: filename || null,
                mimeType: mimeType || null
            };
        }

        return null;
    }

    function resolveSource(sourceSet, mapType) {
        if (!sourceSet) {
            return null;
        }

        /*
         * Preferred path: MATERIAL_BLOB resource container.
         */
        const materialBlobInput = resolveMaterialBlobInput(
            sourceSet,
            mapType
        );

        if (materialBlobInput) {
            return materialBlobInput;
        }

        /*
         * Compatibility path: resource descriptors.
         */
        const resource = sourceSet.resources?.[mapType];

        if (resource) {
            if (
                typeof Blob !== "undefined" &&
                resource instanceof Blob
            ) {
                return resource;
            }

            if (resource.kind === "blob") {
                return (
                    resource.blob ||
                    resource.source ||
                    null
                );
            }

            if (resource.kind === "url") {
                return resource;
            }

            if (
                resource.blob instanceof Blob ||
                typeof resource.url === "string" ||
                typeof resource.source === "string"
            ) {
                return resource;
            }
        }

        /*
         * Legacy URL map support.
         */
        const url = sourceSet.maps?.[mapType];

        return typeof url === "string" && url.trim()
            ? url.trim()
            : null;
    }

    function loadTexture(url) {
        return new Promise((resolve, reject) => {
            let settled = false;

            const timeout = setTimeout(() => {
                if (settled) return;
                settled = true;

                reject(
                    new Error(
                        `Texture decoding timed out: ${url}`
                    )
                );
            }, state.acquisitionTimeout);

            loader.load(
                url,
                texture => {
                    if (settled) {
                        texture.dispose();
                        return;
                    }

                    settled = true;
                    clearTimeout(timeout);
                    resolve(texture);
                },
                undefined,
                error => {
                    if (settled) return;

                    settled = true;
                    clearTimeout(timeout);

                    reject(
                        error instanceof Error
                            ? error
                            : new Error(
                                `Texture loading failed: ${url}`
                            )
                    );
                }
            );
        });
    }

    async function loadBlobTexture(blob) {
        if (!(blob instanceof Blob)) {
            throw new TypeError(
                "[XANADU] Blob texture source is invalid."
            );
        }

        const objectUrl = URL.createObjectURL(blob);

        try {
            return await loadTexture(objectUrl);
        } finally {
            URL.revokeObjectURL(objectUrl);
        }
    }

    function seededRandom(seed) {
        let value = seed >>> 0;

        return function random() {
            value = (
                value * 1664525 + 1013904223
            ) >>> 0;

            return value / 4294967296;
        };
    }

    function canvasToBlob(canvas) {
        return new Promise((resolve, reject) => {
            canvas.toBlob(
                blob => {
                    if (!blob || blob.size === 0) {
                        reject(
                            new Error(
                                "[XANADU] Fallback image encoding failed."
                            )
                        );
                        return;
                    }

                    resolve(blob);
                },
                "image/png"
            );
        });
    }

    async function createFallbackBlob(type) {
        if (state.fallbackBlobs.has(type)) {
            return state.fallbackBlobs.get(type);
        }

        const size = 512;
        const canvas = document.createElement("canvas");

        canvas.width = size;
        canvas.height = size;

        const context = canvas.getContext("2d");

        if (!context) {
            throw new Error(
                "[XANADU] Canvas 2D context is unavailable for fallback material."
            );
        }

        const random = seededRandom(
            type === "floor" ? 18473 : 39281
        );

        if (type === "floor") {
            const tile = size / 8;

            for (let y = 0; y < size; y += tile) {
                for (let x = 0; x < size; x += tile) {
                    const dark =
                        (
                            Math.round(x / tile) +
                            Math.round(y / tile)
                        ) % 2 === 0;

                    context.fillStyle = dark
                        ? "#34353a"
                        : "#aaa69c";

                    context.fillRect(
                        x,
                        y,
                        tile,
                        tile
                    );

                    context.strokeStyle = "#201f20";
                    context.lineWidth = 3;

                    context.strokeRect(
                        x + 1,
                        y + 1,
                        tile - 2,
                        tile - 2
                    );

                    for (let line = 0; line < 5; line++) {
                        const sx = x + random() * tile;
                        const sy = y + random() * tile;

                        context.beginPath();
                        context.moveTo(sx, sy);

                        context.bezierCurveTo(
                            sx + tile * 0.2,
                            sy - tile * 0.25,
                            sx - tile * 0.2,
                            sy + tile * 0.25,
                            sx + (random() - 0.5) * tile * 0.7,
                            sy + (random() - 0.5) * tile * 0.7
                        );

                        context.strokeStyle = dark
                            ? "rgba(220,220,220,0.12)"
                            : "rgba(45,43,39,0.10)";

                        context.lineWidth =
                            0.5 + random() * 1.2;

                        context.stroke();
                    }
                }
            }

            // Mineral grain and weathering.
            for (let i = 0; i < 7000; i++) {
                const light = random() > 0.5;

                context.fillStyle = light
                    ? "rgba(235,230,215,0.10)"
                    : "rgba(15,15,18,0.09)";

                context.fillRect(
                    random() * size,
                    random() * size,
                    1 + random() * 2,
                    1 + random() * 2
                );
            }

        } else {
            // Recessed mortar bed.
            context.fillStyle = "#282725";
            context.fillRect(0, 0, size, size);

            const rows = 8;
            const rowHeight = size / rows;

            for (let row = 0; row < rows; row++) {
                let x = row % 2
                    ? -size * 0.18
                    : 0;

                while (x < size) {
                    const width =
                        size * (0.19 + random() * 0.13);

                    const inset = 3;
                    const left = x + inset;
                    const top = row * rowHeight + inset;
                    const blockWidth = width - inset * 2;
                    const blockHeight = rowHeight - inset * 2;

                    const base = Math.floor(
                        88 + random() * 39
                    );

                    context.fillStyle =
                        `rgb(${base - 5},${base - 3},${base})`;

                    context.fillRect(
                        left,
                        top,
                        blockWidth,
                        blockHeight
                    );

                    // Stone-face tonal variation.
                    for (let mark = 0; mark < 24; mark++) {
                        const bright = random() > 0.52;
                        const alpha = 0.025 + random() * 0.09;

                        context.fillStyle = bright
                            ? `rgba(230,228,220,${alpha})`
                            : `rgba(10,10,10,${alpha})`;

                        context.fillRect(
                            left + random() * blockWidth,
                            top + random() * blockHeight,
                            2 + random() * 15,
                            1 + random() * 5
                        );
                    }

                    // Fine cracks and chipped edges.
                    context.beginPath();
                    context.moveTo(
                        left + blockWidth * 0.2,
                        top + blockHeight * 0.24
                    );

                    context.lineTo(
                        left + blockWidth * 0.25,
                        top + blockHeight * 0.48
                    );

                    context.lineTo(
                        left + blockWidth * 0.18,
                        top + blockHeight * 0.64
                    );

                    context.strokeStyle =
                        "rgba(20,18,16,0.42)";

                    context.lineWidth = 1;
                    context.stroke();

                    x += width;
                }
            }

            // Dust and age.
            const wear = context.createLinearGradient(
                0,
                size * 0.5,
                0,
                size
            );

            wear.addColorStop(
                0,
                "rgba(177,151,111,0)"
            );

            wear.addColorStop(
                0.55,
                "rgba(177,151,111,0.08)"
            );

            wear.addColorStop(
                1,
                "rgba(190,163,119,0.30)"
            );

            context.fillStyle = wear;
            context.fillRect(0, 0, size, size);

            for (let i = 0; i < 1400; i++) {
                context.fillStyle =
                    `rgba(207,184,143,${random() * 0.15})`;

                context.fillRect(
                    random() * size,
                    random() * size,
                    1 + random() * 8,
                    1 + random() * 2
                );
            }
        }

        const blob = await canvasToBlob(canvas);

        state.fallbackBlobs.set(type, blob);

        console.info(
            "[XANADU] Fallback material image created.",
            {
                type,
                filename:
                    type === "floor"
                        ? FALLBACK_PROFILES.floor.filename
                        : FALLBACK_PROFILES.masonry.filename,
                mimeType: blob.type,
                bytes: blob.size
            }
        );

        return blob;
    }

    function getFallbackType(profile) {
        const identity = String(
            profile.id || profile.category || ""
        ).toLowerCase();

        return identity.includes("floor")
            ? "floor"
            : "masonry";
    }

    async function getFallbackTexture(
        sourceSet,
        mapType,
        profile
    ) {
        const fallbackType = getFallbackType(profile);

        const key =
            `fallback-texture:${fallbackType}:${mapType}`;

        if (state.fallbackTextures.has(key)) {
            return state.fallbackTextures.get(key);
        }

        const blob = await createFallbackBlob(
            fallbackType
        );

        const texture = await loadBlobTexture(blob);

        configureTexture(
            texture,
            mapType,
            profile
        );

        texture.name =
            fallbackType === "floor"
                ? "XANADU_FALLBACK_FLOOR"
                : "XANADU_FALLBACK_MASONRY";

        texture.userData = {
            xanaduFallback: true,
            xanaduFallbackType: fallbackType,
            xanaduFilename:
                fallbackType === "floor"
                    ? FALLBACK_PROFILES.floor.filename
                    : FALLBACK_PROFILES.masonry.filename,
            xanaduSourceSet: sourceSet.id
        };

        state.fallbackTextures.set(key, texture);

        cache.register(
            key,
            texture,
            {
                type: "fallback-texture",
                owned: true,
                metadata: {
                    fallbackType,
                    sourceSet: sourceSet.id,
                    mapType
                }
            }
        );

        return texture;
    }

    function configureTexture(texture, mapType, profile) {
        texture.wrapS = THREE.RepeatWrapping;
        texture.wrapT = THREE.RepeatWrapping;

        texture.repeat.set(
            profile.repeat?.x ?? (
                getFallbackType(profile) === "floor"
                    ? 2
                    : 1
            ),
            profile.repeat?.y ?? (
                getFallbackType(profile) === "floor"
                    ? 2
                    : 1
            )
        );

        texture.rotation = profile.rotation ?? 0;
        texture.center.set(0.5, 0.5);
        texture.flipY = profile.flipY ?? true;

        texture.colorSpace =
            mapType === "diffuse"
                ? THREE.SRGBColorSpace
                : THREE.NoColorSpace;

        texture.needsUpdate = true;

        return texture;
    }

    async function getSourceTexture(
        sourceSet,
        mapType,
        source
    ) {
        const identity = getSourceIdentity(source);

        const key =
            `source-texture:${sourceSet.id}:${mapType}:${identity}`;

        if (state.sourceTextures.has(key)) {
            return state.sourceTextures.get(key);
        }

        let acquired;

        if (
            typeof Blob !== "undefined" &&
            source instanceof Blob
        ) {
            acquired = await acquireImageBlob(
                source,
                sourceSet,
                mapType
            );
        } else {
            const blobKey =
                `source-blob:${sourceSet.id}:${mapType}:${identity}`;

            if (state.sourceBlobs.has(blobKey)) {
                acquired = state.sourceBlobs.get(blobKey);
            } else {
                acquired = await acquireImageBlob(
                    source,
                    sourceSet,
                    mapType
                );

                state.sourceBlobs.set(
                    blobKey,
                    acquired
                );

                cache.register(
                    blobKey,
                    acquired.blob,
                    {
                        type: "source-image-blob",
                        owned: true,
                        metadata: {
                            sourceSet: sourceSet.id,
                            mapType,
                            filename: acquired.filename,
                            mimeType: acquired.mimeType,
                            sourceReference:
                                acquired.sourceReference
                        }
                    }
                );
            }
        }

        const texture = await loadBlobTexture(
            acquired.blob
        );

        texture.userData = {
            ...texture.userData,
            xanaduSourceSet: sourceSet.id,
            xanaduMapType: mapType,
            xanaduFilename: acquired.filename,
            xanaduMimeType: acquired.mimeType,
            xanaduSourceKind: acquired.sourceKind
        };

        state.sourceTextures.set(key, texture);

        cache.register(
            key,
            texture,
            {
                type: "source-texture",
                owned: true,
                metadata: {
                    sourceSet: sourceSet.id,
                    mapType,
                    filename: acquired.filename,
                    mimeType: acquired.mimeType
                }
            }
        );

        return texture;
    }

    async function prepareMaps(sourceSet, profile) {
        const prepared = {};
        const outcomes = {};

        for (const mapType of MAP_TYPES) {
            const source = resolveSource(
                sourceSet,
                mapType
            );

            if (!source) {
                if (mapType === "diffuse") {
                    outcomes.diffuse = "fallback";

                    warn(
                        `${profile.id}: no diffuse source assigned; using fallback.`
                    );

                    prepared.diffuse =
                        await getFallbackTexture(
                            sourceSet,
                            "diffuse",
                            profile
                        );
                } else {
                    outcomes[mapType] = "missing";
                    prepared[mapType] = null;
                }

                continue;
            }

            try {
                const sourceTexture = await getSourceTexture(
                    sourceSet,
                    mapType,
                    source
                );

                const texture = sourceTexture.clone();

                configureTexture(
                    texture,
                    mapType,
                    profile
                );

                texture.userData = {
                    ...texture.userData,
                    xanaduFallback: false
                };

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
                outcomes[mapType] = "acquired";

            } catch (error) {
                const message =
                    `${profile.id}: ${mapType} acquisition failed: ` +
                    error.message;

                warn(message);

                if (mapType === "diffuse") {
                    outcomes.diffuse = "fallback";

                    prepared.diffuse =
                        await getFallbackTexture(
                            sourceSet,
                            "diffuse",
                            profile
                        );
                } else {
                    /*
                     * Optional inputs never generate fallback maps.
                     * A missing or failed optional map remains null.
                     */
                    outcomes[mapType] = "unavailable";
                    prepared[mapType] = null;
                }
            }
        }

        state.outcomes.set(
            profile.id,
            Object.freeze(outcomes)
        );

        return prepared;
    }

    function resolveSpecularMap(profile, maps) {
        if (!maps.specular) {
            return {
                colorMap: null,
                intensityMap: null
            };
        }

        switch (profile.specularInterpretation) {
            case "color":
                return {
                    colorMap: maps.specular,
                    intensityMap: null
                };

            case "intensity":
                return {
                    colorMap: null,
                    intensityMap: maps.specular
                };

            default:
                warn(
                    `${profile.id}: specular input loaded but not applied because its interpretation is undefined.`
                );

                return {
                    colorMap: null,
                    intensityMap: null
                };
        }
    }

    function createThreeMaterial(profile, maps) {
        const specular = resolveSpecularMap(
            profile,
            maps
        );

        const fallbackType = getFallbackType(profile);

        const fallbackProfile =
            fallbackType === "floor"
                ? FALLBACK_PROFILES.floor
                : FALLBACK_PROFILES.masonry;

        const material = new THREE.MeshPhysicalMaterial({
            color: profile.color ?? fallbackProfile.color,

            roughness:
                profile.roughness ??
                fallbackProfile.roughness,

            metalness:
                profile.metalness ??
                fallbackProfile.metalness,

            map: maps.diffuse || null,

            normalMap: maps.normal || null,

            normalScale: new THREE.Vector2(
                profile.normalScale ?? 1,
                profile.normalScale ?? 1
            ),

            aoMap: maps.ao || null,

            aoMapIntensity: profile.aoStrength ?? 1,

            specularColorMap: specular.colorMap,

            specularIntensityMap: specular.intensityMap,

            specularIntensity:
                profile.specularIntensity ?? 0.5
        });

        material.name = profile.id;

        const outcomes =
            state.outcomes.get(profile.id) || {};

        material.userData = {
            xanaduMaterialId: profile.id,
            xanaduSourceSet: profile.sourceSet,
            xanaduCategory: profile.category,

            xanaduPrimaryInputs: [...REQUIRED_MAP_TYPES],

            xanaduOptionalInputs: [...OPTIONAL_MAP_TYPES],

            xanaduSpecularInterpretation:
                profile.specularInterpretation || null,

            xanaduSpecularLoaded: Boolean(maps.specular),

            xanaduSpecularApplied: Boolean(
                specular.colorMap || specular.intensityMap
            ),

            xanaduAOLoaded: Boolean(maps.ao),

            xanaduNormalLoaded: Boolean(maps.normal),

            xanaduFallback: outcomes.diffuse === "fallback",

            xanaduFallbackType:
                outcomes.diffuse === "fallback"
                    ? fallbackType
                    : null,

            xanaduInputOutcomes: { ...outcomes }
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

        let maps;

        try {
            maps = await prepareMaps(
                sourceSet,
                profile
            );
        } catch (error) {
            warn(
                `${profile.id}: material preparation encountered an error; using color fallback. ${error.message}`
            );

            maps = {
                diffuse: null,
                specular: null,
                ao: null,
                normal: null
            };

            state.outcomes.set(
                profile.id,
                Object.freeze({
                    diffuse: "color-fallback",
                    specular: "unavailable",
                    ao: "unavailable",
                    normal: "unavailable"
                })
            );
        }

        const material = createThreeMaterial(
            profile,
            maps
        );

        cache.register(
            `material:${profile.id}`,
            material,
            {
                type: "pbr-material",
                owned: true,
                metadata: {
                    sourceSet: sourceSet.id,
                    materialId: profile.id,
                    fallback: Boolean(
                        material.userData.xanaduFallback
                    )
                }
            }
        );

        state.materials.set(
            profile.id,
            material
        );

        console.info(
            "[XANADU] Material prepared.",
            {
                materialId: profile.id,
                sourceSet: sourceSet.id,
                textured: Boolean(material.map),
                normalMapped: Boolean(material.normalMap),
                aoMapped: Boolean(material.aoMap),
                fallback: Boolean(
                    material.userData.xanaduFallback
                ),
                outcomes: material.userData.xanaduInputOutcomes
            }
        );

        return material;
    }

    function getMaterial(id) {
        assertActive();
        return state.materials.get(id) || null;
    }

    function getWarnings() {
        return Object.freeze([
            ...state.warnings
        ]);
    }

    function getOutcomes() {
        return Object.freeze(
            Object.fromEntries(state.outcomes)
        );
    }

    function getStatus() {
        let fallbackMaterials = 0;
        let texturedMaterials = 0;
        let normalMappedMaterials = 0;
        let aoMappedMaterials = 0;

        for (const material of state.materials.values()) {
            if (material.userData.xanaduFallback) {
                fallbackMaterials++;
            } else if (material.map) {
                texturedMaterials++;
            }

            if (material.normalMap) {
                normalMappedMaterials++;
            }

            if (material.aoMap) {
                aoMappedMaterials++;
            }
        }

        return Object.freeze({
            version: MATERIAL_PROCESSOR_VERSION,

            active: state.active,

            materialCount: state.materials.size,

            requiredInputs: [...REQUIRED_MAP_TYPES],

            optionalInputs: [...OPTIONAL_MAP_TYPES],

            sourceBlobCount: state.sourceBlobs.size,

            sourceTextureCount: state.sourceTextures.size,

            fallbackTextureCount: state.fallbackTextures.size,

            fallbackMaterials,

            texturedMaterials,

            normalMappedMaterials,

            aoMappedMaterials,

            warnings: state.warnings.length,

            outcomes: getOutcomes()
        });
    }

    function shutdown() {
        if (!state.active) return;

        state.materials.clear();
        state.warnings.length = 0;
        state.outcomes.clear();
        state.sourceBlobs.clear();
        state.sourceTextures.clear();
        state.fallbackBlobs.clear();
        state.fallbackTextures.clear();

        state.active = false;
    }

    return Object.freeze({
        createMaterial,
        getMaterial,
        getWarnings,
        getOutcomes,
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
    REQUIRED_MAP_TYPES,
    OPTIONAL_MAP_TYPES,
    FALLBACK_PROFILES,
    createMaterialProcessor,
    MATERIAL_PROCESSOR
};

export default MATERIAL_PROCESSOR;
