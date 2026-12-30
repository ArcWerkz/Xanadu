## False Candle Stalker draw — runtime implementation

When a False Candle has no assigned False Door switch, extinguishing it has a Low Chance to spawn a normal room chest, a Low Chance to draw a Stalker, and a Medium Chance to do nothing. The Stalker draw starts the existing Stalker manifestation encounter path directly; it does not alter the room-step ambush or post-battle follow-up rules.


## False Candle Stalker event — design extension

When a False Candle has no associated False Door, extinguishing it resolves a room event. One specified outcome is a Low Chance to draw a Stalker. This is an exploration-triggered Stalker event; it does not change the existing Stalker marker's room-step ambush, post-battle follow-up, or encounter lifecycle rules. The other specified no-door outcomes are a Low Chance to spawn a normal chest and a Medium Chance to do nothing. Any unassigned probability remains unspecified.


# YŌMA DOSSIER

## Classification

Enemy Yōma use two independent classification axes:

**Combat category**
- Unit
- Stalker
- Boss
- Swarm

**Physical size**
- Small
- Medium
- Large
- X-Large

Talker is a separate role designation, not a combat category. Nurikabe and Yamauba are Talkers; their combat category, size, stats, and combat skills are currently unspecified.

## Size baselines

| Physical size | Base HP | Base damage |
|---|---:|---:|
| Small | 3 | 1 |
| Medium | 5 | 2 |
| Large | 8 | 4 |
| X-Large | 12 | 3 |

## Combat category modifiers

| Category | HP modifier | Damage modifier |
|---|---:|---:|
| Unit | +2 | +1 |
| Stalker | +3 | +2 |
| Boss | +5 | +4 |
| Swarm | -1 | +1 |

```
HP = Size Base HP + Category HP Modifier
Damage = Size Base Damage + Category Damage Modifier
```

## Battle model lifetime — implementation

Hostile Yōma battle models are owned by Yōma Instance Authority and tracked by Yōma Battle Adapter. When a Battle participant reaches 0 HP or is removed from Battle Authority, the adapter removes only that participant's generated battle model from the World root. Defeated enemies do not remain visible until the whole encounter ends; surviving enemy models remain intact. CORE_ENTRY **1.9.191** removes defeated hostile participants after recording their death and rewards; Yōma Battle Adapter is **1.3.2**; it reconciles active enemy instances against every Battle event snapshot so a defeated or removed participant cannot leave a generated model in the World root.

## Map-authored Boss and Stalker encounters

- **Boss Marker:** selects an eligible Boss Yōma and instantiates its generated physical model at the authored room tile. The same marker registers a contact-triggered battle. The map model remains present outside combat; the battle presentation creates the combat participant model through the normal battle pipeline.
- **Stalker Spawn Marker:** selects an eligible Stalker Yōma but creates no visible Stalker model in exploration. It is a room-condition trigger, not a contact marker. Eleven successful movement steps taken inside its room arm the ambush and write an Event Log warning that something is approaching fast. The next successful movement step starts the battle, regardless of movement direction or whether that step leaves the room. Turning and blocked movement do not count. Progress is room-local and accumulates across visits until the ambush triggers.
- **Stalker (Mimic Chest) Marker:** uses the same room-local Stalker condition and ambush rules, and places an inspectable chest model that is not an ordinary loot chest. On first entering its room, the Event Log hints that its proportions seem subtly wrong. Inspecting the chest immediately starts its assigned Stalker manifestation encounter; this consumes that marker's room ambush so it cannot trigger a second encounter. If left untouched, the normal 11-step warning and next-step ambush remain available.
- After a non-Talk battle resolves in a room containing a Stalker marker, there is a separate **Low Chance (20%)** for an immediate Stalker follow-up battle. This roll is independent of the 11-step ambush. A follow-up battle does not recursively roll another follow-up; the room ambush remains armed/available independently.

The game probability tiers are: **Low 20%, Medium 40%, High 75%, Inevitable 100%**.

## Random encounter movement progress

The random encounter authority accumulates movement-threshold progress on each successful exploration step. The progress multiplier may be fractional and combines multiplicatively with active movement effects. For example, Spectre's Inventory Invoke applies 0.25 progress for each of the next six successful movement steps. Turning and blocked movement do not consume those steps; an encounter suspends further movement until battle ends.

## Enemy roster

The following values are derived from the size baselines and category modifiers.

