# Xanadu — Interaction State Persistence and Blob Receptacle

**Document type:** Architecture dossier  
**Status:** Proposed architecture consolidated from design discussion; not an implementation specification  
**Branch:** `Performance/garbage-collection`  
**Scope:** Interaction-triggered state retention, event records, battle/world checkpoints, blob deduplication, Logs applet, restoration, and performance boundaries.

---

## 1. Purpose

Xanadu's runtime performance concern includes allocation pressure caused by recursive cloning of nested state structures and repeated distribution of broad snapshots. As state grows, unchanged data can be traversed and copied repeatedly even when a commit affects only a small part of the game.

This dossier defines the discussed direction for separating active runtime state from retained state history.

The objectives are to:

- Retain meaningful, committed game-state changes without continuously duplicating the complete runtime.
- Categorize records by the authority and kind of state involved.
- Store immutable state payloads in an external receptacle and refer to them by stable tokens.
- Keep a human-readable event journal whose entries link to the state records they describe.
- Create a silent battle checkpoint at every player-turn opening.
- Reuse identical payloads while preserving distinct event and checkpoint identities.
- Provide a Logs applet that can inspect and recall retained state.
- Reduce allocation pressure rather than merely moving full-state cloning into a storage layer.

This is an architecture proposal consolidated from discussion. It does not assert that the described storage adapter, schema, applet, or authority integration already exists.

## 2. Core principle: persist committed perceived changes

Persistence is triggered when a perceived result or change occurs and is committed by the relevant authority.

Examples include:

- An area transition.
- A chest being opened and its state changing.
- A false item producing a result that changes its state.
- A player receiving currency or an item.
- A world object changing state after interaction.
- A battle participant's state changing as a result of a committed action.
- The opening of a player turn, which creates a battle checkpoint even when that checkpoint's payload is identical to the previous one.

The trigger is the committed result, not merely an attempted interaction.

An attempted interaction that produces no state change does not create a state restoration point. A diagnostic or behavioral log may still be useful for failed or rejected interactions, but that record must not be mistaken for a committed state record.

The persistence system is not intended to record every intermediate simulation calculation. It retains meaningful results of interactions and the specific checkpoints agreed for battle state. This permits less deterministic runtime behavior without requiring the persistence pipeline to reproduce every intermediate frame or calculation.

**Rule:** no committed change means no interaction state restore point. A completed event transaction must not point to state that was not successfully retained.

## 3. Separation of responsibilities

The architecture has four principal responsibilities:

### 3.1 Live runtime

The runtime owns active behavior and the working state needed by gameplay. Authorities continue to evaluate actions, enforce rules, and commit changes in their respective domains.

The runtime must not depend on the Logs applet being open in order to operate or record a change.

### 3.2 Persistence/receptacle layer

The persistence layer receives committed changes and designated checkpoints. It classifies them, assembles the relevant state payload, stores or reuses an immutable blob, and makes the resulting token available to the record/index process.

It is not a second gameplay runtime and does not decide gameplay outcomes.

### 3.3 Event journal and index

The journal stores distinct event records and checkpoint references. It provides chronological and categorical access to what happened and which retained state records are associated with it.

Event identity and blob identity are different. Deduplicating an identical payload must not erase a separate event or checkpoint occurrence.

### 3.4 Logs applet

The Logs applet is the user-facing access and load-bearing interface. It displays event reports, exposes blob-token links, inspects retained state, and initiates validated recall/restoration.

It is not the storage engine and must not bypass authority validation when restoring state.

## 4. High-level data path

```text
INTERACTION / TURN OPENING
          |
          v
RELEVANT AUTHORITY EVALUATES
          |
          v
COMMITTED RESULT OR CHECKPOINT TRIGGER
          |
          v
CLASSIFY CHANGE / RECORD
          |
          +----------------------+
          |                      |
          v                      v
    EVENT RECORD          STATE PAYLOAD
          |                      |
          |                      v
          |               CANONICALIZE
          |                      |
          |                      v
          |                CONTENT HASH
          |                      |
          |                      v
          |              BLOB RECEPTACLE
          |                      |
          +----------+-----------+
                     |
                     v
             JOURNAL / TOKEN INDEX
                     |
                     v
                 LOGS APPLET
                     |
              +------+------+
              |             |
              v             v
          EVENT VIEW    INSPECT / RECALL
```

The authority commit is the source of truth for whether a state change occurred. Persistence consumes the committed result; it should not infer success from an attempted action or a UI animation.

## 5. Record categories

Initial conceptual categories:

| Category | Responsibility | Example records |
|---|---|---|
| Gameplay | Player-facing game state changes | Currency acquired, inventory changed |
| Battle | Battle and participant restoration state | Player-turn opening checkpoint, committed participant state |
| World | Area and object state changes | Area transition, chest opened, false item state changed |
| Logs | Journal/index metadata and references | Event report, checkpoint identity, token links |

These are record categories, not necessarily a requirement to create one independent physical storage service per category. The storage backend and exact partitioning remain undecided.

Records should identify the authority/category that owns the state. Cross-category references may be included where one event affects or needs to inspect multiple state domains.

## 6. Immutable blob payloads and tokens

A blob represents an immutable retained state payload. Once written, it is not modified in place. A later, different state is represented by another payload.

A blob token must identify one exact immutable payload. It must not be a mutable alias such as `latest`, because historical events and checkpoints must continue resolving to the exact state they originally referenced.

The token is both:

- A locator used to retrieve the payload.
- An identity for the exact retained payload.

A conceptual reference envelope is:

```js
{
  token: "blob://immutable-state-reference",
  authority: "GAME_STATE",
  schemaVersion: 1,
  contentHash: "hash-of-canonical-payload",
  revision: 1043
}
```

