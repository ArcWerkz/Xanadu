
/*
=========================================================
XANADU
PROCEDURAL YOMA MODEL GENERATOR

File: YOMA_GENERATOR.js
Version: 2.0.0

Purpose:
- Construct procedural Yoma models.
- Read canonical definitions from YOMA_ROSTER.
- Cache reusable THREE.Group model templates.
- Keep model generation independent of world placement.
- Keep anatomy organized into separate mesh components.

Models:
- Kappa
- Yurei
- Oni
- Undead Pikeman
- Wisp Colony
- Worm Swarm
- Tsuchigumo
- Tracker
- Jorogumo
- Tengu
- Emperor's Armory
- Nurikabe
- Yamauba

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

const GENERATOR_VERSION = "2.0.0";

const MODEL_CACHE = new Map();
const MODEL_BUILDERS = new Map();

/* =========================================================
   SHARED CONSTRUCTION HELPERS
   ========================================================= */

function material(
    color,
    roughness = 0.7,
    metalness = 0,
    options = {}
) {
    return new THREE.MeshStandardMaterial({
        color,
        roughness,
        metalness,
        emissive: options.emissive ?? 0x000000,
        emissiveIntensity: options.emissiveIntensity ?? 0
    });
}

function physicalMaterial(
    color,
    roughness = 0.35,
    clearcoat = 0
) {
    return new THREE.MeshPhysicalMaterial({
        color,
        roughness,
        metalness: 0,
        clearcoat,
        clearcoatRoughness: 0.2
    });
}

function group(parent, name, position = null) {
    const object = new THREE.Group();
    object.name = name;

    if (position) {
        object.position.set(
            position.x,
            position.y,
            position.z
        );
    }

    if (parent) parent.add(object);

    return object;
}

function mesh(
    parent,
    name,
    geometry,
    mat,
    position = null,
    scale = null
) {
    const object = new THREE.Mesh(geometry, mat);

    object.name = name;
    object.castShadow = true;
    object.receiveShadow = true;

    if (position) {
        object.position.set(
            position.x,
            position.y,
            position.z
        );
    }

    if (scale) {
        object.scale.set(
            scale.x,
            scale.y,
            scale.z
        );
    }

    parent.add(object);

    return object;
}

function sphere(
    parent,
    name,
    mat,
    position,
    scale,
    segments = 20
) {
    return mesh(
        parent,
        name,
        new THREE.SphereGeometry(
            1,
            segments,
            Math.max(12, Math.floor(segments * 0.65))
        ),
        mat,
        position,
        scale
    );
}

function box(
    parent,
    name,
    mat,
    position,
    scale
) {
    return mesh(
        parent,
        name,
        new THREE.BoxGeometry(1, 1, 1),
        mat,
        position,
        scale
    );
}

function cylinder(
    parent,
    name,
    mat,
    position,
    radiusTop,
    radiusBottom,
    height,
    segments = 16
) {
    return mesh(
        parent,
        name,
        new THREE.CylinderGeometry(
            radiusTop,
            radiusBottom,
            height,
            segments
        ),
        mat,
        position
    );
}

function cone(
    parent,
    name,
    mat,
    position,
    radius,
    height,
    segments = 12
) {
    return mesh(
        parent,
        name,
        new THREE.ConeGeometry(radius, height, segments),
        mat,
        position
    );
}

function capsuleBetween(
    parent,
    name,
    mat,
    start,
    end,
    radius,
    radialSegments = 10
) {
    const a = new THREE.Vector3(
        start.x, start.y, start.z
    );

    const b = new THREE.Vector3(
        end.x, end.y, end.z
    );

    const direction = new THREE.Vector3()
        .subVectors(b, a);

    const length = direction.length();

    if (length <= 0) {
        throw new Error(
            `[XANADU] Invalid capsule endpoints: ${name}`
        );
    }

    const object = mesh(
        parent,
        name,
        new THREE.CapsuleGeometry(
            radius,
            Math.max(0.01, length - radius * 2),
            4,
            radialSegments
        ),
        mat
    );

    object.position.copy(
        a.clone().add(b).multiplyScalar(0.5)
    );

    object.quaternion.setFromUnitVectors(
        new THREE.Vector3(0, 1, 0),
        direction.normalize()
    );

    return object;
}

function limb(
    parent,
    name,
    mat,
    start,
    end,
    radius,
    jointRadius = radius * 1.15
) {
    capsuleBetween(
        parent,
        name,
        mat,
        start,
        end,
        radius
    );

    sphere(
        parent,
        name + "_JOINT",
        mat,
        end,
        {
            x: jointRadius,
            y: jointRadius,
            z: jointRadius
        },
        12
    );
}

function eyes(
    parent,
    mat,
    pupilMat,
    positions,
    size = 0.045
) {
    positions.forEach((p, index) => {
        sphere(
            parent,
            `EYE_${index}`,
            mat,
            p,
            { x: size, y: size * 1.15, z: size * 0.55 },
            12
        );

        sphere(
            parent,
            `PUPIL_${index}`,
            pupilMat,
            {
                x: p.x,
                y: p.y,
                z: p.z + size * 0.48
            },
            {
                x: size * 0.35,
                y: size * 0.65,
                z: size * 0.2
            },
            8
        );
    });
}

function createRoot(definition, height = 1.8) {
    const root = new THREE.Group();

    root.name = "YOMA_" + definition.id.toUpperCase();

    root.userData.yomaId = definition.id;
    root.userData.yomaName = definition.name;
    root.userData.category = definition.category;
    root.userData.size = definition.size;
    root.userData.generatorVersion = GENERATOR_VERSION;
    root.userData.modelHeight = height;
    root.userData.description = [...definition.description];

    return root;
}

function finishModel(root) {
    root.position.set(0, 0, 0);
    root.userData.modelReady = true;
    root.updateMatrixWorld(true);
    return root;
}

/* =========================================================
   KAPPA MATERIALS
   ========================================================= */

function createKappaMaterials() {
    return {
        skin: physicalMaterial(0x718d62, 0.24, 0.85),
        skinLight: physicalMaterial(0x91a77a, 0.28, 0.7),
        belly: physicalMaterial(0xa5ad83, 0.34, 0.45),
        shell: material(0x344b36, 0.43, 0.08),
        shellRidge: material(0x59694a, 0.48),
        beak: material(0x8c7950, 0.38),
        eye: material(0xd5b94c, 0.24, 0, {
            emissive: 0x30220a,
            emissiveIntensity: 0.15
        }),
        pupil: material(0x090908, 0.18),
        claw: material(0x424538, 0.42)
    };
}

/* =========================================================
   KAPPA ANATOMY
   ========================================================= */

function createKappaWebbedFoot(parent, mat, side) {
    const foot = group(
        parent,
        side + "_WEBBED_FOOT",
        {
            x: side === "LEFT" ? -0.19 : 0.19,
            y: 0.13,
            z: 0.12
        }
    );

    sphere(
        foot,
        "FOOT_BASE",
        mat,
        { x: 0, y: 0, z: 0.08 },
        { x: 0.14, y: 0.10, z: 0.22 }
    );

    const shape = new THREE.Shape();

    shape.moveTo(-0.11, 0.02);
    shape.lineTo(-0.19, 0.22);
    shape.quadraticCurveTo(-0.17, 0.28, -0.12, 0.23);
    shape.lineTo(-0.04, 0.12);
    shape.lineTo(0, 0.29);
    shape.quadraticCurveTo(0.03, 0.34, 0.07, 0.27);
    shape.lineTo(0.07, 0.12);
    shape.lineTo(0.16, 0.22);
    shape.quadraticCurveTo(0.21, 0.25, 0.21, 0.18);
    shape.lineTo(0.12, 0.01);
    shape.quadraticCurveTo(0, -0.06, -0.11, 0.02);

    const web = mesh(
        foot,
        "FOOT_WEB",
        new THREE.ShapeGeometry(shape),
        mat
    );

    web.rotation.x = Math.PI / 2;
    web.position.y = 0.015;
    web.position.z = 0.05;

    return foot;
}

function createKappaHand(parent, materials, side, position) {
    const hand = group(parent, side + "_HAND", position);

    sphere(
        hand,
        "PALM",
        materials.skin,
        { x: 0, y: 0, z: 0 },
        { x: 0.105, y: 0.12, z: 0.09 }
    );

    [-1, -0.34, 0.34, 1].forEach((spread, index) => {
        const length = index === 0 || index === 3
            ? 0.20
            : 0.25;

        const x = spread * 0.065;

        const tip = {
            x: x + spread * 0.025,
            y: -length,
            z: 0.04
        };

        capsuleBetween(
            hand,
            "FINGER_" + index,
            materials.skin,
            { x, y: -0.04, z: 0.02 },
            tip,
            0.027
        );

        sphere(
            hand,
            "FINGER_TIP_" + index,
            materials.claw,
            tip,
            { x: 0.025, y: 0.035, z: 0.025 },
            12
        );
    });

    return hand;
}

