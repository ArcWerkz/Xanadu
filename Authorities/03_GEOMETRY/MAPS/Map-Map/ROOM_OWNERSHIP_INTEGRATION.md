# Map-Map / Map Designer — Room Ownership Integration

## Rule

Every placed object and prop belongs to exactly one Room when its placement lies inside a Room boundary. The editor derives the association automatically. Authors do not manually choose a Room ID.

The same rule applies to decorative and functional placements. It is not limited to event objects.

## Covered placements

Room association must be applied consistently to:

- Every entry in the Map Designer's placed-object collection (`placements`), including props, torches, pillars, keys, chests, boss markers, and spawn markers.
- Props attached to a structure through Map-Map snap points.
- Backdrop/scenery placement anchors and other authored placed-object records.
- Any future placeable model category added to Map-Map.

Floor-wide environment settings such as a skybox are theme configuration, not room-owned placements.

## Ownership derivation

- Room Maker geometry is authoritative during authoring.
- On placement or movement, resolve the object's anchor position against the room geometry and assign the containing Room ID.
- Persist the resulting `roomId` on the object's stable placement record.
- Runtime event lookup uses the saved Room ID; runtime does not repeatedly infer membership from screen or tile coordinates.
- An object outside all Rooms has no Room association and cannot participate in room-scoped event queries. If a required object type must be room-owned, validation rejects it until placed inside a Room.
- Overlapping room boundaries are invalid and must be corrected before compile.

## Identity and movement

The current Designer uses coordinate-derived placement keys such as `x,z,slot,side,type`. These are useful lookup keys but are not durable identity. The current Map-Map payload also keys per-object settings by those placement keys.

Before room ownership is added, introduce a stable `objectId` for each placement. Coordinate keys may remain as indexes, but they must not be the identity used by room ownership, Map-Map settings, prop attachment, or event references.

When a placement moves or changes facing:
1. Preserve its `objectId`.
2. Recompute `roomId` from its new anchor position.
3. Move or update all Map-Map records by `objectId`, not by the old coordinate key.
4. Preserve prop attachment, material settings, lighting, transforms, pin, and snap-point relationships.
5. If the object crosses into another Room, its Room ID changes automatically.

## Runtime event boundary

Room ID is the event scope. A silver key placed in Room A is visible and collectible only in Room A. Door transitions connect Rooms but do not merge their event scopes. Building membership organizes Rooms and does not implicitly share their contents.

## Required validation

- Every stable placement ID is unique within its XMAP floor.
- A placement cannot reference a missing Room ID.
- A placement cannot belong to more than one Room.
- The stored Room ID must agree with the room geometry at compile time.
- Moving an object must update room ownership and preserve all object-authored Map-Map data.
- Room IDs must remain stable when unrelated objects are added, removed, moved, or reordered.
- Legacy XMAP files without Room Maker data remain loadable; they require a deliberate migration/authoring pass before room-scoped events can be enforced.

## Known current discrepancy

The Map Designer now routes both placement movement and facing-handle rekeying through `moveMapMapPlacementRecords()`. That helper transfers the placement's `objects`, `props`, and `zones` records together, preventing Map-Map settings and prop/event metadata from being stranded under the old coordinate key. This is an incremental key-consistency fix, not yet a replacement for stable `objectId` identity.

The audited source does not yet define Room Maker geometry or persist Room IDs. This document defines the integration contract; it does not claim that Room Maker or room-scoped runtime enforcement is implemented.
