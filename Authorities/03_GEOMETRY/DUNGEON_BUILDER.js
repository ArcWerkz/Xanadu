
"use strict";

const DUNGEON_BUILDER_VERSION = "1.4.0";

const DIRECTIONS = Object.freeze([
    { name: "north", dx: 0, dz: -1 },
    { name: "east", dx: 1, dz: 0 },
    { name: "south", dx: 0, dz: 1 },
    { name: "west", dx: -1, dz: 0 }
]);

function normalizeTile(tile) {
    if (!tile || !Number.isInteger(tile.x) || !Number.isInteger(tile.z)) {
        throw new TypeError(
            "[XANADU] Dungeon Builder requires integer tile coordinates."
        );
    }

    const terrain = typeof tile.terrain === "string" ? tile.terrain : "floor";

    return { x: tile.x, z: tile.z, terrain };
}

function tileKey(x, z) {
    return `${x},${z}`;
}


const MAP_IMAGE_PALETTE = Object.freeze({
    "0,0,0": "black",
    "128,128,128": "corridor",
    "128,80,45": "room",
    "216,198,160": "startRoom",
    "0,0,255": "water",
    "0,255,0": "unlocked",
    "255,0,0": "locked",
    "255,255,0": "yoma"
});

function parseMapImageData(imageData) {
    if (
        !imageData ||
        !Number.isInteger(imageData.width) ||
        !Number.isInteger(imageData.height) ||
        !imageData.data ||
        imageData.width < 9 ||
        imageData.height < 9 ||
        imageData.width % 2 !== 1 ||
        imageData.height % 2 !== 1
    ) {
        throw new TypeError(
            "[XANADU] Dungeon map image must use the v1 odd-dimension pixel format."
        );
    }

    const width = (imageData.width - 1) / 2;
    const height = (imageData.height - 1) / 2;
    const data = imageData.data;

    function colorAt(x, y) {
        const index = (y * imageData.width + x) * 4;
        if (data[index + 3] !== 255) {
            throw new Error(
                "[XANADU] Dungeon map image contains transparent pixels."
            );
        }
        return MAP_IMAGE_PALETTE[
            data[index] + "," + data[index + 1] + "," + data[index + 2]
        ] || null;
    }

    const tiles = [];
    for (let z = 0; z < height; z++) {
        for (let x = 0; x < width; x++) {
            const terrain = colorAt(2 * x + 1, 2 * z + 1);
            if (!terrain) {
                throw new Error(
                    `[XANADU] Unknown terrain color at map cell ${x},${z}.`
                );
            }
            if (terrain !== "black") {
                tiles.push({ x, z, terrain });
            }
        }
    }

    const edges = [];
    function readEdge(px, py, x, z, direction) {
        const marker = colorAt(px, py);
        if (!marker) {
            throw new Error(
                `[XANADU] Unknown edge color at image pixel ${px},${py}.`
            );
        }
        if (marker === "black") return;
        if (marker === "corridor" || marker === "room" || marker === "startRoom" || marker === "water") {
            throw new Error(
                `[XANADU] Terrain color used as an edge marker at ${px},${py}.`
            );
        }
        edges.push({ x, z, direction, type: marker });
    }

    // Horizontal edge pixels, including north and south outer boundaries.
    for (let z = 0; z < height; z++) {
        for (let edgeX = 0; edgeX <= width; edgeX++) {
            const x = edgeX === 0 ? 0 : edgeX - 1;
            const direction = edgeX === 0 ? "west" : "east";
            readEdge(2 * edgeX, 2 * z + 1, x, z, direction);
        }
    }

    // Vertical edge pixels, including east/west outer boundaries.
    for (let edgeZ = 0; edgeZ <= height; edgeZ++) {
        for (let x = 0; x < width; x++) {
            const z = edgeZ === 0 ? 0 : edgeZ - 1;
            const direction = edgeZ === 0 ? "north" : "south";
            readEdge(2 * x + 1, 2 * edgeZ, x, z, direction);
        }
    }

    // Reserved corner pixels must remain opaque black.
    for (let z = 0; z <= height; z++) {
        for (let x = 0; x <= width; x++) {
            const corner = colorAt(2 * x, 2 * z);
            if (corner !== "black") {
                throw new Error(
                    "[XANADU] Reserved map-image corner pixels must be opaque black."
                );
            }
        }
    }

    return Object.freeze({
        format: "XANADU_DUNGEON_MAP_V1",
        width,
        height,
        tiles: Object.freeze(tiles),
        edges: Object.freeze(edges)
    });
}


