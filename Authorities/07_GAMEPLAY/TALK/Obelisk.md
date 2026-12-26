# The Obelisk — Talk NPC Dossier

The Obelisk is the third map-authored Talk NPC, alongside the Old Hag and Nurikabe. It is a silent, glowing stone that pulses beside a dim altar assembled from bone and wire. Inspecting its map object starts the existing Talk encounter lifecycle; the Obelisk is not an enemy and does not use an ordinary combat profile.

## World presentation and placement

- **Map object:** `obelisk`, centered on a tile.
- **Editor marker:** black upward-facing triangle.
- **Required terrain:** light-pink `safeRoom` terrain.
- **World model:** a glowing faceted stone, emissive pulse and point light, bone supports, and a wire altar ring.
- **Multiplicity:** one Obelisk per floor. The floor must also contain at least one other eligible ordinary room so failed Transmog can relocate the Obelisk.
- **Inspection:** forward Inspect on the registered Obelisk target starts the Talk encounter.

The Obelisk's room is a Safe Room. Safe Room floor meshes use the same `MAT-FLOOR-START-001` material target as the beige Player start room. When a Transmog fails, the Obelisk moves to another eligible ordinary room on the same floor; its previous room returns to ordinary room terrain and the destination room becomes the new Safe Room.

## Safe Room rules

- Random Yōma encounters and room Stalker manifestations are suppressed while the Player is in the active Obelisk room.
- On entering the room, CORE clears all persistent Player Conditions and Dog's equipped Spellbook Condition slot.
- The entry cleanse occurs once per room entry, not on every movement step.
- The safe-room state is attached to the Obelisk's current room. It follows the Obelisk when it relocates.
- A same-floor portal handoff into the Safe Room also resolves the Condition cleanse.

## Action Commands

The Obelisk exposes four Talk action commands: **Craft**, **Fuse**, **Distill**, and **Transmog**.

### Craft

- **Cost:** 500 Gold.
- **Result:** On success, creates one regular Tarot carrying a random canonical Yōma skill.
- **Failure:** Low Chance (20%); produces nothing.
- Gold is deducted before the roll and is spent on failure.

### Fuse

- **Cost:** 1,100 Gold.
- **Result:** On success, creates one Lucky Tarot carrying a random canonical Yōma skill.
- **Failure:** Low Chance (20%); creates one regular Tarot instead.
- Gold is deducted before the roll and is spent on failure.
- This is an Obelisk Gold transaction, not the shared Inventory action that combines two regular Tarots.

### Distill

- **Input:** One regular Tarot or Lucky Tarot from Inventory.
- **Result:** Consumes the selected card and converts it into healing mist, restoring up to 4 Player HP and 4 Player MP, capped by current maximums.
- The transaction can be used even when one or both resources are already full; only the actual restored amounts are gained.

### Transmog

- **Inputs:** One physical Spellbook and one separate regular Tarot or Lucky Tarot from Inventory.
- **Consumption:** Both inputs are consumed on every attempt.
- **Outcome roll:**
  - Low Chance (20%): creates a random Accessory with a random defined slot and rarity.
  - Medium Chance (40%): creates a random Spellbook not already owned in Inventory or equipped in Dog's Spellbook Condition slot.
  - Remaining 40%: failure.
- If no unowned Spellbook remains, a Spellbook outcome cannot be awarded and resolves as failure.
- **Failure consequence:** The Obelisk closes the shop, ends the current Talk encounter, and relocates to another eligible room on the same floor. The destination room becomes the Safe Room and the previous room returns to ordinary room terrain.

The Obelisk's Transmog is a world-NPC service. It is not the retired Dosa Transmog class ability, which remains WIP-only and has no active Player-class registration.

## Runtime authority path

1. Dungeon Map Designer authors the light-pink `safeRoom` terrain and centered `obelisk` placement.
2. Dungeon Builder validates the terrain, placement type, center slot, and one-Obelisk-per-floor limit.
3. CORE activates map content, creates the Obelisk model through World Authority, registers its Inspect target, and associates the Obelisk with its room component.
4. CORE starts the shared Talk encounter when the registered target is inspected and routes the four Obelisk commands.
5. Gameplay State owns Gold, Tarot, Spellbook, Accessory, HP/MP, and Condition transactions. CORE owns Talk command routing, narration, and the failed-Transmog relocation event.
6. World Authority updates active map terrain and World Instance material targets when the Safe Room moves. CORE refreshes world materials and updates the Obelisk Inspect target.

## Source files

- [CORE Entry](../../00_CORE/CORE_ENTRY.js) — Talk registration, commands, room entry, encounter suppression, and relocation.
- [Gameplay State Authority](../GAME_STATE_AUTHORITY.js) — Tarot crafting/fusion, Distill, Transmog, and Condition clearing.
- [World Authority](../../01_WORLD/WORLD_AUTHORITY.js) and [World Instance](../../01_WORLD/WORLD_INSTANCE.js) — Obelisk model, room material targets, and active map terrain.
- [Dungeon Builder](../../03_GEOMETRY/DUNGEON_BUILDER.js) and [Dungeon Map Designer](../../03_GEOMETRY/DUNGEON_MAP_DESIGNER.html) — safe-room terrain and Obelisk object validation/authoring.
- [Interface Authority](../../08_INTERFACE/INTERFACE_AUTHORITY.js) — Obelisk Talk commands and inventory selection.
- [CORE runtime dossier](../../00_CORE/CORE.md), [World dossier](../../01_WORLD/WORLD.md), [Geometry dossier](../../03_GEOMETRY/GEOMETRY.md), and [Gameplay State dossier](../GAME_STATE.md) — authority boundaries and runtime summaries.
