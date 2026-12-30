> Branch audit: [Gameplay Code Discrepancy Register](../../../../CODE_DISCREPANCY_REGISTER.md).

# Dog

### Runtime implementation

- Canonical Companion actor ID and Gameplay State key: `dog`.
- Combat authority: `DOG_COMBAT`, implemented by `Authorities/07_GAMEPLAY/COMBAT/Companions/DOG_COMBAT_AUTHORITY.js`.
- Dog's turn phase, battle participant, state API, and interface routing use the `dog` identity. Gnash and Swipe retain their Yōma Ledger definitions; Embody is registered as a Dog-only Companion command.


Brace and automatic Hibernate are implemented in CORE and Skill Execution. Dog's Discipline presents the balance-colored wolf silhouette with a three-eye status glyph, the Form 5 TRANSFER interface, and—while Dog is hibernating—a live recovery display. Brace is listed in Dog's Combat Action menu, not the Discipline tab. The three eyes are open red eyes while Dog is awake and closed red eyes while he is hibernating. Brace costs 0 MP, has a 2-turn cooldown, and lasts 1 turn. While active, each positive damage instance taken by Dog has a Medium Chance (40%) to trigger an immediate free Swipe if Dog survives. If that reactive Swipe deals damage, it has a High Chance (75%) to trigger Great Hunt, followed by a separate High Chance (75%) to find a reward: a Mirror charge while Light dominates or a Lantern charge while Dark dominates. Found charges are added at the start of the next Player turn. Neutral balance yields no Great Hunt reward. Brace no longer provides its former Light healing or Dark Freeze effects. Brace does not redirect aggro, reduce damage, or prevent fatal damage; fatal damage enters Hibernate normally at 0 HP. During combat, Dog cannot attack while hibernating and recovers 25% of MAX HP per Dog turn; reaching 50% MAX HP immediately revives him and triggers a free Swipe. If battle ends first, he remains hibernating and recovers 1 HP per successful world movement step until he reaches 50% MAX HP, when he revives without an automatic action.


Dog is the Player's bound Yōma companion. His Form and GP persist while he is absent. Dog progression is expressed through Forms; no separate Dog level progression is defined here.

## Embody — Dog Command Action

Embody is a commanded Dog action alongside the Yōma Ledger versions of Gnash and Swipe. It requires Light or Dark to be dominant when activated and remains active until that dominance changes. While Light dominates, Dog restores 1 HP at the start of each Dog turn and gains additional damage equal to Player Humanity × 0.100. While Dark dominates, Dog gains +1 additional damage and loses 1 HP at the start of each Dog turn. The existing Dosa Dark-dominance package from Osmose remains separate and stacks with Dark Embody. Neutral balance cannot activate Embody.

## Form and GP evolution

Dog has 16 form states, Forms 0–15, with 15 total evolutions. GP is capped by the current form's threshold. Reaching a threshold triggers one evolution immediately, resets GP to zero, and discards overflow from that award.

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

Names for Forms 4 and 6–15, except where a feature is listed above, remain unspecified. Each Form Up increases Dog maximum HP by 2; other existing form bonuses remain unchanged. Current HP is not automatically restored by a Form Up.

### Bite — Form 3

After the Player deals positive direct damage to a living enemy, Dog deals 1 follow-up damage if Dog is Form 3 or higher and is a living battle participant. Damage-over-time and companion damage do not trigger Bite.

### Pester — Form 5

Pester grants Dog two additional action opportunities on the next turn. The passive is gated behind Form 5.

### Infuse — Form 10

Unlocks the **INFUSE INTO DOG** Inventory action for Dosa runs. When Dog is present, alive, and has Infuse in his ability list, each Tarot or Lucky Tarot containing a valid Yōma skill can be selected individually. Infuse consumes one selected Tarot and adds its stored skill to Dog's acquired commanded skills. Gnash, Swipe, and skills Dog already knows are ineligible. Infuse does not restore HP or award GP. **FEED DOG** is an Unstable Talisman action.