| Yōma | Combat category | Size | HP | Damage | Assigned skills |
|---|---|---|---:|---:|---|
| Kappa | Unit | Small | 5 | 2 | Pester, Gnash |
| Yūrei | Unit | Small | 5 | 2 | Pester, Swipe |
| Oni | Unit | Medium | 7 | 3 | Devour, Roar, Gnash |
| Undead Pikeman | Unit | Medium | 7 | 3 | Devour, Swipe |
| Wisp Colony | Swarm | Medium | 4 | 3 | Swipe |
| Worm Swarm | Swarm | Small | 2 | 2 | Split, Devour |
| Tsuchigumo | Stalker | X-Large | 15 | 5 | Swipe, Gnash, Pester |
| Tracker | Stalker | Medium | 8 | 4 | Snipe, Gnash, Swipe, Pester |
| Jorōgumo | Boss | X-Large | 17 | 7 | Devour, Swipe, Roar + 1 random skill |
| Tengu | Boss | Medium | 10 | 6 | Needle Rain, Swipe + 2 random skills |
| Emperor's Armory | Boss | Large | 13 | 8 | Snipe, Needle Rain, Swipe, Shield |

### Randomized Boss skills

Jorōgumo receives one additional random skill; Tengu receives two. Each slot is randomly drawn from the Spellbook skills or Conditions pool. These are additional to each Boss's fixed Yōma skill loadout.

Each Boss slot must receive a unique entry: a Spellbook skill or Condition cannot appear in more than one randomized slot on the same Boss. Selection is without replacement. Results are rolled when a manifestation Boss encounter is created and are added to that Boss's assigned ability loadout.

### Emperor's Armory — Shield

Shield is a dedicated Emperor's Armory ability. Its effect is an exact clone of the Dosa class Shield ability, including its effect parameters. It is assigned to Emperor's Armory as its own ability; this does not make Emperor's Armory an Dosa.

## Talkers

| Yōma | Role | Combat category | Size | Combat stats | Skills |
|---|---|---|---|---|---|
| Nurikabe | Talker | Unspecified | Unspecified | Unspecified | Unspecified |
| Yamauba | Talker | Unspecified | Unspecified | Unspecified | Unspecified |

## Talker behavior

Talkers are not ordinary combat enemies. Their combat category, size, combat stats, and combat skills remain unspecified; do not create a combat profile for them.

- During a Talk encounter, Inspect repeats the exact offering stored on that Talker's map record and reports its current mood. Old Hag's mood is **impatient and expectant**; Nurikabe's is **wary and insistent**. A Nurikabe demand names one specific Spellbook from the canonical Spellbook ledger; its display name and canonical Spellbook ID remain tied to that demand. Inspect does not reroll the offering, alter the demand or mood, or change the encounter.

### Yamauba / Old Hag
- Authored manually in the map sidecar and initially allowed on any valid floor tile, provided the model's occupied bounds do not intersect wall, pillar, or chest geometry.
- Remains stationary during an encounter.
- Her encounter menu includes **Shop** as a fourth Player action alongside Give, Refuse, and Attack. Shop opens her five-slot accessory storefront; returning restores her encounter options without ending the encounter.
- Randomly requests one **Tarot**, **Lucky Tarot**, or **Gold**.
- Accepting the exact requested offering consumes one item/unit and produces ominous, antagonizing commentary about the tower.
- Refusal, or returning from the inventory without the requested item, ends negatively: she vanishes and relocates to a different valid room on the same floor. Her original demand is preserved.
- A neutral exit caused by an attack or active skill attempt leaves her in place; she is impressed by the Player's viciousness.

### Nurikabe / Wall Yōma
- Authored through yellow wall-edge markers. Consecutive collinear markers form one continuous Nurikabe wall run.
- Blocks crossing its marked edge until satisfied.
- Randomly requests one specific Spellbook selected from the canonical Spellbook ledger independently of Player inventory, a Tarot, Lucky Tarot, or a Yōma Charm.
- The demand persists if the Player refuses or exits neutrally. If the Player lacks the requested item, no item is consumed and the wall remains blocked.
- Accepting the exact requested item consumes one unit; Nurikabe rejoices and crumbles, its wall-edge movement blockers are removed, and the passage becomes traversable.
- A neutral exit caused by an attack or active skill attempt intimidates Nurikabe but does not remove it.

Both Talkers use the shared Battle/Turn lifecycle in a dedicated noncombat Talk mode. The mode has Player turns and Talker offerings only; it does not execute Companion turns, Enemy AI, damage, skills, Guard effects, or round-end combat effects.

## Existing Yōma rules

