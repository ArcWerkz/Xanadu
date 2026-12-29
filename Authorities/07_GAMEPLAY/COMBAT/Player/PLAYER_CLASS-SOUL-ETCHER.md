# PLAYER CLASS DOSSIER — SOUL ETCHER

A soul-energy combatant who cultivates living flesh into persistent Companions through the Body Horror discipline and crystalline Homunculus Arts.

## Player abilities

These are shared Player capabilities, independent of class:

- **Inspect / Talk** — General Player ability.
- **Guard** — General Player ability.
- **Call / Dismiss** — General Player ability, available when at least one Charm is in Player inventory. Call summons the Yōma stored in a Charm into an empty Companion slot and costs 3 MP. Dismiss is the paired Player ability. Call does not consume Talismans or drain MP beyond its 3 MP cost. Charm durability is decremented once per battle in which that Charm is summoned; repeated summons in the same battle do not decrement it again. Finite Charms break after the battle in which their remaining charge reaches zero; Master Charms are permanent.

Call / Dismiss is not a class ability or subclass discipline skill. It remains independent of Dog's Companion recovery mechanics.

## Action Commands

These four commands are Soul Etcher's class Action Commands and appear in the same Player Combat Action Commands list as Dosa's Lantern and Mirror.

### Shoot
- The standard Player Shoot action.
- While Crystallize is active, each successful Shoot hit has a High Chance (75%) to fire one additional Shoot at the same target and an independent Medium Chance (40%) to Reverberate, causing Shoot to hit every living enemy. Follow-up hits use the existing Shoot damage and Crystallize hit effects; they do not recursively trigger additional follow-ups.

### Absorb
- **Target:** Randomly selects one living Companion other than the caster.
- **Effect:** Attempts to overwhelm the selected Companion with masses of flesh and teeth.
- **Success chance:** Medium Chance (40%) to kill the selected Companion.
- **On success:** The caster immediately recovers up to half the target's MAX HP, limited by the target's remaining HP. The caster then gains 1 HP at the start of each of its next 2 turns and Guard: incoming damage is capped at 1 per hit during the following Enemy turn. This protection expires at round end. It applies to the Player or Organelle caster without replacing regeneration. When the Player casts it, Gameplay State is authoritative for the Player's recovered HP; when an Organelle auto-casts it, that Organelle receives the recovery on its next 2 Companion turns. The selected Companion is only the kill target and receives no caster benefit. The target is removed through normal Companion-slot cleanup, including summoned Yōma and Soul Etcher clones.
- **On failure:** The caster takes 2 damage; the selected Companion receives no caster penalty.
- **Cost:** 0 MP.
- **Requirement:** At least one living Companion.
- There is no weakened-enemy condition or chance modifier.

### Point
- **With living Companions:** Commands every living Companion to immediately attack the selected enemy during the Player's turn. Each living Companion deals 1 damage.
- **Without living Companions:** Soul Etcher spends 1 HP; an Organelle is generated to strike the selected enemy for damage equal to half the Player's post-cost current HP. It enters a Companion slot after the Player's turn with Bio Resilience: temporary, non-subtractive HP equal to 50% of the Player's post-cost current HP. Unspent Bio Resilience HP expires at the start of the next Player turn; damage dealt to the temporary HP does not reduce the Organelle's underlying 2 HP. The Organelle then follows its normal growth, behavior, and expiry rules.
- **Cost:** 1 Player HP; requires at least 2 Player HP.

### Detonate
- **Availability:** Appears as a separate Action Command on the first Player return after the Primed Companions complete their next Companion turn.
- **Requirements:** Prime is active, at least one Player Crystal Facet remains, and at least one living enemy remains.
- **Effect:** Targets every living enemy. Each takes damage equal to the Player Crystal Facets consumed plus the number of Primed Companions that survived their Companion turn without dying while Primed. All Player facets are consumed. Each eligible surviving Primed Companion has a Low Chance (20%) to survive the explosion; each survivor independently has a 65% chance to bond into a Perfect Clone. A Companion that died while Primed is excluded even if restored before Detonate.
- **Cost:** No additional HP or MP; consumes the Player action and turn.

## Subclass disciplines

### Homunculus Arts

#### Homunculus Arts

