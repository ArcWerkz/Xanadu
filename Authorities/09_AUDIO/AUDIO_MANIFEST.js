"use strict";

/*
 * Central catalogue of committed audio assets.
 * Paths are relative to the runtime page's origin.
 * Music entries explicitly loop. SFX entries are one-shots by default.
 */

export const AUDIO_MANIFEST = Object.freeze({
    frontEnd: Object.freeze({
        music: Object.freeze({}),
        sfx: Object.freeze({}),
        ambience: Object.freeze({
            plightOfTheNomad: Object.freeze({
                src: "./Assets/Audio/FrontEnd/Ambience/plight%20of%20the%20nomad.wav",
                loop: true
            })
        })
    }),
    player: Object.freeze({
        music: Object.freeze({}),
        sfx: Object.freeze({
            movement: Object.freeze({ footsteps: Object.freeze({}) }),
            combat: Object.freeze({
                attacks: Object.freeze({}),
                status: Object.freeze({}),
                abilities: Object.freeze({}),
                reactions: Object.freeze({})
            }),
            equipment: Object.freeze({}),
            interaction: Object.freeze({})
        }),
        ambience: Object.freeze({})
    }),
    battle: Object.freeze({
        mob: Object.freeze({
            music: Object.freeze({
                shadowyFigures: Object.freeze({
                    src: "./Assets/Audio/Battle/Mob/Music/shadowy%20figures.wav",
                    loop: true
                })
            }),
            sfx: Object.freeze({}),
            ambience: Object.freeze({})
        }),
        stalker: Object.freeze({
            music: Object.freeze({
                trueForm: Object.freeze({
                    src: "./Assets/Audio/Battle/Stalker/Music/true%20form.wav",
                    loop: true
                })
            }),
            sfx: Object.freeze({}),
            ambience: Object.freeze({})
        }),
        boss: Object.freeze({
            music: Object.freeze({
                theUpperHand: Object.freeze({
                    src: "./Assets/Audio/Battle/Boss/Music/the%20upper%20hand.wav",
                    loop: true
                })
            }),
            sfx: Object.freeze({}),
            ambience: Object.freeze({})
        }),
        victory: Object.freeze({
            music: Object.freeze({
                fateOfTheNovice: Object.freeze({
                    src: "./Assets/Audio/Battle/Victory/fate%20of%20the%20novice.wav",
                    loop: true
                })
            }),
            sfx: Object.freeze({}),
            ambience: Object.freeze({})
        })
    }),
    map: Object.freeze({
        music: Object.freeze({
            theLurkingBeast: Object.freeze({
                src: "./Assets/Audio/Map/Music/the%20lurking%20beast.wav",
                loop: true
            })
        }),
        sfx: Object.freeze({}),
        ambience: Object.freeze({})
    }),
    death: Object.freeze({
        music: Object.freeze({
            bitterWinds: Object.freeze({
                src: "./Assets/Audio/Death/Music/bitter%20winds.wav",
                loop: true
            }),
            pathToObscurity: Object.freeze({
                src: "./Assets/Audio/Death/Music/path%20to%20obscurity.wav",
                loop: true
            })
        }),
        sfx: Object.freeze({}),
        ambience: Object.freeze({})
    })
});

export default AUDIO_MANIFEST;
