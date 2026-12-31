"use strict";

/*
 * Central catalogue of committed audio assets.
 * Paths are relative to the runtime page's origin.
 *
 * Ownership: frontEnd, player, battle, map, death.
 * Battle encounter families: mob, stalker, boss.
 * Battle presentation cues (such as victory) remain separate.
 */

export const AUDIO_MANIFEST = Object.freeze({
    frontEnd: Object.freeze({
        music: Object.freeze({
            plightOfTheNomad: Object.freeze({
                src: "./Assets/Audio/FrontEnd/Music/plight%20of%20the%20nomad.wav"
                loop: true
            })
        }),
        sfx: Object.freeze({}),
        ambience: Object.freeze({})
    }),
    player: Object.freeze({
        music: Object.freeze({}),
        sfx: Object.freeze({}),
        ambience: Object.freeze({})
    }),
    battle: Object.freeze({
        mob: Object.freeze({
            music: Object.freeze({}),
            sfx: Object.freeze({}),
            ambience: Object.freeze({})
        }),
        stalker: Object.freeze({
            music: Object.freeze({}),
            sfx: Object.freeze({}),
            ambience: Object.freeze({})
        }),
        boss: Object.freeze({
            music: Object.freeze({}),
            sfx: Object.freeze({}),
            ambience: Object.freeze({})
        }),
        victory: Object.freeze({
            music: Object.freeze({
                fateOfTheNovice: Object.freeze({
                    src: "./Assets/Audio/Battle/Victory/fate%20of%20the%20novice.wav"
                loop: true
                })
            })
        })
    }),
    map: Object.freeze({
        music: Object.freeze({
            theLurkingBeast: Object.freeze({
                src: "./Assets/Audio/Map/Music/the%20lurking%20beast.wav"
                loop: true
            })
        }),
        sfx: Object.freeze({}),
        ambience: Object.freeze({})
    }),
    death: Object.freeze({
        music: Object.freeze({
            bitterWinds: Object.freeze({
                src: "./Assets/Audio/Death/Music/bitter%20winds.wav"
                loop: true
            }),
            pathToObscurity: Object.freeze({
                src: "./Assets/Audio/Death/Music/path%20to%20obscurity.wav"
                loop: true
            })
        }),
        sfx: Object.freeze({}),
        ambience: Object.freeze({})
    })
});

export default AUDIO_MANIFEST;
