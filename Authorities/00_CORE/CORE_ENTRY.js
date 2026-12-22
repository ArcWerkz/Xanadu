
"use strict";

/* =========================================================
   XANADU
   CORE ENTRY

   Version: 1.5.0

   Responsibilities:
   - Register all runtime authorities.
   - Establish authority dependencies.
   - Start the runtime in dependency order.
   - Apply world materials after startup.
   - Connect battle and encounter systems.
   - Configure party participants for Yōma encounters.
   - Configure enemy formation placement.
   - Register and initialize turn management.
   - Register shared combat target validation.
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

import { createSkillExecutionAuthority }
    from "../07_GAMEPLAY/COMBAT/SKILL_EXECUTION_AUTHORITY.js";

import { createTurnAuthority }
    from "../07_GAMEPLAY/COMBAT/TURN_AUTHORITY.js";

import { createCombatTargetValidator }
    from "../07_GAMEPLAY/COMBAT/COMBAT_TARGET_VALIDATOR.js";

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

import {
    createPlayerCombatAuthority
} from "../07_GAMEPLAY/COMBAT/Player/PLAYER_COMBAT_AUTHORITY.js";

import {
    createPlayerActionPipeline
} from "../07_GAMEPLAY/COMBAT/Player/PLAYER_ACTION_PIPELINE.js";

import {
    createOnmyojiCombatAuthority
} from "../07_GAMEPLAY/COMBAT/Player/Classes/ONMYOJI/ONMYOJI_COMBAT_AUTHORITY.js";


/* =========================================================
   TURN AUTHORITY

   Battle Authority owns battle participants and lifecycle.

   Turn Authority owns turn order and round progression.
   ========================================================= */

const SKILL_EXECUTION_AUTHORITY =
    createSkillExecutionAuthority({
        combatAuthority: COMBAT_AUTHORITY,
        battleAuthority: BATTLE_AUTHORITY,
        gameStateAuthority: GAME_STATE_AUTHORITY
    });

const TURN_AUTHORITY =
    createTurnAuthority({
        battleAuthority: BATTLE_AUTHORITY
    });


/* =========================================================
   COMBAT TARGET VALIDATOR

   Uses Battle Authority as the source of participant data.

   Validates whether submitted targets are eligible.
   Does not execute actions or apply effects.
   ========================================================= */

const COMBAT_TARGET_VALIDATOR =
    createCombatTargetValidator({
        battleAuthority: BATTLE_AUTHORITY
    });


/* =========================================================
   PLAYER ACTION SYSTEM
   ========================================================= */

const ONMYOJI_COMBAT_AUTHORITY =
    createOnmyojiCombatAuthority({
        validateSkill: action =>
            COMBAT_AUTHORITY.validateSkillUse(
                "player",
                action.actionId
            )
    });

const PLAYER_ACTION_PIPELINE =
    createPlayerActionPipeline({
        onmyojiAuthority: ONMYOJI_COMBAT_AUTHORITY,
        combatAuthority: COMBAT_AUTHORITY
    });

const PLAYER_COMBAT_AUTHORITY =
    createPlayerCombatAuthority({
        turnAuthority: TURN_AUTHORITY,
        combatAuthority: COMBAT_AUTHORITY,
        gameStateAuthority: GAME_STATE_AUTHORITY,
        targetValidator: COMBAT_TARGET_VALIDATOR,

        validateAction:
            PLAYER_ACTION_PIPELINE.validateAction,

        resolveAction:
            PLAYER_ACTION_PIPELINE.resolveAction
    });

/* =========================================================
   PARTY PARTICIPANT PROVIDER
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

            abilities: Array.isArray(doggo.acquiredSkills)
                ? [...doggo.acquiredSkills]
                : [],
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

    randomEncounter.setPartyProvider(
        getBattlePartyParticipants
    );

    manifestation.setPartyProvider(
        getBattlePartyParticipants
    );

    YOMA_BATTLE_ADAPTER.setPositionResolver(
        resolveBattleEnemyPosition
    );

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


        /* =================================================
           GAMEPLAY STATE
           ================================================= */

        runtime.registerAuthority(
            "gameplay",
            GAME_STATE_AUTHORITY,
            { requires: ["core"] }
        );


        /* =================================================
           COMBAT
           ================================================= */

        runtime.registerAuthority(
            "combat",
            COMBAT_AUTHORITY,
            { requires: ["gameplay"] }
        );


        /* =================================================
           BATTLE
           ================================================= */

        runtime.registerAuthority(
            "battle",
            BATTLE_AUTHORITY,
            { requires: ["gameplay"] }
        );

        /* =================================================
           SKILL EXECUTION
           ================================================= */

        runtime.registerAuthority(
            "skill-execution",
            SKILL_EXECUTION_AUTHORITY,
            {
                requires: [
                    "gameplay",
                    "combat",
                    "battle"
                ]
            }
        );


        /* =================================================
           COMBAT TARGET VALIDATION
           ================================================= */

        runtime.registerAuthority(
            "targetValidator",
            COMBAT_TARGET_VALIDATOR,
            { requires: ["battle"] }
        );

        console.info(
            "[XANADU] Combat Target Validator registered."
        );


        /* =================================================
           TURN MANAGEMENT
           ================================================= */

        runtime.registerAuthority(
            "turn",
            TURN_AUTHORITY,
            { requires: ["battle"] }
        );

        console.info(
            "[XANADU] Turn Authority registered."
        );

       /* =================================================
   PLAYER ACTION PIPELINE
   ================================================= */

