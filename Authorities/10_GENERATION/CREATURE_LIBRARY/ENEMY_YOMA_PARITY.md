# Enemy Yōma — 1:1:1 Parity Register

Status: **initial structural parity verified; semantic parity review in progress**.

This register covers the eleven combat-eligible enemy Yōma in the canonical roster. It excludes Nurikabe and Yamauba: they have visual builders, but are Talkers with no assigned combat category, size, stats, or combat skills. Hunter's Hound is also excluded; it is a Partner, not an enemy-roster entry.

## What counts as 1:1:1

Each canonical Yōma ID must resolve to exactly:
1. one Lore record describing identity, fictional nature, and visual cues;
2. one Logic record defining canonical identity and implemented gameplay behavior;
3. one Procedural record defining the model builder/specification and asset outputs.

A source file may currently contain more than one domain. This register cross-references the existing source material; it does not pretend the three records have already been split into independent files.

## Canonical parity matrix

| Canonical ID | Lore record | Logic record | Procedural record |
|---|---|---|---|
| `kappa` | `runtime/yoma/YOMA_ROSTER.js` → `YOMA_ROSTER.kappa.description`; `runtime/yoma/Yoma.md` → Enemy roster | `YOMA_ROSTER.kappa` (Unit, Small, 5 HP, 2 damage; Pester, Gnash) | `YOMA_GENERATOR.js` → `buildKappaModel`; builder registered as `kappa` |
| `yurei` | `YOMA_ROSTER.yurei.description`; Yōma dossier roster | `YOMA_ROSTER.yurei` (Unit, Small, 5 HP, 2 damage; Pester, Swipe) | `buildYureiModel`; builder registered as `yurei` |
| `oni` | `YOMA_ROSTER.oni.description`; Yōma dossier roster | `YOMA_ROSTER.oni` (Unit, Medium, 7 HP, 3 damage; Devour, Roar, Gnash) | `buildOniModel`; builder registered as `oni` |
| `undead_pikeman` | `YOMA_ROSTER.undead_pikeman.description`; Yōma dossier roster | `YOMA_ROSTER.undead_pikeman` (Unit, Medium, 7 HP, 3 damage; Devour, Swipe) | `buildUndeadPikemanModel`; builder registered as `undead_pikeman` |
| `wisp_colony` | `YOMA_ROSTER.wisp_colony.description`; Yōma dossier roster | `YOMA_ROSTER.wisp_colony` (Swarm, Medium, 4 HP, 3 damage; Swipe) | `buildWispColonyModel`; builder registered as `wisp_colony` |
| `worm_swarm` | `YOMA_ROSTER.worm_swarm.description`; Yōma dossier roster | `YOMA_ROSTER.worm_swarm` (Swarm, Small, 2 HP, 2 damage; Split, Devour) | `buildWormSwarmModel`; builder registered as `worm_swarm` |
| `tsuchigumo` | `YOMA_ROSTER.tsuchigumo.description`; Yōma dossier roster | `YOMA_ROSTER.tsuchigumo` (Stalker, X-Large, 15 HP, 5 damage; Swipe, Gnash, Pester) | `buildTsuchigumoModel`; builder registered as `tsuchigumo` |
| `tracker` | `YOMA_ROSTER.tracker.description`; Yōma dossier roster | `YOMA_ROSTER.tracker` (Stalker, Medium, 8 HP, 4 damage; Snipe, Gnash, Swipe, Pester) | `buildTrackerModel`; builder registered as `tracker` |
| `jorogumo` | `YOMA_ROSTER.jorogumo.description`; Yōma dossier roster | `YOMA_ROSTER.jorogumo` (Boss, X-Large, 17 HP, 7 damage; Devour, Swipe, Roar; 1 randomized skill slot) | `buildJorogumoModel`; builder registered as `jorogumo` |
| `tengu` | `YOMA_ROSTER.tengu.description`; Yōma dossier roster | `YOMA_ROSTER.tengu` (Boss, Medium, 10 HP, 6 damage; Needle Rain, Swipe; 2 randomized skill slots) | `buildTenguModel`; builder registered as `tengu` |
| `emperors_armory` | `YOMA_ROSTER.emperors_armory.description`; Yōma dossier roster | `YOMA_ROSTER.emperors_armory` (Boss, Large, 13 HP, 8 damage; Snipe, Needle Rain, Swipe, Shield) | `buildEmperorsArmoryModel`; builder registered as `emperors_armory` |

