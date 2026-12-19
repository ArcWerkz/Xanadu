
/* =========================================================
   XANADU
   CORE CONFIGURATION
   Authority: 00_CORE
   File: CORE_CONFIG.js

   Purpose:
   - Define shared canonical game configuration.
   - Provide one source of truth for foundational values.
   - Keep authority modules independent of duplicated constants.

   This module contains configuration only.
   It does not initialize or start the runtime.
   ========================================================= */

"use strict";

/* ---------------------------------------------------------
   IMMUTABLE CONFIGURATION
   --------------------------------------------------------- */

function deepFreeze(value) {
    if (
        value === null ||
        typeof value !== "object" ||
        Object.isFrozen(value)
    ) {
        return value;
    }

    Object.freeze(value);

    for (const key of Object.keys(value)) {
        deepFreeze(value[key]);
    }

    return value;
}

export const CORE_CONFIG = deepFreeze({

    /* -----------------------------------------------------
       PROJECT
       ----------------------------------------------------- */

    project: {
        name: "Xanadu",
        version: "0.1.0",
        configurationVersion: 1
    },

    /* -----------------------------------------------------
       ENGINE
       ----------------------------------------------------- */

    engine: {
        renderer: "three.js",
        graphicsAPI: "WebGL",
        language: "JavaScript",
        extensions: ["jQuery"]
    },

    /* -----------------------------------------------------
       WORLD
       ----------------------------------------------------- */

    world: {
        tileSize: 1,

        regions: [
            {
                id: "pleasure-dome",
                name: "Pleasure Dome"
            },
            {
                id: "ice-caves",
                name: "Ice Caves"
            },
            {
                id: "underground-forests",
                name: "Underground Forests"
            },
            {
                id: "gardens",
                name: "Gardens"
            },
            {
                id: "sacred-tunnels",
                name: "Sacred Tunnels"
            }
        ],

        layout: {
            primaryAxis: "north-south",
            connectedRegions: true,

            watercourse: {
                axis: "x",
                approximateCoordinate: 20
            }
        }
    },

    /* -----------------------------------------------------
       SPATIAL RULES
       ----------------------------------------------------- */

    spatial: {
        tileDimensions: {
            width: 1,
            height: 1,
            depth: 1
        },

        corridorWidth: 1,

        player: {
            fixedWorldOrigin: true,
            translateWorldInstead: true
        },

        collision: {
            source: "walkable-floor",
            blockOccupiedEnemyTiles: true
        },

        objects: {
            centeredOnTiles: true
        },

        walls: {
            constructAtExposedEdges: true
        }
    },

    /* -----------------------------------------------------
       MOVEMENT
       ----------------------------------------------------- */

    movement: {
        mode: "discrete-grid",

        translation: {
            forwardInput: "KeyW",
            backwardInput: "KeyS",
            tilesPerMove: 1
        },

        rotation: {
            leftInput: "KeyA",
            rightInput: "KeyD",
            degreesPerTurn: 90
        },

        frenzied: {
            modifiesMovementSpeed: false,
            modifiesMovementDistance: false
        }
    },

    /* -----------------------------------------------------
       CAMERA
       ----------------------------------------------------- */

    camera: {
        overview: {
            type: "OrthographicCamera",
            position: {
                x: 62,
                y: 86,
                z: 62
            },
            target: {
                x: 0,
                y: 0,
                z: -80
            },
            zoom: {
                minimum: 0.48,
                maximum: 1.65
            }
        }
    },

    /* -----------------------------------------------------
       MATERIAL PIPELINE
       ----------------------------------------------------- */

    materials: {
        source: "Meshys.ai",

        pipeline: [
            "source-map",
            "png-blob",
            "object-url",
            "decode",
            "threejs-texture"
        ],

        maps: {
            diffuse: true,
            specular: true,
            ambientOcclusion: true
        },

        cache: {
            scope: "game-session",
            persistent: false
        }
    },

    /* -----------------------------------------------------
       INPUT
       ----------------------------------------------------- */

    input: {
        supportedDevices: [
            "keyboard",
            "mouse",
            "touch",
            "gamepad"
        ],

        sharedMovementRules: true
    },

    /* -----------------------------------------------------
       GAMEPLAY
       ----------------------------------------------------- */

    gameplay: {
        frenzied: {
            modifiesIncomingDamage: true,
            modifiesOutgoingDamage: true,
            modifiesMovementSpeed: false,
            modifiesMovementDistance: false
        }
    }

});

/* ---------------------------------------------------------
   DEFAULT EXPORT
   --------------------------------------------------------- */

export default CORE_CONFIG;