##### Three-shard crystal
- The Discipline displays one three-facet Player crystal. Only successful Player Shoot hits and Perfect Clone Shoot hits generate Player Crystal Facets; each hit has a Low Chance (20%) while Crystallize is inactive and guarantees a facet while active. The same successful generation event applies an Enemy Crystal Stack to the struck living enemy. Player facets and enemy Stacks are distinct resources.
- The Player's Crystal Facets and an enemy's Crystal Stacks are separate resources. A successful Player Shoot or Perfect Clone Shoot hit can generate one Player facet and apply one Enemy Crystal Stack to the struck living enemy: Low Chance (20%) per hit while Crystallize is inactive, guaranteed while active. Player facets fill the three-shard crystal; Enemy Crystal Stacks build the target's Stun chance and are capped at three per enemy. Enemy stacks and their accumulated Stun chance expire two turns after their latest application.
- **Crystallize:** An active Discipline cast costing 1 MP. It opens a two-round application window measured by returns to Player control: it remains active through the first two complete Player turns after casting and expires on the third subsequent return to Player control, before that turn's action. During that window, every successful Player Shoot hit and Perfect Clone Shoot hit guarantees one Player Crystal Facet and one Enemy Crystal Stack on the struck living enemy, subject to the three-facet / three-stack caps. Each successful hit against an enemy also adds 10 percentage points to that enemy's cumulative Crystallize Stun chance; the chance is rolled on each hit, and a successful Stun resets that enemy's accumulated chance. Outside the window, successful Shoot hits have a Low Chance (20%) to generate a Player facet and apply an Enemy Crystal Stack, but do not gain Crystallize's stacking Stun chance. Enemy Crystal Stacks and their Stun buildup expire two turns after their latest application. When the Player's three-shard crystal reaches capacity, the next Shoot (Player or Perfect Clone) deals triple damage, then all enemy Crystal Stacks, accumulated Stun chances, and Player facets are cleared and Crystallize enters its normal cooldown. If capacity is not reached before the third subsequent return ends the window, all enemy Crystal Stacks, accumulated Stun chances, and Player facets are cleared and the same cooldown begins.
- Crystallize enters a one-Player-turn cooldown after its window ends or its triple-damage Shoot resolves. If the window reaches its natural duration, it expires at the third subsequent return to Player control, before the Player acts.
- **Process:** The Crystallize control becomes Process when at least one living enemy has 3 Crystal stacks. Process targets one fully crystallized enemy, kills it immediately, consumes its Crystal stacks, and releases healing mist that restores 3 HP to Soul Etcher and each living Companion. Healing respects a participant's maximum HP when one is defined.
- **Point interaction:** If Point targets an enemy with 3 Enemy Crystal Stacks, it clears the Player's accumulated Crystal Facets; it does not consume the enemy's Crystal Stacks. It then resolves the next living Companion in slot order. Perfect Clones are skipped. A Pound of Flesh is forced into Organelle; an Organelle is forced into Perfect Clone, using the normal stage values and Genetic Hardening calculation. If the next Companion is not a Soul Etcher flesh clone, it is killed immediately and receives no bonus. If both living Companion slots contain Perfect Clones, Soul Etcher instead restores 1 HP. Point costs 1 HP (minimum 2 current HP) and retains its Companion attack / no-Companion Organelle behavior.

##### Prime and Primed Detonation
- **Prime** is a Homunculus Arts Discipline skill. It costs 1 MP and does not consume the Player's turn. It primes all living Companions to retain their normal actions and deal +1 damage during their next Companion turn only. A Companion killed while Primed detonates for 1 damage to its attacker.
- On the first return to Player control after the Primed Companions complete their turn, **Detonate** appears as a separate Player Class Action Command. Point remains Point and retains its normal targeting and Companion-command effect while Prime is active.
- **Detonate** uses its own Action Command route and requires at least one Player Crystal Facet and at least one living enemy. It targets every living enemy. Each enemy takes damage equal to the Player Crystal Facets consumed plus the number of Primed Companions that survived their Companion turn without dying while Primed. A Companion that died while Primed is excluded even if restored before Detonate. All remaining Player facets are consumed. Each surviving Primed Companion then has a Low Chance (20%) to survive the explosion; each survivor independently has a 65% chance to bond into a Perfect Clone. A survivor that fails the bonding check remains in its current state.
- Prime remains the only Homunculus Arts Prime control and displays PRIMED while awaiting the Companion phase. Detonate appears in the Player Action Command menu when its availability conditions are met; Point's label and behavior do not change.
- **Re-Genesis:** A dynamic Action Command becomes available on that same first Player return after Prime's Companions have completed their turn, while Prime remains active and before Detonate is used, if Soul Etcher is at 50% HP or less and at least one living Soul Etcher flesh clone Companion remains. Using Re-Genesis consumes the Player's action and turn. Re-Genesis has an Inevitable Chance (100%) to consume every living Companion, killing each instantly. It then has a Medium Chance (40%) to consume one random living enemy, also killing it instantly. If an enemy is consumed, Soul Etcher loses all MP and is restored to maximum HP. Independently, a Medium Chance (40%) grants Bio Resilience equal to the consumed enemy's remaining HP immediately before consumption. If no enemy is consumed, Soul Etcher instead restores 50% of lost HP and gains no Bio Resilience. Re-Genesis consumes all living Companions whether or not an enemy is consumed.

