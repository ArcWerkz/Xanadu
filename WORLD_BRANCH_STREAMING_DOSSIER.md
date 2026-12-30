# World Branch Streaming Architecture Dossier

**Status:** Partially implemented — runtime source-sandbox selection is implemented; cross-world data streaming remains proposed.  
**Authority:** The implemented entry-page behavior is documented as current runtime behavior. The separate world-data streaming design remains exploratory and does not authorize its implementation.  
**Scope:** Distinguishes selecting an entire Xanadu runtime from a Git branch from the future capability of streaming independent world-area data during gameplay.  
**Current capability:** The browser entry page reads the generated root `source-index.json`, presents the branch names recorded there, and loads the complete runtime entry module from the branch's immutable 40-character commit SHA. The index also records the independently pinned map-source commit, XMAP archive inventory, and valid legacy BMP filename inventory. The browser does not call the GitHub Branches, Commits, or Contents REST endpoints. A successful selection remains pinned to its selected runtime and map-source revisions for that load.

**Future proposal:** Treat each major-area branch as a content sandbox and stream declarative world data from it when a transition marker requests it, while keeping shared executable authorities on a stable runtime branch.

## 1. Intent

Xanadu may grow as a network of major areas, each developed independently. A map transition marker in one area can lead to a map and arrival point belonging to another area, even when that destination is maintained on a separate Git branch.

The desired experience is:

1. The player activates a transition marker.
2. The marker identifies a destination world, map, and arrival marker.
3. The running WebGL client resolves the destination world's published source revision.
4. The browser retrieves only the required world data and assets.
5. The runtime validates and loads the destination.
6. The player arrives at the designated point.
7. The source world's instance state is retained or saved so it can be restored later.

The design goal is to avoid requiring a separate executable or a manually installed full-world package for every major area.

## 2. Important distinction: Git branch versus runtime world

A Git branch is a development and version-control boundary. It is not itself a runtime world format, a stable content API, or a streaming protocol.

The recommended relationship is:

- **Git branch:** authoring sandbox for a major area.
- **World manifest:** machine-readable declaration of the world's identity, revision, maps, dependencies, and entry points.
- **World data files:** browser-readable definitions and resources retrieved on demand.
- **World Registry:** maps stable World IDs to approved revisions and source locations.
- **World Streaming Authority:** retrieves, validates, and hands loaded data to existing runtime authorities.
- **World Instance:** the live or saved state of a particular visit to a world.

The game should request a stable World ID, not treat a branch name as permanent identity. Branch names can change or disappear; World IDs should not.

## 3. Example repository arrangement

One repository may contain the shared executable and multiple world branches:

| Branch | Logical World ID | Purpose |
|---|---|---|
| `main` | `XANADU_CORE` | Stable browser game, shared authorities, transition/streaming infrastructure |
| `world/main` | `MAINLAND` | Starting region |
| `world/ruins` | `RUINS` | Ruins major area |
| `world/wastes` | `WASTES` | Wastes major area |
| `world/corporate` | `CORPORATE` | Corporate territory |

These names are examples, not established branch names or a required repository migration.

Each world branch should expose a predictable root, for example:

```text
Worlds/
  manifest.json
  Maps/
  Objects/
  Encounters/
  Quests/
  Data/
  Assets/
```

The exact folder layout must be reconciled with Xanadu's existing map, object, quest, and asset formats before implementation. Do not duplicate shared authorities into every world branch unless a future design explicitly requires versioned world-specific behavior.

## 4. Transition marker contract

A transition marker should store logical destination information:

| Field | Purpose |
|---|---|
| `transitionId` | Unique identity of this exit/connection |
| `destinationWorldId` | Stable logical World ID, e.g. `RUINS` |
| `destinationMapId` | Map to load within that world |
| `arrivalMarkerId` | Exact destination arrival point |
| `travelMode` | Optional transition behavior, if the game later needs it |
| `requiredFlags` | Optional progression/eligibility conditions |
| `fallback` | Optional safe fallback if the destination cannot load |

The marker should not own Git credentials, raw URLs, branch parsing, download logic, or package validation. It submits a destination request to the transition authority.

The World Registry resolves the stable World ID to a published revision and source manifest. This separation permits a destination to move from one development branch to another without editing every map marker that points to it.

## 5. Resolving a branch safely

### Implemented published source-index path

The root `source-index.json` is the browser-facing source of truth for branch selection. Each branch record contains its exact branch name (as the object key), immutable runtime commit SHA, map-source branch, immutable map-source commit SHA, MAPS-directory availability, and complete XMAP archive filename inventory.

