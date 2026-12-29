## 10.23 World off-screen tile resolver API exposure — 2026-12-29

The Stalker footprint startup path requires World Authority to call `findNearestWalkableTileOutsideView(x, z)`. The implementation already existed in World Instance, but the method was omitted from the frozen instance API, so World Authority's required-method validation failed during initialization. World Instance **1.7.28** now exposes the existing method. No resolver algorithm, candidate ordering, collision behavior, or persistence schema was changed. World Authority source header is **1.16.3** while its exported `AUTHORITY_VERSION` constant is **1.16.2**; this discrepancy is recorded rather than silently reconciled. CORE_ENTRY is **1.9.196**.

## 10.24 Battle Log Book Party / Notifications categorization — 2026-12-29

The required Battle presentation has two subtabs: **Party** (all Player and Companion actions/reactions) and **Notifications** (everything else). Both are presentation filters over the single `Runtime_Notification_Party` persistence segment; storage ownership and segment structure remain unchanged.

Current Interface Authority source **1.27.18** still includes a third **Battle** subtab in addition to Party and Notifications. This is a documented runtime discrepancy, not an implemented two-subtab correction. The DIAG top-level tab is present and exposes FPS capture, ZIP log export, and log refresh. World object references are carried as structured Runtime `worldReferences`, rendered as gold inline links, and delegated to World Authority highlighting; this presentation path is implemented.

## 10.22 Battle actor registration and transient phase gate implementation — 2026-12-28

Implemented the agreed Battle / Turn / Interface boundary without adding a persistence owner or changing the Battle blob schema.

- Battle Authority is **1.1.5**. Every participant is normalized with actor family (player, companion, summoned_yoma, hostile_yoma, talker, or unknown), control mode (player, player_commanded, automatic, ai, or none), optional one-based slot, immutable registration order, active / eligible flags, stable owner ID, and the existing source-authority reference. Existing vitals, skills, conditions, and metadata remain on their current owner paths. Legacy participant records are normalized by the same validation path.
- Turn Authority is **1.3.20**. A transient callback gate can hold, release, or cancel phase-entry callbacks. It is not part of getPersistenceSnapshot(). Reset, shutdown, and restore cancel the gate and pending callbacks. Round-end progression checks the gate generation before advancing so a stale continuation cannot overwrite a restored Turn snapshot.
- CORE_ENTRY is **1.9.170**. It separates immediate Turn snapshot / Press Turn publication from phase-entry effects, keys presentation to actual phase / round / active-actor changes, gates command input, and releases the queued phase callbacks after the Interface transition. Sequential Companion action handling is unchanged.
- Interface Authority is **1.27.10**. It presents transient phase labels with a 360 ms default hold and no timed hold under reduced-motion preference. This state is not persisted.
- BATTLE_BLOB_COMMIT_ADAPTER.js retains persistence version **0.1.0** and the existing payload shape. It accepts the immediately preceding compatible Battle / Turn owner versions (**1.1.4 or 1.1.3 / 1.3.19**) and validates / normalizes their participant records into the current model. After restore it resets its previous-phase / previous-round checkpoint detector, avoiding a false Player-turn-opening checkpoint on the next Turn publication.

The existing composite payload still contains only Battle and Turn owner snapshots. The Turn snapshot continues to store committed phase, round, active actor identities/order, action consumption, and Party / Enemy Press Turn pools; no presentation gate, timer, or overlay is stored. Existing exact-restore behavior remains owner-mediated. Talk encounters bypass combat phase presentation. The shared workflow passed all source syntax checks, all model Node suites, all six browser IndexedDB integration suites, and the Log Book integration test. Live in-game visual and accessibility verification remain outstanding.


## 10.21 Battle actor registration and transient phase presentation boundary — 2026-12-28

The next Battle architecture pass preserves the existing composite Battle + Turn persistence model while clarifying actor registration and phase-transition presentation.

- Battle remains the owner of the active encounter participant registry, participant metadata, Participant Log, and battle-local participant state. Turn Authority remains the owner of phase, round, active actor identities/order, action-consumption state, and Party / Enemy Press Turn pools.
- CORE coordinates actor registration and phase dispatch without becoming a third owner of actor state. Registration is expected to expose a consistent Battle-facing identity, actor family, side, slot/order, control mode, eligibility, and reference to the existing authoritative owner. Actor stats, skills, effects, and persistent progression are not duplicated or relocated by this contract. Exact fields remain subject to source audit.
- Phase transition presentation uses commit-then-present-then-release. Turn Authority commits the destination phase and Press Turn state; CORE gates input and phase-opening actor execution while Interface presents the transition; CORE releases the already-committed phase once presentation completes.
- The transition gate is transient presentation state and is excluded from Battle / Turn snapshots and immutable persistence blobs. Capture continues to record committed owner state. Restoration must not replay phase callbacks, spend actions, or advance turns, and must not leave the runtime gated. The exact restore-time presentation behavior is an implementation verification item.
- The new gate does not replace encounter-start/end presentation or change the existing Press Turn consumption rule: an icon is consumed at the beginning of an individual actor action, with immediate Turn snapshot publication.

No persistence schema migration or new persistence owner is implied by this architecture direction. The implementation must verify exact owner versions, snapshot fields, restore ordering, and retry behavior before any code change. This section does not claim that actor registration or transition gating is implemented.


81242d9d34cc438e4e6a7e5f6adc5ca04f902321# Xanadu — Interaction State Persistence and Blob Receptacle

**Document type:** Architecture dossier  
**Status:** Architecture dossier with canonical ownership assignments and implementation status; historical design notes are retained and superseded where explicitly stated below.  
**Branch:** `Performance/garbage-collection`  
**Scope:** Interaction-triggered state retention, event records, battle/world checkpoints, blob deduplication, Logs applet, restoration, and performance boundaries.

---

## 1. Purpose

Xanadu's runtime performance concern includes allocation pressure caused by recursive cloning of nested state structures and repeated distribution of broad snapshots. As state grows, unchanged data can be traversed and copied repeatedly even when a commit affects only a small part of the game.

This dossier defines the discussed direction for separating active runtime state from retained state history.

The objectives are to:

- Retain meaningful, committed game-state changes without continuously duplicating the complete runtime.
- Categorize records by the authority and kind of state involved.
- Preserve coherent UI presentation/context by reading all persistence models and retaining UI records according to each element's native state owner, without creating competing state ownership.
- Store immutable state payloads in an external receptacle and refer to them by stable tokens.
- Keep a human-readable event journal whose entries link to the state records they describe.
- Create a silent battle checkpoint at every player-turn opening.
- Reuse identical payloads while preserving distinct event and checkpoint identities.
- Provide a Logs applet that can inspect and recall retained state.
- Reduce allocation pressure rather than merely moving full-state cloning into a storage layer.

This dossier began as an architecture proposal and retains its historical design notes. It now also records implemented storage models and runtime integrations; the authoritative implementation boundary and current outstanding work are summarized in Section 10.10 and the implementation sections that follow.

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


### 5.1 Canonical persistence ownership model

The following assignments are the authoritative ownership boundaries for Xanadu persistence. They supersede the earlier illustrative four-category table above wherever the two differ.