This is illustrative only. The final token syntax and record schema have not been selected.

## 7. Net-code record envelope

The write process needs a structured record that can be stored, validated, indexed, and recalled. The envelope should identify the protocol, schema, session, authority, revision, record type, payload reference or payload, integrity value, and timestamp where applicable.

Conceptual example:

```js
{
  protocol: "XANADU_STATE",
  schemaVersion: 1,
  sessionId: "session-id",
  revision: 1043,
  authority: "GAME_STATE",
  recordType: "interaction-state",
  payload: {
    // Only the relevant retained state for this record.
  },
  checksum: "integrity-hash",
  timestamp: 0
}
```

The envelope and payload have separate responsibilities. The envelope provides identity, routing, compatibility, and integrity metadata. The payload carries the retained state.

The example is not a final schema and does not prescribe a transport protocol, binary encoding, hash algorithm, or network topology.

## 8. Event journal

### 8.1 Human-readable event plus token

The event log should print the event in a readable, structured report. The report itself contains a link to the relevant blob token. The intended presentation resembles a PDF-style chart or report: event data is displayed directly, and the token provides access to the retained state.

Illustrative entry:

```text
EVENT: FOUND GOLD

Event ID: EVT-001043
Revision: 1043
Authority: GAMEPLAY
Actor: PLAYER

RESULT
Currency acquired: +25

STATE TOKEN
blob://gameplay-state-reference

RELATED STATE
blob://battle-state-reference
```

The example is illustrative and does not establish actual currency rules or a final UI layout.

### 8.2 Event record versus state payload

An event record describes what happened. A blob preserves the state associated with that event or checkpoint.

The event record should be compact and displayable without loading the full state payload. It can contain event identity, category, event type, actor, result summary, timestamp, and one or more state references.

Conceptual event structure:

```js
{
  eventId: "EVT-001043",
  revision: 1043,
  category: "GAMEPLAY",
  eventType: "FOUND_GOLD",
  actor: "PLAYER",
  result: {
    currencyDelta: 25
  },
  stateReferences: {
    gameplay: "blob://gameplay-reference",
    battle: "blob://battle-reference"
  },
  timestamp: 0
}
```

Event history must remain distinct even when two events refer to the same deduplicated blob. Two occurrences are two events, even if the resulting payloads are byte-for-byte identical.

## 9. Battle checkpoints

At the opening of every player turn, the system creates a battle checkpoint reference. The checkpoint silently records the relevant battle and participant state at that turn opening.

This is a checkpoint trigger, not necessarily a visible journal event. The checkpoint identity should remain available for restoration and inspection.

Every player-turn opening receives a unique checkpoint identity, even when its state payload is identical to the previous checkpoint.

Example:

```text
CP-001 -> BLOB-A
CP-002 -> BLOB-A
CP-003 -> BLOB-B
CP-004 -> BLOB-B
```

CP-001 and CP-002 are separate points in battle history. They happen to reference the same immutable payload. CP-003 and CP-004 similarly share a payload with each other.

The checkpoint record should preserve its own identity and contextual metadata, including session, turn/phase identity, authority revision, timestamp where applicable, schema version, and blob token. These metadata values must not be folded into the payload hash if doing so would prevent identical state payloads from being deduplicated.

Battle checkpoints are distinct from ordinary gameplay/world interaction events. They should not cause the entire persistent gameplay state to be cloned merely because a battle turn opened.

## 10. World-state persistence

World persistence follows the same interaction-driven model.

Examples:

- Area transition: record the transition result, including the relevant origin/destination and resulting world state.
- Chest opened: record the chest identity, the interaction result, and the resulting chest state.
- False item state changed: record the item/entity identity, prior/resulting state as appropriate, and the committed outcome.
- Other world object interactions: retain the resulting object state when the interaction changes it.

The persistence layer should retain the state after the interaction successfully commits. It should not create a restore point for a no-op interaction.

The world does not need a continuous full-world snapshot for each simulation update. It needs enough committed state records and references to support the intended history and restoration model.

## 11. Content-based deduplication

### 11.1 Agreed behavior

Every player-turn opening creates a unique checkpoint reference. If its state payload is identical to an existing payload, the checkpoint reuses the existing blob.

The same deduplication principle applies to world-state payloads.

Deduplication is based on a deterministic content hash of the canonical state payload, not on event ID, checkpoint ID, timestamp, or revision alone.

### 11.2 Conceptual process

1. Assemble the relevant state payload.
2. Canonicalize it deterministically.
3. Calculate its content hash.
4. Check whether a verified blob for that content already exists.
5. If it exists, reuse its token.
6. If it does not exist, write a new immutable blob.
7. Verify the written payload.
8. Create the new event/checkpoint reference using the resulting token.

Canonicalization must make equivalent payloads hash consistently. The exact canonical serialization and hashing algorithm remain unresolved.

### 11.3 Deduplication boundary

Only state payloads are deduplicated. Event records and checkpoint identities are not.

This preserves chronology and occurrence history while reducing repeated storage of identical state content.

## 12. Write and commit sequence

The intended write sequence is:

1. A relevant authority evaluates an interaction or reaches a designated checkpoint boundary.
2. The authority commits the state change, or signals the checkpoint boundary.
3. The persistence interface receives the committed change/checkpoint information.
4. The record is categorized by authority and record type.
5. The relevant state payload is assembled without copying unrelated runtime state.
6. The payload is canonicalized and hashed.
7. The receptacle checks for an existing matching payload.
8. An existing immutable blob is reused, or a new blob is written.
9. The blob is verified for successful retrieval/integrity.
10. The event/checkpoint record and token reference are committed to the journal/index.

