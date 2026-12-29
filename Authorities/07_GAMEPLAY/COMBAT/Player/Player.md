> Branch audit: [Gameplay Code Discrepancy Register](../../../../CODE_DISCREPANCY_REGISTER.md).

## Exploration Eye acquisition — runtime implementation

The Eye retains its existing glyph, cardinal readout, constrained camera look, and spring return. Holding it over an eligible registered object fills a separate acquisition tick-ring over 1,000 ms. Completion logs the target description and action instructions; release commits the target and exposes its action button. This does not change Player facing or movement-step accounting. The Eye remains unavailable in active combat/Talk.


## Exploration Eye interaction extension

The Eye remains a free-floating exploration control with its existing glyph, cardinal readout, constrained camera look, and spring return. Its registered target set now includes False Walls, False Candles, Booby Trapped Chests, Booby Trapped Doors, Magically Sealed Doors, all NPCs, and other world objects except ordinary walls, floors, and ordinary non-special candles. A separate tick-ring fills while the held Eye remains over an eligible target. Releasing after completion commits the target, returns the Eye to rest, and exposes its action button. The Event Log receives the object's information and interaction instructions. This does not change Player movement facing or count as a movement step. The Eye remains unavailable in active combat/Talk.


## Mercenary discipline runtime

Mercenary has two active disciplines: Combat Stim (Adrenaline and Sedative) and Bullet Arts (Craft Bullet, Fire Shot, Ice Shot). Bullet Arts holds a maximum of four abstract rounds in encounter-local combat state; it does not create physical inventory items. Mercenary's baseline Player Combat actions are Shoot and shared Guard. After at least one round is crafted, Fire Shot and Ice Shot become conditional Combat actions instead of normal Shoot; both consume one shared round. Two consecutive successful shots of the same element load the matching conditional Grenade; four matching shots fully charge it. Incendiary Grenade deals 3 immediate damage plus 1 damage per turn for 2 turns; Stasis Grenade deals 4 immediate damage plus 1 MP drain per turn for 3 turns. Full charge doubles grenade damage. Launching a grenade empties all remaining rounds and makes Craft Bullet unavailable for the next 2 Player turns. At zero rounds, normal Shoot returns. Combat Stim skills appear only in the Combat Stim Discipline tab. The Bullet Arts Discipline tab contains only the rifle/bullet graphics and Craft Bullet; no rifle or Discipline graphics appear in Player Combat actions. Craft Bullet sacrifices a turn, has a 40% chance to produce two rounds, and is hidden at capacity or during the post-grenade lockout. Adrenaline costs 0 MP, normally requires one Player turn to prepare; the subsequent normal cast does not consume ammunition and grants +1 Class Ability damage for 1 Player turn; only the red-rifle instant-cast variant consumes one round per cast and stacks damage. A red rifle makes Adrenaline instant-cast, overrides its active cooldown, and stacks +1 damage per cast up to 4×. The effect ends immediately when ammunition reaches zero. Sedative costs 0 MP; its success chance scales with current bullets (1 or fewer = Low 20%, 2 = Medium 40%, 3 or more = High 75%). A miss forfeits the next Player turn unless the rifle is blue. While blue, each Sedative attempt consumes 1 bullet and carries no missed-turn penalty. Bosses and Stalkers are excluded.

# PLAYER DOSSIER

### Dog's Discipline: Hibernate and Spellbook Transfer

Brace is a Dog Combat Action, not a Discipline action. It costs 0 MP, has a 2-Player-turn cooldown, and lasts 1 Player round. Each positive damage instance Dog takes while Brace is active has a Medium Chance (40%) to trigger a free Swipe if Dog survives. A damaging reactive Swipe has a High Chance (75%) to trigger Great Hunt, followed by a separate High Chance (75%) to find a Mirror charge under Light dominance or a Lantern charge under Dark dominance at the next Player-turn start. Neutral balance yields no reward. The former Light healing and Dark Freeze effects are retired. Brace does not redirect aggro, reduce damage, or prevent fatal damage. Hibernate is automatic at 0 HP: Dog recovers 25% MAX HP per Dog turn in combat and revives at 50% MAX HP with a free Swipe; outside combat he recovers 1 HP per successful world movement step and revives at 50% without an automatic action. Dog's Discipline presents the Hibernation state/recovery and Form 5 Spellbook Transfer.


## Player
The Player is the human-controlled combatant. The current class determines the class ability loadout and its Discipline catalogue. Every Player class follows the same construction: Character Select selects the class; the class catalogue supplies its class abilities and one or more named Disciplines; each Discipline is presented as its own peer tab in the fixed Discipline sidebar. The interface does not combine separate Disciplines into one panel or require a class-specific Character Select flow. A class with one Discipline receives one Discipline tab; a class with several receives one tab per Discipline. Dosa is the established proof of concept: Mystic Arts and Dog's Discipline are separate tabs, with Mystic Arts retaining its designed Occultism/Purification composition. Hunter's Hound status is a Companion panel, not a Player Discipline. Player Class Abilities appear in the Player's active-turn command menu. Character Select does not store or request an active Discipline. Player-level abilities remain distinct from class abilities and class Disciplines.

### Brawler combat actions and Stance Discipline

Brawler's only Player Combat actions are Pummel, Stinger, and Athletics. Pummel is a Player Action Command dispatched through the Player-sourced ability route; Stinger and Athletics are class-sourced combat actions validated through the dedicated Brawler combat-action registry. Grit, Release, and Grin are the three executable controls in Brawler's only Discipline, Stance. Pummel and Stinger are available in Neutral, Guard, and Killer; Athletics is available only in Neutral. Pummel replaces shared Guard for Brawler; Take Cover replaces shared Guard for Gambler; classes other than Brawler and Gambler retain shared Guard. Pugilism is a combat-action grouping, not a Discipline tab; Stinger is its only active skill. Roundhouse, Blitz, and Wild Instinct are retired and preserved only in WIP_PLAYER_CLASSES.md. Pummel rolls 0–3 damage once per cast (0 is a miss), costs 1 MP in Neutral or 1 Counter gauge charge in Guard, and has no resource cost in Killer. A hit has a 20% chance to grant an additional Player action and returns Killer to Neutral; a miss causes 1 recoil damage. Pummel damage inherits the active stance's outgoing modifier. Neutral Pummel has a 40% chance to apply Concussed, reducing the target's outgoing damage by 1 per stack for the rest of battle; the third stack ends the effect and resets its counter. Guard Pummel establishes Malice, which gains +1 Pummel damage per Guard turn and has a 20% chance to retaliate with Pummel when the Brawler is struck; Malice ends on its third stack or when Guard is left. Killer Pummel has a 20% chance to prepare Controlled Breathing: the next Skill costs 0 MP, and any miss among its hits clears that Skill's cooldown. The Stance tab displays Shield (Guard), Fist (Neutral), and Dagger (Killer) left-to-right; the active glyph is white and inactive glyphs are grey. It shows the live three-stage Guard Counter gauge (2 / 4 / 6 damage), positive effects in the left column and negative effects in the right. Athletics' remaining duration is shown there, but Athletics itself is activated from Player Combat.

### Runtime representation
The browser's first-person camera remains the Player's spatial representation; no separate Player scene object is created. Gameplay identity, condition, inventory, and progression remain owned by Gameplay State.

At fresh startup, an explicit authored Player Position takes precedence. If that marker is absent, World Instance uses the existing beige Player Room (`startRoom`) terrain placement as the fallback, choosing the available Player Room tile nearest the center of that room's footprint and facing north. No Player Room object is spawned or instantiated. The existing fixed start coordinate and nearest-walkable-cell fallback are used only when the map has no Player Room terrain. Session reset returns to this resolved initial position.

When an authored transition is activated, CORE locks movement, resolves the destination, replaces the active World Instance on the existing canvas, and rebinds Spatial, Geometry, Rendering, and Yōma Instance Authority to the new world. Map-authored Yōma and inspect targets are recreated, world materials are reapplied, and the camera is placed at the destination transition or authored Player start. A session reset returns to the destination map's authored Player start, not the transition arrival. The browser application does not reload, and CORE does not reset Gameplay State or session encounter counters. The World Map minimap reads its map geometry from World Authority's active map data rather than the startup `worldMap` asset, so the displayed floor updates after both UP/DN stairs and Area Transitions. Its redraw key includes map and floor identity as well as Player position.

The replacement operation can restore the previous map and Player position if destination construction or rebinding fails. Map-local runtime state is not yet saved independently: leaving and revisiting a map recreates its authored Yōma, manifestations, and room key-drop assignments. UP/DN stairs and Area Transition lines are rendered as simple in-world markers; their appearance is deliberately lightweight and can be refined separately. The Designer's Transition facing selector controls the trigger direction for Area Transitions and keeps generated stair pairs aligned.

### Player abilities
These are Player-level capabilities rather than Class or Discipline Abilities. Inspect / Talk and Call / Dismiss are shared by every class; shared Guard is replaced by Pummel for Brawler and Take Cover for Gambler.