### The Keenest Herald — Dog Form 5

At Form 5, the **Transfer** transaction remains defined for Dosa runs while Dog is present. It can equip a physical Spellbook without READ acquisition, allows a choice among multiple Conditions (Melancholy offers **Befuddled** or **Confused**), and requires Yes/No confirmation before replacing an occupied slot. Yes destroys the previously equipped Spellbook and equips the incoming one; No preserves both. The Form 5 Transfer interface remains in Dog's Discipline. Fuse Tarots is a shared Inventory function for all Players and is not part of Dog's Discipline.

### Shares Burden of Life — Form 15

When Dosa would otherwise suffer fatal damage, Dog intervenes and forfeits his own life completely. Dog is desummoned at 0 HP. This is a one-time explicit destruction rule. Dog remains defeated; there is no immediate or post-victory restoration. Recovery is reserved for the future map-based special recovery room, whose mechanics remain undesigned.

### Brace — Dog Combat Action

Brace is a Dog Combat Action with a reactive-stance effect. It costs 0 MP, has a 2-turn cooldown, and remains active for 1 Player round. Each positive damage instance Dog takes while Brace is active has a Medium Chance (40%) to trigger an immediate free Swipe, provided Dog survives the hit. If the reactive Swipe deals damage, it has a High Chance (75%) to trigger Great Hunt; Great Hunt then has a separate High Chance (75%) to find a Mirror charge under Light dominance or a Lantern charge under Dark dominance. The charge is added at the start of the next Player turn. Neutral balance provides no Great Hunt reward. The former Light healing and Dark Freeze effects are removed. Brace does not redirect enemy aggro, reduce incoming damage, or protect Dog from fatal damage; fatal damage enters Hibernate at 0 HP.

### Hibernate — Dog's Discipline

Hibernate is automatic, not a commanded combat action. Reaching 0 HP immediately enters Hibernate, whether Brace is active or not. During combat, Dog cannot attack and recovers 25% of MAX HP per Dog turn. On reaching 50% MAX HP, he immediately revives and automatically uses Swipe without paying Swipe's normal HP cost. If battle ends before he revives, he recovers 1 HP per successful world movement step and revives upon reaching 50% MAX HP without an automatic action.

### Retired recovery mechanic

The former manual Dosa Purification Awaken / Hidden Potential recovery loop is retired.

### Scratch Fleas

Scratch Fleas is Dog's initial/Form 1 passive. At the start of Dog's companion slot, a 20% low-chance trigger makes him waste the entire turn grooming himself instead of taking an action. When triggered, it restores 1 MP, up to his 5 MP maximum, and independently has a 20% chance to restore 1 HP, up to his maximum HP (a 4% overall HP-restoration chance per Dog turn).

## Runtime implementation status