The entry page fetches this same-origin static JSON file, populates the selector from its branch keys, and resolves the selected runtime directly from the recorded 40-character commit. It passes the recorded map-source commit and XMAP inventory to CORE. The browser does not call the GitHub Branches API, Commits API, or Contents API. No credentials are exposed to the browser.

The generated index is maintained by `.github/workflows/update-source-index.yml`. The Performance branch's recorded runtime commit is the code revision immediately before the metadata-only source-index refresh commit; this avoids a self-referential SHA while keeping the runtime import immutable. The workflow uses the repository-scoped GitHub Actions token server-side to enumerate branch refs and recursive Git trees, rejects truncated tree results, and commits the refreshed index only when its contents change. It runs on pushes to `Performance/garbage-collection` and can also be manually dispatched against that branch. Since GitHub's built-in token does not trigger another workflow run when it pushes the generated file, the workflow does not create a commit loop.

The Performance runtime continues to pair with `Designer/map-suite` as its map source. Both runtime and map files are fetched by immutable commit, so a branch moving between requests cannot mix revisions. A branch with no MAPS directory is represented explicitly as unavailable; it remains visible in the selector but is rejected before runtime import with a clear status message. After map-source branches change, manually dispatch the workflow against the existing Performance branch to refresh the index; no additional branch is created.

### General revision rule

Resolve a configured branch to a specific Git commit SHA before retrieving files. Use that SHA for every file request in the load operation. This avoids combining a map from one revision with objects or encounter definitions from another revision if a branch advances during loading.

For public repository data, raw-content URLs use the commit SHA in the revision position, for example:

```text
https://raw.githubusercontent.com/OWNER/REPOSITORY/COMMIT_SHA/path/to/file
```

A branch name remains a development selector; the commit SHA is the reproducible content revision.
## 6. What can be streamed directly

Direct branch streaming is most suitable for browser-readable source data:

- JSON manifests and configuration.
- Map layouts and tile/room definitions.
- Object placement and marker definitions.
- Encounter and quest tables.
- Text, dialogue, and localization.
- Images, audio, and other ordinary static files, subject to size and browser support.
- JavaScript modules only where the runtime deliberately supports dynamic module loading and trusts the source.

A raw Git file is not automatically an instantiated game object. If Xanadu's map objects are represented by existing JavaScript factories, templates, or registered object definitions, the streamed data should reference those stable runtime definitions. It should not expect arbitrary downloaded JSON to create new executable behavior by itself.

Dynamic executable code from a world branch is a substantially higher-risk capability than loading data. It should be excluded from the initial design. Keep shared code and authority logic in the stable executable; let world branches provide declarative data consumed by those authorities.

Large or engine-specific binary content may need a different delivery mechanism later. This dossier does not assume every possible asset can be loaded as raw text.

## 7. Runtime transition sequence

1. **Request:** Transition marker submits World ID, Map ID, and Arrival Marker ID.
2. **Validate request:** Confirm the destination is known and the player is eligible to use the transition.
3. **Resolve revision:** World Registry selects an approved commit SHA for that World ID.
4. **Check existing instance:** If the destination instance is already loaded or retained, determine whether it can be resumed without fetching all content again.
5. **Fetch manifest:** Retrieve the destination manifest from the pinned revision.
6. **Validate manifest:** Check schema version, world identity, compatible runtime/data version, required map, arrival marker, and declared dependencies.
7. **Fetch dependencies:** Request only the files required for the destination map and its active systems. Parallelize independent requests where appropriate.
8. **Prepare destination:** Build the destination map and required runtime objects without discarding the source world yet.
9. **Commit transition:** Once destination preparation succeeds, persist source instance state, activate the destination, and place the player at the arrival marker.
10. **Release source resources:** Unload source-only objects and release memory while retaining the state needed to resume that world.
11. **Failure path:** If retrieval or validation fails, do not strand the player or destroy the source instance. Keep the player in the source world and present a recoverable transition failure.

The exact point at which the source world is suspended, saved, or unloaded must be decided against Xanadu's existing world and gameplay-state lifecycle.

## 8. Persistence and world-instance identity

A world package and a world instance are different things.

- **World ID:** permanent logical identity, such as `RUINS`.
- **World revision:** immutable source commit or published content revision.
- **World Instance ID:** identity of the player's particular generated/visited instance.
- **Instance state:** mutable runtime progress, opened containers, defeated encounters, changed objects, local quest state, and other persistent changes.

