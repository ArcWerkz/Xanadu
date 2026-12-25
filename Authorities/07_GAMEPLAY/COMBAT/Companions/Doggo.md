# Doggo

### Runtime implementation

Brace and automatic Hibernate are implemented in CORE and Skill Execution. Dog's Discipline presents only the BRACE command and, while Dog is hibernating, a live countdown to revival. Brace costs 1 MP, has a two-turn cooldown, and lasts two turns. It draws all enemy aggro to Dog but does not reduce incoming damage. While Brace is active, a Medium Chance (40%) fatal-survival check leaves Dog at 1 HP; if the check fails and Hibernate begins, he immediately uses Swipe before entering Stupor. Hibernate begins when Dog reaches 0 HP. During combat, Dog cannot attack and recovers 25% of MAX HP per Doggo turn; reaching 50% MAX HP immediately revives him and triggers a free Swipe. If battle ends first, he remains hibernating and recovers 1 HP per successful world movement step until he reaches 50% MAX HP, when he revives without an automatic action.


Doggo is the Player's bound Yōma companion. His Form and GP persist while he is absent. Doggo progression is expressed through Forms; no separate Doggo level progression is defined here.

## Form and GP evolution

Doggo has 16 form states, Forms 0–15, with 15 total evolutions. GP is capped by the current form's threshold. Reaching a threshold triggers one evolution immediately, resets GP to zero, and discards overflow from that award.

| Current form | GP required for next form |
|---|---:|
| 0 | 3 |
| 1 | 6 |
| 2 | 12 |
| 3 | 24 |
| 4 | 48 |
| 5 | 96 |
| 6 | 192 |
| 7 | 384 |
| 8 | 768 |
| 9 | 1,536 |
| 10 | 3,072 |
| 11 | 6,144 |
| 12 | 12,288 |
| 13 | 24,576 |
| 14 | 49,152 |
| 15 | Final form |

The GP threshold follows the same doubling progression throughout: the next-form threshold is 3 × 2^current form. Forms 8–14 continue that sequence.

## Known form names and progression features

| Form | Known name or feature |
|---|---|
| 0 | Pup |
| 1 | Dire Wolf |
| 2 | Greater Dire Wolf |
| 3 | Ancient Dire Wolf; Bite |
| 5 | Pester |
| 10 | Infuse |
| 15 | Shares Burden of Life |

Names for Forms 4 and 6–15, except where a feature is listed above, remain unspecified. Each Form Up increases Doggo maximum HP by 2; other existing form bonuses remain unchanged. Current HP is not automatically restored by a Form Up.

### Bite — Form 3

After the Player deals positive direct damage to a living enemy, Doggo deals 1 follow-up damage if Doggo is Form 3 or higher and is a living battle participant. Damage-over-time and companion damage do not trigger Bite.

### Pester — Form 5

Pester grants Doggo two additional action opportunities on the next turn. The passive is gated behind Form 5.

### Infuse — Form 10

Unlocks the **INFUSE INTO DOG** Inventory action for Onmyōji runs. When Doggo is present, alive, and has Infuse in his ability list, each Tarot or Lucky Tarot containing a valid Yōma skill can be selected individually. Infuse consumes one selected Tarot and adds its stored skill to Doggo's acquired commanded skills. Gnash, Swipe, and skills Doggo already knows are ineligible. Infuse does not restore HP or award GP; those are separate effects of **FEED DOG**.

### The Keenest Herald — Doggo Form 13

At Form 13, unlocks the **Transfer** capability for Onmyōji runs while Doggo is present. Its former Spellbook equip slot has been removed from Dog's Discipline; the Gameplay State/CORE transaction remains but has no current player-facing entry point. Drag a physical Spellbook from Inventory into this slot to equip one of its Conditions as Doggo's aura; READ acquisition is not required. A Spellbook with multiple Conditions opens a choice prompt listing each Condition. Melancholy therefore offers **Befuddled** or **Confused**, and the player equips exactly one. The equipped Spellbook leaves Inventory and is held by the slot. If the slot is occupied, the player receives a Yes/No replacement prompt. Yes destroys the previously equipped Spellbook and equips the incoming one; No leaves the current equipment and incoming Spellbook unchanged. The aura contributes while Doggo is present and follows the selected Condition's defined activation and duration rules. The existing Fuse Tarots capability and its current layout/behavior remain unchanged; Transfer adds a separate Spellbook slot.

