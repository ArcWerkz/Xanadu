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

This pager reproduces the canonical Spellbook catalogue assignment and records the defined effects of its contents. READ uniformly selects one available result from the book: one unlearned Player-eligible Spell or one unacquired Condition. A single Read grants one result, not both, and consumes the physical Spellbook. Doggo-exclusive Spells are not Player-eligible. If no eligible result remains, Read is rejected and the book is retained.

## Runtime status

- **Entice** — Connected through the Player Spell action route; uses a 20% success roll and remains bound to the affected enemy until it dies.
- **Embolden** — Connected; grants all living friendly Companions +1 damage during their next turn.
- **Burned** — Catalogue and acquisition are connected; its exploration/combat damage-over-time effect does not have a passive Condition runtime handler.