When a player leaves and returns, the intended behavior should normally be to restore the same World Instance ID and its saved state, rather than regenerate the area solely because the files were streamed again.

A world update also needs an explicit compatibility policy. Loading a newer world revision into an old saved instance may require migration, a reset, or refusal. Never silently assume arbitrary revision changes are safe for existing instance state.

## 9. Pros, cons, and weighted assessment

Scores use a 1–5 scale: 5 is most favorable. For risk/complexity rows, 5 means the risk or burden is low. Weights total 100. Weighted score is `score × weight`; normalized total is out of 5.

| Criterion | Weight | Direct branch streaming score | Assessment |
|---|---:|---:|---|
| Independent world development | 15 | 5 | Each major area can evolve in its own branch and be reviewed independently. |
| No separate full-world installation | 12 | 5 | The browser can request only the files needed for a destination. |
| Transition-driven loading | 12 | 5 | A marker can resolve a World ID, map, and arrival point on demand. |
| Reproducibility / version pinning | 12 | 4 | Strong when every load pins one commit SHA; weak if clients follow a moving branch. |
| Runtime simplicity | 10 | 3 | Requires registry, resolver, manifest validation, asynchronous loading, and failure handling. |
| Network availability / latency | 10 | 2 | Transition depends on network access and GitHub availability; large or numerous requests can be slow. |
| Hosting limits / service suitability | 8 | 2 | GitHub is source hosting, not a dedicated high-volume game-content CDN or streaming API. |
| Security / trust boundary | 8 | 3 | Declarative public data is manageable; executing branch-supplied code is not recommended. |
| Persistence / revision compatibility | 7 | 3 | Requires world-instance save data and an explicit content-update/migration policy. |
| Operational cost | 6 | 5 | Public GitHub hosting can be inexpensive for a prototype, subject to service terms and usage limits. |
| **Total** | **100** | **3.83 / 5** | **Promising for a prototype and modest public data; not yet proven as production content delivery.** |

### Advantages

- Each major area can be developed, tested, and reviewed independently.
- A single stable WebGL executable can connect many independently authored worlds.
- No need to clone or download an entire world before entering it.
- Transition markers become data-driven links between world spaces.
- Pinning commit SHAs makes a world load reproducible.
- World authors can publish changes without changing the stable executable, provided the data schema remains compatible.

### Disadvantages and risks

- A branch is mutable; without commit pinning, one transition can retrieve inconsistent revisions.
- GitHub availability, raw-content behavior, rate limits, and CORS must be tested from the actual hosted WebGL origin.
- Many small requests can create latency and request overhead.
- Browser HTTP caching may occur even when the game does not implement its own persistent cache. Avoiding an application-managed cache does not mean the browser or network has no cache.
- GitHub is not designed as a dedicated game CDN. Usage, bandwidth, rate limits, and acceptable-use constraints must be checked before relying on it at scale.
- Private repositories require authentication. Embedding a personal access token or other GitHub secret in a browser client is unsafe.
- World data must remain compatible with the stable executable's schemas and registered runtime object types.
- Arbitrary scripts from a world branch would let content authors change executable behavior and expand the security and debugging surface.
- A world that has changed since a player's last visit may not match that player's saved instance state.

## 10. Alternatives and comparison

| Delivery model | Strength | Weakness | Current fit |
|---|---|---|---|
| Direct raw files from a pinned Git commit | Simplest way to prove branch-backed world loading; retrieves individual files | GitHub is not a dedicated CDN; request overhead and service limits | **Best prototype path** |
| GitHub API branch/commit resolution + raw files | Separates branch selection from immutable content retrieval | API rate limits and an extra resolution step | **Good registry resolution path** |
| Exported static world packages on a CDN/object host | Better control, caching, throughput, and production delivery | Requires publishing/export pipeline and hosted artifacts | **Likely production evolution** |
| Full local installation | Reliable offline access after installation | Requires downloading/storing the world before play | Not the requested model |
| Dynamic executable modules from each branch | Maximum per-world code independence | Security, compatibility, debugging, and versioning risk | **Do not use initially** |

## 11. Recommended boundaries