The event/index transaction must not be marked complete if its required blob reference does not resolve to a successfully retained payload.

### 12.1 Failure handling

If a blob write fails:

- Do not publish a completed event/checkpoint record that references the missing blob.
- Preserve the last valid retained checkpoint.
- Do not misrepresent the failed persistence transaction as complete.
- Surface a diagnostic failure through an appropriate diagnostic pathway.

If a blob write succeeds but the event/index update fails, the blob may remain orphaned until a later cleanup process. It must not be presented as a completed journal event until the index/reference transaction succeeds.

The exact atomicity mechanism is unresolved and must be designed for the selected storage backend.

## 13. Logs applet

### 13.1 Role

The Logs applet is an access interface and load bearer. It can load the journal/index, resolve tokens, retrieve payloads, validate records, display event data, inspect state, and initiate restoration.

The applet is not the underlying persistence database. Its visibility or open/closed state must not control whether the runtime can persist a change.

### 13.2 Event view

The event view should provide:

- Chronological event entries.
- Event category and type.
- Event identity and revision.
- Actor and result summary.
- Links to the associated blob token(s).
- Related checkpoint or state references where relevant.

Selecting an event should expose its associated state references. Selecting a token should retrieve the exact immutable payload identified by that token.

### 13.3 State inspection

A state inspection view should be able to show, as appropriate:

- Token and content identity.
- Authority/category.
- Schema version.
- Revision.
- Event or checkpoint identities that reference it.
- Payload contents.
- Integrity/compatibility status.
- Related state references.

The interface should distinguish a human-readable event report from the underlying state payload.

### 13.4 Recall and restoration

The intended restoration flow is:

1. Select a checkpoint or event-linked state reference.
2. Resolve the exact immutable token.
3. Retrieve the payload.
4. Verify integrity/checksum.
5. Verify schema compatibility.
6. Validate required dependencies and authority ownership.
7. Reconstruct the required state representation.
8. Hand the validated state to the appropriate authorities through their supported initialization/restoration interfaces.
9. Confirm successful initialization.
10. Resume gameplay only when the required restoration has completed.

The Logs applet must not directly inject unvalidated state into live authority structures or bypass authority validation.

## 14. Storage abstraction

A JavaScript `Blob` is an immutable binary payload object; it is not, by itself, a durable mutable database or a complete persistence service.

A storage adapter is required to provide durable write/read/index behavior. Potential backends discussed include:

- IndexedDB.
- Origin Private File System (OPFS).
- Remote object storage.

The architecture should avoid coupling gameplay authorities to one storage backend. The adapter should expose the operations needed by the persistence layer, such as:

- Write immutable payload.
- Retrieve payload by token.
- Check for an existing content identity.
- Verify payload integrity.
- Commit or retrieve event/checkpoint index records.
- Query records by session, category, revision, or checkpoint identity.

No backend has been selected. Local-first versus network-first operation is also undecided. The phrase “blob receptacle” describes the architectural role, not a confirmed choice of browser Blob API or a particular cloud provider.

## 15. Performance requirements and constraints

Externalizing data does not automatically solve recursive cloning. If the runtime deep-clones the entire authority state before serializing it, the allocation cost has merely moved to the persistence boundary.

The implementation must therefore support targeted state extraction and compact change records.

Required characteristics:

- Persist only the relevant changed state or checkpoint payload.
- Avoid full-runtime snapshots for ordinary interactions.
- Avoid recursively cloning unchanged authority data.
- Keep event records compact and independently displayable.
- Reuse identical immutable payloads.
- Use bounded caches for recently accessed records.
- Avoid loading/reconstructing full payloads during ordinary gameplay.
- Keep the Logs applet independent of the runtime write path.
- Prefer targeted subscriber/change notifications over broadcasting complete snapshots when the existing architecture permits it.
- Ensure serialization work is proportional to the relevant retained state, not automatically to the total runtime state.

The live runtime should retain working references and active data. The receptacle should retain immutable historical payloads. The event journal should retain compact reports and references. These are different data lifetimes and should not be collapsed into one recursively copied object graph.

## 16. Authority integration boundary

The persistence interface should receive committed change information from existing authorities without taking over their behavior logic.

Initial domain responsibilities:

- **Gameplay:** committed player-facing state changes such as currency, inventory, and other game-state results.
- **Battle:** participant/battle state records and silent player-turn opening checkpoints.
- **World:** committed area/object interaction results and resulting world state.
- **Logs:** event/checkpoint index, token references, inspection, and restoration access.

The next investigation is to establish whether existing authorities expose enough information about individual state changes to create targeted records without rewriting their behavior logic.

Questions to answer during that inspection:

1. Where does each relevant authority commit a state change?
2. Does the commit expose the changed category and object/entity identity?
3. Does it expose the previous and resulting value/state, or enough information to derive a compact record?
4. Can a relevant payload be assembled without cloning the entire authority state?
5. Can the event record and blob reference be committed safely?
6. Can Logs retrieve and validate records without coupling itself to live gameplay execution?

This is an investigation boundary, not authorization for a broad refactor.

## 17. Integrity, schema compatibility, and recovery

A token resolving to bytes is not sufficient to make a state safe to restore.

The system must distinguish at least:

- Missing blob.
- Corrupted or truncated payload.
- Invalid checksum/content hash.
- Unsupported schema version.
- Incompatible authority state.
- Missing referenced dependency.
- Incomplete event/checkpoint transaction.

Schema versioning is required so that later data-model changes do not silently misinterpret older records.