### Body Horror

Body Horror is a living-flesh cultivation Discipline. Its interface is a heart glyph to the left of two growth slots.

#### Heart and growth-slot display
- The heart glyph represents Soul Etcher's current HP and updates whenever Player HP is lost or restored. Its upper-left corner shows a black `+` after a successful Player-cast Absorb or a white `−` after a failed Player-cast Absorb; before either outcome, no result glyph is shown. Any Player damage briefly flashes the white `−`, and any Player healing briefly flashes the black `+`, then the display returns to the latest Player-cast Absorb result marker.
- The two slots represent the HP and growth stage of up to two living flesh clones. Each occupied slot displays a stage glyph for Pound of Flesh, Organelle, or Perfect Clone.
- Clicking the heart costs 1 Player HP and overheals every living Companion by 1 HP, without a maximum-HP cap. It can be cast once per Player turn and does not consume the Player's turn.
- If no living Companion is present, the Heart triggers a special Split Off and creates an Organelle in a free Companion slot instead. The Heart remains available while no Companion is present, provided Soul Etcher has at least 2 HP.
- Passive Split Off HP loss is reflected by the heart; Split Off is not an Action Command.

#### Split Off — passive
- Automatically triggers at the start of the Player's turn, with a 1-Player-turn cooldown after each successful cast. The immediately following Player turn is skipped; Split Off can trigger again on the next Player turn.
- At Player-turn start, when the cooldown has expired and Soul Etcher has at least 2 HP, it sheds 1 Player HP. If a Companion slot is free, it immediately places one living Pound of Flesh with 1 HP into that slot. If both slots are occupied, it force-evolves the next eligible Soul Etcher flesh clone in Companion slot order by exactly one stage (Pound of Flesh to Organelle, or Organelle to Perfect Clone). If neither occupied Companion can evolve, Split Off does not trigger. An insufficient-HP check does not start or extend the cooldown. Split Off uses the same vacant-Companion-slot resolver as shared Charm Call, but does not invoke a Charm, consume MP or inventory, or consume the Player's action. The clone remains a normal Battle Authority Companion participant and is displayed in both its normal Companion slot and the mirrored Body Horror Discipline growth slot. It does not act or evolve until its scheduled Companion turn.
- Costs 0 MP and does not appear in the Player Action Command list.
- The Pound of Flesh occupies one Companion slot for 2 turns, then dissolves unless it evolves.

#### Pound of Flesh
- **HP:** 1.
- **Substantiate — passive:** At the start of its own Companion turn, has a Medium Chance (40%) to die. If it dies, its turn ends and it is removed through normal Companion death handling.
- **Wild Growth:** If Pound of Flesh survives its Substantiate check at the start of its own Companion turn, it immediately attempts Wild Growth with a High Chance (75%) to evolve into an Organelle. If Wild Growth fails, it remains at 1 HP and takes no attack action. Pound of Flesh has no Basic Attack.
- **Expiry:** Occupies a Companion slot for 2 turns before dissolving if it has not evolved.