- **Guard** — Shared Player Combat action for classes that retain it. Consumes the Player's action; incoming damage is capped at 1 per hit during the following Enemy turn. Guard expires at round end.
- **Inspect / Talk** — General Player interaction ability, independent of class. The persistent Inspect control remains available during Talk encounters and repeats the Talker's exact stored offering and current mood without changing either. The Talker's active-turn menu offers **Give**, **Refuse**, and **Attack**; the Old Hag also offers **Shop**, which opens her accessory storefront and returns to the same encounter. The Obelisk replaces those generic options with **Craft**, **Fuse**, **Distill**, and **Transmog**; these are world-NPC transactions, not Player Combat actions or class abilities. Give opens Inventory; only the exact requested offering resolves the encounter. Refuse ends negatively. Attack ends neutrally with the Talker's response to an attempted attack or skill; no attack or skill executes and no combat effects resolve. Companion turns remain suppressed.
- **Call / Dismiss** — Available when at least one Charm is in Player inventory. Call summons the Yōma stored in a Charm into an empty Companion slot and costs exactly 3 MP. It consumes no Talismans and does not drain MP beyond those 3. Dismiss is the paired Player ability. A physical Charm loses durability once per battle in which it is summoned; repeated summons in the same battle do not decrement it again. Finite Charms break after the battle in which their remaining charge reaches zero; Master Charms are permanent.

Call / Dismiss is independent of class and applies only to summoned Charm Yōma; it does not summon or restore Dog. CALL is presented inside each vacant Companion slot. Selecting it opens the available Charm Yōma in Inventory; the control is disabled when no Charm Yōma is present or the Player has less than 3 MP. A selected Charm is summoned into the specific vacant Companion slot whose CALL control was selected and consumes exactly 3 Player MP. Calls initiated from the Inventory without a slot selection use the first vacant Companion slot.

### Fixed party interface contract

- Every Player instance uses the same party HUD structure: one Player slot followed by Companion slot 1 and Companion slot 2. All three positions remain visible whether occupied or vacant.
- **Inspect** is a persistent interaction control positioned immediately above the Player slot. During combat it reassesses the live encounter and describes the Player, every active party member, and every enemy as fallen, near defeat, badly wounded, wounded, in good condition, or still standing; Hound in human form is described as unable to fight normally. Recognizable active effects are added in ordinary player-facing language. No numerical values, internal status names, or technical design terminology are exposed, and Inspect does not consume the Player's action. During a Talk encounter it repeats the Talker's exact stored offering and current mood; a Spellbook demand is identified by its specific name. It does not reroll the demand or change the encounter. Outside encounters, Inspect retains its normal world-inspection behavior.
- The Event Log is positioned directly beneath the minimap's default starting position; both retain independent placement and sizing. Its initial open height is 40px shorter than the previous default on desktop and narrow layouts; user resizing remains available.
- The World Map panel can be dragged by its title bar, resized from its native resize handle, and minimized to a draggable map glyph. Restoring the glyph returns the map panel to its previous position and dimensions.
- The World Map contains a compact status ticker along its lower edge, displaying Player Level, carried Key count, Gold, and the current location label (TOWER). The ticker remains visible on narrow layouts.
- The Discipline sidebar collapses horizontally to a narrow right-edge tab. The Player and Companion slots remain anchored to the lower-left corner at their existing dimensions and keep a fixed clearance on the right for the Discipline panel. Opening or collapsing the sidebar does not shift, resize, or reflow the party slots; no spacer elements are used.
- Class, Discipline, and Companion data populate these fixed positions; they never create, remove, reorder, or relocate the structural slots.
- The active actor's slot is highlighted. Its vertical command menu appears beside that slot and may overlap inactive slots.
- Hunter's Hound has its own commanded Companion turn. Its turn menu changes with its form: wolf form exposes Guard, Roar, and Swipe; human form exposes Guard and Eat, plus Revert once its HP gauge reaches 50%. Eat is exclusive to human form because wolf form cannot regenerate HP. The standard Companion slot displays Hound's name and HP/MP vitals like any other Companion. The Hunter's HUNT tab contains Bodyguard and Assault. Poach is a Player Combat action. A separate HOUND tab shows only Hound's active form silhouette, HP/MP vitals, and its active form risk: human form carries a risk of death; wolf form cannot regenerate HP normally. Hound's skills are not listed in the sidebar.
- The Player slot owns shared Inspect / Talk and Call / Dismiss access, the shared Guard action where applicable, and the current class's Player Combat actions and Class Abilities. Brawler uses Pummel and Gambler uses Take Cover instead of shared Guard. Changing class changes the available command entries, not the menu's placement or structure.
- The sidebar retains one fixed Discipline interface location and one shared construction pattern for every Player class. Named Disciplines receive peer tabs, with class-specific composition where a skill grouping is exposed as combat actions rather than a sidebar panel. Dosa establishes the pattern with MYSTIC ARTS and DOG'S DISCIPLINE as separate tabs; Mystic Arts itself keeps its Occultism/Purification wheel. Mercenary uses separate COMBAT STIM and BULLET ARTS tabs. Brawler has one STANCE tab; its Pugilism skills and Athletics are Player Combat actions, not additional Discipline tabs. Gambler and Soul Etcher retain their catalogue Discipline tabs. Hunter presents HUNT as its Discipline tab and HOUND STATUS separately as a Companion panel. Explanatory paragraph copy is omitted from Discipline panels; detailed rules remain in the class dossiers.
- A Companion slot displays that Companion's name and available vitals. Dog's active-turn menu exposes his innate Gnash and Swipe plus every acquired Yōma skill and learned Spellbook skill. Each Charm Yōma has an inherent, player-selectable Guard ability on its own Companion turn; its other profile skills may remain informational while its existing automatic action resolves. When Dog has 0 HP, his name and current HP / MP / GP remain visible but the normal status display is dimmed while he is hibernating. His recovery continues through combat turns or successful world movement steps, depending on whether a battle is active.
- A vacant Companion slot displays CALL in place of an occupant. CALL opens the Charm selection list; it is disabled if Inventory contains no Charm Yōma or Player MP is below 3.
- Companion identity, presence, and vitals are data assigned to the slots. They do not alter the Player/Companion slot order or the surrounding interface structure.

## Defeat, battle restart, and Options reset
- **Retry** restores the encounter's original opening participant state, including the Player's opening vitals and battle conditions, then begins again at round 1 in the Player phase. It does not carry forward the defeated state.
- **Return to Main Menu** opens a Yes / No confirmation. Yes resets the complete gameplay session, including Player identity and class selection, then calls `window.refresh()` when available or reloads the page to create a fresh runtime session and return to the Main Menu. No returns to the defeat screen without changing the session.
- **Options → Reset Run** is available during exploration or combat and opens its own Yes / No confirmation. Yes clears any active battle and resets run data, encounter/manifests, Charm registrations, cooldowns, and companion-turn state, then returns the Player to the current instance's authored starting position/facing. It does not change the selected class, leave the current instance, or reload the browser. No preserves the current run.

## Dosa
### Class abilities
- **Lantern** — 3 uses per battle. Deals 1 immediate damage and applies a 3-turn Burn; each tick deals 1 plus Dog's current missing MAX HP, with MIGHT scaling on the immediate hit and each tick.
- **Mirror** — 2 uses per battle. Protects against the next incoming enemy hit to Dosa or Dog by splitting damage in half and reflecting the other half. Dog's successful hits advance reflection strength x1 → x3 → x6.

### Disciplines
**Occultism**
- **Embalm** — Marks any living enemy for 2 turns and deals 1 base damage plus SOUL at each round end. If any damage source kills the enemy while the mark is active, it leaves an Unstable Talisman. Normal combat loot is unchanged. The Talisman expires after 5 successful movement steps once the battle has ended.

**Purification**
- **Purify** — Requires 5 Light charges, consumes all current MP and all 5 Light charges, and has a 3-Player-turn cooldown. Medium Chance (40%) to instantly kill one living enemy; independently, Low Chance (20%) to damage all living enemy Yōma and Dog for 50% of each target's MAX HP. If either effect kills an enemy Yōma, High Chance (75%) creates an implied automatic Bakaneko Coin byproduct (not an inventory item). During the single upcoming Enemy round, the first positive enemy damage instance that would leave Player HP below 20% MAX HP triggers one Medium Chance (40%) survival roll. On success, the Player cannot be defeated during that Enemy round; after all round-end effects resolve, restore HP to exactly 20% MAX HP if lower. The Coin dissolves after a failed roll, after a successful use, or unused when control returns to Player.
- **Osmose** — Costs 1 HP and 1 MP; restores 1 Lantern and 1 Mirror charge. When Light dominates, additionally restores 2 Player HP, 1 Dog HP, and 1 Dog MP. When Dark dominates, a 40% chance deals 1 damage to a random enemy at Enemy-turn start; Dog deals 1 more damage and takes 1 less damage.
- **Transmog** is retired from active gameplay and retained only as an unassigned, non-executable concept in [WIP_PLAYER_CLASSES.md](./WIP_PLAYER_CLASSES.md).

## Obelisk Talk economy

The Obelisk is a world-authored third Talk NPC. Its Craft / Fuse / Distill / Transmog commands are available to every Player class through the Talk encounter and shared Merchant panel; they are not Player Combat actions, learned abilities, or Discipline entries. Craft and Fuse spend Gold to create Tarots, Distill consumes a Tarot for healing, and Transmog exchanges a physical Spellbook + Tarot for a chance at an Accessory or unowned Spellbook. The Obelisk and its Safe Room are documented in the [canonical Obelisk dossier](../../TALK/Obelisk.md).

## Shared Inventory — Fuse Tarots

Fuse Tarots is available to every Player class from Inventory, outside battle. Drag two different regular Tarots, each containing one stored skill, into the two fusion slots. The preview displays both possible skills at equal 50/50 odds. FUSE consumes both inputs and creates one Lucky Tarot containing the randomly selected skill. Lucky Tarots cannot be used as inputs. Fusion is not a Player Discipline ability.