- Stable game branch owns the executable, shared authorities, World Registry, transition logic, manifest schema, and data validation.
- World branches own their maps, placement data, local configuration, and declarative content.
- Transition markers identify logical destinations; they do not contain Git transport details.
- World Registry maps World IDs to approved source revisions.
- Every load pins one immutable commit SHA.
- World Streaming Authority retrieves and validates data but does not become gameplay authority.
- Existing gameplay authorities continue to own gameplay decisions and effects.
- World-specific data references registered object/system types; it does not silently introduce new executable authority code.
- World Instance persistence is separate from the streamed source files.
- No secrets are embedded in the WebGL client.

## 12. Prototype plan for a future implementation pass

Do not implement the entire world network at once. Prove the transport and transition contract with one small destination.

1. Choose one existing test map and place its declarative data in a dedicated test world branch.
2. Add a minimal manifest with World ID, schema version, map ID, and arrival marker IDs.
3. Add a development-only registry entry mapping the test World ID to a branch and repository.
4. Resolve the branch to a commit SHA.
5. Fetch the manifest and map data from the pinned raw-content URL in the hosted WebGL browser.
6. Validate and load the map through existing map/world authorities.
7. Connect one transition marker from a source map to the test world.
8. Test missing files, network interruption, invalid schema, incompatible version, and a branch advancing during a transition.
9. Test browser caching and repeat visits, including whether a deliberate cache policy is needed.
10. Only after the proof works, decide whether world instance persistence and remote binary assets need additional systems.

Record actual browser-origin CORS behavior, request counts, payload sizes, cold-load time, warm-load time, and GitHub response behavior. Do not claim feasibility at production scale based only on a successful single-file fetch.

## 13. Decisions still open

- Whether worlds live as branches in the existing Xanadu repository or in separate repositories.
- Whether the World Registry is compiled into the game, fetched from a stable location, or both.
- Whether development builds follow a branch head while release builds pin approved commit SHAs.
- The canonical manifest schema and data compatibility policy.
- Which current map/object formats are already declarative and which depend on executable code.
- Whether images/audio are fetched directly from GitHub or served elsewhere.
- How much world state remains resident, is serialized, or is regenerated when leaving an area.
- Whether a world revision update can migrate an existing instance.
- What fallback should occur if the destination is unavailable.
- Whether GitHub's public hosting characteristics and usage constraints are acceptable for the intended player population.

## 14. Current conclusion

**Recommended direction to revisit:** prototype direct browser retrieval of declarative world data from a dedicated world branch, pinned to a commit SHA, with a stable World Registry and transition marker contract.

This supports the desired model: each major area is independently developed as a sandbox, and a transition marker streams the destination's data into the same running WebGL game.

It does not require a separate full-world download package. It does require network retrieval, manifest/version discipline, and runtime loading logic. Browser or operating-system caching may still occur. GitHub should be treated as a convenient source for the prototype, not assumed to be the final high-scale content-delivery service.

**Implementation status:** Not implemented. This dossier is a design proposal for future review.


## 15. Implemented runtime source-sandbox selection

The repository now has a working entry-page mechanism for selecting which complete Xanadu source branch supplies the runtime.

### Entry and selection behavior

- On `Performance/garbage-collection`, the published root `index.html` entry shell presents a branch selector before runtime initialization.
- The branch list is populated from the generated same-origin `source-index.json`; the browser does not call GitHub's Branches or Commits APIs. The manifest currently contains all seven verified branch names.
- The selected branch is resolved through its manifest record to an immutable 40-character runtime commit SHA. The runtime entry module is imported from jsDelivr using that SHA, so relative ES module imports remain within the selected revision.
- The manifest record also supplies the map-source branch, immutable map-source commit, MAPS-directory availability, and XMAP archive filename inventory. CORE receives these as `mapSource`, `mapSourceCommit`, and `xmapArchives` query parameters alongside `xanaduRef`.
- After the selected entry module imports successfully, the entry shell sets the in-memory `window.XANADU_BOOT.state.branchSelected` flag and hides the selector. This branch's entry shell does not persist the selection in `sessionStorage` or automatically resume a prior branch on reload.
- If the source index cannot be loaded or validated, LOAD remains disabled and the status reports the error. A branch with no MAPS directory is shown in the list but rejected before runtime import. If branch validation or module loading fails, the selector remains visible and controls are restored for retry.
- The `main` branch's entry shell was not modified by this repair pass; these source-index behaviors describe the Performance branch implementation.

### Isolation boundary

Selecting a branch selects a complete source revision for that browser runtime. It does not merge code or data into another branch, write to the selected branch, or alter another player's independently loaded browser session. A player choosing one branch does not change the branch selected by another player.