### Shares Burden of Life — Form 15

When Onmyōji would otherwise suffer fatal damage, Doggo intervenes and forfeits his own life completely. Doggo is desummoned at 0 HP. This is a one-time explicit destruction rule. Doggo remains defeated; there is no immediate or post-victory restoration. Recovery is reserved for the future map-based special recovery room, whose mechanics remain undesigned.

### Brace — Dog's Discipline

Brace costs 1 MP, has a 2-turn cooldown, and remains active for 2 turns. While active, it draws all enemy aggro to Dog without reducing incoming damage. A Medium Chance (40%) fatal-survival check leaves Dog at 1 HP on success. If the check fails and Hibernate begins, he immediately counters with Swipe before entering Stupor.

### Hibernate — Dog's Discipline

Hibernate is automatic, not a commanded combat action. Reaching 0 HP immediately enters Stupor. During combat, Dog cannot attack and recovers 25% of MAX HP per Doggo turn. On reaching 50% MAX HP, he immediately revives and automatically uses Swipe without paying Swipe's normal HP cost. If battle ends before he revives, he recovers 1 HP per successful world movement step and revives upon reaching 50% MAX HP without an automatic action.

### Retired recovery mechanic

The former manual Onmyōji Purification Awaken / Hidden Potential recovery loop is retired.

### Scratch Fleas

Scratch Fleas is Doggo's initial/Form 1 passive. At the start of Doggo's companion slot, a 20% low-chance trigger makes him waste the entire turn grooming himself instead of taking an action. When triggered, it restores 1 MP, up to his 5 MP maximum, and independently has a 20% chance to restore 1 HP, up to his maximum HP (a 4% overall HP-restoration chance per Doggo turn).

## Runtime implementation status

- **Bite — Form 3:** Connected. After the Player deals positive direct damage to a living enemy, a living Doggo at Form 3 or higher follows with 1 damage. Companion damage and damage-over-time do not trigger Bite.
- **Pester — Form 5:** Connected. When Doggo uses Pester, it grants two additional action opportunities on his next Companion turn. Below Form 5, the action does not grant the bonus.
- **Infuse — Form 10:** Connected through Gameplay State; consumes the selected eligible Tarot/Lucky Tarot and teaches its stored Yōma skill.
- **Transfer — Form 13:** Connected through Gameplay State, CORE command logic, and the Dog's Discipline interface. The slot is visibly locked before Form 13. At Form 13, a physical Spellbook can be dragged into the slot without READ acquisition. Multi-Condition books present explicit Condition choices; Melancholy offers Befuddled or Confused. Replacing an occupied slot requires Yes/No confirmation; Yes consumes the incoming Spellbook and destroys the old equipped book, while No preserves both.
- **Shares Burden of Life — Form 15:** Design-defined but not implemented. Current CORE and Gameplay State contain no Form 15 fatal-damage interception or Doggo sacrifice handler.
- **Brace / Hibernate:** Connected. Brace costs 1 MP, lasts two turns, has a two-turn cooldown, redirects all enemy aggro, and has a 40% chance to leave Dog at 1 HP after a fatal hit. If the check fails, Swipe resolves before Hibernate. No damage reduction or Brace-expiry healing applies. Hibernate starts at 0 HP, restores 25% MAX HP per Doggo turn in combat, and revives at 50% MAX HP with an immediate free Swipe. Outside combat, it restores 1 HP per successful world step and revives at 50% MAX HP without an automatic action. The Dog's Discipline tab contains only Brace and a live Hibernation countdown.
- **Purification Awaken / Hidden Potential:** Retired as Doggo's recovery path; the automatic Hibernate cycle replaces it.
- **Scratch Fleas — Form 1:** Design-defined but not implemented. The current runtime does not contain its 20% turn-loss trigger or MP/HP restoration effect.
- **Subsume:** Connected through the Yōma Skill Execution Authority. **Safeguard** is registered as Doggo-exclusive access but has no execution handler and remains unavailable.

## Defeat and Tarot feeding

**Feed Dog** remains unavailable while Doggo is at 0 HP; the Gameplay State handler rejects feeding while defeated. Subsume does not restore a defeated Doggo. Fatal damage always enters Hibernate at 0 HP, with no survival roll. If battle ends before he reaches 50% MAX HP, Doggo remains hibernating and recovers 1 HP per successful world movement step until he revives at 50% MAX HP. The Form 15 Shares Burden of Life sacrifice remains a separate permanent-destruction exception.