## Dog defeat and recovery
- Brace is a Dog Combat Action, not a Discipline action. It costs 0 MP, has a 2-Player-turn cooldown, and lasts 1 Player round. Each positive damage instance Dog takes while active has a 40% chance to trigger a free Swipe if Dog survives. A damaging reactive Swipe has a 75% chance to trigger Great Hunt, followed by a separate 75% chance to find a Mirror charge under Light dominance or a Lantern charge under Dark dominance at the next Player-turn start. The former Light healing and Dark Freeze effects are retired. Fatal damage enters automatic Hibernate at 0 HP.
- During combat, Dog recovers 25% MAX HP per Dog turn; reaching 50% MAX HP immediately revives him and triggers a free Swipe. After battle, he recovers 1 HP per successful world movement step until reaching 50% MAX HP and reviving.
- Dog's Discipline presents the live Hibernation recovery display and the Form 5 Transfer interface. Brace is a Dog Combat Action; Hibernate itself is automatic, not a selectable combat skill.
- Dog revives automatically at 50% MAX HP: during combat, he restores 25% MAX HP per Dog turn and immediately uses a free Swipe; after battle, he restores 1 HP per successful world movement step until he reaches the same threshold.

## Mercenary
A precision shooter who manages abstract elemental ammunition and uses combat stimulants.

- **Shoot** — 0 cost; deals 1 damage, cannot be blocked, and never misses. Normal Shoot returns when Bullet Arts ammunition is empty.
- **Conditional Grenade** — Two consecutive successful Fire Shots load an Incendiary Grenade; two consecutive successful Ice Shots load a Stasis Grenade. Incendiary deals 3 immediate damage plus 1 per turn for 2 turns; Stasis deals 4 immediate damage plus 1 MP drain per turn for 3 turns. Four matching shots fully charge the grenade and double its damage. Launch is free, affects all living enemies, empties all remaining rounds, and locks Craft Bullet for the next 2 Player turns.

**Combat Stim**
- **Adrenaline** — Costs 0 MP. Normally consumes one Player turn to prepare; the subsequent cast spends one Bullet Arts round and grants +1 damage to Class Ability skills while rounds remain. Red (Fire) rifle makes it instant, overrides cooldown, and stacks +1 damage per cast up to 4×. The effect ends immediately when the magazine reaches zero.
- **Sedative** — Costs 0 MP. Success chance scales with current Bullet Arts ammunition: 1 or fewer bullets = Low (20%), 2 = Medium (40%), 3 or more = High (75%). A miss forfeits the next Player turn unless the rifle is blue (Ice). While blue, each use consumes 1 bullet, whether successful or not, and a miss does not forfeit the next Player turn. Bosses and Stalkers cannot be targeted.

**Bullet Arts**
- **Craft Bullet** — Sacrifices the Player turn; crafts 1 abstract bullet with a Medium Chance (40%) to craft 2. Maximum capacity is 4; Craft Bullet is hidden at capacity.
- **Ruby // Fire Shot** — Costs 1 bullet; deals 2 damage and has a High Chance (75%) to inflict 1 Burn damage per turn for 2 turns.
- **Sapphire // Ice Shot** — Costs 1 bullet; deals 1 damage and has a Medium Chance (40%) to Freeze the target for 2 turns.
- Fire Shot and Ice Shot are both available while at least one bullet remains; they share the same four-round supply and replace normal Shoot until it is empty. The combat display shows a sniper-rifle silhouette and four gold-fillable receptacles. The rifle remains red after Fire Shot or blue after Ice Shot, reflecting the last elemental shot fired.

## Hunter
A marksman whose Mark coordinates damage from Charm Yōma and companions.
- **Mark** — 0 cost; 2-turn cooldown and 2-turn duration. Marks one enemy; Charm Yōma and companions deal +1 damage to it.
- **Shot Correction** — Temporary 0-cost class ability while Mark is active. Concentrates and queues a shot at the marked enemy; it fires at the start of Hound's next turn, before Hound acts. The shot receives Mark's +1 Companion bonus and adds +1 damage per hit, in addition to Shoot's normal base damage and MIGHT. It does not change Shoot.
- **Shoot** — 0 cost; deals 1 damage, cannot be blocked, and does not miss.

**Companion: Hound**
The Hound is a large werebeast and technically a Yōma. It is a Hunter-controlled Companion that occupies one fixed Companion slot and displays its own vitals. Hound takes a Hunter-commanded Companion turn. In wolf form it can Guard, Roar, and Swipe; at 0 HP it changes to a small human girl and can only Guard and Eat until the Hunter chooses Revert. Eat is exclusive to human form because wolf form cannot regenerate HP. It silently scouts, stalks, clears obstacles, and goads targets into the Hunter's sights.

Hound baseline: 12 HP, 8 MP, 0 GP; cannot evolve; levels like a human Player and takes on human STATs. Hound has its own progression and does not learn new Yōma skills like Dog.
- **Wolf form:** The wolf-head silhouette is filled red according to Hound's HP. Its commanded turn offers Guard, Roar, and Swipe.
- **Human form:** Hound enters this form automatically at 0 HP; the portrait becomes a small girl's head silhouette, with the same HP gauge filling it as Hound recovers. Human Hound cannot attack and can only Guard or Eat.
- **Revert:** At 50% of maximum HP, Revert becomes available on Hound's turn. The Hunter chooses when to revert; reaching the threshold does not force it. Reverting at full HP grants +2 damage and +1 HP regeneration for 2 Hound turns.
- **Eat** — Human-form only. High Chance (75%) to deal 1 damage to any living enemy and leech up to 3 Hound HP and 1 Hound MP. The enemy is not consumed.
- **Roar / Swipe** — Wolf-form Hound Yōma skills; consult the Yōma Ability Ledger for their definitions.

The Hunter's **Hunt** discipline is separate from Hound's Companion skill set:
- **Bodyguard** — Costs 2 Hunter MP. Takes the next blow intended for Hunter; damage is transferred to Hound.
- **Assault** — Costs 1 Hunter MP. Attacks Hunter's indicated target for 2 damage; +1 damage while Mark is active on that target.

**Poach** is a Hunter Player Combat action, not a Hunt Discipline ability. It costs 1 Hunter MP and has a Medium Chance (40%) to instantly kill a target other than a Boss or Stalker. Failure forfeits the next Player turn. After a kill, it has an independent Medium Chance (40%) to collect a Hide and a Low Chance (20%) to also collect a Tarot. Hides are individual items with the source Yōma's physical size, displayed as size-specific glyphs in a 3×3 Hunt Collection. At 9/9, Poach is unavailable until a Hide is sold to the Merchant for 10 Gold.

## Brawler
A stance-based close-combatant whose Stance Discipline presents Neutral, Guard, and Killer status. Neutral is the default. **Grit** activates Guard; **Release** returns to Neutral and clears all ongoing conditions affecting the Brawler, regardless of source; **Grin** activates Killer. Release is disabled in Neutral.

- **Neutral** — No stance damage bonus or penalty. Athletics is an activated Player Combat action available only in Neutral. It consumes the Player action and lasts 2 turns, granting a Low Chance (20%) to completely evade each incoming enemy hit. The first non-evaded enemy hit during an Athletics activation triggers Stage 1 Counter (2 damage). The second non-evaded enemy hit triggers a separate Counter: Stage 1 (2 damage), with a Medium Chance (40%) to become Stage 2 (4 damage). Each of the first two hits triggers its own Counter; later hits during that activation do not trigger another. Athletics remains active for its remaining duration. It is not automatic at battle start.
- **Guard** — Every positive incoming hit from any source passes through a 3-point damage gate: 3 damage or less becomes 1 applied damage; damage above 3 has 3 subtracted (applied damage = total − 3). Each damaging hit that gets through the gate adds exactly 1 Counter gauge stage, up to 3/3, regardless of hit amount or source. When the gauge reaches 3/3, the full 6-damage Counter automatically targets the incoming enemy source (or the default living enemy if the source is not an enemy), then returns Brawler to Neutral and starts a 2-turn Guard cooldown. The automatic Counter removes Guard stance, Athletics, and Malice; unrelated ongoing conditions remain. Guard costs 1 HP per turn to maintain. Outgoing attacks deal 1 less damage, with the penalty increasing by another 1 each turn Guard remains active; Counter damage is exempt. Counter stages deal 2 / 4 / 6 damage. At 3/3, the full 6-damage Counter triggers automatically against the incoming enemy source (or the default living enemy if the source is not an enemy), returns Brawler to Neutral, and starts a 2-turn Guard cooldown.
- **Killer** — Takes 2 additional damage from all sources and gains +0.01 outgoing damage per enemy recorded in the Status Kills tracker. A single hit reaching 5+ damage after Killer's incoming penalty is redirected to MP instead of HP and returns Brawler to Neutral.

**Pugilism** — Stinger appears in the Player Combat action menu, not a separate Pugilism tab. Roundhouse and Blitz are retired. Pummel and Stinger are available regardless of whether Brawler is in Neutral, Guard, or Killer stance. Athletics is also a Player Combat action, but is Neutral-only.
- **Stinger** — Costs 1 MP. Fires four rapid jabs at random living enemies. Each jab has a Low Chance (20%) to hit and a Medium Chance (40%) to deal double damage. Base damage is 1; each successful hit increases the base damage of subsequent jabs by 1. Pierces enemy resistance.