Any future migration must preserve the original record identity and provenance. Migration behavior, backward-compatibility guarantees, and recovery policy need a separate detailed specification before implementation.

## 18. Agreed direction versus unresolved decisions

### Agreed direction from discussion

1. Persistence is triggered by a perceived, committed change.
2. An interaction with no state change does not create a state restore point.
3. World persistence follows the same interaction-driven model.
4. Every player-turn opening creates a silent battle checkpoint reference.
5. Each checkpoint has a unique identity.
6. Identical state payloads may reuse the same blob.
7. Deduplication uses deterministic content identity derived from canonical payload content.
8. Event history remains unique even when state payloads are deduplicated.
9. Event reports display event data and link to relevant blob tokens.
10. A blob token identifies an exact immutable record.
11. Logs provides event browsing, state inspection, and restoration access.
12. Existing authorities remain responsible for evaluating and committing behavior.
13. Persistence must not simply relocate whole-state deep cloning.
14. An event/checkpoint must not be marked complete when its required blob write/reference has failed.

### Unresolved decisions

| Decision | Status |
|---|---|
| Local-first or network-first operation | Undecided |
| IndexedDB, OPFS, or remote storage backend | Undecided |
| Final net-code envelope and payload schema | Undecided |
| Canonical serialization and hash algorithm | Undecided |
| Blob retention and garbage-collection policy | Undecided |
| Event/checkpoint index storage format | Undecided |
| Atomicity mechanism for blob plus index commit | Requires backend-specific design |
| Recovery after partial transaction failure | Requires specification |
| Cross-authority transaction coordination | Requires architecture inspection |
| Exact Logs applet layout/navigation | Not finalized |
| Authority change-record interface | Requires inspection |

These decisions must not be silently filled in by implementation.

## 19. Implementation readiness and completion criteria

This dossier records the architecture direction. It does not claim the system is implemented or ready for a full implementation pass.

Before implementation, inspect the current authority commit and notification pathways to identify the smallest interface that can expose relevant committed changes and checkpoint boundaries.

The system should only be considered implemented when:

- Relevant authority changes can be classified.
- Targeted state payloads can be assembled without cloning unrelated runtime data.
- Immutable payloads can be written and retrieved.
- Content-identical payloads can be deduplicated.
- Checkpoint identities remain unique.
- Event identities remain unique.
- Event/checkpoint references resolve to verified payloads.
- Player-turn opening checkpoints are created silently.
- World interaction results are retained.
- Logs can display events and resolve token links.
- Restoration validates integrity and compatibility before authority initialization.
- Failed writes cannot create false completed journal entries.
- Allocation pressure is measured and shown to be reduced rather than displaced.

## 20. Governing principle

**The runtime owns active behavior. The receptacle owns retained state. The event journal owns the record of what happened. The Logs applet provides the interface between the two.**

The purpose is not to serialize everything more efficiently after the fact. The purpose is to stop treating the entire recursive runtime state as the unit of persistence when only a specific committed result or checkpoint needs to be retained.


---

# Authority Ownership Addendum — 2026-12-28

**Authority:** This addendum records the user's explicit ownership model. It supersedes the generic four-category ownership taxonomy in Sections 5 and 16 wherever they conflict. The earlier taxonomy remains historical context only. This is an architecture/ownership update, not authorization to implement or refactor runtime code.

## A. Authoritative ownership model

The persistence and event-record system is organized around the following owners:

| Owner/category | Authoritative responsibility | Boundary |
|---|---|---|
| **Gameplay** | Remains the global state record. | Leave the existing global state record as-is. It remains the source of truth for global gameplay values, including actual inventory contents and amounts. |
| **World** | All non-living field objects, plus encounter starts that lead to talking to NPCs. | Owns persistent field-object state and the world-side identity/result of an NPC conversation encounter start. It does not own dialogue progression/results. |
| **Hostile** | All bosses, stalkers, and encounter starts that lead to combat. | Owns hostile entities/threat state and the combat encounter-start record. It does not own the subsequent battle participant/turn registry. |
| **Runtime_Talk** | Dialogue. | Owns dialogue interaction state/results after a conversation is entered. |
| **Runtime_Inspect** | Results of Inspect usage. | Owns the result record produced by Inspect. World may own the inspected object's identity and field state, but not the Inspect result record. |
| **Runtime_Notification_Party** | Party interactions, including Dog's Feed item command, and inventory interactions that change inventory amounts or contents. | Owns the interaction/action result record. Gameplay remains authoritative for the resulting global inventory state; do not create a competing inventory state store here. |
| **Battle** | Participant Log, Turn Order Registry, and Eliminative slot mechanics. | Owns battle-session participant and turn/slot mechanics after a combat encounter is handed off from Hostile. |

**Runtime is a namespace/grouping, not one monolithic state owner.** Its named categories are separately owned and must remain separable for later expansion. The three Runtime categories defined here are Runtime_Talk, Runtime_Inspect, and Runtime_Notification_Party. Do not collapse them into one generic Runtime record.

## B. Ownership hand-offs and exclusions

1. **World → Runtime_Talk:** World owns the field-side NPC/talker and the encounter start that opens a conversation. Runtime_Talk owns dialogue state and results once dialogue is active.
2. **Hostile → Battle:** Hostile owns the boss/stalker/threat and the encounter start that leads to combat. Battle owns the resulting battle session, Participant Log, Turn Order Registry, and Eliminative slot mechanics.
3. **Runtime_Notification_Party → Gameplay:** Runtime_Notification_Party records the party/inventory interaction and its result. Gameplay remains the sole authoritative global inventory record and owns the resulting amounts/contents.
4. **World ↔ Runtime_Inspect:** World retains the non-living field object and its persistent field state. Runtime_Inspect retains the outcome/result of using Inspect against it. These are related records, not duplicate ownership.
5. **Gameplay is not to be split or replaced** as part of this ownership model. The persistence system must adapt to the existing global record rather than redesigning it.
6. **Battle does not absorb Hostile ownership.** The threat/encounter-start record remains Hostile; the active combat mechanics and participant/turn records belong to Battle.
7. A cross-owner event may reference multiple owner records, but a reference does not transfer ownership or create a second authoritative copy.

