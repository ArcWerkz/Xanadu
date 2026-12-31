"use strict";

/* Long-form scene beds live under ambience and carry their playback profile. */
const AMBIENCE_PROFILE = Object.freeze({
    volume: 0.18,
    fadeInSeconds: 1.1,
    fadeOutSeconds: 1.1
});
const ambienceCue = (src) => Object.freeze({ src, loop: true, profile: AMBIENCE_PROFILE });

export const AUDIO_MANIFEST = Object.freeze({
    frontEnd: Object.freeze({
        music: Object.freeze({}),
        sfx: Object.freeze({}),
        ambience: Object.freeze({
            plightOfTheNomad: ambienceCue("./Assets/Audio/FrontEnd/Ambience/plight%20of%20the%20nomad.wav")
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
            music: Object.freeze({}),
            sfx: Object.freeze({}),
            ambience: Object.freeze({
                shadowyFigures: ambienceCue("./Assets/Audio/Battle/Mob/Ambience/shadowy%20figures.wav")
            })
        }),
        stalker: Object.freeze({
            music: Object.freeze({}),
            sfx: Object.freeze({}),
            ambience: Object.freeze({
                trueForm: ambienceCue("./Assets/Audio/Battle/Stalker/Ambience/true%20form.wav")
            })
        }),
        boss: Object.freeze({
            music: Object.freeze({}),
            sfx: Object.freeze({}),
            ambience: Object.freeze({
                theUpperHand: ambienceCue("./Assets/Audio/Battle/Boss/Ambience/the%20upper%20hand.wav")
            })
        }),
        victory: Object.freeze({
            music: Object.freeze({}),
            sfx: Object.freeze({}),
            ambience: Object.freeze({
                fateOfTheNovice: ambienceCue("./Assets/Audio/Battle/Victory/Ambience/fate%20of%20the%20novice.wav")
            })
        })
    }),
    map: Object.freeze({
        music: Object.freeze({}),
        sfx: Object.freeze({
            interactions: Object.freeze({
                door: Object.freeze({
                    open: Object.freeze({}),
                    unlock: Object.freeze({}),
                    damage: Object.freeze({})
                }),
                chest: Object.freeze({
                    open: Object.freeze({}),
                    break: Object.freeze({})
                }),
                structure: Object.freeze({
                    falseWallBreak: Object.freeze({})
                }),
                candle: Object.freeze({
                    extinguish: Object.freeze({})
                })
            })
        }),
        ambience: Object.freeze({
            theLurkingBeast: ambienceCue("./Assets/Audio/Map/Ambience/the%20lurking%20beast.wav")
        })
    }),
    death: Object.freeze({
        music: Object.freeze({}),
        sfx: Object.freeze({}),
        ambience: Object.freeze({
            bitterWinds: ambienceCue("./Assets/Audio/Death/Ambience/bitter%20winds.wav"),
            pathToObscurity: ambienceCue("./Assets/Audio/Death/Ambience/path%20to%20obscurity.wav")
        })
    })
});
export default AUDIO_MANIFEST;
