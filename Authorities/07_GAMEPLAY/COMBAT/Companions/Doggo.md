# Doggo

Doggo is the Player's bound Yōma companion. His form and GP progression persist while he is absent.

## GP evolution progression

GP is capped by Doggo's current form. Reaching the current cap triggers the next evolution immediately. GP resets to zero for the new form; excess GP from the award that reaches the cap is not banked.

| Current form | GP cap to evolve |
| --- | ---: |
| 0 | 3 |
| 1 | 6 |
| 2 | 12 |
| 3 | 24 |
| 4 | 48 |
| 5 | 96 |
| 6 | 192 |
| 7 | 384 |
| 8 | Final form; no further GP cap |

There are eight evolution steps and nine form states (Forms 0–8).

## Tarot GP

- Feeding a regular Tarot grants +1 GP; feeding a Lucky Tarot grants +3 GP.
- Each Tarot stores exactly one ability from the affected Yōma and is named for that skill (for example, Tarot: Gnash). A Lucky Tarot also retains exactly one skill.
- Feeding consumes one Tarot and grants GP only; it does not grant the stored skill.
- Skill inheritance is performed through **Infuse**, when Doggo has learned that ability. Select a Tarot in Inventory and choose **Infuse into Doggo**; the Tarot is consumed and its Yōma skill is added to Doggo's acquired commanded skills. Doggo cannot inherit an innate skill or a skill he already knows.
- GP awards are processed against the current form's cap. An award that reaches the cap evolves Doggo once and does not carry overflow into the next form.

## Combat command: Guard

- Guard is an additional, player-selected ability available to Doggo during his active companion slot.
- Selecting Guard consumes Doggo's action for that slot; it is never selected autonomously.
- Until the end of the following enemy turn, incoming damage to Doggo is capped at 1 per hit. Guard expires at round end.

## Calling Doggo

- Doggo must currently be absent.
- Calling requires at least 1 MP and consumes all current MP.
- Doggo returns at full HP.
- His GP and current form are preserved.

## Spellbook progression

Doggo receives one Spellbook-learning milestone at Forms 3, 5, and 8. Reaching a milestone records a pending learning in Gameplay State. The caller supplies the selected skill through `learnDoggoSpellbookSkill(skillId)`; the authority does not invent a random selection rule.

Eligible skills are the 16 spells assigned in the Spellbook catalogue, excluding every entry in the Conditions column. A learned spell is recorded in Doggo's `acquiredSkills` and `spellbookSkills`, making it available through the existing commanded-skill access path. Duplicate learning is rejected. The two explicitly Doggo-exclusive spells are Safeguard and Subsume.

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

Physical Spellbook records can be added to Player inventory through `addSpellbookToInventory(spellbookId)` and queried through `getSpellbookInventory()`. The catalogue also exposes the Conditions associated with each book. This data registration does not assign an unprovided reading effect or acquisition source.

## Known forms

- Pup
- Dire Wolf
- Greater Dire Wolf
- Ancient Dire Wolf

The remaining form names and evolved-form HP/damage values are not yet specified.