#### Organelle
- **Starting HP:** 2; has no MAX HP cap.
- **Same-turn death:** If an Organelle dies during the same combat round in which it was summoned, the Player gains temporary Bio Resilience equal to the Organelle's maximum HP at death (tracked by its peak HP). This temporary HP is non-subtractive, absorbs incoming damage before underlying Player HP, and any unspent amount expires at the start of the next Player turn.
- **Expiry:** Reaching Organelle stage extends the clone's expiry by 1 turn.
- **Substitution:** Medium Chance (40%) to sacrifice itself and absorb the Player's next incoming damage instance instead of drawing aggro. This passive is shared by Pound of Flesh and Organelle; Perfect Clone does not have Substitution.
- **Absorb behaviour:** If another living Companion is present, High Chance (75%) to cast Absorb on its turn. The Organelle is the caster, so it receives the 2-turn regeneration on success or takes the 2-damage failure penalty.
- **Evolution:** On its next scheduled Companion turn after becoming an Organelle, makes one High Chance (75%) Perfect Clone evolution attempt, regardless of HP gained. That attempt uses the turn; it does not also cast Absorb that turn. If it fails, it proceeds with its normal behavior on later turns.

#### Perfect Clone
- **HP:** 5.
- **Persistence:** Removes the clone's expiry condition.
- **Companion-turn sequence:** First makes a Low Chance (20%) destabilization roll. If it destabilizes, it dies instantly and its turn ends. If it survives, it becomes a manually commanded Companion with exactly two actions: Shoot and Absorb. Shoot targets a selected living enemy and uses Genetic Hardening damage, Prime bonus, and Soul Etcher crystal / Crystallize hit effects. Absorb uses the existing random-other-Companion target and caster-benefit rules. The Shoot roll is not made after destabilization.
- **Genetic Hardening:** Gains +1 damage for every HP gained as an Organelle above 3 HP.

## Learned discipline skills

Additional skills may be learned into Homunculus Arts or Body Horror for a class or individual Player. They remain abilities of their discipline.

## Runtime status

- **Homunculus Arts** — Connected through Skill Pool, Skill Ledger, Player Class Combat Authority, CORE execution, Skill Execution Authority damage handling, and the Discipline tab. Successful Player Shoot and Perfect Clone Shoot hits are the only source of Player Crystal Facets: Low Chance (20%) while Crystallize is inactive and guaranteed while active. The same generation event applies an Enemy Crystal Stack to the struck living enemy, capped at three; Enemy Crystal Stacks and their Stun buildup expire two turns after their latest application. Crystallize is an active 1-MP Discipline cast with a window that remains active through two complete Player turns after casting and expires on the third subsequent return to Player control, cumulative +10 percentage points of Stun chance per successful hit against the same enemy (reset after a successful Stun), triple damage on the next Shoot after the Player crystal reaches capacity, full clearing of enemy stacks / Stun buildup and Player facets on resolution or expiry, and one-Player-turn cooldown. Process, Point's facet-clearing full-Crystal interaction, Prime, and the separate Detonate Class Action Command follow the rules above.
- **Shoot / Absorb / Point / Detonate** — Connected as Soul Etcher class Action Commands through Skill Pool, Skill Ledger, Player Class Combat Authority, CORE execution, and the shared Player Combat Action Commands list. Shoot deals its existing 1 base damage. Absorb randomly selects a living Companion other than its caster and has a Medium Chance (40%) to kill and remove that Companion through normal slot cleanup; success immediately restores up to half the target's MAX HP (capped by the target's remaining HP), then grants the caster +1 HP at each of its next 2 turns and Guard protection (1 maximum damage per hit during the following Enemy turn), while failure deals 2 damage to the caster. Player casts heal the Player; Organelle casts heal the Organelle. Point costs 1 HP (requires at least 2 current HP) and commands every living Companion to deal exactly 1 damage to the selected enemy. With no living Companion, it creates an Organelle that strikes for half the Player's HP after the cost, then enters a Companion slot after the Player turn.
- **Body Horror** — Connected. Interface Authority renders the polygonal Heart glyph and two stage/HP growth slots. The Heart shows the latest Player-cast Absorb result (`+` success / `−` failure), with no marker before an outcome; all Player HP loss briefly flashes `−` and all Player HP gain briefly flashes `+`, after which the Absorb result marker returns. The Heart tracks live Player HP and, when clicked, spends 1 Player HP to overheal every living Companion by 1 HP, without ending the Player turn; it can be used once per Player turn. If no Companion is present, it creates an Organelle through a special Split Off. Split Off sheds 1 Player HP at Player-turn start and creates Pound of Flesh when a slot is free; when both slots are occupied, it force-evolves the next eligible flesh clone in slot order by one stage. The participant-added update immediately fills both the matching normal Companion slot and mirrored Body Horror Discipline slot, but a newly created Pound cannot act until its scheduled Companion turn. Pound of Flesh resolves its 40% Substantiate death check, then a High Chance (75%) Wild Growth attempt immediately if it survives; a failed attempt leaves it alive at 1 HP with no attack action. Pound of Flesh and Organelle each have a 40% Substitution chance to sacrifice themselves and absorb the Player's next incoming damage instance; Perfect Clone has no Substitution. Organelle makes one High Chance (75%) Perfect Clone evolution attempt on its next scheduled Companion turn after becoming an Organelle; evolution takes priority over Absorb for that turn. If it fails, normal Organelle behavior resumes on later turns. Otherwise it may automatically Absorb when another living Companion exists. Perfect Clone has no expiry; on its own Companion turn it first makes a Low Chance (20%) destabilization roll and dies instantly on success. If it survives, it becomes a manually commanded Companion with exactly two actions: Shoot and Absorb. Shoot uses shared enemy targeting; Absorb retains its random-other-Companion target and caster-specific effects. All stages follow normal Companion death rules: reaching 0 HP immediately removes the clone participant and clears its Companion and mirrored Body Horror slots. The former low-health subsumption / corpse-creation behavior is retired.