| Owner / category | Canonical responsibility | Boundary |
|---|---|---|
| **Gameplay** | The existing global state record. | Remains unchanged and is not split into smaller persistence owners. Persistence observes successful commits; it does not become a gameplay authority or mutate live state during capture. |
| **World** | All non-living field objects and encounter starts that lead to NPC conversations. | Owns field-object state and those encounter-start records. It does not own dialogue state or active combat. |
| **Hostile** | All bosses and stalkers, plus encounter starts that lead to combat. | A persistence category spanning existing owners and CORE-owned hostile progression; it is not a new gameplay Authority. It does not own active Battle state. |
| **Battle** | Participant Log, Turn Order Registry, and Eliminative slot mechanics. | Receives the combat handoff from Hostile and owns the active battle session, participant records, turn order, and slot mechanics. |
| **Runtime_Talk** | Dialogue state and results. | Owns talk interaction state; World owns only the field encounter start that leads into the conversation. |
| **Runtime_Inspect** | Results of Inspect usage. | Owns Inspect result state; it does not take ownership of the inspected field object. |
| **Runtime_Notification_Party** | Party interactions, including Dog's Feed item command, and inventory interactions that change inventory amounts or contents. | Owns the interaction/notification result for those party and inventory operations; the underlying global Gameplay record remains intact. |
| **Interact UI/UX** | Cross-model visual status and relevant contextual presentation state of UI elements. | Must read all persistence models (including future models) and record the display/context state according to the native owner model(s) for the represented information. It is a presentation/context persistence category, not a replacement or duplicate authority for the underlying data. Capture and restoration are gated by Temperance and Permanence. |

**Interact UI/UX read/record boundary:** Interact UI/UX must be able to read every persistence model and use those owner records to determine the status and relevant context that UI elements should display. It records the corresponding UI visual/context state and the owner/model references needed to re-establish a coherent presentation after applicable transitions or restoration. It does not assume ownership of the values or world facts being displayed, and it must not write those values back into their native owners merely because the UI presents them. The interface's native model determines what information is relevant to each element.

**Temperance and Permanence gate:** UI/UX state capture, retention, transition continuity, and restoration must pass through both principles. Temperance governs the permitted scope and duration of retained UI/context state; Permanence governs preservation of the state/context that is required to remain established. Detailed rule definitions and transition-specific retention durations remain explicit follow-up specification work; this contract does not silently decide them.

**Orchestration boundary:** `CORE_ENTRY` coordinates startup, routing, cross-model access, and handoffs. It is not a persistence state owner.

**Hostile-to-Battle handoff:** Hostile owns the encounter start that leads to combat. Once combat begins, Battle owns the active session and its Participant Log, Turn Order Registry, and Eliminative slot mechanics. Hostile must not absorb those Battle records.

**Runtime persistence model:** Runtime_Talk, Runtime_Inspect, and Runtime_Notification_Party are three independently addressable segments within one Runtime persistence file. They are not three separate files or three independent persistence models. One Runtime handler owns orchestration for that file and contextually invokes the appropriate headless call for the matching segment. Each segment retains its own state/log stream and is read and written through the same immutable blob, event-reference, integrity, and restoration pattern as the other persistence streams. Do not merge their segment data into one undifferentiated record or move their ownership into World or Gameplay.

**Session identity:** All categories participating in one run use the canonical Gameplay run/session ID established by the session seed. A browser tab or runtime instance ID is not a substitute.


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

**Authority:** This addendum records the user's explicit ownership model. It supersedes the generic four-category ownership taxonomy in Sections 5 and 16 wherever they conflict. The earlier taxonomy remains historical context only. The initial addendum was an architecture clarification; the user's subsequent instruction authorizes implementation of the single-file Runtime persistence model. Its implemented boundary is recorded in Section 10.13.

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

**Runtime is one persistence model and one physical Runtime file, with three separately addressable segments:** Runtime_Talk, Runtime_Inspect, and Runtime_Notification_Party. The segments are not separate files, modules, or independent persistence models. A single Runtime handler routes contextual headless calls to the relevant segment. Keep each segment's records and event stream distinguishable within the shared file; do not flatten them into one undifferentiated log.

## B. Ownership hand-offs and exclusions

1. **World → Runtime_Talk:** World owns the field-side NPC/talker and the encounter start that opens a conversation. Runtime_Talk owns dialogue state and results once dialogue is active.
2. **Hostile → Battle:** Hostile owns the boss/stalker/threat and the encounter start that leads to combat. Battle owns the resulting battle session, Participant Log, Turn Order Registry, and Eliminative slot mechanics.
3. **Runtime_Notification_Party → Gameplay:** Runtime_Notification_Party records the party/inventory interaction and its result. Gameplay remains the sole authoritative global inventory record and owns the resulting amounts/contents.
4. **World ↔ Runtime_Inspect:** World retains the non-living field object and its persistent field state. Runtime_Inspect retains the outcome/result of using Inspect against it. These are related records, not duplicate ownership.
5. **Gameplay is not to be split or replaced** as part of this ownership model. The persistence system must adapt to the existing global record rather than redesigning it.
6. **Battle does not absorb Hostile ownership.** The threat/encounter-start record remains Hostile; the active combat mechanics and participant/turn records belong to Battle.
7. A cross-owner event may reference multiple owner records, but a reference does not transfer ownership or create a second authoritative copy.
8. **Runtime file/segment boundary:** all three Runtime segments are stored in one Runtime file under one handler. The handler contextually calls the relevant segment's headless operation; it does not create a separate file per segment.
9. **Runtime event update:** when an event matches a Runtime segment, that segment's log is updated with the corresponding event entry. Nonmatching segments are not written merely because another segment received an event.

## C. Existing-code mapping and historical audit notes

The first table records the initial read-only audit. Its Runtime rows have since been reconciled to the implemented shared-file handler in Section 10.13. The earlier audit observations remain historical context where they describe pre-implementation state.

| Target owner | Existing implementation locations observed | Current state / gap |
|---|---|---|
| Gameplay | `Authorities/07_GAMEPLAY/GAME_STATE_AUTHORITY.js` — v1.5.16 | Existing global player/gameplay state, inventory and related records. It exposes state/revision, commit, subscriber, and snapshot restoration pathways. Preserve this authority's global-record role; no redesign is specified. |
| World | `Authorities/01_WORLD/WORLD_AUTHORITY.js` — v1.14.2; `Authorities/01_WORLD/WORLD_INSTANCE.js` — v1.7.21 (version observed in the prior audit; re-verify before implementation) | Existing persistent world/object state APIs and map-content persistence paths exist. Coverage must be aligned to all non-living field objects and NPC-conversation encounter starts. |
| Hostile | `Authorities/07_GAMEPLAY/COMBAT/YOMA_ENCOUNTER_AUTHORITY.js`; `Authorities/07_GAMEPLAY/COMBAT/YOMA_MANIFESTATION_AUTHORITY.js`; orchestration in `Authorities/00_CORE/CORE_ENTRY.js` | Boss, stalker, manifestation, and combat-start responsibilities are distributed. A definitive owner interface and complete source-function inventory remain to be established. |
| Runtime_Talk | `Authorities/00_CORE/RUNTIME_STATE_BLOB_RECEPTACLE.js` segment, invoked by `Authorities/00_CORE/RUNTIME_BLOB_COMMIT_ADAPTER.js` and CORE event hooks | Implemented as one segment in the shared Runtime file; dialogue/talker events are routed through the contextual Runtime_Talk headless call. |
| Runtime_Inspect | `Authorities/00_CORE/RUNTIME_STATE_BLOB_RECEPTACLE.js` segment, invoked by `Authorities/00_CORE/RUNTIME_BLOB_COMMIT_ADAPTER.js` and CORE Inspect hooks | Implemented as a segment in the shared Runtime file; Inspect outcomes are logged without transferring field-object ownership from World. |
| Runtime_Notification_Party | `Authorities/00_CORE/RUNTIME_STATE_BLOB_RECEPTACLE.js` segment; `RUNTIME_BLOB_COMMIT_ADAPTER.js` Gameplay subscription; CORE Dog Feed/Infuse hooks | Implemented as a segment in the shared Runtime file. Inventory deltas are observed from Gameplay commits; Dog Feed/Infuse results are recorded contextually. Gameplay remains the sole global inventory state owner. |
| Battle | `Authorities/07_GAMEPLAY/COMBAT/BATTLE_AUTHORITY.js` — file header v1.1.0, internal `AUTHORITY_VERSION` v1.1.1; `Authorities/07_GAMEPLAY/COMBAT/TURN_AUTHORITY.js` — v1.3.17; orchestration in `Authorities/00_CORE/CORE_ENTRY.js` | Battle lifecycle/participants and turn resolution are present. Participant Log and Eliminative slot mechanics still require exact function/data ownership tracing. Turn Authority has state access but no general restoration interface was observed. |

