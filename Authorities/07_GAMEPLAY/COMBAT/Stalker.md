# Stalker Dossier

**Status:** Canonical gameplay/design dossier. The Stalker marker produces the footprint trail as part of its existing Room Ambush behavior. Mimic Chest behavior is also implemented; the Bakaneko Eye reveal remains outstanding.

## 1. Identity and role

A Stalker is a map-authored hostile presence that escalates exploration into a Stalker Yōma manifestation encounter. Stalker markers are authored in map placement data and resolved by CORE against the active map's room lookup and the eligible Stalker manifestation pool.

The Stalker is not a continuously roaming enemy actor during exploration. Its room pressure is driven by successful Player grid movement. Turning, blocked movement, and other non-movement actions do not advance the room-step counter.

CORE coordinates marker lifecycle and encounter dispatch. Yōma Manifestation Authority owns the manifested hostile encounter. Hostile persistence captures marker progression with the encounter and manifestation state.

## 2. Forms and appearances

Stalker forms are map-authored variants. Each form defines how the presence presents itself before the underlying Stalker encounter is triggered.

### 2.1 Stalker Marker / Room Ambush — implemented

**Map placement type:** `stalkerSpawnMarker`

- Registers the Stalker marker at its authored map tile and associates it with the containing room.
- Selects an eligible Stalker Yōma from the current manifestation pool when the marker is registered.
- Counts successful Player movement steps while the Player is inside the marker's room.
- The 11th successful in-room step arms the ambush and records the warning: “Something is approaching fast.”
- The next successful movement step triggers the Stalker manifestation at the Player's current world position. A marker that has already triggered does not trigger again during that marker's active lifecycle.

**Footprint appearance and movement**
- The existing Stalker marker itself produces the paired bare-foot SVG decal at `Authorities/09_ASSET/STALKER/FOOTPRINT_DECAL.svg`. There is no separate footprint placement type or Designer marker.
- The marks are deep, stale-blood red: dark, dried, muted crimson, not bright red or fresh glossy blood. They are transparent floor-level World marks, not floating particles or a visible creature.
- On the first successful in-room movement step, the paired decal appears on the floor tile directly behind the Player, opposite the Player's cardinal facing direction.
- Each subsequent successful Player movement step extends the Player's recorded cardinal tile path. The decal creeps along those exact grid segments toward the Player; it does not cut diagonally across the room. Its 12-step progression reaches the Player on step 12 and uses the same 380 ms eased movement window as the Player's World movement animation.
- The paired prints rotate to align with the cardinal path segment they are currently following.
- The decal receives no updates while the Player is stationary. Turning in place, blocked movement, and non-movement actions do not advance it; it stops between successful movement steps.
- On the 12th successful in-room movement step, the decal completes its approach onto the Player's current tile; the Stalker manifestation begins when that final decal movement completes.
- The trail is a presentation layer over the existing Stalker room-step encounter lifecycle. It does not create a second marker, encounter counter, or encounter dispatch path.

### 2.2 Mimic Chest — implemented

**Map placement type:** `stalkerMimicChestMarker`

- Uses the same room association and Stalker Yōma selection as the Room Ambush Marker.
- Creates a World-owned Mimic Chest at the authored marker position.
- On first entry into the containing room, CORE records a subtle hint that the chest's proportions seem slightly wrong.
- The chest is the visible deceptive object; the Stalker manifestation is still resolved through the existing Stalker encounter path.

**Appearance:** An ordinary-looking chest with subtly incorrect proportions. The current implementation does not expose the Stalker Yōma before the encounter.

### 2.3 Bakaneko reveal — design specified; runtime outstanding

**Eye inspection reveal**
- A completed Inspector Eye scan of the moving footprint trail reveals a Bakaneko sitting on the exact tile where the footprints end at the time of inspection.
- The cat is sitting calmly and grooming itself, as if the strange trail were entirely ordinary.
- The cat is not revealed at the Stalker marker's authored tile unless that is also the current endpoint.
- The reveal should be quiet and uncanny, not a combat transformation or an aggressive attack animation.
- The reveal is tied to the trail's terminal tile and must not alter encounter progression, marker state, or Stalker selection.

**Folklore-informed appearance direction**
- The bakeneko is a supernatural cat associated in Japanese folklore with transformation, age, uncanny behavior, and deceptive or human-like abilities.
- It can appear almost indistinguishable from an ordinary domestic cat; an overtly monstrous body is not required.
- Keep the revealed cat recognizably feline and initially mundane. Its calm grooming behavior should contrast with the impossible blood-red footprints.
- This form is specifically a **bakeneko**, not a nekomata. Do not add a forked / two-tailed silhouette as a default visual shorthand; that feature is more strongly associated with nekomata in common folkloric descriptions.
- The grooming pose and stale-blood footprints are Xanadu's original presentation choices, not claims about a fixed traditional bakeneko legend.

