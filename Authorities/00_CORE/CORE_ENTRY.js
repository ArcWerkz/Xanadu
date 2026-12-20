
"use strict";

/* =========================================================
   XANADU
   CORE ENTRY

   Version: 1.2.0

   Responsibilities:
   - Register all runtime authorities.
   - Establish authority dependencies.
   - Start the runtime in dependency order.
   - Apply world materials after startup.
   ========================================================= */

import "./BOOTSTRAP.js";

import CORE_AUTHORITY from "./CORE_AUTHORITY.js";

import GAME_STATE_AUTHORITY
    from "../07_GAMEPLAY/GAME_STATE_AUTHORITY.js";

import COMBAT_AUTHORITY
    from "../07_GAMEPLAY/COMBAT/COMBAT_AUTHORITY.js";

import YOMA_INSTANCE_AUTHORITY
    from "../07_GAMEPLAY/COMBAT/Yoma/YOMA_INSTANCE_AUTHORITY.js";

import WORLD_AUTHORITY
    from "../01_WORLD/WORLD_AUTHORITY.js";

import SPATIAL_AUTHORITY
    from "../02_SPATIAL/SPATIAL_AUTHORITY.js";

import GEOMETRY_AUTHORITY
    from "../03_GEOMETRY/GEOMETRY_AUTHORITY.js";

import RENDERING_AUTHORITY
    from "../05_RENDERING/RENDERING_AUTHORITY.js";

import INTERFACE_AUTHORITY
    from "../08_INTERFACE/INTERFACE_AUTHORITY.js";

import BATTLE_AUTHORITY 
   from "../07_GAMEPLAY/COMBAT/BATTLE_AUTHORITY.js";

import YOMA_ENCOUNTER_AUTHORITY from
    "../07_GAMEPLAY/COMBAT/Yoma/YOMA_ENCOUNTER_AUTHORITY.js";

import BATTLE_FORMATION_AUTHORITY from
    "../07_GAMEPLAY/COMBAT/BATTLE_FORMATION.js";

import YOMA_BATTLE_ADAPTER from
    "../07_GAMEPLAY/COMBAT/Yoma/YOMA_BATTLE_ADAPTER.js";

import YOMA_MANIFESTATION_AUTHORITY from
    "../07_GAMEPLAY/COMBAT/Yoma/YOMA_MANIFESTATION_AUTHORITY.js";

/* =========================================================
   RUNTIME STARTUP
   ========================================================= */