function parseMapObjectData(data, mapWidth, mapHeight, mapTiles = null) {
    if (!data || data.format !== "XANADU_DUNGEON_OBJECTS_V1" ||
        data.width !== mapWidth || data.height !== mapHeight ||
        !Array.isArray(data.placements)) {
        throw new TypeError("[XANADU] Dungeon object sidecar has an invalid format or map size.");
    }

    const validTypes = new Set(["torch", "chest", "pillar", "oldHag", "bossMarker", "stalkerSpawnMarker", "rustyKey", "silverKey", "bossKey"]);
    const validSlots = new Set(["center", "edge", "corner"]);
    const validDirections = new Set(["north", "east", "south", "west", "NW", "NE", "SW", "SE"]);
    const seen = new Set();

    const placements = data.placements.map((item, index) => {
        if (!item || !Number.isInteger(item.x) || !Number.isInteger(item.z) ||
            item.x < 0 || item.z < 0 || item.x >= mapWidth || item.z >= mapHeight ||
            !validTypes.has(item.type) || !validSlots.has(item.slot)) {
            throw new TypeError(`[XANADU] Invalid dungeon object placement at index ${index}.`);
        }
        const normalizedDirection = item.slot === "edge" && typeof item.direction === "string"
            ? ({
                N: "north", E: "east", S: "south", W: "west",
                north: "north", east: "east", south: "south", west: "west"
            })[item.direction] || item.direction
            : item.direction;
        const centerType = ["chest", "oldHag", "bossMarker", "stalkerSpawnMarker", "rustyKey", "silverKey", "bossKey"].includes(item.type);
        const validSlot = centerType
            ? item.slot === "center" && item.direction == null
            : item.type === "torch"
                ? item.slot === "edge" && ["north","east","south","west"].includes(normalizedDirection)
                : (item.slot === "edge" && ["north","east","south","west"].includes(normalizedDirection)) ||
                  (item.slot === "corner" && ["NW","NE","SW","SE"].includes(normalizedDirection));
        if (!validSlot) {
            throw new TypeError(`[XANADU] Invalid slot for ${item.type} placement at index ${index}.`);
        }
        if (["bossMarker", "stalkerSpawnMarker", "rustyKey", "silverKey", "bossKey"].includes(item.type)) {
            const roomTile = Array.isArray(mapTiles) && mapTiles.some(tile =>
                tile.x === item.x && tile.z === item.z && ["room", "startRoom"].includes(tile.terrain)
            );
            if (Array.isArray(mapTiles) && !roomTile) {
                throw new Error(`[XANADU] ${item.type} must be placed inside room terrain.`);
            }
        }
        const key = [item.x,item.z,item.slot,item.direction || "",item.type].join(",");
        if (seen.has(key)) throw new Error("[XANADU] Duplicate dungeon object placement.");
        seen.add(key);
        return Object.freeze({
            x:item.x,z:item.z,slot:item.slot,direction:normalizedDirection || null,type:item.type
        });
    });
    let startPosition = null;
    if (data.startPosition != null) {
        const marker = data.startPosition;
        if (!marker || !Number.isInteger(marker.x) || !Number.isInteger(marker.z) ||
            marker.x < 0 || marker.z < 0 || marker.x >= mapWidth || marker.z >= mapHeight ||
            !Number.isInteger(marker.direction ?? 0) || (marker.direction ?? 0) < 0 || (marker.direction ?? 0) > 3) {
            throw new TypeError("[XANADU] Player start position must be an in-bounds map cell with a cardinal facing.");
        }
        if (Array.isArray(mapTiles) && !mapTiles.some(tile =>
            tile.x === marker.x && tile.z === marker.z && tile.terrain === "startRoom"
        )) {
            throw new Error("[XANADU] Player start position must be placed on beige player start-room terrain.");
        }
        startPosition = Object.freeze({ x: marker.x, z: marker.z, direction: marker.direction ?? 0 });
    }
    Object.defineProperty(placements, "startPosition", {
        value: startPosition,
        enumerable: false
    });
    return Object.freeze(placements);
}

