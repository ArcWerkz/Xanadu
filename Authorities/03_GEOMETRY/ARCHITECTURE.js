
"use strict";

import * as THREE from
    "https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js";

const ARCHITECTURE_VERSION = "1.1.1";

const VOID_MATERIAL_PRESETS = Object.freeze([
    Object.freeze({ id: "black", label: "Black", stops: Object.freeze([[0, "#111318"], [1, "#000000"]]) }),
    Object.freeze({ id: "sky", label: "Sky", stops: Object.freeze([[0, "#318BCB"], [1, "#F7FCFF"]]) }),
    Object.freeze({ id: "earth", label: "Earth", stops: Object.freeze([[0, "#4E9B45"], [1, "#38251B"]]) }),
    Object.freeze({ id: "stone", label: "Stone", stops: Object.freeze([[0, "#FFFFFF"], [1, "#777777"]]) }),
    Object.freeze({ id: "blood", label: "Blood", stops: Object.freeze([[0, "#080808"], [1, "#8B0000"]]) })
]);

function createArchitecture(scene, options = {}) {
    if (!scene || typeof scene.add !== "function") {
        throw new TypeError(
            "[XANADU] Architecture requires a valid Three.js scene."
        );
    }

    const state = {
        initialized: true,
        groups: [],
        materials: [],
        textures: []
    };

    const defaults = {
        wallColor: 0x77736d,
        floorColor: 0x484642,
        wallRoughness: 0.88,
        floorRoughness: 0.72,
        voidMaterial: "black",
        includeFloors: false,
        receiveShadow: true,
        castShadow: true
    };

    const configuration = {
        ...defaults,
        ...options
    };

    const wallMaterial = new THREE.MeshStandardMaterial({
        color: configuration.wallColor,
        roughness: configuration.wallRoughness
    });

    const floorMaterial = new THREE.MeshStandardMaterial({
        color: configuration.floorColor,
        roughness: configuration.floorRoughness
    });

    state.materials.push(wallMaterial, floorMaterial);

    function createGradientTexture(stops) {
        const height = 256;
        const data = new Uint8Array(height * 4);
        const parsedStops = stops.map(([position, color]) => ({
            position,
            color: [parseInt(color.slice(1, 3), 16), parseInt(color.slice(3, 5), 16), parseInt(color.slice(5, 7), 16)]
        }));
        for (let y = 0; y < height; y++) {
            const t = y / (height - 1);
            let upper = parsedStops[0];
            let lower = parsedStops[parsedStops.length - 1];
            for (let index = 0; index < parsedStops.length - 1; index++) {
                if (t >= parsedStops[index].position && t <= parsedStops[index + 1].position) {
                    upper = parsedStops[index];
                    lower = parsedStops[index + 1];
                    break;
                }
            }
            const blend = Math.max(0, Math.min(1, (t - upper.position) / (lower.position - upper.position || 1)));
            for (let channel = 0; channel < 3; channel++) {
                data[y * 4 + channel] = Math.round(upper.color[channel] + (lower.color[channel] - upper.color[channel]) * blend);
            }
            data[y * 4 + 3] = 255;
        }
        const texture = new THREE.DataTexture(data, 1, height, THREE.RGBAFormat);
        texture.magFilter = THREE.LinearFilter;
        texture.minFilter = THREE.LinearFilter;
        texture.wrapS = THREE.ClampToEdgeWrapping;
        texture.wrapT = THREE.ClampToEdgeWrapping;
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.needsUpdate = true;
        state.textures.push(texture);
        return texture;
    }

    const voidMaterials = new Map();
    for (const preset of VOID_MATERIAL_PRESETS) {
        const material = new THREE.MeshStandardMaterial({
            map: createGradientTexture(preset.stops),
            roughness: 0.94
        });
        material.name = "XANADU_VOID_" + preset.id.toUpperCase();
        voidMaterials.set(preset.id, material);
        state.materials.push(material);
    }
    if (!voidMaterials.has(configuration.voidMaterial)) {
        throw new TypeError("[XANADU] Unknown void material preset: " + configuration.voidMaterial);
    }

    function createWall(descriptor) {
        const geometry = new THREE.BoxGeometry(
            descriptor.direction === "east" ||
            descriptor.direction === "west"
                ? descriptor.thickness
                : descriptor.width,

            descriptor.height,

            descriptor.direction === "north" ||
            descriptor.direction === "south"
                ? descriptor.thickness
                : descriptor.width
        );

        const mesh = new THREE.Mesh(geometry, wallMaterial);

        mesh.position.set(
            descriptor.x,
            descriptor.height / 2,
            descriptor.z
        );

        mesh.castShadow = configuration.castShadow;
        mesh.receiveShadow = configuration.receiveShadow;

        mesh.userData = {
            xanaduType: "architecture-wall",
            direction: descriptor.direction,
            tileX: descriptor.tileX,
            tileZ: descriptor.tileZ
        };

        return mesh;
    }

    function createProfileWall(descriptor) {
        const group = new THREE.Group();
        const half = descriptor.tileSize / 2;
        const profiles = {
            slash: [[-half, half], [half, -half]],
            backslash: [[-half, -half], [half, half]],
            leftBracket: [[half * 0.5, -half], [-half * 0.5, -half], [-half * 0.5, half], [half * 0.5, half]],
            rightBracket: [[-half * 0.5, -half], [half * 0.5, -half], [half * 0.5, half], [-half * 0.5, half]]
        };
        const points = profiles[descriptor.profile];
        if (!points) throw new TypeError("[XANADU] Architecture received an unknown wall profile.");
        for (let index = 0; index < points.length - 1; index++) {
            const [x1, z1] = points[index], [x2, z2] = points[index + 1];
            const dx = x2 - x1, dz = z2 - z1;
            const length = Math.hypot(dx, dz);
            const mesh = new THREE.Mesh(new THREE.BoxGeometry(length, descriptor.height, descriptor.thickness), wallMaterial);
            mesh.position.set(descriptor.x + (x1 + x2) / 2, descriptor.height / 2, descriptor.z + (z1 + z2) / 2);
            mesh.rotation.y = -Math.atan2(dz, dx);
            mesh.castShadow = configuration.castShadow;
            mesh.receiveShadow = configuration.receiveShadow;
            mesh.userData = { xanaduType: "architecture-wall-profile", profile: descriptor.profile, tileX: descriptor.x, tileZ: descriptor.z };
            group.add(mesh);
        }
        group.name = "XANADU_WALL_PROFILE_" + descriptor.profile.toUpperCase();
        return group;
    }

    function createLineSegmentWall(descriptor) {
        const x1 = descriptor.x1, z1 = descriptor.z1, x2 = descriptor.x2, z2 = descriptor.z2;
        const dx = x2 - x1, dz = z2 - z1, length = Math.hypot(dx, dz);
        if (!Number.isFinite(length) || length <= 0) throw new TypeError("[XANADU] Architecture received an invalid line segment wall.");
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(length, descriptor.height, descriptor.thickness), wallMaterial);
        mesh.position.set((x1 + x2) / 2, descriptor.height / 2, (z1 + z2) / 2);
        mesh.rotation.y = -Math.atan2(dz, dx);
        mesh.castShadow = configuration.castShadow;
        mesh.receiveShadow = configuration.receiveShadow;
        mesh.userData = { xanaduType: "architecture-wall-line-segment", x1, z1, x2, z2 };
        return mesh;
    }

    function createFloor(descriptor) {
        const geometry = new THREE.BoxGeometry(
            descriptor.size,
            descriptor.thickness,
            descriptor.size
        );

        const mesh = new THREE.Mesh(geometry, floorMaterial);

        mesh.position.set(
            descriptor.x,
            -descriptor.thickness / 2,
            descriptor.z
        );

        mesh.receiveShadow = configuration.receiveShadow;

        mesh.userData = {
            xanaduType: "architecture-floor"
        };

        return mesh;
    }

    function createVoidSurfaces(descriptors, material) {
        const group = new THREE.Group();
        group.name = "XANADU_VOID_REGION_SURFACES";
        const byKey = new Map(descriptors.map(tile => [tile.x + "," + tile.z, tile]));
        const visited = new Set();

        for (const start of descriptors) {
            const startKey = start.x + "," + start.z;
            if (visited.has(startKey)) continue;

            const queue = [start];
            const cells = [];
            visited.add(startKey);
            for (let queueIndex = 0; queueIndex < queue.length; queueIndex++) {
                const current = queue[queueIndex];
                cells.push(current);
                for (const [dx, dz] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
                    const key = (current.x + dx) + "," + (current.z + dz);
                    const neighbor = byKey.get(key);
                    if (neighbor && !visited.has(key)) {
                        visited.add(key);
                        queue.push(neighbor);
                    }
                }
            }

            let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
            for (const cell of cells) {
                minX = Math.min(minX, cell.x);
                maxX = Math.max(maxX, cell.x);
                minZ = Math.min(minZ, cell.z);
                maxZ = Math.max(maxZ, cell.z);
            }
            const spanX = Math.max(1, maxX - minX + 1);
            const spanZ = Math.max(1, maxZ - minZ + 1);
            const positions = [];
            const uvs = [];

            for (const cell of cells) {
                const half = cell.size / 2;
                const left = cell.x - half;
                const right = cell.x + half;
                const north = cell.z - half;
                const south = cell.z + half;
                const u0 = (cell.x - minX) / spanX;
                const u1 = (cell.x + 1 - minX) / spanX;
                const v0 = (cell.z - minZ) / spanZ;
                const v1 = (cell.z + 1 - minZ) / spanZ;

                positions.push(
                    left, -cell.depth, north,
                    left, -cell.depth, south,
                    right, -cell.depth, north,
                    right, -cell.depth, north,
                    left, -cell.depth, south,
                    right, -cell.depth, south
                );
                uvs.push(
                    u0, v0,
                    u0, v1,
                    u1, v0,
                    u1, v0,
                    u0, v1,
                    u1, v1
                );
            }

            const geometry = new THREE.BufferGeometry();
            geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
            geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
            geometry.computeVertexNormals();

            const mesh = new THREE.Mesh(geometry, material);
            mesh.receiveShadow = configuration.receiveShadow;
            mesh.userData = {
                xanaduType: "architecture-void-surface",
                material: material.name,
                tileCount: cells.length,
                minTileX: minX,
                maxTileX: maxX,
                minTileZ: minZ,
                maxTileZ: maxZ
            };
            group.add(mesh);
        }
        return group;
    }

    function createVoidEdge(descriptor, material) {
        const horizontal = descriptor.direction === "north" || descriptor.direction === "south";
        const mesh = new THREE.Mesh(
            new THREE.BoxGeometry(
                horizontal ? descriptor.width : descriptor.thickness,
                descriptor.height,
                horizontal ? descriptor.thickness : descriptor.width
            ),
            material
        );
        mesh.position.set(descriptor.x, -descriptor.height / 2, descriptor.z);
        mesh.castShadow = configuration.castShadow;
        mesh.receiveShadow = configuration.receiveShadow;
        mesh.userData = {
            xanaduType: "architecture-void-edge",
            direction: descriptor.direction,
            tileX: descriptor.tileX,
            tileZ: descriptor.tileZ
        };
        return mesh;
    }

    function build(plan, buildOptions = {}) {
        if (!state.initialized) {
            throw new Error(
                "[XANADU] Architecture has been shut down."
            );
        }

        if (!plan || !Array.isArray(plan.walls)) {
            throw new TypeError(
                "[XANADU] Architecture received an invalid structural plan."
            );
        }

        const includeFloors =
            buildOptions.includeFloors ??
            configuration.includeFloors;

        const selectedVoidMaterial = buildOptions.voidMaterial ?? configuration.voidMaterial;
        const voidMaterial = voidMaterials.get(selectedVoidMaterial);
        if (!voidMaterial) {
            throw new TypeError("[XANADU] Unknown void material preset: " + selectedVoidMaterial);
        }

        const group = new THREE.Group();

        group.name = "XANADU_GENERATED_ARCHITECTURE";

        if (plan.voids?.length) group.add(createVoidSurfaces(plan.voids, voidMaterial));
        for (const descriptor of plan.voidEdges || []) group.add(createVoidEdge(descriptor, voidMaterial));

        if (includeFloors && Array.isArray(plan.floors)) {
            for (const descriptor of plan.floors) {
                group.add(createFloor(descriptor));
            }
        }

        for (const descriptor of plan.walls) {
            group.add(createWall(descriptor));
        }
        const profileWalls = Array.isArray(plan.profileWalls) ? plan.profileWalls : [];
        for (const descriptor of profileWalls) {
            group.add(createProfileWall(descriptor));
        }
        const lineSegmentWalls = Array.isArray(plan.lineSegmentWalls) ? plan.lineSegmentWalls : [];
        for (const descriptor of lineSegmentWalls) group.add(createLineSegmentWall(descriptor));

        scene.add(group);
        state.groups.push(group);

        return Object.freeze({
            group,
            wallCount: plan.walls.length + profileWalls.length + lineSegmentWalls.length,
            profileWallCount: profileWalls.length,
            lineSegmentWallCount: lineSegmentWalls.length,
            floorCount: includeFloors ? plan.floors.length : 0,
            voidCount: (plan.voids || []).length,
            voidEdgeCount: (plan.voidEdges || []).length,
            voidMaterial: selectedVoidMaterial
        });
    }

    function remove(group) {
        if (!group) return false;

        scene.remove(group);

        group.traverse((object) => {
            if (object.geometry) {
                object.geometry.dispose();
            }
        });

        const index = state.groups.indexOf(group);

        if (index !== -1) {
            state.groups.splice(index, 1);
        }

        return true;
    }

    function getStatus() {
        return Object.freeze({
            initialized: state.initialized,
            version: ARCHITECTURE_VERSION,
            generatedGroups: state.groups.length
        });
    }

    function shutdown() {
        for (const group of [...state.groups]) {
            remove(group);
        }

        for (const material of state.materials) material.dispose();
        for (const texture of state.textures) texture.dispose();

        state.materials.length = 0;
        state.textures.length = 0;
        state.initialized = false;
    }

    return Object.freeze({
        build,
        remove,
        getStatus,
        shutdown
    });
}

const ARCHITECTURE = Object.freeze({
    version: ARCHITECTURE_VERSION,
    voidMaterialPresets: VOID_MATERIAL_PRESETS,
    create: createArchitecture
});

export {
    ARCHITECTURE_VERSION,
    VOID_MATERIAL_PRESETS,
    createArchitecture,
    ARCHITECTURE
};

export default ARCHITECTURE;
