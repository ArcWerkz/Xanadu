# Melancholy

## Spellbook entry

- **Catalogue ID:** `melancholy`
- **Spells:** Enthrall, Quickstep
- **Conditions:** Befuddled, Confused

## Spells

- **Enthrall — Low Chance (20%)** — Causes the targeted enemy to attack its allies. If no other targets are alive, the affected enemy kills itself. The effect is bound to that enemy and persists until that enemy dies; it has no fixed turn duration.
- **Quickstep** — The Skill Ledger records a 4-tile forward warp that does not increment the movement-step counter. No Player Spell execution route is currently registered, so it remains unavailable.

## Conditions

- **Befuddled** — The Player cannot use Player Class Abilities for 2 turns during combat.
- **Confused** — During combat only, the Player has a Medium Chance (40%) of accidentally targeting a living friendly Yōma. If acquired outside combat, it waits until the next combat encounter; if acquired during combat, it activates immediately. It lasts 2 combat turns once active.

## Catalogue boundary

This pager reproduces the canonical Spellbook catalogue assignment and records the defined effects of its contents. READ uniformly selects one available result from the book: one unlearned Player-eligible Spell or one unacquired Condition. A single Read grants one result, not both, and consumes the physical Spellbook. A Condition result activates immediately on the Player while remaining recorded as acquired; expiry removes it from the acquired collection so it can be acquired again. Dog-exclusive Spells are not Player-eligible. If no eligible result remains, Read is rejected and the book is retained. Dog's Form 13 Transfer is a separate Discipline-tab equip slot: drag a physical Spellbook into it to equip one of its Conditions without READ acquisition. Because Melancholy lists two Conditions, the equip prompt presents **Befuddled** and **Confused** as explicit choices; the player selects one, not both. Replacing an occupied slot requires Yes/No confirmation; Yes destroys the old equipped Spellbook and equips Melancholy, while No preserves both books. The selection and confirmation logic is connected; the Transfer interface is available in Dog's Discipline; this is separate from READ acquisition.

## Runtime status

- **Enthrall** — Connected through the Player Spell action route; uses a 20% success roll and remains bound to the affected enemy until it dies.
- **Quickstep** — Its 4-tile forward-warp effect is recorded in the Skill Ledger, but no Player Spell execution route is registered; it remains unavailable.
- **Befuddled** — Connected; blocks Player Class Abilities for 2 combat turns. **Confused** — Connected; dormant after field acquisition, activates at the next combat encounter, and redirects attacks with Medium Chance (40%) for 2 combat turns; READ during combat activates it immediately. Transfer can equip either Condition from Melancholy, selected explicitly in the Condition-choice prompt.

## Runtime duration clock

Befuddled and Confused are negative conditions on the Player and advance after the Player completes a turn. Enthrall is target-bound to a Yōma and remains governed by its target-death rule rather than a fixed turn countdown. Their existing counts and effects are unchanged. See [Combat.md](../Combat.md).