function createKappaHead(root, materials) {
    const head = group(
        root,
        "HEAD",
        { x: 0, y: 1.48, z: 0.16 }
    );

    sphere(
        head,
        "BALD_HEAD",
        materials.skin,
        { x: 0, y: 0, z: 0 },
        { x: 0.24, y: 0.25, z: 0.23 }
    );

    const beak = cone(
        head,
        "SNAPPING_TURTLE_BEAK",
        materials.beak,
        { x: 0, y: -0.075, z: 0.25 },
        0.115,
        0.24
    );

    beak.rotation.x = Math.PI / 2;

    sphere(
        head,
        "LOWER_BEAK",
        materials.beak,
        { x: 0, y: -0.16, z: 0.21 },
        { x: 0.12, y: 0.045, z: 0.12 }
    );

    [-1, 1].forEach(side => {
        const x = side * 0.145;

        sphere(
            head,
            side < 0 ? "LEFT_EYE" : "RIGHT_EYE",
            materials.eye,
            { x, y: 0.035, z: 0.185 },
            { x: 0.055, y: 0.065, z: 0.035 },
            16
        );

        sphere(
            head,
            side < 0 ? "LEFT_PUPIL" : "RIGHT_PUPIL",
            materials.pupil,
            { x, y: 0.035, z: 0.216 },
            { x: 0.022, y: 0.042, z: 0.014 },
            12
        );

        sphere(
            head,
            side < 0 ? "LEFT_NOSTRIL" : "RIGHT_NOSTRIL",
            materials.claw,
            { x: side * 0.045, y: -0.045, z: 0.29 },
            { x: 0.014, y: 0.012, z: 0.012 },
            8
        );
    });

    return head;
}