**Lore references**
- [YOKAI.JP — Bakeneko](https://yokai.jp/en/yokai/bake-neko): old-cat transformation, uncanny behavior, human-like forms, and historical depictions.
- [Springer Nature — Rikuchiku](https://link.springer.com/chapter/10.1007/978-3-032-08005-9_4): distinguishes bakeneko and nekomata and discusses age-related supernatural transformation and deceptive behavior.
- [The Inuyasha Companion — Bakeneko cultural notes](https://2fwww.furinkan.com/iycompanion/culture/references/bakeneko.html): folklore examples of shape-changing cats, including both harmful and benevolent manifestations.

**Implementation boundary:** The Stalker marker's paired footprint asset, World decal, grid-step progression, stationary stop behavior, and 12th-step arrival are implemented. Inspector Eye acquisition of the footprints and the Bakaneko reveal are not implemented.

## 3. Stalker Battle Map room type

Stalker encounters use a dedicated authored Battle Map room type, separate from both the standard yellow Battle Room and the red Boss Room.

- **Floor type:** `stalkerRoom`.
- **Terrain color:** dark grey `#404040`.
- **Designer control:** on a floor whose role is `Battle Map`, choose **Stalker Room · dark grey** from the **Battle Floor → Room type** selector. The same type is available as a terrain-paint tool for Free Draw.
- The Battle Floor preset applies the selected room type to its complete square footprint. Free Draw allows irregular Stalker Room footprints.
- Place the Battle Player on a tile belonging to the Stalker Room. The room uses the existing Battle Map footprint, sizing, and encounter-capacity rules.
- CORE requires Stalker-category encounters to arrive on `stalkerRoom` terrain and rejects non-Stalker encounters in that room. Boss Yōma continue to require `bossRoom`; standard encounters use `battleRoom`.
- This floor type defines the destination battle-room terrain only. Stalker Spawn and Mimic Chest markers remain separate exploration-map encounter triggers and continue to dispatch through the existing Stalker manifestation lifecycle.
- Legacy XMAP/mapdata records using `battleRoomDark` are normalized to `stalkerRoom` when loaded; new Designer exports use `stalkerRoom`.

## 4. Shared Stalker encounter rules

- Stalker markers are registered from map placements and associated with the room containing the authored marker tile.
- A marker selects an eligible Stalker Yōma from the manifestation pool at registration.
- The room-step ambush is independent of the post-battle follow-up roll.
- After a non-Talk battle ends in a room containing a Stalker marker, CORE independently rolls Low Chance (20%) to begin a Stalker follow-up battle immediately.
- The post-battle follow-up does not recursively trigger another follow-up and does not consume or reset the room-step ambush progression.
- Stalker encounters use the existing Yōma Manifestation / Battle lifecycle and normal encounter resolution. The marker does not own a parallel combat system.

## 5. Safe rooms and room boundaries

- Safe Room terrain suppresses Stalker room-step progression for the Player's current tile.
- Safe-room suppression is based on the current tile's terrain, not merely membership in a connected room lookup component.
- A marker's step progression is associated with its authored room. Movement outside that room does not increment its room-step counter.
- A Stalker marker must resolve to a valid room and an eligible Stalker Yōma; invalid placements are skipped with a diagnostic warning.

## 6. State and persistence

CORE currently stores each active marker's identity, map identity, authored index, selected Yōma ID, authored position, room ID, mimic flag, mimic-hint state, room-step count, armed state, and ambush-triggered state.

The Hostile persistence payload captures the Stalker marker collection, Stalker encounter number, and last Stalker room ID alongside Yōma Encounter and Yōma Manifestation snapshots. Marker restore validates unique identities and finite saved positions.

CORE's Hostile snapshot copies the complete marker record, including the Footsteps start tile and recorded cardinal path. The decal mesh, texture, and in-progress animation remain transient World presentation state rather than a separate persistence owner; after a restore, the next successful in-room movement update recreates the decal from the restored marker path. Any future endpoint or reveal state remains subordinate to the marker and active map identity.

## 7. Ownership and implementation map

| Concern | Owner |
|---|---|
| Map-authored marker registration and room-step orchestration | CORE_ENTRY |
| Footprint decal mesh, texture loading, and movement animation | World Instance |
| Public decal lifecycle API | World Authority |
| Stalker Yōma selection and manifestation encounter | Yōma Manifestation Authority |
| Active battle membership and encounter lifecycle | Battle Authority |
| Map chest object creation and world placement | World Authority |
| Marker / manifestation / encounter persistence | Hostile persistence integration in CORE |
| Eye scan presentation and target acquisition | Interface / World interaction path, coordinated by CORE |

The footprint presentation is not a new Stalker combat executor, Yōma category, or persistence authority. It is attached to the existing Stalker map marker and encounter path.

## 7.1 Dedicated Stalker Battle Map room type

The dedicated Stalker Battle Map room type is implemented as `stalkerRoom` with dark-grey `#404040` terrain. It is distinct from standard `battleRoom` and Boss `bossRoom` terrain. The Designer exposes it in Battle Floor room-type selection and Free Draw; Dungeon Builder parses and validates it; CORE_ENTRY **1.9.196** enforces Stalker-category arrival eligibility. Legacy `battleRoomDark` mapdata is normalized to `stalkerRoom`.

## 8. Verification status

- Existing Room Ambush and Mimic Chest marker behavior is present in CORE source.
- Existing room-step threshold is 11 to arm, with the next successful movement step triggering the encounter.
- Existing post-battle follow-up is a separate 20% roll.
- The existing Stalker marker creates a deep stale-blood-red paired footprint decal behind the Player on first movement in its room.
- The decal advances only on successful Player grid steps, animates over the Player's 380 ms movement window, and stops when movement stops.
- On step 12, the decal reaches the Player's current tile and its completion callback starts the Stalker manifestation.
- Inspector Eye acquisition and the Bakaneko grooming reveal remain unimplemented.
- Dungeon Builder version **1.7.7**, CORE_ENTRY version **1.9.196**, and World Instance version **1.7.28** are the current source versions checked for this dossier pass. Source and workflow verification are recorded in the changelog; no claim of manual visual playtesting is made.
