
"use strict";

import * as THREE from
    "https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js";

const ARCHITECTURE_VERSION = "1.0.0";

function createArchitecture(scene, options = {}) {
    if (!scene || typeof scene.add !== "function") {
        throw new TypeError(
            "[XANADU] Architecture requires a valid Three.js scene."
        );
    }

    const state = {
        initialized: true,
        groups: [],
        materials: []
    };

    const defaults = {
        wallColor: 0x77736d,
        floorColor: 0x484642,
        wallRoughness: 0.88,
        floorRoughness: 0.72,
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

        const group = new THREE.Group();

        group.name = "XANADU_GENERATED_ARCHITECTURE";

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

        scene.add(group);
        state.groups.push(group);

        return Object.freeze({
            group,
            wallCount: plan.walls.length + profileWalls.length,
            profileWallCount: profileWalls.length,
            floorCount: includeFloors ? plan.floors.length : 0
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

        for (const material of state.materials) {
            material.dispose();
        }

        state.materials.length = 0;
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
    create: createArchitecture
});

export {
    ARCHITECTURE_VERSION,
    createArchitecture,
    ARCHITECTURE
};

export default ARCHITECTURE;