function createKappaShell(root, materials) {
    const shell = group(
        root,
        "TURTLE_SHELL",
        { x: 0, y: 0.98, z: -0.20 }
    );

    const dome = mesh(
        shell,
        "SHELL_DOME",
        new THREE.SphereGeometry(
            0.48, 32, 20, 0, Math.PI * 2, 0, Math.PI / 2
        ),
        materials.shell
    );

    dome.scale.set(1, 0.82, 1.22);
    dome.position.y = 0.02;

    const rim = mesh(
        shell,
        "SHELL_RIM",
        new THREE.TorusGeometry(0.455, 0.055, 10, 32),
        materials.shellRidge
    );

    rim.rotation.x = Math.PI / 2;
    rim.scale.set(1, 1.2, 1);
    rim.position.y = 0.015;

    [
        [0, 0.27, 0],
        [-0.23, 0.19, 0],
        [0.23, 0.19, 0],
        [-0.30, 0.08, 0.18],
        [0.30, 0.08, 0.18],
        [0, 0.08, -0.32]
    ].forEach((p, index) => {
        const plate = sphere(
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

function buildKappaModel(definition) {
    const m = createKappaMaterials();
    const root = createRoot(definition, 1.8);
    const anatomy = group(root, "ANATOMY");

    sphere(
        anatomy,
        "LOWER_BODY",
        m.skin,
        { x: 0, y: 0.72, z: 0 },
        { x: 0.34, y: 0.39, z: 0.30 }
    );

    sphere(
        anatomy,
        "BLOATED_BELLY",
        m.belly,
        { x: 0, y: 0.78, z: 0.16 },
        { x: 0.37, y: 0.38, z: 0.29 }
    );

    sphere(
        anatomy,
        "UPPER_TORSO",
        m.skin,
        { x: 0, y: 1.13, z: -0.015 },
        { x: 0.27, y: 0.31, z: 0.24 }
    );

    capsuleBetween(
        anatomy,
        "NECK",
        m.skin,
        { x: 0, y: 1.30, z: 0.03 },
        { x: 0, y: 1.47, z: 0.06 },
        0.105
    );

    createKappaHead(anatomy, m);
    createKappaShell(anatomy, m);

    [-1, 1].forEach(side => {
        const label = side < 0 ? "LEFT" : "RIGHT";

        const shoulder = {
            x: side * 0.24, y: 1.23, z: -0.015
        };

        const elbow = {
            x: side * 0.39, y: 0.94, z: 0.055
        };

        const wrist = {
            x: side * 0.42, y: 0.64, z: 0.12
        };

        sphere(
            anatomy,
            label + "_SHOULDER",
            m.skin,
            shoulder,
            { x: 0.13, y: 0.14, z: 0.13 }
        );

        capsuleBetween(
            anatomy, label + "_UPPER_ARM",
            m.skin, shoulder, elbow, 0.095
        );

        sphere(
            anatomy, label + "_ELBOW",
            m.skin, elbow,
            { x: 0.09, y: 0.09, z: 0.09 }
        );

        capsuleBetween(
            anatomy, label + "_FOREARM",
            m.skin, elbow, wrist, 0.075
        );

        createKappaHand(anatomy, m, label, wrist);

        const hip = {
            x: side * 0.18, y: 0.49, z: 0
        };

        const knee = {
            x: side * 0.20, y: 0.29, z: 0.035
        };

        const ankle = {
            x: side * 0.20, y: 0.15, z: 0.08
        };

        sphere(
            anatomy, label + "_HIP", m.skin, hip,
            { x: 0.15, y: 0.15, z: 0.16 }
        );

        capsuleBetween(
            anatomy, label + "_THIGH", m.skin, hip, knee, 0.105
        );

        sphere(
            anatomy, label + "_KNEE", m.skin, knee,
            { x: 0.105, y: 0.10, z: 0.105 }
        );

        capsuleBetween(
            anatomy, label + "_SHIN", m.skin, knee, ankle, 0.075
        );

        createKappaWebbedFoot(anatomy, m.skin, label);
    });

    return finishModel(root);
}

/* =========================================================
   YŪREI — FLOATING TORSO
   ========================================================= */

function buildYureiModel(definition) {
    const root = createRoot(definition, 2.1);
    const body = group(root, "SPECTRAL_BODY");

    const flesh = physicalMaterial(0xb9c3c0, 0.3, 0.4);
    const pale = physicalMaterial(0xd6dfd9, 0.22, 0.5);
    const dark = material(0x403c42, 0.8);
    const mist = new THREE.MeshBasicMaterial({
        color: 0xb8c9ce,
        transparent: true,
        opacity: 0.19,
        depthWrite: false
    });

    sphere(
        body, "FLOATING_TORSO", flesh,
        { x: 0, y: 1.15, z: 0 },
        { x: 0.37, y: 0.61, z: 0.25 }
    );

    sphere(
        body, "SHOULDERS", pale,
        { x: 0, y: 1.58, z: 0 },
        { x: 0.43, y: 0.23, z: 0.24 }
    );

    sphere(
        body, "NECK", flesh,
        { x: 0, y: 1.79, z: 0 },
        { x: 0.13, y: 0.16, z: 0.13 }
    );

    sphere(
        body, "FACE", pale,
        { x: 0, y: 1.98, z: 0.025 },
        { x: 0.22, y: 0.27, z: 0.18 }
    );

    sphere(
        body, "SUNKEN_FACE",
        material(0x777e7c, 0.95),
        { x: 0, y: 1.98, z: 0.17 },
        { x: 0.16, y: 0.20, z: 0.035 }
    );

    eyes(
        body,
        material(0xd9e5dc, 0.25, 0, {
            emissive: 0x748d91,
            emissiveIntensity: 0.7
        }),
        dark,
        [
            { x: -0.085, y: 2.03, z: 0.205 },
            { x: 0.085, y: 2.03, z: 0.205 }
        ],
        0.035
    );

    // Arms hang abnormally low.
    [-1, 1].forEach(side => {
        const label = side < 0 ? "LEFT" : "RIGHT";

        const shoulder = {
            x: side * 0.35, y: 1.55, z: 0
        };

        const elbow = {
            x: side * 0.48, y: 0.95, z: 0.04
        };

        const wrist = {
            x: side * 0.43, y: 0.28, z: 0.10
        };

        limb(body, label + "_UPPER_ARM", flesh,
            shoulder, elbow, 0.085);

        limb(body, label + "_FOREARM", pale,
            elbow, wrist, 0.055);

        sphere(
            body, label + "_HAND", flesh,
            wrist,
            { x: 0.07, y: 0.10, z: 0.055 }
        );

        for (let i = 0; i < 4; i++) {
            capsuleBetween(
                body,
                label + "_DIGIT_" + i,
                pale,
                {
                    x: wrist.x + (i - 1.5) * 0.035,
                    y: wrist.y - 0.04,
                    z: wrist.z + 0.02
                },
                {
                    x: wrist.x + (i - 1.5) * 0.045,
                    y: wrist.y - 0.20 - (i % 2) * 0.04,
                    z: wrist.z + 0.04
                },
                0.014
            );
        }
    });

    // Exposed entrails beneath the torso.
    [
        [-0.15, 0.64, 0.12],
        [0.02, 0.55, 0.14],
        [0.14, 0.62, 0.11]
    ].forEach((p, index) => {
        const tube = mesh(
            body,
            "HANGING_ENTRAIL_" + index,
            new THREE.TubeGeometry(
                new THREE.CatmullRomCurve3([
                    new THREE.Vector3(p[0], p[1], p[2]),
                    new THREE.Vector3(p[0] * 0.7, p[1] - 0.18, p[2] + 0.03),
                    new THREE.Vector3(p[0] * 0.3, p[1] - 0.28, p[2])
                ]),
                12,
                0.025,
                8,
                false
            ),
            dark
        );
    });

    // Translucent spectral haze around the face and torso.
    sphere(
        body, "VISAGE_MIST", mist,
        { x: 0, y: 1.95, z: -0.03 },
        { x: 0.38, y: 0.43, z: 0.31 }
    );

    sphere(
        body, "TORSO_MIST", mist,
        { x: 0, y: 1.10, z: -0.04 },
        { x: 0.49, y: 0.66, z: 0.35 }
    );

    // Lower body fades into a tapering wisp.
    const tail = cone(
        body,
        "LOWER_MIST_TAIL",
        mist,
        { x: 0, y: 0.22, z: -0.02 },
        0.30,
        0.72,
        20
    );

    tail.rotation.x = Math.PI;

    return finishModel(root);
}

/* =========================================================
   ONI — ARMORED BRUTE
   ========================================================= */

function buildOniModel(definition) {
    const root = createRoot(definition, 2.25);
    const body = group(root, "ONI_ANATOMY");

    const skin = material(0x111316, 0.88);
    const armor = material(0x342b26, 0.72, 0.12);
    const fur = material(0x191716, 1);
    const horn = material(0xd1c4a4, 0.48);
    const eye = material(0xd7b638, 0.22, 0, {
        emissive: 0x6d4c08,
        emissiveIntensity: 0.65
    });
    const black = material(0x080808, 0.5);

    sphere(
        body, "LOWER_BODY", skin,
        { x: 0, y: 0.85, z: 0 },
        { x: 0.48, y: 0.52, z: 0.35 }
    );

    sphere(
        body, "BARREL_CHEST", skin,
        { x: 0, y: 1.40, z: 0 },
        { x: 0.55, y: 0.48, z: 0.34 }
    );

    sphere(
        body, "HEAD", skin,
        { x: 0, y: 1.98, z: 0.03 },
        { x: 0.29, y: 0.30, z: 0.25 }
    );

    eyes(
        body, eye, black,
        [
            { x: -0.13, y: 2.02, z: 0.245 },
            { x: 0.13, y: 2.02, z: 0.245 }
        ],
        0.055
    );

    [-1, 1].forEach(side => {
        const tusk = cone(
            body,
            side < 0 ? "LEFT_TUSK" : "RIGHT_TUSK",
            horn,
            { x: side * 0.17, y: 1.83, z: 0.25 },
            0.055,
            0.25
        );

        tusk.rotation.z = side * -0.25;

        const shoulder = {
            x: side * 0.52, y: 1.48, z: 0
        };

        const elbow = {
            x: side * 0.68, y: 1.02, z: 0.04
        };

        const wrist = {
            x: side * 0.72, y: 0.63, z: 0.14
        };

        sphere(
            body, "SHOULDER_" + side, skin,
            shoulder,
            { x: 0.22, y: 0.23, z: 0.22 }
        );

        limb(body, "ARM_" + side, skin,
            shoulder, elbow, 0.15);

        limb(body, "FOREARM_" + side, skin,
            elbow, wrist, 0.17);

        sphere(
            body, "FIST_" + side, skin,
            wrist,
            { x: 0.20, y: 0.17, z: 0.19 }
        );

        // Fur-lined shoulder and upper-arm armor.
        sphere(
            body, "FUR_PAULDRON_" + side, fur,
            { x: side * 0.54, y: 1.58, z: -0.04 },
            { x: 0.27, y: 0.20, z: 0.25 }
        );

        box(
            body, "ARMOR_CUFF_" + side, armor,
            { x: side * 0.70, y: 0.77, z: 0.02 },
            { x: 0.28, y: 0.16, z: 0.29 }
        );

        const hip = {
            x: side * 0.26, y: 0.62, z: 0
        };

        const knee = {
            x: side * 0.29, y: 0.31, z: 0.02
        };

        const ankle = {
            x: side * 0.30, y: 0.10, z: 0.08
        };

        limb(body, "THIGH_" + side, skin, hip, knee, 0.17);
        limb(body, "SHIN_" + side, skin, knee, ankle, 0.13);

        box(
            body, "FUR_BOOT_" + side, fur,
            { x: ankle.x, y: 0.15, z: 0.05 },
            { x: 0.32, y: 0.25, z: 0.40 }
        );
    });

    // Traditional barbarian cuirass.
    box(
        body, "FRONT_CUIRASS", armor,
        { x: 0, y: 1.38, z: 0.29 },
        { x: 0.73, y: 0.62, z: 0.12 }
    );

    box(
        body, "BELT", material(0x17120e, 0.8),
        { x: 0, y: 0.96, z: 0.05 },
        { x: 0.83, y: 0.13, z: 0.42 }
    );

    // Heavy baton.
    const club = cylinder(
        body, "HEAVY_BATON",
        material(0x493728, 0.9),
        { x: 0.91, y: 0.91, z: 0.18 },
        0.11, 0.17, 0.88
    );

    club.rotation.z = -0.12;

    sphere(
        body, "BATON_HEAD",
        material(0x29221c, 0.95),
        { x: 0.91, y: 1.36, z: 0.18 },
        { x: 0.22, y: 0.19, z: 0.21 }
    );

    return finishModel(root);
}

/* =========================================================
   UNDEAD PIKEMAN — OVERSIZED LAUNCHING ARM
   ========================================================= */

function buildUndeadPikemanModel(definition) {
    const root = createRoot(definition, 2.0);
    const body = group(root, "PIKEMAN_ANATOMY");

    const flesh = material(0x77776b, 0.95);
    const bone = material(0xb6aa91, 0.85);
    const cloth = material(0x343a37, 0.95);
    const metal = material(0x777a75, 0.45, 0.65);
    const dark = material(0x171817, 0.9);

    sphere(
        body, "HUNCHED_TORSO", flesh,
        { x: 0, y: 1.05, z: 0 },
        { x: 0.29, y: 0.48, z: 0.25 }
    );

    sphere(
        body, "HEAD", flesh,
        { x: -0.02, y: 1.63, z: 0.04 },
        { x: 0.19, y: 0.23, z: 0.18 }
    );

    sphere(
        body, "EYE_SOCKET",
        dark,
        { x: 0, y: 1.65, z: 0.19 },
        { x: 0.13, y: 0.06, z: 0.035 }
    );

    // Slender left arm.
    limb(
        body, "LEFT_ARM", flesh,
        { x: -0.24, y: 1.34, z: 0 },
        { x: -0.34, y: 0.86, z: 0.08 },
        0.055
    );

    // Enlarged right shoulder and launching arm.
    sphere(
        body, "OVERSIZED_RIGHT_SHOULDER", flesh,
        { x: 0.31, y: 1.28, z: -0.02 },
        { x: 0.26, y: 0.28, z: 0.25 }
    );

    capsuleBetween(
        body, "MASSIVE_LAUNCHING_ARM", flesh,
        { x: 0.36, y: 1.22, z: 0 },
        { x: 0.78, y: 0.60, z: 0.08 },
        0.19
    );

    sphere(
        body, "LAUNCHING_FIST", flesh,
        { x: 0.79, y: 0.56, z: 0.12 },
        { x: 0.23, y: 0.20, z: 0.20 }
    );

    // Spear gripped in the enlarged hand.
    const shaft = cylinder(
        body, "SPEAR_SHAFT", cloth,
        { x: 0.87, y: 1.18, z: 0.18 },
        0.025, 0.025, 1.75
    );

    shaft.rotation.z = -0.15;

    const spearhead = cone(
        body, "SPEARHEAD", metal,
        { x: 1.00, y: 2.08, z: 0.18 },
        0.075, 0.31
    );

    spearhead.rotation.z = -0.15;

    // Slender, uneven legs.
    [-1, 1].forEach(side => {
        const hip = {
            x: side * 0.15, y: 0.67, z: 0
        };

        const knee = {
            x: side * 0.19, y: 0.34, z: 0.03
        };

        const ankle = {
            x: side * 0.25, y: 0.10, z: 0.08
        };

        limb(body, "THIGH_" + side, flesh, hip, knee, 0.075);
        limb(body, "SHIN_" + side, bone, knee, ankle, 0.055);

        sphere(
            body, "FOOT_" + side, cloth,
            { x: ankle.x, y: 0.08, z: 0.13 },
            { x: 0.11, y: 0.08, z: 0.20 }
        );
    });

    // Tattered waist cloth.
    box(
        body, "TATTERED_TABARD", cloth,
        { x: 0, y: 0.75, z: 0.16 },
        { x: 0.48, y: 0.34, z: 0.08 }
    );

    return finishModel(root);
}

/* =========================================================
   WISP COLONY — HAUNTED LIGHTS
   ========================================================= */

function buildWispColonyModel(definition) {
    const root = createRoot(definition, 2.5);
    const colony = group(root, "WISP_COLONY");

    const blue = new THREE.MeshBasicMaterial({
        color: 0x55aaff
    });

    const paleBlue = new THREE.MeshBasicMaterial({
        color: 0x9bdcff
    });

    const red = new THREE.MeshBasicMaterial({
        color: 0xe64c54
    });

    const orange = new THREE.MeshBasicMaterial({
        color: 0xffa15a
    });

    const glowBlue = new THREE.MeshBasicMaterial({
        color: 0x397dbb,
        transparent: true,
        opacity: 0.12,
        depthWrite: false
    });

    const lights = [
        [-0.55, 0.85, 0.0, blue, 0.19],
        [-0.25, 1.45, 0.16, paleBlue, 0.15],
        [0.12, 1.92, -0.08, red, 0.17],
        [0.55, 1.36, 0.04, blue, 0.22],
        [0.32, 0.72, 0.18, orange, 0.16],
        [-0.15, 0.48, -0.12, red, 0.13],
        [0.02, 2.25, 0.05, paleBlue, 0.12],
        [-0.68, 1.55, -0.16, orange, 0.11],
        [0.72, 1.88, -0.12, red, 0.12],
        [0.0, 1.15, 0.32, blue, 0.20],
        [-0.38, 2.05, 0.1, red, 0.10],
        [0.48, 0.42, -0.08, paleBlue, 0.12]
    ];

    lights.forEach((entry, index) => {
        const [x, y, z, mat, radius] = entry;

        sphere(
            colony,
            "WISP_FLAME_" + index,
            mat,
            { x, y, z },
            {
                x: radius * 0.75,
                y: radius * 1.55,
                z: radius * 0.75
            },
            16
        );

        sphere(
            colony,
            "WISP_HALO_" + index,
            glowBlue,
            { x, y, z },
            {
                x: radius * 3.1,
                y: radius * 4.0,
                z: radius * 3.1
            },
            12
        );
    });

    // Loose, curling wisps between the lights.
    [
        [
            [-0.55, 0.85, 0],
            [-0.25, 1.12, 0.05],
            [-0.25, 1.45, 0.16]
        ],
        [
            [0.12, 1.92, -0.08],
            [0.40, 1.65, 0],
            [0.55, 1.36, 0.04]
        ],
        [
            [-0.15, 0.48, -0.12],
            [0.15, 0.55, 0],
            [0.32, 0.72, 0.18]
        ]
    ].forEach((points, index) => {
        const curve = new THREE.CatmullRomCurve3(
            points.map(p => new THREE.Vector3(...p))
        );

        mesh(
            colony,
            "WISP_TRAIL_" + index,
            new THREE.TubeGeometry(curve, 18, 0.018, 6, false),
            paleBlue
        );
    });

    return finishModel(root);
}

/* =========================================================
   WORM SWARM — FEEDING MASS
   ========================================================= */

function buildWormSwarmModel(definition) {
    const root = createRoot(definition, 1.35);
    const swarm = group(root, "WORM_MASS");

    const dark = material(0x211916, 0.95);
    const brown = material(0x503328, 0.92);
    const stripe = material(0x100e0d, 0.9);
    const wet = physicalMaterial(0x49332a, 0.2, 0.8);
    const remains = material(0x9a8a70, 0.95);

    // Irregular substrate of overlapping feeding bodies.
    const mounds = [
        [-0.55, 0.24, 0.0, 0.58],
        [0.05, 0.31, 0.12, 0.70],
        [0.62, 0.22, -0.05, 0.48],
        [-0.25, 0.48, -0.22, 0.42],
        [0.35, 0.52, -0.18, 0.38]
    ];

    mounds.forEach((p, index) => {
        sphere(
            swarm,
            "WORM_MOUND_" + index,
            index % 2 ? brown : dark,
            { x: p[0], y: p[1], z: p[2] },
            { x: p[3], y: 0.28, z: p[3] * 0.78 },
            18
        );
    });

    // Dense, striped, overlapping worm bodies.
    for (let i = 0; i < 42; i++) {
        const angle = i * 2.399;
        const radius = 0.12 + (i % 7) * 0.105;

        const x = Math.cos(angle) * radius;
        const z = Math.sin(angle) * radius * 0.72;
        const y = 0.18 + (i % 5) * 0.075;

        const length = 0.34 + (i % 4) * 0.075;
        const direction = angle * 0.7;

        const worm = capsuleBetween(
            swarm,
            "WORM_BODY_" + i,
            i % 3 === 0 ? wet : (i % 2 ? brown : dark),
            {
                x: x - Math.cos(direction) * length * 0.5,
                y,
                z: z - Math.sin(direction) * length * 0.5
            },
            {
                x: x + Math.cos(direction) * length * 0.5,
                y: y + 0.025,
                z: z + Math.sin(direction) * length * 0.5
            },
            0.045 + (i % 3) * 0.009,
            8
        );

        worm.rotation.z = Math.sin(angle) * 0.12;

        if (i % 3 === 0) {
            sphere(
                swarm,
                "WORM_STRIPE_" + i,
                stripe,
                { x, y: y + 0.035, z },
                { x: 0.045, y: 0.018, z: 0.045 },
                8
            );
        }
    }

    // Remains being consumed within the mass.
    sphere(
        swarm, "REMAINS_BONE",
        remains,
        { x: -0.12, y: 0.57, z: 0.04 },
        { x: 0.28, y: 0.10, z: 0.11 }
    );

    capsuleBetween(
        swarm, "EXPOSED_BONE",
        remains,
        { x: 0.15, y: 0.48, z: 0.06 },
        { x: 0.49, y: 0.50, z: 0.09 },
        0.035
    );

    // Small worm clusters crawling over nearby surfaces.
    for (let i = 0; i < 10; i++) {
        const x = -0.85 + i * 0.19;

        capsuleBetween(
            swarm,
            "OUTER_CRAWLER_" + i,
            i % 2 ? brown : dark,
            { x, y: 0.07, z: 0.35 },
            { x: x + 0.12, y: 0.16 + (i % 3) * 0.04, z: 0.50 },
            0.035
        );
    }

    return finishModel(root);
}

/* =========================================================
   TSUCHIGUMO — ARMORED SPIDER
   ========================================================= */

function buildTsuchigumoModel(definition) {
    const root = createRoot(definition, 2.0);
    const spider = group(root, "TSUCHIGUMO_BODY");

    const chitin = material(0x34352f, 0.82, 0.12);
    const earth = material(0x625746, 0.92);
    const edge = material(0x8a806c, 0.75, 0.1);
    const claw = material(0x302d28, 0.45, 0.25);
    const eye = material(0xb29a51, 0.25, 0, {
        emissive: 0x44310a,
        emissiveIntensity: 0.5
    });

    sphere(
        spider, "ABDOMEN", chitin,
        { x: 0, y: 1.03, z: -0.28 },
        { x: 0.57, y: 0.52, z: 0.70 },
        28
    );

    sphere(
        spider, "CEPHALOTHORAX", chitin,
        { x: 0, y: 1.08, z: 0.35 },
        { x: 0.48, y: 0.34, z: 0.46 },
        24
    );

    // Earthen armor plates taken from dead warriors.
    [
        [-0.32, 1.35, -0.38],
        [0.32, 1.35, -0.38],
        [-0.38, 1.14, -0.05],
        [0.38, 1.14, -0.05],
        [-0.22, 1.42, 0.22],
        [0.22, 1.42, 0.22]
    ].forEach((p, index) => {
        const plate = sphere(
            spider,
            "EARTHEN_ARMOR_PLATE_" + index,
            index % 2 ? earth : edge,
            { x: p[0], y: p[1], z: p[2] },
            { x: 0.24, y: 0.10, z: 0.30 },
            16
        );

        plate.rotation.z = p[0] * 0.4;
    });

    eyes(
        spider, eye, claw,
        [
            { x: -0.14, y: 1.18, z: 0.74 },
            { x: 0.14, y: 1.18, z: 0.74 },
            { x: -0.25, y: 1.13, z: 0.68 },
            { x: 0.25, y: 1.13, z: 0.68 }
        ],
        0.045
    );

    // Eight long armored legs.
    for (let i = 0; i < 8; i++) {
        const side = i < 4 ? -1 : 1;
        const index = i % 4;
        const forward = 0.46 - index * 0.30;

        const hip = {
            x: side * 0.36,
            y: 1.02,
            z: forward
        };

        const knee = {
            x: side * (0.85 + index * 0.05),
            y: 0.88 + (index % 2) * 0.12,
            z: forward + (index - 1.5) * 0.30
        };

        const foot = {
            x: side * (1.12 + index * 0.07),
            y: 0.12,
            z: forward + (index - 1.5) * 0.48
        };

        capsuleBetween(
            spider, "LEG_UPPER_" + i,
            chitin, hip, knee, 0.105
        );

        sphere(
            spider, "LEG_KNEE_" + i,
            earth, knee,
            { x: 0.14, y: 0.13, z: 0.14 }
        );

        capsuleBetween(
            spider, "LEG_LOWER_" + i,
            chitin, knee, foot, 0.075
        );

        capsuleBetween(
            spider, "LEG_CLAW_" + i,
            claw, foot,
            {
                x: foot.x + side * 0.08,
                y: 0.03,
                z: foot.z + 0.11
            },
            0.035
        );
    }

    // Filed-down horn stumps.
    [-1, 1].forEach(side => {
        const stump = cone(
            spider, "FILED_HORN_" + side,
            earth,
            { x: side * 0.24, y: 1.48, z: 0.42 },
            0.09, 0.18
        );

        stump.rotation.z = side * 0.35;
    });

    return finishModel(root);
}

/* =========================================================
   TRACKER — FALLEN MOUNTAIN HUNTER
   ========================================================= */

function buildTrackerModel(definition) {
    const root = createRoot(definition, 1.9);
    const body = group(root, "TRACKER_ANATOMY");

    const skin = material(0x77746b, 0.9);
    const cloth = material(0x4c514b, 0.95);
    const leather = material(0x392b20, 0.9);
    const hair = material(0xb4b0a5, 0.95);
    const wood = material(0x55402c, 0.8);
    const metal = material(0x777d7a, 0.5, 0.55);

    sphere(
        body, "TORSO", cloth,
        { x: 0, y: 1.08, z: 0 },
        { x: 0.29, y: 0.42, z: 0.22 }
    );

    sphere(
        body, "HEAD", skin,
        { x: 0, y: 1.62, z: 0.02 },
        { x: 0.18, y: 0.23, z: 0.17 }
    );

    sphere(
        body, "HAIR_CAP", hair,
        { x: 0, y: 1.79, z: -0.01 },
        { x: 0.20, y: 0.12, z: 0.19 }
    );

    // Long ashen hair.
    for (let i = 0; i < 9; i++) {
        const x = (i - 4) * 0.043;

        capsuleBetween(
            body,
            "LONG_HAIR_" + i,
            hair,
            { x, y: 1.72, z: -0.12 },
            {
                x: x + Math.sin(i) * 0.05,
                y: 0.72 + (i % 3) * 0.08,
                z: -0.16 - (i % 2) * 0.04
            },
            0.022
        );
    }

    [-1, 1].forEach(side => {
        const shoulder = {
            x: side * 0.28, y: 1.34, z: 0
        };

        const elbow = {
            x: side * 0.42, y: 1.05, z: 0.06
        };

        const wrist = {
            x: side * 0.39, y: 0.82, z: 0.14
        };

        limb(body, "ARM_" + side, cloth,
            shoulder, elbow, 0.065);

        limb(body, "FOREARM_" + side, leather,
            elbow, wrist, 0.05);

        sphere(
            body, "HAND_" + side, skin,
            wrist,
            { x: 0.055, y: 0.07, z: 0.05 }
        );

        const hip = {
            x: side * 0.14, y: 0.69, z: 0
        };

        const knee = {
            x: side * 0.17, y: 0.36, z: 0.02
        };

        const ankle = {
            x: side * 0.18, y: 0.10, z: 0.06
        };

        limb(body, "LEG_" + side, cloth,
            hip, knee, 0.09);

        limb(body, "LOWER_LEG_" + side, leather,
            knee, ankle, 0.065);
    });

    // Mountain hunter's layered clothing.
    box(
        body, "SHOULDER_WRAP", leather,
        { x: 0, y: 1.36, z: 0.12 },
        { x: 0.65, y: 0.17, z: 0.18 }
    );

    box(
        body, "WAIST_SASH", leather,
        { x: 0, y: 0.82, z: 0.04 },
        { x: 0.55, y: 0.12, z: 0.34 }
    );

    // Bow carried at the side.
    const bowCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.54, 1.55, -0.05),
        new THREE.Vector3(-0.70, 1.25, -0.05),
        new THREE.Vector3(-0.54, 0.91, -0.05)
    ]);

    mesh(
        body, "HUNTER_BOW",
        new THREE.TubeGeometry(bowCurve, 24, 0.025, 8, false),
        wood
    );

    capsuleBetween(
        body, "BOW_STRING",
        material(0xb9b1a0, 0.8),
        { x: -0.54, y: 1.55, z: -0.05 },
        { x: -0.54, y: 0.91, z: -0.05 },
        0.006
    );

    // Quiver and arrows.
    cylinder(
        body, "QUIVER", leather,
        { x: 0.28, y: 1.42, z: -0.18 },
        0.09, 0.12, 0.55
    );

    for (let i = 0; i < 5; i++) {
        const x = 0.22 + i * 0.035;

        capsuleBetween(
            body, "QUIVER_ARROW_" + i,
            wood,
            { x, y: 1.55, z: -0.18 },
            { x, y: 1.96 - (i % 2) * 0.08, z: -0.18 },
            0.012
        );

        cone(
            body, "ARROWHEAD_" + i,
            metal,
            { x, y: 1.97 - (i % 2) * 0.08, z: -0.18 },
            0.025, 0.08
        );
    }

    return finishModel(root);
}

/* =========================================================
   JORŌGUMO — WOMAN AND SPIDER
   ========================================================= */

function buildJorogumoModel(definition) {
    const root = createRoot(definition, 2.5);
    const body = group(root, "JOROGUMO_ANATOMY");

    const skin = physicalMaterial(0xe0c7b8, 0.34, 0.25);
    const kimono = material(0x552b3c, 0.75);
    const trim = material(0xc6a36b, 0.6, 0.1);
    const spider = material(0x171719, 0.58, 0.15);
    const leg = material(0x242326, 0.45, 0.2);
    const hair = material(0x171519, 0.45);
    const venom = material(0x9dbb54, 0.25, 0, {
        emissive: 0x334411,
        emissiveIntensity: 0.3
    });

    // Elegant human upper body.
    sphere(
        body, "KIMONO_BODY", kimono,
        { x: 0, y: 1.18, z: 0.08 },
        { x: 0.36, y: 0.62, z: 0.27 }
    );

    sphere(
        body, "SHOULDERS", kimono,
        { x: 0, y: 1.62, z: 0.04 },
        { x: 0.42, y: 0.22, z: 0.23 }
    );

    sphere(
        body, "NECK", skin,
        { x: 0, y: 1.79, z: 0.05 },
        { x: 0.11, y: 0.15, z: 0.11 }
    );

    sphere(
        body, "FACE", skin,
        { x: 0, y: 2.02, z: 0.06 },
        { x: 0.20, y: 0.25, z: 0.17 }
    );

    sphere(
        body, "HAIR", hair,
        { x: 0, y: 2.17, z: -0.015 },
        { x: 0.24, y: 0.19, z: 0.21 }
    );

    [-1, 1].forEach(side => {
        capsuleBetween(
            body, "HAIR_FALL_" + side,
            hair,
            { x: side * 0.18, y: 2.15, z: -0.02 },
            { x: side * 0.24, y: 1.50, z: -0.08 },
            0.045
        );

        const shoulder = {
            x: side * 0.35, y: 1.58, z: 0.02
        };

        const elbow = {
            x: side * 0.48, y: 1.32, z: 0.08
        };

        const hand = {
            x: side * 0.42, y: 1.13, z: 0.20
        };

        limb(body, "SLEEVE_" + side, kimono,
            shoulder, elbow, 0.10);

        limb(body, "ARM_" + side, skin,
            elbow, hand, 0.045);

        // Long nails and venom drops.
        for (let i = 0; i < 3; i++) {
            capsuleBetween(
                body, "VENOM_NAIL_" + side + "_" + i,
                trim,
                {
                    x: hand.x + (i - 1) * 0.035,
                    y: hand.y,
                    z: hand.z
                },
                {
                    x: hand.x + (i - 1) * 0.04,
                    y: hand.y - 0.10,
                    z: hand.z + 0.025
                },
                0.009
            );
        }

        sphere(
            body, "VENOM_DROP_" + side,
            venom,
            { x: hand.x, y: hand.y - 0.14, z: hand.z + 0.03 },
            { x: 0.018, y: 0.035, z: 0.018 },
            10
        );
    });

    // Kimono trim and sash.
    box(
        body, "KIMONO_SASH", trim,
        { x: 0, y: 1.04, z: 0.30 },
        { x: 0.56, y: 0.13, z: 0.035 }
    );

    box(
        body, "KIMONO_FRONT_PANEL", trim,
        { x: 0, y: 1.36, z: 0.30 },
        { x: 0.08, y: 0.61, z: 0.025 }
    );

    // Monstrous spider abdomen emerging beneath the kimono.
    sphere(
        body, "SPIDER_ABDOMEN", spider,
        { x: 0, y: 0.83, z: -0.38 },
        { x: 0.63, y: 0.52, z: 0.75 },
        28
    );

    sphere(
        body, "SPIDER_CEPHALOTHORAX", spider,
        { x: 0, y: 0.80, z: 0.25 },
        { x: 0.40, y: 0.30, z: 0.42 },
        24
    );

    // Eight enormous legs spread toward room edges.
    // Their low resting position gives the model its stationary silhouette.
    for (let i = 0; i < 8; i++) {
        const side = i < 4 ? -1 : 1;
        const index = i % 4;

        const hip = {
            x: side * 0.30,
            y: 0.88,
            z: 0.18 - index * 0.27
        };

        const knee = {
            x: side * (0.95 + index * 0.15),
            y: 0.58,
            z: hip.z + (index - 1.5) * 0.22
        };

        const tip = {
            x: side * (1.65 + index * 0.16),
            y: 0.10,
            z: hip.z + (index - 1.5) * 0.38
        };

        capsuleBetween(
            body, "SPIDER_LEG_UPPER_" + i,
            spider, hip, knee, 0.12
        );

        sphere(
            body, "SPIDER_LEG_JOINT_" + i,
            leg, knee,
            { x: 0.16, y: 0.14, z: 0.16 }
        );

        capsuleBetween(
            body, "SPIDER_LEG_LOWER_" + i,
            leg, knee, tip, 0.075
        );

        capsuleBetween(
            body, "SPIDER_LEG_TIP_" + i,
            spider, tip,
            {
                x: tip.x + side * 0.08,
                y: 0.04,
                z: tip.z + 0.12
            },
            0.035
        );
    }

    // Fan held in one hand.
    const fan = group(
        body, "ELEGANT_FAN",
        { x: 0.43, y: 1.34, z: 0.24 }
    );

    const fanShape = new THREE.Shape();
    fanShape.moveTo(0, 0);
    fanShape.quadraticCurveTo(0.32, 0.15, 0.45, 0.47);
    fanShape.lineTo(-0.08, 0.43);
    fanShape.quadraticCurveTo(-0.22, 0.17, 0, 0);

    mesh(
        fan, "FAN_CANOPY",
        new THREE.ShapeGeometry(fanShape),
        material(0xd6c49d, 0.7)
    );

    for (let i = 0; i < 5; i++) {
        capsuleBetween(
            fan, "FAN_RIB_" + i,
            trim,
            { x: 0, y: 0, z: 0.01 },
            {
                x: -0.08 + i * 0.105,
                y: 0.38 + Math.sin(i * 0.6) * 0.07,
                z: 0.01
            },
            0.009
        );
    }

    return finishModel(root);
}

/* =========================================================
   TENGU — FEATHERED MOUNTAIN MAN
   ========================================================= */

function buildTenguModel(definition) {
    const root = createRoot(definition, 2.15);
    const body = group(root, "TENGU_ANATOMY");

    const red = material(0x9f3029, 0.72);
    const feather = material(0x25272a, 0.82);
    const white = material(0xd6d2c7, 0.88);
    const cloth = material(0x292b2c, 0.9);
    const redCloth = material(0x8d2724, 0.75);
    const black = material(0x090a0b, 0.55);
    const wood = material(0x65533b, 0.8);

    sphere(
        body, "LEAN_TORSO", red,
        { x: 0, y: 1.23, z: 0 },
        { x: 0.30, y: 0.47, z: 0.23 }
    );

    sphere(
        body, "HEAD", red,
        { x: 0, y: 1.85, z: 0.03 },
        { x: 0.22, y: 0.27, z: 0.20 }
    );

    // Long protruding nose.
    capsuleBetween(
        body, "LONG_NOSE", red,
        { x: 0, y: 1.88, z: 0.17 },
        { x: 0, y: 1.83, z: 0.58 },
        0.055
    );

    sphere(
        body, "NOSE_TIP", red,
        { x: 0, y: 1.83, z: 0.58 },
        { x: 0.06, y: 0.055, z: 0.06 }
    );

    eyes(
        body,
        material(0x080808, 0.3),
        black,
        [
            { x: -0.10, y: 1.93, z: 0.18 },
            { x: 0.10, y: 1.93, z: 0.18 }
        ],
        0.032
    );

    // White hair.
    sphere(
        body, "WHITE_HAIR", white,
        { x: 0, y: 2.06, z: -0.03 },
        { x: 0.23, y: 0.15, z: 0.20 }
    );

    for (let i = 0; i < 7; i++) {
        const x = (i - 3) * 0.055;

        capsuleBetween(
            body, "HAIR_STRAND_" + i,
            white,
            { x, y: 2.04, z: -0.12 },
            { x: x * 1.15, y: 1.60 - (i % 3) * 0.07, z: -0.16 },
            0.025
        );
    }

    // Feathered shoulders and back.
    for (let i = 0; i < 10; i++) {
        const side = i < 5 ? -1 : 1;
        const index = i % 5;

        const featherMesh = cone(
            body,
            "SHOULDER_FEATHER_" + i,
            feather,
            {
                x: side * (0.28 + index * 0.045),
                y: 1.48 - index * 0.07,
                z: -0.08
            },
            0.075,
            0.36
        );

        featherMesh.rotation.z = side * 0.65;
    }

    // Arms and hands.
    [-1, 1].forEach(side => {
        const shoulder = {
            x: side * 0.30, y: 1.46, z: 0
        };

        const elbow = {
            x: side * 0.43, y: 1.12, z: 0.05
        };

        const wrist = {
            x: side * 0.38, y: 0.88, z: 0.14
        };

        limb(body, "ARM_" + side, red,
            shoulder, elbow, 0.075);

        limb(body, "FOREARM_" + side, red,
            elbow, wrist, 0.06);

        sphere(
            body, "HAND_" + side, red,
            wrist,
            { x: 0.07, y: 0.08, z: 0.06 }
        );

        const hip = {
            x: side * 0.15, y: 0.76, z: 0
        };

        const knee = {
            x: side * 0.17, y: 0.40, z: 0.02
        };

        const ankle = {
            x: side * 0.19, y: 0.12, z: 0.04
        };

        limb(body, "LEG_" + side, redCloth,
            hip, knee, 0.085);

        limb(body, "SHIN_" + side, red,
            knee, ankle, 0.06);
    });

    // Large flared samurai trousers.
    sphere(
        body, "LEFT_FLARED_TROUSER", cloth,
        { x: -0.25, y: 0.58, z: 0 },
        { x: 0.28, y: 0.33, z: 0.25 }
    );

    sphere(
        body, "RIGHT_FLARED_TROUSER", cloth,
        { x: 0.25, y: 0.58, z: 0 },
        { x: 0.28, y: 0.33, z: 0.25 }
    );

    // Spruce leaf carried in one hand.
    const leaf = cone(
        body, "SPRUCE_LEAF", material(0x52694b, 0.9),
        { x: -0.47, y: 1.05, z: 0.20 },
        0.10, 0.42
    );

    leaf.rotation.z = Math.PI / 2;

    // Lotus fan in the opposite hand.
    const fan = group(
        body, "LOTUS_FAN",
        { x: 0.43, y: 1.16, z: 0.20 }
    );

    const fanMat = material(0x9d9b82, 0.72);

    for (let i = 0; i < 7; i++) {
        const angle = -Math.PI * 0.8 + i * Math.PI * 0.22;

        capsuleBetween(
            fan, "FAN_RIB_" + i,
            wood,
            { x: 0, y: 0, z: 0 },
            {
                x: Math.cos(angle) * 0.38,
                y: Math.sin(angle) * 0.38 + 0.18,
                z: 0
            },
            0.012
        );

        sphere(
            fan, "FAN_LOTUS_PETAL_" + i,
            fanMat,
            {
                x: Math.cos(angle) * 0.27,
                y: Math.sin(angle) * 0.28 + 0.18,
                z: 0
            },
            { x: 0.10, y: 0.16, z: 0.018 },
            12
        );
    }

    // Black mask tied to trousers.
    const mask = sphere(
        body, "HANGING_BLACK_MASK",
        black,
        { x: 0.30, y: 0.83, z: 0.24 },
        { x: 0.12, y: 0.15, z: 0.045 }
    );

    mask.rotation.z = -0.3;

    return finishModel(root);
}

/* =========================================================
   EMPEROR'S ARMORY — LIVING TORTOISE CHEST
   ========================================================= */

function buildEmperorsArmoryModel(definition) {
    const root = createRoot(definition, 1.55);
    const chest = group(root, "LIVING_TORTOISE_CHEST");

    const brass = material(0x9c7939, 0.34, 0.72);
    const darkBrass = material(0x594322, 0.42, 0.72);
    const shell = material(0x403b2b, 0.48, 0.3);
    const crack = material(0x090909, 0.85);
    const eye = material(0xd9bd62, 0.22, 0.1, {
        emissive: 0x5e4310,
        emissiveIntensity: 0.45
    });

    // Large living shell and brass chest body.
    sphere(
        chest, "TORTOISE_SHELL", shell,
        { x: 0, y: 0.83, z: 0 },
        { x: 0.82, y: 0.60, z: 0.72 },
        32
    );

    box(
        chest, "BRASS_CHEST_BODY", brass,
        { x: 0, y: 0.66, z: 0.10 },
        { x: 1.25, y: 0.75, z: 1.02 }
    );

    // Heavy lid.
    box(
        chest, "BRASS_CHEST_LID", darkBrass,
        { x: 0, y: 1.09, z: 0.08 },
        { x: 1.34, y: 0.22, z: 1.08 }
    );

    // Nearly impenetrable front plate.
    box(
        chest, "FRONT_BRASS_PLATE", brass,
        { x: 0, y: 0.72, z: 0.63 },
        { x: 1.13, y: 0.60, z: 0.10 }
    );

    // The visible crack.
    const crackShape = new THREE.Shape();

    crackShape.moveTo(-0.04, 0.32);
    crackShape.lineTo(0.03, 0.12);
    crackShape.lineTo(-0.025, -0.02);
    crackShape.lineTo(0.04, -0.18);
    crackShape.lineTo(-0.02, -0.32);
    crackShape.lineTo(0.015, -0.08);
    crackShape.lineTo(-0.035, 0.06);
    crackShape.lineTo(0.015, 0.22);
    crackShape.closePath();

    mesh(
        chest, "SHELL_CRACK",
        new THREE.ShapeGeometry(crackShape),
        crack
    ).position.set(0, 0.75, 0.69);

    // Brass rivets and ornamental bands.
    for (let i = 0; i < 6; i++) {
        const x = -0.48 + i * 0.19;

        sphere(
            chest, "FRONT_RIVET_" + i,
            darkBrass,
            { x, y: 0.95, z: 0.70 },
            { x: 0.035, y: 0.035, z: 0.025 },
            10
        );
    }

    box(
        chest, "LOWER_ORNAMENT_BAND", darkBrass,
        { x: 0, y: 0.38, z: 0.64 },
        { x: 1.20, y: 0.08, z: 0.08 }
    );

    // Tortoise head protruding from one end.
    sphere(
        chest, "TORTOISE_HEAD", shell,
        { x: 0, y: 0.76, z: 0.80 },
        { x: 0.25, y: 0.20, z: 0.30 }
    );

    eyes(
        chest, eye, crack,
        [
            { x: -0.12, y: 0.83, z: 1.00 },
            { x: 0.12, y: 0.83, z: 1.00 }
        ],
        0.035
    );

    // Four short tortoise legs.
    [
        [-0.54, 0.32, 0.42],
        [0.54, 0.32, 0.42],
        [-0.54, 0.32, -0.42],
        [0.54, 0.32, -0.42]
    ].forEach((p, index) => {
        sphere(
            chest, "TORTOISE_LEG_" + index,
            shell,
            { x: p[0], y: p[1], z: p[2] },
            { x: 0.22, y: 0.18, z: 0.24 }
        );
    });

    // Decorative floating weapons: visual components of the Armory.
    const weapons = group(chest, "FLOATING_WEAPON_MENAGERIE");

    for (let i = 0; i < 7; i++) {
        const angle = i * (Math.PI * 2 / 7);
        const x = Math.cos(angle) * 1.05;
        const y = 1.25 + (i % 3) * 0.20;
        const z = Math.sin(angle) * 0.75;

        const sword = group(
            weapons,
            "FLOATING_WEAPON_" + i,
            { x, y, z }
        );

        const blade = box(
            sword, "SWORD_BLADE",
            material(0xb9c0c2, 0.28, 0.82),
            { x: 0, y: 0.25, z: 0 },
            { x: 0.055, y: 0.58, z: 0.025 }
        );

        blade.rotation.z = (i - 3) * 0.12;

        box(
            sword, "SWORD_GUARD",
            darkBrass,
            { x: 0, y: -0.04, z: 0 },
            { x: 0.22, y: 0.045, z: 0.06 }
        );

        cylinder(
            sword, "SWORD_GRIP",
            material(0x493326, 0.85),
            { x: 0, y: -0.17, z: 0 },
            0.025, 0.025, 0.23
        );
    }

    // Shield and additional weapon shapes.
    const shield = sphere(
        weapons, "FLOATING_SHIELD",
        brass,
        { x: -1.18, y: 0.92, z: 0.15 },
        { x: 0.18, y: 0.30, z: 0.07 }
    );

    shield.rotation.z = 0.25;

    cylinder(
        weapons, "FLOATING_SPEAR",
        darkBrass,
        { x: 1.22, y: 1.0, z: -0.18 },
        0.025, 0.025, 1.1
    );

    return finishModel(root);
}

/* =========================================================
   NURIKABE — STONE AND FLESH DOOR
   ========================================================= */

function buildNurikabeModel(definition) {
    const root = createRoot(definition, 2.4);
    const wall = group(root, "NURIKABE_STRUCTURE");

    const stone = material(0x555750, 0.95);
    const stoneLight = material(0x77796e, 0.92);
    const flesh = physicalMaterial(0x786b63, 0.5, 0.2);
    const mouth = material(0x211615, 0.95);
    const teeth = material(0xd4c8a9, 0.65);
    const green = material(0x79bd51, 0.22, 0, {
        emissive: 0x315d18,
        emissiveIntensity: 0.9
    });

    box(
        wall, "STONE_DOOR_BODY", stone,
        { x: 0, y: 1.18, z: 0 },
        { x: 1.65, y: 2.35, z: 0.42 }
    );

    // Irregular masonry blocks.
    [
        [-0.57, 0.36, 0.22],
        [0.54, 0.42, 0.22],
        [-0.55, 1.12, 0.22],
        [0.58, 1.15, 0.22],
        [-0.45, 1.88, 0.22],
        [0.47, 1.90, 0.22]
    ].forEach((p, index) => {
        box(
            wall, "STONE_BLOCK_" + index,
            index % 2 ? stoneLight : stone,
            { x: p[0], y: p[1], z: p[2] },
            { x: 0.48, y: 0.46, z: 0.09 }
        );
    });

    // Flesh seam surrounding the embedded face.
    sphere(
        wall, "FLESH_FACE",
        flesh,
        { x: 0, y: 1.60, z: 0.28 },
        { x: 0.62, y: 0.66, z: 0.14 }
    );

    // Seven eyes arranged as a constellation.
    const eyePositions = [
        [-0.34, 1.96, 0.405],
        [-0.12, 2.12, 0.405],
        [0.15, 2.04, 0.405],
        [0.36, 1.87, 0.405],
        [-0.25, 1.70, 0.405],
        [0.04, 1.75, 0.405],
        [0.29, 1.58, 0.405]
    ];

    eyePositions.forEach((p, index) => {
        sphere(
            wall, "EYE_SOCKET_" + index,
            mouth,
            { x: p[0], y: p[1], z: p[2] - 0.025 },
            { x: 0.095, y: 0.09, z: 0.035 },
            12
        );

        sphere(
            wall, "GREEN_EYE_" + index,
            green,
            { x: p[0], y: p[1], z: p[2] + 0.015 },
            { x: 0.055, y: 0.055, z: 0.025 },
            12
        );

        sphere(
            wall, "EYE_PUPIL_" + index,
            mouth,
            { x: p[0], y: p[1], z: p[2] + 0.04 },
            { x: 0.015, y: 0.032, z: 0.012 },
            8
        );
    });

    // Large sideways mouth.
    sphere(
        wall, "SIDEWAYS_MOUTH",
        mouth,
        { x: 0, y: 0.98, z: 0.42 },
        { x: 0.55, y: 0.16, z: 0.045 },
        24
    );

    // Rows of small sharp teeth.
    for (let i = 0; i < 11; i++) {
        const x = -0.43 + i * 0.086;

        const upper = cone(
            wall, "UPPER_TOOTH_" + i,
            teeth,
            { x, y: 1.08, z: 0.47 },
            0.025, 0.095, 8
        );

        upper.rotation.x = Math.PI;

        cone(
            wall, "LOWER_TOOTH_" + i,
            teeth,
            { x, y: 0.88, z: 0.47 },
            0.025, 0.095, 8
        );
    }

    return finishModel(root);
}

/* =========================================================
   YAMAUBA — OLD MOUNTAIN HAG
   ========================================================= */

function buildYamaubaModel(definition) {
    const root = createRoot(definition, 1.75);
    const body = group(root, "YAMAUBA_ANATOMY");

    const skin = material(0x8c8275, 0.95);
    const robe = material(0x4b473e, 0.95);
    const robeLight = material(0x6c6251, 0.9);
    const hair = material(0xd0cfc4, 0.92);
    const wood = material(0x493728, 0.95);
    const iron = material(0x77756a, 0.7, 0.45);
    const pipe = material(0x28231e, 0.7);
    const ember = material(0xc66b32, 0.3, 0, {
        emissive: 0x9b3410,
        emissiveIntensity: 0.8
    });

    // Seated, hunched posture.
    sphere(
        body, "HUNCHED_BACK",
        robe,
        { x: 0, y: 0.98, z: -0.10 },
        { x: 0.38, y: 0.54, z: 0.31 }
    );

    sphere(
        body, "CHEST",
        robeLight,
        { x: 0, y: 1.16, z: 0.10 },
        { x: 0.31, y: 0.37, z: 0.24 }
    );

    sphere(
        body, "OLD_FACE",
        skin,
        { x: 0, y: 1.55, z: 0.10 },
        { x: 0.20, y: 0.23, z: 0.17 }
    );

    // Deep-set eyes.
    eyes(
        body,
        material(0xb0a18b, 0.45),
        material(0x1a1714, 0.7),
        [
            { x: -0.09, y: 1.58, z: 0.245 },
            { x: 0.09, y: 1.58, z: 0.245 }
        ],
        0.025
    );

    // Long white hair falling around her.
    sphere(
        body, "HAIR_CROWN",
        hair,
        { x: 0, y: 1.72, z: 0.01 },
        { x: 0.23, y: 0.16, z: 0.20 }
    );

    for (let i = 0; i < 13; i++) {
        const side = i < 7 ? -1 : 1;
        const index = i % 7;

        capsuleBetween(
            body, "WHITE_HAIR_LOCK_" + i,
            hair,
            {
                x: side * (0.10 + index * 0.018),
                y: 1.68,
                z: -0.02
            },
            {
                x: side * (0.22 + index * 0.025),
                y: 0.44 + (index % 3) * 0.08,
                z: -0.10 - (index % 2) * 0.06
            },
            0.025
        );
    }

    // Folded legs beneath the robe.
    sphere(
        body, "LEFT_KNEE",
        robe,
        { x: -0.28, y: 0.48, z: 0.18 },
        { x: 0.27, y: 0.19, z: 0.27 }
    );

    sphere(
        body, "RIGHT_KNEE",
        robe,
        { x: 0.28, y: 0.48, z: 0.18 },
        { x: 0.27, y: 0.19, z: 0.27 }
    );

    // Arms resting toward the spear and pipe.
    limb(
        body, "LEFT_SLEEVE",
        robe,
        { x: -0.25, y: 1.31, z: 0.05 },
        { x: -0.39, y: 0.93, z: 0.32 },
        0.12
    );

    limb(
        body, "RIGHT_SLEEVE",
        robe,
        { x: 0.25, y: 1.31, z: 0.05 },
        { x: 0.40, y: 0.94, z: 0.28 },
        0.12
    );

    sphere(
        body, "LEFT_HAND",
        skin,
        { x: -0.39, y: 0.91, z: 0.34 },
        { x: 0.07, y: 0.06, z: 0.07 }
    );

    sphere(
        body, "RIGHT_HAND",
        skin,
        { x: 0.40, y: 0.93, z: 0.30 },
        { x: 0.07, y: 0.06, z: 0.07 }
    );

    // Crooked spear being sharpened.
    const spear = cylinder(
        body, "CROOKED_SPEAR_SHAFT",
        wood,
        { x: -0.60, y: 0.78, z: 0.28 },
        0.025, 0.035, 1.20
    );

    spear.rotation.z = 0.18;

    const spearhead = cone(
        body, "OLD_SPEARHEAD",
        iron,
        { x: -0.70, y: 1.39, z: 0.28 },
        0.06, 0.22
    );

    spearhead.rotation.z = 0.18;

    // Smoking pipe.
    cylinder(
        body, "PIPE_STEM",
        pipe,
        { x: 0.47, y: 1.04, z: 0.42 },
        0.012, 0.012, 0.31
    ).rotation.z = Math.PI / 2;

    sphere(
        body, "PIPE_BOWL",
        pipe,
        { x: 0.62, y: 1.08, z: 0.42 },
        { x: 0.065, y: 0.07, z: 0.06 }
    );

    sphere(
        body, "PIPE_EMBER",
        ember,
        { x: 0.62, y: 1.13, z: 0.43 },
        { x: 0.025, y: 0.018, z: 0.025 }
    );

    // Dried fish hanging from a nearby support.
    const fishRack = group(
        body, "DRIED_FISH_RACK",
        { x: 0.82, y: 1.18, z: -0.12 }
    );

    capsuleBetween(
        fishRack, "FISH_RACK_POLE",
        wood,
        { x: -0.20, y: 0.18, z: 0 },
        { x: 0.20, y: 0.18, z: 0 },
        0.025
    );

    for (let i = 0; i < 3; i++) {
        const x = -0.12 + i * 0.12;

        capsuleBetween(
            fishRack, "DRIED_FISH_" + i,
            material(0x9b8661, 0.95),
            { x, y: 0.14, z: 0 },
            { x: x + 0.02, y: -0.20, z: 0.02 },
            0.035
        );

        cone(
            fishRack, "FISH_TAIL_" + i,
            material(0x75654b, 0.95),
            { x: x + 0.02, y: -0.22, z: 0.02 },
            0.045, 0.12
        );
    }

    // Herbs hanging beside the fish.
    for (let i = 0; i < 5; i++) {
        capsuleBetween(
            fishRack, "HANGING_HERB_" + i,
            material(0x526143, 0.95),
            {
                x: 0.24 + i * 0.035,
                y: 0.13,
                z: 0.01
            },
            {
                x: 0.22 + i * 0.04,
                y: -0.25 - (i % 2) * 0.06,
                z: 0.01
            },
            0.018
        );
    }

    return finishModel(root);
}

/* =========================================================
   MODEL BUILDER REGISTRATION
   ========================================================= */

MODEL_BUILDERS.set("kappa", buildKappaModel);
MODEL_BUILDERS.set("yurei", buildYureiModel);
MODEL_BUILDERS.set("oni", buildOniModel);
MODEL_BUILDERS.set("undead_pikeman", buildUndeadPikemanModel);
MODEL_BUILDERS.set("wisp_colony", buildWispColonyModel);
MODEL_BUILDERS.set("worm_swarm", buildWormSwarmModel);
MODEL_BUILDERS.set("tsuchigumo", buildTsuchigumoModel);
MODEL_BUILDERS.set("tracker", buildTrackerModel);
MODEL_BUILDERS.set("jorogumo", buildJorogumoModel);
MODEL_BUILDERS.set("tengu", buildTenguModel);
MODEL_BUILDERS.set("emperors_armory", buildEmperorsArmoryModel);
MODEL_BUILDERS.set("nurikabe", buildNurikabeModel);
MODEL_BUILDERS.set("yamauba", buildYamaubaModel);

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
    return Object.freeze([...MODEL_BUILDERS.keys()]);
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

    if (model.userData.modelReady !== true) {
        throw new Error(
            `[XANADU] Model builder returned an unfinished model: ${id}`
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
    return Object.freeze([...MODEL_CACHE.keys()]);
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
                child.material.forEach(mat => materials.add(mat));
            } else {
                materials.add(child.material);
            }
        }
    });

    geometries.forEach(geometry => geometry.dispose());
    materials.forEach(mat => mat.dispose());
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
        ready: MODEL_BUILDERS.size === roster.length,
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