This establishes a practical basis for branch-backed development sandboxes and separate game-mode/runtime builds. It is not, by itself, a hosted multiplayer server, a server-side virtual machine, a concurrent multi-tenant authority service, or an access-control boundary. Each browser tab runs its own client runtime and its own selected source revision.

### Important distinction from world streaming

The implemented selector switches the source revision for the entire runtime at entry/reload. It does not yet load a second branch's maps or assets into an already-running runtime when a transition marker is activated. It does not implement a World Registry, world manifests, cross-branch destination resolution, remote world-instance migration, or per-world persistence. Sections 1–14 remain a proposal for that separate capability and must be reconciled with the current map/world architecture before implementation.

### Verified implementation location

- `index.html` on `Performance/garbage-collection`: source-index branch selection, immutable runtime import, map-source commit/inventory handoff, and recoverable failure behavior.
- `source-index.json` and `.github/workflows/update-source-index.yml`: generated branch revisions and XMAP inventory.
- `Authorities/00_CORE/CORE_ENTRY.js` on `Performance/garbage-collection`: pinned map-source loading and manifest-driven XMAP registration.
- `CHANGELOG.md` on `Performance/garbage-collection`: implementation and verification history.
- CORE_ENTRY advanced to **1.9.209**; no other gameplay Authority version was changed.

**Implementation status:** Runtime source-sandbox selection — implemented. Cross-branch world-data streaming — not implemented.

## 16. Branches as runtime sandboxes and virtual-server analogues

### 16.1 What a branch represents

A Git branch can be used as a separately maintained runtime sandbox or game-mode build. Selecting a branch chooses the complete source revision from which that browser runtime is loaded.

- Its CORE entry module, authorities, data files, and relative module/assets are loaded from the selected branch's resolved commit.
- The browser executes that selected revision as one coherent build.
- Different browser tabs can select different branches and run different game modes or test environments at the same time.
- A branch can advance independently. A newly started runtime resolves the branch's then-current commit, while an already loaded runtime continues using the commit it imported.
- Selection is read-only source selection. It does not commit changes, merge branches, deploy code, or grant the browser client repository write access.

This is the branch-backed sandbox model: separate source revisions can run independently without changing the shared baseline or another tab's selected runtime.

### 16.2 Why “virtual server” is an analogy, not the current implementation

A branch is not a server process. GitHub stores source revisions; the browser downloads and executes the selected revision locally.

The current arrangement provides client-runtime isolation, not server isolation:

| Capability | Current branch selector |
|---|---|
| Separate source revision per browser tab | Yes |
| Separate game-mode/runtime code and data | Yes |
| Independent branch development and publication | Yes |
| Existing tab remains pinned to its loaded commit | Yes |
| Separate browser-local runtime state | Yes, subject to the browser/runtime's storage design |
| Shared authoritative state between players | No |
| Multiplayer session hosting or synchronization | No |
| Server-side simulation, validation, or authority | No |
| Per-branch server process, VM, container, or deployment | No |
| Authentication, permissions, or tenant isolation | No |

“Virtual server” may describe the experience informally, but it must not imply that Git branches create hosted servers, networked sessions, or security boundaries.

Actual server semantics require separate server-side runtime/deployment and session architecture. Branch selection could identify which revision a server or sandbox should run, but the branch itself does not provide that infrastructure.

### 16.3 Isolation and interaction rules

- A branch selection affects only the browser tab that performs the selection.
- Two tabs may load different branches without changing each other's selected source revision.
- A branch name is a moving reference. At startup it is resolved to a 40-character commit SHA; the runtime imports from that SHA so its relative modules remain on the same revision for that session.
- Moving a branch pointer does not hot-swap code in an already-running tab.
- Switching branches requires another entry-page load/selection and runtime initialization.
- A branch does not inherit uncommitted or local runtime state from another branch.
- Shared state across branches, if later required, must use an explicit shared service or data contract.
- A branch is not an access-control boundary. Secrets must never be embedded in a branch-loaded browser runtime.

### 16.4 Branch selector lifecycle and loading sequence

The selector is part of the root `index.html` entry shell on `Performance/garbage-collection`, outside CORE and the Gearbox/Service Panel. It runs before the selected runtime is imported.