- **Unit-class Yōma:** Can be killed in one shot by Mercenary's Salpeter.
- **Seal exclusions:** Boss and Swarm Yōma cannot be targeted by Dosa's Seal. Stalkers remain eligible.
- **Weakened threshold:** 30% HP or less means 30% or less of maximum HP.

## Enemy experience

Defeating a Yōma awards Player XP according to physical size:

| Physical size | Player XP |
|---|---:|
| Small | 2 |
| Medium | 4 |
| Large | 6 |
| X-Large | 8 |

If a living Cursed Mirror participant is active in the battle, the XP award is halved.

## Yōma skills

Skill definitions and effects remain in the shared Skill Ledger. The roster records which skills each enemy is assigned; it does not redefine their mechanics.

## Hunter's Hound

A large werebeast and technically a Yōma, distinct from Dog and ordinary Charm Yōma.

### Inspect coverage
- While Hound is an active party participant, the shared combat Inspect report includes Hound's current condition and recognizable active effects. It uses plain player-facing language without numerical values or internal status names. Human form is described as unable to fight normally.

### Relationship and role
- A Hunter-controlled Companion with its own HP and MP, occupying one of the fixed Companion slots during Hunter battles.
- Completely under Hunter's control and trusts its master.
- Hound takes a player-commanded Companion turn in slot order; it does not act autonomously. Wolf form offers Guard, Roar, and Swipe; human form offers Guard and Eat, with Revert available at 50% HP. Eat is human-form only.
- Silently scouts and stalks, clears obstacles, and goads targets into Hunter's sights.
- Hunter indicates the target for Assault.
- Persistent Hound vitals remain stored under Player state and are synchronized with the Battle participant.

### Baseline

| Attribute | Value |
|---|---:|
| HP | 12 |
| MP | 8 |
| GP | 0 |
| Evolution | Cannot evolve |
| Progression | Levels like a human Player |
| Form | Wolf / human child |

### Forms
- **Wolf form:** A wolf-head silhouette is filled red in proportion to Hound's HP. Hound's commanded turn offers Guard, Roar, and Swipe. Eat is unavailable because wolf form cannot regenerate HP.
- **Human form:** Entered automatically when Hound's HP reaches 0. The portrait changes to a small girl's head silhouette, with the same HP gauge filling the silhouette as Hound recovers. Human Hound cannot attack and can only Guard and Eat. Eat is exclusive to this form.
- **Revert:** Once the human-form gauge reaches 50% of maximum HP, Revert appears on Hound's turn. The Hunter chooses when to revert; the threshold does not force the change. If the gauge is full before Revert is selected, Hound gains +2 damage and +1 HP regeneration for 2 Hound turns.

### Skills
- **Eat** — Human-form only. High Chance (75%) against any living enemy. On success, deals 1 damage and leeches up to 3 HP and 1 MP to Hound. The enemy is not consumed and remains eligible for normal combat loot.
- **Roar / Swipe** — Wolf-form Hound Yōma skills; consult the Yōma Ability Ledger for their definitions.

Hound's MP pool is separate from Hunter's. Bodyguard, Assault, and Poach are not Hound skills; they belong to the Hunter's Hunt discipline and spend Hunter MP.

## Distinction from Dog

The Hound is a Hunter-controlled Companion with its own persistent HP/MP, fixed party slot, and commanded Companion turn. Dog is a separate Dosa Companion with its own combat authority and progression. Hound's commanded skill control is not generalized to Dog or other Yōma.

## Corpse and loot handling

A Yōma deliberately turned into a corpse by an ability forfeits all normal combat loot it would otherwise drop.
- **Embalm:** Enemy takes 1 damage at each round end until death; normal combat loot is forfeited. When battle resolves, a persistent Burial Mound inventory item is created, carrying the fallen enemy's recorded abilities for later Tarot conversion.
- **Body Horror:** Subsumed target becomes a corpse after 2 turns.

Ability-generated rewards such as burial sand and Tarot conversion are separate from normal combat loot.

## Runtime encounter selection and manifestation

- Ordinary random encounters use a separate pool: Kappa, Yūrei, Oni, Undead Pikeman, Wisp Colony, and Worm Swarm. Stalkers, Bosses, and Talkers are excluded from this pool.
- The random encounter authority selects a movement-step threshold between **6 and 18**. Only successful exploration movement steps advance the counter; turning and blocked movement do not count. The threshold is selected again after an encounter counter reset.
- Map manifestations use a separate pool: Tsuchigumo, Tracker, Jorōgumo, Tengu, and Emperor's Armory. Contact is checked horizontally within a **0.75 world-unit** radius.
- Boss and Stalker map markers register manifestations; they do not add those Yōma to the ordinary random encounter pool. Boss randomized Spell/Condition slots are rolled when the manifestation encounter is created, with unique entries selected without replacement.
- Talkers remain a separate noncombat map encounter role and are not selected by either combat encounter pool.

