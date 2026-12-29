
"use strict";

/* =========================================================
   XANADU
   PRISON TOWER — WORLD INSTANCE

   Version: 1.7.30

   World-space texture mapping:
   - One texture repeat per world unit.
   - Continuous floor coordinates.
   - Continuous wall coordinates.
   - Dimension-aware pillar coordinates.
   - Independent geometry UVs per mesh.
   - Correct indexed-geometry UV assignment.

   The World Instance owns:
   - Scene
   - Camera
   - Renderer
   - Render loop
   - World geometry
   - World-space UV coordinates
   - Material target registration
   - Exploration movement lock

   Material Authority owns material construction
   and application.

   Movement integration:
   - Successful movement records one session step.
   - Successful movement invokes the step callback.
   - Blocked movement records nothing.
   - Turning records nothing.
   - Movement and turning are blocked during battle.

   World access:
   - getWorldRoot() exposes the world group for
     controlled attachment by other authorities.
   ========================================================= */

import * as THREE from
    "https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js";
import { createWorldActuation } from "./WORLD_ACTUATION.js";

/* =========================================================
   CANONICAL WORLD DATA
   ========================================================= */

export const WORLD_SIZE = 40;

export const START_POSITION = Object.freeze({
    x: 8,
    z: 8,
    direction: 0
});

/*
Direction:
0 = North
1 = East
2 = South
3 = West
*/

export const ROOMS = Object.freeze([
    { id: "R1", minX: 3, maxX: 13, minZ: 3, maxZ: 13 },
    { id: "R2", minX: 29, maxX: 39, minZ: 3, maxZ: 13 },
    { id: "R3", minX: 29, maxX: 39, minZ: 29, maxZ: 39 },
    { id: "R4", minX: 3, maxX: 13, minZ: 29, maxZ: 39 }
]);

export const CORRIDORS = Object.freeze([
    { id: "C1", x1: 13, x2: 29, z1: 8, z2: 8 },
    { id: "C2", x1: 34, x2: 34, z1: 13, z2: 29 },
    { id: "C3", x1: 29, x2: 13, z1: 34, z2: 34 },
    { id: "C4", x1: 8, x2: 8, z1: 29, z2: 13 }
]);

/* =========================================================
   MATERIAL IDENTIFIERS
   ========================================================= */

export const MATERIAL_IDS = Object.freeze({
    FLOOR: "MAT-FLOOR-001",
    START_ROOM: "MAT-FLOOR-START-001",
    WALL: "MAT-WALL-001",
    PILLAR: "MAT-PILLAR-001"
});

/* =========================================================
   GRID CONSTRUCTION
   ========================================================= */

function tileKey(x, z) {
    return `${x},${z}`;
}

function buildFloorSet() {
    const floors = new Set();

    for (const room of ROOMS) {
        for (let x = room.minX; x <= room.maxX; x++) {
            for (let z = room.minZ; z <= room.maxZ; z++) {
                floors.add(tileKey(x, z));
            }
        }
    }

    for (const corridor of CORRIDORS) {
        const dx = Math.sign(corridor.x2 - corridor.x1);
        const dz = Math.sign(corridor.z2 - corridor.z1);

        let x = corridor.x1;
        let z = corridor.z1;

        while (true) {
            floors.add(tileKey(x, z));

            if (x === corridor.x2 && z === corridor.z2) {
                break;
            }

            x += dx;
            z += dz;
        }
    }

    return floors;
}

export const FLOOR_SET = buildFloorSet();

/* =========================================================
   MATERIALS
   ========================================================= */

function createMaterials() {
    return {
        floorA: new THREE.MeshStandardMaterial({
            color: 0x77736b,
            roughness: 0.88,
            metalness: 0.04
        }),

        floorB: new THREE.MeshStandardMaterial({
            color: 0x393a3a,
            roughness: 0.92,
            metalness: 0.02
        }),

        wall: new THREE.MeshStandardMaterial({
            color: 0x55504a,
            roughness: 0.96
        }),

        trim: new THREE.MeshStandardMaterial({
            color: 0x81745f,
            roughness: 0.82
        }),

        pillar: new THREE.MeshStandardMaterial({
            color: 0x625a50,
            roughness: 0.9
        }),

        torch: new THREE.MeshStandardMaterial({
            color: 0xb77a38,
            emissive: 0xff8a28,
            emissiveIntensity: 2.0
        })
    };
}

/* =========================================================
   WORLD-SPACE UV MAPPING
   ========================================================= */

function applyWorldUnitUVs(geometry, meshPosition) {
    const positions = geometry.attributes.position;
    const uvs = geometry.attributes.uv;
    const indices = geometry.index;

    if (!positions || !uvs || !indices) {
        throw new Error(
            "[XANADU] World-space UV mapping requires indexed position and UV attributes."
        );
    }

    for (const group of geometry.groups) {
        const faceIndex = group.materialIndex;

        for (
            let offset = group.start;
            offset < group.start + group.count;
            offset++
        ) {
            const vertexIndex = indices.getX(offset);

            const localX = positions.getX(vertexIndex);
            const localY = positions.getY(vertexIndex);
            const localZ = positions.getZ(vertexIndex);

            const worldX = localX + meshPosition.x;
            const worldY = localY + meshPosition.y;
            const worldZ = localZ + meshPosition.z;

            let u;
            let v;

            if (faceIndex === 0 || faceIndex === 1) {
                u = worldZ;
                v = worldY;

            } else if (faceIndex === 2 || faceIndex === 3) {
                u = worldX;
                v = worldZ;

            } else {
                u = worldX;
                v = worldY;
            }

            uvs.setXY(vertexIndex, u, v);
        }
    }

    uvs.needsUpdate = true;

    geometry.computeBoundingBox();
    geometry.computeBoundingSphere();

    geometry.userData.xanaduWorldUV = true;

    return geometry;
}

function createWorldBoxGeometry(
    width,
    height,
    depth,
    position
) {
    const geometry = new THREE.BoxGeometry(
        width,
        height,
        depth
    );

    return applyWorldUnitUVs(
        geometry,
        position
    );
}

/* =========================================================
   GAME INSTANCE
   ========================================================= */

