## Battle actor registration and transition gate — 2026-12-28

The active Battle / Turn persistence model remains the existing composite category. Battle Authority **1.1.5** normalizes participant identity, family, control mode, slot, immutable registration order, active / eligible status, and owner reference. Turn Authority **1.3.20** owns the committed phase / round / actor order / action state / Press Turn pools. CORE_ENTRY **1.9.170** coordinates phase presentation and callback release; Interface Authority **1.27.10** presents a transient transition. Presentation gate state is excluded from persisted payloads. The adapter remains **0.1.0**, supports compatible immediately prior owner versions (Battle **1.1.4 / 1.1.3**, Turn **1.3.19**), and resets checkpoint phase tracking after restore. No Battle blob schema migration is required.


## Battle / Turn presentation boundary update — 2026-12-28

Battle and Turn remain separate state owners coordinated by the existing composite adapter. Battle owns encounter participants and battle-local participant state; Turn owns phase/round, active actor identities/order, action consumption, and Press Turn pools. CORE coordinates registration and phase dispatch. Interface presents committed state.

The next implementation direction is commit-then-present-then-release: Turn commits the destination phase and Press Turn state first; CORE gates input and phase-opening actor execution while Interface presents a transient transition; CORE releases the committed phase once presentation completes. Transition gate state is not persisted. Existing snapshot/restore ownership and action-consumption semantics remain unchanged. Actor registration is to be standardized at the Battle-facing boundary without moving or duplicating actor-specific state. Exact schema and restore-time gate handling remain implementation verification items.


# Persistence Catalog

**Purpose:** Canonical ownership and implementation index for Xanadu's persistence model. This catalog identifies existing state owners and summarizes their persistence boundaries and current implementation status. It does not create gameplay authorities or move live state.

**Current branch:** `Performance/garbage-collection`

## Ownership index

