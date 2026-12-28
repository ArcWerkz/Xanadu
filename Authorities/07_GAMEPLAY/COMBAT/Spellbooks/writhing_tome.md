# Writhing Tome

## Spellbook entry

- **Catalogue ID:** `writhing_tome`
- **Spells:** Subsume
- **Conditions:** Silenced

## Exclusive access

Subsume is designated Dog-exclusive in the canonical catalogue.

## Condition

- **Silenced** — Prevents the Player from using Spells and Subclass Skills for 2 turns.

## Runtime status

- **Subsume** — Dog-exclusive and connected through the Yōma Skill Execution Authority. It is not a Player-cast Spell.
- **Silenced** — Connected; blocks Spells and Discipline Skills for 2 combat turns.

## Dog-exclusive skill — Subsume

Dog latches onto one eligible enemy for 2 Enemy-phase turns. The target takes 1 damage during each of its Enemy-phase turns and loses that action. While latched, Dog cannot act and cannot be targeted by hostile attacks. If the target dies while latched, Dog returns to maximum HP and gains double damage for his next Companion turn. If the latch expires without killing the target, both become available again and Dog receives no death reward. The exact activation cost is unspecified.

## Catalogue boundary

This pager reproduces the canonical Spellbook catalogue assignment. READ uniformly selects one available result from the book: one unlearned Player-eligible Spell or one unacquired Condition. A single Read grants one result, not both, and consumes the physical Spellbook. A Condition result activates immediately on the Player while remaining recorded as acquired; expiry removes it from the acquired collection so it can be acquired again. Dog-exclusive Spells are not Player-eligible. If no eligible result remains, Read is rejected and the book is retained. This catalogue does not define the execution behavior of skills or Conditions. Dog's Form 13 Transfer is a separate Discipline-tab equip slot: drag a physical Spellbook into it to equip its Condition without READ acquisition. If a Spellbook lists multiple Conditions, the player selects one in an explicit choice prompt; Melancholy offers Befuddled or Confused, not both. Replacing an occupied slot requires Yes/No confirmation; Yes destroys the old equipped Spellbook and equips the incoming one, while No preserves both books. The selection and replacement-confirmation logic is connected; the Transfer interface is available in Dog's Discipline; this is separate from READ acquisition.

## Runtime duration clock

Silenced is a negative condition on the Player and advances after the Player completes a turn. Dog's Subsume uses independent clocks: Dog's restraint advances on Player returns, while the target's negative latch advances on Yōma turns. The latch's existing two Enemy-phase-turn count, damage, action suppression, and death-release behavior remain unchanged.
