"use strict";

/*
 * Central catalogue of audio assets.
 * Paths are relative to the runtime page's origin.
 * Add entries only when the corresponding asset has been committed.
 */

export const AUDIO_MANIFEST = Object.freeze({
    music: Object.freeze({
        // exploration: Object.freeze({ src: "Assets/Audio/Music/Exploration/exploration.ogg" })
    }),
    sfx: Object.freeze({
        // footstep_stone: Object.freeze({ src: "Assets/Audio/SFX/Footsteps/stone_01.ogg" })
    })
});

export default AUDIO_MANIFEST;
