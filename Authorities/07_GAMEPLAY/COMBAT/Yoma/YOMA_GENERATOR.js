
/*
=========================================================
XANADU
PROCEDURAL YOMA MODEL GENERATOR

File: YOMA_GENERATOR.js
Version: 1.1.0

Purpose:
- Construct procedural Yoma models.
- Read canonical definitions from YOMA_ROSTER.
- Cache reusable THREE.Group model templates.
- Keep model generation independent of world placement.
- Keep anatomy organized into separate mesh components.

Current models:
- Kappa

Not responsible for:
- Encounter selection
- Spawning
- World placement
- Combat
- AI
- Animation
=========================================================
*/

"use strict";

import * as THREE from
    "https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js";

import {
    getYomaDefinition,
    getAllYomaDefinitions
} from "./YOMA_ROSTER.js";

const GENERATOR_VERSION = "1.1.0";

const MODEL_CACHE = new Map();
const MODEL_BUILDERS = new Map();

/* =========================================================
   MATERIAL CONSTRUCTION
   ========================================================= */

function createKappaMaterials() {
    return {
        skin: new THREE.MeshPhysicalMaterial({
            color: 0x718d62,
            roughness: 0.24,
            metalness: 0.0,
            clearcoat: 0.85,
            clearcoatRoughness: 0.16
        }),

        skinLight: new THREE.MeshPhysicalMaterial({
            color: 0x91a77a,
            roughness: 0.28,
            clearcoat: 0.7
        }),

        belly: new THREE.MeshPhysicalMaterial({
            color: 0xa5ad83,
            roughness: 0.34,
            clearcoat: 0.45
        }),

        shell: new THREE.MeshStandardMaterial({
            color: 0x344b36,
            roughness: 0.43,
            metalness: 0.08
        }),

        shellRidge: new THREE.MeshStandardMaterial({
            color: 0x59694a,
            roughness: 0.48
        }),

        beak: new THREE.MeshStandardMaterial({
            color: 0x8c7950,
            roughness: 0.38
        }),

        eye: new THREE.MeshStandardMaterial({
            color: 0xd5b94c,
            roughness: 0.24,
            emissive: 0x30220a,
            emissiveIntensity: 0.15
        }),

        pupil: new THREE.MeshStandardMaterial({
            color: 0x090908,
            roughness: 0.18
        }),

        claw: new THREE.MeshStandardMaterial({
            color: 0x424538,
            roughness: 0.42
        })
    };
}

/* =========================================================
   GEOMETRY HELPERS
   ========================================================= */

function makeMesh(
    geometry,
    material,
    name,
    parent
) {
    const mesh = new THREE.Mesh(
        geometry,
        material
    );

    mesh.name = name;
    mesh.castShadow = true;
    mesh.receiveShadow = true;

    parent.add(mesh);

    return mesh;
}

function makeSphere(
    parent,
    name,
    material,
    position,
    scale,
    segments = 24
) {
    const mesh = makeMesh(
        new THREE.SphereGeometry(
            1,
            segments,
            Math.max(12, Math.floor(segments * 0.65))
        ),
        material,
        name,
        parent
    );

    mesh.position.set(
        position.x,
        position.y,
        position.z
    );

    mesh.scale.set(
        scale.x,
        scale.y,
        scale.z
    );

    return mesh;
}

function makeCapsuleBetween(
    parent,
    name,
    material,
    start,
    end,
    radius,
    radialSegments = 12
) {
    const a = new THREE.Vector3(
        start.x,
        start.y,
        start.z
    );

    const b = new THREE.Vector3(
        end.x,
        end.y,
        end.z
    );

    const direction = new THREE.Vector3()
        .subVectors(b, a);

    const length = direction.length();

    if (length <= 0) {
        throw new Error(
            `[XANADU] Invalid capsule endpoints: ${name}`
        );
    }

    const mesh = makeMesh(
        new THREE.CapsuleGeometry(
            radius,
            Math.max(0.01, length - radius * 2),
            4,
            radialSegments
        ),
        material,
        name,
        parent
    );

    mesh.position.copy(
        a.add(b).multiplyScalar(0.5)
    );

    mesh.quaternion.setFromUnitVectors(
        new THREE.Vector3(0, 1, 0),
        direction.normalize()
    );

    return mesh;
}

/* =========================================================
   WEBBED FEET
   ========================================================= */

