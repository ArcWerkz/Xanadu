
"use strict";

/* =========================================================
   XANADU
   CORE ENTRY

   Version: 1.3.0

   Responsibilities:
   - Register all runtime authorities.
   - Establish authority dependencies.
   - Start the runtime in dependency order.
   - Apply world materials after startup.
   - Connect battle and encounter systems.
   - Configure party participants for Yōma encounters.
   - Configure enemy formation placement.
   ========================================================= */

import "./BOOTSTRAP.js";

import CORE_AUTHORITY
    from "./CORE_AUTHORITY.js";

import GAME_STATE_AUTHORITY
    from "../07_GAMEPLAY/GAME_STATE_AUTHORITY.js";

import COMBAT_AUTHORITY
    from "../07_GAMEPLAY/COMBAT/COMBAT_AUTHORITY.js";

import BATTLE_AUTHORITY
    from "../07_GAMEPLAY/COMBAT/BATTLE_AUTHORITY.js";

import BATTLE_FORMATION_AUTHORITY
    from "../07_GAMEPLAY/COMBAT/BATTLE_FORMATION.js";

import YOMA_INSTANCE_AUTHORITY
    from "../07_GAMEPLAY/COMBAT/Yoma/YOMA_INSTANCE_AUTHORITY.js";

import YOMA_ENCOUNTER_AUTHORITY
    from "../07_GAMEPLAY/COMBAT/Yoma/YOMA_ENCOUNTER_AUTHORITY.js";

import YOMA_BATTLE_ADAPTER
    from "../07_GAMEPLAY/COMBAT/Yoma/YOMA_BATTLE_ADAPTER.js";

import YOMA_MANIFESTATION_AUTHORITY
    from "../07_GAMEPLAY/COMBAT/Yoma/YOMA_MANIFESTATION_AUTHORITY.js";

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


/* =========================================================
   PARTY PARTICIPANT PROVIDER

   GAME_STATE_AUTHORITY remains the source of player and
   Doggo vitals.

   Party composition is supplied to encounter authorities
   without imposing party rules on Battle Authority.
   ========================================================= */

function getBattlePartyParticipants() {
    const player =
        GAME_STATE_AUTHORITY.getPlayerState();

    const doggo =
        GAME_STATE_AUTHORITY.getDoggoState();

    if (!player) {
        throw new Error(
            "Player state is unavailable for battle."
        );
    }

    const participants = [
        {
            id: "player",
            name: player.name || "Onmyoji",
            side: "party",
            category: "player",
            sourceAuthority: "GAME_STATE",

            vitals: {
                hp: player.hp,
                maxHp: player.maxHp,
                mp: player.mp,
                maxMp: player.maxMp
            },

            abilities: [],
            conditions: [],

            metadata: {
                actorType: "player"
            }
        }
    ];

    if (doggo && doggo.present === true) {
        participants.push({
            id: "doggo",
            name: doggo.name || "Doggo",
            side: "party",
            category: "companion",
            sourceAuthority: "GAME_STATE",

            vitals: {
                hp: doggo.hp,
                maxHp: doggo.maxHp,
                gp: doggo.gp
            },

            abilities: [],
            conditions: [],

            metadata: {
                actorType: "companion",
                yomaOrigin: true
            }
        });
    }

    return participants;
}


/* =========================================================
   BATTLE FORMATION POSITION RESOLVER

   Formation coordinates are relative to the player's view.

   X = right
   Y = vertical
   Z = forward/backward

   The world camera yaw is:
       -player.direction * PI / 2

   Enemy positions are converted into world-root-local
   coordinates so the existing world translation and
   camera perspective remain unchanged.
   ========================================================= */