## Spellbook Condition interaction

While Dissonance is active, each friendly Yōma Companion (including Dog, Hunter's Hound, and summoned Charm Yōma) has a 20% chance on its Companion turn to strike the Player for 1 damage. The effect lasts 2 turns. A triggered Dissonance attack consumes that Companion's action; an untriggered roll leaves its normal action available.

## Authored room spawns and key loot

- **Boss Marker** registers a map-positioned Yōma encounter selected from the existing Boss manifestation roster.
- **Stalker Spawn Marker** registers a map-positioned Yōma encounter selected from the existing Stalker manifestation roster.
- **Rusty Key**, **Silver Key**, and **Boss Key** markers are placed inside room terrain. Each marker queues one key for one Yōma that spawns in that room, whether through a room manifestation or a random encounter that occurs while the Player is in that room.
- A key-bearing Yōma drops its assigned key when defeated. Deliberate corpse creation that forfeits normal combat loot also forfeits the key.
- Multiple key markers in one room assign keys to successive Yōma spawns; one Yōma can carry no more than one key.


## World replacement lifecycle

Yōma Instance Authority owns the attachment point for instantiated Yōma models. CORE now clears map-bound Yōma instances before disposing the old World Instance, then rebinds the authority to the replacement World root before recreating map-authored Yōma. `rebindWorldRoot(worldRoot)` performs the cleanup and attachment-point update. Shared model templates remain owned by Yōma Generator and are not disposed during a world change.

Map-authored Old Hag and Nurikabe instances are recreated for the destination map. Boss and Stalker manifestations are re-registered from that map's markers. Per-map manifestation and Stalker progress are retained through the Hostile persistence category and its separate map-state ledger. Room key-drop assignments remain World-owned.


## Source audit note — Dissonance scope

The current Skill Ledger defines Dissonance with target `companion_yoma` and a 20% chance to attack the Player for 1 damage over 2 turns. This dossier describes the effect as applying to all friendly Yōma Companions, including Dog, Hunter's Hound, and summoned Charm Yōma. The Charm Yōma dossier instead describes only summoned Charm Yōma. The intended population is unresolved and must be confirmed before changing runtime behavior.

## Yōma condition and utility duration clocks

Negative conditions applied to hostile Yōma advance on the Yōma-turn / round-resolution clock, not on Player turns. Their existing damage, action suppression, and target-bound behavior remain unchanged. Enemy Crystal Stacks and accumulated Crystallize Stun chance retain their explicit two-turn expiry and are not folded into the general condition clock.

Hostile Split Off copies use a separate utility-turn lifetime: each copy loses one duration count after completing its own turn and is removed when that count reaches zero. This is distinct from Soul Etcher's Body Horror Split Off passive, which creates or evolves flesh Companions. Runtime: CORE_ENTRY **1.9.127**, Turn Authority **1.3.7**, Skill Ledger **1.0.41**.


## Enemy Press Turn action boundary

When a hostile Yōma's scheduled Enemy action begins, one icon is consumed from the shared Enemy Press Turn pool before its attack or skill resolves. One action consumes one icon regardless of the number of targets affected. Turn Authority publishes the changed pool immediately; phase progression does not charge the same action again. A missing or defeated Enemy has no action and does not consume an icon. An Enemy action does not resolve if the Enemy pool has no remaining icon.


## Hostile persistence ownership

Yōma Encounter Authority remains the owner of ordinary random encounter progression and last encounter selection. Its current snapshot validation/restoration interface is version **1.4.2**. Yōma Manifestation Authority remains the owner of map manifestation records and encounter triggers; its snapshot validation/restoration interface is version **1.3.1**, including the next generated-manifestation-ID counter. These are source owners, not persistence services.

The Hostile persistence category captures committed state from these owners and CORE-owned stalker lifecycle data. It does not own active Battle participants or World field objects. Per-map manifestation and stalker state are maintained in a separate Hostile map ledger rather than being embedded in the World map persistence payload. Hostile exact restore validates through the owning Yōma authorities before applying state. See STATE_PERSISTENCE_BLOB_RECEPTACLE_DOSSIER.md, Section 10.9.
