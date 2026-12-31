"use strict";

/*
 * Canonical authored locomotion modifier definitions.
 * Shared by the Locomotion Tuner and Spatial runtime evaluator.
 */

export const LOCOMOTION_MODIFIER_DEFINITIONS = Object.freeze({
    wounded: Object.freeze({
        id: "wounded",
        label: "Wounded",
        description: "Protective, uneven movement under injury.",
        fadeInSeconds: 0.35,
        fadeOutSeconds: 0.55,
        controls: Object.freeze({ cadence: 0.78, stride: 1.12, impact: 0.72, sway: 0.78, stabilize: 0.72 })
    }),
    pressured: Object.freeze({
        id: "pressured",
        label: "Pressured",
        description: "Urgent movement under immediate threat.",
        fadeInSeconds: 0.2,
        fadeOutSeconds: 0.4,
        controls: Object.freeze({ cadence: 1.18, stride: 1.08, impact: 1.08, sway: 1.16, stabilize: 0.82 })
    }),
    exhausted: Object.freeze({
        id: "exhausted",
        label: "Exhausted",
        description: "Heavy, depleted movement.",
        fadeInSeconds: 0.6,
        fadeOutSeconds: 0.8,
        controls: Object.freeze({ cadence: 0.72, stride: 0.82, impact: 0.88, sway: 1.18, stabilize: 0.68 })
    }),
    injured_leg: Object.freeze({
        id: "injured_leg",
        label: "Injured leg",
        description: "Protective stride and reduced impact.",
        fadeInSeconds: 0.35,
        fadeOutSeconds: 0.65,
        controls: Object.freeze({ cadence: 0.86, stride: 0.76, impact: 0.64, sway: 1.24, stabilize: 0.76 })
    })
});

export default LOCOMOTION_MODIFIER_DEFINITIONS;