function resolveBattleEnemyPosition(formationPosition) {
    const player = WORLD_AUTHORITY.getPlayerState();

    if (!player) {
        throw new Error(
            "World player position is unavailable."
        );
    }

    const localPosition = formationPosition.position;

    if (
        !localPosition ||
        !Number.isFinite(localPosition.x) ||
        !Number.isFinite(localPosition.y) ||
        !Number.isFinite(localPosition.z)
    ) {
        throw new TypeError(
            "Battle formation returned invalid position coordinates."
        );
    }

    const yaw = -player.direction * Math.PI / 2;
    const cosine = Math.cos(yaw);
    const sine = Math.sin(yaw);

    const worldOffsetX =
        localPosition.x * cosine +
        localPosition.z * sine;

    const worldOffsetZ =
        -localPosition.x * sine +
        localPosition.z * cosine;

    return {
        position: {
            x: player.x + 0.5 + worldOffsetX,
            y: localPosition.y,
            z: player.z + 0.5 + worldOffsetZ
        },

        rotation: {
            x: formationPosition.rotation?.x ?? 0,
            y: yaw + (formationPosition.rotation?.y ?? 0),
            z: formationPosition.rotation?.z ?? 0
        },

        scale: formationPosition.scale ?? 1
    };
}




/* =========================================================
   ENCOUNTER SYSTEM CONNECTION

   Called after runtime startup, when all participating
   authorities have initialized and started.
   ========================================================= */

function connectBattleSystems(runtime) {
    const world =
        runtime.getAuthority("world");

    const battle =
        runtime.getAuthority("battle");

    const randomEncounter =
        runtime.getAuthority("yoma-encounter");

    const manifestation =
        runtime.getAuthority("yoma-manifestation");

    if (!world || !battle || !randomEncounter || !manifestation) {
        throw new Error(
            "One or more battle encounter authorities are unavailable."
        );
    }

    if (
        typeof randomEncounter.setPartyProvider !== "function" ||
        typeof manifestation.setPartyProvider !== "function"
    ) {
        throw new Error(
            "Encounter party-provider interfaces are unavailable."
        );
    }

    if (
        typeof world.connectEncounterSystems !== "function"
    ) {
        throw new Error(
            "World encounter integration is unavailable."
        );
    }

    if (
        typeof YOMA_BATTLE_ADAPTER.setPositionResolver !== "function"
    ) {
        throw new Error(
            "Yōma battle position resolver is unavailable."
        );
    }

    /* PARTY PROVIDERS */

    randomEncounter.setPartyProvider(
        getBattlePartyParticipants
    );

    manifestation.setPartyProvider(
        getBattlePartyParticipants
    );

    /* ENEMY POSITION RESOLVER */

    YOMA_BATTLE_ADAPTER.setPositionResolver(
        resolveBattleEnemyPosition
    );

    /* WORLD / BATTLE / ENCOUNTER CONNECTION */

    world.connectEncounterSystems({
        battle,
        randomEncounter,
        manifestation
    });

    console.info(
        "[XANADU] Battle encounter systems connected."
    );

    console.info(
        "[XANADU] Battle party provider ready.",
        getBattlePartyParticipants()
    );

    console.info(
        "[XANADU] Yōma battle position resolver ready."
    );
}


/* =========================================================
   RUNTIME STARTUP
   ========================================================= */