## Gambler
A risk-oriented combatant using deception, firearms, wagers, and chamber effects.
- **Bluff** — WIP-only; removed from the active Gambler ability catalogue. See WIP_PLAYER_CLASSES.md.
- **Shoot** — 0 cost; deals 1 damage, cannot be blocked, and does not miss.
- **Coin Toss** — Cost: 5 Gold and 1 MP; 50/50 result lasts 2 turns.
  - **Heads:** Shoot gains +1 damage; each successful shot drains 1 HP.
  - **Tails:** Retains its 50% secondary escape chance and does not impose a Shoot damage penalty. Whenever Gambler actually takes positive damage, whether or not Take Cover was active, CORE automatically applies this Tails effect without a cast or extra Player action.
- **Take Cover** — Gambler-only Player Combat action replacing shared Guard; 0 MP, Medium Chance (40%) to evade the next positive incoming damage instance, including DOT, and a 1-turn cooldown. It is consumed on the attempt whether the evade succeeds or fails. Whenever Gambler actually takes positive damage, whether or not Take Cover was active, CORE automatically applies Coin Toss Tails' secondary escape effect without a cast or extra Player action and puts the normal Coin Toss skill on a 1-turn cooldown, preventing another manual Coin Toss on the next Player turn.

**Miser**

The Gambler-only Haggle / Bribe / Extort discipline is documented in the [Miser path dossier](./Classes/GAMBLER/miser.md).
- **Haggle** — Costs 1 HP and 1 Gold. Lasts 1 turn and halves Gambler Class Ability skill costs.
- **Bribe** — Executable Miser ability. Offers exactly 333, 666, or 999 Gold directly from `player.gold`; the full selected offer must be affordable and is spent on both success and failure. Tiers: 333 gives Unit 40% / Swarm 20% / Stalker 0%; 666 gives Unit 75% / Swarm 40% / Stalker 20%; 999 gives Unit 100% / Swarm 75% / Stalker 20%. Scale the tier chance by current HP / maximum HP. Bosses and other categories are ineligible. A successful roll removes the target from the encounter.
- **Extort** — Costs 3 MP. Targets a living Yōma at 30% HP or less. A 40% roll can award a Tarot imprinted with one of that Yōma's actual combat-assigned abilities or Gold calculated by the combat reward formula (5 × size rank × combat-category multiplier), selected 50/50. An independent 20% roll can also award a Yōma Charm.

**12 Chambers**
- **12 Chambers** — Costs 0 MP; 3-turn cooldown. Two six-round Army Action revolvers carry glyphs on the butts of their bullet casings. Gambler's right-handed cylinder begins empty, rotates clockwise once on activation, and locks one random chamber with a random glyph as the validator. His dead wife's left-handed Sharpshooter ghost cylinder begins empty and passively loads one round of the triggered glyph into a randomly selected vacant chamber. Glyphs are not tied to chamber numbers; repeated qualifying events can load the same glyph into additional vacant chambers, and occupied chambers are never overwritten. When activated, it spins counterclockwise for three complete revolutions and stops on a random chamber, which may be empty. Matching final glyphs trigger the chamber effect and an explosion dealing half each living enemy's current HP; a mismatch does nothing.
  - **Loading triggers:** Devil — a Companion takes damage; Empress — Player misses an enemy with an Ability or Skill; Tower — Player regenerates HP from any source; Judgement — Player takes at least 3 damage in one instance; Hierophant — Player casts a Spellbook spell; Fool — Player spends all remaining MP. Each trigger loads its glyph into a randomly selected vacant chamber; repeated triggers can load additional rounds of the same glyph.
  - **Devil:** +1 damage; Player takes 1 damage per Player action for 2 turns.
  - **Empress:** Enemies ignore Gambler for 1 turn.
  - **Tower:** Reduces incoming damage by 2 for 2 turns.
  - **Judgement:** All enemies take 1 immediate damage, then 1 damage per Player action for 3 turns.
  - **Hierophant:** Restores MP equal to current HP without consuming HP. Any amount restored beyond the previous maximum MP increases maximum MP by the overflow amount. Immediately grants one additional Player action.
  - **Fool:** Seals all abilities for 1 turn; the next Ability or Skill cast gains +3 damage.

## Soul Etcher
A soul-energy combatant who cultivates living flesh into persistent Companions through Body Horror and crystalline Homunculus Arts.

**Action Commands**
These class commands use the same Player Combat Action Commands list as Dosa's Lantern and Mirror.
- **Shoot** — Standard Player Shoot action.
- **Absorb** — Randomly targets one living Companion. Medium Chance (40%) to kill that Companion; success grants the caster +1 HP per turn for 2 turns, while failure deals 2 damage to the caster. When Soul Etcher casts it, Soul Etcher is the caster. Costs 0 MP and requires at least one living Companion. No enemy-weakness modifier.
- **Point** — Costs 2 Player HP and requires at least 3 Player HP. Commands every living Companion to deal 1 damage to the selected enemy immediately during the Player's turn. If no Companions are alive, generates an Organelle to strike for current Player HP / 2; it enters a Companion slot after the Player's turn and then follows normal Organelle rules.

**Homunculus Arts**
- **Three-shard crystal** — Player Crystal Facets are generated only by successful Soul Etcher Shoot or automated Perfect Clone Shoot hits. Each hit has a Low Chance (20%) to generate one facet while Crystallize is inactive and guarantees one while active. A generated facet turns one shard green, up to three. Facets do not age individually; they are consumed by Detonate or the triple-damage Shoot, or cleared by Point / Crystallize resolution.
- **Crystallize / Process** — Crystallize is an active Discipline cast costing 2 MP. It opens a two-Player-turn window covering the activation Player turn and the immediately following Player turn. Successful Player or Perfect Clone Shoot hits apply Enemy Crystal Stacks to the struck enemy (up to 3) and generate Player Crystal Facets; generation is guaranteed during the window and Low Chance (20%) outside it. During the window, each successful hit also adds 10 percentage points to that enemy's cumulative Stun chance; a successful Stun resets the accumulated chance. Enemy Crystal Stacks and Stun buildup expire two turns after their latest application. When the Player's three-shard crystal reaches capacity, the next Shoot deals triple damage; that hit clears all enemy Crystal Stacks, accumulated Stun chances, and Player facets and starts Crystallize's one-Player-turn cooldown. If the two-turn window expires first, the same clearing and cooldown occur without a triple-damage shot. Process kills one enemy with 3 Enemy Crystal Stacks, consumes those enemy stacks, and heals Soul Etcher and every living Companion by 3 HP, respecting defined maximum HP.
- **Point // Crystal** — If Point targets an enemy with 3 Enemy Crystal Stacks, it clears the Player's accumulated Crystal Facets without consuming the enemy's Stacks. It then checks living Companions in slot order, skips Perfect Clones, forces the next flesh clone to evolve one stage, kills the first non-Flesh Companion without a bonus, or restores 1 Player HP if both living slots contain Perfect Clones.
- **Prime** — Costs 1 MP and does not consume the Player turn. It primes all living Companions to retain their normal actions and deal +1 damage on their next Companion turn only. A Companion killed while Primed detonates for 1 damage to its attacker.
- **Detonate** — A separate Soul Etcher Class Action Command that becomes available on the first Player return after the Primed Companions complete their next Companion turn. Requires at least one Player Crystal Facet. It hits every living enemy for Player Crystal Facets consumed + Primed Companions that survived without dying while Primed, then consumes the facets. A Companion that died while Primed is excluded even if restored before Detonate. Each eligible survivor has a 20% survival chance; each survivor independently has a 65% chance to bond into a Perfect Clone. Point remains a separate Action Command and keeps its normal Point behavior while Prime is active.

**Body Horror**
- **Heart display** — A heart glyph tracks current Player HP. Two adjacent growth slots display each living clone's current HP and stage: Pound of Flesh, Organelle, or Perfect Clone. The heart is greyed out with no living clones. Clicking it spends 1 Player HP to restore 1 HP to each living clone, regardless of stage.
- **Split Off** — Passive, automatic at Player-turn start when its cooldown has expired and Soul Etcher has at least 2 HP. Sheds 1 Player HP and creates a 1-HP Pound of Flesh in a free Companion slot; when both slots are occupied, it force-evolves the next eligible flesh clone in slot order by one stage. It costs no MP and is not an Action Command; the HP loss is reflected by the Heart. Pound of Flesh occupies one Companion slot for 2 turns and does not act until its scheduled Companion turn.
- **Pound of Flesh** — 1 HP. At the start of its own Companion turn, first makes a Medium Chance (40%) Substantiate survival check. If it survives, it immediately attempts High Chance (75%) Wild Growth to evolve into Organelle. A failed Wild Growth leaves it alive at 1 HP with no attack action; Pound has no Basic Attack.
- **Organelle** — Starts at 2 HP with no MAX HP cap. Reaching this stage extends expiry by 1 turn. It has a Medium Chance (40%) to draw aggression; if another living Companion exists, it has a High Chance (75%) to cast Absorb on its turn; the Organelle receives the caster's regeneration or failure damage. On its next scheduled Companion turn after becoming an Organelle, it makes one High Chance (75%) Perfect Clone evolution attempt regardless of HP gained; that turn is spent on evolution rather than Absorb. If the attempt fails, normal Organelle behavior resumes on later turns.
- **Perfect Clone** — 5 HP; expiry is removed. Genetic Hardening adds 1 damage for every HP gained as an Organelle above 3 HP. On its own Companion turn, it first has a Low Chance (20%) to destabilize and die instantly. If it survives, it has a High Chance (75%) to cast Shoot at a random living enemy.
- The Body Horror Heart and clone slots are Discipline presentation, not extra Companion slots. Living clones occupy the normal Companion slots. The Heart graphic tracks current Player HP; clicking it costs 1 Player HP, restores 1 HP to every living clone, and consumes the Player action. The Heart is disabled and greyed out when no living clones are present; it is also disabled when Soul Etcher has fewer than 2 HP. Runtime: CORE_ENTRY 1.9.86, Turn Authority 1.3.6, Interface Authority 1.26.74.

