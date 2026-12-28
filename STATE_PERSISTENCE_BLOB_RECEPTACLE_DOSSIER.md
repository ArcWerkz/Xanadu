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
