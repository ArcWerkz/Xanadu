"use strict";

/*
 * Central catalogue of audio assets.
 * Paths are relative to the runtime page's origin.
 * Add entries only when the corresponding asset has been committed.
 *
 * Gameplay-area ownership:
 *   frontEnd, player, battle, map, death
 * Each area may define music, sfx and ambience cue collections.
 */

export const AUDIO_MANIFEST = Object.freeze({
    frontEnd: Object.freeze({
        music: Object.freeze({}),
        sfx: Object.freeze({}),
        ambience: Object.freeze({})
    }),
    player: Object.freeze({
        music: Object.freeze({}),
        sfx: Object.freeze({}),
        ambience: Object.freeze({})
    }),
    battle: Object.freeze({
        music: Object.freeze({}),
        sfx: Object.freeze({}),
        ambience: Object.freeze({})
    }),
    map: Object.freeze({
        music: Object.freeze({}),
        sfx: Object.freeze({}),
        ambience: Object.freeze({})
    }),
    death: Object.freeze({
        music: Object.freeze({}),
        sfx: Object.freeze({}),
        ambience: Object.freeze({})
    })
});

export default AUDIO_MANIFEST;