1. **Entry shell:** The `#branch-screen` section presents the `#branch-name` dropdown and `#branch-start` LOAD button.
2. **Load source index:** The entry shell fetches same-origin `source-index.json`. Its exact branch keys populate the dropdown. If the file is missing, invalid, or unavailable, LOAD remains disabled and the status displays the failure; there are no hard-coded branch fallbacks.
3. **User selection:** LOAD calls `window.XANADU_BOOT.start(branchSelect.value)`. The selected branch must exist in the manifest and have an available MAPS directory plus valid immutable runtime and map-source commit SHAs and a valid XMAP inventory.
4. **Pin and import:** The entry shell imports `Authorities/00_CORE/CORE_ENTRY.js` from jsDelivr using the runtime commit SHA. It passes the exact branch as `xanaduRef`, the map-source branch as `mapSource`, the immutable map-source SHA as `mapSourceCommit`, and the XMAP filename list as `xmapArchives`.
5. **Successful startup:** After the selected entry module imports successfully, the entry shell marks its in-memory `window.XANADU_BOOT.state.branchSelected` flag true and hides the selector. This Performance entry shell does not store the branch selection in sessionStorage.
6. **Load failure:** The in-memory selection flag remains false, the selector is shown, and the controls are restored for retry. A branch with no MAPS directory is rejected before the runtime import rather than being silently paired with another branch's maps.

The selected runtime and map source are each pinned to the immutable commit SHA recorded for that load. The selector does not modify branch refs or write repository content.
### 16.5 UI and ownership boundary

- The selector belongs to the root entry shell in `index.html` on `Performance/garbage-collection`.
- It is independent of CORE's Gearbox/Service Panel, gameplay UI, map loading, and in-game navigation.
- Loading a map or proceeding through gameplay does not call the selector or reopen it.
- CORE receives the selected runtime ref, map-source ref, immutable map-source SHA, and XMAP filename inventory. CORE does not own the entry-page dropdown.
- No gameplay Authority version is changed by branch selection; CORE_ENTRY is version **1.9.209** for the map-source and XMAP inventory integration.

### 16.6 Current behavior versus a possible future lifecycle

This Performance entry shell does not persist the selected branch in `sessionStorage`. After successful startup the selector is hidden for the current page load. Reloading the page returns to the selector and loads the current same-origin source index; the user chooses a branch again. A new tab behaves the same way. If the source index is unavailable or invalid, LOAD remains disabled and the status reports the problem. If a selected branch has no MAPS directory, it is rejected before runtime import. If module loading fails, the selector is restored and controls are re-enabled for manual retry.

**Current conclusion:** Git branches are usable as independently selectable Xanadu runtime/game-mode sandboxes. The selection is scoped to the current page load and is not a cross-device account preference or server-side setting. They are virtual-server-like only in the limited source/runtime-selection sense. Hosted servers, multiplayer isolation, cross-branch live switching, and cross-branch world streaming remain separate capabilities and are not provided by the dropdown. The `main` entry shell was not changed by this repair pass and may retain its separate prior behavior.


### 16.7 Explicit map-source trace and forced map selection — CORE_ENTRY 1.9.209

CORE now emits a startup console record identifying the selected runtime branch, map-source branch, immutable map-source commit, exact MAPS directory, base URL, and XMAP archive inventory. After registration it reports the catalogue URL, requested and selected map IDs, selected map type/archive, and the complete registered map list. These values are also retained on the runtime map ledger as source metadata. Map catalogue, XMAP, dungeon-manifest, BMP, and legacy sidecar fetches explicitly bypass the browser HTTP cache (`cache: no-store`) while continuing to use the same immutable map-source commit. There is no fallback to the Performance branch's local MAPS directory.

To force a particular registered map, append `?map=<map-id>` to the published entry-page URL. For `mapsize-test.xmap`, the exact IDs are `dungeon-map-floor-001` through `dungeon-map-floor-007`; floor 004 is the preview floor, and floors 005–007 are battle maps. The map ID is validated against the catalogue and parsed XMAP archive inventory. If no map ID is supplied, the existing random selection behavior remains in effect. This change does not modify branch selection, create branches, or move/copy map files. Browser network and rendered-world verification remain outstanding.


## 16.8 Automatic legacy BMP inventory

The source-index generator now records valid legacy BMP filenames from the selected map-source commit's recursive MAPS tree, alongside XMAP archives. The entry page validates and passes this list to CORE as `legacyBmpMaps`. CORE registers unlisted BMPs through its existing legacy BMP parser and automatic sidecar detection, while preserving explicit catalogue metadata and skipping IDs already registered by the catalogue. This makes valid BMP maps discoverable without manually editing the catalogue for every standalone map. CORE_ENTRY: **1.9.210**.