function createWebbedFoot(
    parent,
    material,
    side
) {
    const foot = new THREE.Group();

    foot.name = side + "_WEBBED_FOOT";

    foot.position.set(
        side === "LEFT" ? -0.19 : 0.19,
        0.13,
        0.12
    );

    parent.add(foot);

    makeSphere(
        foot,
        side + "_FOOT_BASE",
        material,
        { x: 0, y: 0, z: 0.08 },
        { x: 0.14, y: 0.10, z: 0.22 }
    );

    const webShape = new THREE.Shape();

    webShape.moveTo(-0.11, 0.02);
    webShape.lineTo(-0.19, 0.22);
    webShape.quadraticCurveTo(-0.17, 0.28, -0.12, 0.23);
    webShape.lineTo(-0.04, 0.12);
    webShape.lineTo(0, 0.29);
    webShape.quadraticCurveTo(0.03, 0.34, 0.07, 0.27);
    webShape.lineTo(0.07, 0.12);
    webShape.lineTo(0.16, 0.22);
    webShape.quadraticCurveTo(0.21, 0.25, 0.21, 0.18);
    webShape.lineTo(0.12, 0.01);
    webShape.quadraticCurveTo(0, -0.06, -0.11, 0.02);

    const web = makeMesh(
        new THREE.ShapeGeometry(webShape),
        material,
        side + "_FOOT_WEB",
        foot
    );

    // The toes point forward along positive Z.
    web.rotation.x = Math.PI / 2;
    web.position.y = 0.015;
    web.position.z = 0.05;

    return foot;
}

/* =========================================================
   HANDS AND FINGERS
   ========================================================= */

function createHand(
    parent,
    materials,
    side,
    position
) {
    const hand = new THREE.Group();

    hand.name = side + "_HAND";

    hand.position.set(
        position.x,
        position.y,
        position.z
    );

    parent.add(hand);

    makeSphere(
        hand,
        side + "_PALM",
        materials.skin,
        { x: 0, y: 0, z: 0 },
        { x: 0.105, y: 0.12, z: 0.09 }
    );

    const fingerSpread = [-1, -0.34, 0.34, 1];

    fingerSpread.forEach((spread, index) => {
        const length = index === 0 || index === 3
            ? 0.20
            : 0.25;

        const x = spread * 0.065;

        const tip = {
            x: x + spread * 0.025,
            y: -length,
            z: 0.04
        };

        makeCapsuleBetween(
            hand,
            side + "_FINGER_" + index,
            materials.skin,
            { x, y: -0.04, z: 0.02 },
            tip,
            0.027
        );

        makeSphere(
            hand,
            side + "_FINGER_TIP_" + index,
            materials.claw,
            tip,
            { x: 0.025, y: 0.035, z: 0.025 },
            12
        );
    });

    return hand;
}

/* =========================================================
   HEAD
   ========================================================= */

function createKappaHead(
    root,
    materials
) {
    const head = new THREE.Group();

    head.name = "HEAD";
    head.position.set(0, 1.48, 0.16);

    root.add(head);

    makeSphere(
        head,
        "BALD_HEAD",
        materials.skin,
        { x: 0, y: 0, z: 0 },
        { x: 0.24, y: 0.25, z: 0.23 }
    );

    // Turtle-like snapping beak.
    const beak = makeMesh(
        new THREE.ConeGeometry(
            0.115,
            0.24,
            12
        ),
        materials.beak,
        "SNAPPING_TURTLE_BEAK",
        head
    );

    beak.position.set(0, -0.075, 0.25);
    beak.rotation.x = Math.PI / 2;

    makeSphere(
        head,
        "LOWER_BEAK",
        materials.beak,
        { x: 0, y: -0.16, z: 0.21 },
        { x: 0.12, y: 0.045, z: 0.12 }
    );

    // Eyes and pupils.
    [-1, 1].forEach(side => {
        const x = side * 0.145;

        makeSphere(
            head,
            side < 0 ? "LEFT_EYE" : "RIGHT_EYE",
            materials.eye,
            { x, y: 0.035, z: 0.185 },
            { x: 0.055, y: 0.065, z: 0.035 },
            16
        );

        makeSphere(
            head,
            side < 0 ? "LEFT_PUPIL" : "RIGHT_PUPIL",
            materials.pupil,
            { x, y: 0.035, z: 0.216 },
            { x: 0.022, y: 0.042, z: 0.014 },
            12
        );
    });

    // Nostrils.
    [-1, 1].forEach(side => {
        makeSphere(
            head,
            side < 0 ? "LEFT_NOSTRIL" : "RIGHT_NOSTRIL",
            materials.claw,
            {
                x: side * 0.045,
                y: -0.045,
                z: 0.29
            },
            { x: 0.014, y: 0.012, z: 0.012 },
            8
        );
    });

    return head;
}

/* =========================================================
   TURTLE SHELL
   ========================================================= */