### Class and discipline specification notes
- Character Select offers one choice: Player class. Every discipline belonging to that class is available automatically; no separate discipline selection is required.
- The six Player class dossiers are the canonical detailed class references. Gambler's active Class Abilities are Shoot and Coin Toss; Bluff is preserved in WIP_PLAYER_CLASSES.md. Take Cover is its Player Combat action, and Bribe is an executable Miser Discipline Ability.
- **Call / Dismiss** are shared Player abilities, not Dosa Purification skills. Call costs exactly 3 MP and no Talismans; Dog's Discipline exposes the live Hibernation display and Form 5 Spellbook Transfer; Brace is a Dog Combat Action and Hibernate itself is automatic.
- **Hunter's Hound** is a Hunter-controlled Companion occupying one fixed Companion slot and displaying its own HP/MP. Its baseline is 12 HP, 8 MP, and 0 GP, and it shares the Player's human-level/STAT progression without evolving. Hound acts on its commanded Companion turn: wolf form offers Guard, Roar, and Swipe; human form offers Guard and Eat, with Revert available at 50% HP. Eat is human-form only and restores up to 3 Hound HP and 1 Hound MP on a High Chance success. Bodyguard and Assault are Hunter's Hunt discipline actions, not Hound skills; Poach is a Hunter Player Combat action. Their MP costs are paid from Hunter's MP pool.
- **12 Chambers** uses two six-round Army Action revolvers. Gambler's empty right-handed cylinder rotates clockwise once and locks a random chamber/glyph validator. His dead wife's empty left-handed ghost cylinder passively loads each triggered glyph into a randomly selected vacant chamber; glyphs are not tied to chamber numbers, repeated triggers can load duplicate glyphs into additional vacant chambers, and occupied chambers are never overwritten. It then spins counterclockwise three revolutions and stops on a random chamber (possibly empty). Matching glyphs trigger the effect and half-current-HP explosion. All six chamber outcomes are defined. Hierophant restores MP equal to current HP without consuming HP; any overflow beyond previous maximum MP increases maximum MP by that amount, and it grants one immediate additional Player action.
- **Mercenary Adrenaline** normally requires one Player turn to prepare, then grants +1 damage to Class Ability skills while Bullet Arts rounds remain (0 MP; 2-turn cooldown). The cast consumes one round. A red rifle makes it instant-cast, overrides cooldown, and stacks +1 damage per cast up to 4×. The effect ends at zero bullets; it activates on the Mercenary, not a friendly Companion. **Sedative** has Low/Medium/High success chance (20%/40%/75%) according to current bullet count. A miss forfeits the next Player turn unless the rifle is blue; blue-rifle Sedative consumes 1 bullet per attempt and has no missed-turn penalty. Bosses and Stalkers are excluded.
- **Bullet Arts** holds up to 4 abstract rounds. Craft Bullet sacrifices a turn and has a 40% chance to craft 2. Fire Shot (2 damage; 75% Burn chance for 2 turns) and Ice Shot (1 damage; 40% Freeze chance for 2 turns) both consume 1 round and replace normal Shoot until the supply is empty. Two consecutive successful matching shots load the corresponding grenade; four matching shots fully charge it. Grenade launch empties all remaining rounds and locks Craft Bullet for the next 2 Player turns.
- **Body Horror** is connected as the Heart / two growth-slot Discipline. Split Off automatically resolves at Player-turn start after its cooldown expires when Soul Etcher has at least 2 HP: it sheds 1 Player HP and creates a 1-HP Pound of Flesh in a free Companion slot, or force-evolves the next eligible flesh clone in slot order by one stage when both slots are occupied. The actual Companion slot and mirrored Body Horror clone slot update immediately, while a new Pound waits for its scheduled Companion turn. Pound of Flesh first makes its 40% Substantiate survival check on its own Companion turn; if it survives, it immediately attempts 75% High Chance Wild Growth. A failed attempt leaves it alive at 1 HP with no attack action. Organelle starts at 2 HP with no MAX HP cap, gains 1 expiry turn, has a 40% aggression roll during enemy target selection, and a 75% chance to cast Absorb on its Companion turn if another living Companion exists. On its next scheduled Companion turn after becoming an Organelle, it makes one 75% High Chance Perfect Clone evolution attempt regardless of HP gained, taking priority over Absorb. Perfect Clone has 5 HP, no expiry, Genetic Hardening damage based on Organelle HP above 3, and a 20% destabilization chance checked first on its own Companion turn; if it survives, it has a 75% automatic Shoot chance. The former 30%-HP subsumption and corpse-creation effect is retired.
- Unspecified mechanics remain unspecified; do not infer missing base damage, timing, or unrecorded chamber outcomes.
 
## Shared corpse and loot rule
An ability that deliberately creates a corpse forfeits all normal combat loot the enemy would otherwise drop. Embalm does not deliberately create a corpse: its two-turn mark leaves an Unstable Talisman if any source kills the marked enemy. The former Soul Etcher Body Horror corpse-creation effect is retired by the approved Heart / clone-growth redesign and is not part of the current design.

## Spellbook Spells

The following Spellbook Spells have explicit design effects. Runtime connection is listed separately below; catalogue registration alone does not imply execution.

| Spell | Spellbook | Canonical effect |
|---|---|---|
| Entice | Romance | **Low Chance (20%).** Causes the targeted enemy to attack members of its own party, or itself when no other targets are present. Target-bound: persists until the affected enemy dies; no fixed turn duration. |
| Embolden | Romance | All friendly Companions deal +1 damage during their next turn. |
| Enthrall | Melancholy | **Low Chance (20%).** Causes the targeted enemy to attack its allies. If no other targets are alive, the affected enemy kills itself. Target-bound: persists until the affected enemy dies; no fixed turn duration. |
| Quickstep | Melancholy | Skill Ledger records a 4-tile forward warp without incrementing the movement-step counter; no Player Spell execution route is registered, so it remains unavailable. |
| Vigilance | Old Tale | For 1 turn, each incoming hit independently has a 50% chance to be dodged. Roll separately for every incoming hit. |
| Inspired | Old Tale | For 2 turns, restores 1 MP per turn and grants +1 damage. Both effects share the same 2-turn duration. |
| Restore | Devotional | Costs 2 MP and restores 4 HP to the Player. |
| Renew | Devotional | Consumes one eligible friendly Yōma to restore 30% of the Player's maximum HP. Dog and other class-based Companions are ineligible targets. |
| Shadewalk | Book of Poems | Ledger records encounter suppression, but duration is undefined; unavailable. |
| Falcon | Book of Poems | Ledger records 2 damage plus an additional cast on the second turn; no Player Spell route is registered. |
| Samsara | Modern Meditation | Ledger records an all-MP attack scaled to target maximum HP, but the scaling formula is undefined; unavailable. |
| Subjugation | Modern Meditation | Ledger records a 3-MP conversion attempt against a target at or below 30% HP, but success chance is undefined; unavailable. |
| Safeguard | Loyal Companion | Dog-exclusive; effect not yet specified in this design record. |
| Instigate | The Irreverent Scholar | Ledger records a Dog-targeted effect: outgoing damage ×2 for 1 turn and incoming damage ×2 for 2 turns; no Player Spell route is registered. |
| Inspire | The Irreverent Scholar | Effect undefined in the Skill Ledger; unavailable. |
| Subsume | Writhing Tome | Dog-exclusive Yōma skill. Latches onto one eligible enemy for 2 Enemy-phase turns; the target takes 1 damage during each of its Enemy-phase turns and loses that action. Dog cannot act or be targeted while latched. If the target dies, Dog returns to maximum HP and gains double damage for his next Companion turn; if the latch expires, both become available again. Activation cost remains unspecified. |

Entice and Enthrall are both Low Chance (20%) and remain active until their specific affected enemy dies. They do not use a fixed turn timer. Their target's death ends the effect.

**Spellbook Spell runtime status:** Player Spell execution is connected for Entice, Embolden, Enthrall, Vigilance, Inspired, Restore, and Renew through CORE's Player Spell action route. Dog-exclusive Subsume is connected through the Yōma Skill Execution Authority. Safeguard is registered as Dog-exclusive access but has no execution handler. Quickstep, Shadewalk, Falcon, Samsara, Subjugation, Instigate, and Inspire remain unavailable; several still lack defined effects. READ acquisition is connected, but it does not make an unavailable Spell executable. Spellbook Condition effects are connected. Confused waits dormant after field acquisition until the next combat encounter; READ during combat activates it immediately. It lasts 2 combat turns once active. Temperance lasts 4 successful movement steps and ends when the first encounter begins while active. Dog's Form 5 Transfer transaction remains in Gameplay State/CORE: a physical book can be equipped without READ acquisition, multi-Condition books require a choice, and replacing an occupied slot requires Yes/No confirmation. The Form 5 Transfer interface remains in Dog's Discipline. Fuse Tarots is a shared Inventory function and is not part of Dog's tab.

## Spellbook Conditions

The canonical Spellbook Condition assignments and effects are:

