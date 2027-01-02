
"use strict";

import * as THREE from
    "https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js";

const ARCHITECTURE_VERSION = "1.2.0";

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

    // Lightweight procedural urban material library; no remote texture dependency.
    function createUrbanTexture(kind, baseColor) {
        const size = 128, data = new Uint8Array(size * size * 4);
        const base = [(baseColor >> 16) & 255, (baseColor >> 8) & 255, baseColor & 255];
        let seed = kind.split("").reduce((value, char) => (value * 31 + char.charCodeAt(0)) >>> 0, 2166136261);
        const random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
        for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
            const index = (y * size + x) * 4;
            let grain = (random() - 0.5) * (kind === "asphalt" ? 42 : 24);
            if (kind === "hospitalTile" || kind === "hospitalVinyl") grain += (x % 32 < 1 || y % 32 < 1) ? (kind === "hospitalTile" ? -34 : -12) : 0;
            if (kind === "parkingConcrete" && random() > 0.997) grain -= 42;
            if (kind === "terrazzo" && random() > 0.982) grain += 34;
            for (let channel = 0; channel < 3; channel++) data[index + channel] = Math.max(0, Math.min(255, base[channel] + grain));
            data[index + 3] = 255;
        }
        const texture = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
        texture.colorSpace = THREE.SRGBColorSpace; texture.wrapS = THREE.RepeatWrapping; texture.wrapT = THREE.RepeatWrapping;
        texture.magFilter = THREE.LinearFilter; texture.minFilter = THREE.LinearMipmapLinearFilter; texture.generateMipmaps = true; texture.needsUpdate = true;
        state.textures.push(texture); return texture;
    }
    const urbanMaterialSpecs = {
        hospitalVinyl: { roughness: 0.48, metalness: 0.02, texture: 0x9ca9a5 },
        hospitalTile: { roughness: 0.32, metalness: 0.01, texture: 0xd9dfdc },
        hospitalWall: { roughness: 0.9, metalness: 0, texture: 0xd9dedb },
        parkingConcrete: { roughness: 0.96, metalness: 0, texture: 0x777d80 },
        paintedConcrete: { roughness: 0.86, metalness: 0, texture: 0xb6b7b1 },
        asphalt: { roughness: 0.98, metalness: 0, texture: 0x34383b },
        terrazzo: { roughness: 0.34, metalness: 0.02, texture: 0xc2c2bb },
        stainlessSteel: { roughness: 0.36, metalness: 0.72, color: 0x8b969b }
    };
    const urbanMaterials = {};
    for (const [id, spec] of Object.entries(urbanMaterialSpecs)) {
        const material = new THREE.MeshStandardMaterial({
            color: spec.texture ? 0xffffff : spec.color,
            map: spec.texture ? createUrbanTexture(id, spec.texture) : null,
            roughness: spec.roughness, metalness: spec.metalness
        });
        material.name = "XANADU_URBAN_" + id.toUpperCase(); urbanMaterials[id] = material; state.materials.push(material);
    }
    const urbanGlassMaterial = new THREE.MeshStandardMaterial({ color: 0x8eafb9, roughness: 0.16, metalness: 0.08, transparent: true, opacity: 0.48, side: THREE.DoubleSide });
    const urbanFrameMaterial = new THREE.MeshStandardMaterial({ color: 0x333b40, roughness: 0.62, metalness: 0.48 });
    const urbanLightMaterial = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xdcecff, emissiveIntensity: 2.2, roughness: 0.25 });
    const urbanEmergencyMaterial = new THREE.MeshStandardMaterial({ color: 0x8c1f20, emissive: 0xff1717, emissiveIntensity: 1.8 });
    state.materials.push(urbanGlassMaterial, urbanFrameMaterial, urbanLightMaterial, urbanEmergencyMaterial);

    /*
     * Lightweight procedural urban material library. Textures are generated
     * locally at runtime, so the builder does not depend on remote image hosts.
     */
    function createUrbanTexture(kind, baseColor) {
        const size = 128;
        const data = new Uint8Array(size * size * 4);
        const base = [
            (baseColor >> 16) & 255,
            (baseColor >> 8) & 255,
            baseColor & 255
        ];
        let seed = kind.split("").reduce((value, char) => (value * 31 + char.charCodeAt(0)) >>> 0, 2166136261);
        const random = () => {
            seed = (seed * 1664525 + 1013904223) >>> 0;
            return seed / 4294967296;
        };
        for (let y = 0; y < size; y++) {
            for (let x = 0; x < size; x++) {
                const index = (y * size + x) * 4;
                let grain = (random() - 0.5) * (kind === "asphalt" ? 42 : 24);
                if (kind === "hospitalTile" || kind === "hospitalVinyl") {
                    const seam = (x % 32 < 1 || y % 32 < 1) ? (kind === "hospitalTile" ? -34 : -12) : 0;
                    grain += seam;
                }
                if (kind === "parkingConcrete" && random() > 0.997) grain -= 42;
                if (kind === "terrazzo" && random() > 0.982) grain += 34;
                for (let channel = 0; channel < 3; channel++) {
                    data[index + channel] = Math.max(0, Math.min(255, base[channel] + grain));
                }
                data[index + 3] = 255;
            }
        }
        const texture = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.wrapS = THREE.RepeatWrapping;
        texture.wrapT = THREE.RepeatWrapping;
        texture.magFilter = THREE.LinearFilter;
        texture.minFilter = THREE.LinearMipmapLinearFilter;
        texture.generateMipmaps = true;
        texture.needsUpdate = true;
        state.textures.push(texture);
        return texture;
    }

    const urbanMaterialSpecs = {
        hospitalVinyl: { color: 0x9ca9a5, roughness: 0.48, metalness: 0.02, texture: 0x9ca9a5 },
        hospitalTile: { color: 0xd9dfdc, roughness: 0.32, metalness: 0.01, texture: 0xd9dfdc },
        hospitalWall: { color: 0xd9dedb, roughness: 0.9, metalness: 0, texture: 0xd9dedb },
        parkingConcrete: { color: 0x777d80, roughness: 0.96, metalness: 0, texture: 0x777d80 },
        paintedConcrete: { color: 0xb6b7b1, roughness: 0.86, metalness: 0, texture: 0xb6b7b1 },
        asphalt: { color: 0x34383b, roughness: 0.98, metalness: 0, texture: 0x34383b },
        terrazzo: { color: 0xc2c2bb, roughness: 0.34, metalness: 0.02, texture: 0xc2c2bb },
        stainlessSteel: { color: 0x8b969b, roughness: 0.36, metalness: 0.72, texture: null }
    };
    const urbanMaterials = {};
    for (const [id, spec] of Object.entries(urbanMaterialSpecs)) {
        const material = new THREE.MeshStandardMaterial({
            color: spec.texture ? 0xffffff : spec.color,
            map: spec.texture ? createUrbanTexture(id, spec.texture) : null,
            roughness: spec.roughness,
            metalness: spec.metalness
        });
        material.name = "XANADU_URBAN_" + id.toUpperCase();
        urbanMaterials[id] = material;
        state.materials.push(material);
    }
    const urbanGlassMaterial = new THREE.MeshStandardMaterial({
        color: 0x8eafb9, roughness: 0.16, metalness: 0.08,
        transparent: true, opacity: 0.48, side: THREE.DoubleSide
    });
    const urbanFrameMaterial = new THREE.MeshStandardMaterial({
        color: 0x333b40, roughness: 0.62, metalness: 0.48
    });
    const urbanLightMaterial = new THREE.MeshStandardMaterial({
        color: 0xffffff, emissive: 0xdcecff, emissiveIntensity: 2.2,
        roughness: 0.25, metalness: 0
    });
    const urbanEmergencyMaterial = new THREE.MeshStandardMaterial({
        color: 0x8c1f20, emissive: 0xff1717, emissiveIntensity: 1.8
    });
    state.materials.push(urbanGlassMaterial, urbanFrameMaterial, urbanLightMaterial, urbanEmergencyMaterial);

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


    /*
     * Modular interior/exterior scene builder. It produces real Three.js
     * geometry, practical fixtures, and limited local lights; authored output
     * can be attached to a room or district by the calling editor.
     */
    function buildUrbanEnvironment(spec = {}) {
        if (!state.initialized) throw new Error("[XANADU] Architecture has been shut down.");
        const mode = spec.mode === "exterior" ? "exterior" : "interior";
        const setting = ["hospital", "parkingGarage", "commercial", "residential", "street"].includes(spec.setting)
            ? spec.setting : (mode === "interior" ? "hospital" : "street");
        const width = Math.max(6, Math.min(80, Number(spec.width) || 12));
        const depth = Math.max(6, Math.min(80, Number(spec.depth) || 10));
        const height = Math.max(2.6, Math.min(18, Number(spec.height) || (setting === "parkingGarage" ? 3.8 : 3.2)));
        const seed = Number.isFinite(Number(spec.seed)) ? Number(spec.seed) >>> 0 : 1;
        const group = new THREE.Group();
        group.name = "XANADU_URBAN_" + mode.toUpperCase() + "_" + setting.toUpperCase();
        group.userData = { xanaduType: "urban-environment", mode, setting, seed, width, depth, height };
        let lightCount = 0;
        const addBox = (name, w, h, d, x, y, z, material, castShadow = true) => {
            const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
            mesh.name = name;
            mesh.position.set(x, y, z);
            mesh.castShadow = castShadow;
            mesh.receiveShadow = true;
            mesh.userData.xanaduType = "urban-builder-part";
            group.add(mesh);
            return mesh;
        };
        const addLight = (name, x, y, z, color, intensity, distance, kind = "point") => {
            const light = kind === "spot"
                ? new THREE.SpotLight(color, intensity, distance, Math.PI / 5, 0.55, 2)
                : new THREE.PointLight(color, intensity, distance, 2);
            light.name = name;
            light.position.set(x, y, z);
            light.castShadow = false;
            if (kind === "spot") light.target.position.set(x, 0, z + 2);
            group.add(light);
            if (kind === "spot") group.add(light.target);
            lightCount++;
            return light;
        };
        const floorMat = setting === "hospital" ? urbanMaterials.hospitalVinyl
            : setting === "parkingGarage" ? urbanMaterials.parkingConcrete
            : setting === "commercial" ? urbanMaterials.terrazzo
            : mode === "exterior" ? urbanMaterials.asphalt : urbanMaterials.paintedConcrete;
        const wallMat = setting === "hospital" ? urbanMaterials.hospitalWall
            : setting === "parkingGarage" ? urbanMaterials.parkingConcrete
            : urbanMaterials.paintedConcrete;
        const metal = urbanMaterials.stainlessSteel;
        const halfW = width / 2, halfD = depth / 2;
        const wallThickness = 0.18;

        if (mode === "interior") {
            addBox("Interior floor slab", width, 0.16, depth, 0, -0.08, 0, floorMat, false);
            addBox("Rear wall", width, height, wallThickness, 0, height / 2, -halfD, wallMat);
            addBox("Left wall", wallThickness, height, depth, -halfW, height / 2, 0, wallMat);
            addBox("Right wall", wallThickness, height, depth, halfW, height / 2, 0, wallMat);
            const doorWidth = Math.min(1.5, width * 0.22);
            const frontSegment = (width - doorWidth) / 2;
            addBox("Front wall left", frontSegment, height, wallThickness, -(doorWidth + frontSegment) / 2, height / 2, halfD, wallMat);
            addBox("Front wall right", frontSegment, height, wallThickness, (doorWidth + frontSegment) / 2, height / 2, halfD, wallMat);
            addBox("Door lintel", doorWidth, Math.max(0.35, height * 0.16), wallThickness, 0, height - Math.max(0.35, height * 0.16) / 2, halfD, wallMat);
            if (spec.includeCeiling !== false) addBox("Ceiling", width, 0.12, depth, 0, height + 0.06, 0, wallMat, false);

            if (setting === "hospital") {
                // Clean wall panels, crash rail, glazed observation window and a restrained clinical palette.
                addBox("Hospital crash rail", width * 0.92, 0.08, 0.08, 0, 0.92, halfD - 0.16, metal, false);
                addBox("Observation glass", Math.min(2.2, width * 0.28), 0.9, 0.035, -halfW + 0.13, height * 0.64, 0, urbanGlassMaterial, false);
                addBox("Observation frame", Math.min(2.3, width * 0.29), 0.055, 0.06, -halfW + 0.13, height * 0.64 + 0.48, 0, metal, false);
            }
            if (setting === "parkingGarage") {
                const colX = Math.min(width * 0.28, 2.6), colZ = Math.min(depth * 0.28, 2.4);
                for (const x of [-colX, colX]) for (const z of [-colZ, colZ]) {
                    addBox("Concrete support column", 0.42, height, 0.42, x, height / 2, z, urbanMaterials.parkingConcrete);
                }
                for (let x = -halfW + 0.8; x < halfW - 0.5; x += 2.6) {
                    addBox("Parking bay line", 0.035, 0.008, depth * 0.42, x, 0.006, 0, urbanLightMaterial, false);
                }
                addBox("Yellow clearance beam", width * 0.9, 0.12, 0.08, 0, height - 0.38, halfD - 0.45, urbanEmergencyMaterial, false);
            }

            const rows = setting === "parkingGarage" ? 2 : Math.max(1, Math.min(3, Math.floor(width / 5)));
            const columns = setting === "parkingGarage" ? Math.max(2, Math.min(4, Math.floor(depth / 3))) : 2;
            for (let ix = 0; ix < rows; ix++) for (let iz = 0; iz < columns; iz++) {
                const x = rows === 1 ? 0 : -width * 0.28 + ix * (width * 0.56 / (rows - 1));
                const z = columns === 1 ? 0 : -depth * 0.28 + iz * (depth * 0.56 / (columns - 1));
                const strip = setting === "parkingGarage";
                const fixtureW = strip ? 1.8 : 1.15, fixtureD = strip ? 0.18 : 0.62;
                addBox("Overhead " + (strip ? "fluorescent strip" : "LED panel"), fixtureW, 0.055, fixtureD, x, height - 0.1, z, urbanLightMaterial, false);
                addLight("Practical overhead " + (lightCount + 1), x, height - 0.2, z, setting === "hospital" ? 0xd9eaff : 0xffedcf, setting === "parkingGarage" ? 1.25 : 1.45, setting === "parkingGarage" ? 7.5 : 8);
            }
            if (setting === "hospital") {
                addBox("Emergency indicator", 0.38, 0.16, 0.08, halfW - 0.28, height - 0.38, halfD - 0.22, urbanEmergencyMaterial, false);
                addLight("Emergency red spill", halfW - 0.3, height - 0.5, halfD - 0.5, 0xff2525, 0.45, 3);
            }
        } else {
            // A compact street frontage: roadway, sidewalks, facade, shop glazing and street practicals.
            addBox("Street asphalt", width, 0.12, depth, 0, -0.06, 0, urbanMaterials.asphalt, false);
            addBox("Near sidewalk", width, 0.18, 1.5, 0, 0.02, halfD - 0.75, urbanMaterials.paintedConcrete, false);
            addBox("Far sidewalk", width, 0.18, 1.5, 0, 0.02, -halfD + 0.75, urbanMaterials.paintedConcrete, false);
            const facadeZ = -halfD + 2.0;
            addBox("Street building facade", width * 0.94, height, 0.42, 0, height / 2, facadeZ, wallMat);
            const bays = Math.max(2, Math.min(7, Math.floor(width / 2.4)));
            const bayW = width * 0.78 / bays;
            for (let i = 0; i < bays; i++) {
                const x = -width * 0.39 + bayW * (i + 0.5);
                const y = setting === "commercial" ? height * 0.53 : height * 0.66;
                addBox("Facade window", bayW * 0.68, Math.max(0.8, height * 0.34), 0.045, x, y, facadeZ + 0.23, urbanGlassMaterial, false);
                addBox("Window sill", bayW * 0.76, 0.06, 0.12, x, y - Math.max(0.4, height * 0.17), facadeZ + 0.26, metal, false);
                addBox("Window mullion", 0.045, Math.max(0.8, height * 0.34), 0.07, x, y, facadeZ + 0.27, metal, false);
            }
            if (setting === "commercial") {
                addBox("Storefront fascia", width * 0.8, 0.38, 0.16, 0, height * 0.26, facadeZ + 0.28, metal, false);
                addBox("Storefront glazing", width * 0.56, height * 0.38, 0.05, 0, height * 0.19, facadeZ + 0.25, urbanGlassMaterial, false);
            }
            for (const x of [-width * 0.38, width * 0.38]) {
                addBox("Streetlight post", 0.09, 4.2, 0.09, x, 2.1, halfD - 1.0, metal, false);
                addBox("Streetlight arm", 0.9, 0.07, 0.07, x + (x < 0 ? 0.42 : -0.42), 4.1, halfD - 1.0, metal, false);
                addBox("Streetlight luminaire", 0.42, 0.12, 0.24, x + (x < 0 ? 0.8 : -0.8), 4.02, halfD - 1.0, urbanLightMaterial, false);
                addLight("Streetlight practical", x + (x < 0 ? 0.8 : -0.8), 3.9, halfD - 1.0, 0xffd9a3, 1.4, 12, "spot");
            }
            for (let x = -width * 0.42; x < width * 0.42; x += 3.4) {
                addBox("Road lane dash", 1.5, 0.012, 0.08, x, 0.008, 0, urbanLightMaterial, false);
            }
            if (setting === "residential") {
                for (const x of [-width * 0.3, width * 0.3]) {
                    addBox("Tree trunk", 0.22, 1.6, 0.22, x, 0.9, halfD - 0.55, urbanMaterials.paintedConcrete, false);
                    const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(0.72, 1), new THREE.MeshStandardMaterial({ color: 0x354b3c, roughness: 0.95 }));
                    crown.position.set(x, 2.0, halfD - 0.55); crown.name = "Street tree crown"; crown.castShadow = true; group.add(crown); state.materials.push(crown.material);
                }
            }
        }
        scene.add(group);
        state.groups.push(group);
        return Object.freeze({ group, mode, setting, width, depth, height, lightCount, partCount: group.children.length });
    }


    // Modular interior/exterior scene builder with real practical fixtures and local lights.
    function buildUrbanEnvironment(spec = {}) {
        if (!state.initialized) throw new Error("[XANADU] Architecture has been shut down.");
        const mode = spec.mode === "exterior" ? "exterior" : "interior";
        const setting = ["hospital", "parkingGarage", "commercial", "residential", "street"].includes(spec.setting)
            ? spec.setting : (mode === "interior" ? "hospital" : "street");
        const width = Math.max(6, Math.min(80, Number(spec.width) || 12));
        const depth = Math.max(6, Math.min(80, Number(spec.depth) || 10));
        const height = Math.max(2.6, Math.min(18, Number(spec.height) || (setting === "parkingGarage" ? 3.8 : 3.2)));
        const seed = Number.isFinite(Number(spec.seed)) ? Number(spec.seed) >>> 0 : 1;
        const group = new THREE.Group();
        group.name = "XANADU_URBAN_" + mode.toUpperCase() + "_" + setting.toUpperCase();
        group.userData = { xanaduType: "urban-environment", mode, setting, seed, width, depth, height };
        let lightCount = 0;
        const addBox = (name, w, h, d, x, y, z, material, castShadow = true) => {
            const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
            mesh.name = name; mesh.position.set(x, y, z); mesh.castShadow = castShadow; mesh.receiveShadow = true;
            mesh.userData.xanaduType = "urban-builder-part"; group.add(mesh); return mesh;
        };
        const addLight = (name, x, y, z, color, intensity, distance, kind = "point") => {
            const light = kind === "spot" ? new THREE.SpotLight(color, intensity, distance, Math.PI / 5, 0.55, 2) : new THREE.PointLight(color, intensity, distance, 2);
            light.name = name; light.position.set(x, y, z); light.castShadow = false;
            if (kind === "spot") light.target.position.set(x, 0, z + 2);
            group.add(light); if (kind === "spot") group.add(light.target); lightCount++; return light;
        };
        const floorMat = setting === "hospital" ? urbanMaterials.hospitalVinyl
            : setting === "parkingGarage" ? urbanMaterials.parkingConcrete
            : setting === "commercial" ? urbanMaterials.terrazzo
            : mode === "exterior" ? urbanMaterials.asphalt : urbanMaterials.paintedConcrete;
        const wallMat = setting === "hospital" ? urbanMaterials.hospitalWall
            : setting === "parkingGarage" ? urbanMaterials.parkingConcrete : urbanMaterials.paintedConcrete;
        const metal = urbanMaterials.stainlessSteel, halfW = width / 2, halfD = depth / 2, wallThickness = 0.18;

        if (mode === "interior") {
            addBox("Interior floor slab", width, 0.16, depth, 0, -0.08, 0, floorMat, false);
            addBox("Rear wall", width, height, wallThickness, 0, height / 2, -halfD, wallMat);
            addBox("Left wall", wallThickness, height, depth, -halfW, height / 2, 0, wallMat);
            addBox("Right wall", wallThickness, height, depth, halfW, height / 2, 0, wallMat);
            const doorWidth = Math.min(1.5, width * 0.22), frontSegment = (width - doorWidth) / 2;
            addBox("Front wall left", frontSegment, height, wallThickness, -(doorWidth + frontSegment) / 2, height / 2, halfD, wallMat);
            addBox("Front wall right", frontSegment, height, wallThickness, (doorWidth + frontSegment) / 2, height / 2, halfD, wallMat);
            const lintelH = Math.max(0.35, height * 0.16);
            addBox("Door lintel", doorWidth, lintelH, wallThickness, 0, height - lintelH / 2, halfD, wallMat);
            if (spec.includeCeiling !== false) addBox("Ceiling", width, 0.12, depth, 0, height + 0.06, 0, wallMat, false);
            if (setting === "hospital") {
                addBox("Hospital crash rail", width * 0.92, 0.08, 0.08, 0, 0.92, halfD - 0.16, metal, false);
                addBox("Observation glass", Math.min(2.2, width * 0.28), 0.9, 0.035, -halfW + 0.13, height * 0.64, 0, urbanGlassMaterial, false);
                addBox("Observation frame", Math.min(2.3, width * 0.29), 0.055, 0.06, -halfW + 0.13, height * 0.64 + 0.48, 0, metal, false);
            }
            if (setting === "parkingGarage") {
                const colX = Math.min(width * 0.28, 2.6), colZ = Math.min(depth * 0.28, 2.4);
                for (const x of [-colX, colX]) for (const z of [-colZ, colZ]) addBox("Concrete support column", 0.42, height, 0.42, x, height / 2, z, urbanMaterials.parkingConcrete);
                for (let x = -halfW + 0.8; x < halfW - 0.5; x += 2.6) addBox("Parking bay line", 0.035, 0.008, depth * 0.42, x, 0.006, 0, urbanLightMaterial, false);
                addBox("Yellow clearance beam", width * 0.9, 0.12, 0.08, 0, height - 0.38, halfD - 0.45, urbanEmergencyMaterial, false);
            }
            const rows = setting === "parkingGarage" ? 2 : Math.max(1, Math.min(3, Math.floor(width / 5)));
            const columns = setting === "parkingGarage" ? Math.max(2, Math.min(4, Math.floor(depth / 3))) : 2;
            for (let ix = 0; ix < rows; ix++) for (let iz = 0; iz < columns; iz++) {
                const x = rows === 1 ? 0 : -width * 0.28 + ix * (width * 0.56 / (rows - 1));
                const z = columns === 1 ? 0 : -depth * 0.28 + iz * (depth * 0.56 / (columns - 1));
                const strip = setting === "parkingGarage";
                addBox("Overhead " + (strip ? "fluorescent strip" : "LED panel"), strip ? 1.8 : 1.15, 0.055, strip ? 0.18 : 0.62, x, height - 0.1, z, urbanLightMaterial, false);
                addLight("Practical overhead " + (lightCount + 1), x, height - 0.2, z, setting === "hospital" ? 0xd9eaff : 0xffedcf, strip ? 1.25 : 1.45, strip ? 7.5 : 8);
            }
            if (setting === "hospital") {
                addBox("Emergency indicator", 0.38, 0.16, 0.08, halfW - 0.28, height - 0.38, halfD - 0.22, urbanEmergencyMaterial, false);
                addLight("Emergency red spill", halfW - 0.3, height - 0.5, halfD - 0.5, 0xff2525, 0.45, 3);
            }
        } else {
            addBox("Street asphalt", width, 0.12, depth, 0, -0.06, 0, urbanMaterials.asphalt, false);
            addBox("Near sidewalk", width, 0.18, 1.5, 0, 0.02, halfD - 0.75, urbanMaterials.paintedConcrete, false);
            addBox("Far sidewalk", width, 0.18, 1.5, 0, 0.02, -halfD + 0.75, urbanMaterials.paintedConcrete, false);
            const facadeZ = -halfD + 2.0;
            addBox("Street building facade", width * 0.94, height, 0.42, 0, height / 2, facadeZ, wallMat);
            const bays = Math.max(2, Math.min(7, Math.floor(width / 2.4))), bayW = width * 0.78 / bays;
            for (let i = 0; i < bays; i++) {
                const x = -width * 0.39 + bayW * (i + 0.5), y = setting === "commercial" ? height * 0.53 : height * 0.66;
                addBox("Facade window", bayW * 0.68, Math.max(0.8, height * 0.34), 0.045, x, y, facadeZ + 0.23, urbanGlassMaterial, false);
                addBox("Window sill", bayW * 0.76, 0.06, 0.12, x, y - Math.max(0.4, height * 0.17), facadeZ + 0.26, metal, false);
                addBox("Window mullion", 0.045, Math.max(0.8, height * 0.34), 0.07, x, y, facadeZ + 0.27, metal, false);
            }
            if (setting === "commercial") {
                addBox("Storefront fascia", width * 0.8, 0.38, 0.16, 0, height * 0.26, facadeZ + 0.28, metal, false);
                addBox("Storefront glazing", width * 0.56, height * 0.38, 0.05, 0, height * 0.19, facadeZ + 0.25, urbanGlassMaterial, false);
            }
            for (const x of [-width * 0.38, width * 0.38]) {
                addBox("Streetlight post", 0.09, 4.2, 0.09, x, 2.1, halfD - 1.0, metal, false);
                addBox("Streetlight arm", 0.9, 0.07, 0.07, x + (x < 0 ? 0.42 : -0.42), 4.1, halfD - 1.0, metal, false);
                addBox("Streetlight luminaire", 0.42, 0.12, 0.24, x + (x < 0 ? 0.8 : -0.8), 4.02, halfD - 1.0, urbanLightMaterial, false);
                addLight("Streetlight practical", x + (x < 0 ? 0.8 : -0.8), 3.9, halfD - 1.0, 0xffd9a3, 1.4, 12, "spot");
            }
            for (let x = -width * 0.42; x < width * 0.42; x += 3.4) addBox("Road lane dash", 1.5, 0.012, 0.08, x, 0.008, 0, urbanLightMaterial, false);
            if (setting === "residential") {
                const treeMaterial = new THREE.MeshStandardMaterial({ color: 0x354b3c, roughness: 0.95 }); state.materials.push(treeMaterial);
                for (const x of [-width * 0.3, width * 0.3]) {
                    addBox("Tree trunk", 0.22, 1.6, 0.22, x, 0.9, halfD - 0.55, urbanMaterials.paintedConcrete, false);
                    const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(0.72, 1), treeMaterial);
                    crown.position.set(x, 2.0, halfD - 0.55); crown.name = "Street tree crown"; crown.castShadow = true; group.add(crown);
                }
            }
        }
        scene.add(group); state.groups.push(group);
        return Object.freeze({ group, mode, setting, width, depth, height, lightCount, partCount: group.children.length });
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
        buildUrbanEnvironment,
        remove,
        getStatus,
        shutdown
    });
}

const ARCHITECTURE = Object.freeze({
    version: ARCHITECTURE_VERSION,
    voidMaterialPresets: VOID_MATERIAL_PRESETS,
    urbanMaterialPresets: Object.freeze(Object.keys(urbanMaterialSpecs)),
    create: createArchitecture
});

export {
    ARCHITECTURE_VERSION,
    VOID_MATERIAL_PRESETS,
    createArchitecture,
    ARCHITECTURE
};

export default ARCHITECTURE;
