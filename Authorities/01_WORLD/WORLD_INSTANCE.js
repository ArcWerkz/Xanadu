
"use strict";

/* =========================================================
   XANADU
   PRISON TOWER — WORLD INSTANCE

   Version: 1.7.55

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
import { RectAreaLightUniformsLib } from
    "https://cdn.jsdelivr.net/npm/three@0.180.0/examples/jsm/lights/RectAreaLightUniformsLib.js";

RectAreaLightUniformsLib.init();
import { createWorldActuation } from "./WORLD_ACTUATION.js";
import ARCHITECTURE from "../03_GEOMETRY/ARCHITECTURE.js";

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
    const transitionFootprintTileKeys = new Set();
    for (const transition of mapData?.transitions || []) {
        const startKey = tileKey(transition.x, transition.z);
        if (worldFloorSet.has(startKey)) transitionFootprintTileKeys.add(startKey);
        if (transition.kind === "area") {
            const endKey = tileKey(transition.x2, transition.z2);
            if (worldFloorSet.has(endKey)) transitionFootprintTileKeys.add(endKey);
        }
    }
    const mapEdgeSet = new Set(
        (mapData?.edges || []).map(edge =>
            tileKey(edge.x, edge.z) + "," + edge.direction
        )
    );
    const destroyedFalseWalls = new Set();
    const falseWallRemovedObstacles = new Map();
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
    // Presentational scenery is isolated from all gameplay/collision registries.
    const backdropGroup = new THREE.Group();
    backdropGroup.name = "XANADU_PRESENTATIONAL_BACKDROP";
    world.add(backdropGroup);
    const backdropDefinitions = {
        village: { geometry: new THREE.BoxGeometry(0.72, 1.05, 0.62), color: 0x806348, y: 0.52 },
        mountains: { geometry: new THREE.ConeGeometry(0.78, 2.1, 5), color: 0x65717c, y: 1.05 },
        forest: { geometry: new THREE.ConeGeometry(0.38, 1.8, 6), color: 0x315b3d, y: 0.9 },
        ruins: { geometry: new THREE.BoxGeometry(0.65, 1.35, 0.48), color: 0x77736b, y: 0.67 },
        clutter: { geometry: new THREE.DodecahedronGeometry(0.42, 0), color: 0x927b5d, y: 0.3 }
    };
    const backdropBuckets = new Map();
    for (const item of mapData?.backdrops || []) {
        if (!item || !Number.isInteger(item.x) || !Number.isInteger(item.z) || !Number.isFinite(item.height) || !Number.isFinite(item.depth)) { console.warn("[XANADU] Invalid optional backdrop record; skipping scenery instance.", item); continue; }
        const definition = backdropDefinitions[item.preset];
        if (!definition || item.geometry === null) { console.warn("[XANADU] Optional backdrop geometry is null; skipping scenery instance.", { preset: item.preset, x: item.x, z: item.z }); continue; }
        if (!backdropBuckets.has(item.preset)) backdropBuckets.set(item.preset, []);
        backdropBuckets.get(item.preset).push(item);
    }
    for (const [preset, items] of backdropBuckets) {
        const definition = backdropDefinitions[preset];
        const material = new THREE.MeshStandardMaterial({ color: definition.color, roughness: 0.96 });
        const instances = new THREE.InstancedMesh(definition.geometry, material, items.length);
        instances.name = "XANADU_BACKDROP_" + preset.toUpperCase();
        instances.castShadow = false; instances.receiveShadow = false;
        const matrix = new THREE.Matrix4(), position = new THREE.Vector3(), scale = new THREE.Vector3(), quaternion = new THREE.Quaternion();
        items.forEach((item, index) => {
            const variation = (((item.x * 73856093) ^ (item.z * 19349663)) >>> 0) % 17 / 100;
            position.set(item.x + 0.5, item.height + definition.y + variation, item.z + 0.5 + item.depth);
            scale.set(1 + variation, 1 + variation, 1 + variation);
            matrix.compose(position, quaternion, scale); instances.setMatrixAt(index, matrix);
        });
        instances.instanceMatrix.needsUpdate = true; backdropGroup.add(instances);
    }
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
    const materialTargetsById = new Map();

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

        const targetId = typeof mesh.name === "string" ? mesh.name.trim() : "";
        if (!targetId) {
            throw new Error("[XANADU] Material target meshes require a stable authored name.");
        }
        if (materialTargetsById.has(targetId)) {
            throw new Error("[XANADU] Duplicate material target ID: " + targetId);
        }

        mesh.userData.xanaduMaterialId = materialId;
        mesh.userData.xanaduMaterialFallbackId = materialId;
        mesh.userData.xanaduMaterialTargetId = targetId;

        targets.push(mesh);
        materialTargetsById.set(targetId, mesh);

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

    // One bounded directional key light provides coherent world shadows.
    // Per-object PointLight shadows remain opt-in because each uses six views.
    let shadowMinX = Infinity, shadowMaxX = -Infinity, shadowMinZ = Infinity, shadowMaxZ = -Infinity;
    for (const tile of worldTiles) {
        shadowMinX = Math.min(shadowMinX, tile.x);
        shadowMaxX = Math.max(shadowMaxX, tile.x);
        shadowMinZ = Math.min(shadowMinZ, tile.z);
        shadowMaxZ = Math.max(shadowMaxZ, tile.z);
    }
    const shadowCenterX = (shadowMinX + shadowMaxX + 1) / 2;
    const shadowCenterZ = (shadowMinZ + shadowMaxZ + 1) / 2;
    const shadowSpan = Math.max(shadowMaxX - shadowMinX + 1, shadowMaxZ - shadowMinZ + 1, 12) * 1.2;
    const globalKey = new THREE.DirectionalLight(0xfff1dd, 0.55);
    globalKey.name = "XANADU_GLOBAL_SHADOW_KEY";
    globalKey.position.set(shadowCenterX - shadowSpan * 0.45, shadowSpan * 0.9, shadowCenterZ + shadowSpan * 0.45);
    globalKey.target.position.set(shadowCenterX, 0, shadowCenterZ);
    globalKey.castShadow = true;
    globalKey.shadow.mapSize.set(1024, 1024);
    globalKey.shadow.camera.left = -shadowSpan / 2;
    globalKey.shadow.camera.right = shadowSpan / 2;
    globalKey.shadow.camera.top = shadowSpan / 2;
    globalKey.shadow.camera.bottom = -shadowSpan / 2;
    globalKey.shadow.camera.near = 0.1;
    globalKey.shadow.camera.far = shadowSpan * 3;
    globalKey.shadow.camera.updateProjectionMatrix();
    globalKey.shadow.bias = -0.0002;
    globalKey.shadow.radius = 3;
    world.add(globalKey, globalKey.target);

    /* -----------------------------------------------------
       MAP-MAP LIGHT OVERRIDES
       ----------------------------------------------------- */

    if (options.previewMapMap !== undefined && !previewOnly) {
        throw new TypeError("[XANADU] Transient Map-Map overrides are available only on isolated preview instances.");
    }
    let mapMapPayload = options.previewMapMap !== undefined
        ? options.previewMapMap
        : (mapData?.mapMap || null);
    if (mapMapPayload !== null && (
        mapMapPayload.version !== 1 ||
        !mapMapPayload.data ||
        typeof mapMapPayload.data !== "object" ||
        Array.isArray(mapMapPayload.data)
    )) {
        throw new TypeError("[XANADU] World Instance received invalid Map-Map data.");
    }
    let mapMapEnvironmentTexture = null;