## C. Existing-code mapping observed during the read-only audit

The following describes the inspected branch state and is not a claim that the proposed owner modules already exist.

| Target owner | Existing implementation locations observed | Current state / gap |
|---|---|---|
| Gameplay | `Authorities/07_GAMEPLAY/GAME_STATE_AUTHORITY.js` — v1.5.15 | Existing global player/gameplay state, inventory and related records. It exposes state/revision, commit, subscriber, and snapshot restoration pathways. Preserve this authority's global-record role; no redesign is specified. |
| World | `Authorities/01_WORLD/WORLD_AUTHORITY.js` — v1.14.2; `Authorities/01_WORLD/WORLD_INSTANCE.js` — v1.7.21 (version observed in the prior audit; re-verify before implementation) | Existing persistent world/object state APIs and map-content persistence paths exist. Coverage must be aligned to all non-living field objects and NPC-conversation encounter starts. |
| Hostile | `Authorities/07_GAMEPLAY/COMBAT/YOMA_ENCOUNTER_AUTHORITY.js`; `Authorities/07_GAMEPLAY/COMBAT/YOMA_MANIFESTATION_AUTHORITY.js`; orchestration in `Authorities/00_CORE/CORE_ENTRY.js` | Boss, stalker, manifestation, and combat-start responsibilities are distributed. A definitive owner interface and complete source-function inventory remain to be established. |
| Runtime_Talk | Primarily dialogue/talker handling in `Authorities/00_CORE/CORE_ENTRY.js` | No dedicated Runtime_Talk owner module was found in the initial tree inspection. Dialogue state/results need to be distinguished from World-owned talker identity and conversation encounter start. |
| Runtime_Inspect | Inspect handling and target registration distributed through `Authorities/00_CORE/CORE_ENTRY.js` and World-facing APIs | No dedicated Runtime_Inspect owner module was found in the initial tree inspection. Inspect result records must be separated from World-owned field-object state. |
| Runtime_Notification_Party | Party/inventory interaction pathways in `Authorities/00_CORE/CORE_ENTRY.js` and Gameplay APIs | No dedicated Runtime_Notification_Party owner module was found in the initial tree inspection. Dog's Feed and inventory-changing interaction records belong here; final inventory state remains in Gameplay. |
| Battle | `Authorities/07_GAMEPLAY/COMBAT/BATTLE_AUTHORITY.js` — file header v1.1.0, internal `AUTHORITY_VERSION` v1.1.1; `Authorities/07_GAMEPLAY/COMBAT/TURN_AUTHORITY.js` — v1.3.17; orchestration in `Authorities/00_CORE/CORE_ENTRY.js` | Battle lifecycle/participants and turn resolution are present. Participant Log and Eliminative slot mechanics still require exact function/data ownership tracing. Turn Authority has state access but no general restoration interface was observed. |

### C.1 Persistence status observed

- No durable persistence adapter or durable IndexedDB/OPFS integration was found in the inspected branch state.
- No browser lifecycle persistence integration for refresh/interruption was found in the inspected bootstrap/state-access paths.
- World map persistence structures observed in CORE_ENTRY are in-memory; they support transitions during one runtime but do not by themselves survive browser refresh.
- The existing battle retry snapshot is a gameplay retry mechanism, not general refresh-durable restoration.
- Existing World persistent-state APIs provide a starting boundary, but current capture paths assemble broad object/state collections rather than a verified targeted committed-change record interface.
- Battle and Turn expose state snapshots, but a general coordinated restore path for the complete battle state was not observed.
- Runtime_Talk, Runtime_Inspect, and Runtime_Notification_Party do not yet exist as dedicated owner modules in the inspected tree. This is a finding about current structure, not a requirement to create three modules without further design/implementation authorization.

### C.2 Version discrepancy retained as an audit note

`Authorities/07_GAMEPLAY/COMBAT/BATTLE_AUTHORITY.js` had a header version of **1.1.0** while its internal `AUTHORITY_VERSION` constant was **1.1.1** in the inspected branch state. This dossier records the discrepancy only; it does not authorize changing the file or selecting which version is correct.

## D. Required follow-on ownership audit

Before defining coordinator wiring or implementation changes, trace the concrete records and functions for each ownership boundary:

1. **World:** enumerate all non-living field object state and the exact NPC conversation encounter-start path.
2. **Hostile:** enumerate boss/stalker lifecycle state and the exact combat encounter-start path, including hand-off into Battle.
3. **Runtime_Talk:** identify dialogue entry, active dialogue state, choice/result commits, exit, and any retained dialogue result.
4. **Runtime_Inspect:** identify Inspect request, target resolution, result construction, result display/notification, and any result state that must persist. Keep field-object state in World.
5. **Runtime_Notification_Party:** trace Dog's Feed command and other party/inventory interactions that alter inventory amounts or contents. Record the interaction result here while preserving Gameplay as the only global inventory state owner.
6. **Battle:** locate Participant Log records, Turn Order Registry, and Eliminative slot mechanics; establish their current files/functions and whether they share or split existing state.
7. **Gameplay:** document the existing commit/revision/restoration boundary without redesigning or splitting the global record.