### C.1 Persistence status observed

- No durable persistence adapter or durable IndexedDB/OPFS integration was found in the inspected branch state.
- No browser lifecycle persistence integration for refresh/interruption was found in the inspected bootstrap/state-access paths.
- World map persistence structures observed in CORE_ENTRY are in-memory; they support transitions during one runtime but do not by themselves survive browser refresh.
- The existing battle retry snapshot is a gameplay retry mechanism, not general refresh-durable restoration.
- Existing World persistent-state APIs provide a starting boundary, but current capture paths assemble broad object/state collections rather than a verified targeted committed-change record interface.
- Battle and Turn expose state snapshots, but a general coordinated restore path for the complete battle state was not observed.
- The initial audit found no Runtime persistence handler. This finding is superseded by Section 10.13: one Runtime file/handler now contains the three segments; no per-segment files or independent persistence models were created.

### C.2 Version discrepancy retained as an audit note

`Authorities/07_GAMEPLAY/COMBAT/BATTLE_AUTHORITY.js` had a header version of **1.1.0** while its internal `AUTHORITY_VERSION` constant was **1.1.1** in the inspected branch state. This dossier records the discrepancy only; it does not authorize changing the file or selecting which version is correct.

## D. Required follow-on ownership audit

Before defining coordinator wiring or implementation changes, trace the concrete records and functions for each ownership boundary:

1. **World:** enumerate all non-living field object state and the exact NPC conversation encounter-start path.
2. **Hostile:** enumerate boss/stalker lifecycle state and the exact combat encounter-start path, including hand-off into Battle.
3. **Runtime_Talk — completed in Section 10.13:** dialogue encounter start/end, player-turn prompts, talk commands, and offering results route to the Runtime_Talk segment.
4. **Runtime_Inspect — completed in Section 10.13:** Inspect outcomes route to Runtime_Inspect while field-object state remains World-owned.
5. **Runtime_Notification_Party — completed in Section 10.13:** Dog Feed/Infuse and inventory-content/amount deltas route to Runtime_Notification_Party while Gameplay remains the sole global inventory state owner.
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
  authority_version: "1.5.16",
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

**Receptacle:** `Authorities/07_GAMEPLAY/GAMEPLAY_STATE_BLOB_RECEPTACLE.js` **0.1.0**  
**Commit adapter:** `Authorities/07_GAMEPLAY/GAMEPLAY_BLOB_COMMIT_ADAPTER.js`  
**Tests:** `Authorities/07_GAMEPLAY/GAMEPLAY_STATE_BLOB_RECEPTACLE.test.mjs`  
**Gameplay Authority:** `GAME_STATE_AUTHORITY.js` **1.5.16**  
**Status:** Complete standalone Gameplay exact-state model; not connected to the production bootstrap.

This model is limited to Section 1 of this dossier. Gameplay remains the sole live state owner. The receptacle is a persistence service; the adapter observes successful Gameplay commits and passes detached committed snapshots to it. Neither component decides gameplay behavior or mutates live Gameplay during capture.

### F.10.1 Implemented components

- A separate `GAMEPLAY_STATE_BLOB_RECEPTACLE` module.
- IndexedDB durable storage with four object stores: immutable content blobs, ordered revision/capture records, operation records, and persistent capture-sequence metadata.
- An in-memory storage adapter for deterministic model tests; it is not durable.
- Typed canonical encoding (`typed-json-v1`) that preserves explicit `undefined` values, sparse array slots, negative zero, arrays, objects, and primitive types. New blobs persist this canonical representation as a string (`payloadEncoding`) rather than storing a second cloned object tree; reads decode it back into the Gameplay payload.
- SHA-256 payload integrity and Authority-version-scoped content tokens: `gameplay:v<authority-version>:sha256:<digest>`.
- Immutable content deduplication, while distinct commit occurrences retain separate capture-sequence, operation, and event identities.
- Durable monotonic `captureSequence` per `sessionId + authorityId`. The Authority's in-memory `revision` is recorded separately and is not used as the durable history key because it restarts with a new runtime instance.
- Parent-blob linkage based on the latest persisted capture, rather than assuming that the in-memory Authority revision is continuous across reloads.
- Read-only retrieval of blobs, capture records, latest capture, and operation records, with integrity verification before a blob is returned.
- A commit adapter that subscribes to Gameplay's existing notification path, serializes asynchronous writes, captures an initial baseline, drains queued writes on close, and reports persistence errors without throwing into the Gameplay commit.
- A fail-safe runtime factory. If IndexedDB or required setup is unavailable, it returns a disabled persistence handle rather than making game startup fail.
- A non-mutating `validateSnapshot(snapshot)` method on Gameplay Authority **1.5.16**. It clones, normalizes, and validates the supplied snapshot using Gameplay's actual validation rules without committing it or changing live state.
- Exact restoration that verifies blob integrity, validates the detached payload through `validateSnapshot`, rejects any normalization that would change the payload, restores through `restoreSnapshot`, and verifies the resulting live payload hash.
- Restore operation identity and source-blob metadata propagated through the Authority's existing subscriber notification as an optional third callback argument. Existing two-argument subscribers remain compatible.

### F.10.2 Capture and persistence boundaries

The capture path is:

1. Gameplay completes its existing validation and commit.
2. Gameplay emits its existing detached subscriber snapshot and revision.
3. The commit adapter queues the snapshot in commit order.
4. The receptacle canonicalizes and hashes the payload.
5. The storage adapter atomically assigns the next durable capture sequence and writes the revision reference, operation record, metadata pointer, and new blob when content is not already present.
6. Retrieval verifies the stored payload against its content token before returning it.

The commit adapter is an explicit connection. It is not currently instantiated by `CORE_ENTRY.js`. The caller must provide a stable `sessionId` identifying the persisted Gameplay run. No canonical save/run identity currently exists in the inspected bootstrap, so the model deliberately does not invent one or silently bind persistence to a browser tab.

The subscriber supplies a committed state snapshot and revision. Ordinary existing mutation methods do not yet pass their individual public method names and original argument lists through the commit boundary. Their operation records therefore identify the generic commit and source revision. Exact restoration does not depend on method replay: the canonical snapshot is the restoration target. The explicit restore operation records its source blob token and restore options.

### F.10.3 Exact restoration guarantees

