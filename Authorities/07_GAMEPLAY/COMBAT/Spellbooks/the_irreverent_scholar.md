# The Irreverent Scholar

## Spellbook entry

- **Catalogue ID:** `the_irreverent_scholar`
- **Spells:** Instigate, Inspire
- **Conditions:** Curse Word

## Condition

- **Curse Word** — Draws aggro to the caster and halves incoming damage for 2 turns.

## Spells

- **Instigate** — The Skill Ledger records a Dog-targeted effect that doubles outgoing damage for 1 turn and incoming damage for 2 turns. It is not included in the Player Action Validator's executable Spell set; unavailable through the Player Spell route.
- **Inspire** — Its effect remains undefined in the Skill Ledger and it is unavailable.

## Runtime status

- **Instigate** — Effect data exists in the Skill Ledger, but no Player Spell execution route is registered.
- **Inspire** — Effect undefined; unavailable.
- **Curse Word** — Connected; directs ordinary enemy targeting to the Player and halves incoming damage for 2 combat turns.

## Catalogue boundary

This pager reproduces the canonical Spellbook catalogue assignment. READ uniformly selects one available result from the book: one unlearned Player-eligible Spell or one unacquired Condition. A single Read grants one result, not both, and consumes the physical Spellbook. A Condition result activates immediately on the Player while remaining recorded as acquired; expiry removes it from the acquired collection so it can be acquired again. Dog-exclusive Spells are not Player-eligible. If no eligible result remains, Read is rejected and the book is retained. This catalogue does not define the execution behavior of skills or Conditions. Dog's Form 13 Transfer is a separate Discipline-tab equip slot: drag a physical Spellbook into it to equip its Condition without READ acquisition. If a Spellbook lists multiple Conditions, the player selects one in an explicit choice prompt; Melancholy offers Befuddled or Confused, not both. Replacing an occupied slot requires Yes/No confirmation; Yes destroys the old equipped Spellbook and equips the incoming one, while No preserves both books. The selection and replacement-confirmation logic is connected; the Transfer interface is available in Dog's Discipline; this is separate from READ acquisition.

## Runtime duration clock

Curse Word's timed Player effect advances on Player returns as declared in Skill Ledger **1.0.41**. Instigate remains unavailable through the Player Spell route; its separate outgoing/incoming duration declarations do not make it executable.