For each path, record the source file, current Authority version, function/data owner, commit point, resulting record, and cross-owner references. Do not infer ownership solely from UI placement or from which module currently orchestrates the action.

## E. Persistence design constraints updated by this ownership model

- The owner categories in Section A are authoritative for classification.
- A record must be assigned to the owner of the state/result described, not merely the module that happens to call the persistence hook.
- Orchestration in CORE_ENTRY does not automatically make CORE_ENTRY the long-term owner of the record.
- Runtime interaction records must not become duplicate authoritative gameplay/world/battle state.
- The persistence layer may coordinate multiple owner records for one interaction, but must preserve each owner's distinct authority and record identity.
- Gameplay remains the global state record and is explicitly out of scope for structural splitting.
- The earlier four-category table (Gameplay, Battle, World, Logs) is superseded as the ownership taxonomy. Logs remains the journal/index/access interface described elsewhere in this dossier; it is not a replacement for any of the seven owners above.

**Updated governing principle:** Gameplay remains the global state record. World owns non-living field objects and NPC-conversation encounter starts. Hostile owns bosses, stalkers, and combat encounter starts. Runtime_Talk, Runtime_Inspect, and Runtime_Notification_Party own their respective interaction results. Battle owns Participant Log, Turn Order Registry, and Eliminative slot mechanics. The receptacle retains immutable payloads; the journal records occurrences and references; Logs provides inspection and restoration access.


---

# Gameplay Blob Model Addendum — 2026-12-28

**Scope:** Section One of the runtime performance audit — Gameplay global-state allocation and persistence boundary.  
**Status:** Agreed conceptual model; not implemented.  
**Authority:** Gameplay remains the existing global state record. This addendum defines how its committed outputs are retained as immutable blobs without splitting or replacing that authority.

## F.1 Purpose and boundary

The Gameplay blob model treats the outputs of the existing Gameplay state methods as one coherent data set. It does not create separate authoritative stores for player, dog, conditions, equipment, inventory, abilities, merchant, session, or log data.

The canonical retained payload is the committed Gameplay state object produced by the existing authority. Method-specific information is retained as operation/event metadata alongside a reference to that payload. This preserves the distinction between:

- **Gameplay state:** the authoritative global state payload.
- **Method output/operation record:** what method was called, its relevant arguments or patch metadata, and the result classification.
- **Blob identity:** the immutable content identity of the canonical state payload.
- **Revision identity:** the authority revision at which the state was committed.
- **Event identity:** the unique occurrence in the journal.

The blob receptacle must not become a second live Gameplay authority. The live authority continues to own and mutate the active global state.

## F.2 Canonical Gameplay blob object

The following is the conceptual object shape for one retained Gameplay state payload:

```js
{
  type: "XANADU_GAMEPLAY_STATE_BLOB",
  owner: "Gameplay",
  authority_id: "GAME_STATE",
  authority_version: "1.5.15",
  revision: 1043,

  blob_token: "blob://gameplay/<content-identity>",
  parent_blob_token: "blob://gameplay/<prior-content-identity>",

  operation: {
    method: "updatePlayer",
    operation_id: "OP-...",
    event_id: "EVT-...",
    arguments_summary: {},
    result_type: "committed-state"
  },

  payload: {
    // Canonical full Gameplay state:
    // player, dog, conditions, equipment, inventory,
    // abilities, merchant, session, log.
  },

  payload_hash: "<deterministic-hash-of-canonical-payload>",
  created_at: "<timestamp>",
  integrity: {
    verified: true,
    schema_version: 1
  }
}
```

This is a conceptual schema, not a selected wire format or implementation. Exact token syntax, canonical serialization, hash algorithm, timestamps, and envelope field requirements remain open decisions.

The `payload` is the single canonical Gameplay data set. The operation metadata is not part of the state payload hash. The revision, event ID, operation ID, and timestamp are also excluded from content hashing so identical state payloads can reuse one blob while preserving distinct commit and event identities.

The `parent_blob_token` may record the prior retained Gameplay state for lineage. It must not be treated as a mutable alias or as proof that every method requires a full parent-state copy.

## F.3 Method-output registry

The model processes the relevant method outputs as one registry. The methods do not each create independent state owners or independent payload formats.

| Gameplay method/output | Classification | Retention behavior |
|---|---|---|
| `commit(nextData)` | Committed global-state boundary | After successful commit, retain the resulting canonical Gameplay state as a blob, subject to content deduplication. Record the operation/event separately. |
| `getState()` | Read/export of global state | Returns the existing state view. It does not create a new blob when the current revision/state is already retained. It may be used to export or inspect the canonical data set. |
| `getRevision()` | Revision metadata | Read-only metadata. No state blob is created. |
| `restoreSnapshot(snapshot)` | Restore operation followed by commit | Record the restore operation separately. If the resulting committed Gameplay payload is new, retain it; if identical, reuse the matching blob token. |
| `getInventory()` | Projection of Gameplay state | Inventory remains inside the canonical Gameplay payload. Do not create a separate inventory owner/blob merely because this getter returns an inventory projection. |
| `replaceCollection(collection, items)` | Mutation routed through global commit | Record collection/operation metadata and retain the resulting full canonical Gameplay state payload. Do not treat the collection as a separate authoritative state owner. |
| `updatePlayer(patch)` | Mutation routed through global commit | Record patch/operation metadata and retain the resulting full canonical Gameplay state payload. The patch is not a replacement for the canonical state. |
| `subscribe(callback)` | Observation/subscription interface | Subscription itself creates no blob. A committed notification may expose the revision/token reference to interested consumers without requiring a new blob per subscriber. |
| `addLog(...)` | Mutation routed through global commit | The resulting log is part of the canonical Gameplay payload. Record the operation and retain the resulting state only at the successful commit boundary. |
| `resetState()` / `resetSession()` | Reset operation followed by commit | Record reset identity and retain/reuse the resulting canonical state blob according to content identity. |