export function createWorldInstance(options = {}) {
    const canvas =
        options.canvas ||
        document.getElementById("world-canvas");

    if (!canvas) {
        throw new Error(
            "[XANADU] World canvas was not found."
        );
    }

    const previewOnly = options.previewOnly === true;
    const previewWidth = Math.max(320, Math.floor(Number(options.previewWidth) || 960));
    const previewHeight = Math.max(180, Math.floor(Number(options.previewHeight) || 540));
    const scene = new THREE.Scene();

    scene.background = new THREE.Color(0x08090b);
    scene.fog = new THREE.FogExp2(0x08090b, 0.035);

    const camera = new THREE.PerspectiveCamera(
        72,
        (previewOnly ? previewWidth / previewHeight : window.innerWidth / window.innerHeight),
        0.05,
        100
    );

    camera.position.set(0, 1.65, 0);

    const renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        alpha: false,
        preserveDrawingBuffer: previewOnly
    });

    renderer.setPixelRatio(
        previewOnly ? 1 : Math.min(window.devicePixelRatio || 1, 2)
    );

    renderer.setSize(
        previewOnly ? previewWidth : window.innerWidth,
        previewOnly ? previewHeight : window.innerHeight,
        false
    );

    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;

    /* -----------------------------------------------------
       WORLD ROOT
       ----------------------------------------------------- */

    const world = new THREE.Group();

    world.name = "XANADU_WORLD_ROOT";

    scene.add(world);

    const mapData = options.mapData || null;
    if (
        mapData &&
        (
            mapData.format !== "XANADU_DUNGEON_MAP_V1" ||
            !Array.isArray(mapData.tiles) ||
            mapData.tiles.length === 0 ||
            !Array.isArray(mapData.edges)
        )
    ) {
        throw new TypeError("[XANADU] World Instance received invalid generated map data.");
    }

    const worldTiles = mapData
        ? mapData.tiles
        : [...FLOOR_SET].map(key => {
            const [x, z] = key.split(",").map(Number);
            return { x, z, terrain: "floor" };
        });
    const worldFloorSet = new Set(
        worldTiles.map(tile => tileKey(tile.x, tile.z))
    );
    const worldTileByKey = new Map(
        worldTiles.map(tile => [tileKey(tile.x, tile.z), tile])
    );
    const mapEdgeSet = new Set(
        (mapData?.edges || []).map(edge =>
            tileKey(edge.x, edge.z) + "," + edge.direction
        )
    );
    const destroyedFalseWalls = new Set();
    const falseWallRemovedObstacles = new Map();
    const falseWallCutoutsByObstacle = new Map();
    const blockedYomaEdges = new Set(
        (mapData?.edges || [])
            .filter(edge => edge.type === "yoma")
            .map(edge => tileKey(edge.x, edge.z) + "," + edge.direction)
    );
    const doorRecords = new Map();
    const doorById = new Map();
    const chestById = new Map();
    const doorMaterials = [];
    const placementObstacles = [];
    const activeRooms = mapData ? [] : ROOMS;

    if (worldFloorSet.size !== worldTiles.length) {
        throw new Error("[XANADU] Generated map contains duplicate or invalid floor tiles.");
    }

    const materials = createMaterials();
    const authoredMarkerMaterials = [];

    /* -----------------------------------------------------
       MATERIAL TARGET REGISTRY
       ----------------------------------------------------- */

    const materialTargets = {
        [MATERIAL_IDS.FLOOR]: [],
        [MATERIAL_IDS.START_ROOM]: [],
        [MATERIAL_IDS.WALL]: [],
        [MATERIAL_IDS.PILLAR]: []
    };

    const floorTileMeshes = new Map();
    const obeliskEffects = [];
    const stalkerFootprintDecals = new Map();
    let stalkerFootprintTexture = null;
    const voidMaterials = [];
    let voidSurfaceMaterial = null;

    function registerMaterialTarget(mesh, materialId) {
        const targets = materialTargets[materialId];

        if (!targets) {
            throw new Error(
                `[XANADU] Unknown material target: ${materialId}`
            );
        }

        mesh.userData.xanaduMaterialId = materialId;

        targets.push(mesh);

        return mesh;
    }

    /* -----------------------------------------------------
       LIGHTING
       ----------------------------------------------------- */

    const ambient = new THREE.AmbientLight(
        0x7d8290,
        0.32
    );

    scene.add(ambient);

    const overhead = new THREE.HemisphereLight(
        0x667080,
        0x17110c,
        0.28
    );

    scene.add(overhead);

    /* -----------------------------------------------------
       FLOOR
       ----------------------------------------------------- */

    for (const key of worldFloorSet) {
        const [x, z] = key.split(",").map(Number);

        const position = new THREE.Vector3(
            x + 0.5,
            -0.06,
            z + 0.5
        );

        const geometry = createWorldBoxGeometry(
            1,
            0.12,
            1,
            position
        );

        const terrain = worldTileByKey.get(key)?.terrain;
        const materialId = ["startRoom", "safeRoom"].includes(terrain)
            ? MATERIAL_IDS.START_ROOM
            : MATERIAL_IDS.FLOOR;

        const tile = new THREE.Mesh(
            geometry,
            (x + z) % 2 === 0
                ? materials.floorA
                : materials.floorB
        );

        tile.name = `FLOOR_TILE_${x}_${z}`;

        tile.position.copy(position);

        tile.receiveShadow = true;

        registerMaterialTarget(
            tile,
            materialId
        );
        floorTileMeshes.set(key, tile);

        world.add(tile);
    }

    /* -----------------------------------------------------
       LOWER VOID GEOMETRY
       ----------------------------------------------------- */

    function buildVoidGeometry() {
        const voidTiles = Array.isArray(mapData?.voids) ? mapData.voids : [];
        if (!voidTiles.length) return;
        const settings = mapData.voidSettings || {};
        const depth = Number(settings.voidDepth ?? 2);
        const edgeThickness = Number(settings.voidEdgeThickness ?? 0.04);
        const presets = {
            black: [[0, "#111318"], [1, "#000000"]],
            sky: [[0, "#318BCB"], [1, "#F7FCFF"]],
            earth: [[0, "#4E9B45"], [1, "#38251B"]],
            stone: [[0, "#FFFFFF"], [1, "#777777"]],
            blood: [[0, "#080808"], [1, "#8B0000"]]
        };
        const stops = presets[settings.voidMaterial || "black"] || presets.black;
        const textureHeight = 256;
        const pixels = new Uint8Array(textureHeight * 4);
        const parsedStops = stops.map(([position, color]) => ({
            position,
            color: [parseInt(color.slice(1, 3), 16), parseInt(color.slice(3, 5), 16), parseInt(color.slice(5, 7), 16)]
        }));
        for (let row = 0; row < textureHeight; row++) {
            const t = row / (textureHeight - 1);
            let upper = parsedStops[0], lower = parsedStops[parsedStops.length - 1];
            for (let index = 0; index < parsedStops.length - 1; index++) {
                if (t >= parsedStops[index].position && t <= parsedStops[index + 1].position) {
                    upper = parsedStops[index];
                    lower = parsedStops[index + 1];
                    break;
                }
            }
            const blend = Math.max(0, Math.min(1, (t - upper.position) / (lower.position - upper.position || 1)));
            for (let channel = 0; channel < 3; channel++) {
                pixels[row * 4 + channel] = Math.round(upper.color[channel] + (lower.color[channel] - upper.color[channel]) * blend);
            }
            pixels[row * 4 + 3] = 255;
        }
        const texture = new THREE.DataTexture(pixels, 1, textureHeight, THREE.RGBAFormat);
        texture.magFilter = THREE.LinearFilter;
        texture.minFilter = THREE.LinearFilter;
        texture.wrapS = THREE.ClampToEdgeWrapping;
        texture.wrapT = THREE.ClampToEdgeWrapping;
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.needsUpdate = true;
        const material = new THREE.MeshStandardMaterial({ map: texture, roughness: 0.94, side: THREE.DoubleSide });
        voidMaterials.push(material);
        voidSurfaceMaterial = material;

        const byKey = new Map(voidTiles.map(tile => [tileKey(tile.x, tile.z), tile]));
        const visited = new Set();
        const surfaces = new THREE.Group();
        surfaces.name = "WORLD_VOID_LOWER_SURFACES";
        for (const start of voidTiles) {
            const startKey = tileKey(start.x, start.z);
            if (visited.has(startKey)) continue;
            const queue = [start], region = [];
            visited.add(startKey);
            for (let index = 0; index < queue.length; index++) {
                const current = queue[index];
                region.push(current);
                for (const [dx, dz] of [[0,-1],[1,0],[0,1],[-1,0]]) {
                    const key = tileKey(current.x + dx, current.z + dz);
                    const neighbor = byKey.get(key);
                    if (neighbor && !visited.has(key)) {
                        visited.add(key);
                        queue.push(neighbor);
                    }
                }
            }
            const minX = Math.min(...region.map(tile => tile.x));
            const maxX = Math.max(...region.map(tile => tile.x));
            const minZ = Math.min(...region.map(tile => tile.z));
            const maxZ = Math.max(...region.map(tile => tile.z));
            const spanX = Math.max(1, maxX - minX + 1);
            const spanZ = Math.max(1, maxZ - minZ + 1);
            const positions = [], uvs = [];
            for (const tile of region) {
                const left = tile.x, right = tile.x + 1, north = tile.z, south = tile.z + 1;
                const u0 = (tile.x - minX) / spanX, u1 = (tile.x + 1 - minX) / spanX;
                const v0 = (tile.z - minZ) / spanZ, v1 = (tile.z + 1 - minZ) / spanZ;
                positions.push(
                    left, -depth, north, left, -depth, south, right, -depth, north,
                    right, -depth, north, left, -depth, south, right, -depth, south
                );
                uvs.push(u0,v0, u0,v1, u1,v0, u1,v0, u0,v1, u1,v1);
            }
            const geometry = new THREE.BufferGeometry();
            geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
            geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
            geometry.computeVertexNormals();
            const mesh = new THREE.Mesh(geometry, material);
            mesh.name = "VOID_REGION_" + surfaces.children.length;
            mesh.receiveShadow = true;
            surfaces.add(mesh);
        }
        world.add(surfaces);

        // Exposed floor edges are constructed once below, using this material
        // on floor-to-void faces so the selected void gradient remains continuous.
    }

    buildVoidGeometry();

    /* -----------------------------------------------------
       EXPOSED FLOOR SIDE FACES
       ----------------------------------------------------- */

    const floorSideDepth = Math.max(0.12, Number(mapData?.voidSettings?.voidDepth ?? 2));
    const floorSideThickness = Math.max(0.01, Number(mapData?.voidSettings?.voidEdgeThickness ?? 0.04));
    const voidTileKeys = new Set((mapData?.voids || []).map(tile => tileKey(tile.x, tile.z)));
    const floorSideFaces = new THREE.Group();
    floorSideFaces.name = "WORLD_FLOOR_EXPOSED_SIDE_FACES";
    const floorSideDirections = [
        { dx: 0, dz: -1, side: "north" },
        { dx: 1, dz: 0, side: "east" },
        { dx: 0, dz: 1, side: "south" },
        { dx: -1, dz: 0, side: "west" }
    ];
    for (const tile of worldTiles) {
        const key = tileKey(tile.x, tile.z);
        const topTile = floorTileMeshes.get(key);
        const sideMaterial = topTile?.material || materials.floorA;
        for (const direction of floorSideDirections) {
            const neighborKey = tileKey(tile.x + direction.dx, tile.z + direction.dz);
            if (worldFloorSet.has(neighborKey)) continue;

            const horizontal = direction.side === "north" || direction.side === "south";
            const faceMaterial = voidTileKeys.has(neighborKey) && voidSurfaceMaterial
                ? voidSurfaceMaterial
                : sideMaterial;
            const face = new THREE.Mesh(
                new THREE.BoxGeometry(
                    horizontal ? 1 : floorSideThickness,
                    floorSideDepth,
                    horizontal ? floorSideThickness : 1
                ),
                faceMaterial
            );
            face.position.set(
                tile.x + 0.5 + direction.dx * 0.5,
                -floorSideDepth / 2,
                tile.z + 0.5 + direction.dz * 0.5
            );
            face.name = "FLOOR_SIDE_FACE_" + tile.x + "_" + tile.z + "_" + direction.side;
            face.castShadow = true;
            face.receiveShadow = true;
            if (faceMaterial === sideMaterial) {
                const terrain = worldTileByKey.get(key)?.terrain;
                registerMaterialTarget(
                    face,
                    ["startRoom", "safeRoom"].includes(terrain)
                        ? MATERIAL_IDS.START_ROOM
                        : MATERIAL_IDS.FLOOR
                );
            }
            floorSideFaces.add(face);
        }
    }
    world.add(floorSideFaces);

    /* -----------------------------------------------------
       WALL CONSTRUCTION
       ----------------------------------------------------- */

    /*
     * Walls are authored geometry, not an automatic consequence of
     * a floor boundary. Open edges remain open so platforms and recessed
     * voids stay visible across the world.
     */
    const wallHeight = Number(mapData?.wallHeight ?? 3);
    const wallThickness = 0.18;

    // Door edges and wall runs share the same grid-edge coordinates.
    // Reserve authored door openings before constructing wall spans.
    const doorOpeningEdges = new Map();
    for (const edge of mapData?.edges || []) {
        if (edge.type !== "locked" && edge.type !== "unlocked") continue;
        const direction = String(edge.direction || "").toLowerCase();
        const horizontal = direction === "north" || direction === "south";
        if (!horizontal && direction !== "east" && direction !== "west") continue;
        const axis = horizontal ? "horizontal" : "vertical";
        const fixed = direction === "north" ? edge.z : direction === "south" ? edge.z + 1 :
            direction === "west" ? edge.x : edge.x + 1;
        const start = horizontal ? edge.x : edge.z;
        const key = axis + ":" + fixed;
        if (!doorOpeningEdges.has(key)) doorOpeningEdges.set(key, []);
        doorOpeningEdges.get(key).push([start, start + 1]);
    }

    function addWallSpan(x1, z1, x2, z2, label) {
        const dx = x2 - x1;
        const dz = z2 - z1;
        const length = Math.hypot(dx, dz);
        if (length <= 0) return;
        const position = new THREE.Vector3(
            (x1 + x2) / 2,
            wallHeight / 2,
            (z1 + z2) / 2
        );
        const geometry = createWorldBoxGeometry(length, wallHeight, wallThickness, position);
        const wall = new THREE.Mesh(geometry, materials.wall);
        wall.name = label;
        wall.position.copy(position);
        wall.rotation.y = -Math.atan2(dz, dx);
        wall.castShadow = true;
        wall.receiveShadow = true;
        registerMaterialTarget(wall, MATERIAL_IDS.WALL);
        world.add(wall);
        placementObstacles.push(wall);
    }

    function rebuildFalseWallCutoutGeometry(wall, intervals) {
        const original = wall.userData?.xanaduOriginalWallGeometry;
        if (!original) return false;
        if (!original.boundingBox) original.computeBoundingBox();
        const bounds = original.boundingBox;
        const width = bounds.max.x - bounds.min.x, height = bounds.max.y - bounds.min.y, depth = bounds.max.z - bounds.min.z;
        const low = -width/2, high = width/2, floorY = -height/2, openingTop = Math.min(height/2,floorY+2);
        const sorted = intervals.map(v=>[Math.max(low,Math.min(v[0],v[1])),Math.min(high,Math.max(v[0],v[1]))]).filter(v=>v[1]-v[0]>0.0001).sort((a,b)=>a[0]-b[0]);
        const merged=[]; for(const v of sorted){const p=merged[merged.length-1];if(p&&v[0]<=p[1]+0.0001)p[1]=Math.max(p[1],v[1]);else merged.push(v.slice());}
        if(!merged.length)return false;
        const shape=new THREE.Shape();shape.moveTo(low,floorY);
        for(const v of merged){shape.lineTo(v[0],floorY);shape.lineTo(v[0],openingTop);shape.lineTo(v[1],openingTop);shape.lineTo(v[1],floorY);}
        shape.lineTo(high,floorY);shape.lineTo(high,height/2);shape.lineTo(low,height/2);shape.closePath();
        const geometry=new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:false,curveSegments:1,steps:1});geometry.translate(0,0,-depth/2);applyWorldUnitUVs(geometry,wall.position);
        const previous=wall.geometry;wall.geometry=geometry;if(previous!==original)previous.dispose?.();return true;
    }

    function addFalseWallCutout(wall,targetSegment,id) {
        if(!wall?.geometry||!targetSegment?.isMesh)return false;
        wall.updateWorldMatrix(true,false);
        targetSegment.updateWorldMatrix(true,false);
        const local=wall.worldToLocal(targetSegment.getWorldPosition(new THREE.Vector3()));
        const targetWidth=Number(targetSegment.geometry?.parameters?.width);
        if(!Number.isFinite(targetWidth)||targetWidth<=0)return false;
        if(!wall.geometry.boundingBox)wall.geometry.computeBoundingBox();
        const halfWall=(wall.geometry.boundingBox.max.x-wall.geometry.boundingBox.min.x)/2;
        const half=targetWidth/2;
        const interval=[Math.max(-halfWall,local.x-half),Math.min(halfWall,local.x+half)];
        if(interval[1]-interval[0]<=0.0001)return false;
        if(!wall.userData.xanaduOriginalWallGeometry)wall.userData.xanaduOriginalWallGeometry=wall.geometry.clone();
        const cuts=falseWallCutoutsByObstacle.get(wall)||new Map();
        const existing=cuts.get(id);
        cuts.set(id,existing?[Math.min(existing[0],interval[0]),Math.max(existing[1],interval[1])]:interval);
        falseWallCutoutsByObstacle.set(wall,cuts);
        return rebuildFalseWallCutoutGeometry(wall,[...cuts.values()]);
    }
    function addAuthoredWallSegment(x1, z1, x2, z2, label) {
        const dx = x2 - x1;
        const dz = z2 - z1;
        const horizontal = Math.abs(dz) < 1e-6;
        const vertical = Math.abs(dx) < 1e-6;
        if (!horizontal && !vertical) {
            addWallSpan(x1, z1, x2, z2, label);
            return;
        }
        const axis = horizontal ? "horizontal" : "vertical";
        const fixed = horizontal ? z1 : x1;
        const coordinateStart = horizontal ? x1 : z1;
        const coordinateEnd = horizontal ? x2 : z2;
        const low = Math.min(coordinateStart, coordinateEnd);
        const high = Math.max(coordinateStart, coordinateEnd);
        const openings = (doorOpeningEdges.get(axis + ":" + fixed) || [])
            .map(([start, end]) => [Math.max(low, start), Math.min(high, end)])
            .filter(([start, end]) => end - start > 1e-6)
            .sort((a, b) => a[0] - b[0]);
        let cursor = low;
        let spanIndex = 0;
        for (const [openingStart, openingEnd] of openings) {
            if (openingStart > cursor + 1e-6) {
                const a = cursor, b = openingStart;
                addWallSpan(
                    horizontal ? a : fixed,
                    horizontal ? fixed : a,
                    horizontal ? b : fixed,
                    horizontal ? fixed : b,
                    label + "_SPAN_" + spanIndex++
                );
            }
            cursor = Math.max(cursor, openingEnd);
        }
        if (cursor < high - 1e-6) {
            addWallSpan(
                horizontal ? cursor : fixed,
                horizontal ? fixed : cursor,
                horizontal ? high : fixed,
                horizontal ? fixed : high,
                label + "_SPAN_" + spanIndex
            );
        }
        if (!openings.length) addWallSpan(x1, z1, x2, z2, label);
    }

    for (const [index, wall] of (mapData?.walls || []).entries()) {
        if (wall.kind === "segment") {
            // Smart Trace stores grid-boundary points in the Designer's
            // tile-center coordinate space (grid intersections are -0.5).
            // Translate both axes into the runtime floor grid before door
            // interval matching and wall construction.
            addAuthoredWallSegment(
                wall.x1 + 0.5,
                wall.z1 + 0.5,
                wall.x2 + 0.5,
                wall.z2 + 0.5,
                `AUTHORED_WALL_SEGMENT_${index}`
            );
            continue;
        }

        const x = wall.x;
        const z = wall.z;
        const profiles = {
            slash: [[0.125, 0.875], [0.875, 0.125]],
            backslash: [[0.125, 0.125], [0.875, 0.875]],
            leftBracket: [[0.72, 0.125], [0.28, 0.125], [0.28, 0.875], [0.72, 0.875]],
            rightBracket: [[0.28, 0.125], [0.72, 0.125], [0.72, 0.875], [0.28, 0.875]]
        };
        const points = profiles[wall.profile];
        if (!points) continue;

        for (let point = 0; point < points.length - 1; point++) {
            addAuthoredWallSegment(
                x + points[point][0],
                z + points[point][1],
                x + points[point + 1][0],
                z + points[point + 1][1],
                `AUTHORED_WALL_${wall.profile.toUpperCase()}_${x}_${z}_${point}`
            );
        }
    }

    /* -----------------------------------------------------
       PILLARS
       ----------------------------------------------------- */

    // Observation registries must exist before pillar construction registers targets.
    const observationTargets = new Map();
    const observationTargetById = new Map();
    let activeObjectHighlight = null;
    let activeObjectHighlightId = null;
    const hintOutlineRecords = [];
    const hintRoomByTile = new Map();
    if (mapData?.tiles?.length) {
        const tileByKey = new Map(mapData.tiles.map(tile => [tileKey(tile.x, tile.z), tile]));
        const visited = new Set();
        let roomNumber = 0;
        for (const tile of mapData.tiles) {
            if (!["room", "startroom", "saferoom"].includes(String(tile.terrain || "").toLowerCase())) continue;
            const start = tileKey(tile.x, tile.z);
            if (visited.has(start)) continue;
            const roomId = "hint-room-" + (++roomNumber);
            const queue = [{ x: tile.x, z: tile.z }];
            visited.add(start);
            while (queue.length) {
                const current = queue.shift();
                hintRoomByTile.set(tileKey(current.x, current.z), roomId);
                for (const [dx, dz] of [[0,-1],[1,0],[0,1],[-1,0]]) {
                    const x = current.x + dx, z = current.z + dz, key = tileKey(x, z);
                    if (visited.has(key) || !["room", "startroom", "saferoom"].includes(String(tileByKey.get(key)?.terrain || "").toLowerCase())) continue;
                    visited.add(key);
                    queue.push({ x, z });
                }
            }
        }
    }
    function getHintRoomId(x, z) {
        const candidates = [[Math.floor(x),Math.floor(z)],[Math.floor(x)-1,Math.floor(z)],[Math.floor(x)+1,Math.floor(z)],[Math.floor(x),Math.floor(z)-1],[Math.floor(x),Math.floor(z)+1]];
        for (const [tx,tz] of candidates) {
            const roomId = hintRoomByTile.get(tileKey(tx,tz));
            if (roomId) return roomId;
        }
        return null;
    }
    let hintGlowTexture = null;
    function getHintGlowTexture() {
        if (hintGlowTexture) return hintGlowTexture;
        const canvas = document.createElement("canvas");
        canvas.width = 128;
        canvas.height = 128;
        const context = canvas.getContext("2d");
        const gradient = context.createRadialGradient(64, 64, 8, 64, 64, 62);
        gradient.addColorStop(0, "rgba(232,215,181,0.42)");
        gradient.addColorStop(0.42, "rgba(232,215,181,0.20)");
        gradient.addColorStop(1, "rgba(232,215,181,0)");
        context.fillStyle = gradient;
        context.fillRect(0, 0, 128, 128);
        hintGlowTexture = new THREE.CanvasTexture(canvas);
        hintGlowTexture.colorSpace = THREE.SRGBColorSpace;
        return hintGlowTexture;
    }
    function addHintOutline(object, x, z) {
        const bounds = new THREE.Box3().setFromObject(object);
        if (bounds.isEmpty()) return;
        const size = bounds.getSize(new THREE.Vector3());
        const center = bounds.getCenter(new THREE.Vector3());
        const rings = [
            { expand: 0.035, opacity: 0.20 },
            { expand: 0.10, opacity: 0.075 },
            { expand: 0.19, opacity: 0.025 }
        ];
        const outlines = rings.map(({ expand, opacity }, index) => {
            const expanded = bounds.clone().expandByScalar(expand);
            const outline = new THREE.Box3Helper(expanded, 0xe8d7b5);
            outline.material.transparent = true;
            outline.material.opacity = opacity;
            outline.material.depthTest = false;
            outline.material.depthWrite = false;
            outline.renderOrder = 10 + index;
            world.add(outline);
            return outline;
        });
        const glow = new THREE.Sprite(new THREE.SpriteMaterial({
            map: getHintGlowTexture(),
            color: 0xe8d7b5,
            transparent: true,
            opacity: 0.22,
            depthTest: false,
            depthWrite: false,
            blending: THREE.AdditiveBlending
        }));
        glow.position.copy(center);
        glow.scale.set(
            Math.max(size.x, size.z, 0.55) * 1.9,
            Math.max(size.y, 0.65) * 1.25,
            1
        );
        glow.renderOrder = 9;
        world.add(glow);
        hintOutlineRecords.push({
            outlines,
            glow,
            roomId: getHintRoomId(x, z)
        });
    }
    function refreshHintOutlines() {
        const roomId = getHintRoomId(player.x, player.z);
        for (const record of hintOutlineRecords) {
            const visible = Boolean(roomId && roomId === record.roomId);
            for (const outline of record.outlines) outline.visible = visible;
            record.glow.visible = visible;
        }
    }

    const occupiedTiles = new Set();

    const pillarWidth = 0.62;
    const pillarHeight = 3.25;
    const pillarDepth = 0.62;

    function addPillar(x, z, slot = "center", direction = null) {
        let px = x + 0.5;
        let pz = z + 0.5;

        if (slot === "edge") {
            if (direction === "north") pz = z + 0.42;
            else if (direction === "south") pz = z + 1 - 0.42;
            else if (direction === "west") px = x + 0.42;
            else if (direction === "east") px = x + 1 - 0.42;
        } else if (slot === "corner") {
            if (direction === "NW") { px = x; pz = z; }
            else if (direction === "NE") { px = x + 1; pz = z; }
            else if (direction === "SW") { px = x; pz = z + 1; }
            else if (direction === "SE") { px = x + 1; pz = z + 1; }
        }

        const position = new THREE.Vector3(
            px,
            pillarHeight / 2,
            pz
        );

        const geometry = createWorldBoxGeometry(
            pillarWidth,
            pillarHeight,
            pillarDepth,
            position
        );

        const pillar = new THREE.Mesh(geometry, materials.pillar);
        pillar.name = `PILLAR_${x}_${z}_${slot}_${direction || "center"}`;
        pillar.position.copy(position);
        pillar.castShadow = true;
        pillar.receiveShadow = true;

        registerMaterialTarget(pillar, MATERIAL_IDS.PILLAR);
        world.add(pillar);
        placementObstacles.push(pillar);
        registerObservationTarget({id:pillar.name,type:"pillar",object:pillar,x,z,label:"Pillar",metadata:{slot,direction},describe:()=>"A stone pillar stands here."});

        if (slot === "center") occupiedTiles.add(tileKey(x, z));
    }

    if (mapData) {
        for (const placement of mapData.placements || []) {
            if (placement.type === "pillar") {
                addPillar(
                    placement.x,
                    placement.z,
                    placement.slot,
                    placement.direction
                );
            }
        }
    } else {
        for (const room of activeRooms) {
            const positions = [
                [room.minX + 2, room.minZ + 2],
                [room.maxX - 2, room.minZ + 2],
                [room.maxX - 2, room.maxZ - 2],
                [room.minX + 2, room.maxZ - 2]
            ];
            for (const [x, z] of positions) addPillar(x, z);
        }
    }

    /* -----------------------------------------------------
       AUTHORED PREVIEW OBJECT MARKERS
       ----------------------------------------------------- */

    if (mapData && previewOnly) {
        const markerColors = {
            bossMarker: 0xb72f39,
            oldHag: 0x8750b7,
            stalkerSpawnMarker: 0xa84fce,
            stalkerMimicChestMarker: 0xc17bd1,
            rustyKey: 0xb56c35,
            silverKey: 0xc5cbd2,
            bossKey: 0xe1b82e,
            obelisk: 0x17191d
        };
        const markerMaterials = new Map();
        const markerMaterial = type => {
            if (!markerMaterials.has(type)) {
                const material = new THREE.MeshStandardMaterial({
                    color: markerColors[type],
                    roughness: 0.5,
                    metalness: type.toLowerCase().includes("key") ? 0.68 : 0.12,
                    emissive: markerColors[type],
                    emissiveIntensity: type === "bossMarker" ? 0.18 : 0.06
                });
                markerMaterials.set(type, material);
                authoredMarkerMaterials.push(material);
            }
            return markerMaterials.get(type);
        };
        const addMarkerPart = (group, geometry, material, x, y, z, scale = null) => {
            const mesh = new THREE.Mesh(geometry, material);
            mesh.position.set(x, y, z);
            if (scale) mesh.scale.set(scale[0], scale[1], scale[2]);
            group.add(mesh);
        };
        for (const placement of mapData.placements || []) {
            const type = placement.type;
            if (!Object.prototype.hasOwnProperty.call(markerColors, type) || placement.slot !== "center") continue;
            const material = markerMaterial(type);
            const marker = new THREE.Group();
            marker.name = "AUTHORED_" + type.toUpperCase() + "_" + placement.x + "_" + placement.z;
            if (type === "bossMarker") {
                addMarkerPart(marker, new THREE.SphereGeometry(0.28, 12, 10), material, 0, 0.78, 0, [1, 0.88, 0.72]);
                const horns = new THREE.ConeGeometry(0.105, 0.34, 7);
                for (const side of [-1, 1]) {
                    const horn = new THREE.Mesh(horns, material);
                    horn.position.set(side * 0.22, 1.02, 0);
                    horn.rotation.z = side * -0.48;
                    marker.add(horn);
                }
            } else if (type === "obelisk") {
                addMarkerPart(marker, new THREE.ConeGeometry(0.34, 1.35, 4), material, 0, 0.68, 0);
            } else if (type === "oldHag") {
                addMarkerPart(marker, new THREE.CylinderGeometry(0.2, 0.28, 0.62, 8), material, 0, 0.38, 0);
                addMarkerPart(marker, new THREE.SphereGeometry(0.19, 10, 8), material, 0, 0.84, 0);
            } else if (type === "stalkerSpawnMarker") {
                addMarkerPart(marker, new THREE.OctahedronGeometry(0.38, 0), material, 0, 0.55, 0);
            } else if (type === "stalkerMimicChestMarker") {
                addMarkerPart(marker, new THREE.BoxGeometry(0.48, 0.34, 0.42), material, 0, 0.28, 0);
                addMarkerPart(marker, new THREE.BoxGeometry(0.5, 0.12, 0.44), material, 0, 0.51, 0);
            } else {
                addMarkerPart(marker, new THREE.TorusGeometry(0.14, 0.045, 6, 12), material, 0, 0.82, 0);
                addMarkerPart(marker, new THREE.BoxGeometry(0.07, 0.5, 0.07), material, 0.16, 0.55, 0);
                addMarkerPart(marker, new THREE.BoxGeometry(0.16, 0.07, 0.07), material, 0.22, 0.34, 0);
            }
            marker.position.set(placement.x + 0.5, 0, placement.z + 0.5);
            world.add(marker);
        }
    }

    /* -----------------------------------------------------
       LOOT CHESTS
       ----------------------------------------------------- */

    const chestMaterials = {
        cluster: new THREE.MeshStandardMaterial({ color: 0x52634a, roughness: 0.48, metalness: 0.18, emissive: 0x18351c, emissiveIntensity: 0.42 }),
        mimic: new THREE.MeshStandardMaterial({ color: 0x59456c, roughness: 0.48, metalness: 0.18, emissive: 0x301044, emissiveIntensity: 0.42 })
    };

    const chestPositions = [];
    const inspectableTargets = new Map();

    const deceptionByTarget = new Map((mapData?.deceptions || []).map(entry => [entry.target, entry.state]));
    function getDeception(target) { return deceptionByTarget.get(target) || null; }

    function registerObservationTarget({ id, type, object, x, z, label, describe, metadata = null }) {
        if (typeof id !== "string" || !id.trim() || !(object instanceof THREE.Object3D) || !Number.isInteger(x) || !Number.isInteger(z) || typeof label !== "string" || typeof describe !== "function") throw new TypeError("[XANADU] Observation targets require an ID, Object3D, grid position, label, and description provider.");
        if (observationTargets.has(object) || observationTargetById.has(id)) throw new Error("[XANADU] Duplicate observation target: " + id);
        object.userData.xanaduObservationId = id;
        const record = { id, type, object, x, z, label, describe, action: null, metadata: metadata && typeof metadata === "object" ? { ...metadata } : null };
        observationTargets.set(object, record); observationTargetById.set(id, object); return id;
    }
    function removeObservationTarget(id) {
        const object = observationTargetById.get(id); if (!object) return false;
        if (activeObjectHighlightId === id && activeObjectHighlight) { world.remove(activeObjectHighlight); activeObjectHighlight.geometry?.dispose?.(); activeObjectHighlight.material?.dispose?.(); activeObjectHighlight = null; activeObjectHighlightId = null; }
        observationTargetById.delete(id); return observationTargets.delete(object);
    }

    function registerInspectableTarget({ id, type = "event", x, z, direction = null, inspect }) {
        if (typeof id !== "string" || !id.trim() || !Number.isInteger(x) ||
            !Number.isInteger(z) || typeof inspect !== "function" ||
            (direction !== null && !["north", "east", "south", "west"].includes(direction))) {
            throw new TypeError("[XANADU] Inspectable targets require an ID, integer grid position, optional cardinal facing, and inspect handler.");
        }
        if (inspectableTargets.has(id)) {
            throw new Error("[XANADU] Duplicate inspectable target: " + id);
        }
        inspectableTargets.set(id, { id, type, x, z, direction, inspect });
        return id;
    }

    function buildLockedDoors() {
        const groups = new Map();
        for (const edge of mapData?.edges || []) {
            if (edge.type !== "locked" && edge.type !== "unlocked") continue;
            const direction = String(edge.direction || "").toLowerCase();
            const horizontal = direction === "north" || direction === "south";
            if (!horizontal && direction !== "east" && direction !== "west") continue;
            const axis = horizontal ? "horizontal" : "vertical";
            const fixed = direction === "north" ? edge.z : direction === "south" ? edge.z + 1 :
                direction === "west" ? edge.x : edge.x + 1;
            const start = horizontal ? edge.x : edge.z;
            const groupKey = edge.type + ":" + axis + ":" + fixed;
            if (!groups.has(groupKey)) groups.set(groupKey, { axis, fixed, direction, edgeType: edge.type, starts: [] });
            groups.get(groupKey).starts.push(start);
        }

        const material = new THREE.MeshStandardMaterial({ color: 0x3b2118, roughness: 0.88, metalness: 0.08 });
        doorMaterials.push(material);
        for (const group of groups.values()) {
            const starts = [...new Set(group.starts)].sort((a,b) => a-b);
            let run = [];
            const createRun = () => {
                if (!run.length) return;
                const width = run.length;
                const doorClass = width === 1 ? "single" : width === 2 ? "double" : "grand";
                const keyType = group.edgeType === "locked" ? (width === 1 ? "rusty" : width === 2 ? "silver" : "boss") : null;
                const frameDepth = wallThickness;
                const jambWidth = 0.16;
                const headerHeight = Math.min(0.18, wallHeight * 0.2);
                const doorHeight = Math.max(0.5, wallHeight - headerHeight);
                const centerAlong = run[0] + width / 2;
                const centerX = group.axis === "horizontal" ? centerAlong : group.fixed;
                const centerZ = group.axis === "horizontal" ? group.fixed : centerAlong;

                const addDoorFramePart = (partWidth, partHeight, partDepth, x, y, z, suffix) => {
                    const frame = new THREE.Mesh(
                        new THREE.BoxGeometry(partWidth, partHeight, partDepth),
                        materials.wall
                    );
                    frame.name = "DOOR_FRAME_" + group.axis + "_" + group.fixed + "_" + run[0] + "_" + suffix;
                    frame.position.set(x, y, z);
                    frame.castShadow = true;
                    frame.receiveShadow = true;
                    registerMaterialTarget(frame, MATERIAL_IDS.WALL);
                    world.add(frame);
                    placementObstacles.push(frame);
                };

                if (group.axis === "horizontal") {
                    addDoorFramePart(jambWidth, wallHeight, frameDepth, run[0] + jambWidth / 2, wallHeight / 2, group.fixed, "LEFT_JAMB");
                    addDoorFramePart(jambWidth, wallHeight, frameDepth, run[0] + width - jambWidth / 2, wallHeight / 2, group.fixed, "RIGHT_JAMB");
                    addDoorFramePart(width, headerHeight, frameDepth, centerX, wallHeight - headerHeight / 2, group.fixed, "HEADER");
                } else {
                    addDoorFramePart(frameDepth, wallHeight, jambWidth, group.fixed, wallHeight / 2, run[0] + jambWidth / 2, "NORTH_JAMB");
                    addDoorFramePart(frameDepth, wallHeight, jambWidth, group.fixed, wallHeight / 2, run[0] + width - jambWidth / 2, "SOUTH_JAMB");
                    addDoorFramePart(frameDepth, headerHeight, width, group.fixed, wallHeight - headerHeight / 2, centerZ, "HEADER");
                }

                const thickness = 0.14;
                const panelWidth = Math.max(0.25, width - jambWidth * 2);
                const geometry = group.axis === "horizontal"
                    ? new THREE.BoxGeometry(panelWidth, doorHeight, thickness)
                    : new THREE.BoxGeometry(thickness, doorHeight, panelWidth);
                const mesh = new THREE.Mesh(geometry, material);
                mesh.name = group.edgeType.toUpperCase() + "_" + doorClass.toUpperCase() + "_DOOR_" + group.axis + "_" + group.fixed + "_" + run[0];
                mesh.position.set(centerX, doorHeight / 2, centerZ);
                mesh.castShadow = true;
                mesh.receiveShadow = true;
                world.add(mesh);
                placementObstacles.push(mesh);

                const edgeSide = ({north:"N",east:"E",south:"S",west:"W"})[group.direction];
                const deceptionState = run.map(start => { const x=group.axis==="horizontal"?start:(group.direction==="west"?group.fixed:group.fixed-1); const z=group.axis==="horizontal"?(group.direction==="north"?group.fixed:group.fixed-1):start; return getDeception("e:"+x+","+z+","+edgeSide); }).find(Boolean) || null;
                const door = { id: mesh.name, mesh, width, doorClass, keyType, unlocked: group.edgeType === "unlocked", opened: false, damaged:false, deceptionState };
                doorById.set(door.id, door);
                const observationType = ({falseDoor:"false_door",boobyTrappedDoor:"booby_trapped_door",magicallySealedDoor:"magically_sealed_door"})[deceptionState] || "locked_door";
                const observationLabel = ({falseDoor:"False Door",boobyTrappedDoor:"Booby Trapped Door",magicallySealedDoor:"Magically Sealed Door"})[deceptionState] || (door.unlocked ? "Unlocked door" : "Locked door");
                registerObservationTarget({ id: door.id, type: observationType, object: mesh, x: Math.floor(mesh.position.x), z: Math.floor(mesh.position.z), label: observationLabel, metadata:{doorId:door.id,deceptionState,doorClass,keyType:door.keyType,unlocked:door.unlocked}, describe: () => door.opened ? "The doorway stands open." : door.damaged ? "The door has been damaged and is now blocked." : deceptionState==="falseDoor" ? "A deceptive doorway conceals its true nature." : deceptionState==="boobyTrappedDoor" ? "The door is trapped. It may open cleanly or become blocked when picked." : deceptionState==="magicallySealedDoor" ? "A magical seal resists the doorway." : door.unlocked ? "An unlocked door stands closed." : "A locked door blocks the way. Its surface is worn and unwelcoming." });
                if(["falseDoor","boobyTrappedDoor","magicallySealedDoor"].includes(deceptionState)) addHintOutline(mesh, Math.floor(mesh.position.x), Math.floor(mesh.position.z));

                const direction = group.direction;
                const opposite = { north: "south", east: "west", south: "north", west: "east" }[direction];
                const delta = { north: [0,-1], east: [1,0], south: [0,1], west: [-1,0] }[direction];
                for (const start of run) {
                    let x, z;
                    if (group.axis === "horizontal") {
                        x = start;
                        z = direction === "north" ? group.fixed : group.fixed - 1;
                    } else {
                        x = direction === "west" ? group.fixed : group.fixed - 1;
                        z = start;
                    }
                    doorRecords.set(tileKey(x,z) + "," + direction, door);
                    doorRecords.set(tileKey(x + delta[0],z + delta[1]) + "," + opposite, door);

                    const inspectMessage = () => {
                        if (door.opened) return "The " + doorClass + " door stands open.";
                        if (door.unlocked) return "The " + doorClass + " door is unlocked and ready to open.";
                        const description = doorClass === "single" ? "A narrow doorway" :
                            doorClass === "double" ? "A broad pair of doors" : "An immense, towering doorway";
                        return description + " blocks the way. A menacing presence stirs beyond it.";
                    };
                    registerInspectableTarget({
                        id: mesh.name + "-inspect-forward-" + start,
                        type: observationType,
                        x: x + delta[0], z: z + delta[1], direction,
                        inspect: () => ({ message: inspectMessage(), doorId: door.id, doorClass, keyType: door.keyType, unlocked: door.unlocked, opened: door.opened, deceptionState })
                    });
                    registerInspectableTarget({
                        id: mesh.name + "-inspect-reverse-" + start,
                        type: observationType,
                        x, z, direction: opposite,
                        inspect: () => ({ message: inspectMessage(), doorId: door.id, doorClass, keyType: door.keyType, unlocked: door.unlocked, opened: door.opened })
                    });
                }
                run = [];
            };
            for (const start of starts) {
                if (run.length && start !== run[run.length - 1] + 1) createRun();
                run.push(start);
            }
            createRun();
        }
    }

    buildLockedDoors();

    function updateInspectableTarget(id, x, z) {
        if (!Number.isInteger(x) || !Number.isInteger(z)) {
            throw new TypeError("[XANADU] Inspectable target updates require integer grid coordinates.");
        }
        const target = inspectableTargets.get(id);
        if (!target) return false;
        target.x = x;
        target.z = z;
        return true;
    }

    function removeInspectableTarget(id) {
        return inspectableTargets.delete(id);
    }

    const CHEST_SCALE = 0.5;
    function depleteChest(chestState) {
        if (!chestState || chestState.destroyed || chestState.empty) return false;
        chestState.opened = true;
        chestState.empty = true;
        chestState.glow.intensity = 0;
        return true;
    }

    function createChestCluster(material) {
        const cluster = new THREE.Group(), cubeSize = 0.21, spacing = 0.105;
        for (let ix=0;ix<3;ix++) for(let iy=0;iy<3;iy++) for(let iz=0;iz<3;iz++) {
            const cube=new THREE.Mesh(new THREE.BoxGeometry(cubeSize,cubeSize,cubeSize),material);
            cube.position.set((ix-1)*(cubeSize+spacing),(iy-1)*(cubeSize+spacing),(iz-1)*(cubeSize+spacing));
            cube.castShadow=true; cube.receiveShadow=true; cluster.add(cube);
        }
        return cluster;
    }

    function addChest(x,z,id,lootSettings={}) {
        if(occupiedTiles.has(tileKey(x,z))) throw new Error(`[XANADU] Loot chest position ${id} is obstructed.`);
        const chest=new THREE.Group(); chest.name=`LOOT_CHEST_${id}`;
        chest.scale.setScalar(CHEST_SCALE);
        const cluster=createChestCluster(chestMaterials.cluster); chest.add(cluster);
        const glow=new THREE.PointLight(0x4caa59,0.48,1.3,2); chest.add(glow);
        chest.position.set(x+0.5,1.38,z+0.5); world.add(chest); placementObstacles.push(chest);
        const chestState={opened:false,empty:false,destroyed:false,dynamic:false,chest,cluster,glow,x,z,lootSettings:{...lootSettings},spinDirection:1,floatPhase:Math.random()*Math.PI*2,floorY:0.21,settled:false,lastFrameTime:null};
        chestById.set(id,chestState);
        const deceptionState=getDeception("p:"+x+","+z+",center,,chest");
        registerObservationTarget({id:"loot_chest_"+id,type:deceptionState==="boobyTrappedChest"?"booby_trapped_chest":"loot_chest",object:chest,x,z,label:deceptionState==="boobyTrappedChest"?"Booby Trapped Chest":"Chest",metadata:{chestId:id,deceptionState},describe:()=>chestState.empty?"A cube cluster rests inert on the floor.":deceptionState==="boobyTrappedChest"?"A suspicious chest waits to be disarmed.":"A floating cluster of small green-lit cubes turns slowly in the air."});
        if(deceptionState==="boobyTrappedChest") addHintOutline(chest, x, z);
        registerInspectableTarget({id:"loot_chest_"+id,type:deceptionState==="boobyTrappedChest"?"booby_trapped_chest":"loot_chest",x,z,inspect(){
            if(deceptionState==="boobyTrappedChest")return {message:"A booby-trapped instance chest must be disarmed with the Eye."};
            if(chestState.opened)return {opened:false,alreadyOpened:true,roomId:id,accessoryType:lootSettings.accessoryType||"random",accessoryRarity:lootSettings.accessoryRarity||"random"};
            depleteChest(chestState);
            return {opened:true,alreadyOpened:false,roomId:id,accessoryType:lootSettings.accessoryType||"random",accessoryRarity:lootSettings.accessoryRarity||"random"};
        }});
        occupiedTiles.add(tileKey(x,z)); chestPositions.push(Object.freeze({chestId:id,x,z})); return chest;
    }

    function addObelisk(x, z, id) {
        if (!Number.isInteger(x) || !Number.isInteger(z) || typeof id !== "string" || !id.trim()) {
            throw new TypeError("[XANADU] Obelisk requires integer tile coordinates and an ID.");
        }
        const group = new THREE.Group();
        group.name = "OBELISK_" + id;
        const bone = new THREE.MeshStandardMaterial({ color: 0xc9bda4, roughness: 0.92 });
        const wire = new THREE.MeshStandardMaterial({ color: 0x777d82, metalness: 0.82, roughness: 0.28 });
        const stone = new THREE.MeshStandardMaterial({
            color: 0x9ceaff, emissive: 0x32cfff, emissiveIntensity: 1.65,
            roughness: 0.24, metalness: 0.18
        });
        const altar = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.31, 0.16, 8), bone);
        altar.position.set(-0.18, 0.08, 0.12);
        altar.castShadow = true;
        altar.receiveShadow = true;
        const stoneBase = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.14, 4), bone);
        stoneBase.position.set(0.18, 0.07, -0.10);
        stoneBase.castShadow = true;
        stoneBase.receiveShadow = true;
        const obelisk = new THREE.Mesh(new THREE.ConeGeometry(0.25, 1.65, 4), stone);
        obelisk.rotation.y = Math.PI / 4;
        obelisk.position.set(0.18, 0.97, -0.10);
        obelisk.castShadow = true;
        obelisk.receiveShadow = true;
        const wireRing = new THREE.Mesh(new THREE.TorusGeometry(0.30, 0.018, 6, 32), wire);
        wireRing.rotation.x = Math.PI / 2;
        wireRing.position.set(-0.18, 0.42, 0.12);
        const bonePosts = [];
        for (let index = 0; index < 4; index++) {
            const angle = index * Math.PI / 2 + Math.PI / 4;
            const post = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 0.58, 6), bone);
            post.position.set(-0.22 + Math.cos(angle) * 0.25, 0.32, 0.12 + Math.sin(angle) * 0.25);
            post.rotation.z = Math.cos(angle) * 0.16;
            post.rotation.x = Math.sin(angle) * 0.16;
            bonePosts.push(post);
        }
        const light = new THREE.PointLight(0x62dfff, 3.2, 7, 2);
        light.position.set(0.18, 1.18, -0.10);
        const altarLight = new THREE.PointLight(0x8c6747, 0.32, 2.4, 2);
        altarLight.position.set(-0.18, 0.34, 0.12);
        group.add(altar, stoneBase, obelisk, wireRing, light, altarLight, ...bonePosts);
        obeliskEffects.push({ material: stone, light, phase: (x * 0.71 + z * 0.37) % (Math.PI * 2) });
        group.position.set(x + 0.5, 0, z + 0.5);
        world.add(group);
        return group;
    }

    function setSafeRoomTiles(tiles, safe = true) {
        if (!Array.isArray(tiles) || typeof safe !== "boolean") {
            throw new TypeError("[XANADU] Safe-room updates require tile coordinates and a boolean state.");
        }
        let changed = 0;
        for (const tile of tiles) {
            if (!tile || !Number.isInteger(tile.x) || !Number.isInteger(tile.z)) continue;
            const mesh = floorTileMeshes.get(tileKey(tile.x, tile.z));
            if (!mesh) continue;
            const from = safe ? MATERIAL_IDS.FLOOR : MATERIAL_IDS.START_ROOM;
            const to = safe ? MATERIAL_IDS.START_ROOM : MATERIAL_IDS.FLOOR;
            const source = materialTargets[from], destination = materialTargets[to];
            const index = source.indexOf(mesh);
            if (index >= 0) source.splice(index, 1);
            if (!destination.includes(mesh)) destination.push(mesh);
            mesh.userData.xanaduMaterialId = to;
            changed++;
        }
        return changed;
    }

    function addMimicChest(x, z, id) {
        const chest = addChest(x, z, id);
        removeInspectableTarget("loot_chest_" + id);
        removeObservationTarget("loot_chest_" + id);
        registerObservationTarget({id:"stalker_mimic_chest_"+id,type:"stalker_mimic_chest",object:chest,x,z,label:"Uncanny Chest",metadata:{markerId:id},describe:()=>"An uncanny decorative chest. It is not an ordinary loot chest and cannot be opened."});
        registerInspectableTarget({
            id: "stalker_mimic_chest_" + id,
            type: "stalker_mimic_chest",
            x,
            z,
            inspect() {
                return { markerId: id };
            }
        });
        const chestRecordIndex = chestPositions.findIndex(record => record.chestId === id);
        if (chestRecordIndex >= 0) chestPositions.splice(chestRecordIndex, 1);
        chest.userData.xanaduMimicChest = true;
        const chestState=chestById.get(id);
        if(chestState){chestState.spinDirection=-1;chestState.cluster.traverse(object=>{if(object.isMesh)object.material=chestMaterials.mimic;});chestState.glow.color.setHex(0x9b55d1);}
        return chest;
    }

    if (mapData) {
        for (const placement of mapData.placements || []) {
            if (placement.type === "chest" && placement.slot === "center") {
                addChest(placement.x, placement.z, `map_${placement.x}_${placement.z}`, placement);
            }
        }
    } else {
        for (const room of activeRooms) {
            // Preserve the existing room-based chest placement in legacy mode.
            const x = Math.floor((room.minX + room.maxX) / 2) + 1;
            const z = Math.floor((room.minZ + room.maxZ) / 2);
            addChest(x, z, room.id);
        }
    }

    console.info(
        "[XANADU] Loot chests placed.",
        {
            count: chestPositions.length,
            chests: chestPositions.map(position => position.chestId)
        }
    );

    function addCandle(x,z,id,deceptionState=null) {
        const group=new THREE.Group();group.name="CANDLE_"+id;
        const wax=new THREE.Mesh(new THREE.CylinderGeometry(0.055,0.065,0.28,8),new THREE.MeshStandardMaterial({color:0xe8d7a8,roughness:0.9}));wax.position.y=0.18;wax.castShadow=true;group.add(wax);
        const flame=new THREE.Mesh(new THREE.SphereGeometry(0.045,8,8),new THREE.MeshBasicMaterial({color:0xffc76a}));flame.position.y=0.36;group.add(flame);
        const light=new THREE.PointLight(0xffb85c,0.55,2.2,2);light.position.y=0.4;group.add(light);group.position.set(x+0.5,0,z+0.5);world.add(group);
        const candleId="candle_"+id,candleState={group,flame,light,x,z,extinguished:false,deceptionState};
        if(deceptionState==="falseCandle"){addHintOutline(group,x,z);registerObservationTarget({id:candleId,type:"false_candle",object:group,x,z,label:"False Candle",metadata:{candleId,deceptionState},describe:()=>candleState.extinguished?"The false candle is extinguished. Its switch has been triggered.":"A candle burns with an unnatural stillness. It appears to be a switch."});}
        return candleState;
    }
    const candleById=new Map();
    if(mapData)for(const placement of mapData.placements||[])if(placement.type==="candle"&&placement.slot==="center"){
        const deceptionState=getDeception("p:"+placement.x+","+placement.z+",center,,candle");
        const candleInstanceId = "map_" + (mapData.id || "map") + "_" + placement.x + "_" + placement.z;
        candleById.set("candle_" + candleInstanceId, addCandle(placement.x, placement.z, candleInstanceId, deceptionState));
    }

    function resolveFalseWallSegments(id) {
        const segments = resolveFalseWallSegments(id);
        if (!segments.length) return false;
        if (id.startsWith("false_wall_segment_")) {
            const coords = id.slice("false_wall_segment_".length).split("_").map(Number);
            const midX = (coords[0] + coords[2]) / 2 + 0.5, midZ = (coords[1] + coords[3]) / 2 + 0.5;
            createFalseWallTarget(id, segments,
                Math.max(0, Math.min(mapData.width - 1, Math.floor(midX))),
                Math.max(0, Math.min(mapData.height - 1, Math.floor(midZ))));
        } else {
            const match = /^false_wall_(-?\\d+)_(-?\\d+)$/.exec(id);
            if (!match) return false;
            createFalseWallTarget(id, segments, Number(match[1]), Number(match[2]));
        }
        destroyedFalseWalls.delete(id);
        return true;
    }

    /* -----------------------------------------------------
       INSTANCE API
       ----------------------------------------------------- */

    return Object.freeze({

        scene,
        camera,
        renderer,

        renderSnapshot() {
            if (!previewOnly) throw new Error("[XANADU] Snapshot rendering is available only on isolated preview instances.");
            // The authored Preview Player is applied through setPlayerPosition().
            // Render the World Instance's real first-person camera without replacing its transform.
            camera.aspect = previewWidth / previewHeight;
            camera.updateProjectionMatrix();
            renderer.render(scene, camera);
            return new Promise((resolve, reject) => {
                canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error("[XANADU] Snapshot canvas could not encode an image.")), "image/webp", 0.88);
            });
        },

        getWorldRoot() {
            return world;
        },

        getPlayerState() {
            return Object.freeze({ ...player });
        },

        createStalkerFootprintDecal,
        updateStalkerFootprintDecal,
        removeStalkerFootprintDecal,

        resetPlayerPosition,
        setPlayerPosition,
        beginEyeLook,
        registerObservationTarget,
        updateObservationTarget(id, x, z) {
            if (typeof id !== "string" || !Number.isFinite(x) || !Number.isFinite(z)) return false;
            const object = observationTargetById.get(id);
            const record = object && observationTargets.get(object);
            if (!record) return false;
            record.x = x;
            record.z = z;
            return true;
        },
        removeObservationTarget,
        setEyeLookOffset,
        releaseEyeLook,
        getEyeLookState,
        getEyeObservation,
        getObservationTarget(id) { const object=observationTargetById.get(id); const record=object&&observationTargets.get(object); if(!record)return null;const metadata=record.metadata?{...record.metadata}:null;if(metadata?.doorId){const door=doorById.get(metadata.doorId);if(door){metadata.unlocked=door.unlocked;metadata.opened=door.opened;metadata.damaged=door.damaged;}}return Object.freeze({id:record.id,type:record.type,x:record.x,z:record.z,label:record.label,visible:object.visible!==false,action:record.action,metadata,message:String(record.describe())}); },
        setObservationTargetAction(id, action) { const object=observationTargetById.get(id),record=object&&observationTargets.get(object);if(!record||typeof action!=="string")return false;record.action=action;return true; },
        destroyFalseWall(id) {
            const object = observationTargetById.get(id);
            const record = object && observationTargets.get(object);
            if (!record || record.type !== "false_wall" || destroyedFalseWalls.has(id)) return false;
            scene.updateMatrixWorld(true);
            const targetSegments = object.isMesh ? [object] : object.children.filter(child => child.isMesh);
            if (!targetSegments.length) return false;
            let cutSegments = 0;
            for (const targetSegment of targetSegments) {
                const bounds = new THREE.Box3().setFromObject(targetSegment);
                let segmentCut = false;
                for (const obstacle of [...placementObstacles]) {
                    if (!obstacle?.isMesh || !obstacle.name?.toUpperCase().includes("WALL")) continue;
                    const obstacleBounds = new THREE.Box3().setFromObject(obstacle);
                    if (!bounds.intersectsBox(obstacleBounds)) continue;
                    segmentCut = addFalseWallCutout(obstacle, targetSegment, id) || segmentCut;
                }
                if (segmentCut) cutSegments++;
            }
            if (cutSegments !== targetSegments.length) return false;
            destroyedFalseWalls.add(id);
            world.remove(object);
            removeObservationTarget(id);
            return true;
        },
                getObservationTargets() { return Object.freeze([...observationTargets.values()].map(record=>Object.freeze({id:record.id,type:record.type,x:record.x,z:record.z,label:record.label,metadata:record.metadata?{...record.metadata}:null,message:String(record.describe())}))); },
        highlightObservationTarget(id) { const object=observationTargetById.get(id);if(!object||!object.visible)return false;scene.updateMatrixWorld(true);if(activeObjectHighlight){world.remove(activeObjectHighlight);activeObjectHighlight.geometry?.dispose?.();activeObjectHighlight.material?.dispose?.();activeObjectHighlight=null;activeObjectHighlightId=null;}const bounds=new THREE.Box3().setFromObject(object);if(bounds.isEmpty())return false;const helper=new THREE.Box3Helper(bounds,0xd6ad58);helper.material.transparent=true;helper.material.opacity=0.95;helper.material.depthTest=false;helper.material.depthWrite=false;helper.renderOrder=1000;world.add(helper);activeObjectHighlight=helper;activeObjectHighlightId=id;return true; },
        getDoorAtEdge(x,z,side) { const direction=({N:"north",E:"east",S:"south",W:"west",north:"north",east:"east",south:"south",west:"west"})[side];if(!Number.isInteger(x)||!Number.isInteger(z)||!direction)return null;const door=doorRecords.get(tileKey(x,z)+","+direction);return door?Object.freeze({id:door.id,deceptionState:door.deceptionState,opened:door.opened,damaged:door.damaged}):null; },
        getCandleState(id) { const candle=candleById.get(id);return candle?Object.freeze({id,extinguished:candle.extinguished,x:candle.x,z:candle.z,deceptionState:candle.deceptionState}):null; },
        inspectTarget(id) { const target=inspectableTargets.get(id);if(!target)return Object.freeze({success:false,reason:"That object cannot be inspected."});return Object.freeze({success:true,target:Object.freeze({id:target.id,type:target.type,x:target.x,z:target.z}),result:target.inspect()}); },
        extinguishCandle(id) { const candle=candleById.get(id); if(!candle||candle.extinguished)return false;candle.extinguished=true;candle.flame.visible=false;candle.light.intensity=0;return true; },
        destroyChest(id) { const chest=chestById.get(id);if(!chest||chest.destroyed)return false;depleteChest(chest);chest.destroyed=true;chest.chest.visible=false;chest.glow.intensity=0;const obstacleIndex=placementObstacles.indexOf(chest.chest);if(obstacleIndex>=0)placementObstacles.splice(obstacleIndex,1);occupiedTiles.delete(tileKey(chest.x,chest.z));removeObservationTarget("loot_chest_"+id);removeInspectableTarget("loot_chest_"+id);const recordIndex=chestPositions.findIndex(record=>record.chestId===id);if(recordIndex>=0)chestPositions.splice(recordIndex,1);return true; },
        setDoorDamaged(id) { const door=doorById.get(id);if(!door||door.opened||door.damaged)return false;door.damaged=true;door.mesh.material=materials.wall;return true; },
        dispelDoor(id) { const door=doorById.get(id);if(!door||door.opened)return false;door.unlocked=true;return this.openDoor(id); },
        demolishDoor(id) { const door=doorById.get(id);if(!door||door.opened)return false;door.unlocked=true;return this.openDoor(id); },
        spawnNormalChest(x,z,id) { if(!Number.isInteger(x)||!Number.isInteger(z)||typeof id!=="string"||!id.trim())return false;try{addChest(x,z,id);const chest=chestById.get(id);if(chest)chest.dynamic=true;return true;}catch{return false;} },

        registerInspectableTarget,
        updateInspectableTarget,
        createMimicChest(x, z, id) {
            if (!Number.isInteger(x) || !Number.isInteger(z) || typeof id !== "string" || !id.trim()) {
                throw new TypeError("[XANADU] Mimic chest requires integer tile coordinates and an ID.");
            }
            return addMimicChest(x, z, id);
        },
        setChestEmpty(id){return depleteChest(chestById.get(id));},
        createObelisk(x, z, id) { return addObelisk(x, z, id); },
        setSafeRoomTiles,
        unlockDoor(doorId, keyType) {
            if (typeof doorId !== "string" || typeof keyType !== "string") return false;
            const door = doorById.get(doorId);
            if (!door || door.unlocked || door.opened || door.keyType !== keyType) return false;
            door.unlocked = true;
            return true;
        },
        openDoor(doorId) {
            if (typeof doorId !== "string") return false;
            const door = doorById.get(doorId);
            if (!door || !door.unlocked || door.opened || door.damaged) return false;
            door.opened = true;
            door.mesh.visible = false;
            if(door.outline)door.outline.visible=false;
            const obstacleIndex = placementObstacles.indexOf(door.mesh);
            if (obstacleIndex >= 0) placementObstacles.splice(obstacleIndex, 1);
            return true;
        },
        getPersistentState() {
            return Object.freeze({
                unlockedDoors: Object.freeze([...doorById.values()].filter(door => door.unlocked).map(door => door.id)),
                openedDoors: Object.freeze([...doorById.values()].filter(door => door.opened).map(door => door.id)),
                damagedDoors: Object.freeze([...doorById.values()].filter(door => door.damaged).map(door => door.id)),
                openedChests: Object.freeze([...chestById.entries()].filter(([, chest]) => chest.opened).map(([id]) => id)),
                destroyedChests: Object.freeze([...chestById.entries()].filter(([, chest]) => chest.destroyed).map(([id]) => id)),
                spawnedChests: Object.freeze([...chestById.entries()].filter(([, chest]) => chest.dynamic).map(([id,chest])=>Object.freeze({id,x:chest.x,z:chest.z,lootSettings:{...chest.lootSettings}}))),
                emptyChests: Object.freeze([...chestById.entries()].filter(([, chest]) => chest.empty && !chest.opened && !chest.destroyed).map(([id]) => id)),
                extinguishedCandles: Object.freeze([...candleById.entries()].filter(([, candle]) => candle.extinguished).map(([id]) => id)),
                blockedYomaEdges: Object.freeze([...blockedYomaEdges]),
                destroyedFalseWalls: Object.freeze([...destroyedFalseWalls])
            });
        },
        restorePersistentState(persistentState = null) {
            if (!persistentState || typeof persistentState !== "object") return false;
            const unlockedDoors = new Set([
                ...(Array.isArray(persistentState.unlockedDoors) ? persistentState.unlockedDoors : []),
                ...(Array.isArray(persistentState.openedDoors) ? persistentState.openedDoors : [])
            ]);
            const openedDoors = new Set(Array.isArray(persistentState.openedDoors) ? persistentState.openedDoors : []);
            const openedChests = new Set(Array.isArray(persistentState.openedChests) ? persistentState.openedChests : []);
            const damagedDoors = new Set(Array.isArray(persistentState.damagedDoors) ? persistentState.damagedDoors : []);
            const destroyedChests = new Set(Array.isArray(persistentState.destroyedChests) ? persistentState.destroyedChests : []);
            const emptyChests = new Set(Array.isArray(persistentState.emptyChests) ? persistentState.emptyChests : []);
            const extinguishedCandles = new Set(Array.isArray(persistentState.extinguishedCandles) ? persistentState.extinguishedCandles : []);
            for(const entry of Array.isArray(persistentState.spawnedChests)?persistentState.spawnedChests:[]){if(!entry||typeof entry.id!=="string"||!Number.isInteger(entry.x)||!Number.isInteger(entry.z)||chestById.has(entry.id))continue;try{addChest(entry.x,entry.z,entry.id,entry.lootSettings||{});const spawned=chestById.get(entry.id);if(spawned)spawned.dynamic=true;}catch{}}
            for (const id of unlockedDoors) {
                const door = doorById.get(id);
                if (door) door.unlocked = true;
            }
            for (const id of openedDoors) {
                const door = doorById.get(id);
                if (!door) continue;
                door.unlocked = true;
                door.opened = true;
                door.mesh.visible = false;
                if(door.outline)door.outline.visible=false;
                const obstacleIndex = placementObstacles.indexOf(door.mesh);
                if (obstacleIndex >= 0) placementObstacles.splice(obstacleIndex, 1);
            }
            for (const id of damagedDoors) { const door=doorById.get(id); if(door&&!door.opened){door.damaged=true;door.mesh.material=materials.wall;} }
            for (const id of openedChests) {
                const chest = chestById.get(id);
                if (!chest) continue;
                depleteChest(chest);
                chest.chest.position.y=chest.floorY; chest.settled=true;
            }
            for(const id of destroyedChests){const chest=chestById.get(id);if(!chest)continue;chest.destroyed=true;chest.opened=true;chest.empty=true;chest.chest.visible=false;chest.glow.intensity=0;const obstacleIndex=placementObstacles.indexOf(chest.chest);if(obstacleIndex>=0)placementObstacles.splice(obstacleIndex,1);occupiedTiles.delete(tileKey(chest.x,chest.z));removeObservationTarget("loot_chest_"+id);removeInspectableTarget("loot_chest_"+id);const recordIndex=chestPositions.findIndex(record=>record.chestId===id);if(recordIndex>=0)chestPositions.splice(recordIndex,1);}
            for(const id of emptyChests){const chest=chestById.get(id);if(chest&&!chest.destroyed&&!chest.opened)depleteChest(chest);}
            for(const id of extinguishedCandles){const candle=candleById.get(id);if(candle){candle.extinguished=true;candle.flame.visible=false;candle.light.intensity=0;}}
            blockedYomaEdges.clear();for(const key of Array.isArray(persistentState.blockedYomaEdges)?persistentState.blockedYomaEdges:[])if(typeof key==="string")blockedYomaEdges.add(key);
            const desiredDestroyedFalseWalls = new Set(Array.isArray(persistentState.destroyedFalseWalls) ? persistentState.destroyedFalseWalls : []);
            for (const id of [...destroyedFalseWalls]) if (!desiredDestroyedFalseWalls.has(id)) restoreFalseWallTarget(id);
            for (const id of desiredDestroyedFalseWalls) if (typeof id === "string" && !destroyedFalseWalls.has(id)) this.destroyFalseWall(id);
            return true;
        },

        removeInspectableTarget,
        setYomaEdgeBlocked,
        isPlacementClear,
        validateYomaFootprint,
        moveForward,
        turn,
        isWalkable,
        findNearestWalkableTileOutsideView,
        inspect,

        setMovementLocked,
        isMovementLocked,

        isMovementAnimating() {
            return movementAnimation !== null;
        },

        getFloorCount() {
            return worldFloorSet.size;
        },

        getMapInfo() {
            return mapData ? Object.freeze({
                id: mapData.id,
                width: mapData.width,
                height: mapData.height,
                floorCount: worldFloorSet.size,
                edgeMarkerCount: mapData.edges.length,
                transitionCount: (mapData.transitions || []).length,
                transitionPointMarkerCount: transitionPointMarkers.length
            }) : null;
        },

        getTransitions() {
            return Object.freeze([...(mapData?.transitions || [])]);
        },

        getTransitionMarkers() {
            return Object.freeze([...transitionPointMarkers]);
        },

        getMaterialTargets,
        getMaterialTargetMeshes,
        getMaterialTargetCounts,

        shutdown() {
            running = false;
            worldActuation?.shutdown();

            cancelAnimationFrame(animationFrame);

            if (!previewOnly) {
                window.removeEventListener("keydown", handleKeyDown);
                window.removeEventListener("keyup", handleKeyUp);
                window.removeEventListener("blur", handleWindowBlur);
                window.removeEventListener("resize", handleResize);
            }

            for (const id of [...stalkerFootprintDecals.keys()]) {
                removeStalkerFootprintDecal(id);
            }
            stalkerFootprintTexture?.dispose();
            stalkerFootprintTexture = null;

            scene.traverse(object => {
                if (object.geometry) object.geometry.dispose();
                if (object.userData?.xanaduPreviewOwnedMaterial && object.material) {
                    for (const material of Array.isArray(object.material) ? object.material : [object.material]) material?.dispose?.();
                }
            });

            for (const material of Object.values(materials)) {
                material.dispose();
            }

            for (const material of voidMaterials) {
                material.map?.dispose();
                material.dispose();
            }

            for (const material of Object.values(chestMaterials)) {
                material.dispose();
            }

            for (const material of doorMaterials) material.dispose();
            for (const material of authoredMarkerMaterials) material.dispose();

            for (const material of transitionMaterials) {
                material.dispose();
            }

            renderer.dispose();
            if (previewOnly) renderer.forceContextLoss();

            console.info(
                "[XANADU] World instance shut down."
            );
        }
    });
}

export default createWorldInstance;
