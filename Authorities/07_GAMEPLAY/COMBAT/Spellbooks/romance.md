# Romance

## Spellbook entry

- **Catalogue ID:** `romance`
- **Spells:** Entice, Embolden
- **Conditions:** Burned

## Spells

- **Entice — Low Chance (20%)** — Causes the targeted enemy to attack members of its own party. If no other targets are present, it attacks itself. The effect is bound to that enemy and persists until that enemy dies; it has no fixed turn duration.
- **Embolden** — All friendly Companions deal +1 damage during their next turn.

## Condition

- **Burned** — During exploration, the Player takes 1 damage per movement step for 3 steps. In combat, the Player takes 1 damage per turn for 3 turns.

## Catalogue boundary

This pager reproduces the canonical Spellbook catalogue assignment and records the defined effects of its contents. READ uniformly selects one available result from the book: one unlearned Player-eligible Spell or one unacquired Condition. A single Read grants one result, not both, and consumes the physical Spellbook. A Condition result activates immediately on the Player while remaining recorded as acquired; expiry removes it from the acquired collection so it can be acquired again. Dog-exclusive Spells are not Player-eligible. If no eligible result remains, Read is rejected and the book is retained. Dog's Form 13 Transfer is a separate Discipline-tab equip slot: drag a physical Spellbook into it to equip its Condition without READ acquisition. If a Spellbook lists multiple Conditions, the player selects one in an explicit choice prompt; Melancholy offers Befuddled or Confused, not both. Replacing an occupied slot requires Yes/No confirmation; Yes destroys the old equipped Spellbook and equips the incoming one, while No preserves both books. The selection and replacement-confirmation logic is connected; the Transfer interface is available in Dog's Discipline; this is separate from READ acquisition.

## Runtime status

- **Entice** — Connected through the Player Spell action route; uses a 20% success roll and remains bound to the affected enemy until it dies.
- **Embolden** — Connected; grants all living friendly Companions +1 damage during their next turn.
- **Burned** — Connected; deals 1 Player damage per successful exploration step for 3 steps and 1 damage at round end for 3 combat turns.

## Runtime duration clock

Burned is a negative condition on the Player and its combat duration advances after the Player completes a turn; its exploration duration remains measured in successful movement steps. Embolden remains a next-Companion-turn effect, not a Player-round duration. Entice remains target-bound until the affected Yōma dies.