runtime.registerAuthority(
    "player-action-pipeline",
    PLAYER_ACTION_PIPELINE,
    {
        requires: ["combat"]
    }
);

console.info(
    "[XANADU] Player Action Pipeline registered."
);


/* =================================================
   PLAYER COMBAT
   ================================================= */

runtime.registerAuthority(
    "player-combat",
    PLAYER_COMBAT_AUTHORITY,
    {
        requires: [
            "gameplay",
            "combat",
            "battle",
            "targetValidator",
            "turn",
            "player-action-pipeline"
        ]
    }
);

console.info(
    "[XANADU] Player Combat Authority registered."
);

        /* =================================================
           YŌMA MANIFESTATIONS
           ================================================= */

        runtime.registerAuthority(
            "yoma-manifestation",
            YOMA_MANIFESTATION_AUTHORITY,
            { requires: ["battle"] }
        );


        /* =================================================
           BATTLE FORMATION
           ================================================= */

        runtime.registerAuthority(
            "battle-formation",
            BATTLE_FORMATION_AUTHORITY,
            { requires: ["battle"] }
        );


        /* =================================================
           YŌMA ENCOUNTERS
           ================================================= */

        runtime.registerAuthority(
            "yoma-encounter",
            YOMA_ENCOUNTER_AUTHORITY,
            { requires: ["battle"] }
        );


        /* =================================================
           WORLD
           ================================================= */

        runtime.registerAuthority(
            "world",
            WORLD_AUTHORITY,
            { requires: ["core"] }
        );


        /* =================================================
           YŌMA INSTANCES
           ================================================= */

        runtime.registerAuthority(
            "yoma-instance",
            YOMA_INSTANCE_AUTHORITY,
            { requires: ["world"] }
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


        /* =================================================
           SPATIAL
           ================================================= */

        runtime.registerAuthority(
            "spatial",
            SPATIAL_AUTHORITY,
            { requires: ["world"] }
        );


        /* =================================================
           GEOMETRY
           ================================================= */

        runtime.registerAuthority(
            "geometry",
            GEOMETRY_AUTHORITY,
            { requires: ["spatial"] }
        );


        /* =================================================
           RENDERING
           ================================================= */

        runtime.registerAuthority(
            "rendering",
            RENDERING_AUTHORITY,
            { requires: ["geometry"] }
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
           DOGGO TAROT FEED COMMAND
           ================================================= */

        INTERFACE_AUTHORITY.onCommand(({ command }) => {
            const feedMatch = /^inventory\\.feedTarot\\.(\\d+)$/.exec(command);
            const infuseMatch = /^inventory\\.infuseTarot\\.(\\d+)$/.exec(command);
            if (!feedMatch && !infuseMatch) return;

            try {
                if (feedMatch) {
                    const result = GAME_STATE_AUTHORITY.feedDoggoTarot(
                        Number(feedMatch[1])
                    );
                    const itemName = result.item.name ||
                        (result.item.category === "LUCKY TAROT"
                            ? "Lucky Tarot: " + result.item.skill
                            : "Tarot: " + result.item.skill);

                    GAME_STATE_AUTHORITY.addLog(
                        `Doggo consumed ${itemName}. +${result.gpAward} GP.`,
                        "system"
                    );

                    if (result.evolved) {
                        GAME_STATE_AUTHORITY.addLog(
                            `Doggo evolved to Form ${result.form}. GP reset to 0.`,
                            "system"
                        );
                    }
                    return;
                }

                const result = GAME_STATE_AUTHORITY.infuseDoggoTarot(
                    Number(infuseMatch[1])
                );
                GAME_STATE_AUTHORITY.addLog(
                    `Doggo learned ${result.skill} through Infuse. ${result.item.name || "Tarot"} consumed.`,
                    "system"
                );
            } catch (error) {
                GAME_STATE_AUTHORITY.addLog(
                    error.message,
                    "system"
                );
            }
        });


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
           TARGET VALIDATOR STATUS
           ================================================= */

        console.info(
            "[XANADU] Combat Target Validator ready.",
            COMBAT_TARGET_VALIDATOR.getStatus()
        );


        /* =================================================
           TURN STATUS
           ================================================= */

        console.info(
            "[XANADU] Turn system ready.",
            TURN_AUTHORITY.getStatus()
        );

/* =========================================================
   PLAYER ACTION STATUS
   ========================================================= */

console.info(
    "[XANADU] Player Action Pipeline ready.",
    PLAYER_ACTION_PIPELINE.getStatus()
);

console.info(
    "[XANADU] Player Combat Authority ready.",
    PLAYER_COMBAT_AUTHORITY.getStatus()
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
    connectBattleSystems,
    TURN_AUTHORITY,
    COMBAT_TARGET_VALIDATOR,
   PLAYER_ACTION_PIPELINE,
PLAYER_COMBAT_AUTHORITY
};

export default startXanadu;