- **Bite — Form 3:** Connected. After the Player deals positive direct damage to a living enemy, a living Dog at Form 3 or higher follows with 1 damage. Companion damage and damage-over-time do not trigger Bite.
- **Embody — Dog command:** Connected. Dog can activate while Light or Dark dominates; the condition ends when that dominance shifts. Light restores 1 HP at the start of each Dog turn and adds Player Humanity × 0.100 to Dog's outgoing damage. Dark adds 1 outgoing damage and costs 1 HP at the start of each Dog turn. The separate Dark-dominant Osmose damage bonus and incoming reduction remain active and stack.
- **Pester — Form 5:** Connected. When Dog uses Pester, it grants two additional action opportunities on his next Companion turn. Below Form 5, the action does not grant the bonus.
- **Infuse — Form 10:** Connected through Gameplay State; consumes the selected eligible Tarot/Lucky Tarot and teaches its stored Yōma skill.
- **Transfer — Form 5:** The Gameplay State/CORE transaction remains connected, including physical Spellbook equip, Condition selection, and Yes/No replacement. The Form 5 Transfer interface remains available in Dog's Discipline.
- **Shares Burden of Life — Form 15:** Design-defined but not implemented. Current CORE and Gameplay State contain no Form 15 fatal-damage interception or Dog sacrifice handler.
- **Brace / Hibernate:** Both are connected. Brace costs 0 MP, has a 2-turn cooldown and 1-turn duration. Positive damage taken during Brace has a 40% chance to trigger a free Swipe if Dog survives. A damaging reactive Swipe has a 75% chance to trigger Great Hunt, followed by a separate 75% chance to find a Mirror charge under Light dominance or a Lantern charge under Dark dominance; the charge is added at the next Player-turn start. Neutral balance gives no reward. The former Light healing and Dark Freeze effects are removed. No aggro redirect, damage reduction, or fatal-hit protection remains. Hibernate restores 25% MAX HP per Dog turn in combat and revives at 50% MAX HP with an immediate free Swipe. Outside combat, it restores 1 HP per successful world step and revives at 50% MAX HP without an automatic action. Dog's Discipline presents the Light/Dark wolf silhouette with the three-eye Hibernation glyph, the live Hibernation recovery display, and the Form 5 Transfer interface. Brace appears in Dog's Combat Action list.
- **Purification Awaken / Hidden Potential:** Retired as Dog's recovery path; the automatic Hibernate cycle replaces it.
- **Scratch Fleas — Form 1:** Design-defined but not implemented. The current runtime does not contain its 20% turn-loss trigger or MP/HP restoration effect.
- **Subsume:** Connected through the Yōma Skill Execution Authority. **Safeguard** is registered as Dog-exclusive access but has no execution handler and remains unavailable.

## Dosa balance interaction — Gnash

When Dog is commanded by Dosa, Gnash reacts to the current dominant balance. Dosa Light and Dark are opposing values: gaining an amount on one side subtracts the same amount from the other, each is clamped from 0 to 5, and equal values are Neutral. Dominance is always determined by comparing the resulting values:

- **Dark dominant:** Gnash consumes all Dark balance and has a Low Chance (20%) to land a second hit. The second hit deals normal Gnash damage and does not charge Dog the 1 HP skill cost again. CORE combines both hit records in a new result object because Skill Execution results are immutable.
- **Light dominant:** Gnash consumes all Light balance. If the initial Gnash deals damage, a Low Chance (20%) restores 1 Player HP, up to maximum HP.
- **Balanced / Neutral:** Gnash works normally, with its ordinary damage and HP cost; it consumes no balance and gains no bonus effect.

A failed Gnash execution that falls back to Swipe does not consume Light or Dark. These are Dosa-specific Gnash interactions; the Yōma Ledger's base Gnash definition remains 2 damage and 1 Dog HP.

## Dosa Dark Balance interaction

While Dosa's Dark balance is greater than Light, Dog deals 1 additional damage per damage instance and takes 1 less damage per incoming enemy hit. This is a live balance check, not a timed Dog Condition. Dark-dominant Osmose also has a Medium Chance (40%) to strike one random living enemy for 1 damage at the start of each Enemy turn. When Light dominates, Osmose instead restores 1 Dog HP and 1 Dog MP in addition to its 2 Player HP bonus.

## Defeat and feeding

Tarot feeding is not a Dog action. **FEED DOG** consumes an Unstable Talisman: it restores 3 HP when Dog is alive or immediately awakens a Hibernating Dog at 50% MAX HP. A defeated Dog who is not Hibernating cannot be fed. Subsume does not restore a defeated Dog. Brace does not prevent or intercept fatal damage; fatal damage enters Hibernate at 0 HP regardless of Brace. If battle ends before he reaches 50% MAX HP, Dog remains hibernating and recovers 1 HP per successful world movement step until he revives at 50% MAX HP without an automatic action. The Form 15 Shares Burden of Life sacrifice remains a separate permanent-destruction exception.

## Feeding and Infuse