## Class boundaries and source references

- Inspect / Talk, Guard, and Call / Dismiss are shared Player abilities.
- Shoot, Absorb, Point, and Detonate are Soul Etcher class Action Commands.
- Homunculus Arts and Body Horror belong to their respective subclass disciplines. Tarot Invocation is retained as a non-executable WIP Player-class concept in [WIP_PLAYER_CLASSES.md](./WIP_PLAYER_CLASSES.md). Body Horror's Split Off is a passive, not an Action Command. The Heart is a Discipline control, not an entry in the Player Combat Actions list.
- Learned Spellbook Spells remain separate Player Spell actions.
- See [Player.md](./Player.md) for shared Player rules, Spellbook data, stats, progression, and equipment; see the Charm Yōma dossier for Charm behavior and durability.

## Shared Player stats and progression

All Player classes use the same four primary stats. Each begins at **1**. These contributions apply to every class; class starting-stat allocations have not been assigned.

| Stat | Contribution per point |
|---|---|
| **WIT** | +0.5 Spell damage; +0.5 Discipline damage; +1 MAX MP for every 2 WIT |
| **SOUL** | +1 MAX HP; +0.1 MAX MP; +0.25 Companion damage |
| **HUMANITY** | +3 percentage points to ailment evasion for every 5 HUMANITY; +0.01% to favorable event outcomes |
| **MIGHT** | +0.25 Class Ability damage; +0.20 Discipline damage; +0.01% general damage reduction |

Stat damage contributions are additive flat amounts per stat point, not the former +0.10-per-point formula. Where multiple stats contribute to one category, their contributions are added together: Discipline damage receives both WIT and MIGHT. MAX MP contributions from WIT and SOUL are cumulative; WIT grants each full 2-point increment, while SOUL grants 0.1 MAX MP per point. The existing random per-level MAX HP / MAX MP gains and full resource restoration remain separate progression effects.

On each level-up, the Player receives all of the following:
- One randomly selected primary stat increases by **1–3**.
- Maximum HP increases by either **1 or 3**.
- Maximum MP independently increases by either **1 or 2**.
- Current HP and current MP are both restored to their respective new maximums.

The existing XP threshold remains **Player Level + (Dog Form × the lowest primary stat)**. These progression rules apply to every Player class.

## Shared Player Discipline interface construction

This class uses the shared Player interface process: Character Select selects the class, and each Player Discipline defined for this class receives its own peer tab in the fixed Discipline sidebar. The number and contents of tabs are class data, not a class-specific interface construction. Dosa is the proof of concept: Mystic Arts and Dog's Discipline are separate tabs; Occultism and Purification remain composed inside Mystic Arts. Hunter's Hound status is a separate Companion panel, not a Player Discipline tab. Character Select summaries are maintained in Interface Authority **1.27.16**; this dossier remains the detailed gameplay reference. Active canonical skill identities and structured class rules are registered in Skill Pool **1.3.20** and Skill Ledger **1.0.51**. See [Player.md](./Player.md) and [INTERFACE.md](../../../08_INTERFACE/INTERFACE.md) for the shared contract.


