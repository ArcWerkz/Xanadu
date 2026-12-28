# Old Tale

## Spellbook entry

- **Catalogue ID:** `old_tale`
- **Spells:** Vigilance, Inspired
- **Conditions:** Stalwart

## Spells

- **Vigilance** — For 1 turn, each incoming hit independently has a 50% chance to be dodged. The chance is rolled separately for every incoming hit.
- **Inspired** — For 2 turns, restores 1 MP per turn and grants +1 damage. The MP restoration and damage bonus share the same 2-turn duration.

## Condition

- **Stalwart** — The Player receives 1 less damage for 3 turns in battle.

## Catalogue boundary

This pager reproduces the canonical Spellbook catalogue assignment and records the defined effects of its contents. READ uniformly selects one available result from the book: one unlearned Player-eligible Spell or one unacquired Condition. A single Read grants one result, not both, and consumes the physical Spellbook. A Condition result activates immediately on the Player while remaining recorded as acquired; expiry removes it from the acquired collection so it can be acquired again. Dog-exclusive Spells are not Player-eligible. If no eligible result remains, Read is rejected and the book is retained. Dog's Form 13 Transfer is a separate Discipline-tab equip slot: drag a physical Spellbook into it to equip its Condition without READ acquisition. If a Spellbook lists multiple Conditions, the player selects one in an explicit choice prompt; Melancholy offers Befuddled or Confused, not both. Replacing an occupied slot requires Yes/No confirmation; Yes destroys the old equipped Spellbook and equips the incoming one, while No preserves both books. The selection and replacement-confirmation logic is connected; the Transfer interface is available in Dog's Discipline; this is separate from READ acquisition.

## Runtime status

- **Vigilance** — Connected; each incoming hit independently has a 50% dodge chance for 1 turn.
- **Inspired** — Connected; grants +1 MP per turn and +1 damage for 2 turns.
- **Stalwart** — Connected; reduces incoming Player damage by 1 for 3 combat turns.

## Runtime duration clock

Positive timed Player effects from this book, including Vigilance and Inspired, advance on Player returns. Stalwart uses the duration unit declared for its Condition in Skill Ledger **1.0.41**. The existing effect counts, per-hit Vigilance rolls, Inspired regeneration, and damage modifiers are unchanged.
