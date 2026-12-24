# Modern Meditation

## Spellbook entry

- **Catalogue ID:** `modern_meditation`
- **Spells:** Samsara, Subjugation
- **Conditions:** Temperance

## Condition

- **Temperance** — Restores 1 MP per movement step and attracts enemies to the Player.

## Runtime status

- **Samsara / Subjugation** — Registered in the canonical catalogue but have no defined effects or connected execution handlers; unavailable.
- **Temperance** — Catalogue and acquisition are connected; its movement-step MP restoration and enemy-attraction effects do not have a passive Condition runtime handler.

## Catalogue boundary

This pager reproduces the canonical Spellbook catalogue assignment. READ uniformly selects one available result from the book: one unlearned Player-eligible Spell or one unacquired Condition. A single Read grants one result, not both, and consumes the physical Spellbook. Doggo-exclusive Spells are not Player-eligible. If no eligible result remains, Read is rejected and the book is retained. This catalogue does not define the execution behavior of skills or Conditions.