function createKappaShell(
    root,
    materials
) {
    const shell = new THREE.Group();

    shell.name = "TURTLE_SHELL";
    shell.position.set(0, 0.98, -0.20);

    root.add(shell);

    const dome = makeMesh(
        new THREE.SphereGeometry(
            0.48,
            32,
            20,
            0,
            Math.PI * 2,
            0,
            Math.PI / 2
        ),
        materials.shell,
        "SHELL_DOME",
        shell
    );

    dome.scale.set(1, 0.82, 1.22);
    dome.position.y = 0.02;

    const rim = makeMesh(
        new THREE.TorusGeometry(
            0.455,
            0.055,
            10,
            32
        ),
        materials.shellRidge,
        "SHELL_RIM",
        shell
    );

    rim.rotation.x = Math.PI / 2;
    rim.scale.set(1, 1.2, 1);
    rim.position.y = 0.015;

    const scutePositions = [
        [0, 0.27, 0],
        [-0.23, 0.19, 0],
        [0.23, 0.19, 0],
        [-0.30, 0.08, 0.18],
        [0.30, 0.08, 0.18],
        [0, 0.08, -0.32]
    ];

    scutePositions.forEach((p, index) => {
        const plate = makeSphere(
            shell,
            "SHELL_SCUTE_" + index,
            materials.shellRidge,
            { x: p[0], y: p[1], z: p[2] },
            { x: 0.105, y: 0.025, z: 0.13 },
            16
        );

        plate.rotation.y = index * 0.4;
    });

    return shell;
}

/* =========================================================
   KAPPA MODEL CONSTRUCTION
   ========================================================= */

function buildKappaModel(definition) {
    const materials = createKappaMaterials();

    const root = new THREE.Group();

    root.name = "YOMA_KAPPA";

    root.userData.yomaId = definition.id;
    root.userData.yomaName = definition.name;
    root.userData.category = definition.category;
    root.userData.size = definition.size;
    root.userData.generatorVersion = GENERATOR_VERSION;
    root.userData.modelHeight = 1.8;
    root.userData.description = [...definition.description];

    const anatomy = new THREE.Group();

    anatomy.name = "ANATOMY";

    root.add(anatomy);

    /* BODY */

    makeSphere(
        anatomy,
        "LOWER_BODY",
        materials.skin,
        { x: 0, y: 0.72, z: 0 },
        { x: 0.34, y: 0.39, z: 0.30 }
    );

    makeSphere(
        anatomy,
        "BLOATED_BELLY",
        materials.belly,
        { x: 0, y: 0.78, z: 0.16 },
        { x: 0.37, y: 0.38, z: 0.29 }
    );

    makeSphere(
        anatomy,
        "UPPER_TORSO",
        materials.skin,
        { x: 0, y: 1.13, z: -0.015 },
        { x: 0.27, y: 0.31, z: 0.24 }
    );

    makeCapsuleBetween(
        anatomy,
        "NECK",
        materials.skin,
        { x: 0, y: 1.30, z: 0.03 },
        { x: 0, y: 1.47, z: 0.06 },
        0.105
    );

    /* HEAD */

    createKappaHead(
        anatomy,
        materials
    );

    /* SHELL */

    createKappaShell(
        anatomy,
        materials
    );

    /* ARMS */

    [-1, 1].forEach(side => {
        const label = side < 0 ? "LEFT" : "RIGHT";

        const shoulder = {
            x: side * 0.24,
            y: 1.23,
            z: -0.015
        };

        const elbow = {
            x: side * 0.39,
            y: 0.94,
            z: 0.055
        };

        const wrist = {
            x: side * 0.42,
            y: 0.64,
            z: 0.12
        };

        makeSphere(
            anatomy,
            label + "_SHOULDER",
            materials.skin,
            shoulder,
            { x: 0.13, y: 0.14, z: 0.13 }
        );

        makeCapsuleBetween(
            anatomy,
            label + "_UPPER_ARM",
            materials.skin,
            shoulder,
            elbow,
            0.095
        );

        makeSphere(
            anatomy,
            label + "_ELBOW",
            materials.skin,
            elbow,
            { x: 0.09, y: 0.09, z: 0.09 }
        );

        makeCapsuleBetween(
            anatomy,
            label + "_FOREARM",
            materials.skin,
            elbow,
            wrist,
            0.075
        );

        createHand(
            anatomy,
            materials,
            label,
            wrist
        );
    });

    /* LEGS */

    [-1, 1].forEach(side => {
        const label = side < 0 ? "LEFT" : "RIGHT";

        const hip = {
            x: side * 0.18,
            y: 0.49,
            z: 0
        };

        const knee = {
            x: side * 0.20,
            y: 0.29,
            z: 0.035
        };

        const ankle = {
            x: side * 0.20,
            y: 0.15,
            z: 0.08
        };

        makeSphere(
            anatomy,
            label + "_HIP",
            materials.skin,
            hip,
            { x: 0.15, y: 0.15, z: 0.16 }
        );

        makeCapsuleBetween(
            anatomy,
            label + "_THIGH",
            materials.skin,
            hip,
            knee,
            0.105
        );

        makeSphere(
            anatomy,
            label + "_KNEE",
            materials.skin,
            knee,
            { x: 0.105, y: 0.10, z: 0.105 }
        );

        makeCapsuleBetween(
            anatomy,
            label + "_SHIN",
            materials.skin,
            knee,
            ankle,
            0.075
        );

        createWebbedFoot(
            anatomy,
            materials.skin,
            label
        );
    });

    root.position.set(0, 0, 0);

    root.userData.modelReady = true;

    return root;
}