## Tarot feeding and Infuse

- A regular Tarot stores exactly one ability from the affected Yōma and a Lucky Tarot also stores exactly one skill.
- **FEED DOG** consumes one Tarot: a regular Tarot restores 1 HP and grants +1 GP; a Lucky Tarot restores 2 HP and grants +3 GP. HP restoration is capped at Doggo's maximum HP. Feeding does not teach the stored skill.
- **INFUSE INTO DOG** is unlocked at Form 10. It consumes one selected Tarot or Lucky Tarot and teaches its stored canonical Yōma skill, adding that skill to Doggo's acquired commanded skills. Gnash, Swipe, and skills Doggo already knows cannot be inherited.
- Both actions operate on the selected Inventory item. Infuse requires an Onmyōji run, Doggo present and above 0 HP, and the Infuse ability in Doggo's ability list. The state authority validates the Tarot category, skill eligibility, and selection before consuming it.
- GP awards from feeding are processed against the current form's cap. An award that reaches the cap evolves Doggo once and does not carry overflow into the next form.

## Inspect coverage

When Doggo is an active party participant, the shared combat Inspect report includes his current condition and recognizable active effects. It describes his state in plain player-facing language without numerical values, internal status names, or technical design terminology. Inspect does not consume an action.

## Inherent Companion ability: Guard

- Guard is available to Doggo during his active Companion slot and is not a Yōma skill.
- Selecting Guard consumes Doggo's action for that slot; it is never selected autonomously.
- During the following enemy turn, incoming damage to Doggo is capped at 1 per hit. Guard expires at round end.

## MP

Doggo starts with 5/5 MP. Maximum MP is 5. Scratch Fleas restores 1 MP on the turn it triggers; MP cannot exceed the maximum.

## Combat skills and costs

Doggo's commanded turn exposes his innate **Gnash** and **Swipe**, every Yōma skill he has acquired through Tarot inheritance, and every Spellbook skill he has learned. All currently available commanded skills are presented in the active Doggo turn menu; the menu is not restricted to a fixed subset. Guard is a separate inherent Companion ability, not a Yōma skill.

| Skill | Cost |
|---|---|
| Gnash | 1 HP; cannot reduce Doggo below 2 HP |
| Swipe | 1 HP; cannot reduce Doggo below 2 HP |
| Pester | 1 HP; cannot reduce Doggo below 2 HP |
| Split | 1 HP; cannot reduce Doggo below 2 HP |
| Devour | 1 HP; cannot reduce Doggo below 2 HP |
| Encrust | 1 HP; cannot reduce Doggo below 2 HP |
| Roar | 1 HP; cannot reduce Doggo below 2 HP |
| Snipe | 1 HP and 1 MP; shared validation prevents HP falling below 1 |
| Needle Rain | 2 MP |
| Enshade | Cost unspecified |

### Subsume — Writhing Tome (Doggo-exclusive)

- Doggo latches onto one eligible enemy for 2 Enemy-phase turns.
- The target takes 1 damage during each of its Enemy-phase turns and loses that action.
- While latched, Doggo cannot act and cannot be targeted by hostile attacks.
- If the target dies while latched, Doggo returns to maximum HP and gains double damage for his next Companion turn.
- If the 2-turn latch expires without killing the target, Doggo and the enemy become available again; Doggo receives no death reward.
- Subsume is a Doggo Yōma skill, not a Player-cast Spell.
- The exact activation cost is unspecified.

## Spellbook Conditions and Transfer

The Keenest Herald grants the Transfer capability and one Spellbook equip slot in Doggo's Discipline tab. Transfer equips a physical Spellbook without READ acquisition. If a book lists multiple Conditions, the player chooses exactly one; Melancholy presents Befuddled and Confused as the two options. Replacing an occupied slot requires Yes/No confirmation; Yes destroys the old equipped Spellbook and equips the incoming one, while No changes neither item. The Dog's Discipline tab is now surfaced beside Dosa's Mystic Arts. Its Tarot Skills section contains the existing Fuse Tarots interface and the Transfer Spellbook slot. Transfer is visibly locked until Form 13; at Form 13, drag a physical Spellbook into the slot. Multi-Condition books present a choice, and replacing an occupied slot presents Yes/No confirmation. Yes consumes the incoming book and destroys the previous equipped book; No preserves both. Fuse Tarots retains its existing layout and behavior within this tab.