## Structural findings

- The canonical roster contains **13** IDs: 11 combat enemies plus 2 Talkers.
- The procedural builder registry contains the same 11 combat IDs plus `nurikabe` and `yamauba`.
- Therefore, all 11 combat-roster IDs currently have a corresponding registered procedural builder, and there are no extra combat builders in the inspected registry.
- This is **ID-level coverage**, not proof that every model accurately expresses its lore or that all visual details are complete.
- Lore descriptions are presently embedded in `YOMA_ROSTER.js`, alongside gameplay identity and stats. The dossier in `Yoma.md` supplies the category/size/stat rules and encounter context. These are source locations, not yet cleanly separated Lore and Logic records.

## Parity issues to resolve

1. **Swarm classification corrected:** Wisp Colony and Worm Swarm are both Swarm types. Their roster `category` and `combatCategory` now agree as `"Swarm"`; no separate Mass classification is intended.

2. **Description-to-model validation:** Builder presence alone does not prove the model implements every authored visual cue. Review each builder against its roster description and record matches, omissions, and deliberate stylization.
3. **Lore provenance:** The short visual descriptions in the roster are useful design briefs, but should not be mistaken for complete folklore or narrative biographies. Keep missing lore explicitly unknown.
4. **Randomized Boss abilities:** Jorōgumo's and Tengu's randomized slots are Logic. They should not alter their canonical visual identity or become Procedural inputs.
5. **Talker boundary:** Nurikabe and Yamauba stay outside enemy combat parity even though both have roster definitions and registered builders.

## Review order

Review each row in canonical-ID order. For each Yōma, validate the lore cues against the procedural builder, then check that the Logic record's category, size, stats, and skills remain independent of visual generation. Only mark a row fully 1:1:1 when all three records are explicit and the visual implementation has been inspected—not merely because a builder function exists.


## Lore-to-model fidelity review — first pass

Review basis: each builder's authored Three.js geometry, named parts, and material setup were compared with the visual cues in the matching `YOMA_ROSTER` description. This is a source-level inspection, not a rendered-image approval. "Present" means an identifiable implementation exists; it does not certify final visual quality.

### Kappa — `kappa`

- **Present:** bloated belly; pale green skin palette; bald head; snapping-turtle beak; turtle shell with rim/scutes; long fingers; webbed feet.
- **Partial / verify in render:** young-man scale and impish proportions are approximated by a compact humanoid body and a 1.8-unit builder height. "Shiny, wet appearance" is suggested by a low-roughness physical skin material, but the whole model does not yet establish a consistently wet surface.
- **No clear omission among the explicit anatomical cues.**
- **Logic boundary:** Small is the roster's gameplay size class; it should not be silently changed to Medium based on the prose comparison to a young man.

### Yūrei — `yurei`

- **Present:** floating torso; exposed hanging entrails; long arms extending unusually low with elongated digits; pale translucent body; mist around face and torso; tapering lower mist tail.
- **Partial / verify in render:** the description says the skin vanishes in and out of mist. Static translucent haze conveys spectral presence, but no fade/pulse animation is implemented in this builder.
- **No clear anatomical cue omitted.**

### Oni — `oni`

- **Present:** bulky/brutish body; dark near-black skin; yellow eyes; tusks; armored chest; fur-lined shoulder pieces and boots; heavy baton/club; large fists.
- **Partial:** the roster calls for traditional barbarian garb and cuirass/boots. The builder supplies a front cuirass, belt, armor cuffs, fur pauldrons and boots, but the outfit is a simplified visual shorthand rather than a fully layered garment set.
- **Unverified lore cue:** "Looks like Kahn's men, back from the dead" has no separately encoded insignia, uniform, or undead-specific visual treatment. The roster does not define what those identifiers should be, so no design detail is inferred here.

### Undead Pikeman — `undead_pikeman`

- **Present:** slender torso and legs; hunched posture; substantially oversized right shoulder/launching arm; spear held in the enlarged hand.
- **Partial:** the description says he aims/launches the spear with an archer's precision and drags the arm behind him. The model establishes the oversized arm and spear, but not the action/pose sequence or a clear dragging contact with the ground.
- **Missing / weak visual cue:** no explicit undead marker (skeletal exposure, decay, spectral treatment, etc.) is authored. The source description itself gives no specific undead anatomy, so this remains a design question rather than permission to invent one.