/* =========================================================
   MODEL BUILDER REGISTRATION
   ========================================================= */

MODEL_BUILDERS.set(
    "kappa",
    buildKappaModel
);

/* =========================================================
   MODEL GENERATION
   ========================================================= */

export function hasYomaGenerator(yomaId) {
    if (typeof yomaId !== "string") {
        return false;
    }

    return MODEL_BUILDERS.has(yomaId.toLowerCase());
}

export function getGeneratedYomaIds() {
    return Object.freeze(
        [...MODEL_BUILDERS.keys()]
    );
}

export function getPendingYomaIds() {
    return Object.freeze(
        getAllYomaDefinitions()
            .filter(definition =>
                !MODEL_BUILDERS.has(definition.id)
            )
            .map(definition => definition.id)
    );
}

export function getYomaModelTemplate(yomaId) {
    if (typeof yomaId !== "string") {
        throw new TypeError(
            "[XANADU] Yoma ID must be a string."
        );
    }

    const id = yomaId.toLowerCase();

    const definition = getYomaDefinition(id);

    if (!definition) {
        throw new Error(
            `[XANADU] Unknown Yoma ID: ${id}`
        );
    }

    // Return the existing cached template.
    if (MODEL_CACHE.has(id)) {
        return MODEL_CACHE.get(id);
    }

    const builder = MODEL_BUILDERS.get(id);

    if (!builder) {
        throw new Error(
            `[XANADU] Procedural model is not implemented: ${id}`
        );
    }

    const model = builder(definition);

    if (!model || !model.isObject3D) {
        throw new Error(
            `[XANADU] Model builder returned an invalid model: ${id}`
        );
    }

    MODEL_CACHE.set(id, model);

    return model;
}

/* =========================================================
   CACHE ACCESS
   ========================================================= */

export function hasCachedYomaModel(yomaId) {
    if (typeof yomaId !== "string") {
        return false;
    }

    return MODEL_CACHE.has(yomaId.toLowerCase());
}

export function getCachedYomaIds() {
    return Object.freeze(
        [...MODEL_CACHE.keys()]
    );
}

/* =========================================================
   RESOURCE DISPOSAL
   ========================================================= */

function disposeObjectResources(object) {
    const geometries = new Set();
    const materials = new Set();

    object.traverse(child => {
        if (child.geometry) {
            geometries.add(child.geometry);
        }

        if (child.material) {
            if (Array.isArray(child.material)) {
                child.material.forEach(material => {
                    materials.add(material);
                });
            } else {
                materials.add(child.material);
            }
        }
    });

    geometries.forEach(geometry => {
        geometry.dispose();
    });

    materials.forEach(material => {
        material.dispose();
    });
}

export function disposeYomaGenerator() {
    MODEL_CACHE.forEach(model => {
        disposeObjectResources(model);
    });

    MODEL_CACHE.clear();

    return true;
}

/* =========================================================
   STATUS
   ========================================================= */

export function getYomaGeneratorStatus() {
    const roster = getAllYomaDefinitions();

    return Object.freeze({
        id: "YOMA_GENERATOR",
        version: GENERATOR_VERSION,
        ready: MODEL_BUILDERS.size > 0,
        rosterCount: roster.length,
        implementedCount: MODEL_BUILDERS.size,
        cachedCount: MODEL_CACHE.size,
        implementedModels: getGeneratedYomaIds(),
        pendingModels: getPendingYomaIds()
    });
}

/* =========================================================
   PUBLIC API
   ========================================================= */

export const YOMA_GENERATOR = Object.freeze({
    id: "YOMA_GENERATOR",
    version: GENERATOR_VERSION,

    get: getYomaModelTemplate,
    hasGenerator: hasYomaGenerator,

    getGeneratedIds: getGeneratedYomaIds,
    getPendingIds: getPendingYomaIds,

    hasCached: hasCachedYomaModel,
    getCachedIds: getCachedYomaIds,

    getStatus: getYomaGeneratorStatus,
    dispose: disposeYomaGenerator
});

export default YOMA_GENERATOR;