- The selected blob must exist, pass SHA-256 verification, and match the current Gameplay Authority ID and version.
- The Authority's non-mutating `validateSnapshot` must accept the payload.
- If validation would normalize or clamp any value, the hash comparison fails before live Gameplay is touched. The adapter does not silently alter a supposedly exact snapshot.
- The actual restore uses Gameplay's normal `restoreSnapshot` and commit path.
- The resulting live Gameplay payload is hashed and compared with the source payload.
- The Authority revision advances normally. Exact restoration restores payload values; it does not rewind the in-memory revision counter.
- The existing log is not preserved over the source snapshot. The source snapshot's log is part of the exact payload.
- The source blob is immutable and remains available after restoration.
- A restore capture is retained as a new history occurrence. If that additional retention write fails after the live restore has been verified, the result reports successful exact restoration with `restoreOperationRetained=false` and the persistence error. It does not misreport the already completed state restoration as failed.
- Validation failures occur before the live restore call and leave the live state unchanged.
- No transactional rollback is claimed for an unexpected failure after the live Authority has accepted the restore. The prevalidation and normal validation path are intended to make that case exceptional and diagnosable.

### F.10.4 Schema and identity

- Receptacle version: **0.1.0**.
- New blob schema: **3**; schema **2** object-payload blobs remain readable through their legacy canonical verification path.
- IndexedDB database schema: **4**.
- Canonical encoding: **typed-json-v1**.
- Gameplay Authority version: **1.5.16**.
- Durable capture sequence is separate from the Authority's runtime revision.
- Session, revision, parent token, operation/event identity, and timestamps live in history records, not in the content-addressed payload. The same payload can therefore be stored once and referenced by multiple history occurrences.
- IndexedDB schema version 4 adds persistent capture-sequence metadata. The earlier unique payload-hash index is removed because the payload hash is not a globally unique key across Authority-version namespaces.

### F.10.5 Verification and remaining production integration

The ten-test Node suite passed in GitHub Actions. The Playwright/Chromium integration test exercises the actual browser IndexedDB implementation: three ordered captures, content deduplication, reload-style storage reinitialization, durable payload/operation/parent-link retrieval, and retention of earlier immutable content. The browser test has now been extended to exercise the real commit adapter against a controlled Gameplay-shaped Authority: it captures an explicit baseline and a reroll commit, verifies the reroll operation metadata, reopens the same database under the same explicitly supplied test run ID, verifies isolation from a different run ID, and restores the baseline through the exact-restore path. A World-owned chest and false-door fixture remain outside the Gameplay snapshot and are asserted unchanged by Gameplay restoration. This is a controlled ownership-boundary test, not a live World/Hostile integration or proof of actual in-game reroll wiring. The extended browser run is pending CI verification; do not treat it as passed until the workflow reports success. The browser test is in `Authorities/07_GAMEPLAY/GAMEPLAY_STATE_BLOB_RECEPTACLE.browser.test.mjs`; the workflow installs Playwright Chromium and runs it after the Node suite.

The model removes one explicit full-state object clone from the capture path by canonicalizing the detached subscriber snapshot directly and storing its encoded string. The existing Gameplay commit() return clone and notifySubscribers() snapshot clone remain. Canonical string construction still allocates memory proportional to payload size. No measured reduction in heap usage, garbage-collection pauses, or frame time is claimed.

No automatic blob pruning or deletion is implemented. Retained snapshots remain available for exact restoration; any future retention/compaction policy must be explicit so it cannot silently remove a required restore point.

Production bootstrap integration remains intentionally separate until the game supplies a canonical stable Gameplay run/session identifier. No `CORE_ENTRY.js`, `index.html`, applet, popup, or visual interface changes are part of this model. No World, Hostile, Battle, or Runtime owner changes are included.



### F.10.6 Canonical payload storage and allocation boundary

New schema-3 blobs store the canonical typed payload string directly. The commit adapter already receives the detached snapshot created by Gameplay's subscriber notification; the receptacle canonicalizes that snapshot without making another recursive object clone. IndexedDB stores the encoded string rather than structured-cloning another full nested Gameplay object. Retrieval verifies the encoded bytes and decodes them into a detached payload object for consumers.

This removes one explicit full-state object clone from the capture path and avoids storing a second nested object graph in IndexedDB. Canonical string construction still allocates memory proportional to the state payload, and the existing Gameplay notification snapshot and commit return snapshot remain unchanged. This is a targeted allocation reduction in the model, not a measured claim of lower GC pauses or frame time.

Legacy schema-2 records store the prior payload object representation. The reader and deduplication check retain a legacy canonicalization path for those records; all new captures write schema 3. The IndexedDB database schema remains version **4** because the object-store layout did not change for this payload representation update.


## 10.7 Canonical Gameplay session seed — 2026-12-28

A small Core packet, `Authorities/00_CORE/SESSION_SEED.js` v1.0.0, owns the canonical stable identifier for the active Gameplay session.

- On runtime module startup, `ensureSessionSeed()` reuses the persisted seed or creates and stores one if none exists.
- The seed is stored under `xanadu.session.seed.v1` in browser localStorage and verified after writing.
- The two explicit fresh-session reset paths in `CORE_ENTRY.js` — `session.resetRun` and `session.returnToMenu` — call `plantSessionSeed()` after Gameplay's `resetSession()` succeeds.
- Browser reloads reuse the existing seed. Explicit fresh-session resets plant a new seed.
- Seed creation uses browser cryptographic randomness. If secure randomness or persistent storage is unavailable, the packet throws rather than silently issuing an unstable identity.
- The browser integration test verifies stable reuse across reload initialization and a new seed after explicit fresh-session initialization.
- This packet establishes identity only. It does not yet instantiate the Gameplay blob capture adapter, persist Gameplay state across reloads, or establish World/Hostile/Battle persistence.

Runtime entry version: `CORE_ENTRY.js` **1.9.148**. This is implemented on the sandbox branch only.


## 10.8 Runtime Gameplay blob capture connection — 2026-12-28

- `CORE_ENTRY.js` v1.9.149 imports `createGameplayBlobRuntime()` and starts the capture adapter immediately after `runtime.start()`, when Gameplay Authority initialization has completed.
- The adapter receives `getSessionSeed()` as its `sessionId`, uses the existing IndexedDB receptacle, and captures an initial baseline followed by successful Gameplay Authority commits.
- Both explicit fresh-session paths close/unsubscribe the prior capture adapter before resetting Gameplay, plant a new canonical seed, and connect a new adapter for the new session. The old adapter drains already queued writes to the old session; the reset commit is not attributed to that old session.
- Adapter/storage initialization errors are reported and disable persistence without blocking game startup. Capture errors are reported by the adapter and do not throw into gameplay.
- Browser reloads reuse the localStorage seed and therefore reconnect to the same IndexedDB session history.
- Browser CI also statically checks that `CORE_ENTRY.js` uses the canonical seed, connects after runtime startup, and rotates the adapter at both explicit fresh-session reset paths.
- This connects Gameplay state capture only. It does not implement automatic state restoration on page reload, World/Hostile/Battle persistence, storage pruning, or replay of method calls. Existing persisted snapshots remain available through the receptacle read/restore API; no automatic restore policy is introduced here.


## 10.9 Hostile persistence category — 2026-12-28

**Hostile is a persistence category, not an Authority.** It coordinates committed state owned by existing authorities and CORE orchestration. No HOSTILE_AUTHORITY was created.

### Implemented components