async function startXanadu() {
    const runtime =
        window.XANADU_RUNTIME;

    const shell =
        window.XANADU_BOOT;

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

        if (
            typeof runtime.start !== "function"
        ) {
            throw new Error(
                "Runtime startup function is unavailable."
            );
        }


        /* =================================================
           CORE
           ================================================= */

        runtime.registerAuthority(
            "core",
            CORE_AUTHORITY,
            { requires: [] }
        );

        console.info(
            "[XANADU] Core Authority registered."
        );


        /* =================================================
           GAMEPLAY STATE
           ================================================= */

        runtime.registerAuthority(
            "gameplay",
            GAME_STATE_AUTHORITY,
            { requires: ["core"] }
        );

        console.info(
            "[XANADU] Gameplay Authority registered."
        );


        /* =================================================
           COMBAT
           ================================================= */

        runtime.registerAuthority(
            "combat",
            COMBAT_AUTHORITY,
            { requires: ["gameplay"] }
        );

        console.info(
            "[XANADU] Combat Authority registered."
        );


        /* =================================================
           BATTLE
           ================================================= */

        runtime.registerAuthority(
            "battle",
            BATTLE_AUTHORITY,
            { requires: ["gameplay"] }
        );

        console.info(
            "[XANADU] Battle Authority registered."
        );


        /* =================================================
           YŌMA MANIFESTATIONS
           ================================================= */

        runtime.registerAuthority(
            "yoma-manifestation",
            YOMA_MANIFESTATION_AUTHORITY,
            { requires: ["battle"] }
        );

        console.info(
            "[XANADU] Yōma Manifestation Authority registered."
        );


        /* =================================================
           BATTLE FORMATION
           ================================================= */

        runtime.registerAuthority(
            "battle-formation",
            BATTLE_FORMATION_AUTHORITY,
            { requires: ["battle"] }
        );

        console.info(
            "[XANADU] Battle Formation Authority registered."
        );


        /* =================================================
           YŌMA ENCOUNTERS
           ================================================= */

        runtime.registerAuthority(
            "yoma-encounter",
            YOMA_ENCOUNTER_AUTHORITY,
            { requires: ["battle"] }
        );

        console.info(
            "[XANADU] Yōma Encounter Authority registered."
        );


        /* =================================================
           WORLD
           ================================================= */

        runtime.registerAuthority(
            "world",
            WORLD_AUTHORITY,
            { requires: ["core"] }
        );

        console.info(
            "[XANADU] World Authority registered."
        );


        /* =================================================
           YŌMA INSTANCES
           ================================================= */

        runtime.registerAuthority(
            "yoma-instance",
            YOMA_INSTANCE_AUTHORITY,
            { requires: ["world"] }
        );

        console.info(
            "[XANADU] Yōma Instance Authority registered."
        );


        /* =================================================
           YŌMA BATTLE ADAPTER
           ================================================= */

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
            "[XANADU] Yōma Battle Adapter registered."
        );


        /* =================================================
           SPATIAL
           ================================================= */

        runtime.registerAuthority(
            "spatial",
            SPATIAL_AUTHORITY,
            { requires: ["world"] }
        );

        console.info(
            "[XANADU] Spatial Authority registered."
        );


        /* =================================================
           GEOMETRY
           ================================================= */

        runtime.registerAuthority(
            "geometry",
            GEOMETRY_AUTHORITY,
            { requires: ["spatial"] }
        );

        console.info(
            "[XANADU] Geometry Authority registered."
        );


        /* =================================================
           RENDERING
           ================================================= */

        runtime.registerAuthority(
            "rendering",
            RENDERING_AUTHORITY,
            { requires: ["geometry"] }
        );

        console.info(
            "[XANADU] Rendering Authority registered."
        );


        /* =================================================
           INTERFACE
           ================================================= */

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
           CONNECT BATTLE SYSTEMS
           ================================================= */

        connectBattleSystems(runtime);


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
           BATTLE STATUS
           ================================================= */

        console.info(
            "[XANADU] Battle system ready.",
            BATTLE_AUTHORITY.getState()
        );


        /* =================================================
           YŌMA INSTANCE STATUS
           ================================================= */

        console.info(
            "[XANADU] Yōma Instance system ready.",
            YOMA_INSTANCE_AUTHORITY.getStatus()
        );


        /* =================================================
           YŌMA ENCOUNTER STATUS
           ================================================= */

        console.info(
            "[XANADU] Yōma Encounter system ready.",
            YOMA_ENCOUNTER_AUTHORITY.getStatus()
        );


        /* =================================================
           YŌMA MANIFESTATION STATUS
           ================================================= */

        console.info(
            "[XANADU] Yōma Manifestation system ready.",
            YOMA_MANIFESTATION_AUTHORITY.getStatus()
        );


        /* =================================================
           YŌMA BATTLE ADAPTER STATUS
           ================================================= */

        console.info(
            "[XANADU] Yōma Battle Adapter ready.",
            YOMA_BATTLE_ADAPTER.getState()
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
    startXanadu,
    getBattlePartyParticipants,
    resolveBattleEnemyPosition,
    connectBattleSystems
};

export default startXanadu;