function applyMapMapEnvironment(settings = null) {
    const enabled = settings?.enabled === true;
    const intensity = Number(settings?.intensity ?? 0.7);
    const rotation = Number(settings?.rotation ?? 0);
    if (!Number.isFinite(intensity) || intensity < 0 || intensity > 5 || !Number.isFinite(rotation)) {
        throw new TypeError("[XANADU] Map-Map environment settings are invalid.");
    }
    if (!enabled) {
        if (scene.environment === mapMapEnvironmentTexture) scene.environment = null;
        mapMapEnvironmentTexture?.dispose();
        mapMapEnvironmentTexture = null;
        scene.environmentIntensity = 1;
        return;
    }
    if (!mapMapEnvironmentTexture) {
        const canvas = document.createElement("canvas");
        canvas.width = 1024; canvas.height = 512;
        const context = canvas.getContext("2d");
        if (!context) throw new Error("[XANADU] Could not create the Map-Map studio environment.");
        const sky = context.createLinearGradient(0, 0, 0, canvas.height);
        sky.addColorStop(0, "#8294a7"); sky.addColorStop(0.42, "#c5cbd0"); sky.addColorStop(0.58, "#777f89"); sky.addColorStop(1, "#222831");
        context.fillStyle = sky; context.fillRect(0, 0, canvas.width, canvas.height);
        for (const panel of [
            [95, 92, 150, 42, "#fff4dc"], [395, 55, 190, 58, "#e7f0ff"],
            [735, 105, 125, 36, "#fff0d8"], [925, 70, 70, 90, "#d9e7ff"],
            [250, 300, 190, 18, "#9fb4cb"], [650, 330, 230, 14, "#b5a58f"]
        ]) {
            const [x, y, w, h, color] = panel;
            const glow = context.createRadialGradient(x+w/2, y+h/2, 2, x+w/2, y+h/2, Math.max(w,h)*1.7);
            glow.addColorStop(0, color); glow.addColorStop(1, "rgba(255,255,255,0)");
            context.fillStyle = glow; context.fillRect(x-w, y-h, w*3, h*3);
            context.fillStyle = color; context.fillRect(x, y, w, h);
        }
        const texture = new THREE.CanvasTexture(canvas);
        texture.mapping = THREE.EquirectangularReflectionMapping;
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.needsUpdate = true;
        mapMapEnvironmentTexture = texture;
    }
    scene.environment = mapMapEnvironmentTexture;
    scene.environmentIntensity = intensity;
    if (scene.environmentRotation) scene.environmentRotation.set(0, rotation * Math.PI / 180, 0);
}
applyMapMapEnvironment(mapMapPayload?.data?.environment || null);
    let mapMapUrbanArchitecture = null;
    let mapMapUrbanEnvironmentGroup = null;
    function applyMapMapUrbanEnvironment(settings = null) {
        if (mapMapUrbanEnvironmentGroup && mapMapUrbanArchitecture) {
            mapMapUrbanArchitecture.remove(mapMapUrbanEnvironmentGroup);
            mapMapUrbanEnvironmentGroup = null;
        }
        if (!settings || settings.enabled !== true) return;
        const mode = settings.mode === "exterior" ? "exterior" : "interior";
        const allowedSettings = ["hospital", "parkingGarage", "commercial", "residential", "street"];
        const setting = allowedSettings.includes(settings.setting) ? settings.setting : (mode === "interior" ? "hospital" : "street");
        const defaultDimensions = mode === "exterior" ? [18, 14, setting === "street" ? 7.2 : 6.3] : setting === "parkingGarage" ? [8.4, 7.2, 3.2] : [8.4, 7.2, 2.7];
        const dimensions = [settings.width ?? defaultDimensions[0], settings.depth ?? defaultDimensions[1], settings.height ?? defaultDimensions[2]].map(Number);
        const origin = [settings.originX ?? 0, settings.originY ?? 0, settings.originZ ?? 0, settings.rotationY ?? 0].map(Number);
        const minimumPlanDimension = mode === "exterior" ? 8 : 3.6;
        const minimumHeight = mode === "exterior" ? 4.2 : 2.4;
        if (!dimensions.every(Number.isFinite) || dimensions[0] < minimumPlanDimension || dimensions[0] > 80 || dimensions[1] < minimumPlanDimension || dimensions[1] > 80 || dimensions[2] < minimumHeight || dimensions[2] > 18 ||
            !origin.every(Number.isFinite) || origin.some(value => Math.abs(value) > 500) ||
            (settings.includeCeiling !== undefined && typeof settings.includeCeiling !== "boolean")) {
            throw new TypeError("[XANADU] Urban environment builder settings are outside their supported ranges.");
        }
        if (!mapMapUrbanArchitecture) mapMapUrbanArchitecture = ARCHITECTURE.create(scene);
        const result = mapMapUrbanArchitecture.buildUrbanEnvironment({
            mode, setting, width: dimensions[0], depth: dimensions[1], height: dimensions[2],
            includeCeiling: settings.includeCeiling !== false, floorMaterial: settings.floorMaterial || null, wallMaterial: settings.wallMaterial || null, lightingPreset: settings.lightingPreset || "auto", seed: Number(settings.seed) || 1
        });
        mapMapUrbanEnvironmentGroup = result.group;
        mapMapUrbanEnvironmentGroup.position.set(origin[0], origin[1], origin[2]);
        mapMapUrbanEnvironmentGroup.rotation.y = origin[3] * Math.PI / 180;
    }
    applyMapMapUrbanEnvironment(mapMapPayload?.data?.urbanEnvironment || null);
    let mapMapObjects = mapMapPayload?.data?.objects;
    const mapMapLights = new Map();
    const mapMapAoMeshes = new Map();
    let mapMapAoTexture = null;
    const mapMapZoneMeshes = new Map();
    const mapMapZoneGroup = new THREE.Group();
    mapMapZoneGroup.name = "XANADU_MAP_MAP_ZONE_FOOTPRINTS";
    world.add(mapMapZoneGroup);
    if (mapMapObjects !== undefined && (
        !mapMapObjects ||
        typeof mapMapObjects !== "object" ||
        Array.isArray(mapMapObjects)
    )) {
        throw new TypeError("[XANADU] Map-Map object settings must be an object.");
    }

    for (const placement of mapData?.placements || []) {
        const placementKey = [
            placement.x,
            placement.z,
            placement.slot || "center",
            placement.direction || "",
            placement.type
        ].join(",");
        const settings = mapMapObjects?.[placementKey]?.light;
        if (!settings || settings.enabled !== true) continue;

        const intensity = Number(settings.intensity ?? 1);
        const warmth = Number(settings.warmth ?? 0);
        const range = Number(settings.range ?? 8);
        const decay = Number(settings.decay ?? 2);
        const offsetX = Number(settings.offsetX ?? 0);
        const offsetY = Number(settings.offsetY ?? 0);
        const offsetZ = Number(settings.offsetZ ?? 0);
        const shadowMapSize = Number(settings.shadowMapSize ?? 512);
        const shadowBias = Number(settings.shadowBias ?? -0.0001);
        const shadowRadius = Number(settings.shadowRadius ?? 2);
        if (
            !Number.isFinite(intensity) || intensity < 0 || intensity > 10 ||
            !Number.isFinite(warmth) || warmth < -1 || warmth > 1 ||
            !Number.isFinite(range) || range < 0.1 || range > 30 ||
            !Number.isFinite(decay) || decay < 0 || decay > 4 ||
            !Number.isFinite(offsetX) || offsetX < -10 || offsetX > 10 ||
            !Number.isFinite(offsetY) || offsetY < -5 || offsetY > 5 ||
            !Number.isFinite(offsetZ) || offsetZ < -10 || offsetZ > 10 ||
            ![256, 512, 1024].includes(shadowMapSize) ||
            !Number.isFinite(shadowBias) || shadowBias < -0.01 || shadowBias > 0.01 ||
            !Number.isFinite(shadowRadius) || shadowRadius < 0 || shadowRadius > 8 ||
            (settings.castShadow !== undefined && typeof settings.castShadow !== "boolean") ||
            (settings.type !== undefined && !["point","spot","directional","area"].includes(settings.type)) ||
            (settings.angle !== undefined && (!Number.isFinite(Number(settings.angle)) || Number(settings.angle)<5 || Number(settings.angle)>85)) ||
            (settings.penumbra !== undefined && (!Number.isFinite(Number(settings.penumbra)) || Number(settings.penumbra)<0 || Number(settings.penumbra)>1)) ||
            (settings.width !== undefined && (!Number.isFinite(Number(settings.width)) || Number(settings.width)<0.1 || Number(settings.width)>20)) ||
            (settings.height !== undefined && (!Number.isFinite(Number(settings.height)) || Number(settings.height)<0.1 || Number(settings.height)>20)) ||
            (settings.type === "area" && settings.castShadow === true) ||
            typeof settings.color !== "string" || !/^#[0-9a-fA-F]{6}$/.test(settings.color)
        ) {
            throw new TypeError("[XANADU] Map-Map Light settings are outside their supported ranges.");
        }

        const color = new THREE.Color(settings.color);
        const warmthTarget = new THREE.Color(warmth < 0 ? 0x9bbcff : 0xffa45c);
        color.lerp(warmthTarget, Math.abs(warmth) * 0.65);
        const lightType=settings.type||"point";
        const light=lightType==="spot"?new THREE.SpotLight(color,intensity,range,THREE.MathUtils.degToRad(Number(settings.angle??35)),Number(settings.penumbra??0.25),decay):lightType==="directional"?new THREE.DirectionalLight(color,intensity):lightType==="area"?new THREE.RectAreaLight(color,intensity,Number(settings.width??2),Number(settings.height??1)):new THREE.PointLight(color,intensity,range,decay);
        light.userData.mapMapType=lightType;
        light.name = "MAP_MAP_LIGHT_" + placementKey;
        light.position.set(
            placement.x + 0.5 + offsetX,
            1.4 + offsetY,
            placement.z + 0.5 + offsetZ
        );
        if(light.target){light.target.position.set(placement.x+0.5,0,placement.z+0.5);world.add(light.target);}
        if(light.isRectAreaLight)light.lookAt(placement.x+0.5,0,placement.z+0.5);
        light.castShadow = settings.castShadow === true;
        if (light.castShadow) {
            light.shadow.mapSize.set(shadowMapSize, shadowMapSize);
            light.shadow.bias = shadowBias;
            light.shadow.radius = shadowRadius;
            light.shadow.camera.near = 0.1;
            light.shadow.camera.far = Math.max(0.2, range);
            light.shadow.camera.updateProjectionMatrix();
            light.userData.mapMapShadowMapSize = shadowMapSize;
        }
        world.add(light);
        mapMapLights.set(placementKey, light);
    }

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

    // Physical wall segments are registered to their authored tile and
    // exact profile endpoints. False Wall resolution uses this registration,
    // never a proxy-volume overlap against unrelated wall meshes.
    const authoredWallSegmentsByTile = new Map();
    const doorOpeningProfile = (() => {
        const jambWidth = 0.16;
        const headerHeight = Math.min(0.18, wallHeight * 0.2);
        return Object.freeze({
            tileWidth: 1,
            jambWidth,
            headerHeight,
            clearWidth: Math.max(0.25, 1 - jambWidth * 2),
            clearHeight: Math.max(0.5, wallHeight - headerHeight)
        });
    })();

    function findRegisteredFalseWallObstacles(targetSegment) {
        const authored = targetSegment?.userData?.xanaduAuthoredSegment;
        if (!authored) return [];
        const dx = authored.x2 - authored.x1;
        const dz = authored.z2 - authored.z1;
        const length = Math.hypot(dx, dz);
        if (length <= 0.0001) return [];
        const tangentX = dx / length;
        const tangentZ = dz / length;
        const originX = (authored.x1 + authored.x2) / 2;
        const originZ = (authored.z1 + authored.z2) / 2;
        const minTileX = Math.floor(Math.min(authored.x1, authored.x2)) - 1;
        const maxTileX = Math.floor(Math.max(authored.x1, authored.x2)) + 1;
        const minTileZ = Math.floor(Math.min(authored.z1, authored.z2)) - 1;
        const maxTileZ = Math.floor(Math.max(authored.z1, authored.z2)) + 1;
        const candidates = new Set();
        for (let tileX = minTileX; tileX <= maxTileX; tileX++) {
            for (let tileZ = minTileZ; tileZ <= maxTileZ; tileZ++) {
                for (const entry of authoredWallSegmentsByTile.get(tileKey(tileX, tileZ)) || []) candidates.add(entry);
            }
        }
        const epsilon = 0.0001;
        return [...candidates].flatMap(entry => {
            const wallDx = entry.x2 - entry.x1;
            const wallDz = entry.z2 - entry.z1;
            const wallLength = Math.hypot(wallDx, wallDz);
            if (wallLength <= epsilon) return [];
            const cross = Math.abs(wallDx * tangentZ - wallDz * tangentX) / wallLength;
            const wallMidX = (entry.x1 + entry.x2) / 2;
            const wallMidZ = (entry.z1 + entry.z2) / 2;
            const perpendicular = Math.abs((wallMidX - originX) * -tangentZ + (wallMidZ - originZ) * tangentX);
            if (cross > epsilon || perpendicular > epsilon) return [];
            const start = (entry.x1 - originX) * tangentX + (entry.z1 - originZ) * tangentZ;
            const end = (entry.x2 - originX) * tangentX + (entry.z2 - originZ) * tangentZ;
            const overlapStart = Math.max(-length / 2, Math.min(start, end));
            const overlapEnd = Math.min(length / 2, Math.max(start, end));
            if (overlapEnd - overlapStart <= epsilon) return [];
            return [{ ...entry, overlapStart, overlapEnd, wallCenterOffset: (start + end) / 2 }];
        });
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
        const authoredSegment = {
            x1, z1, x2, z2,
            tileX: Math.floor((x1 + x2) / 2),
            tileZ: Math.floor((z1 + z2) / 2)
        };
        wall.userData.xanaduAuthoredSegment = authoredSegment;
        const registration = { ...authoredSegment, mesh: wall };
        // Index every tile touched by the authored span, not only its
        // midpoint. A short False Wall target may intersect a long physical
        // wall mesh whose midpoint lies several tiles away.
        const minTileX = Math.floor(Math.min(x1, x2));
        const maxTileX = Math.floor(Math.max(x1, x2));
        const minTileZ = Math.floor(Math.min(z1, z2));
        const maxTileZ = Math.floor(Math.max(z1, z2));
        for (let tileX = minTileX; tileX <= maxTileX; tileX++) {
            for (let tileZ = minTileZ; tileZ <= maxTileZ; tileZ++) {
                const tile = tileKey(tileX, tileZ);
                if (!authoredWallSegmentsByTile.has(tile)) authoredWallSegmentsByTile.set(tile, []);
                authoredWallSegmentsByTile.get(tile).push(registration);
            }
        }
        registerMaterialTarget(wall, MATERIAL_IDS.WALL);
        world.add(wall);
        placementObstacles.push(wall);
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
        // With no registered door opening, the cursor pass above already
        // emitted the complete wall span. Do not register a second copy.
    }

    for (const [index, wall] of (mapData?.walls || []).entries()) {
        if (wall.kind === "solid" && Array.isArray(wall.paths)) {
            for (let pathIndex = 0; pathIndex < wall.paths.length; pathIndex++) {
                const path = wall.paths[pathIndex];
                if (!Array.isArray(path)) continue;
                for (let pointIndex = 1; pointIndex < path.length; pointIndex++) {
                    const a = path[pointIndex - 1], b = path[pointIndex];
                    if (![a?.x, a?.z, b?.x, b?.z].every(Number.isFinite)) continue;
                    addAuthoredWallSegment(a.x, a.z, b.x, b.z, `AUTHORED_SOLID_WALL_${index}_${pathIndex}_${pointIndex - 1}`);
                }
            }
            continue;
        }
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
        const record = { outlines, glow, roomId: getHintRoomId(x, z) };
        hintOutlineRecords.push(record);
        object.userData.xanaduHintOutlineRecord = record;
        return record;
    }

    function removeHintOutline(object) {
        const record = object?.userData?.xanaduHintOutlineRecord;
        if (!record) return false;
        for (const outline of record.outlines) {
            world.remove(outline);
            outline.geometry?.dispose?.();
            outline.material?.dispose?.();
        }
        world.remove(record.glow);
        record.glow.material?.dispose?.();
        const index = hintOutlineRecords.indexOf(record);
        if (index >= 0) hintOutlineRecords.splice(index, 1);
        delete object.userData.xanaduHintOutlineRecord;
        return true;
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
            mobMarker: 0x2f1b12,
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
            } else if (type === "mobMarker") {
                // Deep-brown skull silhouette: cranium, tapered jaw, and dark eye/nose sockets.
                addMarkerPart(marker, new THREE.SphereGeometry(0.29, 14, 12), material, 0, 0.62, 0, [0.92, 1, 0.78]);
                addMarkerPart(marker, new THREE.BoxGeometry(0.34, 0.17, 0.25), material, 0, 0.39, 0, [1, 1, 0.82]);
                const socketMaterial = new THREE.MeshStandardMaterial({ color: 0x100b08, roughness: 1, metalness: 0 });
                authoredMarkerMaterials.push(socketMaterial);
                addMarkerPart(marker, new THREE.SphereGeometry(0.082, 10, 8), socketMaterial, -0.115, 0.65, 0.205, [1, 1, 0.45]);
                addMarkerPart(marker, new THREE.SphereGeometry(0.082, 10, 8), socketMaterial, 0.115, 0.65, 0.205, [1, 1, 0.45]);
                addMarkerPart(marker, new THREE.ConeGeometry(0.055, 0.12, 3), socketMaterial, 0, 0.48, 0.22, [1, 1, 0.55]);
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
        removeHintOutline(object);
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
                const jambWidth = doorOpeningProfile.jambWidth;
                const headerHeight = doorOpeningProfile.headerHeight;
                const doorHeight = doorOpeningProfile.clearHeight;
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
                const door = {
                    id: mesh.name, mesh, width, doorClass, keyType,
                    axis: group.axis, fixed: group.fixed, start: run[0],
                    openingProfile: Object.freeze({
                        tileWidth: width,
                        jambWidth,
                        headerHeight,
                        clearWidth: panelWidth,
                        clearHeight: doorHeight
                    }),
                    unlocked: group.edgeType === "unlocked",
                    opened: false, damaged: deceptionState==="brokenDoor", deceptionState
                };
                if(deceptionState==="brokenDoor")mesh.material=materials.wall;
                doorById.set(door.id, door);
                const observationType = ({falseDoor:"false_door",boobyTrappedDoor:"booby_trapped_door",magicallySealedDoor:"magically_sealed_door",blockedDoor:"blocked_door",brokenDoor:"broken_door"})[deceptionState] || "locked_door";
                const observationLabel = ({falseDoor:"False Door",boobyTrappedDoor:"Booby Trapped Door",magicallySealedDoor:"Magically Sealed Door",blockedDoor:"Blocked Door",brokenDoor:"Broken Door"})[deceptionState] || (door.unlocked ? "Unlocked door" : "Locked door");
                registerObservationTarget({ id: door.id, type: observationType, object: mesh, x: Math.floor(mesh.position.x), z: Math.floor(mesh.position.z), label: observationLabel, metadata:{doorId:door.id,deceptionState,doorClass,keyType:door.keyType,unlocked:door.unlocked}, describe: () => door.opened ? "The doorway stands open." : deceptionState==="brokenDoor" ? "The door is visibly broken and no longer functions as an ordinary door." : door.damaged ? "The door has been damaged and is now blocked." : deceptionState==="falseDoor" ? "A deceptive doorway conceals its true nature." : deceptionState==="boobyTrappedDoor" ? "The door is trapped. It may open cleanly or become blocked when picked." : deceptionState==="magicallySealedDoor" ? "A magical seal resists the doorway." : deceptionState==="blockedDoor" ? "The door won’t budge." : deceptionState==="brokenDoor" ? "The door is visibly broken and no longer functions as an ordinary door." : door.unlocked ? "An unlocked door stands closed." : "A locked door blocks the way. Its surface is worn and unwelcoming." });
                if(["falseDoor","boobyTrappedDoor","magicallySealedDoor","blockedDoor","brokenDoor"].includes(deceptionState)) addHintOutline(mesh, Math.floor(mesh.position.x), Math.floor(mesh.position.z));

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

    // Narrative McGuffins are deliberately visual/debug-only until the journal and quest authorities exist.
    for (const placement of mapData?.placements || []) {
        if (placement.type !== "narrativeMcGuffin" || placement.slot !== "center") continue;
        const placementKey = [placement.x, placement.z, "center", "", placement.type].join(",");
        const event = mapMapObjects?.[placementKey]?.narrativeEvent;
        if (!event || !["used","given","broken","sold"].includes(event.eventType) ||
            !["chest","drop"].includes(event.form) || typeof event.infinite !== "boolean" ||
            typeof event.roomId !== "string" || !event.roomId) {
            console.warn("[XANADU] Narrative McGuffin is missing valid authoring metadata.", { placementKey });
            continue;
        }
        const group = new THREE.Group();
        group.name = "NARRATIVE_MCGUFFIN_" + placement.x + "_" + placement.z;
        const gold = new THREE.MeshStandardMaterial({
            color: 0xe8c75a, roughness: 0.28, metalness: 0.72,
            emissive: 0x9b741c, emissiveIntensity: 0.8
        });
        authoredMarkerMaterials.push(gold);
        if (event.form === "chest") {
            const body = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.25, 0.32), gold);
            body.position.y = 0.22; group.add(body);
            const lid = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.12, 0.34), gold);
            lid.position.y = 0.405; group.add(lid);
            const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.13, 0.035), new THREE.MeshBasicMaterial({color:0xfff1a3}));
            clasp.position.set(0,0.31,0.18); group.add(clasp);
        } else {
            const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.19, 0), gold);
            core.position.y = 0.42; group.add(core);
            const halo = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.025, 6, 20), new THREE.MeshBasicMaterial({color:0xffe58a}));
            halo.position.y = 0.42; halo.rotation.x = Math.PI/2; group.add(halo);
        }
        const glow = new THREE.PointLight(0xffd86a, 0.65, 3.2, 2);
        glow.position.y = 0.48; group.add(glow);
        group.position.set(placement.x + 0.5, 0, placement.z + 0.5);
        world.add(group);
        const eventLabel = event.eventType.charAt(0).toUpperCase() + event.eventType.slice(1);
        registerObservationTarget({
            id: "narrative_mcguffin_" + (mapData.id || "map") + "_" + placement.x + "_" + placement.z,
            type: "narrative_mcguffin", object: group, x: placement.x, z: placement.z,
            label: "Narrative McGuffin",
            describe: () => "Story object · " + eventLabel + " · " + (event.form === "chest" ? "Golden chest form" : "Dropped item form") +
                " · " + (event.infinite ? "Infinite / farmable" : "Finite / one-time") + " · Room " + event.roomId + ". Quest and journal behavior is not connected yet.",
            metadata: {eventType:event.eventType, form:event.form, infinite:event.infinite, roomId:event.roomId}
        });
    }

    function addCandle(x,z,id,deceptionState=null) {
        const group=new THREE.Group();group.name="CANDLE_"+id;
        const wax=new THREE.Mesh(new THREE.CylinderGeometry(0.055,0.065,0.28,8),new THREE.MeshStandardMaterial({color:0xe8d7a8,roughness:0.9}));wax.position.y=0.18;wax.castShadow=true;group.add(wax);
        const flame=new THREE.Mesh(new THREE.SphereGeometry(0.045,8,8),new THREE.MeshBasicMaterial({color:0xffc76a}));flame.position.y=0.36;group.add(flame);
        const light=new THREE.PointLight(0xffb85c,0.55,2.2,2);
        const candlePlacementKey = [x,z,"center","","candle"].join(",");
        const candleholder = mapMapObjects?.[candlePlacementKey]?.candleholder || {};
        const candleOffsets = [candleholder.offsetX ?? 0,candleholder.offsetY ?? 0,candleholder.offsetZ ?? 0].map(Number);
        if (!candleOffsets.every(Number.isFinite) ||
            candleOffsets[0] < -10 || candleOffsets[0] > 10 ||
            candleOffsets[1] < -5 || candleOffsets[1] > 5 ||
            candleOffsets[2] < -10 || candleOffsets[2] > 10) {
            throw new TypeError("[XANADU] Map-Map Candleholder offsets are outside their supported ranges.");
        }
        light.position.set(candleOffsets[0],0.4+candleOffsets[1],candleOffsets[2]);
        group.add(light);group.position.set(x+0.5,0,z+0.5);world.add(group);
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
        if (id.startsWith("false_wall_segment_")) {
            const coords = id.slice("false_wall_segment_".length).split("_").map(Number);
            if (coords.length !== 4 || !coords.every(Number.isFinite)) return [];
            return [{ x1: coords[0] + 0.5, z1: coords[1] + 0.5, x2: coords[2] + 0.5, z2: coords[3] + 0.5 }];
        }
        const match = /^false_wall_(-?\d+)_(-?\d+)$/.exec(id);
        if (!match) return [];
        const x = Number(match[1]), z = Number(match[2]);
        const wall = (mapData?.walls || []).find(item => item.kind !== "segment" && item.x === x && item.z === z);
        const profiles = {
            slash: [[0.125, 0.875], [0.875, 0.125]],
            backslash: [[0.125, 0.125], [0.875, 0.875]],
            leftBracket: [[0.72, 0.125], [0.28, 0.125], [0.28, 0.875], [0.72, 0.875]],
            rightBracket: [[0.28, 0.125], [0.72, 0.125], [0.72, 0.875], [0.28, 0.875]]
        };
        const points = profiles[wall?.profile];
        if (!points) return [];
        return points.slice(0, -1).map((point, index) => ({
            x1: x + point[0], z1: z + point[1],
            x2: x + points[index + 1][0], z2: z + points[index + 1][1]
        }));
    }

    function createFalseWallTarget(id, segments, hintX, hintZ) {
        const group = new THREE.Group();
        group.name = "FALSE_WALL_TARGET_" + id;
        for (const segment of segments) {
            const dx = segment.x2 - segment.x1, dz = segment.z2 - segment.z1;
            const length = Math.hypot(dx, dz);
            if (length <= 0.0001) continue;
            const targetMesh = new THREE.Mesh(
                new THREE.BoxGeometry(length, 2.4, wallThickness + 0.06),
                new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
            );
            targetMesh.userData.xanaduAuthoredSegment = {
                x1: segment.x1, z1: segment.z1,
                x2: segment.x2, z2: segment.z2,
                tileX: Math.floor((segment.x1 + segment.x2) / 2),
                tileZ: Math.floor((segment.z1 + segment.z2) / 2)
            };
            targetMesh.position.set((segment.x1 + segment.x2) / 2, 1.2, (segment.z1 + segment.z2) / 2);
            targetMesh.rotation.y = -Math.atan2(dz, dx);
            targetMesh.name = group.name + "_SEGMENT_" + group.children.length;
            group.add(targetMesh);
        }
        if (!group.children.length) return null;
        world.add(group);
        registerObservationTarget({
            id, type: "false_wall", object: group, x: hintX, z: hintZ,
            label: "False Wall",
            metadata: { segments: segments.map(segment => ({ ...segment })) },
            describe: () => "The wall surface feels subtly out of place."
        });
        addHintOutline(group, hintX, hintZ);
        return group;
    }

    for (const entry of mapData?.deceptions || []) {
        if (entry.state !== "falseWall") continue;
        if (entry.target.startsWith("w:")) {
            const [x, z] = entry.target.slice(2).split(",").map(Number);
            if (!Number.isInteger(x) || !Number.isInteger(z)) continue;
            const id = "false_wall_" + x + "_" + z;
            createFalseWallTarget(id, resolveFalseWallSegments(id), x, z);
        } else if (entry.target.startsWith("ws:")) {
            const coords = entry.target.slice(3).split(",").map(Number);
            if (coords.length !== 4 || !coords.every(Number.isFinite)) continue;
            const id = "false_wall_segment_" + coords.join("_");
            const midX = (coords[0] + coords[2]) / 2 + 0.5, midZ = (coords[1] + coords[3]) / 2 + 0.5;
            createFalseWallTarget(id, resolveFalseWallSegments(id),
                Math.max(0, Math.min(mapData.width - 1, Math.floor(midX))),
                Math.max(0, Math.min(mapData.height - 1, Math.floor(midZ))));
        }
    }

    /* -----------------------------------------------------
       TORCHES
       ----------------------------------------------------- */

    function addTorch(x, z, side) {
        const group = new THREE.Group();

        const bracket = new THREE.Mesh(
            new THREE.BoxGeometry(0.12, 0.35, 0.12),
            materials.trim
        );

        bracket.position.y = 1.95;

        const flame = new THREE.Mesh(
            new THREE.SphereGeometry(0.11, 8, 8),
            materials.torch
        );

        flame.scale.set(0.7, 1.6, 0.7);
        flame.position.y = 2.22;

        group.add(bracket, flame);

        const light = new THREE.PointLight(
            0xffa04a,
            2.4,
            8,
            2
        );

        light.position.y = 2.25;

        group.add(light);

        const offset = 0.42;

        if (side === "north") {
            group.position.set(x + 0.5, 0, z + offset);
        } else if (side === "south") {
            group.position.set(x + 0.5, 0, z + 1 - offset);
        } else if (side === "east") {
            group.position.set(x + 1 - offset, 0, z + 0.5);
        } else {
            group.position.set(x + offset, 0, z + 0.5);
        }

        world.add(group);
        registerObservationTarget({ id: "torch_" + x + "_" + z + "_" + side, type: "torch", object: group, x, z, label: "Torch", describe: () => "A wall-mounted torch burns here, casting an uneven light across the stone." });
    }

    if (mapData) {
        for (const placement of mapData.placements || []) {
            if (placement.type === "torch" && placement.slot === "edge") {
                addTorch(placement.x, placement.z, placement.direction);
            }
        }
    } else {
        for (const room of activeRooms) {
            const centerX = Math.floor((room.minX + room.maxX) / 2);
            const centerZ = Math.floor((room.minZ + room.maxZ) / 2);

            addTorch(centerX, room.minZ, "north");
            addTorch(centerX, room.maxZ, "south");
            addTorch(room.minX, centerZ, "west");
            addTorch(room.maxX, centerZ, "east");
        }
    }

    /* -----------------------------------------------------
       AUTHORED TRANSITION MARKERS
       ----------------------------------------------------- */

    const transitionMaterials = [];
    const transitionPointMarkers = [];
    const transitionFootprints = [];
    const transitionFootprintColliders = new Map();
    const transitionFootprintMaterial = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        colorWrite: false,
        depthWrite: false
    });
    const transitionFootprintGeometry = new THREE.BoxGeometry(1, wallHeight, 1);
    transitionMaterials.push(transitionFootprintMaterial);
    const transitionRecords = mapData?.transitions || [];

    function registerTransitionFootprint(transition, point, x, z) {
        const footprint = Object.freeze({
            transitionId: transition.id,
            transitionKind: transition.kind,
            point,
            x,
            z,
            width: 1,
            depth: 1,
            playerPassable: true
        });
        transitionFootprints.push(footprint);

        const key = tileKey(x, z);
        transitionFootprintTileKeys.add(key);
        if (!transitionFootprintColliders.has(key)) {
            const collider = new THREE.Mesh(
                transitionFootprintGeometry,
                transitionFootprintMaterial
            );
            collider.name = "TRANSITION_FOOTPRINT_" + x + "_" + z;
            collider.position.set(x + 0.5, wallHeight / 2, z + 0.5);
            collider.visible = false;
            collider.userData = {
                xanaduType: "transition-footprint",
                transitionId: transition.id,
                transitionKind: transition.kind,
                tileX: x,
                tileZ: z,
                footprintWidth: 1,
                footprintDepth: 1,
                playerPassable: true
            };
            world.add(collider);
            placementObstacles.push(collider);
            transitionFootprintColliders.set(key, collider);
        }
        return footprint;
    }
    if (transitionRecords.length) {
        const upMaterial = new THREE.MeshStandardMaterial({
            color: 0x168fe5,
            emissive: 0x062b4a,
            emissiveIntensity: 0.45,
            roughness: 0.58
        });
        const downMaterial = new THREE.MeshStandardMaterial({
            color: 0x26a65b,
            emissive: 0x07351b,
            emissiveIntensity: 0.4,
            roughness: 0.58
        });
        const transitionPointMaterial = new THREE.MeshBasicMaterial({
            color: 0x9b59ff,
            transparent: true,
            opacity: 0.38,
            depthWrite: false
        });
        transitionMaterials.push(upMaterial, downMaterial, transitionPointMaterial);

        function addTransitionPointMarker(transition, point, x, z) {
            if (!worldFloorSet.has(tileKey(x, z))) {
                console.warn("[XANADU] Transition point has no floor tile and was not rendered.", {
                    transitionId: transition.id,
                    point,
                    x,
                    z
                });
                return false;
            }

            registerTransitionFootprint(transition, point, x, z);
            const diameter = 0.8;
            const marker = new THREE.Mesh(
                new THREE.CylinderGeometry(diameter / 2, diameter / 2, wallHeight, 24),
                transitionPointMaterial
            );
            marker.name = "TRANSITION_POINT_" + transition.id + "_" + point.toUpperCase();
            marker.position.set(x + 0.5, wallHeight / 2, z + 0.5);
            marker.renderOrder = 2;
            marker.userData = {
                xanaduType: "transition-point",
                transitionId: transition.id,
                transitionKind: transition.kind,
                point,
                tileX: x,
                tileZ: z,
                diameter,
                height: wallHeight,
                floorY: 0,
                ceilingY: wallHeight,
                passable: true
            };
            world.add(marker);
            transitionPointMarkers.push(marker);
            // Deliberately not registered in placementObstacles or occupiedTiles.
            return true;
        }

        const facingVectors = {
            north: { x: 0, z: -1 },
            east: { x: 1, z: 0 },
            south: { x: 0, z: 1 },
            west: { x: -1, z: 0 }
        };

        for (const transition of transitionRecords) {
            addTransitionPointMarker(transition, "start", transition.x, transition.z);
            if (transition.kind === "area") {
                addTransitionPointMarker(transition, "end", transition.x2, transition.z2);
            }

            if (transition.kind === "up" || transition.kind === "down") {
                const facing = facingVectors[transition.facing];
                if (!facing) continue;
                const material = transition.kind === "up" ? upMaterial : downMaterial;
                const acrossX = facing.x === 0, group = new THREE.Group();
                const stepCount = 3, stepRun = 1 / stepCount, stepRise = 0.25, stairWidth = 0.86, railOffset = 0.39, railHeight = 0.2;
                const side = new THREE.Vector3(-facing.z, 0, facing.x);
                for (let step = 0; step < stepCount; step++) {
                    const height = (transition.kind === "up" ? step + 1 : stepCount - step) * stepRise;
                    const mesh = new THREE.Mesh(new THREE.BoxGeometry(acrossX ? stairWidth : stepRun, height, acrossX ? stepRun : stairWidth), material);
                    const offset = (1 - step) * stepRun;mesh.position.set(facing.x * offset,height/2,facing.z * offset);mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);
                    for(const sign of [-1,1]){const post=new THREE.Mesh(new THREE.BoxGeometry(0.045,railHeight,0.045),material);post.position.set(facing.x*offset+side.x*railOffset,height+railHeight/2,facing.z*offset+side.z*railOffset);post.castShadow=true;post.receiveShadow=true;group.add(post);}
                }
                // Sloped banisters connect the low and high ends on both sides.
                const nearStepHeight=transition.kind==="up"?stepRise:stepCount*stepRise;
                const farStepHeight=transition.kind==="up"?stepCount*stepRise:stepRise;
                const lowPoint=new THREE.Vector3(facing.x*0.45+side.x*railOffset,nearStepHeight+railHeight,facing.z*0.45+side.z*railOffset);
                const highPoint=new THREE.Vector3(-facing.x*0.45+side.x*railOffset,farStepHeight+railHeight,-facing.z*0.45+side.z*railOffset);
                for(const sign of [-1,1]){const start=lowPoint.clone().addScaledVector(side,sign===1?0:-2*railOffset),end=highPoint.clone().addScaledVector(side,sign===1?0:-2*railOffset),direction=end.clone().sub(start);const rail=new THREE.Mesh(new THREE.CylinderGeometry(0.025,0.025,direction.length(),8),material);rail.position.copy(start).add(end).multiplyScalar(0.5);rail.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),direction.normalize());rail.castShadow=true;rail.receiveShadow=true;group.add(rail);}
                group.name="STAIR_"+transition.kind.toUpperCase()+"_"+transition.id;
                group.userData={xanaduType:"staircase",transitionId:transition.id,transitionKind:transition.kind,tileX:transition.x,tileZ:transition.z,footprint:1,stairWidth,stepCount,stepRun,stepRise,railingCount:2,passable:true};
                group.position.set(transition.x+0.5,0,transition.z+0.5);world.add(group);
            }
        }
    }

    /* -----------------------------------------------------
       PLAYER STATE
       ----------------------------------------------------- */

    const centerX = mapData ? (mapData.width - 1) / 2 : START_POSITION.x;
    const centerZ = mapData ? (mapData.height - 1) / 2 : START_POSITION.z;
    const authoredStart = mapData?.startPosition || null;
    const playerRoomTiles = worldTiles.filter(tile => tile.terrain === "startRoom");
    const playerRoomBounds = playerRoomTiles.length
        ? {
            minX: Math.min(...playerRoomTiles.map(tile => tile.x)),
            maxX: Math.max(...playerRoomTiles.map(tile => tile.x)),
            minZ: Math.min(...playerRoomTiles.map(tile => tile.z)),
            maxZ: Math.max(...playerRoomTiles.map(tile => tile.z))
        }
        : null;
    const playerRoomCenter = playerRoomBounds
        ? {
            x: (playerRoomBounds.minX + playerRoomBounds.maxX) / 2,
            z: (playerRoomBounds.minZ + playerRoomBounds.maxZ) / 2
        }
        : null;
    const playerRoomTile = playerRoomCenter
        ? playerRoomTiles.reduce((best, tile) => {
            const distance = (tile.x - playerRoomCenter.x) ** 2 +
                (tile.z - playerRoomCenter.z) ** 2;
            return !best || distance < best.distance
                ? { x: tile.x, z: tile.z, distance }
                : best;
        }, null)
        : null;
    const startTile = authoredStart &&
        worldFloorSet.has(tileKey(authoredStart.x, authoredStart.z))
        ? { x: authoredStart.x, z: authoredStart.z }
        : playerRoomTile
            ? { x: playerRoomTile.x, z: playerRoomTile.z }
            : worldFloorSet.has(tileKey(START_POSITION.x, START_POSITION.z))
                ? START_POSITION
                : worldTiles.reduce((best, tile) => {
                    const distance = (tile.x - centerX) ** 2 + (tile.z - centerZ) ** 2;
                    return !best || distance < best.distance
                        ? { x: tile.x, z: tile.z, distance }
                        : best;
                }, null);

    const requestedPlayerPosition = options.playerPosition || null;
    if (requestedPlayerPosition !== null && (
        !Number.isInteger(requestedPlayerPosition.x) ||
        !Number.isInteger(requestedPlayerPosition.z) ||
        !Number.isInteger(requestedPlayerPosition.direction) ||
        requestedPlayerPosition.direction < 0 ||
        requestedPlayerPosition.direction > 3 ||
        !worldFloorSet.has(tileKey(requestedPlayerPosition.x, requestedPlayerPosition.z)) ||
        occupiedTiles.has(tileKey(requestedPlayerPosition.x, requestedPlayerPosition.z))
    )) {
        throw new TypeError("[XANADU] World Instance received an invalid Player handoff position.");
    }

    const initialPlayerPosition = Object.freeze({
        x: startTile.x,
        z: startTile.z,
        direction: authoredStart?.direction ?? START_POSITION.direction
    });
    const player = {
        ...(requestedPlayerPosition || initialPlayerPosition)
    };

    const MOVEMENT_ANIMATION_DURATION_MS = 380;
    const TURN_ANIMATION_DURATION_MS = 230;
    const HALF_TURN_ANIMATION_DURATION_MS = 360;
    const EYE_RETURN_DURATION_MS = 260;
    const EYE_MAX_YAW_DEGREES = 30, EYE_MAX_PITCH_DEGREES = 45;
    const CAMERA_REST_HEIGHT = 1.65;
    let movementAnimation = null, turnAnimation = null;
    let worldActuation = null;
    let renderedDirectionYaw = -player.direction * Math.PI / 2;
    let eyeLookYaw = 0, eyeLookPitch = 0, eyeLookEngaged = false, eyeReturnAnimation = null;
    const eyeRaycaster = new THREE.Raycaster();
    function applyCameraLook() { camera.rotation.order = "YXZ"; camera.rotation.y = renderedDirectionYaw - eyeLookYaw * Math.PI / 180; camera.rotation.x = eyeLookPitch * Math.PI / 180; }
    function beginEyeLook() { if (movementLocked || movementAnimation || turnAnimation || eyeReturnAnimation) return false; eyeLookEngaged = true; return true; }
    function setEyeLookOffset(yawDegrees, pitchDegrees) {
        if (!eyeLookEngaged || movementLocked || !Number.isFinite(yawDegrees) || !Number.isFinite(pitchDegrees)) return false;
        eyeLookYaw = Math.max(-EYE_MAX_YAW_DEGREES, Math.min(EYE_MAX_YAW_DEGREES, yawDegrees)); eyeLookPitch = Math.max(-EYE_MAX_PITCH_DEGREES, Math.min(EYE_MAX_PITCH_DEGREES, pitchDegrees)); eyeReturnAnimation = null; applyCameraLook(); return getEyeLookState();
    }
    function releaseEyeLook() { if (!eyeLookEngaged) return false; eyeReturnAnimation = { fromYaw: eyeLookYaw, fromPitch: eyeLookPitch, startedAt: null }; return true; }
    function updateEyeReturn(timestamp) {
        if (!eyeReturnAnimation) return; if (eyeReturnAnimation.startedAt === null) eyeReturnAnimation.startedAt = timestamp;
        const progress = Math.min(1, Math.max(0, timestamp - eyeReturnAnimation.startedAt) / EYE_RETURN_DURATION_MS), eased = 1 - Math.pow(1 - progress, 3);
        eyeLookYaw = eyeReturnAnimation.fromYaw * (1 - eased); eyeLookPitch = eyeReturnAnimation.fromPitch * (1 - eased); applyCameraLook();
        if (progress >= 1) { eyeLookYaw = 0; eyeLookPitch = 0; eyeReturnAnimation = null; eyeLookEngaged = false; applyCameraLook(); }
    }
    function getEyeLookState() { return Object.freeze({ engaged: eyeLookEngaged, yaw: eyeLookYaw, pitch: eyeLookPitch, headingDegrees: ((player.direction * 90 + eyeLookYaw) % 360 + 360) % 360, maxYaw: EYE_MAX_YAW_DEGREES, maxPitch: EYE_MAX_PITCH_DEGREES }); }
    function getEyeObservation() {
        if (movementLocked) return Object.freeze({ available: false, message: "The Eye is unavailable during Combat." });
        scene.updateMatrixWorld(true); camera.updateMatrixWorld(true); eyeRaycaster.setFromCamera(new THREE.Vector2(0, 0), camera); eyeRaycaster.near = 0; eyeRaycaster.far = 3;
        const hits = eyeRaycaster.intersectObjects(scene.children, true);
        let nearestTarget = null, nearestBlockerDistance = Infinity;
        for (const hit of hits) {
            let object = hit.object, hidden = false;
            while (object && !observationTargets.has(object)) { if (!object.visible) hidden = true; object = object.parent; }
            if (object) {
                if (hidden || !object.visible) continue;
                if (!nearestTarget) nearestTarget = { target: observationTargets.get(object), distance: hit.distance };
                continue;
            }
            const materialList = Array.isArray(hit.object?.material) ? hit.object.material : [hit.object?.material];
            const blocksEye = Boolean(hit.object?.isMesh && materialList.some(material => material && material.visible !== false && Number(material.opacity ?? 1) > 0.05));
            if (blocksEye) nearestBlockerDistance = Math.min(nearestBlockerDistance, hit.distance);
        }
        if (nearestTarget && nearestTarget.distance <= nearestBlockerDistance + 0.12) {
            const { target, distance } = nearestTarget;
            return Object.freeze({ available: true, found: true, id: target.id, type: target.type, action: target.action, label: target.label, message: String(target.describe()), distance });
        }
        return Object.freeze({ available: true, found: false, message: "Nothing distinct catches the Eye." });
    }

    function syncWorldPosition({ preserveTranslation = false } = {}) {
        if (!preserveTranslation) {
            world.position.set(
                -(player.x + 0.5),
                0,
                -(player.z + 0.5)
            );
        }

        applyCameraLook();
        refreshHintOutlines();
    }

    function updateMovementAnimation(timestamp) {
        if (!movementAnimation) {
            camera.position.set(0, CAMERA_REST_HEIGHT, 0);
            camera.rotation.z = 0;
            return;
        }

        if (movementAnimation.startedAt === null) movementAnimation.startedAt = timestamp;
        const elapsed = Math.max(0, timestamp - movementAnimation.startedAt);
        const progress = Math.min(1, elapsed / MOVEMENT_ANIMATION_DURATION_MS);
        const eased = progress * progress * (3 - 2 * progress);
        const stridePhase = progress * Math.PI * 2;
        const bob = Math.sin(stridePhase) * 0.035;
        const sway = Math.sin(stridePhase) * 0.018;

        world.position.x = movementAnimation.fromX + (movementAnimation.toX - movementAnimation.fromX) * eased;
        world.position.z = movementAnimation.fromZ + (movementAnimation.toZ - movementAnimation.fromZ) * eased;
        camera.position.set(sway, CAMERA_REST_HEIGHT + bob, 0);
        camera.rotation.z = -Math.sin(stridePhase) * 0.009;

        if (progress >= 1) {
            world.position.set(movementAnimation.toX, 0, movementAnimation.toZ);
            camera.position.set(0, CAMERA_REST_HEIGHT, 0);
            camera.rotation.z = 0;
            movementAnimation = null;
        }
    }

    function updateTurnAnimation(timestamp) {
        if (!turnAnimation) return;
        if (turnAnimation.startedAt === null) turnAnimation.startedAt = timestamp;
        const progress = Math.min(1, Math.max(0, timestamp - turnAnimation.startedAt) / turnAnimation.duration);
        const eased = progress < 0.5
            ? 4 * progress * progress * progress
            : 1 - Math.pow(-2 * progress + 2, 3) / 2;
        renderedDirectionYaw = turnAnimation.fromYaw + (turnAnimation.toYaw - turnAnimation.fromYaw) * eased;
        applyCameraLook();
        if (progress >= 1) {
            renderedDirectionYaw = turnAnimation.toYaw;
            turnAnimation = null;
            applyCameraLook();
        }
    }

    syncWorldPosition();

    function setPlayerPosition(position) {
        if (!position || !Number.isInteger(position.x) ||
            !Number.isInteger(position.z) ||
            !Number.isInteger(position.direction) ||
            position.direction < 0 || position.direction > 3) {
            throw new TypeError("[XANADU] Player position requires integer coordinates and cardinal facing.");
        }

        const key = tileKey(position.x, position.z);
        if (!worldFloorSet.has(key) || occupiedTiles.has(key)) {
            throw new RangeError("[XANADU] Player destination is not an available floor tile.");
        }

        movementAnimation = null; turnAnimation = null;
        worldActuation?.cancelForward();
        eyeLookYaw = 0; eyeLookPitch = 0; eyeLookEngaged = false; eyeReturnAnimation = null;
        Object.assign(player, {
            x: position.x,
            z: position.z,
            direction: position.direction
        });
        renderedDirectionYaw = -player.direction * Math.PI / 2;
        camera.position.set(0, CAMERA_REST_HEIGHT, 0); camera.rotation.z = 0;
        syncWorldPosition();
        return Object.freeze({ ...player });
    }

    function resetPlayerPosition() {
        movementAnimation = null; turnAnimation = null;
        worldActuation?.cancelForward();
        eyeLookYaw = 0; eyeLookPitch = 0; eyeLookEngaged = false; eyeReturnAnimation = null;
        Object.assign(player, initialPlayerPosition);
        renderedDirectionYaw = -player.direction * Math.PI / 2;
        camera.position.set(0, CAMERA_REST_HEIGHT, 0); camera.rotation.z = 0;
        syncWorldPosition();
        return Object.freeze({ ...player });
    }

    /* -----------------------------------------------------
       MOVEMENT LOCK
       ----------------------------------------------------- */

    let movementLocked = false;

    function setMovementLocked(locked) {
        if (typeof locked !== "boolean") {
            throw new TypeError(
                "[XANADU] Movement lock value must be boolean."
            );
        }

        movementLocked = locked;
        if (movementLocked) worldActuation?.cancelForward();
        if (movementLocked && eyeLookEngaged) releaseEyeLook();

        return movementLocked;
    }

    function isMovementLocked() {
        return movementLocked;
    }

    /* -----------------------------------------------------
       COLLISION
       ----------------------------------------------------- */

    function isBlockedByYomaEdge(nextX, nextZ) {
        const deltaX = nextX - player.x;
        const deltaZ = nextZ - player.z;
        if ((deltaX !== 0 && deltaZ !== 0) || (deltaX === 0 && deltaZ === 0)) {
            return false;
        }

        const dx = Math.sign(deltaX);
        const dz = Math.sign(deltaZ);
        const direction = dx > 0 ? "east" : dx < 0 ? "west" : dz > 0 ? "south" : "north";
        const opposite = {
            north: "south",
            east: "west",
            south: "north",
            west: "east"
        }[direction];
        const steps = Math.ceil(Math.abs(deltaX || deltaZ));

        for (let step = 0; step < steps; step++) {
            const currentX = Math.floor(player.x + dx * step);
            const currentZ = Math.floor(player.z + dz * step);
            const nextTileX = currentX + dx;
            const nextTileZ = currentZ + dz;
            if (
                blockedYomaEdges.has(tileKey(currentX, currentZ) + "," + direction) ||
                blockedYomaEdges.has(tileKey(nextTileX, nextTileZ) + "," + opposite)
            ) {
                return true;
            }
        }
        return false;
    }

    function setYomaEdgeBlocked(x, z, direction, blocked = true) {
        if (!Number.isInteger(x) || !Number.isInteger(z) ||
            !["north", "east", "south", "west"].includes(direction) ||
            typeof blocked !== "boolean") {
            throw new TypeError("[XANADU] Yōma edge updates require integer coordinates, a cardinal direction, and a boolean state.");
        }
        const key = tileKey(x, z) + "," + direction;
        if (blocked) blockedYomaEdges.add(key);
        else blockedYomaEdges.delete(key);
        return blockedYomaEdges.has(key);
    }

    function isPlacementClear(object) {
        if (!object || typeof object.updateMatrixWorld !== "function") return false;
        world.updateMatrixWorld(true);
        object.updateMatrixWorld(true);
        const bounds = new THREE.Box3().setFromObject(object);
        if (bounds.isEmpty()) return false;

        for (const obstacle of placementObstacles) {
            obstacle.updateMatrixWorld(true);
            const obstacleBounds = new THREE.Box3().setFromObject(obstacle);
            if (!obstacleBounds.isEmpty() && bounds.intersectsBox(obstacleBounds)) {
                return false;
            }
        }
        return true;
    }

    function isBlockedByDoor(nextX, nextZ) {
        const deltaX = nextX - player.x;
        const deltaZ = nextZ - player.z;
        if ((deltaX !== 0 && deltaZ !== 0) || (deltaX === 0 && deltaZ === 0)) return false;
        const dx = Math.sign(deltaX), dz = Math.sign(deltaZ);
        const direction = dx > 0 ? "east" : dx < 0 ? "west" : dz > 0 ? "south" : "north";
        const steps = Math.ceil(Math.abs(deltaX || deltaZ));
        for (let step = 0; step < steps; step++) {
            const currentX = Math.floor(player.x + dx * step);
            const currentZ = Math.floor(player.z + dz * step);
            const door = doorRecords.get(tileKey(currentX,currentZ) + "," + direction);
            if (!door || door.opened) continue;
            return true;
        }
        return false;
    }

    function isWalkable(x, z) {
        const key = tileKey(x, z);
        return worldFloorSet.has(key) &&
            !occupiedTiles.has(key) &&
            !isBlockedByYomaEdge(x, z) &&
            !isBlockedByDoor(x, z);
    }

    function findNearestWalkableTileOutsideView(originX, originZ) {
        if (!Number.isFinite(originX) || !Number.isFinite(originZ)) return null;
        camera.updateMatrixWorld(true);
        const viewProjection = new THREE.Matrix4().multiplyMatrices(
            camera.projectionMatrix, camera.matrixWorldInverse
        );
        const frustum = new THREE.Frustum().setFromProjectionMatrix(viewProjection);
        const candidates = [];
        for (const key of worldFloorSet) {
            const [x, z] = key.split(",").map(Number);
            if (!isWalkable(x, z)) continue;
            const center = new THREE.Vector3(x + 0.5, 0.06, z + 0.5);
            const tileBounds = new THREE.Box3(
                new THREE.Vector3(x, -0.12, z),
                new THREE.Vector3(x + 1, 0, z + 1)
            );
            if (frustum.intersectsBox(tileBounds)) continue;
            const dx = center.x - originX, dz = center.z - originZ;
            candidates.push({ x, z, distance: dx * dx + dz * dz });
        }
        candidates.sort((a, b) => a.distance - b.distance);
        return candidates.length ? { x: candidates[0].x, z: candidates[0].z } : null;
    }

    function validateYomaFootprint(center, width, depth, yaw, reservedFootprints = []) {
        if (!center || !Number.isFinite(center.x) || !Number.isFinite(center.z) ||
            !Number.isFinite(width) || width <= 0 || !Number.isFinite(depth) || depth <= 0 ||
            !Number.isFinite(yaw) || !Array.isArray(reservedFootprints)) {
            return Object.freeze({ valid: false, reason: "invalid-footprint", tiles: [] });
        }
        const cosine=Math.cos(yaw), sine=Math.sin(yaw), hw=width/2, hd=depth/2;
        const corners=[[-hw,-hd],[hw,-hd],[hw,hd],[-hw,hd]].map(([x,z])=>({
            x:center.x+x*cosine+z*sine, z:center.z-x*sine+z*cosine
        }));
        const axes=[{x:1,z:0},{x:0,z:1}];
        for(let i=0;i<4;i++){const a=corners[i],b=corners[(i+1)%4];axes.push({x:-(b.z-a.z),z:b.x-a.x});}
        const project=(points,axis)=>points.map(p=>p.x*axis.x+p.z*axis.z);
        const separated=(a,b,allAxes)=>allAxes.some(axis=>{
            const pa=project(a,axis),pb=project(b,axis);
            return Math.max(...pa)<=Math.min(...pb)+1e-8||Math.max(...pb)<=Math.min(...pa)+1e-8;
        });
        const tiles=[];
        const minX=Math.floor(Math.min(...corners.map(p=>p.x))+1e-8),maxX=Math.floor(Math.max(...corners.map(p=>p.x))-1e-8);
        const minZ=Math.floor(Math.min(...corners.map(p=>p.z))+1e-8),maxZ=Math.floor(Math.max(...corners.map(p=>p.z))-1e-8);
        for(let x=minX;x<=maxX;x++)for(let z=minZ;z<=maxZ;z++){
            const square=[{x,z},{x:x+1,z},{x:x+1,z:z+1},{x,z:z+1}];
            if(separated(corners,square,axes))continue;
            const key=tileKey(x,z);
            if(!worldFloorSet.has(key))return Object.freeze({valid:false,reason:"footprint-over-void",tiles:Object.freeze(tiles)});
            if(occupiedTiles.has(key))return Object.freeze({valid:false,reason:"footprint-over-occupied-tile",tiles:Object.freeze(tiles)});
            tiles.push(key);
        }
        if(!tiles.length)return Object.freeze({valid:false,reason:"footprint-covers-no-floor",tiles:[]});
        // Clear authored pillar/door geometry as well as floor coverage.
        world.updateMatrixWorld(true);
        // Floor coordinates are map-local; obstacle bounds are transformed
        // through the translated world root. Compare in the same coordinate space.
        const bounds={
            minX:Math.min(...corners.map(p=>p.x))+world.position.x,
            maxX:Math.max(...corners.map(p=>p.x))+world.position.x,
            minZ:Math.min(...corners.map(p=>p.z))+world.position.z,
            maxZ:Math.max(...corners.map(p=>p.z))+world.position.z
        };
        for(const obstacle of placementObstacles){
            obstacle.updateMatrixWorld(true);const box=new THREE.Box3().setFromObject(obstacle);
            if(box.isEmpty())continue;
            const obstacleCorners=[
                {x:box.min.x,z:box.min.z},{x:box.max.x,z:box.min.z},
                {x:box.max.x,z:box.max.z},{x:box.min.x,z:box.max.z}
            ];
            if(!separated(corners,obstacleCorners,axes))
                return Object.freeze({valid:false,reason:"footprint-intersects-obstacle",tiles:Object.freeze(tiles)});
        }
        for(const reserved of reservedFootprints){
            if(!reserved||!Array.isArray(reserved.corners))continue;
            const otherAxes=[{x:1,z:0},{x:0,z:1}];
            for(let i=0;i<reserved.corners.length;i++){const a=reserved.corners[i],b=reserved.corners[(i+1)%reserved.corners.length];otherAxes.push({x:-(b.z-a.z),z:b.x-a.x});}
            if(!separated(corners,reserved.corners,[...axes,...otherAxes]))
                return Object.freeze({valid:false,reason:"footprint-overlaps-another-yoma",tiles:Object.freeze(tiles)});
        }
        return Object.freeze({valid:true,reason:null,tiles:Object.freeze(tiles),corners:Object.freeze(corners.map(p=>Object.freeze({...p}))),center:Object.freeze({x:center.x,z:center.z}),width,depth,yaw});
    }

    function inspect() {
        const vectors = [
            { x: 0, z: -1 }, { x: 1, z: 0 },
            { x: 0, z: 1 }, { x: -1, z: 0 }
        ];
        const direction = vectors[player.direction];
        let target = null;

        // Inspect the nearest target up to two tiles directly ahead.
        for (let distance = 1; distance <= 2; distance++) {
            const targetX = player.x + direction.x * distance;
            const targetZ = player.z + direction.z * distance;
            const facing = ["north", "east", "south", "west"][player.direction];
            target = [...inspectableTargets.values()].find(entry =>
                entry.x === targetX &&
                entry.z === targetZ &&
                (entry.direction === null || entry.direction === undefined || entry.direction === facing)
            );
            if (target) break;
        }

        if (!target) return Object.freeze({ success: false, reason: "Nothing to inspect ahead." });
        const result = target.inspect();
        return Object.freeze({
            success: true,
            target: Object.freeze({ id: target.id, type: target.type, x: target.x, z: target.z }),
            result: result && typeof result === "object" ? Object.freeze({ ...result }) : result
        });
    }

    /* -----------------------------------------------------
       MOVEMENT SESSION INTEGRATION
       ----------------------------------------------------- */

    function recordSuccessfulStep() {
        const playerState = Object.freeze({ ...player });

        advanceStalkerFootprints(playerState);

        if (typeof options.onStep === "function") {
            options.onStep(playerState);
            return;
        }

        const runtime = window.XANADU_RUNTIME;

        const gameplay =
            runtime?.getAuthority?.("gameplay");

        if (
            gameplay &&
            typeof gameplay.incrementSession === "function"
        ) {
            gameplay.incrementSession("steps", 1);
        }
    }

    /* -----------------------------------------------------
       MOVEMENT
       ----------------------------------------------------- */

    function moveForward(distance) {
        if (movementLocked || movementAnimation || turnAnimation || eyeLookEngaged) {
            return false;
        }

        if (
            typeof distance !== "number" ||
            !Number.isFinite(distance) ||
            distance === 0
        ) {
            return false;
        }

        const vectors = [
            { x: 0, z: -1 },
            { x: 1, z: 0 },
            { x: 0, z: 1 },
            { x: -1, z: 0 }
        ];

        const vector = vectors[player.direction];

        const nextX = player.x + vector.x * distance;
        const nextZ = player.z + vector.z * distance;

        if (isBlockedByDoor(nextX, nextZ)) return false;

        if (!isWalkable(nextX, nextZ)) {
            return false;
        }

        const fromX = world.position.x;
        const fromZ = world.position.z;

        player.x = nextX;
        player.z = nextZ;

        syncWorldPosition({ preserveTranslation: true });
        movementAnimation = {
            fromX,
            fromZ,
            toX: -(player.x + 0.5),
            toZ: -(player.z + 0.5),
            startedAt: null
        };

        recordSuccessfulStep();

        return true;
    }

    function turn(amount) {
        if (movementLocked || movementAnimation || turnAnimation || eyeLookEngaged || !Number.isInteger(amount)) {
            return false;
        }

        const normalizedAmount = ((amount % 4) + 4) % 4;
        if (normalizedAmount === 0) return false;
        const signedSteps = normalizedAmount === 2
            ? 2
            : normalizedAmount === 3
                ? -1
                : 1;

        const fromYaw = renderedDirectionYaw;
        player.direction = (player.direction + normalizedAmount) % 4;
        const yawDelta = -signedSteps * Math.PI / 2;
        turnAnimation = {
            fromYaw,
            toYaw: fromYaw + yawDelta,
            duration: normalizedAmount === 2 ? HALF_TURN_ANIMATION_DURATION_MS : TURN_ANIMATION_DURATION_MS,
            startedAt: null
        };
        return true;
    }

    /* -----------------------------------------------------
       WORLD-LOCAL ACTUATION AND INPUT
       ----------------------------------------------------- */

    worldActuation = createWorldActuation({
        moveForward,
        turn,
        isMovementAnimating: () => movementAnimation !== null,
        isTurnAnimating: () => turnAnimation !== null,
        isMovementLocked: () => movementLocked,
        isEyeLookEngaged: () => eyeLookEngaged || eyeReturnAnimation !== null
    });

    function handleKeyDown(event) {
        const key = event.key.toLowerCase();

        if (
            [
                "w", "s", "a", "d",
                "arrowup", "arrowdown",
                "arrowleft", "arrowright"
            ].includes(key)
        ) {
            event.preventDefault();
        }

        if (event.repeat) return;

        switch (key) {
            case "w":
            case "arrowup":
                worldActuation.pressForward();
                break;

            case "s":
            case "arrowdown":
                worldActuation.requestPop();
                break;

            case "a":
            case "arrowleft":
                worldActuation.requestTurn(-1);
                break;

            case "d":
            case "arrowright":
                worldActuation.requestTurn(1);
                break;
        }
    }

    function handleKeyUp(event) {
        const key = event.key.toLowerCase();
        if (key === "w" || key === "arrowup") {
            event.preventDefault();
            worldActuation.releaseForward();
        }
    }

    function handleWindowBlur() {
        worldActuation.releaseForward();
    }

    if (!previewOnly) {
        window.addEventListener("keydown", handleKeyDown);
        window.addEventListener("keyup", handleKeyUp);
        window.addEventListener("blur", handleWindowBlur);
    }

    /* -----------------------------------------------------
       RESIZE
       ----------------------------------------------------- */

    function handleResize() {
        const width = window.innerWidth;
        const height = window.innerHeight;

        camera.aspect = width / height;
        camera.updateProjectionMatrix();

        renderer.setSize(width, height, false);

        renderer.setPixelRatio(
            Math.min(window.devicePixelRatio || 1, 2)
        );
    }

    if (!previewOnly) window.addEventListener("resize", handleResize);


    /* -----------------------------------------------------
       STALKER FOOTPRINT FLOOR DECAL
       ----------------------------------------------------- */

    function getStalkerFootprintTexture() {
        if (stalkerFootprintTexture) return stalkerFootprintTexture;
        const source = new URL(
            "Authorities/09_ASSET/STALKER/FOOTPRINT_DECAL.svg",
            document.baseURI
        );
        stalkerFootprintTexture = new THREE.TextureLoader().load(
            source.href,
            undefined,
            undefined,
            error => console.error("[XANADU] Stalker footprint decal texture could not be loaded.", error)
        );
        stalkerFootprintTexture.colorSpace = THREE.SRGBColorSpace;
        stalkerFootprintTexture.anisotropy = renderer.capabilities.getMaxAnisotropy();
        return stalkerFootprintTexture;
    }

    function createStalkerFootprintDecal(id, x, z, direction = 0) {
        if (typeof id !== "string" || !id.trim() ||
            !Number.isFinite(x) || !Number.isFinite(z) ||
            !Number.isInteger(direction) || direction < 0 || direction > 3) {
            return false;
        }
        removeStalkerFootprintDecal(id);
        // Resolver volume spans one complete floor tile. Its bounds, rather
        // than an assumed point origin, determine the decal's snapped center.
        const resolverGeometry = new THREE.BoxGeometry(1, 0.02, 1);
        resolverGeometry.computeBoundingBox();
        const resolverMaterial = new THREE.MeshBasicMaterial({ visible: false });
        const resolver = new THREE.Mesh(resolverGeometry, resolverMaterial);
        resolver.position.set(x + 0.5, 0.01, z + 0.5);
        resolver.updateMatrixWorld(true);
        const resolverBounds = new THREE.Box3().setFromObject(resolver);
        const snappedX = Math.floor((resolverBounds.min.x + resolverBounds.max.x) * 0.5) + 0.5;
        const snappedZ = Math.floor((resolverBounds.min.z + resolverBounds.max.z) * 0.5) + 0.5;
        resolver.position.set(snappedX, 0.01, snappedZ);
        world.add(resolver);

        // The plane covers the tile for stable UV/resolver alignment. The
        // transparent SVG artwork itself depicts a human-sized bipedal track.
        const geometry = new THREE.PlaneGeometry(1, 1);
        geometry.computeBoundingBox();
        const material = new THREE.MeshBasicMaterial({
            map: getStalkerFootprintTexture(),
            transparent: true,
            alphaTest: 0.025,
            depthWrite: false,
            side: THREE.DoubleSide,
            toneMapped: false,
            polygonOffset: true,
            polygonOffsetFactor: -1,
            polygonOffsetUnits: -1
        });
        const mesh = new THREE.Mesh(geometry, material);
        mesh.name = "STALKER_FOOTPRINT_DECAL_" + id;
        mesh.rotation.set(-Math.PI / 2, -direction * Math.PI / 2, 0);
        mesh.position.set(snappedX, 0.012, snappedZ);
        mesh.renderOrder = 10;
        mesh.frustumCulled = false;
        world.add(mesh);
        stalkerFootprintDecals.set(id, {
            mesh, geometry, material,
            resolver, resolverGeometry, resolverMaterial,
            animation: null
        });
        return true;
    }

    function updateStalkerFootprintDecal(id, x, z, direction = 0, onComplete = null) {
        const record = stalkerFootprintDecals.get(id);
        if (!record || !Number.isFinite(x) || !Number.isFinite(z) ||
            !Number.isInteger(direction) || direction < 0 || direction > 3 ||
            (onComplete !== null && typeof onComplete !== "function")) {
            return false;
        }
        const targetX = x + 0.5;
        const targetZ = z + 0.5;
        record.mesh.rotation.y = -direction * Math.PI / 2;
        const fromX = record.mesh.position.x;
        const fromZ = record.mesh.position.z;
        if (Math.hypot(targetX - fromX, targetZ - fromZ) < 0.0001) {
            record.mesh.position.set(targetX, 0.012, targetZ);
            record.resolver.position.set(targetX, 0.01, targetZ);
            if (onComplete) onComplete();
            return true;
        }
        record.animation = {
            fromX,
            fromZ,
            toX: targetX,
            toZ: targetZ,
            startedAt: null,
            duration: MOVEMENT_ANIMATION_DURATION_MS,
            onComplete
        };
        return true;
    }

    function removeStalkerFootprintDecal(id) {
        const record = stalkerFootprintDecals.get(id);
        if (!record) return false;
        world.remove(record.mesh);
        world.remove(record.resolver);
        record.geometry.dispose();
        record.material.dispose();
        record.resolverGeometry.dispose();
        record.resolverMaterial.dispose();
        stalkerFootprintDecals.delete(id);
        return true;
    }

    function updateStalkerFootprintAnimations(timestamp) {
        for (const [id, record] of stalkerFootprintDecals) {
            const animation = record.animation;
            if (!animation) continue;
            if (animation.startedAt === null) animation.startedAt = timestamp;
            const progress = Math.min(1, Math.max(0,
                (timestamp - animation.startedAt) / animation.duration
            ));
            const eased = progress * progress * (3 - 2 * progress);
            record.mesh.position.x = animation.fromX +
                (animation.toX - animation.fromX) * eased;
            record.mesh.position.z = animation.fromZ +
                (animation.toZ - animation.fromZ) * eased;
            record.resolver.position.set(
                record.mesh.position.x, 0.01, record.mesh.position.z
            );
            if (progress >= 1) {
                record.mesh.position.set(animation.toX, 0.012, animation.toZ);
                record.resolver.position.set(animation.toX, 0.01, animation.toZ);
                record.animation = null;
                if (typeof animation.onComplete === "function") {
                    try { animation.onComplete(); }
                    catch (error) {
                        console.error("[XANADU] Stalker footprint completion callback failed.", id, error);
                    }
                }
            }
        }
        for (const record of bakenekoRecords.values()) {
            if (record.groomingPaw) record.groomingPaw.rotation.z = -0.55 + Math.sin(timestamp * 0.008) * 0.12;
        }
    }

    /* -----------------------------------------------------
       ROOM-BOUND STALKER ENCOUNTERS
       ----------------------------------------------------- */

    const stalkerEncounters = new Map();
    const bakenekoRecords = new Map();

    function getStalkerRoomId(x, z) {
        const tileX = Math.floor(x), tileZ = Math.floor(z);
        const authoredRooms = Array.isArray(mapData?.roomBounds) ? mapData.roomBounds : [];
        for (let index = 0; index < authoredRooms.length; index++) {
            const room = authoredRooms[index];
            const points = Array.isArray(room.points) ? room.points : [
                { x: room.x1, z: room.z1 }, { x: room.x2, z: room.z1 },
                { x: room.x2, z: room.z2 }, { x: room.x1, z: room.z2 }
            ];
            // Floor-fill polygons are expressed on tile boundaries; sample their tile centers.
            // Legacy/manual polygons remain expressed in tile-index coordinates.
            const sampleX = room.tileAligned ? tileX + 0.5 : tileX;
            const sampleZ = room.tileAligned ? tileZ + 0.5 : tileZ;
            let inside = false;
            for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
                const a = points[j], b = points[i];
                const cross = (sampleX - a.x) * (b.z - a.z) - (sampleZ - a.z) * (b.x - a.x);
                if (Math.abs(cross) < 1e-7 &&
                    sampleX >= Math.min(a.x, b.x) && sampleX <= Math.max(a.x, b.x) &&
                    sampleZ >= Math.min(a.z, b.z) && sampleZ <= Math.max(a.z, b.z)) {
                    inside = true;
                    break;
                }
                if (((a.z > sampleZ) !== (b.z > sampleZ)) &&
                    sampleX < (b.x - a.x) * (sampleZ - a.z) / (b.z - a.z) + a.x) inside = !inside;
            }
            if (inside) return room.id || "room-" + (index + 1);
        }
        return hintRoomByTile.get(tileKey(tileX, tileZ)) || null;
    }

    function stalkerStepAllowed(fromX, fromZ, toX, toZ) {
        const dx = toX - fromX, dz = toZ - fromZ;
        if (Math.abs(dx) + Math.abs(dz) !== 1) return false;
        const destinationKey = tileKey(toX, toZ);
        if (!worldFloorSet.has(destinationKey) || occupiedTiles.has(destinationKey) || isBlockedByYomaEdge(toX, toZ)) return false;
        const direction = dx > 0 ? "east" : dx < 0 ? "west" : dz > 0 ? "south" : "north";
        const door = doorRecords.get(tileKey(fromX, fromZ) + "," + direction);
        return !door || door.opened === true;
    }

    function findStalkerStep(encounter, targetX, targetZ) {
        const startKey = tileKey(encounter.x, encounter.z);
        const targetKey = tileKey(targetX, targetZ);
        if (startKey === targetKey) return null;
        const queue = [{ x: encounter.x, z: encounter.z }];
        const parent = new Map([[startKey, null]]);
        let cursor = 0;
        while (cursor < queue.length) {
            const current = queue[cursor++];
            for (const [dx, dz] of [[0,-1],[1,0],[0,1],[-1,0]]) {
                const x = current.x + dx, z = current.z + dz, key = tileKey(x, z);
                if (parent.has(key) || getStalkerRoomId(x, z) !== encounter.roomId) continue;
                if (!stalkerStepAllowed(current.x, current.z, x, z)) continue;
                parent.set(key, tileKey(current.x, current.z));
                if (key === targetKey) {
                    let stepKey = key;
                    while (parent.get(stepKey) !== startKey && parent.get(stepKey) !== null) stepKey = parent.get(stepKey);
                    const [stepX, stepZ] = stepKey.split(",").map(Number);
                    return { x: stepX, z: stepZ };
                }
                queue.push({ x, z });
            }
        }
        return null;
    }

    function createBakeneko(encounter) {
        if (bakenekoRecords.has(encounter.id)) return bakenekoRecords.get(encounter.id);
        const cat = new THREE.Group();
        cat.name = "BAKANEKO_" + encounter.id;
        const coat = new THREE.MeshStandardMaterial({ color: 0x302b35, roughness: 0.82 });
        const lightCoat = new THREE.MeshStandardMaterial({ color: 0xc8b9a5, roughness: 0.9 });
        const eye = new THREE.MeshStandardMaterial({ color: 0xd7b65d, emissive: 0x6b4d18, emissiveIntensity: 0.25 });
        const add = (geometry, material, x, y, z, sx = 1, sy = 1, sz = 1) => {
            const mesh = new THREE.Mesh(geometry, material);
            mesh.position.set(x, y, z);
            mesh.scale.set(sx, sy, sz);
            mesh.userData.xanaduPreviewOwnedMaterial = true;
            cat.add(mesh);
            return mesh;
        };
        add(new THREE.SphereGeometry(0.16, 12, 9), coat, -0.04, 0.17, 0, 1.25, 0.72, 0.82);
        add(new THREE.SphereGeometry(0.115, 12, 10), coat, 0.105, 0.29, 0.015, 1, 0.95, 0.9);
        add(new THREE.ConeGeometry(0.055, 0.13, 5), coat, 0.035, 0.405, -0.065, 1, 1, 1).rotation.z = -0.18;
        add(new THREE.ConeGeometry(0.055, 0.13, 5), coat, 0.17, 0.405, -0.065, 1, 1, 1).rotation.z = 0.18;
        add(new THREE.SphereGeometry(0.025, 8, 6), eye, 0.19, 0.31, 0.09, 1, 0.7, 0.7);
        add(new THREE.SphereGeometry(0.065, 10, 8), lightCoat, 0.01, 0.17, 0.09, 1, 0.7, 0.45);
        const groomingPaw = add(new THREE.SphereGeometry(0.052, 9, 7), coat, 0.17, 0.35, 0.12, 0.8, 1.2, 0.8);
        groomingPaw.rotation.z = -0.55;
        add(new THREE.SphereGeometry(0.055, 9, 7), coat, -0.13, 0.095, 0.075, 1.1, 0.55, 0.8);
        const tailCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(-0.16, 0.18, -0.02),
            new THREE.Vector3(-0.27, 0.25, -0.02),
            new THREE.Vector3(-0.28, 0.36, 0.015),
            new THREE.Vector3(-0.2, 0.39, 0.04)
        ]);
        add(new THREE.TubeGeometry(tailCurve, 12, 0.025, 6, false), coat, 0, 0, 0);
        const facingOffset = [
            { x: 0, z: -0.24 }, { x: 0.24, z: 0 },
            { x: 0, z: 0.24 }, { x: -0.24, z: 0 }
        ][player.direction] || { x: 0, z: -0.24 };
        cat.position.set(encounter.x + 0.5 + facingOffset.x, 0.025, encounter.z + 0.5 + facingOffset.z);
        cat.rotation.y = -player.direction * Math.PI / 2;
        world.add(cat);
        const record = { object: cat, materials: [coat, lightCoat, eye], groomingPaw };
        bakenekoRecords.set(encounter.id, record);
        registerObservationTarget({
            id: "bakeneko_" + encounter.id,
            type: "bakeneko",
            object: cat,
            x: encounter.x,
            z: encounter.z,
            label: "A small Bakeneko",
            describe: () => "A small Bakeneko sits where the bloody footprints have resolved, quietly grooming its raised paw. The trail was never a pursuer at all."
        });
        return record;
    }

    function advanceStalkerFootprints(playerState) {
        const playerRoomId = getStalkerRoomId(playerState.x, playerState.z);
        for (const encounter of stalkerEncounters.values()) {
            if (encounter.resolved || encounter.moving || !playerRoomId || playerRoomId !== encounter.roomId) continue;
            if (encounter.x === playerState.x && encounter.z === playerState.z) {
                encounter.resolved = true;
                createBakeneko(encounter);
                continue;
            }
            const next = findStalkerStep(encounter, playerState.x, playerState.z);
            if (!next) continue;
            const dx = next.x - encounter.x, dz = next.z - encounter.z;
            const direction = dx > 0 ? 1 : dx < 0 ? 3 : dz > 0 ? 2 : 0;
            encounter.moving = true;
            updateStalkerFootprintDecal(encounter.id, next.x, next.z, direction, () => {
                encounter.x = next.x;
                encounter.z = next.z;
                encounter.moving = false;
                if (encounter.x === player.x && encounter.z === player.z) {
                    encounter.resolved = true;
                    createBakeneko(encounter);
                }
            });
        }
    }

    function initializeStalkerEncounters() {
        if (previewOnly) return;
        const roomMarkers = new Map();
        for (const placement of mapData?.placements || []) {
            if (placement.type !== "stalkerSpawnMarker" || placement.slot !== "center") continue;
            const roomId = getStalkerRoomId(placement.x, placement.z);
            if (!roomId || !worldFloorSet.has(tileKey(placement.x, placement.z))) continue;
            if (roomMarkers.has(roomId)) {
                console.error("[XANADU] More than one Stalker marker was supplied for a room; later marker ignored.", { roomId, placement });
                continue;
            }
            const id = "stalker_" + String(mapData.id || "floor") + "_" + placement.x + "_" + placement.z;
            const encounter = { id, roomId, x: placement.x, z: placement.z, moving: false, resolved: false };
            if (!createStalkerFootprintDecal(id, encounter.x, encounter.z, 0)) continue;
            roomMarkers.set(roomId, encounter);
            stalkerEncounters.set(id, encounter);
        }
        for (const encounter of stalkerEncounters.values()) {
            if (encounter.x === player.x && encounter.z === player.z) {
                encounter.resolved = true;
                createBakeneko(encounter);
            }
        }
    }

    initializeStalkerEncounters();

    /* -----------------------------------------------------
       RENDER LOOP
       ----------------------------------------------------- */

    let animationFrame = 0;
    let running = true;

    function render(timestamp) {
        if (!running || previewOnly) return;

        const frameTime = Number.isFinite(timestamp) ? timestamp : performance.now();
        updateMovementAnimation(frameTime);
        updateStalkerFootprintAnimations(frameTime);
        updateTurnAnimation(frameTime);
        updateEyeReturn(frameTime);
        worldActuation?.update();
        for (const effect of obeliskEffects) {
            const pulse = 0.5 + 0.5 * Math.sin(frameTime * 0.0017 + effect.phase);
            effect.material.emissiveIntensity = 1.15 + pulse * 1.0;
            effect.light.intensity = 2.4 + pulse * 1.4;
        }
        const elapsedSeconds=frameTime*0.001;
        for(const chestState of chestById.values()){
            if(chestState.empty){
                if(!chestState.settled){
                    const deltaSeconds=chestState.lastFrameTime===null?0:Math.min(0.05,Math.max(0,(frameTime-chestState.lastFrameTime)/1000));
                    chestState.lastFrameTime=frameTime;
                    chestState.chest.position.y=Math.max(chestState.floorY,chestState.chest.position.y-0.85*deltaSeconds);
                    if(chestState.chest.position.y<=chestState.floorY){chestState.chest.position.y=chestState.floorY;chestState.settled=true;}
                }
                chestState.glow.intensity=0; continue;
            }
            const deltaSeconds=chestState.lastFrameTime===null?0:Math.min(0.05,Math.max(0,(frameTime-chestState.lastFrameTime)/1000));
            chestState.lastFrameTime=frameTime;
            chestState.cluster.rotation.y+=0.13*deltaSeconds*chestState.spinDirection;
            chestState.chest.position.y=1.38+Math.sin(elapsedSeconds*0.8+chestState.floatPhase)*0.055;
            chestState.glow.intensity=0.38+0.08*Math.sin(elapsedSeconds*1.2+chestState.floatPhase);
        }
        renderer.render(scene, camera);

        animationFrame = requestAnimationFrame(render);
    }

    if (!previewOnly) render();

    /* -----------------------------------------------------
       MAP-MAP LIVE PREVIEW UPDATES
       ----------------------------------------------------- */

    function updateMapMapZones(payload) {
        const zones = payload?.data?.zones || {};
        if (!zones || typeof zones !== "object" || Array.isArray(zones)) {
            throw new TypeError("[XANADU] Map-Map zones must be an object keyed by event instance.");
        }
        const next = new Map();
        const walkable = new Set((mapData?.tiles || []).map(tile => tile.x + "," + tile.z));
        for (const [instanceId, zone] of Object.entries(zones)) {
            if (!instanceId || !zone || typeof zone !== "object" || Array.isArray(zone) ||
                !["trap", "trigger"].includes(zone.eventType) || !Array.isArray(zone.tiles)) {
                throw new TypeError("[XANADU] Map-Map zone records require a supported event type and tile array.");
            }
            const occupied = new Set();
            for (const tile of zone.tiles) {
                if (!tile || !Number.isInteger(tile.x) || !Number.isInteger(tile.z) ||
                    !walkable.has(tile.x + "," + tile.z)) {
                    throw new TypeError("[XANADU] Map-Map zone footprint contains an invalid or non-walkable tile.");
                }
                const key = tile.x + "," + tile.z;
                if (occupied.has(key)) throw new TypeError("[XANADU] Map-Map zone footprint contains duplicate tiles.");
                occupied.add(key);
            }
            next.set(instanceId, { eventType: zone.eventType, tiles: occupied });
        }
        for (const [id, group] of mapMapZoneMeshes) {
            if (!next.has(id)) {
                mapMapZoneGroup.remove(group);
                group.traverse(object => {
                    if (object.geometry) object.geometry.dispose();
                    if (object.material) {
                        const materials = Array.isArray(object.material) ? object.material : [object.material];
                        materials.forEach(material => material.dispose());
                    }
                });
                mapMapZoneMeshes.delete(id);
            }
        }
        for (const [id, zone] of next) {
            let group = mapMapZoneMeshes.get(id);
            if (!group) {
                group = new THREE.Group();
                group.name = "MAP_MAP_ZONE_" + id;
                mapMapZoneMeshes.set(id, group);
                mapMapZoneGroup.add(group);
            } else {
                for (const child of [...group.children]) {
                    group.remove(child);
                    child.geometry?.dispose();
                    if (child.material) {
                        const materials = Array.isArray(child.material) ? child.material : [child.material];
                        materials.forEach(material => material.dispose());
                    }
                }
            }
            for (const tileKey of zone.tiles) {
                const [x, z] = tileKey.split(",").map(Number);
                const volume = new THREE.Mesh(
                    new THREE.BoxGeometry(0.94, 0.18, 0.94),
                    new THREE.MeshBasicMaterial({ color: 0x63a9c7, transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide })
                );
                volume.name = "MAP_MAP_ZONE_TILE_" + x + "_" + z;
                volume.position.set(x + 0.5, 0.12, z + 0.5);
                volume.userData.mapMapEventType = zone.eventType;
                group.add(volume);
            }
        }
        return next.size;
    }

    function updateMapMapData(payload) {
        if (payload !== null && (
            !payload || payload.version !== 1 || !payload.data ||
            typeof payload.data !== "object" || Array.isArray(payload.data)
        )) {
            throw new TypeError("[XANADU] World Instance received invalid Map-Map data.");
        }
        const objects = payload?.data?.objects || {};
        if (!objects || typeof objects !== "object" || Array.isArray(objects)) {
            throw new TypeError("[XANADU] Map-Map object settings must be an object.");
        }
        applyMapMapEnvironment(payload?.data?.environment || null);
        applyMapMapUrbanEnvironment(payload?.data?.urbanEnvironment || null);
        for (const placement of mapData?.placements || []) {
            const key = [placement.x, placement.z, placement.slot || "center", placement.direction || "", placement.type].join(",");
            const settings = objects[key]?.light;
            let light = mapMapLights.get(key);
            if (!settings || settings.enabled !== true) {
                if (light) { world.remove(light);if(light.target?.parent)world.remove(light.target);light.shadow?.map?.dispose();mapMapLights.delete(key); }
                continue;
            }
            const intensity = Number(settings.intensity ?? 1), warmth = Number(settings.warmth ?? 0);
            const range = Number(settings.range ?? 8), decay = Number(settings.decay ?? 2);
            const offsetX = Number(settings.offsetX ?? 0), offsetY = Number(settings.offsetY ?? 0), offsetZ = Number(settings.offsetZ ?? 0);
            const shadowMapSize = Number(settings.shadowMapSize ?? 512);
            const shadowBias = Number(settings.shadowBias ?? -0.0001), shadowRadius = Number(settings.shadowRadius ?? 2);
            const lightType=settings.type||"point", shadowFar=Number(settings.shadowFar??40);
            const usesDistanceFalloff=lightType==="point"||lightType==="spot";
            if (!Number.isFinite(intensity) || intensity < 0 || intensity > 10 ||
                !Number.isFinite(warmth) || warmth < -1 || warmth > 1 ||
                (usesDistanceFalloff && (!Number.isFinite(range) || range < 0.1 || range > 30)) ||
                (usesDistanceFalloff && (!Number.isFinite(decay) || decay < 0 || decay > 4)) ||
                (lightType==="directional" && (!Number.isFinite(shadowFar) || shadowFar < 1 || shadowFar > 200)) ||
                !Number.isFinite(offsetX) || offsetX < -10 || offsetX > 10 ||
                !Number.isFinite(offsetY) || offsetY < -5 || offsetY > 5 ||
                !Number.isFinite(offsetZ) || offsetZ < -10 || offsetZ > 10 ||
                ![256, 512, 1024].includes(shadowMapSize) ||
                !Number.isFinite(shadowBias) || shadowBias < -0.01 || shadowBias > 0.01 ||
                !Number.isFinite(shadowRadius) || shadowRadius < 0 || shadowRadius > 8 ||
                (settings.castShadow !== undefined && typeof settings.castShadow !== "boolean") ||
                (settings.type !== undefined && !["point","spot","directional","area"].includes(settings.type)) ||
                (settings.angle !== undefined && (!Number.isFinite(Number(settings.angle)) || Number(settings.angle)<5 || Number(settings.angle)>85)) ||
                (settings.penumbra !== undefined && (!Number.isFinite(Number(settings.penumbra)) || Number(settings.penumbra)<0 || Number(settings.penumbra)>1)) ||
                (settings.width !== undefined && (!Number.isFinite(Number(settings.width)) || Number(settings.width)<0.1 || Number(settings.width)>20)) ||
                (settings.height !== undefined && (!Number.isFinite(Number(settings.height)) || Number(settings.height)<0.1 || Number(settings.height)>20)) ||
                (settings.type === "area" && settings.castShadow === true) ||
                typeof settings.color !== "string" || !/^#[0-9a-fA-F]{6}$/.test(settings.color)) {
                throw new TypeError("[XANADU] Map-Map Light settings are outside their supported ranges.");
            }
            const color = new THREE.Color(settings.color);
            color.lerp(new THREE.Color(warmth < 0 ? 0x9bbcff : 0xffa45c), Math.abs(warmth) * 0.65);
            if(light&&light.userData.mapMapType!==lightType){world.remove(light);if(light.target?.parent)world.remove(light.target);light.shadow?.map?.dispose();mapMapLights.delete(key);light=null;}
            if (!light) {
                light=lightType==="spot"?new THREE.SpotLight(color,intensity,range,THREE.MathUtils.degToRad(Number(settings.angle??35)),Number(settings.penumbra??0.25),decay):lightType==="directional"?new THREE.DirectionalLight(color,intensity):lightType==="area"?new THREE.RectAreaLight(color,intensity,Number(settings.width??2),Number(settings.height??1)):new THREE.PointLight(color,intensity,range,decay);
                light.name = "MAP_MAP_LIGHT_" + key;light.userData.mapMapType=lightType;
                if(light.target){light.target.position.set(placement.x+0.5,0,placement.z+0.5);world.add(light.target);}
                mapMapLights.set(key, light);world.add(light);
            }
            if(light.isSpotLight){light.angle=THREE.MathUtils.degToRad(Number(settings.angle??35));light.penumbra=Number(settings.penumbra??0.25);light.distance=range;light.decay=decay;}
            if(light.isRectAreaLight){light.width=Number(settings.width??2);light.height=Number(settings.height??1);}
            light.color.copy(color);
            light.intensity = intensity;
            if(light.isPointLight||light.isSpotLight){light.distance=range;light.decay=decay;}
            light.position.set(placement.x + 0.5 + offsetX, 1.4 + offsetY, placement.z + 0.5 + offsetZ);
            if(light.target){light.target.position.set(placement.x+0.5,0,placement.z+0.5);light.target.updateMatrixWorld();}
            if(light.isRectAreaLight)light.lookAt(placement.x+0.5,0,placement.z+0.5);
            light.castShadow = settings.castShadow === true && !light.isRectAreaLight;
            if (light.castShadow && light.shadow) {
                if (light.userData.mapMapShadowMapSize !== shadowMapSize) {
                    light.shadow.map?.dispose();
                    light.shadow.map = null;
                    light.shadow.mapSize.set(shadowMapSize, shadowMapSize);
                    light.userData.mapMapShadowMapSize = shadowMapSize;
                }
                light.shadow.bias = shadowBias;
                light.shadow.radius = shadowRadius;
                light.shadow.camera.near = 0.1;
                light.shadow.camera.far = Math.max(0.2, light.isDirectionalLight ? shadowFar : range);
                light.shadow.camera.updateProjectionMatrix();
                light.shadow.needsUpdate = true;
            } else if (light.shadow?.map) {
                light.shadow.map.dispose();
                light.shadow.map = null;
                light.userData.mapMapShadowMapSize = null;
            }
        }
        const propConfigs = payload?.data?.props || {};
        const mountPointSets = payload?.data?.snapPoints || {};
        for (const placement of mapData?.placements || []) {
            const key = [placement.x, placement.z, placement.slot || "center", placement.direction || "", placement.type].join(",");
            const config = propConfigs[key];
            if (!config || !config.structureId || !config.position) continue;
            const mountId = config.mountPointId || config.snapPointId;
            const mountPoints = mountPointSets[config.structureId];
            if (typeof mountId !== "string" || !Array.isArray(mountPoints) ||
                !mountPoints.some(point => point && point.id === mountId && [point.x, point.y, point.z].every(value => Number.isFinite(Number(value))))) {
                throw new TypeError("[XANADU] Map-Map prop attachment references a missing structure mount point.");
            }
            const position = [config.position.x, config.position.y, config.position.z].map(Number);
            const pin = [config.pin?.x ?? 0, config.pin?.y ?? 0, config.pin?.z ?? 0].map(Number);
            const transform = config.transform || {};
            const offset = [transform.offset?.x ?? 0, transform.offset?.y ?? 0, transform.offset?.z ?? 0].map(Number);
            const rotation = [
                transform.rotation?.x ?? 0,
                transform.rotation?.y ?? (Number(config.rotation || 0) * Math.PI / 180),
                transform.rotation?.z ?? 0
            ].map(Number);
            const scale = [transform.scale?.x ?? 1, transform.scale?.y ?? 1, transform.scale?.z ?? 1].map(Number);
            if (![...position, ...pin, ...offset, ...rotation, ...scale].every(Number.isFinite) ||
                scale.some(value => value < 0.02 || value > 20)) {
                throw new TypeError("[XANADU] Map-Map prop mount transform contains invalid coordinates or scale.");
            }
            const suffix = "_" + placement.x + "_" + placement.z;
            let target = null;
            world.traverse(object => {
                if (target || object === world || object.isLight) return;
                const name = String(object.name || "");
                if ((name.endsWith(suffix) || name.includes(suffix + "_")) && (object.isGroup || object.isMesh)) target = object;
            });
            if (!target) throw new Error("[XANADU] Map-Map mounted prop target was not found for " + key + ".");
            target.position.set(
                position[0] - pin[0] + offset[0],
                position[1] - pin[1] + offset[1],
                position[2] - pin[2] + offset[2]
            );
            target.rotation.set(rotation[0], rotation[1], rotation[2]);
            target.scale.set(scale[0], scale[1], scale[2]);
        }
        for (const placement of mapData?.placements || []) {
            const key = [placement.x, placement.z, placement.slot || "center", placement.direction || "", placement.type].join(",");
            const settings = objects[key]?.ambient;
            let shadow = mapMapAoMeshes.get(key);
            const power = Number(settings?.power ?? 0);
            if (settings && (!Number.isFinite(power) || power < 0 || power > 1)) {
                throw new TypeError("[XANADU] Map-Map Ambient power must be between 0 and 1.");
            }
            if (!settings || power === 0) {
                if (shadow) {
                    world.remove(shadow);
                    shadow.geometry?.dispose();
                    shadow.material?.dispose();
                    mapMapAoMeshes.delete(key);
                }
                continue;
            }
            const light = mapMapLights.get(key);
            const sampleOrigin = light
                ? light.position.clone()
                : new THREE.Vector3(placement.x + 0.5, 1.4, placement.z + 0.5);
            const raycaster = new THREE.Raycaster(sampleOrigin, new THREE.Vector3(0, -1, 0), 0, 4);
            const surfaces = [...floorTileMeshes.values()];
            const hit = raycaster.intersectObjects(surfaces, false)[0];
            if (!hit) {
                if (shadow) {
                    world.remove(shadow);
                    shadow.geometry?.dispose();
                    shadow.material?.dispose();
                    mapMapAoMeshes.delete(key);
                }
                continue;
            }
            if (!mapMapAoTexture) {
                const canvas = document.createElement("canvas");
                canvas.width = 128;
                canvas.height = 128;
                const context = canvas.getContext("2d");
                if (!context) throw new Error("[XANADU] Map-Map AO texture canvas is unavailable.");
                const gradient = context.createRadialGradient(64, 64, 3, 64, 64, 62);
                gradient.addColorStop(0, "rgba(0,0,0,0.88)");
                gradient.addColorStop(0.45, "rgba(0,0,0,0.48)");
                gradient.addColorStop(1, "rgba(0,0,0,0)");
                context.fillStyle = gradient;
                context.fillRect(0, 0, 128, 128);
                mapMapAoTexture = new THREE.CanvasTexture(canvas);
                mapMapAoTexture.needsUpdate = true;
            }
            const attenuation = 1 / (1 + hit.distance * 0.25);
            const opacity = Math.max(0, Math.min(1, power * attenuation));
            const surfaceMaterial = Array.isArray(hit.object.material)
                ? hit.object.material[0]
                : hit.object.material;
            const aoTexture = surfaceMaterial?.aoMap || mapMapAoTexture;
            if (!shadow) {
                shadow = new THREE.Mesh(
                    new THREE.PlaneGeometry(1.45, 1.45),
                    new THREE.MeshBasicMaterial({
                        map: aoTexture,
                        color: surfaceMaterial?.aoMap ? 0xffffff : 0x000000,
                        transparent: true,
                        opacity,
                        depthWrite: false,
                        side: THREE.DoubleSide
                    })
                );
                shadow.name = "MAP_MAP_AMBIENT_OCCLUSION_" + key;
                shadow.rotation.x = -Math.PI / 2;
                shadow.renderOrder = 3;
                mapMapAoMeshes.set(key, shadow);
                world.add(shadow);
            }
            if (shadow.material.map !== aoTexture) {
                shadow.material.map = aoTexture;
                shadow.material.color.setHex(surfaceMaterial?.aoMap ? 0xffffff : 0x000000);
                shadow.material.needsUpdate = true;
            }
            shadow.material.opacity = opacity;
            shadow.position.set(hit.point.x, hit.point.y + 0.012, hit.point.z);
        }
        mapMapPayload = payload;
        mapMapObjects = objects;
        updateMapMapZones(payload);
        for (const placement of mapData?.placements || []) {
            if (placement.type !== "candle" || placement.slot !== "center") continue;
            const id = "map_" + (mapData.id || "map") + "_" + placement.x + "_" + placement.z;
            const candle = candleById.get("candle_" + id);
            if (!candle) continue;
            const key = [placement.x, placement.z, "center", "", "candle"].join(",");
            const holder = objects[key]?.candleholder || {};
            const offsets = [holder.offsetX ?? 0, holder.offsetY ?? 0, holder.offsetZ ?? 0].map(Number);
            if (!offsets.every(Number.isFinite) || offsets[0] < -10 || offsets[0] > 10 ||
                offsets[1] < -5 || offsets[1] > 5 || offsets[2] < -10 || offsets[2] > 10) {
                throw new TypeError("[XANADU] Map-Map Candleholder offsets are outside their supported ranges.");
            }
            candle.light.position.set(offsets[0], 0.4 + offsets[1], offsets[2]);
        }
        return true;
    }

    /* -----------------------------------------------------
       MATERIAL TARGET ACCESS
       ----------------------------------------------------- */

    function getMaterialTargets() {
        return Object.freeze({
            [MATERIAL_IDS.FLOOR]: Object.freeze([
                ...materialTargets[MATERIAL_IDS.FLOOR]
            ]),

            [MATERIAL_IDS.START_ROOM]: Object.freeze([
                ...materialTargets[MATERIAL_IDS.START_ROOM]
            ]),

            [MATERIAL_IDS.WALL]: Object.freeze([
                ...materialTargets[MATERIAL_IDS.WALL]
            ]),

            [MATERIAL_IDS.PILLAR]: Object.freeze([
                ...materialTargets[MATERIAL_IDS.PILLAR]
            ])
        });
    }

    function getMaterialTargetMeshes(materialId) {
        const targets = materialTargets[materialId];

        if (!targets) {
            return Object.freeze([]);
        }

        return Object.freeze([...targets]);
    }

    function getMaterialTargetsById() {
        return Object.freeze([...materialTargetsById.entries()].map(([id, mesh]) =>
            Object.freeze({
                id,
                name: mesh.name,
                materialId: mesh.userData.xanaduMaterialFallbackId || mesh.userData.xanaduMaterialId,
                mesh
            })
        ));
    }

    let mapMapMaterialAuthorityPromise = null;
    let mapMapMaterialAuthority = null;
    let mapMapMaterialStartupPromise = Promise.resolve(false);
    const mapMapMaterialLayerBases = new Map();
    const mapMapMaterialLayerClones = new Map();

    function disposeMapMapMaterialValue(value) {
        for (const material of Array.isArray(value) ? value : [value]) {
            for (const texture of material?.userData?.xanaduPaintTextures || []) texture?.dispose?.();
            if (material?.userData) delete material.userData.xanaduPaintTextures;
            material?.dispose?.();
        }
    }

    function createMapMapPaintTexture(strokes) {
        if (!strokes?.length) return null;
        const canvas = document.createElement("canvas");
        canvas.width = 1024;
        canvas.height = 1024;
        const context = canvas.getContext("2d");
        if (!context) throw new Error("[XANADU] Map-Map paint canvas is unavailable.");
        for (const stroke of strokes) {
            const x = stroke.u * canvas.width;
            const y = (1 - stroke.v) * canvas.height;
            const radius = stroke.radius * canvas.width;
            const gradient = context.createRadialGradient(x, y, Math.max(0.5, radius * 0.08), x, y, radius);
            gradient.addColorStop(0, stroke.color);
            gradient.addColorStop(0.72, stroke.color);
            gradient.addColorStop(1, "rgba(0,0,0,0)");
            context.globalAlpha = stroke.opacity;
            context.fillStyle = gradient;
            context.beginPath();
            context.arc(x, y, radius, 0, Math.PI * 2);
            context.fill();
        }
        context.globalAlpha = 1;
        const texture = new THREE.CanvasTexture(canvas);
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
        texture.needsUpdate = true;
        return texture;
    }

    function clearMapMapMaterialLayers() {
        for (const [mesh, baseMaterial] of mapMapMaterialLayerBases) {
            const clone = mapMapMaterialLayerClones.get(mesh);
            mesh.material = baseMaterial;
            if (clone) disposeMapMapMaterialValue(clone);
            delete mesh.userData.xanaduMaterialLayerCount;
        }
        mapMapMaterialLayerBases.clear();
        mapMapMaterialLayerClones.clear();
    }

    function createMapMapLayerMaterial(baseMaterial, layers, targetId) {
        const materials = Array.isArray(baseMaterial) ? baseMaterial : [baseMaterial];
        const patched = materials.map(base => {
            if (!base?.isMaterial) throw new TypeError("[XANADU] Material layer target has no valid Three.js material.");
            const material = base.clone();
            material.defines = { ...(material.defines || {}), USE_UV: "" };
            const originalCompile = material.onBeforeCompile;
            const originalKey = material.customProgramCacheKey;
            const signature = String(targetId) + "|" + layers.map(layer => layer.id + ":" + layer.blendMode + ":" + layer.color + ":" + layer.opacity + ":" + (layer.maskMode||"all") + ":" + (layer.maskMin??0) + ":" + (layer.maskMax??1) + ":" + Boolean(layer.maskInvert) + ":" + (layer.roughness??"base") + ":" + (layer.metalness??"base") + ":" + (layer.paintStrokes?.length || 0)).join("|");
            const paintTextures = [];
            material.userData.xanaduPaintTextures = paintTextures;
            material.onBeforeCompile = shader => {
                originalCompile.call(material, shader);
                const uniforms = {};
                let declarations = "varying vec2 xanaduPaintUv;\\nvarying float xanaduLayerHeight;\\nvarying float xanaduLayerFacing;\\n";
                let code = "";
                layers.forEach((layer, index) => {
                    const colorName = "xanaduLayerColor" + index;
                    const opacityName = "xanaduLayerOpacity" + index,roughnessName="xanaduLayerRoughness"+index,metalnessName="xanaduLayerMetalness"+index,hasRoughnessName="xanaduHasRoughness"+index,hasMetalnessName="xanaduHasMetalness"+index,maskMinName="xanaduMaskMin"+index,maskMaxName="xanaduMaskMax"+index,maskModeName="xanaduMaskMode"+index,maskInvertName="xanaduMaskInvert"+index;
                    uniforms[colorName] = { value: new THREE.Color(layer.color) };
                    uniforms[opacityName] = { value: layer.opacity };uniforms[roughnessName]={value:layer.roughness??0};uniforms[metalnessName]={value:layer.metalness??0};uniforms[hasRoughnessName]={value:layer.roughness==null?0:1};uniforms[hasMetalnessName]={value:layer.metalness==null?0:1};
                    uniforms[maskMinName]={value:layer.maskMin??0};uniforms[maskMaxName]={value:layer.maskMax??1};uniforms[maskModeName]={value:layer.maskMode==="height"?1:layer.maskMode==="normal-up"?2:0};uniforms[maskInvertName]={value:layer.maskInvert?1:0};
                    declarations += "uniform vec3 " + colorName + ";\\nuniform float " + opacityName + ";\\nuniform float "+roughnessName+";\\nuniform float "+metalnessName+";\\nuniform int "+hasRoughnessName+";\\nuniform int "+hasMetalnessName+";\\nuniform float "+maskMinName+";\\nuniform float "+maskMaxName+";\\nuniform int "+maskModeName+";\\nuniform int "+maskInvertName+";\\n";
                    code += "float xanaduMask"+index+" = ("+maskModeName+" == 1) ? smoothstep("+maskMinName+","+maskMaxName+",xanaduLayerHeight) : (("+maskModeName+" == 2) ? smoothstep("+maskMinName+","+maskMaxName+",xanaduLayerFacing) : 1.0);\\nxanaduMask"+index+" = ("+maskInvertName+" == 1) ? (1.0-xanaduMask"+index+") : xanaduMask"+index+";\\nif("+hasRoughnessName+"==1) roughnessFactor=mix(roughnessFactor,"+roughnessName+","+opacityName+"*xanaduMask"+index+");\\nif("+hasMetalnessName+"==1) metalnessFactor=mix(metalnessFactor,"+metalnessName+","+opacityName+"*xanaduMask"+index+");\\n";
                    if (layer.paintStrokes?.length) {
                        const paintName = "xanaduPaintMap" + index;
                        const paintTexture = createMapMapPaintTexture(layer.paintStrokes);
                        paintTextures.push(paintTexture);
                        uniforms[paintName] = { value: paintTexture };
                        declarations += "uniform sampler2D " + paintName + ";\\n";
                        code += "vec4 xanaduPaintSample" + index + " = texture2D(" + paintName + ", xanaduPaintUv);\\ndiffuseColor.rgb = mix(diffuseColor.rgb, xanaduPaintSample" + index + ".rgb, xanaduPaintSample" + index + ".a*xanaduMask"+index+");\\n";
                    }
                    if (layer.blendMode === "multiply") {
                        code += "diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * " + colorName + ", " + opacityName + "*xanaduMask"+index+");\\n";
                    } else if (layer.blendMode === "screen") {
                        code += "diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0) - (vec3(1.0) - diffuseColor.rgb) * (vec3(1.0) - " + colorName + "), " + opacityName + "*xanaduMask"+index+");\\n";
                    } else if (layer.blendMode === "overlay") {
                        code += "vec3 xanaduOverlay" + index + " = mix(2.0 * diffuseColor.rgb * " + colorName + ", vec3(1.0) - 2.0 * (vec3(1.0) - diffuseColor.rgb) * (vec3(1.0) - " + colorName + "), step(vec3(0.5), diffuseColor.rgb));\\ndiffuseColor.rgb = mix(diffuseColor.rgb, xanaduOverlay" + index + ", " + opacityName + "*xanaduMask"+index+");\\n";
                    } else {
                        code += "diffuseColor.rgb = mix(diffuseColor.rgb, " + colorName + ", " + opacityName + "*xanaduMask"+index+");\\n";
                    }
                });
                shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\\nvarying vec2 xanaduPaintUv;\\nvarying float xanaduLayerHeight;\\nvarying float xanaduLayerFacing;\\n");
                shader.vertexShader = shader.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\\nxanaduPaintUv = uv;\\nxanaduLayerHeight = transformed.y;\\nxanaduLayerFacing = normalize(objectNormal).y;\\n");
                shader.fragmentShader = shader.fragmentShader.replace("#include <common>", "#include <common>\\n" + declarations);
                shader.fragmentShader = shader.fragmentShader.replace("#include <color_fragment>", "#include <color_fragment>\\n" + code);
                Object.assign(shader.uniforms, uniforms);
            };
            material.customProgramCacheKey = () => String(originalKey.call(material)) + "|xanadu-map-map-layers-v1|" + signature;
            material.needsUpdate = true;
            return material;
        });
        return Array.isArray(baseMaterial) ? patched : patched[0];
    }

    async function applyMapMapMaterialLayers(payload) {
        if (payload == null) {
            clearMapMapMaterialLayers();
            return Object.freeze({ targets: 0, layers: 0 });
        }
        if (!payload || payload.version !== 1 || !payload.targets ||
            typeof payload.targets !== "object" || Array.isArray(payload.targets)) {
            throw new TypeError("[XANADU] Map-Map material layers require a version-1 targets object.");
        }
        const normalized = new Map();
        let totalLayers = 0, totalPaintStrokes = 0;
        for (const [targetId, sourceLayers] of Object.entries(payload.targets)) {
            if (!targetId || !Array.isArray(sourceLayers) || sourceLayers.length > 32) {
                throw new TypeError("[XANADU] Map-Map material layer stacks require a target ID and no more than 32 layers.");
            }
            const ids = new Set();
            const layers = sourceLayers.map(layer => {
                if (!layer || typeof layer !== "object" || Array.isArray(layer) ||
                    typeof layer.id !== "string" || !layer.id.trim() || ids.has(layer.id) ||
                    typeof layer.color !== "string" || !/^#[0-9a-fA-F]{6}$/.test(layer.color) ||
                    !Number.isFinite(layer.opacity) || layer.opacity < 0 || layer.opacity > 1 ||
                    typeof layer.enabled !== "boolean" ||
                    !["normal", "multiply", "screen", "overlay"].includes(layer.blendMode) ||
                    (layer.maskMode !== undefined && !["all","height","normal-up"].includes(layer.maskMode)) ||
                    (layer.maskMin !== undefined && !Number.isFinite(layer.maskMin)) || (layer.maskMax !== undefined && !Number.isFinite(layer.maskMax)) ||
                    ((layer.maskMode==="height" || layer.maskMin!==undefined || layer.maskMax!==undefined) && Number(layer.maskMax??1)<=Number(layer.maskMin??0)) ||
                    (layer.maskInvert !== undefined && typeof layer.maskInvert !== "boolean") ||
                    (layer.roughness !== undefined && layer.roughness !== null && (!Number.isFinite(layer.roughness) || layer.roughness < 0 || layer.roughness > 1)) ||
                    (layer.metalness !== undefined && layer.metalness !== null && (!Number.isFinite(layer.metalness) || layer.metalness < 0 || layer.metalness > 1)) ||
                    (layer.paintStrokes !== undefined && (!Array.isArray(layer.paintStrokes) || layer.paintStrokes.length > 4096)) ||
                    (layer.paintStrokes || []).some(stroke => !stroke || !Number.isFinite(stroke.u) || stroke.u < 0 || stroke.u > 1 ||
                        !Number.isFinite(stroke.v) || stroke.v < 0 || stroke.v > 1 ||
                        !Number.isFinite(stroke.radius) || stroke.radius < 0.0005 || stroke.radius > 0.25 ||
                        typeof stroke.color !== "string" || !/^#[0-9a-fA-F]{6}$/.test(stroke.color) ||
                        !Number.isFinite(stroke.opacity) || stroke.opacity < 0 || stroke.opacity > 1)) {
                    throw new TypeError("[XANADU] Map-Map material layer contains invalid color, opacity, blend mode, or UV paint stroke data.");
                }
                totalPaintStrokes += layer.paintStrokes?.length || 0;
                if (totalPaintStrokes > 16384) throw new RangeError("[XANADU] Map-Map material payload exceeds 16,384 UV paint dabs.");
                ids.add(layer.id);
                return Object.freeze({ id: layer.id, color: layer.color, opacity: layer.opacity, enabled: layer.enabled, blendMode: layer.blendMode, maskMode:layer.maskMode||"all",maskMin:layer.maskMin??0,maskMax:layer.maskMax??1,maskInvert:layer.maskInvert===true,roughness:layer.roughness??null,metalness:layer.metalness??null,
                    ...(layer.paintStrokes?.length ? { paintStrokes: layer.paintStrokes.map(stroke => Object.freeze({u:stroke.u,v:stroke.v,radius:stroke.radius,color:stroke.color,opacity:stroke.opacity})) } : {}) });
            }).filter(layer => layer.enabled && (layer.opacity > 0 || layer.paintStrokes?.length));
            totalLayers += layers.length;
            if (totalLayers > 512) throw new RangeError("[XANADU] Map-Map material layer payload exceeds 512 active layers.");
            normalized.set(targetId, layers);
        }
        const targets = new Map(getMaterialTargetsById().map(target => [target.id, target.mesh]));
        clearMapMapMaterialLayers();
        let appliedTargets = 0;
        for (const [targetId, layers] of normalized) {
            const mesh = targets.get(targetId);
            if (!mesh) {
                console.warn("[XANADU] Ignoring material layers for a target that no longer exists: " + targetId);
                continue;
            }
            if (!layers.length) continue;
            const baseMaterial = mesh.material;
            const layeredMaterial = createMapMapLayerMaterial(baseMaterial, layers, targetId);
            mapMapMaterialLayerBases.set(mesh, baseMaterial);
            mapMapMaterialLayerClones.set(mesh, layeredMaterial);
            mesh.material = layeredMaterial;
            mesh.userData.xanaduMaterialLayerCount = layers.length;
            appliedTargets++;
        }
        return Object.freeze({ targets: appliedTargets, layers: totalLayers });
    }

    async function applyMapMapMaterialOverrides(xmlText) {
        const overrides = new Map();
        if (xmlText != null && String(xmlText).trim() !== "") {
            if (typeof xmlText !== "string" || xmlText.length > 1024 * 1024) {
                throw new TypeError("[XANADU] Map-Map material XML must be a string no larger than 1 MiB.");
            }
            const documentNode = new DOMParser().parseFromString(xmlText, "application/xml");
            if (documentNode.querySelector("parsererror")) {
                throw new Error("[XANADU] Map-Map material XML is malformed.");
            }
            const root = documentNode.documentElement;
            if (!root || root.tagName !== "material-overrides" || root.getAttribute("version") !== "1") {
                throw new Error("[XANADU] Map-Map material XML requires a version-1 material-overrides root.");
            }
            for (const node of [...root.children]) {
                if (node.tagName !== "target" || node.children.length) {
                    throw new Error("[XANADU] Map-Map material XML contains an unsupported element.");
                }
                const id = node.getAttribute("id");
                const materialId = node.getAttribute("material");
                if (!id || !materialId || overrides.has(id)) {
                    throw new Error("[XANADU] Map-Map material XML contains a missing or duplicate target assignment.");
                }
                overrides.set(id, materialId);
            }
        }

        if (!mapMapMaterialAuthorityPromise) {
            mapMapMaterialAuthorityPromise = (async () => {
                const [{ createMaterialAuthority }, { createMaterialResources }] = await Promise.all([
                    import("../03_GEOMETRY/04_MATERIAL/MATERIAL_AUTHORITY.js"),
                    import("../03_GEOMETRY/04_MATERIAL/MATERIAL_RESOURCES.js")
                ]);
                const authority = createMaterialAuthority();
                authority.initialize({
                    world: { scene },
                    materialBlobs: createMaterialResources()
                });
                mapMapMaterialAuthority = authority;
                return authority;
            })().catch(error => {
                mapMapMaterialAuthorityPromise = null;
                mapMapMaterialAuthority = null;
                throw error;
            });
        }
        const authority = await mapMapMaterialAuthorityPromise;
        const targets = getMaterialTargetsById();
        const targetIds = new Set(targets.map(target => target.id));
        const knownProfiles = new Set(authority.getProfiles().map(profile => profile.id));
        const validOverrides = new Map();
        for (const [id, materialId] of overrides) {
            if (!targetIds.has(id)) {
                console.warn("[XANADU] Ignoring a Map-Map material override for a target that no longer exists: " + id);
                continue;
            }
            if (!knownProfiles.has(materialId)) {
                console.warn("[XANADU] Ignoring a Map-Map material override with an unknown material profile: " + materialId);
                continue;
            }
            validOverrides.set(id, materialId);
        }
        clearMapMapMaterialLayers();
        const assignments = targets.map(target => ({
            target,
            materialId: validOverrides.get(target.id) || target.materialId
        }));
        const materialIds = [...new Set(assignments.map(item => item.materialId))];
        for (const materialId of materialIds) {
            if (!knownProfiles.has(materialId)) {
                throw new Error("[XANADU] World material metadata references an unknown registry profile: " + materialId);
            }
            await authority.loadMaterial(materialId);
        }
        for (const item of assignments) {
            authority.applyMaterial(item.target.mesh, item.materialId);
            item.target.mesh.userData.xanaduMaterialFallbackId = item.target.materialId;
        }
        return Object.freeze({ targets: assignments.length, overrides: overrides.size });
    }

    function getMaterialTargetCounts() {
        return Object.freeze({
            [MATERIAL_IDS.FLOOR]:
                materialTargets[MATERIAL_IDS.FLOOR].length,

            [MATERIAL_IDS.START_ROOM]:
                materialTargets[MATERIAL_IDS.START_ROOM].length,

            [MATERIAL_IDS.WALL]:
                materialTargets[MATERIAL_IDS.WALL].length,

            [MATERIAL_IDS.PILLAR]:
                materialTargets[MATERIAL_IDS.PILLAR].length
        });
    }

    /* -----------------------------------------------------
       STARTUP REPORT
       ----------------------------------------------------- */

    updateMapMapData(mapMapPayload);

    mapMapMaterialStartupPromise = (async () => {
        if (typeof mapMapPayload?.data?.materialOverridesXml === "string") {
            await applyMapMapMaterialOverrides(mapMapPayload.data.materialOverridesXml);
        }
        await applyMapMapMaterialLayers(mapMapPayload?.data?.materialLayers || null);
        return true;
    })().catch(error => {
        console.error("[XANADU] Map-Map material configuration could not be applied.", error);
        throw error;
    });

    console.info(
        "[XANADU] World instance created.",
        {
            map: mapData ? {
                id: mapData.id,
                width: mapData.width,
                height: mapData.height,
                edgeMarkers: mapData.edges.length,
                objectPlacements: (mapData.placements || []).length,
                transitions: (mapData.transitions || []).length,
                transitionPointMarkers: transitionPointMarkers.length
            } : null,
            floors: worldFloorSet.size,
            rooms: activeRooms.length,
            corridors: mapData ? 0 : CORRIDORS.length,
            materialTargets: getMaterialTargetCounts(),
            worldUnitUVs: true,
            textureScale: "1 repeat per world unit",
            uvIndexing: "indexed geometry",
            movementLock: true,
            player: { ...player }
        }
    );

    // Old Hag and Nurikabe placements are instantiated through Yōma Instance
    // Authority by CORE_ENTRY after the runtime authorities have started.
    // The Obelisk is constructed through this instance API by CORE_ENTRY and
    // World Authority; its Safe Room floor targets share the Player start-room material.
    // Red locked and green unlocked edge runs both construct physical door models.
    const unsupportedPlacements = (mapData?.edges || [])
        .filter(edge => !["yoma", "locked", "unlocked"].includes(edge.type))
        .map(edge => ({ type: edge.type }));
    if (unsupportedPlacements.length) {
        console.warn(
            "[XANADU] Generated map contains markers without an existing runtime implementation.",
            {
                code: "MAP_OBJECTS_NOT_INSTANTIATED",
                mapId: mapData.id,
                count: unsupportedPlacements.length,
                objectTypes: [...new Set(unsupportedPlacements.map(item => item.type))]
            }
        );
    }

    function restoreFalseWallTarget(id) {
        if (observationTargetById.has(id)) return true;
        for (const obstacle of falseWallRemovedObstacles.get(id) || []) {
            world.add(obstacle);
            if (!placementObstacles.includes(obstacle)) placementObstacles.push(obstacle);
        }
        falseWallRemovedObstacles.delete(id);
        const segments = resolveFalseWallSegments(id);
        if (!segments.length) return false;
        if (id.startsWith("false_wall_segment_")) {
            const coords = id.slice("false_wall_segment_".length).split("_").map(Number);
            const midX = (coords[0] + coords[2]) / 2 + 0.5, midZ = (coords[1] + coords[3]) / 2 + 0.5;
            createFalseWallTarget(id, segments,
                Math.max(0, Math.min(mapData.width - 1, Math.floor(midX))),
                Math.max(0, Math.min(mapData.height - 1, Math.floor(midZ))));
        } else {
            const match = /^false_wall_(-?\d+)_(-?\d+)$/.exec(id);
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
            const targetSegments = object.isMesh ? [object] : object.children.filter(child => child.isMesh);
            if (!targetSegments.length) return false;

            // DEMOLISH removes each complete registered physical wall span
            // touched by the False Wall target. No aperture or replacement
            // geometry is generated.
            const matchedObstacles = new Set();
            for (const targetSegment of targetSegments) {
                const wallMatches = findRegisteredFalseWallObstacles(targetSegment);
                const activeMatches = wallMatches
                    .map(match => match.mesh)
                    .filter(mesh => mesh?.parent === world);
                if (!activeMatches.length) return false;
                for (const obstacle of activeMatches) matchedObstacles.add(obstacle);
            }
            if (!matchedObstacles.size) return false;

            for (const obstacle of matchedObstacles) {
                world.remove(obstacle);
                const obstacleIndex = placementObstacles.indexOf(obstacle);
                if (obstacleIndex >= 0) placementObstacles.splice(obstacleIndex, 1);
            }
            falseWallRemovedObstacles.set(id, [...matchedObstacles]);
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
        relightCandle(id) { const candle=candleById.get(id); if(!candle||!candle.extinguished)return false;candle.extinguished=false;candle.flame.visible=true;candle.light.intensity=0.65;return true; },
        destroyChest(id) { const chest=chestById.get(id);if(!chest||chest.destroyed)return false;depleteChest(chest);chest.destroyed=true;chest.chest.visible=false;chest.glow.intensity=0;const obstacleIndex=placementObstacles.indexOf(chest.chest);if(obstacleIndex>=0)placementObstacles.splice(obstacleIndex,1);occupiedTiles.delete(tileKey(chest.x,chest.z));removeObservationTarget("loot_chest_"+id);removeInspectableTarget("loot_chest_"+id);const recordIndex=chestPositions.findIndex(record=>record.chestId===id);if(recordIndex>=0)chestPositions.splice(recordIndex,1);return true; },
        setDoorDamaged(id) { const door=doorById.get(id);if(!door||door.deceptionState==="blockedDoor"||door.opened||door.damaged)return false;door.damaged=true;door.mesh.material=materials.wall;return true; },
        dispelDoor(id) { const door=doorById.get(id);if(!door||door.deceptionState==="blockedDoor"||door.opened)return false;door.unlocked=true;return this.openDoor(id); },
        demolishDoor(id) { const door=doorById.get(id);if(!door||door.deceptionState==="blockedDoor"||door.opened)return false;door.unlocked=true;return this.openDoor(id); },
        spawnNormalChest(x,z,id) { if(!Number.isInteger(x)||!Number.isInteger(z)||typeof id!=="string"||!id.trim()||transitionFootprintTileKeys.has(tileKey(x,z)))return false;try{addChest(x,z,id);const chest=chestById.get(id);if(chest)chest.dynamic=true;return true;}catch{return false;} },

        registerInspectableTarget,
        updateInspectableTarget,
        createMimicChest(x, z, id) {
            if (!Number.isInteger(x) || !Number.isInteger(z) || typeof id !== "string" || !id.trim()) {
                throw new TypeError("[XANADU] Mimic chest requires integer tile coordinates and an ID.");
            }
            if (transitionFootprintTileKeys.has(tileKey(x, z))) {
                throw new Error("[XANADU] Mimic Chest cannot occupy a reserved transition footprint.");
            }
            return addMimicChest(x, z, id);
        },
        setChestEmpty(id){return depleteChest(chestById.get(id));},
        createObelisk(x, z, id) { return addObelisk(x, z, id); },
        setSafeRoomTiles,
        unlockDoor(doorId, keyType) {
            if (typeof doorId !== "string" || typeof keyType !== "string") return false;
            const door = doorById.get(doorId);
            if (!door || door.deceptionState==="blockedDoor" || door.unlocked || door.opened || door.keyType !== keyType) return false;
            door.unlocked = true;
            return true;
        },
        openDoor(doorId) {
            if (typeof doorId !== "string") return false;
            const door = doorById.get(doorId);
            if (!door || door.deceptionState==="blockedDoor" || !door.unlocked || door.opened || door.damaged) return false;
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
            for(const entry of Array.isArray(persistentState.spawnedChests)?persistentState.spawnedChests:[]){if(!entry||typeof entry.id!=="string"||!Number.isInteger(entry.x)||!Number.isInteger(entry.z)||chestById.has(entry.id)||transitionFootprintTileKeys.has(tileKey(entry.x,entry.z)))continue;try{addChest(entry.x,entry.z,entry.id,entry.lootSettings||{});const spawned=chestById.get(entry.id);if(spawned)spawned.dynamic=true;}catch{}}
            for (const id of unlockedDoors) {
                const door = doorById.get(id);
                if (door && door.deceptionState!=="blockedDoor") door.unlocked = true;
            }
            for (const id of openedDoors) {
                const door = doorById.get(id);
                if (!door || door.deceptionState==="blockedDoor") continue;
                door.unlocked = true;
                door.opened = true;
                door.mesh.visible = false;
                if(door.outline)door.outline.visible=false;
                const obstacleIndex = placementObstacles.indexOf(door.mesh);
                if (obstacleIndex >= 0) placementObstacles.splice(obstacleIndex, 1);
            }
            for (const id of damagedDoors) { const door=doorById.get(id); if(door&&door.deceptionState!=="blockedDoor"&&!door.opened){door.damaged=true;door.mesh.material=materials.wall;} }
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
                transitionPointMarkerCount: transitionPointMarkers.length,
                transitionFootprintCount: transitionFootprints.length
            }) : null;
        },

        getTransitions() {
            return Object.freeze([...(mapData?.transitions || [])]);
        },

        getTransitionFootprints() {
            return Object.freeze([...transitionFootprints]);
        },

        getTransitionMarkers() {
            return Object.freeze([...transitionPointMarkers]);
        },

        getMaterialTargets,
        getMaterialTargetMeshes,
        getMaterialTargetsById,
        getMaterialTargetCounts,
        updateMapMapData,
        applyMapMapMaterialOverrides,
        applyMapMapMaterialLayers,
        waitForMapMapMaterials() {
            return Promise.all([mapMapMaterialAuthorityPromise || Promise.resolve(false), mapMapMaterialStartupPromise]);
        },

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
            for (const light of mapMapLights.values()) {world.remove(light);if(light.target?.parent)world.remove(light.target);}
            mapMapLights.clear();
            if (scene.environment === mapMapEnvironmentTexture) scene.environment = null;
            mapMapEnvironmentTexture?.dispose(); mapMapEnvironmentTexture = null;
            for (const shadow of mapMapAoMeshes.values()) { world.remove(shadow); shadow.geometry?.dispose(); shadow.material?.dispose(); }
            mapMapAoMeshes.clear();
            clearMapMapMaterialLayers();
            mapMapAoTexture?.dispose();
            mapMapAoTexture = null;
            stalkerFootprintTexture?.dispose();
            stalkerFootprintTexture = null;
            mapMapUrbanArchitecture?.shutdown();
            mapMapUrbanArchitecture = null;
            mapMapUrbanEnvironmentGroup = null;

            scene.traverse(object => {
                if (object.geometry) object.geometry.dispose();
                if (object.userData?.xanaduPreviewOwnedMaterial && object.material) {
                    for (const material of Array.isArray(object.material) ? object.material : [object.material]) material?.dispose?.();
                }
            });

            if (mapMapMaterialAuthorityPromise) {
                mapMapMaterialAuthorityPromise.then(authority => authority.shutdown()).catch(() => {});
            }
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
