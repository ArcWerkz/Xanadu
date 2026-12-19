
"use strict";

import "./BOOTSTRAP.js";
import CORE_AUTHORITY from "./CORE_AUTHORITY.js";
import SPATIAL_AUTHORITY from "../02_SPATIAL/SPATIAL_AUTHORITY.js";
import WORLD_AUTHORITY from "../01_WORLD/WORLD_AUTHORITY.js";

async function startXanadu() {
    const runtime = window.XANADU_RUNTIME;
    const shell = window.XANADU_BOOT;

    try {
        if (!runtime) {
            throw new Error("XANADU_RUNTIME is unavailable.");
        }

        if (typeof runtime.registerAuthority !== "function") {
            throw new Error("Runtime authority registration is unavailable.");
        }

        if (typeof runtime.start !== "function") {
            throw new Error("Runtime startup function is unavailable.");
        }

        // Register foundational authority.
        runtime.registerAuthority(
            "core",
            CORE_AUTHORITY,
            { requires: [] }
        );

        console.info("[XANADU] Core Authority registered.");

        // Register World as dependent on Core.
        runtime.registerAuthority(
            "world",
            WORLD_AUTHORITY,
            { requires: ["core"] }
        );

        console.info("[XANADU] World Authority registered.");

        
        import SPATIAL_AUTHORITY from "../02_SPATIAL/SPATIAL_AUTHORITY.js";

            runtime.registerAuthority(
            "spatial",
            SPATIAL_AUTHORITY,
            { requires: ["world"] }
                );


        // Runtime resolves dependencies, initializes,
        // and starts authorities in dependency order.
        await runtime.start();

        console.info("[XANADU] Core and World runtime startup completed.");

    } catch (error) {
        console.error("[XANADU] Core entry point failed:", error);

        if (shell && typeof shell.fail === "function") {
            shell.fail(error);
        }

        throw error;
    }
}

startXanadu();

export { startXanadu };
export default startXanadu;
