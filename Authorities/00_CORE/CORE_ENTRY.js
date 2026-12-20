
"use strict";

import "./BOOTSTRAP.js";
import CORE_AUTHORITY from "./CORE_AUTHORITY.js";
import WORLD_AUTHORITY from "../01_WORLD/WORLD_AUTHORITY.js";
import SPATIAL_AUTHORITY from "../02_SPATIAL/SPATIAL_AUTHORITY.js";
import GEOMETRY_AUTHORITY from "../03_GEOMETRY/GEOMETRY_AUTHORITY.js";
import RENDERING_AUTHORITY from "../05_RENDERING/RENDERING_AUTHORITY.js";

async function startXanadu() {
    const runtime = window.XANADU_RUNTIME;
    const shell = window.XANADU_BOOT;

    try {
        if (!runtime) {
            throw new Error("XANADU_RUNTIME is unavailable.");
        }

        if (typeof runtime.registerAuthority !== "function") {
            throw new Error(
                "Runtime authority registration is unavailable."
            );
        }

        if (typeof runtime.start !== "function") {
            throw new Error(
                "Runtime startup function is unavailable."
            );
        }

        // Register Core Authority.
        runtime.registerAuthority(
            "core",
            CORE_AUTHORITY,
            { requires: [] }
        );

        console.info("[XANADU] Core Authority registered.");

        // Register World Authority.
        runtime.registerAuthority(
            "world",
            WORLD_AUTHORITY,
            { requires: ["core"] }
        );

        console.info("[XANADU] World Authority registered.");

        // Register Spatial Authority.
        runtime.registerAuthority(
            "spatial",
            SPATIAL_AUTHORITY,
            { requires: ["world"] }
        );

        console.info("[XANADU] Spatial Authority registered.");

        // Register Geometry Authority.
        runtime.registerAuthority(
            "geometry",
            GEOMETRY_AUTHORITY,
            { requires: ["spatial"] }
        );

        console.info("[XANADU] Geometry Authority registered.");

        // Register Rendering Authority.
        runtime.registerAuthority(
            "rendering",
            RENDERING_AUTHORITY,
            { requires: ["geometry"] }
        );

        console.info("[XANADU] Rendering Authority registered.");

        // Initialize and start authorities in dependency order.
        await runtime.start();

        console.info(
            "[XANADU] Core, World, Spatial, Geometry, and Rendering runtime startup completed."
        );

        // Apply registered materials after all authorities are ready.
        const materialResults =
            await RENDERING_AUTHORITY.applyWorldMaterials();

        console.info(
            "[XANADU] World materials applied.",
            materialResults
        );

    } catch (error) {
        console.error(
            "[XANADU] Core entry point failed:",
            error
        );

        if (shell && typeof shell.fail === "function") {
            shell.fail(error);
        }

        throw error;
    }
}

startXanadu();

export { startXanadu };
export default startXanadu;