| Condition | Spellbook | Effect |
|---|---|---|
| Burned | Romance | During exploration, the Player takes 1 damage per movement step for 3 steps; in combat, 1 damage per turn for 3 turns. |
| Befuddled | Melancholy | The Player cannot use Player Class Abilities for 2 turns during combat. |
| Confused | Melancholy | During combat only, Medium Chance (40%) to accidentally target a living friendly Yōma when attacking; field acquisition waits for the next combat encounter, while READ during combat activates it immediately. It lasts 2 turns once active. |
| Stalwart | Old Tale | The Player receives 1 less damage for 3 turns in battle. |
| Frenzied | Devotional | Doubles damage dealt and damage received for 3 turns in battle. |
| Dissonance | Book of Poems | Companion Yōma feel compelled to attack the Player. Low Chance (20%): on a Companion turn, a Yōma Companion may strike the Player for 1 damage. The effect lasts 2 turns. |
| Temperance | Modern Meditation | Restores 1 MP per successful movement step and advances the randomized encounter movement threshold twice as fast for 4 steps; ends immediately when an encounter begins while active. |
| Curse Word | The Irreverent Scholar | Draws aggro to the caster and halves incoming damage for 2 turns. |
| Silenced | Writhing Tome | Prevents the Player from using Spells and Discipline Skills for 2 turns. |

Dissonance does not prevent Player spellcasting. Silenced is the Condition that prevents Spells and Discipline Skills; Befuddled separately prevents Player Class Abilities. These are distinct restrictions.

## Class ability runtime status

The Player action pipeline validates and executes Player abilities, base Class Abilities, Discipline Abilities, and learned Player Spellbook Spells. Some Dosa Occultism/Purification commands remain on their legacy direct-command route and complete their own Player turn.

**Connected Dosa effects**
- **Lantern / Mirror** — Dosa class Action Commands. Lantern has 3 charges per battle, deals 1 immediate damage, and applies a 3-turn Burn that gains 1 damage per point of Dog's missing MAX HP at each tick. Mirror has 2 charges per battle and protects against the next incoming hit to Dosa or Dog, splitting the hit between damage received and reflected damage; Dog's successful hits advance reflection strength to x3 and x6.
- **Purify** — Connected: requires 5 Light charges, consumes all current MP and all 5 Light charges, and has a 3-Player-turn cooldown. Medium Chance (40%) to instantly kill one living enemy; independently, Low Chance (20%) to damage all living enemy Yōma and Dog for 50% of each target's MAX HP. A kill of an enemy Yōma has a High Chance (75%) to create an implied automatic Bakaneko Coin byproduct (not an inventory item). During the single upcoming Enemy round, the first positive enemy damage instance that would leave Player HP below 20% MAX HP triggers one Medium Chance (40%) survival roll. On success, the Player cannot be defeated during that Enemy round; after all round-end effects resolve, restore HP to exactly 20% MAX HP if lower. The Coin dissolves after a failed roll, after a successful use, or unused when control returns to Player.
- **Osmose** — Connected: costs 1 HP and 1 MP, restores 1 Lantern and 1 Mirror charge, and applies Light/Dark dominant effects. Dark dominance adds Dog's +1 outgoing / -1 incoming damage and a 40% random 1-damage Enemy-turn-start strike.
- **Fuse Tarots** — Connected through the shared Inventory route for all Player classes. It consumes two different regular Tarots with one skill each and creates one Lucky Tarot with equal 50/50 skill retention odds.
- **Embalm** — Connected: marks any living enemy for 2 turns with `occult.embalm.<participantId>`, dealing 1 damage at each round end. If any damage source kills the enemy while marked, it leaves one Unstable Talisman. Normal combat loot is unchanged; the Talisman expires after 5 successful movement steps after battle.
- **Call / Dismiss** — Shared Player ability. Call is available when a Charm is in inventory, requires an empty Companion slot, and consumes exactly 3 MP with no Talisman cost.
- **Dog Brace / Hibernate** — Brace is a Dog Combat Action: 0 MP, 2-Player-turn cooldown, 1-Player-round duration, 40% reactive Swipe chance after positive damage if Dog survives. A damaging reactive Swipe has a 75% Great Hunt trigger chance and a separate 75% reward chance; Light grants Mirror, Dark grants Lantern, and the charge is added at the next Player-turn start. The former Light healing and Dark Freeze effects are retired. Hibernate is automatic at 0 HP and follows the combat/world recovery rules above; Dog's Discipline presents Hibernation and Form 5 Transfer, not Brace.
- **Spellbook READ / Dog Transfer** — READ activates acquired Conditions on the Player according to their timing rules. Form 5 Transfer remains a Gameplay State/CORE transaction for equipping a physical Spellbook without READ acquisition, including Condition choice and Yes/No replacement. The Form 5 Transfer interface remains available in Dog's Discipline.

**Connected Player-level and base-class effects**
- **Guard** — Shared Player Combat action for classes that retain it. Consumes the Player action; caps incoming damage at 1 per hit for the following enemy turn, then expires at round end. Brawler uses Pummel and Gambler uses Take Cover instead.
- **Shoot** — Available to Mercenary, Hunter, and Gambler. Costs 0; deals 1 damage; cannot be blocked and does not miss.
- **Bluff** — WIP-only; not currently selectable or executable.
- **Coin Toss** — Gambler only. Costs 5 Gold and 1 MP; Heads/Tails lasts 2 turns; Heads modifies Shoot damage and HP drain, while Tails retains the 50% secondary escape chance without a Shoot damage penalty. Whenever Gambler actually takes positive damage, whether or not Take Cover was active, CORE automatically applies Tails and places normal Coin Toss on a 1-turn cooldown.
- **Bribe** — Gambler Miser only. Selects 333 / 666 / 999 Gold from the Player's current `player.gold` balance and attempts to make an eligible Unit, Swarm, or Stalker flee. The category tier is scaled by current HP / maximum HP; Bosses and other categories are blocked. Gold is deducted whether the attempt succeeds or fails.
- **Take Cover** — Gambler only. Replaces shared Guard with a 40% next-damage evade, including DOT. On actual damage taken, automatically applies Coin Toss Tails' secondary escape effect and places normal Coin Toss on a 1-turn cooldown.
- **Mark** — Hunter only. Marks one enemy for 2 turns; Charm Yōma and Companions deal +1 damage to it. Cooldown: 2 turns.
- **Shot Correction** — Hunter only; temporary while Mark is active. Queues a shot at the marked enemy that fires at the start of Hound's next turn, before Hound acts. It receives Mark's +1 Companion bonus and adds +1 damage beyond Shoot's normal base damage and MIGHT; Shoot itself is unchanged.
- **Conditional Grenade** — Mercenary only. Two matching consecutive elemental shots load it. Incendiary deals 3 immediate damage plus 1 per turn for 2 turns; Stasis deals 4 immediate damage plus 1 MP drain per turn for 3 turns. Four matching shots double grenade damage. Launch is free, affects all living enemies, clears all rounds, and locks Craft Bullet for the next 2 Player turns.
- **Brawler Neutral / Guard / Killer, Pummel, Stinger, and Athletics** — Connected in CORE_ENTRY 1.9.55. The command router dispatches Pummel as a Player-sourced ability through the Player Action Validator's Player-ability route; the validator permits Pummel only for Brawler, and the registered Player ability handler executes its combat logic. Stinger and Athletics are class-sourced combat actions accepted by the dedicated Brawler combat-action registry in Player Class Combat Authority and executed by the shared class-ability handler. Grit, Release, and Grin are registered and executable Stance Discipline abilities; Release is disabled in Neutral and returns Guard/Killer to Neutral while clearing all ongoing Player conditions without restoring HP or MP. Athletics is a Neutral-only 2-turn combat action with 20% complete evasion; the first non-evaded enemy hit triggers Stage 1 Counter for 2 damage, and the second triggers a separate Counter for 2 damage with a Medium Chance (40%) to become Stage 2 for 4 damage. Each of the first two hits triggers its own Counter; later hits in that activation do not trigger another, and the Athletics duration continues. Entering Guard or Killer logs “Athletics requires Neutral stance”; an out-of-stance attempt also logs the requirement. Guard's 3-point incoming damage gate, +1-per-damaging-hit Counter gauge progression, automatic full-gauge Counter, HP maintenance, escalating outgoing penalty, Neutral reset, and 2-turn cooldown are resolved in the shared damage/turn pipeline. Killer's incoming modifier, Kills-derived outgoing bonus, and 5+ damage-to-MP redirection are connected. Pummel's Neutral Concussed, Guard Malice/retaliation, and Killer Controlled Breathing effects are connected to the shared damage and action-execution paths. The canonical Skill Ledger records Grit / Release / Grin under Stance and Pummel / Stinger / Athletics as combat actions; retired Wild Instinct, Roundhouse, and Blitz are excluded from active catalogues and documented in WIP_PLAYER_CLASSES.md.