function parseMapBitmap(buffer) {
    if (!(buffer instanceof ArrayBuffer) && !ArrayBuffer.isView(buffer)) {
        throw new TypeError("[XANADU] Dungeon map BMP input must be binary data.");
    }

    const bytes = buffer instanceof ArrayBuffer
        ? new Uint8Array(buffer)
        : new Uint8Array(buffer.buffer, buffer.byteOffset, buffer.byteLength);

    if (bytes.byteLength < 54) {
        throw new Error("[XANADU] Dungeon map BMP is shorter than its headers.");
    }

    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    if (view.getUint16(0, true) !== 0x4D42) {
        throw new Error("[XANADU] Dungeon map must be a Windows BMP file.");
    }

    const pixelOffset = view.getUint32(10, true);
    const dibSize = view.getUint32(14, true);
    if (dibSize < 40 || 14 + dibSize > bytes.byteLength) {
        throw new Error("[XANADU] Dungeon map BMP requires a BITMAPINFOHEADER or later.");
    }

    const pixelWidth = view.getInt32(18, true);
    const signedHeight = view.getInt32(22, true);
    const planes = view.getUint16(26, true);
    const bitsPerPixel = view.getUint16(28, true);
    const compression = view.getUint32(30, true);

    if (
        pixelWidth < 9 ||
        signedHeight === 0 ||
        Math.abs(signedHeight) < 9 ||
        pixelWidth % 2 !== 1 ||
        Math.abs(signedHeight) % 2 !== 1
    ) {
        throw new Error("[XANADU] Dungeon map BMP must use odd dimensions of at least 9 × 9 pixels.");
    }
    if (planes !== 1 || bitsPerPixel !== 24 || compression !== 0) {
        throw new Error("[XANADU] Dungeon map BMP must be uncompressed 24-bit RGB (BI_RGB).");
    }

    const pixelHeight = Math.abs(signedHeight);
    const rowStride = Math.floor((pixelWidth * 3 + 3) / 4) * 4;
    const pixelBytes = rowStride * pixelHeight;
    if (
        pixelOffset < 14 + dibSize ||
        pixelOffset + pixelBytes > bytes.byteLength
    ) {
        throw new Error("[XANADU] Dungeon map BMP pixel data is incomplete or has an invalid offset.");
    }

    const rgba = new Uint8ClampedArray(pixelWidth * pixelHeight * 4);
    for (let y = 0; y < pixelHeight; y++) {
        const sourceY = signedHeight > 0 ? pixelHeight - 1 - y : y;
        const rowOffset = pixelOffset + sourceY * rowStride;
        for (let x = 0; x < pixelWidth; x++) {
            const source = rowOffset + x * 3;
            const target = (y * pixelWidth + x) * 4;
            rgba[target] = bytes[source + 2];
            rgba[target + 1] = bytes[source + 1];
            rgba[target + 2] = bytes[source];
            rgba[target + 3] = 255;
        }
    }

    return parseMapImageData({
        width: pixelWidth,
        height: pixelHeight,
        data: rgba
    });
}

function buildDoorRuns(edges = []) {
    const groups = new Map();
    for (const edge of edges) {
        if (edge.type !== "locked") continue;
        const direction = String(edge.direction || "").toLowerCase();
        const horizontal = direction === "north" || direction === "south";
        if (!horizontal && direction !== "east" && direction !== "west") continue;
        const axis = horizontal ? "horizontal" : "vertical";
        const fixed = direction === "north" ? edge.z : direction === "south" ? edge.z + 1 :
            direction === "west" ? edge.x : edge.x + 1;
        const start = horizontal ? edge.x : edge.z;
        const key = axis + ":" + fixed;
        if (!groups.has(key)) groups.set(key, { axis, fixed, direction, starts: [] });
        groups.get(key).starts.push(start);
    }
    const doors = [];
    for (const group of groups.values()) {
        const starts = [...new Set(group.starts)].sort((a,b) => a-b);
        let run = [];
        const flush = () => {
            if (!run.length) return;
            const width = run.length;
            doors.push(Object.freeze({
                axis: group.axis, fixed: group.fixed, direction: group.direction,
                start: run[0], width,
                doorClass: width === 1 ? "single" : width === 2 ? "double" : "grand",
                keyType: width === 1 ? "rusty" : width === 2 ? "silver" : "boss",
                segments: Object.freeze([...run])
            }));
            run = [];
        };
        for (const start of starts) {
            if (run.length && start !== run[run.length - 1] + 1) flush();
            run.push(start);
        }
        flush();
    }
    return Object.freeze(doors);
}