| Persistence section | Owning authority / category | Methods and state covered |
|---|---|---|
| Gameplay | `GAME_STATE_AUTHORITY` | Existing global Gameplay state record and validated commits/restores. Gameplay remains whole and is not split into smaller persistence owners. |
| World | `WORLD_AUTHORITY` / `WORLD_INSTANCE` | Non-living field objects and persistent field state; map transitions; encounter starts leading to NPC conversations. |
| Hostile | Hostile persistence category coordinated by CORE and existing Hostile state owners | Bosses, stalkers, Yōma encounter/manifestation state, and encounter starts leading to combat. Hostile is a persistence category, not a new Authority. |
| Runtime | One Runtime persistence file and one Runtime handler, with three segments: `Runtime_Talk`, `Runtime_Inspect`, and `Runtime_Notification_Party` | Dialogue state/results; Inspect results; Party interactions (including Dog's Feed item command) and inventory interactions that change inventory amounts or contents. Each segment is separately addressable; none has its own file or independent persistence model. |
| Battle | `BATTLE_AUTHORITY` and `TURN_AUTHORITY` | Active battle session; Participant Log; Turn Order Registry; Eliminative slot mechanics; player-turn-opening checkpoints. Hostile hands off combat encounters to Battle. |
| Interact UI/UX | Cross-model interface presentation and context persistence category coordinated through Interface Authority and CORE | Reads all persistence models; records UI-element visual state and relevant contextual presentation according to each element's native owner model. It does not own or replace the underlying model data. |

## Boundary rules

- Gameplay remains the canonical global state record. Persistence observes successful commits; it does not become a gameplay authority or alter live state during capture.
- World owns non-living field objects and NPC-conversation encounter starts. It does not own dialogue outcomes.
- Hostile owns bosses, stalkers, and combat encounter starts. Once combat begins, Battle owns the active battle session and its participant, turn-order, and slot mechanics.
- Runtime is one persistence model, one file per canonical session, and one handler. Its three segments remain independently addressable.
- The Runtime handler contextually invokes the matching headless call: `Runtime_Talk(event)`, `Runtime_Inspect(event)`, or `Runtime_Notification_Party(event)`. A matching event appends to its corresponding segment while preserving the other two segments.
- Runtime segments use the same immutable blob, event-reference, integrity, and restoration pattern as the other persistence streams. Inventory remains Gameplay-owned; Runtime records the interaction/result and does not become a competing inventory store.
- Battle creates a distinct silent checkpoint occurrence at every player-turn opening. Identical payloads may reuse an immutable content blob without merging checkpoint identities.
- Interact UI/UX is a cross-model presentation/context layer. It must be able to read every persistence model, including future models, and record the visual status and relevant contextual state of UI elements according to the native model(s) that own the represented information.
- Interact UI/UX records may include presentation state (for example, toggle state, map presentation/selection, and contextual display state) and the owner/model references needed to keep that presentation coherent. They must not become competing copies or authorities for Gameplay, World, Hostile, Runtime, Battle, or future model data.
- Interact UI/UX acts as a persistence gate for UI/UX state changes and restoration. Both capture and restoration must adhere to Temperance and Permanence. Those principles govern what may be retained and for how long; their detailed enforcement policy remains to be specified rather than inferred here.
- All participating categories use the canonical Gameplay run/session ID established by the session seed. A browser tab or runtime instance ID is not a substitute.
- `CORE_ENTRY` coordinates startup, capture, routing, restoration, and owner handoffs. It is not a persistence state owner.
- Restoration is explicit and owner-mediated. Automatic restoration after browser reload is not enabled.

## Implementation status

| Model | Status | Implementation / verification |
|---|---|---|
| Gameplay | Implemented and connected | Existing global state remains intact; persistence capture observes committed Gameplay changes. |
| Hostile | Implemented and connected | Hostile-owned state capture and restoration remain within the existing Hostile ownership boundary. |
| World | Implemented and connected | World owner/receptacle/adapter capture field-object and World Instance state; exact restore validates through World Authority and verifies read-back. |
| Runtime | Implemented and connected | One shared Runtime file and handler; three contextual segments; matching-event append and segment isolation; explicit exact restore. |
| Battle | Implemented and connected | Composite Battle/Turn capture and owner-mediated exact restore; distinct Player-turn-opening checkpoint occurrences. |
| Interact UI/UX | Implemented first pass; transition verification partial | CORE reads Gameplay, World, Hostile, Runtime, and Battle; Interface records an allowlisted presentation/context snapshot with owner-model context references. UI and owner commits trigger capture. Exact restore requires matching owner context; transition restore reconciles against current context. Automatic reload restore remains disabled. |

### Runtime implementation reference

- `Authorities/00_CORE/RUNTIME_STATE_BLOB_RECEPTACLE.js` **0.1.0** — one session-scoped Runtime file with three separately addressable segments.
- `Authorities/00_CORE/RUNTIME_BLOB_COMMIT_ADAPTER.js` — the single Runtime handler and contextual segment calls.
- `Authorities/00_CORE/CORE_ENTRY.js` **1.9.170** — Runtime startup/reset integration and `window.XANADU_RUNTIME_PERSISTENCE` inspection bridge.
- Runtime Node regression tests and Chromium IndexedDB integration test cover the shared-file shape, segment isolation, contextual routing, inventory-delta capture, malformed-event rejection, and explicit exact restore.
- GitHub Actions workflow run **162** passed Runtime source syntax, five Runtime Node tests, Runtime IndexedDB integration (including exact restore), and the Gameplay, Hostile, World, and Battle suites.

### Interact UI/UX implementation reference

- `Authorities/08_INTERFACE/INTERACT_UIUX_STATE_BLOB_RECEPTACLE.js` **0.2.0** — immutable, content-addressed Interact UI/UX blobs, SHA-256 integrity, IndexedDB storage, distinct event references, and exact restore support.
- `Authorities/08_INTERFACE/INTERACT_UIUX_BLOB_COMMIT_ADAPTER.js` — captures Interface presentation state with context read from every registered persistence-model reader; stores UI state and owner-context references, not duplicate owner payloads.
- `Authorities/08_INTERFACE/INTERFACE_AUTHORITY.js` **1.27.10** — exposes validated presentation snapshot/restore and persistence subscriptions; also positions the non-interactive TEST SANDBOX identifier below the top safe area at the upper-right, clear of the Press Turn / Eye display area. Its retained allowlist covers active panel/tab, discipline disclosure, Event Log minimized state, menu/map selection, help topic, minimap opacity, inventory category/sort, merchant category, and Gameplay message presentation speed. Transient searches, hover/drag, prompts, and open Service Panel state are excluded; the Service Panel remains hidden by default. The separate Log Book is a presentation view over Runtime, UI/UX, Gameplay, and World owner data; it does not own a duplicate event store.
- `Authorities/00_CORE/CORE_ENTRY.js` **1.9.170** — reads Gameplay, World, Hostile, Runtime, and Battle context and exposes `window.XANADU_INTERACT_UIUX_PERSISTENCE`; additional model readers and commit sources can be registered for future models.
- UI presentation changes and owner-model commits trigger captures. Explicit exact restore requires the saved owner context to match; transition restore can rebind the saved presentation to current context and writes a new record. Automatic reload restoration is not enabled.
- Node regression tests and Chromium IndexedDB integration tests are registered in the shared persistence workflow. GitHub Actions run **197** passed all source syntax checks, all six model Node suites, and all six Chromium IndexedDB integration tests, including Interact UI/UX exact restore. Live visual/transition verification remains outstanding.

### Log Book implementation reference

- `Authorities/08_INTERFACE/INTERFACE_AUTHORITY.js` **1.27.10** — separate Log Book glyph/window with Runtime, UI/UX, Battle, Map, World, and Diagnostics top-level tabs. Runtime contains Talk and Inspect; Battle contains Battle, Party, and Notifications. The views read their owning model data and do not create a second event store. World object references render as gold clickable labels; Gameplay message-presentation speed remains a UI/UX presentation setting.
- `Authorities/01_WORLD/WORLD_AUTHORITY.js` **1.16.1** / `WORLD_INSTANCE.js` **1.7.23** — stable observation-target reference lookup and presentation-only highlight API. Runtime entries receive structured `worldReferences` from CORE; Interface resolves and displays them as clickable labels.
- `Authorities/00_CORE/CORE_ENTRY.js` **1.9.170** — injects the Runtime segments and World persistence state into Interface and refreshes those views on owner commits. UI/UX Refresh UI rereads live Gameplay, World, and Runtime state and rerenders without reload, reset, or snapshot restore.
- Gameplay message speed changes only the cosmetic message reveal animation and is retained in the Interact UI/UX presentation snapshot.
- GitHub Actions workflow runs **247**, **248**, and **250** passed all model Node suites, all six IndexedDB browser suites, and the new Chromium Log Book integration test. Run 248 verified Runtime-to-Log Book subscription reconnection after session reset. Run 250 verified opening, all four tabs, three Runtime subtabs, gold World links in Runtime and World views, Gameplay speed persistence, and UI/UX history rendering. Run 252 additionally verified Refresh UI rereads the latest Runtime segment while preserving Gameplay session state and the current page without reload. Full live-game visual/transition verification remains outstanding.

### Diagnostics / log access (non-owning)

- The **Diagnostics** Log Book tab is an interface/debug view, not a seventh persistence model and not a new persistence owner.
- **Capture FPS** measures rendered frame rate for the live interface session; the measurement is transient and is not persisted as model state.
- **Download Logs (.ZIP)** reads and exports the existing Gameplay Event Log, all three Runtime segments, and Interact UI/UX history. It packages copies for download and does not create another persistent log stream. World and gameplay state are not exported as mutable state snapshots.
- **Refresh Logs** re-reads the current owning authorities and persisted Runtime/UI/UX histories, then rebuilds the interface's cached log views. It preserves persisted history and live Gameplay/World/service state; it is not a history deletion, model reset, or service restart.
- The existing ownership boundaries remain unchanged: Gameplay Event Log is Gameplay-owned; Runtime history is one file/handler with three segments; UI/UX history is Interact UI/UX-owned. The Log Book and Diagnostics only present, export, or refresh those existing sources.

### Remaining work

- **Logs applet/access interface:** The persistence Logs applet described in the dossier is not implemented. The existing event-log UI is not a substitute for token browsing, payload inspection, or validated recall.
- **Retention and garbage collection:** No automatic retention pruning or blob deletion is implemented. The retention policy remains undecided; do not delete historical records or blobs until the policy and reference-safety rules are explicitly approved.
- **Interact UI/UX follow-through:** The first-pass cross-model reader, UI record store, owner-context checks, and explicit transition rebind are implemented. Full interface-element inventory, additional transition-specific restore hooks, live visual/gameplay transition verification, and formal Temperance/Permanence policy definitions remain outstanding.
- **Measured performance verification:** Allocation, garbage-collection, and frame-time benchmarks remain outstanding. No performance improvement is claimed without measurements.

## Specification and scope

- Concrete method names and signatures must be taken from the owning Authority implementation and verified there; this catalog does not invent APIs.
- Preserve immutable blob identity, distinct event/checkpoint occurrences, owner validation, and all references required for exact restoration.
- This catalog is an ownership/status index. It does not authorize gameplay behavior changes, splitting Gameplay, moving state between owners, automatic reload restoration, retention deletion, or unrequested UI expansion.
- The architecture and detailed implementation record are maintained in `STATE_PERSISTENCE_BLOB_RECEPTACLE_DOSSIER.md`.
