
/* =========================================================
   XANADU
   PRISON TOWER — WORLD INSTANCE
   Authority: 01_WORLD
   File: WORLD_INSTANCE.js

   First playable environment.

   - 40 x 40 logical grid
   - Four connected rooms
   - Four one-tile corridors
   - First-person perspective
   - Player fixed at world origin
   - Inverse world translation
   - One-tile movement
   - 90-degree rotation
   - Floor-based collision
   - Pillar collision
   - Procedural floor and wall construction
   - Material target registration

   Material targets:
   MAT-FLOOR-001
   MAT-WALL-001
   MAT-PILLAR-001

   The World Instance owns the scene, camera,
   renderer, and render loop.

   Material Authority owns material construction
   and application. Rendering Authority coordinates
   rendering access.

   ========================================================= */

"use strict";

import * as THREE from
    "https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js";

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

    const scene = new THREE.Scene();

    scene.background = new THREE.Color(0x08090b);
    scene.fog = new THREE.FogExp2(0x08090b, 0.035);

    const camera = new THREE.PerspectiveCamera(
        72,
        window.innerWidth / window.innerHeight,
        0.05,
        100
    );

    camera.position.set(0, 1.65, 0);

    const renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        alpha: false
    });

    renderer.setPixelRatio(
        Math.min(window.devicePixelRatio || 1, 2)
    );

    renderer.setSize(
        window.innerWidth,
        window.innerHeight,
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

    scene.add(world);

    const materials = createMaterials();

    /* -----------------------------------------------------
       MATERIAL TARGET REGISTRY
       ----------------------------------------------------- */

    const materialTargets = {
        [MATERIAL_IDS.FLOOR]: [],
        [MATERIAL_IDS.WALL]: [],
        [MATERIAL_IDS.PILLAR]: []
    };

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

    const floorGeometry = new THREE.BoxGeometry(
        1,
        0.12,
        1
    );

    for (const key of FLOOR_SET) {
        const [x, z] = key.split(",").map(Number);

        const tile = new THREE.Mesh(
            floorGeometry,
            (x + z) % 2 === 0
                ? materials.floorA
                : materials.floorB
        );

        tile.name = `FLOOR_TILE_${x}_${z}`;

        tile.position.set(
            x + 0.5,
            -0.06,
            z + 0.5
        );

        tile.receiveShadow = true;

        registerMaterialTarget(
            tile,
            MATERIAL_IDS.FLOOR
        );

        world.add(tile);
    }

    /* -----------------------------------------------------
       WALL CONSTRUCTION
       ----------------------------------------------------- */

    const wallHeight = 3.5;
    const wallThickness = 0.18;

    const wallGeometry = new THREE.BoxGeometry(
        1,
        wallHeight,
        wallThickness
    );

    const sideWallGeometry = new THREE.BoxGeometry(
        wallThickness,
        wallHeight,
        1
    );

    const directions = [
        { x: 0, z: -1, side: "north" },
        { x: 1, z: 0, side: "east" },
        { x: 0, z: 1, side: "south" },
        { x: -1, z: 0, side: "west" }
    ];

    for (const key of FLOOR_SET) {
        const [x, z] = key.split(",").map(Number);

        for (const direction of directions) {
            const nx = x + direction.x;
            const nz = z + direction.z;

            if (FLOOR_SET.has(tileKey(nx, nz))) {
                continue;
            }

            const horizontal =
                direction.side === "north" ||
                direction.side === "south";

            const wall = new THREE.Mesh(
                horizontal
                    ? wallGeometry
                    : sideWallGeometry,
                materials.wall
            );

            wall.name =
                `WALL_${direction.side.toUpperCase()}_${x}_${z}`;

            const wallX =
                x + 0.5 + direction.x * 0.5;

            const wallZ =
                z + 0.5 + direction.z * 0.5;

            wall.position.set(
                wallX,
                wallHeight / 2,
                wallZ
            );

            wall.castShadow = true;
            wall.receiveShadow = true;

            registerMaterialTarget(
                wall,
                MATERIAL_IDS.WALL
            );

            world.add(wall);
        }
    }

    /* -----------------------------------------------------
       PILLARS
       ----------------------------------------------------- */

    const occupiedTiles = new Set();

    const pillarGeometry = new THREE.BoxGeometry(
        0.62,
        3.25,
        0.62
    );

    for (const room of ROOMS) {
        const positions = [
            [room.minX + 2, room.minZ + 2],
            [room.maxX - 2, room.minZ + 2],
            [room.maxX - 2, room.maxZ - 2],
            [room.minX + 2, room.maxZ - 2]
        ];

        for (const [x, z] of positions) {
            const pillar = new THREE.Mesh(
                pillarGeometry,
                materials.pillar
            );

            pillar.name = `PILLAR_${x}_${z}`;

            pillar.position.set(
                x + 0.5,
                1.625,
                z + 0.5
            );

            pillar.castShadow = true;
            pillar.receiveShadow = true;

            registerMaterialTarget(
                pillar,
                MATERIAL_IDS.PILLAR
            );

            world.add(pillar);

            occupiedTiles.add(tileKey(x, z));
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
    }

    for (const room of ROOMS) {
        const centerX = Math.floor(
            (room.minX + room.maxX) / 2
        );

        const centerZ = Math.floor(
            (room.minZ + room.maxZ) / 2
        );

        addTorch(centerX, room.minZ, "north");
        addTorch(centerX, room.maxZ, "south");
        addTorch(room.minX, centerZ, "west");
        addTorch(room.maxX, centerZ, "east");
    }

    /* -----------------------------------------------------
       PLAYER STATE
       ----------------------------------------------------- */

    const player = {
        x: START_POSITION.x,
        z: START_POSITION.z,
        direction: START_POSITION.direction
    };

    function syncWorldPosition() {
        world.position.set(
            -(player.x + 0.5),
            0,
            -(player.z + 0.5)
        );

        camera.rotation.order = "YXZ";

        camera.rotation.y =
            -player.direction * Math.PI / 2;
    }

    syncWorldPosition();

    /* -----------------------------------------------------
       COLLISION
       ----------------------------------------------------- */

    function isWalkable(x, z) {
        const key = tileKey(x, z);

        return (
            FLOOR_SET.has(key) &&
            !occupiedTiles.has(key)
        );
    }

    /* -----------------------------------------------------
       MOVEMENT
       ----------------------------------------------------- */

    function moveForward(distance) {
        const vectors = [
            { x: 0, z: -1 },
            { x: 1, z: 0 },
            { x: 0, z: 1 },
            { x: -1, z: 0 }
        ];

        const vector = vectors[player.direction];

        const nextX = player.x + vector.x * distance;
        const nextZ = player.z + vector.z * distance;

        if (!isWalkable(nextX, nextZ)) {
            return false;
        }

        player.x = nextX;
        player.z = nextZ;

        syncWorldPosition();

        return true;
    }

    function turn(amount) {
        player.direction =
            (player.direction + amount + 4) % 4;

        syncWorldPosition();
    }

    /* -----------------------------------------------------
       INPUT
       ----------------------------------------------------- */

    function handleKeyDown(event) {
        if (event.repeat) return;

        const key = event.key.toLowerCase();

        if (
            ["w", "s", "a", "d", "arrowup",
             "arrowdown", "arrowleft", "arrowright"]
                .includes(key)
        ) {
            event.preventDefault();
        }

        switch (key) {
            case "w":
            case "arrowup":
                moveForward(1);
                break;

            case "s":
            case "arrowdown":
                moveForward(-1);
                break;

            case "a":
            case "arrowleft":
                turn(-1);
                break;

            case "d":
            case "arrowright":
                turn(1);
                break;
        }
    }

    window.addEventListener("keydown", handleKeyDown);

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

    window.addEventListener("resize", handleResize);

    /* -----------------------------------------------------
       RENDER LOOP
       ----------------------------------------------------- */

    let animationFrame = 0;
    let running = true;

    function render() {
        if (!running) return;

        renderer.render(scene, camera);

        animationFrame = requestAnimationFrame(render);
    }

    render();

    /* -----------------------------------------------------
       MATERIAL TARGET ACCESS
       ----------------------------------------------------- */

    function getMaterialTargets() {
        return Object.freeze({
            [MATERIAL_IDS.FLOOR]: Object.freeze([
                ...materialTargets[MATERIAL_IDS.FLOOR]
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

    function getMaterialTargetCounts() {
        return Object.freeze({
            [MATERIAL_IDS.FLOOR]:
                materialTargets[MATERIAL_IDS.FLOOR].length,

            [MATERIAL_IDS.WALL]:
                materialTargets[MATERIAL_IDS.WALL].length,

            [MATERIAL_IDS.PILLAR]:
                materialTargets[MATERIAL_IDS.PILLAR].length
        });
    }

    /* -----------------------------------------------------
       STARTUP REPORT
       ----------------------------------------------------- */

    console.info(
        "[XANADU] Prison Tower world instance created.",
        {
            floors: FLOOR_SET.size,
            rooms: ROOMS.length,
            corridors: CORRIDORS.length,
            materialTargets: getMaterialTargetCounts(),
            player: { ...player }
        }
    );

    /* -----------------------------------------------------
       INSTANCE API
       ----------------------------------------------------- */

    return Object.freeze({

        scene,
        camera,
        renderer,

        getPlayerState() {
            return Object.freeze({ ...player });
        },

        moveForward,
        turn,
        isWalkable,

        getFloorCount() {
            return FLOOR_SET.size;
        },

        getMaterialTargets,
        getMaterialTargetMeshes,
        getMaterialTargetCounts,

        shutdown() {
            running = false;

            cancelAnimationFrame(animationFrame);

            window.removeEventListener(
                "keydown",
                handleKeyDown
            );

            window.removeEventListener(
                "resize",
                handleResize
            );

            scene.traverse(object => {
                if (object.geometry) {
                    object.geometry.dispose();
                }
            });

            renderer.dispose();

            console.info(
                "[XANADU] World instance shut down."
            );
        }
    });
}

export default createWorldInstance;