This registry describes the observed Gameplay methods and the intended persistence treatment. It does not authorize changing their current signatures or semantics.

## F.4 Commit capture and processing sequence

1. The existing Gameplay method performs its normal work.
2. The existing Gameplay authority validates and commits the resulting global state.
3. The persistence interface receives the successful commit boundary, authority identity, revision, and operation context.
4. A targeted canonical Gameplay payload is obtained for retention.
5. The payload is deterministically canonicalized.
6. A content hash is calculated from the canonical payload only.
7. The receptacle checks for an existing verified blob with the same content identity.
8. If one exists, its exact token is reused. Otherwise, a new immutable blob is written.
9. The written/reused payload is verified.
10. A unique operation/event record is committed with the authority revision and resulting blob token.
11. Subscribers and the applet-facing data interface can consume the revision/token metadata without each requiring another full-state clone.

A read-only method such as `getState()`, `getInventory()`, or `getRevision()` must not manufacture a new state blob. A getter may resolve an existing revision-to-token mapping.

The commit and persistence integration must avoid turning the existing notification and return paths into additional full-state deep-clone operations. The model's purpose is to reduce allocation pressure, not to add a third or fourth whole-state copy around the current commit.

## F.5 Method result versus canonical state

Method outputs are not all equivalent to state payloads.

- A mutating method's operation metadata records the action/patch/collection/reset/restore context.
- The canonical payload records the resulting committed Gameplay state.
- A getter's return value is a projection/read result and does not independently become a new authoritative payload.
- A subscriber notification is a delivery mechanism, not a separate state owner.
- A restore request is an operation record; the resulting committed state is represented by the normal Gameplay blob model.

This separation allows the method registry to be presented as one data set in a spreadsheet or chart while retaining a single canonical state object for persistence.

## F.6 Applet visualization and presentation hosts

The Gameplay blob model requires a visualization applet that is bundled as part of Xanadu and can be presented noninvasively through either of two hosts. Both hosts use the same applet implementation and the same read-only applet data interface.

### In-game popup host

- The applet is part of the game codebase.
- It mounts in the existing `#system-overlay-root` host in `index.html`.
- The popup is a presentation surface over the game, not a new gameplay authority.
- It must not pause gameplay, advance turns, or alter simulation state.
- It must not use a blocking modal backdrop.
- It must not capture gameplay input outside the applet's own interactive surface.
- Closing or failing to render the applet must have no gameplay effect.

The existing overlay root is the intended mounting point; this addendum does not authorize changing `index.html` or adding a new always-visible control.

### Detached-window host

- The same bundled applet may be opened in a separate same-origin browser window.
- The detached window reads the same retained blob/index data through the applet data interface.
- It is a second presentation host, not a second persistence service or state owner.
- It must not require an external hosted service.
- If the browser/device blocks or does not support opening the detached window, the system falls back to the in-game popup host.

### Shared applet constraints

- Read-only access to retained Gameplay state and method/event metadata.
- No direct mutation of Gameplay or other authority state.
- No pause, turn advancement, or input interception outside the applet.
- Applet close, crash, or unavailable host cannot interrupt gameplay or the persistence write path.
- The applet can visualize method/output registry data, blob metadata, revisions, deduplication relationships, and the canonical persistent data object.
- The applet is not required to be open for state retention to occur.

The detached-window mechanism, lifecycle synchronization, and exact popup controls remain implementation decisions. The two presentation modes and in-game fallback are agreed requirements.

## F.7 Performance constraints specific to Gameplay

The existing Gameplay authority's observed commit path includes full-state cloning in subscriber notification and again for the returned state snapshot. The blob model must not preserve that duplication as an unavoidable prerequisite for persistence.

Required constraints:

- Capture only at successful commit boundaries, not on every getter.
- Do not create blobs for read-only outputs.
- Do not persist a separate inventory blob when inventory is already represented in Gameplay.
- Do not recursively clone the full Gameplay state multiple times to create operation metadata, notification data, applet data, and the persistent payload.
- Keep operation/event metadata compact and independent of the canonical payload.
- Reuse a blob when canonical payload content is identical, while retaining distinct revision/operation/event records.
- Expose token/revision metadata to subscribers where possible rather than broadcasting another full snapshot solely for the applet.
- Keep applet reads outside the Gameplay commit critical path.
- Measure allocation volume, heap behavior, GC activity, and frame-time impact before and after implementation. Do not claim improvement based only on moving serialization or cloning elsewhere.

## F.8 Data presentation outputs

The model's inspection/export layer should expose two complementary views:

1. **Method/output registry:** a spreadsheet/chart-style view showing method, method classification, whether it mutates state, commit boundary, payload relationship, blob creation/reuse behavior, and operation/event identity.
2. **Persistent Gameplay object:** a structured view of the canonical retained state payload with its authority/version/revision, blob token, content hash, integrity status, and parent/reference metadata.

These are two views of the same retained data model. The registry is not a second state store. The persistent object view is read-only and does not grant the applet authority to modify Gameplay.

## F.9 Acceptance criteria for the Gameplay blob model

The Gameplay portion of Section One is ready for implementation verification only when:

- The existing Gameplay global state record remains the sole authoritative global state.
- The method-output registry covers the relevant existing Gameplay methods and distinguishes reads from commits.
- Each successful state commit can be associated with an operation/event record and a resulting blob token.
- Read-only calls do not create new blobs.
- Inventory remains within Gameplay's canonical payload.
- Identical canonical payloads reuse an immutable blob token.
- Distinct commits and events retain distinct revision/operation/event identities even when they reuse a blob.
- Restore operations are recorded separately from their resulting state payload.
- Blob writes and integrity checks complete before a reference is published as retained.
- The visualization applet can present the registry and persistent object through either the in-game popup or detached-window host, with in-game fallback.
- Applet unavailability cannot block gameplay or persistence.
- Instrumentation demonstrates reduced allocation pressure and no regression in gameplay responsiveness.

**Implementation status:** No code implementation is asserted by this addendum. The method registry, blob schema, applet interface, popup host, detached-window host, fallback, and storage adapter remain design requirements until separately implemented and verified.


## F.10 First Gameplay blob model — implementation status

**Implementation:** `Authorities/07_GAMEPLAY/GAMEPLAY_STATE_BLOB_RECEPTACLE.js`  
**Receptacle version:** `0.1.0`  
**Gameplay Authority baseline:** `GAME_STATE_AUTHORITY.js` **1.5.15**  
**Status:** Standalone model implemented; not connected to the live Gameplay commit path.

The first code model implements the Gameplay-only persistence boundary described in F.1–F.9. It does not change the existing Gameplay Authority, its public method signatures, or its live state ownership.

### Implemented

- A separate `GAMEPLAY_STATE_BLOB_RECEPTACLE` module.
- IndexedDB-backed durable storage with three records stores: immutable blobs, revision references, and operation records.
- An in-memory storage adapter for isolated model checks; this adapter is not durable.
- Deterministic key-sorted JSON canonicalization and SHA-256 content identity.
- Content-addressed blob tokens in the form `gameplay:sha256:<digest>`.
- Separate revision and operation/event identities, allowing distinct commits to reference identical deduplicated payloads.
- Parent-blob linkage through the immediately preceding retained Gameplay revision.
- Explicit blob read and integrity verification.
- Exact snapshot restoration through the owning Authority's `restoreSnapshot` interface.
- A mandatory isolated-Authority factory for staging and verifying a restore before applying it to the live Authority.
- A post-restore capture record identifying the source blob.

### Deliberately not connected yet

- `GAME_STATE_AUTHORITY.js` is unchanged and remains **1.5.15**.
- No automatic capture hook is installed in `commit()`.
- Existing Gameplay methods do not yet supply their method names and original arguments to the receptacle automatically. The capture API accepts that metadata from a future commit adapter.
- No isolated Gameplay Authority factory currently exists in the inspected runtime. Exact restoration therefore requires that factory to be implemented before the restore API can be used by the game.
- No applet, popup, detached window, UI control, or `index.html` change is included.
- No blob retention/deletion policy or garbage-collection scheduler is included.
- No method-call replay is implemented. This model restores canonical snapshots only.

### Restoration safety

The adapter refuses to restore without an isolated Authority factory. It loads and integrity-checks the target blob, stages the payload in the isolated Authority, and compares the staged state hash with the source blob before touching the live Authority. It then restores through the live Authority's normal `restoreSnapshot` path and verifies the resulting payload.

The live Authority's revision advances through its normal commit behavior; exact restoration means the canonical Gameplay payload matches the source blob, not that the live revision counter is rewound.

If the live restore verification or the subsequent retention write fails, the adapter reports failure. The source blob remains immutable and available; the model does not claim transactional rollback of a live Authority after its restore call.

### Performance and verification status

This is a standalone model, not yet a performance optimization to the active commit path. It has not removed the existing full-state clones in `notifySubscribers()` or the `commit()` return path. No allocation, heap, garbage-collection, or frame-time improvement is claimed.

Before runtime integration, the next required work is to provide an isolated Gameplay Authority factory and a narrow commit adapter that supplies the committed payload, revision, and operation metadata without adding redundant full-state clones. Integration must then be measured against the Section One baseline.



### F.10.1 Identity and occurrence metadata clarification

The implemented token is version-scoped: `gameplay:v<authority-version>:sha256:<payload-hash>`. The payload hash is calculated from the canonical Gameplay payload; the Authority version is part of the token namespace so identical payload bytes from incompatible Authority versions do not resolve to one another.

Revision, session, parent-token, operation, event, and timestamp data belong to revision/operation records rather than the immutable content payload. Reusing a blob therefore does not reuse or overwrite the identity of a later commit occurrence.

The IndexedDB schema is at database version **3**. The upgrade removes the earlier unique `payloadHash` index because payload hashes may legitimately recur across Authority-version namespaces.


### F.10.2 Inspection and deduplication safeguards

The receptacle exposes read access for a retained blob, a Gameplay revision record, and an operation record. These reads return detached data and do not mutate Gameplay or create new blobs.

Before reusing an existing content-addressed blob, capture verifies that the stored payload still hashes to the expected digest and that its Authority version matches the current receptacle. A mismatch rejects reuse rather than publishing another revision reference to an unverified payload.

The IndexedDB upgrade path is database version **2** and removes the earlier unique payload-hash index if present. Blob tokens are Authority-version-scoped; payload hashes remain hashes of canonical Gameplay payload content.


### F.10.3 Canonical value fidelity

Canonical encoding uses explicit type tags for primitive values, arrays, and objects. It preserves object properties and array entries whose value is `undefined`, rather than silently dropping them as ordinary JSON serialization would. This is required because the existing Gameplay Authority's clone routine preserves such values.

The blob schema is **2**, the IndexedDB database schema is **3**, and the canonical encoding identifier is `typed-json-v1`. Reads reject blobs with an incompatible schema or canonical encoding instead of attempting a lossy restore.