Condition effects currently recorded in the Skill Ledger:

- **Burned:** During exploration, the Player takes 1 damage per movement step for 3 steps; in combat, 1 damage per turn for 3 turns.
- **Befuddled:** The Player cannot use Player Class Abilities for 2 turns during combat.
- **Confused:** During combat only, Medium Chance (40%) for a Player attack to accidentally target a living friendly Yōma. If acquired in the field, it waits until the next combat encounter; if acquired during combat, it activates immediately. It lasts 2 combat turns once active.
- **Stalwart:** The Player receives 1 less damage for 3 turns in battle.
- **Frenzied:** Doubles damage dealt and damage received for 3 turns in battle.
- **Dissonance:** Companion Yōma feel compelled to attack the Player. Low Chance (20%): on a Companion turn, a Yōma Companion may strike the Player for 1 damage. The effect lasts 2 turns.
- **Temperance:** Restores 1 MP and advances the randomized encounter movement threshold twice as fast for 4 successful movement steps. It ends immediately when an encounter begins while active.
- **Curse Word:** Draws aggro to the caster and halves incoming damage for 2 turns.
- **Silenced:** Prevents the Player from using Spells and Subclass Skills for 2 turns.

These are the canonical Spellbook Condition descriptions. READ activates a Condition on the Player; timed effects expire and are removed from the acquired collection, allowing them to be read again. Confused waits for the next combat encounter and lasts its first 2 turns. Temperance lasts 4 successful movement steps and ends immediately when an encounter begins while it is active. Doggo's Transfer slot is a separate Spellbook-equipment path. An equipped Condition uses its defined activation and duration behavior; the equipped Spellbook remains associated with the slot while Doggo is present.

## Spellbook progression

Doggo receives one Spellbook-learning milestone at Forms 3, 5, and 8. Reaching a milestone records a pending learning in Gameplay State. The caller supplies the selected skill through `learnDoggoSpellbookSkill(skillId)`; the authority does not invent a random or automatic selection rule.

Eligible skills are the spells assigned in the Spellbook catalogue, excluding every entry in the Conditions column. A learned spell is recorded in Doggo's `acquiredSkills` and `spellbookSkills`, making it available through the existing commanded-skill access path. Duplicate learning is rejected. The two explicitly Doggo-exclusive spells are Safeguard and Subsume. Subsume has a connected execution handler as described above; Safeguard is registered for Doggo access but has no execution handler and remains unavailable.

### Spellbook catalogue

| Spellbook | Spells | Conditions |
|---|---|---|
| Romance | Entice, Embolden | Burned |
| Melancholy | Enthrall, Quickstep | Befuddled, Confused |
| Old Tale | Vigilance, Inspired | Stalwart |
| Devotional | Restore, Renew | Frenzied |
| Book of Poems | Shadewalk, Falcon | Dissonance |
| Modern Meditation | Samsara, Subjugation | Temperance |
| Loyal Companion | Safeguard *(Doggo-exclusive)* | — |
| The Irreverent Scholar | Instigate, Inspire | Curse Word |
| Writhing Tome | Subsume *(Doggo-exclusive)* | Silenced |

Physical Spellbook records can be added to Player inventory through `addSpellbookToInventory(spellbookId)` and queried through `getSpellbookInventory()`. READ uniformly selects one unlearned Player-eligible Spell or unacquired Condition from the selected book, then consumes it. Doggo-exclusive Spells are excluded. If no eligible result remains, the action is rejected and the book is retained. Form 13 Transfer is a separate equip operation: drag a physical Spellbook with a Condition into Doggo's Discipline slot without READ acquisition. If the book lists multiple Conditions, the player chooses one; Melancholy offers Befuddled or Confused. Replacing an occupied slot requires explicit Yes/No confirmation. Yes consumes the incoming Spellbook and destroys the previous equipped book; No preserves both. The Gameplay State transaction and CORE command protocol are connected. The Dog's Discipline tab presents the Transfer slot, Form 13 lock, Condition choices, and replacement confirmation.

## Open implementation details

- Names and evolved combat stats for forms not yet specified.
