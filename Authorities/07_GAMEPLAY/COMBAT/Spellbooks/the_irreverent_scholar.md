# The Irreverent Scholar

## Spellbook entry

- **Catalogue ID:** `the_irreverent_scholar`
- **Spells:** Instigate, Inspire
- **Conditions:** Curse Word

## Condition

- **Curse Word** — Draws aggro to the caster and halves incoming damage for 2 turns.

## Runtime status

- **Instigate / Inspire** — Registered in the canonical catalogue but have no defined effects or connected execution handlers; unavailable.
- **Curse Word** — Catalogue and acquisition are connected; its aggro and damage-reduction effect does not have a passive Condition runtime handler.

## Catalogue boundary

This pager reproduces the canonical Spellbook catalogue assignment. READ uniformly selects one available result from the book: one unlearned Player-eligible Spell or one unacquired Condition. A single Read grants one result, not both, and consumes the physical Spellbook. Doggo-exclusive Spells are not Player-eligible. If no eligible result remains, Read is rejected and the book is retained. This catalogue does not define the execution behavior of skills or Conditions.