**Connected Discipline Abilities**
- **Mercenary / Combat Stim — Adrenaline:** 0 MP; normally spends one Player turn preparing, then casts for +1 Class Ability damage while bullets remain. Each cast spends one round and has a 2-turn cooldown. Red rifle makes it instant, overrides cooldown, and stacks +1 damage per cast up to 4×. The effect ends at zero bullets.
- **Mercenary / Combat Stim — Sedative:** 0 MP; Low (20%) chance at 1 or fewer bullets, Medium (40%) at 2, High (75%) at 3 or more. A miss forfeits the next Player turn unless the rifle is blue; blue-rifle Sedative spends 1 bullet per attempt and has no missed-turn penalty. Bosses and Stalkers are excluded.
- **Mercenary / Bullet Arts — Craft Bullet:** Sacrifices the Player turn; crafts 1 abstract round with a 40% chance to craft 2; maximum capacity 4; hidden at capacity.
- **Mercenary / Bullet Arts — Fire Shot:** Costs 1 round; deals 2 damage and has a 75% chance to inflict 1 Burn damage per turn for 2 turns.
- **Mercenary / Bullet Arts — Ice Shot:** Costs 1 round; deals 1 damage and has a 40% chance to Freeze for 2 turns. Both elemental shots replace normal Shoot while rounds remain. Two consecutive matching successful shots load the corresponding Grenade; four fully charge it. Grenade launch empties the magazine and locks Craft Bullet for 2 Player turns.
- **Hunter / Hound — Eat:** Human-form only. High Chance (75%) against any living enemy. On success, deals 1 damage and leeches up to 3 Hound HP and 1 Hound MP; the enemy is not consumed and remains eligible for normal combat loot.
- **Hunter / Hound — Roar / Swipe:** Wolf-form Hound skills. Roar uses the Yōma Ability Ledger's 20% stagger chance and skips affected enemies' next action; Swipe costs 1 Hound HP and deals 1 damage to all enemies.
- **Hunter / Hunt — Bodyguard:** Costs 2 Hunter MP; intercepts the next blow intended for Hunter and transfers its damage to Hound.
- **Hunter / Hunt — Assault:** Costs 1 Hunter MP; deals 2 damage to the selected/default enemy, or 3 while Mark is active.
- **Hunter / Combat — Poach:** Costs 1 Hunter MP; Medium Chance (40%) to instantly kill a non-Boss, non-Stalker target. Failure forfeits the next Player turn. After a kill, Medium Chance (40%) to collect a Hide and Low Chance (20%) to also collect a Tarot. Hides carry the source Yōma size and fill one of nine Collection slots; each sells for 10 Gold.
- **Brawler / Pugilism — Stinger:** Costs 1 MP; fires four rapid jabs at random living enemies. Each has a 20% hit chance and, when landed, a 40% chance to deal double damage. Base damage starts at 1 and increases by 1 after each successful hit; resistance is pierced.
- **Gambler / Miser — Haggle:** Costs 1 HP and 1 Gold; lasts 1 turn, does not consume the Player action, and halves Gambler Class Ability costs. Coin Toss therefore costs 0.5 MP and 2.5 Gold while Haggle is active.
- **Soul Etcher / Body Horror:** Connected Heart / two clone-slot Discipline display, HP transfer, passive Split Off, Pound of Flesh Substantiate / Wild Growth, Organelle aggression / Absorb / expiry / next-turn evolution, same-round death transfer into temporary Player Bio Resilience, and Perfect Clone persistence / Genetic Hardening / automatic Shoot. Pound has no Basic Attack; the former subsumption behavior is retired.

**Class-specific runtime coverage**
- Soul Etcher: Shoot, Absorb, and Point are registered, validated, class-sourced, routed through Player Class Combat Authority, and executed through CORE and Skill Execution Authority damage paths. Homunculus Arts' three-shard Player Crystal Facets, Enemy Crystal Stacks / Stun buildup, Crystallize / Process, Point's Player-facet clearing interaction, and Prime / Detonate are connected. Only successful Player or Perfect Clone Shoot hits generate Player facets; inactive generation is 20%, active generation is guaranteed. Enemy Crystal Stacks and their Stun buildup expire two turns after their latest application. Crystallize retains its two-turn application window, +10-percentage-point Stun chance per successful hit, triple-damage next Shoot at three Player facets, full enemy-stack / Stun-buildup / facet clearing on triple-shot resolution or window expiry, and one-Player-turn cooldown. Prime costs 1 MP without consuming the Player turn, grants all living Companions +1 damage for their next Companion turn, and makes a killed Primed Companion deal 1 damage to its attacker. Detonate is a separate Class Action Command available on the first Player return after the Primed Companions complete their turn; Point remains an independent command, requires at least one Player facet, and damages each enemy for facets consumed plus surviving Primed Companions; survivors that did not die while Primed roll 20% survival and 65% Perfect Clone bonding. Tarot Invocation is WIP-only. Body Horror's Heart transfer, Split Off, Pound of Flesh Substantiate / High Chance Wild Growth, Organelle next-turn High Chance evolution, and Perfect Clone Genetic Hardening, destabilization, and automatic Shoot are connected. Pound has no Basic Attack. Clone death at 0 HP immediately removes the Battle Authority participant and clears both Companion and Body Horror slots. Documentation reconciled against current main source; no browser or in-game combat test has been performed.

**Spellbook Spell runtime status**
- Connected Player Spells: Entice, Embolden, Enthrall, Vigilance, Inspired, Restore, and Renew.
- Dog-exclusive Subsume is connected through Dog's Yōma skill execution.
- Quickstep, Shadewalk, Falcon, Samsara, Subjugation, Safeguard, Instigate, Inspire, and other effects without complete rules remain unavailable.
- READ acquisition does not itself make a Spell executable.

**Spellbook Condition runtime status**
- READ activates the acquired Condition on the Player and records it in the acquired Condition collection. Defined movement-step or combat-turn duration advances in its corresponding context; expiry removes the Condition so READ can acquire it again. Confused remains dormant after field acquisition until the next combat encounter; READ during combat activates it immediately. It lasts 2 combat turns once active. Temperance restores 1 MP and advances the randomized encounter movement threshold twice as fast on each of 4 movement steps; it expires after step 4 or immediately when an encounter begins while active.
- Burned applies 1 damage per exploration step for 3 steps and 1 damage per combat turn for 3 turns. Befuddled blocks Player Class Abilities for 2 turns. Confused has a Medium Chance (40%) to redirect a Player attack to a living friendly Yōma during combat for 2 turns. Field acquisition waits for the next combat encounter; READ during combat activates it immediately. Stalwart reduces incoming damage by 1 for 3 turns. Frenzied doubles outgoing and incoming damage for 3 turns. Dissonance gives each Yōma Companion a 20% chance on its Companion turn to strike the Player for 1 damage; it lasts 2 turns. Temperance restores 1 MP and advances the randomized encounter movement threshold twice as fast on each of 4 movement steps; the first encounter ends it. Curse Word forces ordinary enemy targeting onto the Player and halves incoming damage for 2 turns. Silenced blocks Spells and Discipline Skills for 2 turns.
- Form 5 Transfer remains a Gameplay State/CORE transaction that can equip a physical Spellbook without READ acquisition, with explicit Condition selection and Yes/No replacement. The Form 5 Transfer interface remains available in Dog's Discipline.

## Player stats and level progression

The Player starts with WIT 1, SOUL 1, HUMANITY 1, and MIGHT 1. The four stats contribute as follows:

| Stat | Contribution per point |
|---|---|
| **WIT** | +0.5 Spell damage; +0.5 Discipline damage; +1 MAX MP for every 2 WIT |
| **SOUL** | +1 MAX HP; +0.1 MAX MP; +0.25 Companion damage |
| **HUMANITY** | +3 percentage points to ailment evasion for every 5 HUMANITY; +0.01% to favorable event outcomes |
| **MIGHT** | +0.25 Class Ability damage; +0.20 Discipline damage; +0.01% general damage reduction |

Damage contributions are additive flat amounts per stat point. Discipline damage receives the combined WIT and MIGHT contributions. WIT's MAX MP contribution is +1 for each full 2 WIT; SOUL contributes +0.1 MAX MP per point. Stat-derived MAX HP / MAX MP contributions are separate from the random per-level resource gains.

XP required for the next Player level is:

`Player Level + (Dog Form × lowest of WIT, SOUL, HUMANITY, and MIGHT)`

On level-up, one of the four stats is selected randomly and increased by +1 to +3. The Player does not choose the stat or increment. Each level also increases maximum HP by either +1 or +3 and maximum MP by either +1 or +2; these two gains are independently selected. Current HP and MP are then restored to their new maximums. If one XP award grants multiple levels, the complete stat/resource transaction and full restoration occur once per level. Runtime XP awards accumulate toward the formula above, carry excess XP forward, process every earned level, and display current XP against the next threshold.

## Accessory equipment

See [`Accessories.md`](./Accessories.md) for the accessory catalogue and full equipment rules.

All equipment slots are Accessories. The Player can equip 2 Rings, 1 Earring, 1 Head/Face accessory, 1 Brooch, and 1 Amulet.

Each accessory carries its own randomly assigned STAT bonus. The Player receives that bonus only while the item is equipped; unequipping it removes the contribution without changing the Player's underlying STAT. Fixed MAX HP / MAX MP bonuses and inscription effects are also active only while worn.

| Slot | Base STAT bonus | Quantity | Additional effect |
|---|---:|---:|---|
| Ring | +1 | 2 | — |
| Earring | +2 | 1 | — |
| Head/Face | +4 | 1 | — |
| Brooch | +2 | 1 | +1 MAX HP |
| Amulet | +3 | 1 | +1 MAX MP or +1 MAX HP |

The wearable slot formerly called Talisman is now **Brooch**. This does not rename the Talisman consumable used by abilities.

Rarity adds directly to the accessory's STAT bonus; it does not multiply it.

| Rarity | Added STAT bonus |
|---|---:|
| Common | +1 |
| Rare | +2 |
| Brilliant | +3 |
| Prismatic | +4 |
| Ancestral | +5 |

**Final accessory STAT bonus = slot base bonus + rarity bonus.**

Accessory inscription prefixes and suffixes are mechanical. Their recovered families and activation conditions are documented in [`Accessories.md`](./Accessories.md); the exact source data and any unresolved timing/stacking rules should be confirmed before their runtime effects are activated.
## Design boundaries
Unspecified costs, durations, probabilities, damage bases, and resolution details remain open. This dossier does not invent missing mechanics.