- Authorities/07_GAMEPLAY/HOSTILE_STATE_BLOB_RECEPTACLE.js **0.1.0**: immutable Hostile payload blobs, typed canonical encoding, SHA-256 verification, content-addressed deduplication, distinct event identities, durable per-session event sequence, parent-blob linkage, IndexedDB storage, and deterministic memory storage for tests.
- Authorities/07_GAMEPLAY/HOSTILE_BLOB_COMMIT_ADAPTER.js: subscribes to the existing Yōma Encounter and Yōma Manifestation state owners, serializes capture work, captures a session baseline, and isolates persistence errors from gameplay.
- YOMA_ENCOUNTER_AUTHORITY.js **1.4.2**: non-mutating validateSnapshot() and owner-mediated restoreSnapshot() for movement threshold/counter and last encounter state.
- YOMA_MANIFESTATION_AUTHORITY.js **1.3.1**: non-mutating validateSnapshot() and owner-mediated restoreSnapshot() for complete manifestation records, last-triggered metadata, and the next generated-ID allocator value.
- CORE_ENTRY.js **1.9.155**: connects Hostile capture to the canonical SESSION_SEED session ID after runtime startup and after each explicit fresh-session reset. The composite payload contains encounter state, manifestation state, map ID, stalker marker state, and stalker encounter counter. A read/restore bridge is exposed as window.XANADU_HOSTILE_PERSISTENCE.
- CORE_ENTRY.js maintains a separate in-memory Hostile map-state ledger. captureMapPersistence() now retains World state and Talker state only; manifestation and stalker progress are captured/restored through the separate Hostile ledger. This keeps World and Hostile payload ownership distinct while preserving map transition behavior.

### Capture and restore boundaries

- Hostile capture observes successful state notifications from Yōma Encounter and Yōma Manifestation. CORE-owned stalker state is included in each composite capture and at map persistence boundaries.
- The category payload excludes active Battle participants, turn order, eliminative slots, Gameplay, World field objects, and Runtime_Talk state.
- A captured event can reuse an existing immutable blob when payload content is identical; event IDs and event sequence records remain distinct.
- Exact restoration resolves and verifies the selected blob, validates encounter and manifestation payloads through their owning authorities, validates map identity and stalker marker shape, then applies state through those owner APIs. A post-restore validation comparison is required before success is returned.
- Once the owner state has been applied and read back successfully, failure to retain the separate restore-history event is reported as a persistence warning (`restoreEventRetained=false`) while the result continues to report the verified restoration as successful.
- Exact-restore staging preserves the manifestation authority's `nextManifestationNumber` allocator value alongside the manifestation records. The CORE bridge passes the complete staged shape through owner validation and restoration, then verifies the complete composite payload.
- Map-bound Hostile state is also kept in a separate in-memory ledger for map transitions. This ledger is not the durable blob store.
- The Hostile restore bridge currently requires the target map to be the active map. Cross-map restoration must first establish the appropriate World map through its owner; Hostile does not replace World. Fresh-session resets clear the separate Hostile map ledger and rebuild authored Stalker markers before the new session baseline is captured.

### Diagnostics

- Node tests cover content deduplication with distinct event IDs, exact payload retrieval, exact restore, rejection of normalization before apply, invalid cyclic/non-finite payloads, corrupted stored payloads, failed writes, source-owner restoration, allocator continuity, synchronous adapter capture, and no-op suppression. The browser wiring guard also asserts that CORE's exact-restore bridge retains `nextManifestationNumber` in its staged payload.
- Playwright/Chromium browser integration covers real IndexedDB capture ordering, deduplication, reinitialization/reload-style retrieval, parent linkage, and exact restore.
- The existing Gameplay model tests remain in the same workflow and continue to run alongside Hostile diagnostics.
- No heap/GC/frame-time benchmark is claimed. Hostile payload serialization remains proportional to the retained Hostile payload size.

### Remaining boundaries

- Battle persistence is not part of Hostile. Battle remains a separate category and still requires its own player-turn-opening checkpoint model.
- CORE-owned stalker progression now has explicit capture hooks at successful exploration-step processing, safe-room transitions, marker registration, mimic activation, and map persistence boundaries. The adapter snapshots synchronously at each notification/capture boundary so queued writes cannot collapse later state into an earlier event.
- The Logs applet/UI is not implemented by this pass. The read/restore API is exposed for integration, but no new always-visible UI control was added.
- Automated restore on page reload is intentionally not enabled. A caller must explicitly select and restore a retained token.
- IndexedDB transaction failure handling prevents an event reference from being committed without its blob. No retention pruning or garbage collection is implemented.


## 10.10 Canonical owner assignment and current implementation boundary — 2026-12-28

This section records the user's canonical ownership model and is authoritative over earlier conceptual category examples in this dossier.

### Canonical ownership

