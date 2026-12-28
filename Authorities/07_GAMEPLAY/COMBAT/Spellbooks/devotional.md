# Devotional

## Spellbook entry

- **Catalogue ID:** `devotional`
- **Spells:** Restore, Renew
- **Conditions:** Frenzied

## Spells

- **Restore** — Costs 2 MP and restores 4 HP to the Player.
- **Renew** — Consumes one eligible friendly Yōma to restore 30% of the Player's maximum HP. Dog and other class-based Companions are ineligible targets.

## Condition

- **Frenzied** — Doubles damage dealt and damage received for 3 turns in battle.

## Catalogue boundary

This pager reproduces the canonical Spellbook catalogue assignment and records the defined effects of its contents. READ uniformly selects one available result from the book: one unlearned Player-eligible Spell or one unacquired Condition. A single Read grants one result, not both, and consumes the physical Spellbook. A Condition result activates immediately on the Player while remaining recorded as acquired; expiry removes it from the acquired collection so it can be acquired again. Dog-exclusive Spells are not Player-eligible. If no eligible result remains, Read is rejected and the book is retained. Dog's Form 13 Transfer is a separate Discipline-tab equip slot: drag a physical Spellbook into it to equip its Condition without READ acquisition. If a Spellbook lists multiple Conditions, the player selects one in an explicit choice prompt; Melancholy offers Befuddled or Confused, not both. Replacing an occupied slot requires Yes/No confirmation; Yes destroys the old equipped Spellbook and equips the incoming one, while No preserves both books. The selection and replacement-confirmation logic is connected; the Transfer interface is available in Dog's Discipline; this is separate from READ acquisition.

## Runtime status

- **Restore** — Connected; costs 2 MP and restores up to 4 Player HP.
- **Renew** — Connected; consumes one living friendly Charm Yōma and restores 30% of the Player's maximum HP. Dog and class-based Companions are rejected.
- **Frenzied** — Connected; doubles Player outgoing and incoming damage for 3 combat turns.

## Runtime duration clock

Frenzied remains a Player-applied combat Condition with its existing three-turn count and doubled outgoing/incoming damage. Condition countdowns use the clock declared in Skill Ledger **1.0.41**: negative Player conditions advance after the Player turn; positive timed Player effects advance on Player returns; Yōma-targeted negative conditions advance on Yōma turns.
