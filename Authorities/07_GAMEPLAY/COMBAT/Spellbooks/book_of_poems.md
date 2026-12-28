# Book of Poems

## Spellbook entry

- **Catalogue ID:** `book_of_poems`
- **Spells:** Shadewalk, Falcon
- **Conditions:** Dissonance

## Condition

- **Dissonance** — Companion Yōma feel compelled to attack the Player. Low Chance (20%): on a Companion turn, a Yōma Companion may strike the Player for 1 damage. The effect lasts 2 turns.

## Runtime status

- **Shadewalk** — The Skill Ledger records encounter suppression, but its duration is undefined; unavailable.
- **Falcon** — The Skill Ledger records 2 damage plus one additional cast on the second turn. It is not included in the Player Action Validator's executable Spell set; unavailable through the Player Spell route.
- **Dissonance** — Connected. Each Yōma Companion has a 20% chance on its Companion turn to strike the Player for 1 damage; the effect lasts 2 turns.

## Catalogue boundary

This pager reproduces the canonical Spellbook catalogue assignment. READ uniformly selects one available result from the book: one unlearned Player-eligible Spell or one unacquired Condition. A single Read grants one result, not both, and consumes the physical Spellbook. A Condition result activates immediately on the Player while remaining recorded as acquired; expiry removes it from the acquired collection so it can be acquired again. Dog-exclusive Spells are not Player-eligible. If no eligible result remains, Read is rejected and the book is retained. This catalogue does not define the execution behavior of skills or Conditions. Dog's Form 13 Transfer is a separate Discipline-tab equip slot: drag a physical Spellbook into it to equip its Condition without READ acquisition. If a Spellbook lists multiple Conditions, the player selects one in an explicit choice prompt; Melancholy offers Befuddled or Confused, not both. Replacing an occupied slot requires Yes/No confirmation; Yes destroys the old equipped Spellbook and equips the incoming one, while No preserves both books. The selection and replacement-confirmation logic is connected; the Transfer interface is available in Dog's Discipline; this is separate from READ acquisition.

## Runtime duration clock

Dissonance is a negative condition applied to Yōma Companions; its duration advances on the Yōma-turn clock. Its 2-turn count and 20% Companion-turn trigger are unchanged. See the shared combat duration contract in [Combat.md](../Combat.md).