- **Gameplay:** remains the existing global state record, unchanged and unsplit.
- **World:** owns all non-living field objects and encounter starts leading to NPC conversations.
- **Hostile:** owns bosses, stalkers, and encounter starts leading to combat.
- **Battle:** owns the active battle session, Participant Log, Turn Order Registry, and Eliminative slot mechanics after the Hostile-to-Battle handoff.
- **Runtime_Talk:** owns dialogue state/results.
- **Runtime_Inspect:** owns Inspect results.
- **Runtime_Notification_Party:** owns Party interactions (including Dog's Feed item command) and inventory interactions that change inventory amounts or contents.
- **CORE_ENTRY:** orchestration only; it is not a state owner.

### Implemented versus outstanding

- **Gameplay:** canonical session identity and runtime blob capture are connected. Exact-state capture/restore model and browser integration tests exist. Automatic reload restoration is not enabled.
- **Hostile:** capture and exact-restore model are connected to runtime startup and fresh-session reset. Encounter, manifestation, map identity, and stalker progression are included. Allocator continuity and post-restore history-retention failure behavior are covered.
- **World:** World-owned durable capture and exact-restore interfaces are implemented and connected to runtime startup and both fresh-session paths. Capture covers the active map identity/data, World Instance object progression, World-owned field-object identity/location, and World runtime progression records. Restore is explicit and restricted to the matching active map. No automatic reload restoration is enabled.
- **Battle:** a separate Battle + Turn persistence model is now implemented and connected. It captures the active battle session, Participant Log, participant slot metadata, Turn Order Registry, Press Turn pools, and unique Player-turn-opening checkpoints. Exact restore is explicit; no automatic reload restoration is enabled.
- **Runtime:** one Runtime file and one handler contain three separately addressable segments: Runtime_Talk, Runtime_Inspect, and Runtime_Notification_Party. Each segment is invoked contextually through its own headless call. On a matching event, only the corresponding segment log is appended; the other segment logs remain unchanged. The shared-file integration is implemented; details are in Section 10.13.
- **Logs access/interface, retention pruning/garbage collection, and measured allocation/GC/frame-time benchmarks:** remain outstanding. No implementation or performance result is implied by this ownership update.

### Capture and restore invariants

- Persistence observes successful owner commits; it does not decide gameplay outcomes or mutate live state during capture.
- Capture failure must remain isolated from gameplay actions and startup.
- Restore must validate through the owning authority and apply through its supported owner API.
- A Hostile restore does not restore Battle state. A Gameplay restore does not overwrite World field objects or Runtime interaction state.
- A checkpoint occurrence remains distinct even when its immutable payload is deduplicated against another occurrence.
- Battle creates a silent checkpoint at each player-turn opening, with a unique checkpoint identity and relevant battle/participant state. Identical payload content may reuse a blob.


## 10.11 World persistence implementation — 2026-12-28

### Owner integration

- Added `Authorities/01_WORLD/WORLD_STATE_BLOB_RECEPTACLE.js` **0.1.0** and `WORLD_BLOB_COMMIT_ADAPTER.js`. World is the owner; the receptacle is storage only.
- `WORLD_AUTHORITY.js` advanced to **1.15.0**. It now exposes a versioned committed-state subscription, monotonically increasing owner revision, detached state snapshots, non-mutating snapshot validation, and owner-mediated exact restoration.
- `CORE_ENTRY.js` advanced to **1.9.158**. It starts World capture with the canonical session seed after runtime startup and reconnects it after both explicit fresh-session reset paths. Persistence errors are logged and isolated from gameplay.
- World capture records the active map identity and map data, the World Instance persistent state, registered World field-object identity/location, and World-owned runtime progression records. World Instance snapshots now include opened/unlocked/damaged doors, opened/destroyed/dynamic chests, extinguished candles, blocked Yōma edges, and destroyed false-wall targets and their removable wall geometry references, allowing exact restoration in the active World Instance.
- Talker field identity, presence/location, and the NPC-conversation encounter-start classification are registered through World Authority. Talker demands, dialogue state, and outcomes are excluded from the World blob. Obelisk field identity/location is also registered and relocation is reflected in World snapshots.
- Room key-loot queues, false-door requirements, and extinguished-candle progression are retained as World runtime records. Successful field-object and progression mutations publish owner commits; CORE only routes and projects those commits.

### Capture and exact restore

- World capture uses the same immutable, content-addressed, SHA-256 verified blob format, session-scoped revision/event history, deduplication, parent linkage, and IndexedDB storage contract as the other owner models.
- Exact restore validates the blob and active map identity through World Authority before applying the World Instance state and World field/runtime records. The adapter then verifies the owner read-back against the selected blob. Restore-history retention failure does not undo an already verified live restore.
- CORE's restore projection restores Talker field presence, model transforms, Eye/Inspect targets, and local World progression indexes from the restored World records. Known Talker model types are reconstructed when absent and removed when absent from the selected snapshot. It does not restore Talker demands or dialogue outcomes.
- Map transitions continue to use the existing in-memory map ledger for transition handoff. That ledger is not the durable blob store. Its temporary Talker demand compatibility data remains outside World blobs and is now retained as Runtime_Talk segment events.
- Automatic restoration after reload remains disabled. A caller must explicitly select a World blob. The selected blob must target the currently active map; cross-map restore must first establish the destination map through World ownership.

### Diagnostics and remaining work

- Added World Node regression tests and real Chromium IndexedDB integration coverage. CI now runs source syntax checks plus Gameplay, Hostile, World, and Battle Node/browser persistence suites.
- CORE remains the orchestrator for Talker model construction and projection; the World owner stores only field identity, presence/location, model transform, inspect target geometry, and conversation-start classification. Runtime_Talk owns demands and dialogue outcomes.
- Runtime is one implemented persistence model/file, not three owner files. Its Runtime_Talk, Runtime_Inspect, and Runtime_Notification_Party segments are separately addressable and contextually invoked by one Runtime handler through matching headless calls. Talker demand/dialogue events belong to Runtime_Talk, not World.
- No automatic reload restore, retention pruning/garbage collection, or measured allocation/GC/frame-time benchmark is claimed.


## 10.12 Battle persistence implementation — 2026-12-28

### Owner integration

- Added `Authorities/07_GAMEPLAY/BATTLE_STATE_BLOB_RECEPTACLE.js` **0.1.0** and `BATTLE_BLOB_COMMIT_ADAPTER.js`. Battle is the persistence category; the adapter composes existing owners without creating a new gameplay Authority.
- `BATTLE_AUTHORITY.js` advanced to **1.1.3**. It now exposes detached persistence snapshots, non-mutating validation, owner-mediated restoration, a committed Participant Log, and its owner revision.
- `TURN_AUTHORITY.js` advanced to **1.3.19**. It now exposes detached persistence snapshots, validation, restoration, revision subscriptions, and its player-action-consumed state alongside phase, round, active actors, bonus actions, and both Press Turn pools.
- `CORE_ENTRY.js` advanced to **1.9.159**. It connects Battle capture after combat systems are connected and reconnects it after both explicit fresh-session reset paths. The persistence bridge is exposed as `window.XANADU_BATTLE_PERSISTENCE`; no new always-visible UI was added.
- The composite payload records both owner snapshots and their exact versions. A restore from a blob created against different Battle or Turn Authority versions is rejected before either owner is changed.
- Battle participant records retain their existing metadata, including companion-slot assignments. The original encounter setup used by Battle retry is retained alongside the live checkpoint. Gambler cylinder chambers, validator, last landing, and spin sequence are projected into Player participant metadata so that the slot state is included in the Battle snapshot and can rehydrate the runtime projection.
- Combat narrative written through CORE's `logCombat()` is appended to Battle's Participant Log. The existing Gameplay log continues to receive the same message as the current UI-feed compatibility mirror; Gameplay remains the existing global state record and is not split.

### Capture and checkpoint behavior

- Battle and Turn owner commits feed one serialized capture queue. Battle participant/session changes and Turn state changes are retained as distinct event occurrences; identical payload content can reuse an immutable blob without merging event identities.
- The adapter detects entry into the Player phase for a new round and records the operation as `player-turn-checkpoint`. The Turn Authority notifies persistence subscribers before phase callbacks can consume or advance the newly opened turn, preserving the exact opening state.
- Each checkpoint receives a distinct revision/event occurrence even when its payload hash matches an earlier checkpoint. The checkpoint payload includes the Battle participant/session state, Participant Log, Turn Order Registry state, active actor registry, action-consumption state, and Party/Enemy Press Turn pools.
- The storage model uses typed canonical payload encoding, SHA-256 integrity verification, content-addressed blob reuse, per-session revision/event history, parent linkage, and IndexedDB. Capture errors are isolated from gameplay.

### Exact restoration

- Exact restoration reads and verifies the selected blob, validates Battle and Turn snapshots through their respective owners, applies them through owner restoration APIs, then reads back the composite payload and verifies an exact hash match.
- Battle restoration is silent at the owner-notification boundary so it does not replay CORE's encounter-start/end orchestration as if a new encounter had begun. Turn restoration does not invoke phase callbacks or spend/advance actions during the restore.
- The composite restore is explicit through the exposed persistence bridge. Automatic restoration after browser reload is not enabled.
- The Battle Participant Log and participant metadata are part of the Battle snapshot. Hostile encounter/manifestation/stalker state remains Hostile-owned; Gameplay remains unchanged as the global state record; World field objects and map progression remain World-owned.

### Diagnostics and remaining work

- Added Battle Node regression tests and a real Chromium IndexedDB integration test covering baseline capture, Player-turn checkpoint creation, owner-version validation, participant/turn restoration, and exact read-back.
- The shared persistence workflow checks Battle, Turn, and Runtime source syntax and runs the Gameplay, Hostile, World, Battle, and Runtime Node suites plus their browser IndexedDB integration suites.
- The single Runtime persistence file/handler and its three contextual segments are implemented (Section 10.13). Logs applet access, retention pruning/garbage collection, and measured allocation/GC/frame-time benchmarks remain outstanding.

## 10.13 Runtime segmented persistence implementation — 2026-12-28

### One file, one handler, three contextual segments

- Added `Authorities/00_CORE/RUNTIME_STATE_BLOB_RECEPTACLE.js` **0.1.0**. It stores one Runtime file per canonical session. The file has three separately addressable event-log segments: `Runtime_Talk`, `Runtime_Inspect`, and `Runtime_Notification_Party`. No segment has its own file, receptacle, or independent persistence model.
- Added `Authorities/00_CORE/RUNTIME_BLOB_COMMIT_ADAPTER.js` as the single Runtime handler. It exposes three contextual headless calls: `Runtime_Talk(event)`, `Runtime_Inspect(event)`, and `Runtime_Notification_Party(event)`.
- A matching event appends one entry to its matching segment. The other segment logs are preserved unchanged. Each append commits a new immutable snapshot of the complete shared Runtime file.
- The Runtime file uses the established persistence pattern: canonical content hashing, SHA-256 integrity verification, content-addressed immutable blobs, session-scoped revision/event identities, parent-blob linkage, and IndexedDB storage. A `files` record identifies the latest immutable file snapshot for each session.
- Runtime capture is connected from `CORE_ENTRY` after Gameplay initialization and reconnected after both explicit fresh-session reset paths. The handler subscribes to Gameplay commits to detect inventory-content/amount deltas; Gameplay remains the sole authoritative inventory state owner. Capture errors remain isolated from gameplay actions and startup.

### Contextual event routing

- **Runtime_Talk:** CORE routes successful talk encounter starts/finishes, talker player-turn prompts, talk commands, talker/Obelisk Inspect interactions, and item/Gold offering results to the Runtime_Talk segment.
- **Runtime_Inspect:** CORE routes world Inspect outcomes (including unsuccessful results), active-battle condition inspection, talker/Obelisk Inspect results, and targeted Inspect outcomes to the Runtime_Inspect segment. World retains inspected field-object identity and state.
- **Runtime_Notification_Party:** Gameplay inventory changes are summarized as interaction deltas and appended to this segment. Dog's Feed and Infuse results are also recorded as explicit Party interaction events. The segment records the interaction/result; it does not become a competing inventory store.

### Integration and verification

- Updated `Authorities/00_CORE/CORE_ENTRY.js` to **1.9.160**. Added the Runtime persistence inspection bridge at `window.XANADU_RUNTIME_PERSISTENCE` for status, shared-file/segment reads, blob reads, explicit exact restore, and flush. No always-visible UI or Logs applet was added.
- Added five Runtime Node regression tests covering the shared-file/three-segment shape, segment isolation, contextual headless routing, Gameplay inventory-delta capture, malformed-event rejection, and exact-restore revision behavior.
- Added a real Chromium IndexedDB integration test confirming that all three segments persist in one Runtime file, the latest immutable blob can be read back, and explicit exact restore writes a new revision that points to the selected immutable file snapshot.
- Extended `.github/workflows/gameplay-blob-model-tests.yml` to syntax-check Runtime source and run Runtime Node/browser tests alongside Gameplay, Hostile, World, and Battle.
- Verification: GitHub Actions run **162** passed all source syntax checks, all five Runtime Node tests, the Runtime IndexedDB browser test (including exact restore), and the existing Gameplay, Hostile, World, and Battle suites.
- Automatic reload restoration is not enabled. Explicit exact restore commits a new `restore-exact` revision and moves the session's latest-file pointer to the selected immutable snapshot; it does not mutate that blob. Logs applet access, retention pruning/garbage collection, and measured allocation/GC/frame-time benchmarks remain outstanding.


## 10.14 Interact UI/UX cross-model presentation persistence contract — 2026-12-28

### Responsibility and model boundary

Interact UI/UX is the cross-model visual-state and relevant-context persistence category for interface elements. Its responsibility is not limited to remembering local control values. It must be able to read all persistence models, including future models, and determine the status and contextual information each UI element should display according to that element's native model ownership.

Interact UI/UX records the corresponding visual status and relevant presentation/context state so the interface can remain coherent across applicable transitions and restoration. Examples include toggle state, map presentation and selection, and other UI elements whose display depends on current model context. The interface's native model determines which source information is relevant; this list is illustrative, not exhaustive.

### Read-all / own-presentation rule

- Interact UI/UX must have read access to every persistence model. CORE coordinates the cross-model access path; Interface Authority consumes the relevant owner state for presentation.
- UI/UX may compose presentation from several owners in one interface element. For example, a map presentation may combine World discovery/field state, Hostile presence/progression, Gameplay party state, and any other relevant model data.
- UI/UX records its own visual/context presentation state and enough owner/model references or revision context to ensure that presentation can be reconciled with the authoritative sources.
- UI/UX does not take ownership of, overwrite, or become a competing store for the underlying Gameplay, World, Hostile, Runtime, Battle, or future model data. The owner model remains authoritative for its data.
- A restored UI record must be reconciled against the current or explicitly restored owner-model state; it must not display stale context as though it were authoritative.

### Temperance and Permanence gate

All UI/UX persistence capture, retention, transition continuity, and restoration must adhere to both Temperance and Permanence. They are mandatory gates, not optional display preferences. The exact transition classes, retention durations, reset boundaries, and enforcement mechanics remain to be specified and verified; this contract does not invent those policies.

### Implementation status

This section defines the architecture and ownership boundary implemented in Section 10.15. The implementation is a first pass: the registered owner readers, allowlisted presentation record, capture triggers, and explicit exact/reconciled restore paths are present. Full interface-element inventory, transition-specific automatic reapplication, visual/browser verification, and formal Temperance/Permanence policy definitions remain outstanding. No gameplay behavior or existing owner-model contract is changed.


## 10.15 Interact UI/UX persistence implementation — 2026-12-28

### Separate presentation persistence model

- Added `Authorities/08_INTERFACE/INTERACT_UIUX_STATE_BLOB_RECEPTACLE.js` **0.1.0** as a separate Interact UI/UX receptacle. It uses immutable content-addressed blobs, canonical payload encoding, SHA-256 integrity verification, per-session event identities/sequences, parent-blob linkage, IndexedDB storage, memory test storage, and owner-mediated exact restore.
- Added `Authorities/08_INTERFACE/INTERACT_UIUX_BLOB_COMMIT_ADAPTER.js` as the single UI/UX persistence handler. It stores an Interface presentation snapshot plus a cross-model context record. It does not copy the underlying Gameplay, World, Hostile, Runtime, or Battle payloads into UI/UX storage.
- The adapter reads the presentation snapshot synchronously at the UI event boundary, then reads every registered model context before committing. Content-identical payloads reuse the immutable blob; distinct event identities remain distinct when an event is explicitly retained.

### Cross-model reader and owner boundary

- Updated `CORE_ENTRY.js` to **1.9.164** with registered model readers for **Gameplay**, **World**, **Hostile**, **Runtime**, and **Battle**. Each reader reads its native owner state and records model identity/version, revision or context fingerprint, and the relevant presentation context summary.
- Hostile is read across Yōma Encounter, Yōma Manifestation, and CORE-owned stalker marker state. Hostile and Runtime persistence handlers now publish commit notifications, so UI/UX subscribes to the persistence categories rather than relying only on their underlying owner authorities. Runtime is read through its one shared file status and three segment event counts. Battle reads the composite Battle/Turn state. Gameplay and World remain their own authorities.
- The reader registry supports future persistence models through `window.XANADU_INTERACT_UIUX_PERSISTENCE.registerModelReader(modelId, reader, source)`. The optional subscribable source ensures commits from that model trigger UI/UX context capture; registered readers are included in subsequent context records.
- UI/UX context references and summaries provide display context; they do not replace native owner records or write data back into those owners.

### Interface presentation capture and Temperance gate

- Updated Interface Authority to **1.26.119** (the UI/UX persistence APIs were introduced in **1.26.118**) with `getPersistenceState()`, `validatePersistenceState()`, `restorePersistenceState()`, and `subscribePersistence()`. Version 1.26.119 additionally repositions the persistent TEST SANDBOX environment indicator; this fixed display placement is not a retained UI preference or owner-model state.
- The retained presentation allowlist includes active panel, Brawler status tab, discipline-sidebar disclosure, Event Log minimized state, menu screen and map selection, Help category/topic, minimap opacity, Inventory category/sort, and Merchant category.
- Transient search text, hover/drag state, pending prompts, temporary targeting/interaction state, fusion selections, and the open Service Panel state are excluded. The Service Panel remains hidden by default; restoring UI/UX state does not reopen it.
- Interface click/input/change events and explicit panel selection notify the persistence adapter. Commits from Gameplay, World, Hostile source authorities, and Battle also trigger a context capture. Runtime events trigger a follow-up context capture through CORE's Runtime event routing.
- This is the first Temperance gate: only the explicit presentation allowlist is retained. It does not authorize broad DOM snapshots or promote transient interaction mechanics into durable presentation records.

### Permanence and restoration boundary

- Every retained UI/UX record is session-scoped and immutable. The model exposes status, latest event, blob read, explicit exact restore, reconciled presentation restore, capture, flush, and future model-reader registration through `window.XANADU_INTERACT_UIUX_PERSISTENCE`.
- **Exact restore** validates the stored presentation and requires its owner-model context record to match the current model context before applying it.
- **Transition restore** reads a retained presentation record, compares its saved Player class with the current Gameplay class, falls back to Abilities if a saved class-specific Discipline is no longer valid, reconciles saved map selections against the current map catalogue, applies the presentation, then captures a new record against the current owner context.
- The Interface remains live across ordinary map transitions, so its allowlisted state is retained in memory while owner commits record the updated context. The explicit transition-restore API is available when a presentation must be reapplied. Automatic browser-reload restoration remains disabled, consistent with the other persistence models.
- The model does not implement automatic pruning or deletion. Retention/garbage-collection policy remains undecided.

### Verification and remaining work

- Added Node regression tests for immutable blob deduplication, distinct event identity, cross-model reads on UI and owner commits, exact restore with matching context, context-mismatch rejection, and reconciled transition restoration.
- Added a Chromium IndexedDB integration test for durable read-back, integrity, distinct event records, content deduplication, and exact restoration.
- Extended `.github/workflows/gameplay-blob-model-tests.yml` to syntax-check the UI/UX modules and run Node and browser integration tests alongside Gameplay, Hostile, World, Battle, and Runtime.
- GitHub Actions run **197** passed all source syntax checks, all six persistence-model Node suites, and all six Chromium IndexedDB integration tests, including Interact UI/UX exact restore. Live visual/gameplay transition behavior and the full transition contract remain to be verified.


## 10.16 Test sandbox environment indicator placement — 2026-12-28

- Interface Authority **1.26.119** positions the persistent, non-interactive TEST SANDBOX identifier in the upper-right of the Interface root.
- Its CSS placement is `top: max(58px, calc(env(safe-area-inset-top, 0px) + 48px))` and `right: max(12px, env(safe-area-inset-right, 0px))`. The safe-area offsets keep the indicator below the viewport's top safe area and inside the right safe area.
- The indicator uses `pointer-events: none`, is informational only, and remains visible across Main Menu and gameplay screens. It does not intercept input or change gameplay state.
- The purpose of the move is to keep the TEST SANDBOX label out of the upper-right Press Turn display area and prevent it from obstructing the Press Turn icons or Eye of Inspection. Neither gameplay UI system was modified.
- This is fixed layout, not a user-selectable presentation preference. It is not added to the Interact UI/UX persistence allowlist and does not create a new persistence record or owner.
- Verification boundary: source and documentation inspection only. No live browser or in-game visual verification is claimed.

## 10.17 World object references in runtime logs — 2026-12-28

World-handled objects and interaction points referenced in runtime-displayed text are rendered as **gold clickable links** within the surrounding sentence. The remaining sentence text retains its normal log styling.

- The link identifies the specific World-owned object or interaction point referenced by that text. Examples include false objects and doors.
- Clicking the gold object name highlights that referenced object in the world.
- The link/highlight is a presentation interaction only. It does not change the object's state, behavior, interaction rules, or persistence ownership.
- There is no separate manual **Mark Object** command or marking workflow. Object highlighting is initiated directly from the inline World-object reference in the displayed log text.
- World remains the authority for the referenced field object and its state. Runtime log segments remain the owners of their respective interaction/result records; rendering a World reference does not transfer ownership of the object into Runtime or UI/UX.
- The interface must preserve sentence composition: only the object-reference span receives the gold clickable treatment, not the entire log entry.

This is a specification correction for the planned Log Book / runtime log presentation. It does not claim that the Log Book, inline links, or world highlighting have been implemented or verified.


## 10.18 World object reference bridge — 2026-12-28

World Authority **1.16.0** exposes `getObjectReference(id)` and `highlightObject(id)`. World Instance resolves IDs through its observation-target registry and draws a gold outline around the referenced live object. This is presentation-only and does not mutate World state or persistence. The API covers currently registered observation targets, including doors/false doors and loot chests.

This is a World-side implementation prerequisite only. Runtime segments do not yet have a standardized structured `worldReferences` event field, and Interface has not yet implemented inline gold links or the Log Book. No end-to-end Log Book behavior is claimed.


## 10.19 Log Book model-backed presentation — 2026-12-28

The Log Book is implemented as an Interface presentation over owner data, not as another persistence model or event store. Its separate scroll glyph opens a window with Runtime, UI/UX, Gameplay, and World tabs. Runtime is divided into `Runtime_Talk`, `Runtime_Inspect`, and `Runtime_Notification_Party` subtabs, all read from the one Runtime file.

CORE injects Runtime segment records and World persistence state into Interface and refreshes those views on owner commits. Gameplay reads the canonical Gameplay Event Log. World reads World-owned field-object and runtime-record sections. UI/UX presents UI/UX persistence status/latest event and exposes **Refresh UI**, which rereads current live Gameplay, World, and Runtime state and rerenders without page reload, session/run reset, or historical snapshot restore.

Runtime event results carry structured `worldReferences` when their data refers to a World observation target. CORE resolves the ID through World before persistence. Interface renders the resolved label as a gold inline link and delegates clicks to World Authority `highlightObject(id)`. World Instance draws and manages the presentation-only outline. No prose parsing or manual Mark Object workflow is used.

Gameplay message speed changes only cosmetic message reveal pacing and is retained in the Interact UI/UX presentation snapshot. It does not affect combat or turn timing.

Authority versions: Interface **1.27.1**, World **1.16.1**, World Instance **1.7.22**, CORE_ENTRY **1.9.167**. GitHub Actions runs **247**, **248**, and **250** passed all model Node suites, all six IndexedDB browser suites, and the Chromium Log Book integration test. Run 248 verified Runtime-to-Log Book subscription reconnection after Runtime capture replacement during session reset. Run 250 verified the tabs/subtabs, Runtime and World field-object links, World-link click delegation, message-speed persistence, UI/UX event history, and Refresh UI. Run **252** additionally verified that Refresh UI rereads the latest Runtime segment while preserving Gameplay session state and the current page without reload. Full live-game visual/transition verification remains outstanding.


## 10.20 UI/UX event history for Log Book — 2026-12-28

`INTERACT_UIUX_STATE_BLOB_RECEPTACLE.js` is now **0.2.0** and exposes ordered session event history through `getEvents(limit)`. The IndexedDB and memory storage adapters return the latest bounded event sequence for the canonical session. CORE exposes that history through `window.XANADU_INTERACT_UIUX_PERSISTENCE.getEvents(limit)`, and the Log Book UI/UX tab renders it. This extends read access only; the UI/UX persistence model remains the sole owner of its event records.

Current versions: Interface **1.27.1**, CORE_ENTRY **1.9.167**. Existing 0.1.0 blobs retain their schema and remain readable; no persistence schema migration is introduced.
