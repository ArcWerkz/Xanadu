# Doggo

Doggo is the Player's bound Yōma companion. His form, level, GP, and progression persist while he is absent. Doggo's form evolution and level progression are distinct references; their relationship is not specified here.

## Form and GP evolution

Doggo has 16 form states, Forms 0–15, with 15 total evolutions. GP is capped by the current form's threshold. Reaching a threshold triggers one evolution immediately, resets GP to zero, and discards overflow from that award.

| Current form | GP required for next form |
|---|---:|
| 0 | 3 |
| 1 | 6 |
| 2 | 12 |
| 3 | 24 |
| 4 | 48 |
| 5 | 96 |
| 6 | 192 |
| 7 | 384 |
| 8 | 768 |
| 9 | 1,536 |
| 10 | 3,072 |
| 11 | 6,144 |
| 12 | 12,288 |
| 13 | 24,576 |
| 14 | 49,152 |
| 15 | Final form |

The GP threshold follows the same doubling progression throughout: the next-form threshold is 3 × 2^current form. Forms 8–14 continue that sequence.

## Known form names and progression features

| Form | Known name or feature |
|---|---|
| 0 | Pup |
| 1 | Dire Wolf |
| 2 | Greater Dire Wolf |
| 3 | Ancient Dire Wolf; Bite |
| 5 | Pester |
| 10 | Infuse |
| 15 | Shares Burden of Life |

Names for Forms 4 and 6–15, except where a feature is listed above, remain unspecified. Evolved-form HP and damage values are also unspecified.

### Bite — Form 3

After the Player deals positive direct damage to a living enemy, Doggo deals 1 follow-up damage if Doggo is Form 3 or higher and is a living battle participant. Damage-over-time and companion damage do not trigger Bite.

### Pester — Form 5

Pester grants Doggo two additional action opportunities on the next turn. The passive is gated behind Form 5.

### Infuse — Form 10

Unlocks Onmyōji's ability to distill Tarot essence, gain GP, and make the Tarot's stored skill teachable. Tarot GP values and the existing Tarot skill-inheritance flow are recorded below; any additional Infuse interaction not defined by those rules remains open.

### The Keenest Herald — Doggo Level 13

Unlocks Onmyōji Transfer and grants one equipment slot for a Spellbook Condition. The Condition's combat passive remains active only while Doggo is present. Transfer moves one Spellbook Condition to Doggo as a permanently equipped combat passive. Doggo has one Condition equipment slot; transferring another Spellbook Condition replaces the previously equipped Condition. The passive is active only while Doggo is present. Individual Condition effects are defined in the Skill Ledger where supplied.

### Shares Burden of Life — Form 15

When Onmyōji would suffer fatal damage, Doggo intervenes and forfeits his own life completely. Doggo is desummoned and must be summoned again through the normal calling process. Doggo dies completely and is desummoned. The Player can then revive through the normal Player revival process. This is a one-time sacrifice, not a recurring HP payment or reusable damage-prevention effect. No separate recovery amount is specified.

### Scratch Fleas

Scratch Fleas is Doggo's initial/Form 1 passive. Doggo has a 20% low-chance trigger to waste his turn grooming himself.

## Tarot GP and skill inheritance

- Feeding a regular Tarot grants +1 GP; feeding a Lucky Tarot grants +3 GP.
- Each Tarot stores exactly one ability from the affected Yōma and is named for that skill (for example, Tarot: Gnash). A Lucky Tarot also retains exactly one skill.
- Feeding consumes one Tarot and grants GP; it does not itself grant the stored skill.
- The stored Yōma skill can be made teachable through Infuse and added to Doggo's acquired commanded skills. Doggo cannot inherit an innate skill or a skill he already knows.
- GP awards are processed against the current form's cap. An award that reaches the cap evolves Doggo once and does not carry overflow into the next form.

The exact reconciliation between the Form 10 Infuse unlock and the existing Tarot inventory command sequence remains an implementation detail; no alternate behavior is assumed here.

## Combat command: Guard

- Guard is an additional, player-selected ability available to Doggo during his active companion slot.
- Selecting Guard consumes Doggo's action for that slot; it is never selected autonomously.
- During the following enemy turn, incoming damage to Doggo is capped at 1 per hit. Guard expires at round end.

## Calling Doggo

- Doggo must currently be absent.
- Calling requires at least 1 MP and consumes all current Player MP.
- Doggo returns at full HP.
- His GP and current form are preserved.

## MP

Doggo starts with 6 MP and has a maximum of 6 MP. He restores 1 MP every 2 turns. Doggo spends MP for Yōma skills whose canonical costs require it.

## Spellbook Conditions and Transfer

The Keenest Herald grants one permanently equipped Spellbook Condition slot. Transfer places one Condition from a Spellbook onto Doggo; transferring another Condition replaces the currently equipped one. The Condition's combat passive is active only while Doggo is present.

Condition effects currently recorded in the Skill Ledger:

- **Temperance:** costs 1 MP per movement step and attracts enemies.
- **Curse Word:** draws aggro and halves incoming damage for 2 turns.
- **Dissonance:** prevents the Player from casting spells for 3 turns.
- **Burned, Befuddled, Confused, Stalwart, and Frenzied:** catalogue entries exist, but their effects are not yet defined in the ledger.

## Spellbook progression

Doggo receives one Spellbook-learning milestone at Forms 3, 5, and 8. Reaching a milestone records a pending learning in Gameplay State. The caller supplies the selected skill through `learnDoggoSpellbookSkill(skillId)`; the authority does not invent a random or automatic selection rule.

Eligible skills are the spells assigned in the Spellbook catalogue, excluding every entry in the Conditions column. A learned spell is recorded in Doggo's `acquiredSkills` and `spellbookSkills`, making it available through the existing commanded-skill access path. Duplicate learning is rejected. The two explicitly Doggo-exclusive spells are Safeguard and Subsume.

### Spellbook catalogue

| Spellbook | Spells | Conditions |
|---|---|---|
| Romance | Entice, Embolden | Burned |
| Melancholy | Enthrall, Quickstep | Befuddled, Confused |
| Old Tale | Vigilance, Inspired | Stalwart |
| Devotional | Restore, Renew | Frenzied |
| Book of Poems | Shadewalk, Falcon | Dissonance |
| Modern Meditation | Samsara, Subjugation | Temperance |
| Loyal Companion | Safeguard *(Doggo-exclusive)* | — |
| The Irreverent Scholar | Instigate, Inspire | Curse Word |
| Writhing Tome | Subsume *(Doggo-exclusive)* | — |

Physical Spellbook records can be added to Player inventory through `addSpellbookToInventory(spellbookId)` and queried through `getSpellbookInventory()`. The catalogue exposes the Conditions associated with each book. This data registration does not assign an unprovided reading effect or acquisition source.

## Open implementation details

- GP thresholds for Forms 8–14.
- Doggo's level progression and its relationship, if any, to form evolution.
- Doggo's starting/max MP and restoration rate.
- Scratch Fleas trigger frequency.
- Transfer's exact operation.
- Spellbook Condition effects and how the one granted equipment slot selects/equips one.
- The precise Form 10 Infuse command sequence.
- Shares Burden of Life recovery amount/formula.
- Names and evolved combat stats for forms not yet specified.