## Dungeon keys and locked doors

The Player can carry three dungeon key types in Inventory:

- **Rusty Key** — opens a single (one-segment) locked door.
- **Silver Key** — opens a double (two-segment) locked door.
- **Boss Key** — opens a triple (three-segment) locked door.

Inspecting a closed locked door presents its description and asks whether to use a key. **Yes** opens Inventory filtered to dungeon keys; selecting the matching key opens that door. A wrong key does not open the door and is not consumed. When a matching key successfully opens its door, that key is immediately destroyed. Every key is single-use. **No** automatically turns the Player 180 degrees to face away from the door. Doors never unlock automatically from a movement attempt. The compact HUD footer displays the current carried-key count beside Level, Gold, and the current location.

Room-placed key markers assign one matching key to one Yōma that spawns in that room. A defeated key-bearing Yōma drops its assigned key. Each placed key creates one independent key-bearing Yōma assignment; room key assignments are restored when a fresh session is started.

Player Position is authored separately from room placements and includes a cardinal facing: north, east, south, or west. The initial camera direction follows that facing.


## Shared Player stats and level progression

All Player classes use the same four primary stats, each starting at **1**. Their contributions are:

- **WIT:** +0.5 Spell damage and +0.5 Discipline damage per point; +1 MAX MP for every 2 WIT.
- **SOUL:** +1 MAX HP, +0.1 MAX MP, and +0.25 Companion damage per point.
- **HUMANITY:** +3 percentage points to ailment evasion for every 5 points; +0.01% to favorable event outcomes per point.
- **MIGHT:** +0.25 Class Ability damage, +0.20 Discipline damage, and +0.01% general damage reduction per point.

Damage contributions are additive flat amounts per stat point. WIT and MIGHT contributions combine for Discipline damage. WIT MAX MP is granted for each full 2-point increment; SOUL MAX MP is fractional and cumulative. These stat contributions are the current specification.

**Runtime status:** CORE_ENTRY **1.9.146**, Skill Execution Authority **1.1.11**, and Gameplay State Authority **1.5.15** implement the documented damage contributions, stat-derived MAX HP / MAX MP, MIGHT damage reduction, and HUMANITY ailment evasion for the current hostile Roar stagger application. WIT Spell damage is wired but no connected Player Spellbook Spell currently deals direct damage. HUMANITY's favorable-event modifier remains pending because the dossiers do not specify how it redistributes mutually exclusive multi-outcome event tables.

On each level-up, the Player receives all of the following:
- One randomly selected primary stat increases by **1–3**.
- Maximum HP increases by either **1 or 3**.
- Maximum MP independently increases by either **1 or 2**.
- Current HP and current MP are both restored to their respective new maximums.

The HP and MP gains are independent of the primary-stat increase. The existing XP threshold remains **Player Level + (Dog Form × the lowest primary stat)**. These rules apply to every Player class.


## Main Menu Help reference

The Main Menu Help is organized as a Civilopedia-style reference library: category tabs identify major subjects, a topic index lists entries within the selected category, and an article pane explains the selected rule or system. The six categories are **Getting Started**, **Player**, **Combat**, **Companions**, **Exploration**, and **Items & Equipment**.

Player reference entries cover Character Select, shared Player Abilities, the four primary stats and their damage categories, level-up and XP progression, and the distinction between class abilities, disciplines, and learned Spellbook Spells. The Help articles summarize current gameplay rules; this dossier remains the detailed Player rules authority.


### Exploration Eye HUD
The implemented Eye is a free-floating control at its existing HUD position. The former circular Compass background, graduated band, degree ticks, ordinal labels, and numeric bearing have been removed. A single cardinal letter (N, E, S, or W) appears directly beneath the Eye and follows camera heading, independently of Player movement facing.

Dragging the Eye provides constrained free-look (±30° horizontally and ±45° vertically); release springs it back to its resting HUD position while the camera recenters on Player-forward over 260 ms. Player grid position and movement facing never change. Movement and turning are unavailable while the Eye is held or returning.

The Eye's center ray observes registered objects within three tiles and respects line of sight. Its tooltip is hidden unless an inspectable target is currently under the Eye, then displays that target's live description; it disappears when no registered target is under view. Current targets are torches, loot chests, and locked doors. Observations do not enter the Event Log. The Eye and cardinal readout are hidden during active Combat/Talk encounters. The Eye remains separate from the existing Inspect ability, which retains its combat assessment, Talk encounter behavior, and world-interaction behavior. No objective, quest, destination, or enemy-tracking markers are provided.


### Exploration Eye (implemented control)
The Eye is a free-floating control at its existing HUD position, without a circular Compass background or graduated bearing dial. A single cardinal letter (N, E, S, or W) appears directly beneath it and tracks camera heading. Dragging the Eye retains limited free-look (±30° horizontally and ±45° vertically); release returns it to its resting screen position and restores Player-forward view over 260 ms. Player grid position and movement facing never change. Movement and turning are unavailable while the Eye is held/returning. The live tooltip is hidden unless a registered inspectable object is under the center of view within three tiles, respects line of sight, and disappears when no target is under view. Current targets are torches, loot chests, and locked doors. Tooltip observations do not enter the Event Log. The Eye is hidden during active Combat/Talk encounters and remains separate from Inspect.


### Mercenary Bullet Arts presentation

The Bullet Arts Discipline tab and Mercenary combat menu present the four-round abstract supply as four recessed cartridge wells with seated gold rounds, beneath a side-profile sniper-rifle vector graphic. The rifle retains the red/blue last-fired elemental state. The graphics are generated inline by Interface Authority and do not create inventory items or alter the gameplay authority boundary.


## Repository source audit — 2026-12-24

The class catalogue in `COMBAT_ACTORS.js` is the interface-facing source for Player Discipline tabs. `PLAYER_CLASS_COMBAT_AUTHORITY.js` separately declares skill ownership and executable action lists; those two catalogues must remain synchronized. The current implementation generates peer tabs from the former. Dosa remains the proof of concept, with Mystic Arts and Dog's Discipline as separate tabs.

The audit found unresolved source/dossier discrepancies; these are intentionally recorded rather than silently treated as approved design changes:
- Mercenary's retired Panacea, Ironhide, Phosphorous, Salpeter, and Diamond Rain definitions remain registered in `SKILL_LEDGER.js` and/or `SKILL_POOL.js`, although current Player class/discipline catalogues expose Adrenaline, Sedative, Craft Bullet, Fire Shot, and Ice Shot.
- Quickstep has a defined 4-tile forward-warp entry in the Skill Ledger and Spellbook catalogue, but is absent from the Player Action Validator's executable Spell set; it remains unavailable at runtime.
- Hunter's Hound actions are represented as a `hound` discipline group in `PLAYER_CLASS_COMBAT_AUTHORITY.js`, while the Player interface catalogue and Hunter dossier treat Hound as a Companion panel, separate from the Hunt Discipline.
- Dissonance is documented for friendly Yōma Companions broadly. CORE's Companion-turn predicate covers Yōma-origin party participants, Unit-category party participants, and Hunter's Hound; the Skill Ledger target is `companion_yoma`.

- **Dosa catalogue normalization:** `COMBAT_ACTORS.js` and `PLAYER_CLASS_COMBAT_AUTHORITY.js` store Occultism and Purification as two separate discipline groups, while Interface Authority special-cases Dosa and combines both into one MYSTIC ARTS tab. The visible Dosa layout matches the established design, but the catalogue abstraction is not yet normalized to the same class-independent tab model used by other classes.


## Character Select viewport presentation

Character Select presents the selected Player class, starting stats, class abilities / Player Combat actions, and every Discipline in that class loadout. Disciplines are not independently selected. The Soul Etcher class entry includes the complete Homunculus Arts crystal / Crystallize / Process / Point / Prime-Detonate rules, with Body Horror retained as a separate peer Discipline. The Character Select card is fitted to the viewport without an internal vertical scroll region. RETURN TO MAIN MENU is bottom-left and CONTINUE TO MAP SELECT is bottom-right.

## Combat effect duration clocks

Positive timed effects on the Player are measured in Player rounds/returns and advance when Player control returns. Negative conditions affecting the Player are measured in Player turns and advance after the Player completes a turn. Negative conditions affecting Yōma use the Yōma-turn clock instead. Utility effects tied to a specific unit, such as hostile Split Off copies, advance after that unit completes its own turn. These are effect-duration rules; cooldowns, damage-over-time ticks, movement-step durations, and Companion lifetimes remain separate.

CORE_ENTRY **1.9.127**, Turn Authority **1.3.7**, and Skill Ledger **1.0.41** implement and declare these distinctions. See [Combat.md](../Combat.md) and [CombatFlow.md](../CombatFlow.md) for the phase-boundary contract.


## Player Press Turn action boundary

A validated Player action consumes one Party Press Turn icon at action start, before hit, miss, dodge, or other resolution outcomes. The charge belongs to the action itself and is not applied by later phase progression. Turn Authority publishes the changed pool immediately so the Interface can show the spent glyph during the action. Direct Player command routes (Charm Call, Osmose, Embalm, and Purify) reserve the icon after validation and before applying effects. Automatic Player forfeits and interruptions reserve it before completing the skipped action. Turn Authority rejects Player action completion if no icon was reserved at action start.


A non-Talk Player action cannot complete unless its Party icon was consumed at action start. Turn Authority no longer charges a missing reservation at completion; invalid or unavailable reservations reject the action. This applies to direct command routes and automatic Player forfeits as well as Player Combat Authority actions.
