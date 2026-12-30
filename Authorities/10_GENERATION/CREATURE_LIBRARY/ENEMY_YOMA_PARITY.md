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
| `wisp_colony` | `YOMA_ROSTER.wisp_colony.description`; Yōma dossier roster | `YOMA_ROSTER.wisp_colony` (legacy category Mass; combat category Swarm; Medium, 4 HP, 3 damage; Swipe) | `buildWispColonyModel`; builder registered as `wisp_colony` |
| `worm_swarm` | `YOMA_ROSTER.worm_swarm.description`; Yōma dossier roster | `YOMA_ROSTER.worm_swarm` (legacy category Mass; combat category Swarm; Small, 2 HP, 2 damage; Split, Devour) | `buildWormSwarmModel`; builder registered as `worm_swarm` |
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

1. **Mass vs Swarm terminology:** Wisp Colony and Worm Swarm use legacy `category: "Mass"` while `combatCategory: "Swarm"`. The dossier's combat taxonomy calls this category Swarm. Preserve the distinction in the parity record; do not rename either field until all consumers are checked.
2. **Description-to-model validation:** Builder presence alone does not prove the model implements every authored visual cue. Review each builder against its roster description and record matches, omissions, and deliberate stylization.
3. **Lore provenance:** The short visual descriptions in the roster are useful design briefs, but should not be mistaken for complete folklore or narrative biographies. Keep missing lore explicitly unknown.
4. **Randomized Boss abilities:** Jorōgumo's and Tengu's randomized slots are Logic. They should not alter their canonical visual identity or become Procedural inputs.
5. **Talker boundary:** Nurikabe and Yamauba stay outside enemy combat parity even though both have roster definitions and registered builders.

## Review order

Review each row in canonical-ID order. For each Yōma, validate the lore cues against the procedural builder, then check that the Logic record's category, size, stats, and skills remain independent of visual generation. Only mark a row fully 1:1:1 when all three records are explicit and the visual implementation has been inspected—not merely because a builder function exists.