## Character Select reference
Character Select presents Soul Etcher as one selectable Player class. Its class card includes the starting stat profile, Shoot / Absorb / Point / Detonate Action Commands, and both peer Disciplines. Homunculus Arts includes the three-shard Player Crystal Facets, Enemy Crystal Stacks / Stun buildup, Crystallize / Process, Point's facet-clearing interaction, Prime, and the separate Detonate Action Command. Body Horror remains a separate Discipline with its Heart and clone-growth presentation. Character Select is informational beyond class selection; no individual Discipline is selected separately.

The current Character Select summary reflects the live Absorb recovery, Point's full-Crystal interaction under the Point class action, and the once-per-Player-turn Heart action. The shared Character Select window is sized to the available viewport and does not expose an internal scroll region. Its fixed bottom navigation places RETURN TO MAIN MENU at bottom-left and CONTINUE TO MAP SELECT at bottom-right. The class selector, starting stats, class actions, and all Discipline descriptions remain within the visible window.


## Body Horror Heart health display

The polygonal Heart is a live Player-health meter: its red blood fill scales with current HP relative to maximum HP. A white mechanical-counter readout (current / maximum) is overlaid without a surrounding border or frame. Clicking the readout invokes the Heart action: it costs 1 Player HP, can be used once per Player turn, and grants 1 HP beyond the normal maximum to every living Companion. If none are present, it creates an Organelle through a special Split Off. The Heart graphic itself is not a click target.

## Body Horror Heart rendering parity

The Heart is rendered as a styled inline SVG element using the same direct-child SVG pattern as the Homunculus Arts green crystal. It uses a responsive 230 px maximum width and intrinsic portrait aspect ratio; the HP meter fill, overlaid clickable current / maximum readout, feedback markers, and clone-slot wiring remain layered in the same Heart wrapper. The SVG is not converted to a CSS background image.


## Body Horror Heart HP ratio display

The Heart's white counter displays current Player HP divided by maximum Player HP as a normalized decimal from 0.00 to 1.00; 1.00 represents full health. The number and red blood fill share the same clamped ratio, ensuring they remain proportional. The accessible label provides the underlying current / maximum HP and percentage. The counter remains the clickable Heart control; it costs 1 Player HP, overheals all living Companions by 1 HP, and creates an Organelle if no Companion is present.


## Body Horror Heart six-decimal HP precision

The normalized Heart ratio is displayed to six decimal places: four primary digits followed by a smaller two-digit micro value. Together, the two visual parts represent one six-decimal normalized ratio (for example, 0.4625 with micro value 46 represents 0.462546). The blood fill and both readout parts derive from the same clamped Player HP / maximum HP ratio. The combined display remains the clickable HP-transfer control.

## Duration clock clarification

Crystallize's casting turn does not count toward its active duration. The window remains active through two complete Player turns after casting and expires on the third subsequent return to Player control, before the Player acts. Enemy Crystal Stacks and their accumulated Stun buildup remain a separate two-turn expiry rule; they do not inherit Crystallize's Player-return clock. Body Horror's Split Off is a different mechanic from hostile Yōma Split Off: Body Horror creates/evolves flesh Companions, whose Substantiate, evolution, and expiry remain tied to their own scheduled Companion behavior. Runtime clock and Bio Resilience contract: CORE_ENTRY **1.9.190**, Turn Authority **1.3.7**, Skill Ledger **1.0.51**.


## Perfect Clone command correction — implementation

Perfect Clone is no longer an automatic attacker. On its scheduled Companion turn it retains the 20% destabilization check; if it survives, it becomes a manually commanded actor with exactly two commands: **Shoot** and **Absorb**. Shoot uses shared enemy targeting and preserves Genetic Hardening, Prime damage, Player Crystal Facet generation, Enemy Crystal Stack application, and Crystallize follow-up behavior. Absorb retains its existing random-other-living-Companion selection and caster-specific success/failure effects. The automatic 75% Shoot roll and random enemy selection have been removed.

Interface Authority **1.27.27** exposes the two commands and routes Shoot through shared targeting. CORE_ENTRY **1.9.199** handles the manually selected action and advances the existing Companion sequence after resolution. Other Soul Etcher clone stages retain their existing autonomous growth and Organelle behavior.