function createDungeonBuilder(options = {}) {
    const state = {
        initialized: true,
        lastPlan: null
    };

    const defaults = {
        tileSize: 1,
        wallHeight: 3,
        wallThickness: 0.18,
        floorThickness: 0.08
    };

    const configuration = Object.freeze({
        ...defaults,
        ...options
    });

    function buildPlan(floorTiles, planOptions = {}) {
        if (!Array.isArray(floorTiles) || floorTiles.length === 0) {
            throw new TypeError(
                "[XANADU] Dungeon Builder requires a nonempty floor tile array."
            );
        }

        const tiles = floorTiles.map(normalizeTile);
        const occupied = new Set();

        for (const tile of tiles) {
            occupied.add(tileKey(tile.x, tile.z));
        }

        if (occupied.size !== tiles.length) {
            throw new Error(
                "[XANADU] Dungeon layout contains duplicate floor tiles."
            );
        }

        const settings = {
            ...configuration,
            ...planOptions
        };

        const floors = [];
        const walls = [];

        for (const tile of tiles) {
            floors.push({
                type: "floor",
                x: tile.x,
                z: tile.z,
                terrain: tile.terrain,
                size: settings.tileSize,
                thickness: settings.floorThickness
            });

            for (const direction of DIRECTIONS) {
                const neighborKey = tileKey(
                    tile.x + direction.dx,
                    tile.z + direction.dz
                );

                if (occupied.has(neighborKey)) {
                    continue;
                }

                let x = tile.x;
                let z = tile.z;

                if (direction.name === "north") {
                    z -= settings.tileSize / 2;
                } else if (direction.name === "south") {
                    z += settings.tileSize / 2;
                } else if (direction.name === "east") {
                    x += settings.tileSize / 2;
                } else if (direction.name === "west") {
                    x -= settings.tileSize / 2;
                }

                walls.push({
                    type: "wall",
                    direction: direction.name,
                    x,
                    z,
                    tileX: tile.x,
                    tileZ: tile.z,
                    width: settings.tileSize,
                    height: settings.wallHeight,
                    thickness: settings.wallThickness
                });
            }
        }

        const plan = {
            version: DUNGEON_BUILDER_VERSION,
            tileSize: settings.tileSize,
            floorCount: floors.length,
            wallCount: walls.length,
            floors,
            walls,
            createdAt: Date.now()
        };

        state.lastPlan = plan;

        return plan;
    }


    function buildMapPlan(mapData, planOptions = {}) {
        if (
            !mapData ||
            mapData.format !== "XANADU_DUNGEON_MAP_V1" ||
            !Array.isArray(mapData.tiles) ||
            !Array.isArray(mapData.edges)
        ) {
            throw new TypeError("[XANADU] Dungeon Builder requires decoded Xanadu map data.");
        }

        const plan = buildPlan(mapData.tiles, planOptions);
        const edgeKeys = new Set(
            mapData.edges.map(edge => `${edge.x},${edge.z},${edge.direction}`)
        );

        plan.walls = plan.walls.filter(wall =>
            !edgeKeys.has(`${wall.tileX},${wall.tileZ},${wall.direction}`)
        );
        const edgePlacements = mapData.edges.map(edge => ({
            x: edge.x,
            z: edge.z,
            slot: "edge",
            direction: edge.direction,
            objectType: edge.type
        }));
        const objectPlacements = Array.isArray(mapData.placements)
            ? mapData.placements.map(placement => ({
                x: placement.x,
                z: placement.z,
                slot: placement.slot,
                direction: placement.direction || null,
                objectType: placement.type
            }))
            : [];
        plan.placements = [...edgePlacements, ...objectPlacements];
        plan.doors = buildDoorRuns(mapData.edges);
        plan.mapId = mapData.id || null;
        plan.mapWidth = mapData.width;
        plan.mapHeight = mapData.height;
        plan.placementCount = plan.placements.length;

        // Door runs are generated from consecutive red edge markers.
        // Yellow wall Yōma runs and room-sidecar markers are consumed by CORE.
        const unsupportedPlacements = edgePlacements.filter(
            placement => !["yoma", "locked", "unlocked"].includes(placement.objectType)
        );
        plan.missingObjectTypes = Object.freeze([
            ...new Set(unsupportedPlacements.map(placement => placement.objectType))
        ]);

        plan.warnings = unsupportedPlacements.length > 0
            ? Object.freeze([
                Object.freeze({
                    code: "MAP_OBJECTS_NOT_INSTANTIATED",
                    severity: "warning",
                    count: unsupportedPlacements.length,
                    objectTypes: plan.missingObjectTypes,
                    message:
                        `${unsupportedPlacements.length} map marker(s) were decoded, but their runtime instances are not implemented yet.`
                })
            ])
            : Object.freeze([]);

        state.lastPlan = plan;
        return plan;
    }

    function getLastPlan() {
        return state.lastPlan;
    }

    function getStatus() {
        return Object.freeze({
            initialized: state.initialized,
            version: DUNGEON_BUILDER_VERSION,
            hasPlan: Boolean(state.lastPlan),
            floorCount: state.lastPlan?.floorCount || 0,
            wallCount: state.lastPlan?.wallCount || 0
        });
    }

    function shutdown() {
        state.lastPlan = null;
        state.initialized = false;
    }

    return Object.freeze({
        buildPlan,
        buildMapPlan,
        parseMapImageData,
        parseMapBitmap,
        parseMapObjectData,
        buildDoorRuns,
        getLastPlan,
        getStatus,
        shutdown
    });
}

const DUNGEON_BUILDER = Object.freeze({
    version: DUNGEON_BUILDER_VERSION,
    create: createDungeonBuilder,
    parseMapImageData,
    parseMapBitmap,
    parseMapObjectData,
    buildDoorRuns
});

export {
    DUNGEON_BUILDER_VERSION,
    DIRECTIONS,
    createDungeonBuilder,
    parseMapImageData,
    parseMapBitmap,
    parseMapObjectData,
    buildDoorRuns,
    DUNGEON_BUILDER
};

export default DUNGEON_BUILDER;