- A regular Tarot stores exactly one ability from the affected Yōma and a Lucky Tarot also stores exactly one skill.
- **FEED DOG — Unstable Talisman:** consumes one Unstable Talisman. A living Dog restores 3 HP; if Dog is Hibernating, he immediately awakens at 50% MAX HP. Feeding grants 1 GP, with a Medium Chance (40%) to grant 3 GP instead. GP remains subject to Dog's current Form cap and evolution rules.
- **INFUSE INTO DOG** is unlocked at Form 10. It consumes one selected Tarot or Lucky Tarot and teaches its stored canonical Yōma skill, adding that skill to Dog's acquired commanded skills. Gnash, Swipe, and skills Dog already knows cannot be inherited.
- Both actions operate on the selected Inventory item. Unstable Talisman feeding requires a Dosa run and Dog present; Dog may be alive or Hibernating. Infuse requires Dog alive and the Infuse ability in Dog's ability list. The state authority validates the item category and eligibility before consuming it.
- GP awards from feeding are processed against the current form's cap. An award that reaches the cap evolves Dog once and does not carry overflow into the next form.

## Inspect coverage

When Dog is an active party participant, the shared combat Inspect report includes his current condition and recognizable active effects. It describes his state in plain player-facing language without numerical values, internal status names, or technical design terminology. Inspect does not consume an action.

## Inherent Companion ability: Guard

- Guard is available to Dog during his active Companion slot and is not a Yōma skill.
- Selecting Guard consumes Dog's action for that slot; it is never selected autonomously.
- During the following enemy turn, incoming damage to Dog is capped at 1 per hit. Guard expires at round end.

## MP

Dog starts with 5/5 MP. Maximum MP is 5. Scratch Fleas restores 1 MP on the turn it triggers; MP cannot exceed the maximum.

## Dosa Mirror interaction

While Dosa has an available Mirror charge, each successful Dog hit against a living enemy advances Dosa's reflection strength from x1 to x3, then x6. The multiplier applies when the next incoming enemy hit against Dosa or Dog is split and reflected. This is a Dosa Action Command interaction; it does not change the damage or cost of Dog's own skills.

## Combat skills and costs

Dog's commanded turn exposes his innate **Gnash** and **Swipe**, every Yōma skill he has acquired through Tarot inheritance, and every Spellbook skill he has learned. All currently available commanded skills are presented in the active Dog turn menu; the menu is not restricted to a fixed subset. Guard is a separate inherent Companion ability, not a Yōma skill.

| Skill | Cost |
|---|---|
| Gnash | 1 HP; cannot reduce Dog below 2 HP |
| Swipe | 1 HP; cannot reduce Dog below 2 HP |
| Pester | 1 HP; cannot reduce Dog below 2 HP |
| Split | 1 HP; cannot reduce Dog below 2 HP |
| Devour | 1 HP; cannot reduce Dog below 2 HP |
| Encrust | 1 HP; cannot reduce Dog below 2 HP |
| Roar | 1 HP; cannot reduce Dog below 2 HP |
| Snipe | 1 HP and 1 MP; shared validation prevents HP falling below 1 |
| Needle Rain | 2 MP |
| Enshade | Cost unspecified |

### Subsume — Writhing Tome (Dog-exclusive)

- Dog latches onto one eligible enemy for 2 Enemy-phase turns.
- The target takes 1 damage during each of its Enemy-phase turns and loses that action.
- While latched, Dog cannot act and cannot be targeted by hostile attacks.
- If the target dies while latched, Dog returns to maximum HP and gains double damage for his next Companion turn.
- If the 2-turn latch expires without killing the target, Dog and the enemy become available again; Dog receives no death reward.
- Subsume is a Dog Yōma skill, not a Player-cast Spell.
- The exact activation cost is unspecified.

## Spellbook Conditions and Transfer

The Form 5 Transfer transaction remains in Gameplay State/CORE and is exposed through the Transfer interface in Dog's Discipline, with physical Spellbook equip, Condition choice, and Yes/No replacement rules retained. Dog's Combat Action list presents Brace. Dog's Discipline presents the live Hibernation recovery display, three-eye status glyph, and Transfer. Tarot fusion is available from the shared Inventory interface, independent of Player class.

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