async function startXanadu() {
    const runtime = window.XANADU_RUNTIME;
    const shell = window.XANADU_BOOT;

    try {
        if (!runtime) {
            throw new Error(
                "XANADU_RUNTIME is unavailable."
            );
        }

        if (
            typeof runtime.registerAuthority !== "function"
        ) {
            throw new Error(
                "Runtime authority registration is unavailable."
            );
        }

        if (typeof runtime.start !== "function") {
            throw new Error(
                "Runtime startup function is unavailable."
            );
        }

        /* CORE */

        runtime.registerAuthority(
            "core",
            CORE_AUTHORITY,
            { requires: [] }
        );

        console.info(
            "[XANADU] Core Authority registered."
        );

        /* GAMEPLAY STATE */

        runtime.registerAuthority(
            "gameplay",
            GAME_STATE_AUTHORITY,
            { requires: ["core"] }
        );

        console.info(
            "[XANADU] Gameplay Authority registered."
        );

        /* COMBAT */

        runtime.registerAuthority(
            "combat",
            COMBAT_AUTHORITY,
            { requires: ["gameplay"] }
        );

        console.info(
            "[XANADU] Combat Authority registered."
        );

               /* BATTLE */

        runtime.registerAuthority(
            "battle",
            BATTLE_AUTHORITY,
            { requires: ["gameplay"] }
        );

        console.info(
            "[XANADU] Battle Authority registered."
        );

       /* YŌMA MANIFESTATIONS */

runtime.registerAuthority(
    "yoma-manifestation",
    YOMA_MANIFESTATION_AUTHORITY,
    { requires: ["battle"] }
);

console.info(
    "[XANADU] Yoma Manifestation Authority registered."
);

       /* BATTLE FORMATION */

runtime.registerAuthority(
    "battle-formation",
    BATTLE_FORMATION_AUTHORITY,
    { requires: ["battle"] }
);

console.info(
    "[XANADU] Battle Formation Authority registered."
);

       /* YŌMA ENCOUNTERS */

runtime.registerAuthority(
    "yoma-encounter",
    YOMA_ENCOUNTER_AUTHORITY,
    { requires: ["battle"] }
);

console.info(
    "[XANADU] Yoma Encounter Authority registered."
);

       /* YŌMA BATTLE ADAPTER */

runtime.registerAuthority(
    "yoma-battle-adapter",
    YOMA_BATTLE_ADAPTER,
    {
        requires: [
            "battle",
            "battle-formation",
            "yoma-instance"
        ]
    }
);

console.info(
    "[XANADU] Yoma Battle Adapter registered."
);

        /* WORLD */

        runtime.registerAuthority(
            "world",
            WORLD_AUTHORITY,
            { requires: ["core"] }
        );

        console.info(
            "[XANADU] World Authority registered."
        );

        /* YŌMA INSTANCES */

        runtime.registerAuthority(
            "yoma-instance",
            YOMA_INSTANCE_AUTHORITY,
            { requires: ["world"] }
        );

        console.info(
            "[XANADU] Yoma Instance Authority registered."
        );

        /* SPATIAL */

        runtime.registerAuthority(
            "spatial",
            SPATIAL_AUTHORITY,
            { requires: ["world"] }
        );

        console.info(
            "[XANADU] Spatial Authority registered."
        );

        /* GEOMETRY */

        runtime.registerAuthority(
            "geometry",
            GEOMETRY_AUTHORITY,
            { requires: ["spatial"] }
        );

        console.info(
            "[XANADU] Geometry Authority registered."
        );

        /* RENDERING */

        runtime.registerAuthority(
            "rendering",
            RENDERING_AUTHORITY,
            { requires: ["geometry"] }
        );

        console.info(
            "[XANADU] Rendering Authority registered."
        );

        /* INTERFACE */

        runtime.registerAuthority(
            "interface",
            INTERFACE_AUTHORITY,
            {
                requires: [
                    "rendering",
                    "gameplay",
                    "combat"
                ]
            }
        );

        console.info(
            "[XANADU] Interface Authority registered."
        );

        /* =================================================
           START AUTHORITIES
           ================================================= */

        await runtime.start();

        console.info(
            "[XANADU] Runtime startup completed."
        );

        /* =================================================
           APPLY WORLD MATERIALS
           ================================================= */

        const materialResults =
            await RENDERING_AUTHORITY.applyWorldMaterials();

        console.info(
            "[XANADU] World materials applied.",
            materialResults
        );

        /* =================================================
           COMBAT STATUS
           ================================================= */

        console.info(
            "[XANADU] Combat system ready.",
            COMBAT_AUTHORITY.getStatus()
        );

        console.info(
            "[XANADU] Combat readiness.",
            COMBAT_AUTHORITY.getCombatReadiness()
        );

        /* =================================================
           YŌMA INSTANCE STATUS
           ================================================= */

        console.info(
            "[XANADU] Yoma Instance system ready.",
            YOMA_INSTANCE_AUTHORITY.getStatus()
        );

    } catch (error) {
        console.error(
            "[XANADU] Core entry point failed:",
            error
        );

        if (
            shell &&
            typeof shell.fail === "function"
        ) {
            shell.fail(error);
        }

        throw error;
    }
}

/* =========================================================
   EXECUTION
   ========================================================= */

startXanadu();

export {
    startXanadu
};

export default startXanadu;
