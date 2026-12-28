# Persistence Catalog

**Purpose:** Authority ownership map for the persistence model. This catalog identifies which existing state owner is responsible for each persistence section; it does not create new gameplay authorities or move live state.

## Ownership index

| Persistence section | Owning authority / category | Methods and state covered |
|---|---|---|
| Gameplay | `GAME_STATE_AUTHORITY` | The existing global Gameplay state record and its normal validated commits/restores. Gameplay remains whole; do not split it into smaller owners. |
| World | `WORLD_AUTHORITY` / `WORLD_INSTANCE` | All non-living field objects and their persistent field state; map transitions; encounter starts that lead to NPC conversations. |
| Hostile | Hostile persistence category, coordinated by CORE and existing Hostile state owners | Bosses, stalkers, Yōma encounter/manifestation state, and encounter starts that lead to combat. Hostile is a persistence category, not a new Authority. |
| Runtime_Talk | Runtime_Talk | Dialogue state and dialogue results. World owns the NPC-conversation encounter start; Runtime_Talk owns the conversation itself. |
| Runtime_Inspect | Runtime_Inspect | Results and state produced by Inspect usage. |
| Runtime_Notification_Party | Runtime_Notification_Party | Party interactions, including Dog's Feed item command, and inventory interactions that change inventory amounts or contents. |
| Battle | `BATTLE_AUTHORITY` and `TURN_AUTHORITY` | Active battle session; Participant Log; Turn Order Registry; Eliminative slot mechanics. Hostile hands off combat encounters to Battle. |

## Boundary rules

- Gameplay remains the canonical global state record. Persistence observes successful commits; it does not become a gameplay authority or alter live state during capture.
- World owns non-living field objects and NPC-conversation encounter starts. Hostile owns bosses, stalkers, and combat encounter starts.
- Hostile-to-Battle is a handoff: Hostile owns the encounter start; Battle owns the active battle session and its participant, turn-order, and slot mechanics.
- Runtime_Talk, Runtime_Inspect, and Runtime_Notification_Party retain their separate interaction-state ownership. Do not fold these states into Gameplay, World, Hostile, or Battle.
- Battle checkpoints are taken at each player-turn opening. Each checkpoint has a unique silent reference and records the relevant battle/participant state plus turn/phase identity and metadata. Identical payloads may reuse immutable content blobs while retaining distinct checkpoint occurrences.
- CORE_ENTRY may coordinate capture, restoration, and owner handoffs. It is not a substitute state owner.

## Implementation tracking

- **Connected:** Gameplay blob capture and Hostile persistence capture are connected to runtime startup on the current sandbox branch.
- **Still to implement and verify:** World, Runtime_Talk, Runtime_Inspect, Runtime_Notification_Party, and Battle persistence models and their owner-mediated restore paths.
- **Do not infer missing APIs:** This catalog assigns responsibilities by method behavior and state ownership. Concrete method names/signatures must be taken from the owning Authority's implementation and verified there; this document does not invent them.
- **Separate remaining work:** persistence logs/access interface, retention and garbage collection, and measured performance verification.

**Scope:** This is an ownership index, not permission to change gameplay behavior, split Gameplay, move state between owners, or broaden the UI.