These are the canonical Spellbook Condition descriptions. READ activates a Condition on the Player; timed effects expire and are removed from the acquired collection, allowing them to be read again. Confused waits for the next combat encounter and lasts its first 2 turns. Temperance lasts 4 successful movement steps and ends immediately when an encounter begins while it is active. Dog's Form 5 Transfer transaction remains recorded in Gameplay State/CORE and is exposed through the Transfer interface in Dog's Discipline.

## Spellbook progression

Dog receives one Spellbook-learning milestone at Forms 3, 5, and 8. Reaching a milestone records a pending learning in Gameplay State. The caller supplies the selected skill through `learnDogSpellbookSkill(skillId)`; the authority does not invent a random or automatic selection rule.

Eligible skills are the spells assigned in the Spellbook catalogue, excluding every entry in the Conditions column. A learned spell is recorded in Dog's `acquiredSkills` and `spellbookSkills`, making it available through the existing commanded-skill access path. Duplicate learning is rejected. The two explicitly Dog-exclusive spells are Safeguard and Subsume. Subsume has a connected execution handler as described above; Safeguard is registered for Dog access but has no execution handler and remains unavailable.

### Spellbook catalogue

| Spellbook | Spells | Conditions |
|---|---|---|
| Romance | Entice, Embolden | Burned |
| Melancholy | Enthrall, Quickstep | Befuddled, Confused |
| Old Tale | Vigilance, Inspired | Stalwart |
| Devotional | Restore, Renew | Frenzied |
| Book of Poems | Shadewalk, Falcon | Dissonance |
| Modern Meditation | Samsara, Subjugation | Temperance |
| Loyal Companion | Safeguard *(Dog-exclusive)* | — |
| The Irreverent Scholar | Instigate, Inspire | Curse Word |
| Writhing Tome | Subsume *(Dog-exclusive)* | Silenced |

Physical Spellbook records can be added to Player inventory through `addSpellbookToInventory(spellbookId)` and queried through `getSpellbookInventory()`. READ uniformly selects one unlearned Player-eligible Spell or unacquired Condition from the selected book, then consumes it. Dog-exclusive Spells are excluded. If no eligible result remains, the action is rejected and the book is retained. Form 5 Transfer remains a separate Gameplay State/CORE equip transaction: a physical Spellbook with a Condition can be equipped without READ acquisition, with explicit Condition choice and Yes/No replacement. The Form 5 Transfer interface remains available in Dog's Discipline.

## Open implementation details

- Names and evolved combat stats for forms not yet specified.


## Brace implementation status

Brace's current runtime matches the active design: 0 MP, 2-turn cooldown, 1-turn duration, 40% reactive Swipe after positive damage if Dog survives, and a damaging reactive Swipe can trigger Great Hunt (75% trigger chance, then a separate 75% chance to find a Mirror charge under Light or a Lantern charge under Dark at the next Player-turn start). The former Light heal and Dark Freeze effects are retired. Dog Guard and the old aggro/fatal-survival behavior are retired.

## Duration clock clarification

Dog's Subsume has two independent durations. Dog's own restraint is a positive Player-round effect and advances when Player control returns; the enemy's negative latch advances on the Yōma-turn clock. The two counters must not be merged: the target takes its defined damage and loses its own action while latched, and Dog becomes targetable/available again only when Dog's restraint expires (or the target dies and the existing death resolution releases him). Other Dog Companion-turn effects, including Brace and Hibernate recovery, remain on Dog's own turn. Player Spellbook Conditions retain their Player-turn or Player-return clock as declared in Skill Ledger **1.0.41**. Runtime: CORE_ENTRY **1.9.127**, Turn Authority **1.3.7**.


## Companion Press Turn action boundary

When Dog's scheduled Companion action begins, one icon is consumed from the shared Party Press Turn pool before the action resolves. Turn Authority publishes the pool update immediately; subsequent phase progression does not charge the same action again. A defeated or missing Companion has no action and does not consume an icon. A Companion action is rejected or skipped if the Party pool has no remaining icon; action interruptions and scheduled non-attack actions consume their action icon.