### Wisp Colony — `wisp_colony`

- **Present:** multiple small blue, pale-blue, red and orange flame-like lights; soft halos; curling trails; candle-flame scale and cluster silhouette.
- **Partial:** "dancing display" is represented by a dispersed arrangement, but the builder creates a static arrangement; no oscillation, drift, or flicker is authored.
- **Not a model-fidelity omission:** "Seek no harm but will harm if player gets too close" is encounter/AI behavior, not a visible anatomical cue. Keep it in Logic.

### Worm Swarm — `worm_swarm`

- **Present:** dense mass of many overlapping small dark/brown worm bodies; striped accents; wet material; exposed remains/bone; peripheral crawlers.
- **Partial:** ground spread is suggested by the low irregular mound and outer crawlers. The described tendency to take the shape of nearby structures and subsume whatever mass it covers is not implemented as environment-responsive geometry; the current builder always produces the same compact cluster.
- **Not a model-fidelity omission:** feeding, movement toward the player, and the Split/Devour skills belong to Logic/animation behavior, not the static base mesh.

### Tsuchigumo — `tsuchigumo`

- **Present:** large spider body; eight long jointed legs; earthen armor plates; filed horn stumps; dark bladed claw tips.
- **Partial:** the armor plates read as earthen plates, but their origin as armor taken from dead warriors is not visually legible without recognizable salvaged armor motifs. Claws are present, but "dulled" is not clearly communicated by their current pointed tips/material.
- **Not a model-fidelity omission:** striking from shadows and above is behavior/encounter presentation, not base anatomy.

### Tracker — `tracker`

- **Present:** fallen human hunter silhouette; mountain-style layered clothing; long ashen hair; bow; quiver and arrows.
- **Partial:** the builder includes both a bow and a quiver with arrows. The roster wording says "arrows and bow only"; no additional weapon is present. Garb is generic mountain-hunter shorthand because no more precise clothing specification is supplied.
- **No clear explicit visual cue omitted.**

### Jorōgumo — `jorogumo`

- **Present:** woman-like upper body; kimono and trim; large spider abdomen; eight enormous legs extending outward toward room edges; fan; long nails and visible venom drops.
- **Partial:** the legs' wide, low resting silhouette supports the room-edge description, but the builder does not encode a room-aware placement or wrapping animation. "Well-dressed" is represented by a basic kimono rather than detailed patterning/accessories.
- **No clear explicit visual cue omitted from the static identity silhouette.**

### Tengu — `tengu`

- **Present:** red skin; lean human proportions; feathered shoulders/back; long protruding nose; white hair; flared trousers; spruce leaf; lotus fan; black hanging mask.
- **Partial:** the feathering is concentrated around shoulders/back rather than a full feathered body. The builder's black eyes are present but visually understated.
- **No clear explicit visual cue omitted.**

### Emperor's Armory — `emperors_armory`

- **Present:** living tortoise form; brass chest body and lid; dark shell; conspicuous front crack; tortoise head and legs; floating swords, shield and spear.
- **Partial:** the "menagerie" is represented by a small fixed selection of floating weapons (seven sword forms, one shield and one spear). The roster's "other weapons" remains open-ended; no additional weapon types are specified. "Nearly impenetrable except for its crack" is a combat property and should remain in Logic, not be treated as a mesh requirement.
- **No clear explicit visual cue omitted from the authored core silhouette.**

## First-pass disposition

- **Strong static-description coverage:** Kappa, Yūrei, Tracker, Jorōgumo, Tengu, Emperor's Armory.
- **Coverage with a visible or authored limitation:** Oni, Undead Pikeman, Wisp Colony, Worm Swarm, Tsuchigumo.
- **Cross-domain items to keep out of the base-mesh checklist:** proximity hostility, attack behavior, fading/flickering/dancing, feeding/movement, ambush tactics, and combat durability. These belong to Logic or animation/encounter presentation.
- **No automatic edits to the model builders were made.** The gaps above are recorded as fidelity findings; any new anatomy or lore detail needs an explicit source/design decision.
- **Next useful visual pass:** render all eleven models in the same neutral turntable setup and inspect silhouette, material readability, proportions, and whether the noted partial cues are actually legible at gameplay camera distance.
