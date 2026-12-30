## 2026-12-30 — Read authored maps from the live Designer branch

- CORE_ENTRY advanced to **1.9.212** on `Performance/garbage-collection`.
- Kept the existing source-index branch selection, XMAP filename inventory, archive parsing, map ledger registration, archive cache, legacy BMP loading, and Geometry/World construction path.
- Changed the primary raw GitHub MAPS base and jsDelivr fallback from the pinned `mapSourceCommit` to the selected `mapSourceRef`. Performance now fetches current map contents from `Designer/map-suite` instead of an older immutable map snapshot.
- Runtime code remains pinned independently; no map files were copied or modified, and no bridge or alternate loading path was introduced.
- Static source checks confirm both primary and fallback URLs use the selected branch. Live browser/network and rendered-world verification remain outstanding.

## 2026-12-30 — Make selected map-source branch authoritative for runtime retrieval

- CORE_ENTRY advanced to **1.9.211** on `Performance/garbage-collection`.
- Runtime map bytes continue to be fetched from the exact immutable commit selected by the launcher's `mapSource` record; the runtime-code branch is not used as a map fallback.
- Removed the legacy `catalogue.json` hard dependency from XMAP startup. The selected branch's source-index XMAP inventory now remains sufficient to fetch, parse, and register XMAP floors even when optional legacy catalogue metadata is unavailable or malformed.
- Kept legacy BMP catalogue metadata where valid and retained source-index BMP discovery for uncatalogued legacy maps.
- Static verification of source routing and archive inventory; live browser fetch and rendered-world verification remain outstanding.

## 2026-12-30 — Make Map Runtime Bridge read Designer files directly

- Updated Authorities/03_GEOMETRY/MAP_RUNTIME_BRIDGE.html to resolve the selected branch to an immutable commit before refreshing the MAPS file list. Map and sidecar reads now use that exact commit.
- Removed the bridge's catalogue.json dependency for direct XMAP/BMP import. XMAP archives are parsed directly; BMP imports auto-detect matching .mapdata, then .objects.json, and remain usable without an optional sidecar.
- Corrected XMAP/BMP extension matching and BMP basename extraction.
- Kept parsing in the canonical Performance Dungeon Builder and preview construction in the existing isolated World Instance. The utility remains read-only and does not alter production map loading.
- Source-level verification only; live browser/API/WebGL testing remains outstanding.

## 2026-12-30 — Register unlisted legacy BMP maps from the pinned MAPS inventory

- CORE_ENTRY advanced to **1.9.210** on `Performance/garbage-collection`.
- The generated source index now inventories valid legacy BMP filenames as well as XMAP archives from the pinned map-source branch's recursive Git tree.
- The entry page validates and passes the legacy BMP inventory to CORE. CORE merges unlisted BMP files into the normal map ledger as standalone legacy maps with automatic `.mapdata` / `.objects.json` sidecar detection; existing catalogue entries and their explicit dungeon metadata take precedence.
- No map assets were copied, moved, or modified. No Designer branch or other runtime branch was changed.
- Updated CORE, MAPS, and World Branch Streaming documentation. Static source checks and inventory reconciliation are pending; browser network and rendered-world verification remain outstanding.

## 2026-12-30 — Make runtime MAPS source explicit and force-selectable

- CORE_ENTRY advanced to **1.9.209** on `Performance/garbage-collection`.
- Added startup and map-selection diagnostics identifying the runtime branch, Designer map-source branch, immutable map-source commit, exact `Authorities/03_GEOMETRY/MAPS/` directory, catalogue URL, archive inventory, requested/selected map ID, map type, and selected XMAP URL.
- Added map-source metadata to the runtime map ledger (`sourceBranch`, `sourceCommit`, `sourceDirectory`).
- Map catalogue, XMAP archive, dungeon manifest, BMP, and legacy sidecar fetches now use `cache: "no-store"`, forcing explicit requests to the pinned immutable map-source URL. No branch-local fallback or map copying was introduced.
- Existing `?map=<map-id>` startup selection is documented and validated against the registered map inventory. `mapsize-test.xmap` floor IDs are `dungeon-map-floor-001` through `dungeon-map-floor-007` (004 preview; 005–007 battle maps).
- Updated CORE and World Branch Streaming dossiers. Static source verification only; browser network and rendered-world verification remain outstanding.

## 2026-12-30 — Remove browser GitHub REST API dependencies from source loading

- Root `index.html` now loads the generated `source-index.json` instead of calling the GitHub Branches and Commits APIs. The selector is populated from exact branch keys and runtime modules remain pinned to the recorded immutable commit SHA.
- Added `source-index.json` with the seven verified branches, each branch's runtime commit, map-source branch and commit, MAPS availability, and XMAP archive inventory. The Performance runtime continues to use `Designer/map-suite`.
- Added `.github/workflows/update-source-index.yml` to refresh the index from repository branch refs and recursive Git trees using the Actions token server-side. Truncated trees fail the workflow; no credentials are sent to the browser.
- CORE_ENTRY advanced to **1.9.208**. XMAP discovery now consumes the source-index inventory and fetches archives from the immutable map-source commit, with an immutable jsDelivr fallback. The GitHub Contents API directory request and fallback were removed. Existing XMAP parsing, validation, identity/collision checks, registration, and legacy BMP/sidecar loading remain in place.
- Updated CORE and World Branch Streaming documentation. The source-index generation workflow and automated JavaScript/JSON checks completed successfully; repository CI passed for CORE_ENTRY. Live published-page/browser verification remains pending.

## 2026-12-30 — Complete Designer map-source propagation into Performance

- CORE_ENTRY advanced to **1.9.206**. Performance map discovery now fails on an unavailable or invalid Designer MAPS directory response instead of continuing with a partial legacy-only inventory. A Contents API listing at its 1,000-entry limit is rejected rather than accepted as complete.
- CORE retains parsed XMAP archives in the runtime registry and passes the registered archive plus the configured Designer MAPS base to Geometry Authority for dungeon/floor transitions.
- GEOMETRY_AUTHORITY advanced to **1.6.11**. `loadDungeon` reuses the registered XMAP archive when supplied and resolves legacy dungeon manifests, BMP terrain, and sidecars against the supplied map-source base. Standalone BMP destination loads receive the same base from CORE.
- The Performance runtime remains on `Performance/garbage-collection` and reads both XMAP and catalogue-registered BMP map data from `Designer/map-suite`. Main and Designer runtime code were not changed in this implementation pass.
- Updated CORE, Geometry, and Performance MAPS documentation. Source wiring and file-level references were inspected; browser/gameplay execution was not performed in this pass.

## 2026-12-29 — Repair World Investigator parse failure

- `Authorities/01_WORLD/WORLD_INVESTIGATOR.js`: closed the unterminated single-quoted `panel.innerHTML` string at line 85. The missing terminator caused `SyntaxError: Invalid or unexpected token` during source loading.
- Updated the World dossier. No World Instance or World Authority version changed; browser startup remains to be verified.

## 2026-12-29 — Recover invalid XMAP door overlays without discarding floors

- DUNGEON_BUILDER advanced to **1.7.16**. XMAP parsing now passes decoded tile and edge data into validation and canonicalizes interior north/west door references to their equivalent south/east BMP edge representation.
- Added narrow XMAP-only recovery for invalid door-deception overlays. A malformed overlay is skipped with a structured floor warning while leaving the underlying authored map data unchanged and retaining other valid floor records. Direct mapdata/object-sidecar parsing and XMAP encoding remain strict by default.
- CORE_ENTRY advanced to **1.9.205** and logs recovery warnings with archive and floor identity. Designer-authored archives were not modified.
- Verified the actual Designer `prison-tester1-map.xmap`: all six floors decode; the invalid single-segment False Door is warned and skipped; the valid west-facing Magically Sealed Door is retained. Full module syntax and strict-mode regression checks pass. Browser startup and gameplay remain unverified.

## 2026-12-29 — XMAP reader edge-context compatibility repair

- DUNGEON_BUILDER advanced to **1.7.15**. `parseXmapBuffer` now passes each decoded floor's BMP edge records into `parseMapDataText`, allowing False Door / Booby Trapped Door validation to inspect the actual authored red/green edge run.
- Root cause of the reported lockpickable-door failure: the XMAP path supplied `map.tiles` but omitted `map.edges`; the shared mapdata validator consequently received an empty edge list and could not recognize the valid two-segment door.
- Designer-authored XMAP data was not modified. Strict validation remains in place; no map-format version changed. Static source verification completed; live browser startup and full Designer archive loading remain outstanding.

## 2026-12-29 — Repair map source branch normalization

- CORE_ENTRY advanced to **1.9.204**. Corrected the malformed regular-expression delimiters in `mapSource` normalization that caused `Unexpected token '|'` when CORE_ENTRY loaded with a selected source branch.
- The source branch selector now parses as valid JavaScript and continues to strip leading/trailing slashes before building the map source URL. Runtime cross-branch loading remains to be verified.

## 2026-12-29 — Separate Designer map source from runtime code branch

- CORE_ENTRY advanced to **1.9.202**. Added the independent `mapSource` query parameter so a running game can read the Designer branch's `Authorities/03_GEOMETRY/MAPS/` catalogue, XMAP archives, manifests, BMPs, and sidecars while retaining its current runtime code branch. The default remains the runtime source ref.
- Production loading still uses CORE's internal Dungeon Builder parsers and ordinary map ledger / map-selection / World Instance path. The bridge is not a gameplay dependency and never writes authored map files.
- Added a read-only repository source selector to the Performance Map Runtime Bridge for Designer and Performance MAPS folders, including XMAP/BMP discovery and legacy sidecar import. Local-file import remains available.
- Updated the Designer MAPS README and Performance CORE / MAPS / Bridge dossiers to define authorship, runtime parsing, and developer-tool boundaries.
- Source-level implementation only. Cross-branch GitHub fetch, slash-containing branch raw URLs, CORS, parsing, and live gameplay loading remain unverified. The broader in-game Task / Asset / Art Inspector is not yet implemented; the existing World Investigator remains its object-inspection foundation.

## 2026-12-29 — Add map runtime bridge and in-game World Investigator

- Added `Authorities/03_GEOMETRY/MAP_RUNTIME_BRIDGE.html` on `Performance/garbage-collection`. It imports XMAP through Dungeon Builder's canonical parser, supports legacy BMP plus `.mapdata` / `.objects.json` sidecars, and creates an isolated preview through the existing World Instance renderer.
- Added `Authorities/01_WORLD/WORLD_INVESTIGATOR.js` and installed it from CORE after runtime startup. The visible WORLD DEBUG toggle / F8 opens a two-pane investigator for object metadata plus live Gameplay State and Battle Authority snapshots, plus object-tree, authored-map, and explicit Map-Map event relationships. Active selection intercepts world-canvas pointer and click input and highlights the selected object without invoking gameplay interactions.
- Updated CORE_ENTRY to **1.9.201**, CORE.md, WORLD.md, and added `MAP_RUNTIME_BRIDGE_DOSSIER.md` with integration and verification requirements.
- Source syntax checks pass. Live browser rendering, pointer behavior, and runtime relationship coverage have not yet been tested. No World Authority, World Instance, Dungeon Builder, or map-format version changed.

## 2026-12-29 — Repair Performance map designer syntax baseline

- Fixed the literal backslash-n token between the Falsifier Apply and Clear event-handler registrations in the older Performance branch copy.
- Both inline scripts pass isolated JavaScript syntax compilation. This is a syntax repair only; the file remains an older Designer copy, not a replacement for the current `Designer/map-suite` authoring authority.
- Updated the Performance Designer dossier. No runtime Authority or map-format versions changed. Browser interaction remains unverified.

## 2026-12-29 — Add official Dungeon Map Designer dossier

- Created `Authorities/03_GEOMETRY/DUNGEON_MAP_DESIGNER_DOSSIER.md` as the Designer's maintained implementation record, including current workspace/settings/file-menu contracts, interchange boundaries, implementation history, and an explicit verification ledger.
- Linked the dossier from `GEOMETRY.md`; future Designer implementation passes must update the dossier alongside relevant authority documentation and the repository changelog.

## 2026-12-29 — Repair Dungeon Map Designer Settings panel

- Replaced the transform/visibility-only sidebar state with explicit `aria-hidden` display control and one shared open/close handler used by the Settings button, close button, and Escape key.
- Restored native `details` disclosure behavior in the Settings sidebar so collapsed sections do not render their controls; made the overlay stacking and scroll bounds explicit.
- Preserved all existing settings controls and action routing. Updated `Authorities/03_GEOMETRY/GEOMETRY.md`. No runtime Authority version or map-format version changed.
- Static source checks passed; live browser interaction remains unverified.

## 2026-12-29 — Fix Dungeon Map Designer Settings panel layout
- Moved the existing Map Settings sidebar out of the narrowable map-scroll viewport and made it a workspace overlay sized against the viewport; preserved all existing controls and toggle behavior.
- Updated `Authorities/03_GEOMETRY/GEOMETRY.md`. No runtime Authority version or map-format version changed.

## 2026-12-29 — Add Dungeon Map Designer File menu and BMP interchange

- Added a File dropdown immediately to the left of Toolbox controls: Open Map, Export Map (XMAP/BMP), Share Map, Git-commit, and Import BMP.
- Open Map now accepts one XMAP archive or one BMP with an optional matching `.mapdata` / `.objects.json` sidecar. Mapdata restoration now retains backdrop paint and deceptive-state records.
- BMP export writes the active floor bitmap and its `.mapdata` sidecar. Raw BMP import intentionally ignores sidecars and creates a terrain/edge working base.
- Share Map uses the operating-system Web Share API for XMAP files when supported, with a download fallback.
- Git-commit writes the current XMAP into `Authorities/03_GEOMETRY/MAPS/` on `Performance/garbage-collection`; it prompts for a just-in-time GitHub fine-grained token, confirms the target, and supports both new and existing map files. Tokens are not stored.
- Updated `Authorities/03_GEOMETRY/GEOMETRY.md`. No runtime Authority version or map format version changed.
- Static source checks completed; browser file-picker, share-sheet, and authenticated GitHub commit tests remain outstanding.

## 2026-12-29 — Reorganize Dungeon Map Designer tools and expose Falsifier state in Object Properties

- Reworked the Toolbox into an icon-led, two-column dock with eight independent collapsed tool groups. Each icon exposes the tool name and purpose through hover/focus tooltip text and an accessible label; opening a group reveals its existing controls in a separate panel.
- Preserved existing tool controls, IDs, routing, map data, and authoring behavior.
- Moved the existing Falsifier state selector and Apply/Clear actions into Object Properties. The inspector applies the existing target-type and door-run validation and clears only the selected target's deception record.
- Standard Select mode now clears stale Falsifier targeting before selecting a placement or transition. Chest accessory type and rarity controls remain in Chest Loot.
- The Other Editing Processes inspector group is explanatory only; it does not represent new inspector editing operations.
- Updated `Authorities/03_GEOMETRY/GEOMETRY.md`. No runtime Authority version or map format changed.
- Static source checks only; browser layout and interaction testing remain outstanding.

## 2026-12-29 — Add blocked door and Falsifier segment constraints

- Dungeon Builder advanced to **1.7.13**, World Instance to **1.7.46**, and CORE_ENTRY to **1.9.200**.
- Added Blocked Door to the Falsifier. It requires exactly 1 or 3 consecutive red edge segments and responds to interaction with “The door won't budge.”
- Magically Sealed Door requires exactly 1 or 3 consecutive green edge segments. False Door and Booby Trapped Door require exactly 2 consecutive red or green segments and remain the lockpickable states.
- World Instance prevents blocked doors from being unlocked, opened, dispelled, damaged, demolished, or restored as unlocked/open through persistence.
- Updated Geometry and World dossiers. Static source inspection only; browser/gameplay verification remains outstanding.

## 2026-12-29 — Add Backdrop Paint presentational scenery

- Added a separate Backdrop Paint tool with Village, Mountains, Forest, Ruins, and Junk / Clutter presets. Painting creates presentational anchors without changing underlying floor terrain.
- Added per-painted-tile Height and Depth numeric controls. Height offsets world Y; Depth offsets world Z.
- Persisted records in XANADU_MAPDATA_V1 as `backdrop=x|z|preset|height|depth`; Dungeon Builder advanced to **1.7.12**, validates, and carries them into World Instance **1.7.37**.
- World Instance batches each preset into isolated InstancedMesh scenery, excluded from collision, navigation, interaction, material-target, and placement-obstacle registries.
- Source-level changes only; browser editor interaction, XMAP round-trip, and live 3D placement remain unverified.
\n## 2026-12-29 — Add connection-node snapping and angled Smart Trace walls

- Updated Dungeon Map Designer Smart Trace to resolve nearby pointer positions against the endpoints, quarter points, midpoint, and three-quarter points of existing wall segments, with a 0.18-cell snap radius and grid-intersection fallback.
- Preserved independent wall records. Orthogonal traces retain one-cell subdivision; angled spans now commit as independent XMAP-compatible segment records, with coincident angled duplicates suppressed.
- Documented derived connection nodes and the unchanged wallSegment persistence contract in the Geometry and Maps dossiers.
- Source-level implementation only. Browser interaction, 3D seam cohesion, Map-Map round-trip, and measured performance remain unverified.

## 2026-12-29 — Loaded-skill point-and-click combat targeting

- Interface Authority advanced to **1.27.21** and CORE_ENTRY to **1.9.197**.
- Targeted Player actions now enter a transient target-selection phase before command dispatch. Eligible 3D enemy models show red reticles and accept point-and-click selection; arrow keys cycle targets, Enter/Space confirms, and Escape cancels.
- Multi-target actions display every eligible target and retain their existing full-target-set resolution. The Utility Box Combat Data preview follows the selected enemy.
- CORE forwards explicit single-target spell IDs through the existing combat action pipeline; Battle/Turn validation and Press Turn consumption remain authoritative.
- Source syntax and diff checks passed. Live combat/browser interaction verification remains outstanding because the local page bootstrap loads the remote branch.

## 2026-12-29 — Restore whole-section False Wall demolition (World Instance 1.7.36)

- Replaced the failed aperture/cutout approach with whole-section removal: DEMOLISH removes each complete registered physical wall mesh intersected by the False Wall target.
- Removed door-profile aperture projection, wall cross-section rebuilding, cutout tracking, and cutout rollback. No replacement geometry, door, or frame is spawned.
- Removed meshes are stored by False Wall ID and restored through the existing persistent-state path; placement-obstacle registration is removed and restored with the mesh.
- Source-level verification only; live browser/gameplay geometry and collision verification remain outstanding.

## 2026-12-29 — False Wall split-span resolution (World Instance 1.7.35)
- Replaced exact endpoint matching with tile-registered supporting-line and projected-overlap resolution, allowing unsplit False Wall targets to resolve physical wall meshes split around reserved door openings. Physical spans are indexed in every tile covered by their bounds, not only at their midpoint.
- Projected the centered aperture into each intersecting registered wall span's local horizontal interval; unrelated wall spans remain untouched.
- Preserved transactional rollback and persistent restoration. Gameplay verification remains pending.

## 2026-12-29 — Remove duplicate authored wall spans from False Wall demolition

- World Instance advanced to **1.7.34**.
- Fixed the axis-aligned authored-wall builder's no-door fallback: the span cursor already emitted the complete segment, so the fallback was creating a second identical wall mesh. False Wall demolition could cut one registered mesh while the duplicate remained visible.
- The tile-registered wall resolver and shared door-aperture subtraction from 1.7.33 remain in place.
- Source-level verification only; live browser/gameplay geometry and collision verification remain outstanding.

## 2026-12-29 — Resolve False Wall demolition through tile-registered door aperture

- World Instance advanced to **1.7.33**.
- Physical authored wall segments now register their exact authored endpoints against their midpoint tile. False Wall target segments carry the same tile/endpoint registration, and DEMOLISH resolves the corresponding physical wall directly rather than searching all wall meshes by transformed proxy bounds.
- Door construction and False Wall demolition share the same opening profile. A door record on the target tile edge supplies its clear aperture; otherwise the canonical single-door profile is reused. The operation subtracts only the clear doorway volume—no door panel, jambs, or header are created.
- The cut retains the upper lintel and full wall thickness. Multi-segment preflight, transactional rollback, and persistent restoration remain.
- Source-level checks only; live browser/gameplay geometry and collision verification remain outstanding.

## 2026-12-29 — Correct the shared False Wall spatial solver

- World Instance advanced to 1.7.32.
- False Wall DEMOLISH now resolves target geometry bounds in each registered WALL mesh's local space. Candidate wall identity comes from the material registry, replacing object-name matching and world-axis AABB prefiltering.
- The solver no longer depends on BoxGeometry parameters or authored map coordinates for spatial matching. CORE continues to send the target ID through World Authority; no facing data or map-specific routing was added.
- Existing all-segment preflight, grouped transactional cuts, rollback, 2.0-unit opening, full wall thickness, lintel retention, and cutout restoration remain.
- Source inspection completed. Live browser/gameplay geometry and collision verification remain outstanding.

## 2026-12-29 — Cut 2-unit openings into destructible wall geometry

- World Instance advanced to **1.7.29**. False Wall DEMOLISH now cuts a 2.0-world-unit-high opening from floor level through the wall's full thickness, using the False Wall target's horizontal footprint.
- The wall is no longer removed as a whole: remaining side/top geometry stays intact, including the upper lintel. Multiple cutouts on one wall are retained independently.
- Persistent-state restoration removes the corresponding cutout and rebuilds the original wall geometry when that False Wall is restored.
- Updated the World and Geometry dossiers. Static source/contract checks only; live browser and in-game geometry/collision verification remain outstanding.

## 2026-12-29 — Reconcile Xanadu dossiers through current runtime state

- Updated CORE, World, Geometry, Movement Input, Interface, and Stalker dossiers to reflect the current source contracts and implementation versions.
- Recorded World Instance **1.7.28** exposing the existing `findNearestWalkableTileOutsideView` method required by World Authority initialization. No resolver algorithm or persistence schema changed.
- Recorded the one-step Forward buffer (buffer +1), dedicated `stalkerRoom` Battle Map type, Stalker encounter room eligibility, and current CORE integration.
- Corrected World object-reference documentation: structured Runtime references, gold inline links, and click-to-highlight wiring are implemented and presentation-only.
- Recorded DIAG as an existing top-level Log Book tab. Corrected the required Battle presentation to Party and Notifications only; current Interface Authority **1.27.18** still exposes an extra Battle subtab, retained as an explicit code discrepancy rather than described as complete.
- Updated the World branch-streaming dossier for same-tab `sessionStorage` sandbox resume and corrected its older contradictory lifecycle statements.
- Recorded World Authority's source header **1.16.3** versus exported `AUTHORITY_VERSION` **1.16.2** discrepancy. No code version was changed in this documentation pass.
- Dossier source checks passed. Live browser verification remains outstanding.

## 2026-12-29 — Restore World Instance off-screen tile resolver API

- World Instance **1.7.28** now exposes its existing `findNearestWalkableTileOutsideView(originX, originZ)` implementation through the frozen instance API. World Authority **1.16.3** already validates and delegates this method; the omission caused runtime initialization to fail before startup.
- Updated the World dossier with the API ownership and return contract. No algorithm, encounter, movement, or authority-validation behavior was changed.
- Source-level contract wiring checked; browser startup verification remains outstanding.

## 2026-12-29 — Give Stalkers a dedicated Battle Map room type

- Replaced the ambiguous dark-grey `battleRoomDark` terrain with the dedicated `stalkerRoom` floor type (`#404040`), parallel to standard `battleRoom` and red `bossRoom`. The Designer exposes Stalker Room in the Battle Floor selector, presets, and Free Draw terrain tools.
- Dungeon Builder advanced to **1.7.7** with `stalkerRoom` support across BMP import, mapdata/XMAP validation, Battle Player placement, presets, and Free Draw. Legacy `battleRoomDark` mapdata is normalized on load.
- CORE_ENTRY advanced to **1.9.196** and requires `stalkerRoom` for Stalker encounters while rejecting non-Stalker encounters in that room. Boss Yōma remain restricted to red `bossRoom`; standard encounters use yellow `battleRoom`.
- Updated the Geometry dossier, Stalker dossier, and Dungeon Builder changelog. Source-level wiring checked; live Designer and encounter tests remain outstanding.

## 2026-12-28 — Place Stalker footprints on nearest off-screen walkable tiles

- CORE_ENTRY **1.9.193** now asks World Authority for the nearest walkable, unoccupied floor tile whose complete tile bounds are outside the active camera frustum instead of assuming the tile behind the Player is available.
- World Authority **1.16.3** exposes the tile resolver API. World Instance **1.7.27** creates a persistent invisible 1 × 0.02 × 1 tile resolver volume, snaps the 1 × 1 decal plane from its world-space bounds, and keeps the resolver aligned during decal animation.
- Scaled the paired-footprint SVG artwork to approximate bipedal foot dimensions for a person about 5 ft 11 in (1.80 m) tall while retaining a full-tile decal surface.
- Updated the World dossier. Source-level wiring verified; live in-game visibility and camera-frustum placement still require browser verification.

## 2026-12-28 — Reconcile defeated enemy models and guard death processing

- Yōma Battle Adapter **1.3.5** now reconciles both its active-instance registry and the Yōma Instance Authority's actual scene-instance records against Battle snapshots. Orphaned or defeated encounter models are removed by exact encounter / participant ID, without clearing surviving enemies. The adapter also rebuilds models if it starts during an already-active encounter.
- CORE_ENTRY **1.9.192** prevents round-end damage-over-time cleanup from updating an enemy after the central defeat path has removed that participant. This avoids an exception interrupting the death / reward processing sequence.
- Retained the existing sequential **120 ms per-enemy** death / reward log gap and Turn phase-entry gate. Companion / Enemy processing and battle resolution continue to wait for the queue to drain.
- Updated CORE, Combat, and Combat Flow dossiers. Battle Authority **1.1.5** and Turn Authority **1.3.22** are unchanged. Source-level verification only; live in-game model despawn and pacing remain to be visually tested.

## 2026-12-28 — Harden enemy model despawn reconciliation

- Yōma Battle Adapter advanced to **1.3.2**. It now reconciles every active enemy model against every Battle Authority event snapshot, rather than relying only on participant-updated / participant-removed notifications. Dead or missing participants are immediately despawned; surviving enemy instances are preserved.
- Retained the existing serialized **120 ms per-enemy** death/reward processing gap and Turn phase-entry gate. Model despawn is not delayed by log pacing.
- Updated Combat and Yōma dossiers. No combat damage, reward, turn-order, or persistence behavior changed.
- Source-level verification only; live in-game model despawn and log pacing remain to be visually verified.

## 2026-12-28 — Despawn defeated enemy models and pace death processing

- CORE_ENTRY **1.9.191** now removes defeated hostile participants from Battle Authority after capturing their death/reward data. Enemy consumption uses the same despawn path; consumed party actors retain their existing handling.
- Yōma Battle Adapter **1.3.1** now removes an individual generated combat model when its participant is removed or updated to 0 HP, without clearing surviving enemy models.
- Defeat and reward log transactions process sequentially with a **120 ms gap per enemy**. The existing Turn phase-entry gate holds phase progression while death processing drains; Companion and Enemy actor loops wait before advancing, and battle resolution waits for the queue to finish.
- Gold, XP, keys, and kill counters remain applied once at defeat registration; the queued sequence paces defeat/reward messages and Dog Subsume completion.
- Updated CORE, Combat, Combat Flow, and Yōma dossiers. Battle Authority remains **1.1.5** and Turn Authority remains **1.3.22**; no persistence schema change.
- Source-level verification only; live in-game despawn timing and log pacing remain to be visually verified.

## 2026-12-28 — Update Dosa and Soul Etcher Character Select descriptions

- Updated the in-game Dosa catalogue to match the current Mirror Light/Dark change, Purify cost / cooldown / independent rolls / Bakaneko Coin effect, and Osmose balance-dependent effects.
- Updated Soul Etcher's class-action summaries for Shoot follow-ups, Absorb caster effects, Point's full-Crystal interaction and Organelle Bio Resilience, and Detonate's availability and outcome rolls.
- Reconciled Homunculus Arts and Body Horror summaries with current Crystallize / Process / Prime / Re-Genesis, Split Off, clone growth, and Heart behavior.
- Interface Authority advanced to **1.27.18**. Updated the Interface dossier. Source-level verification only; live in-game visual verification was not performed.

## 2026-12-28 — Attach Stalker footprints to the existing Stalker marker

- Removed the separate `stalkerFootstepsMarker` placement type from XMAP authoring, validation, and CORE registration. The existing `stalkerSpawnMarker` now produces the footprint decal automatically.
- The behavior applies to existing `stalkerSpawnMarker` placements in authored maps; no test map or additional placement is required.
- Corrected footprint chase progression so the decal gradually closes the recorded route gap and reaches the Player on the existing 12th movement step, rather than snapping onto the Player on the second step.
- Updated Stalker dossier, discrepancy register, and regression tests to enforce the single-marker design.
- CORE_ENTRY is now version 1.9.187. DUNGEON_BUILDER is now version 1.7.5.

## 2026-12-28 — Keep Stalker footprint rotation floor-aligned

- Corrected the paired-footprint plane to rotate around the floor's vertical normal for cardinal route alignment. The prior Z-axis rotation tipped the plane away from horizontal when facing east, south, or west.
- Advanced World Instance to **1.7.26** and extended the Chromium World browser integration contract to reject the tilted-plane rotation.
- No World Authority API, CORE movement ownership, encounter threshold, or marker behavior changed.

## 2026-12-28 — Persist the Stalker 12th-step arrival transition

- CORE now advances the existing marker step count to 12 before queuing the final decal animation. The asynchronous encounter callback therefore captures the completed step state, not an armed marker still at step 11.
- If the manifestation cannot start on that callback, later movement continues the decal along the recorded path instead of leaving it permanently one tile behind.
- CORE_ENTRY is now version 1.9.186.

## 2026-12-28 — Tune Stalker Footsteps approach and browser coverage

- Changed the decal's approach from accelerating interpolation to a steady relative creep along the recorded cardinal path: it appears behind the Player on step 1, advances while the Player moves, and reaches the Player on step 12.
- Extended the World browser integration test to decode the SVG in Chromium, verify World Instance decal lifecycle/render-loop wiring, and parse the Footsteps marker from the `test-002` sidecar.
- CORE_ENTRY is now version 1.9.185. The encounter threshold remains the existing Stalker 11-step arm / 12th-step trigger; no separate encounter counter was added.

## 2026-12-28 — Clarify Stalker decal asset ownership

- Documented the footprint SVG as a transient World presentation asset loaded by World Instance, separate from the environment material source-set pipeline.
- Identified `test-002` in the MAPS dossier as the isolated Stalker Footsteps runtime fixture.

## 2026-12-28 — Align Stalker decal facing and browser version checks

- Aligned the footprint pair's rotation to the actual cardinal route segment, including when the Player turns or backtracks.
- Updated the World browser integration test to validate the current World Authority, World Instance, and Interface version families instead of obsolete pinned versions.
- Updated the Stalker dossier with route-aligned footprint orientation.

## 2026-12-28 — Add Stalker map-validation regression coverage

- Added `Authorities/03_GEOMETRY/DUNGEON_BUILDER.test.mjs` to verify the Footsteps marker parses as a centered room marker, is rejected on Safe Room terrain, and is present in the `test-002` fixture.
- Updated the Gameplay browser persistence test to recognize the current CORE 1.9.x version family instead of pinning the old 1.9.175 header; its prior exact-version assertion failed after legitimate CORE version increments.
- The protected workflow definition was not changed; validation was performed directly and the existing workflow was rerun by the browser-test commit.

## 2026-12-28 — Correct Stalker decal orientation and arrival callback

- Corrected the decal's cardinal rotation to rotate around its floor-plane normal, keeping the footprint plane horizontal in all four directions.
- Kept the step-12 encounter pending until the final decal animation completes; repeated step callbacks cannot bypass that animation.
- Moved the Hostile state capture to the completion callback so the transient pending-animation flag is not saved as a durable encounter state.

## 2026-12-28 — Add Stalker Footsteps to XMAP authoring and test map

- Added the Stalker Footsteps tool to Dungeon Map Designer, including its deep-crimson marker color, placement tooltip, and centered room-marker validation.
- Updated DUNGEON_BUILDER to version 1.7.4 and accepted `stalkerFootstepsMarker` in runtime map validation, room terrain checks, and Safe Room exclusion.
- Changed the existing Stalker marker in the isolated `test-002` map fixture to the Footsteps variant so the feature can be exercised in-game without altering a production dungeon floor.
- Refined CORE's approach path to retain the Player's cardinal tile route and interpolate only along those grid segments; no diagonal shortcut is used.
- Updated Geometry and MAPS documentation.

## 2026-12-28 — Implement Stalker Footsteps floor decal

- Added the `stalkerFootstepsMarker` map placement variant and included it in CORE's existing room-conditioned Stalker registry.
- World Instance now loads the paired deep stale-blood-red SVG footprint texture and renders it as a transparent floor-level decal.
- World Authority exposes create/update/remove lifecycle methods for the decal; the decal remains presentation-only and is not persisted as World state.
- CORE starts the decal on the floor tile behind the Player, updates its target only on successful in-room grid movement, and uses the Player's current grid position for its 12-step approach.
- The decal eases over the same 380 ms movement window as the Player and receives no updates while stationary. On the 12th step it reaches the Player's tile; the manifestation begins after the final decal movement completes.
- Added the marker symbol to the XMAP map-selection preview and updated Stalker, World, Geometry, and Rendering dossiers.
- Inspector Eye acquisition and the Bakaneko grooming reveal remain unimplemented. No unrelated movement or turn architecture was changed.

## 2026-12-28 — Create Stalker footprint decal artwork

- Added `Authorities/09_ASSET/STALKER/FOOTPRINT_DECAL.svg`: a transparent, floor-oriented paired bare-footprint decal in dark, worn stale-blood crimson.
- Updated the Stalker dossier with the decal asset, initial placement outside the Player's facing direction, slow movement-follow behavior, and the requirement to stop while the Player is stationary.
- Updated the Asset status dossier and discrepancy register. This pass creates artwork only; runtime placement, movement synchronization, Eye inspection, and Bakaneko reveal remain unimplemented. No Authority versions changed.

## 2026-12-28 — Establish canonical Stalker forms and appearance dossier

- Added `Authorities/07_GAMEPLAY/COMBAT/Stalker.md` as the canonical Stalker dossier, separating the implemented Room Ambush and Mimic Chest marker forms from the specified Footsteps / Bakaneko form.
- Documented existing room-step and post-battle follow-up behavior, map-marker ownership, manifestation routing, Safe Room handling, and Hostile persistence.
- Added folklore-informed Bakaneko appearance guidance: an uncanny but ordinary-looking cat, calm grooming reveal, and no default nekomata forked-tail shorthand. The dossier distinguishes historical folklore from Xanadu's original footprint / grooming presentation.
- Specified deep stale-blood-red footprints, grid-synchronized movement, stationary pause, step-12 arrival, and Inspector Eye reveal on the current endpoint tile. These presentation features are documented only and are not implemented in runtime.
- Linked the dossier from Combat and Combat Flow documentation and recorded the implementation gap in the discrepancy register. Documentation-only pass; no Authority versions changed.

## 2026-12-28 — Prevent Companion and Enemy phases from becoming stranded

- Turn Authority advanced to **1.3.22**. The Companion phase completion callback now resolves against the currently active companion instead of retaining the first companion's ID across the full companion sequence.
- CORE_ENTRY advanced to **1.9.180**. Automatic Companion action errors are isolated so later slots can proceed. Enemy skill failures and Split utility-turn cleanup errors are isolated per enemy; an interrupted Enemy callback completes the phase during recovery rather than leaving the turn state stuck.
- Added the confirmed registry / execution defects and their correction to the discrepancy register.
- Source-level verification only; live in-game combat verification remains outstanding.

## 2026-12-28 — Complete Purify's independent rolls and Coin round-end resolution

- CORE_ENTRY advanced to **1.9.178**. Purify now pre-rolls its Medium instant-kill and Low Yōma-backlash branches independently, applies each successful branch, and records every enemy defeat caused by either effect before flushing rewards.
- Bakaneko Coin now rolls only on a positive enemy damage instance that would leave Player HP below 20% MAX HP. A successful roll protects the Player through the remainder of that Enemy round; the exact 20%-MAX-HP restoration now occurs after all other round-end effects, preventing later round-end damage from bypassing it. Failed and unused Coins still dissolve within their single-round window.
- Skill Ledger advanced to **1.0.48** with the enemy-kill trigger, exact survival trigger, protection window, and restoration timing. Reconciled the Player and Dosa dossiers and discrepancy register.
- Source-level verification only; live in-game combat verification remains outstanding.

## 2026-12-28 — Rebuild Dosa Purify and its Bakaneko Coin byproduct

- Replaced the obsolete Purify MP/Mirror-charge/Low-Chance rules with the current execution chain: all MP + all 5 Light charges, a 3-Player-turn cooldown, Medium Chance (40%) instant kill, and an independent Low Chance (20%) 50%-MAX-HP backlash against living enemy Yōma and Dog.
- A Purify kill now rolls High Chance (75%) for an implied Bakaneko Coin byproduct. It is not an inventory item or manual action. Its single upcoming Enemy-round window rolls Medium Chance (40%) when incoming damage would take Player below 20% MAX HP; a successful reversal prevents defeat through that round and restores HP to exactly 20% MAX HP at round end if lower. Unused Coin dissolves when control returns to Player.
- Implemented the Purify cooldown, automatic Coin lifecycle, enemy-round survival handling, and Yōma/Dog backlash in CORE. Updated the Skill Ledger, canonical Dosa dossier, Dosa path dossier, Player dossier, and discrepancy register. Coin symbolism is documented as transformation and the reciprocal movement of fortune and misfortune.
- Source-level implementation and consistency checks; live in-game combat verification remains outstanding.

## 2026-12-28 — Preserve active Press Turn outlines across status animations

- Interface Authority **1.27.14** now renders active and wounded beige outlines as a separate, masked layer behind each actor-registered diamond glyph. The active participant receives a faint feathered beige outline; Wounded retains its slow beige pulse at 50% HP or less.
- The outline no longer depends on the glyph's CSS filter, so the yellow Ailment pulse and spent / bonus glyph treatments cannot replace or suppress the active outline. Party and Enemy active-actor ownership continues to come from the explicit actorId registration and Turn snapshot.
- Player, Companion, and Enemy active-actor publication paths were audited: Player is active at Player phase entry; CORE sets each Companion and Enemy actor before its scheduled action; Turn publishes each actor change and Interface refreshes the glyph snapshot without replaying phase transitions.
- Updated Interface, Combat, and Combat Flow dossiers. Source-level checks only; live in-game visual verification remains outstanding.

## 2026-12-28 — Reconcile gameplay dossiers and record code discrepancies

- Audited all 39 Markdown dossiers under `Authorities/` on `Performance/garbage-collection` against the current runtime source and gameplay contracts.
- Updated the Player, Combat, Combat Flow, CORE, Dog, Charm Yōma, Yōma, Hunter, Mercenary, Soul Etcher, Dosa, Gameplay State, and Interface dossiers where current rules, probabilities, or implementation status had drifted.
- Reconciled High Chance to **75%** throughout the affected dossiers. Updated Dog Brace to its current 40% reactive Swipe / 75% Great Hunt / 75% reward behavior, retained the current 1-turn duration and 2-turn cooldown, and removed obsolete Light-heal / Dark-Freeze behavior from the Player dossier.
- Corrected Player dossier references for Mercenary Adrenaline (normal cast does not consume ammunition) and Dosa Purify's reciprocal Light/Dark balance delta.
- Corrected Gameplay State documentation: Dog's Form 5 Spellbook Transfer UI and replacement flow are connected; Gameplay State remains the transaction owner.
- Added `CODE_DISCREPANCY_REGISTER.md` with confirmed runtime defects, source/registry mismatches, missing execution routes, and architecture drift. No gameplay code was changed in this documentation pass.
- Confirmed findings include Cursed Pot charging 1,000 rather than 100 Gold; Hound Eat and Fire Shot Burn using hard-coded 65% despite High Chance being 75%; Skill Ledger probability and Purify balance metadata drift; missing Spellbook execution routes; incomplete Old Hag accessory shop stock/pricing; Dog Form 1 / Form 15 abilities not implemented; and missing end-to-end World-object inline links in runtime logs.
- Live in-game playtest and visual verification were not performed.

## 2026-12-28 — Make battle phase indicator non-obstructive

- Interface Authority **1.27.13** removes the dim full-screen background and backdrop blur from the transient battle phase presentation.
- Player / Companion / Enemy phase text, typography, centered positioning, spacing, divider, and round label remain unchanged. The transparent presentation no longer intercepts pointer input.
- Phase timing, transition lifecycle, Turn Authority, and combat behavior are unchanged.
- Updated the Interface dossier to match the implementation.

## 2026-12-28 — Implement actor-registered Press Turn glyph states

- Turn Authority **1.3.21** now stores each Press Turn glyph against a stable Battle participant ID, including spent and bonus glyphs. Consumption, refunds, companion bonus actions, snapshots, validation, and restoration preserve actor identity.
- CORE_ENTRY **1.9.175** updates the active actor as each Companion and Enemy begins its scheduled action; Dog bonus actions register against Dog. Actor-only publications refresh the glyph snapshot without replaying phase-transition presentation; phase-transition identity is phase + round.
- Interface Authority **1.27.12** renders only living, active Battle participants. The active actor receives a faint beige outline; HP at or below 50% receives a slow beige outline pulse; damage-over-time and disabling conditions receive a slow yellow glyph pulse. Ailment color and wounded/active outline can coexist.
- Ailment classification detects active DoT / burn conditions by type or damage-per-turn / per-round metadata, plus disabling conditions: Freeze, Mercenary Freeze/Stasis, Roar Stagger, Soul Etcher Stun, Hidden Potential Stun, Stun, Stagger, Concussed, Sedative, Abilities Sealed, and Subsume Latched/Active. Presentation does not change combat rules.
- Updated Combat, CombatFlow, and Interface dossiers. Added actor-registration regression coverage to the Battle/Turn Node suite. The CI run exposed stale CORE version assertions in the Gameplay and World browser tests; both assertions now match **1.9.174**. The Gameplay browser test also asserts that actor-only publications do not trigger phase transitions. GitHub Actions run **52451973065** passed all Gameplay, Hostile, World, Battle, Runtime, and Interact UI/UX Node model suites, plus all six Chromium IndexedDB integration suites (Gameplay, Hostile, World, Battle, Runtime, Interact UI/UX) and Log Book integration. Live in-game visual verification remains outstanding.

## 2026-12-28 — Repair movement-driven Stalker room triggers

- CORE now evaluates the Stalker room-step trigger on every successful movement step before authored stair / Area Transition routing. The eleventh in-room step still arms the warning; the next successful step can now trigger the Stalker even when it lands on a transition tile or exits the marked room.
- Safe Room encounter suppression now checks the Player's current tile terrain instead of treating every room tile in the same connected room-lookup component as safe. An adjacent ordinary room no longer inherits Safe Room suppression merely because the tiles are connected.
- Preserved the existing 11-step threshold, Stalker selection pool, encounter dispatch, mimic-chest route, and follow-up probability.
- CORE_ENTRY advanced to **1.9.171**. Updated the CORE dossier. Source-level checks only; no live browser or in-game movement test was performed.

## 2026-12-28 — Specify actor-registered Press Turn glyph state

- Defined an explicit participant / actor ID association for every Party and Enemy Press Turn glyph, including spent and bonus icons; glyph ownership must not be inferred from display order or aggregate pool counts.
- Defined active-actor presentation as a faint feathery beige outline.
- Defined Wounded as HP at or below 50% of maximum HP, shown with a slow flashing feathery beige outline; no separate Wounded condition flag is needed.
- Defined Ailment presentation as a slow yellow pulse replacing the normal Party / Enemy glyph color.
- Defined dead or removed participants as having no displayed glyph.
- Kept the treatment presentation-only and preserved existing Press Turn action ownership, phase gating, action-start consumption, and hidden-outside-combat display behavior.
- Documentation / architecture specification only. Runtime code, persistence handling, and regression tests are not yet updated; no Authority versions changed.

## 2026-12-28 — Standardize Battle actor registration and gate phase presentation

- Battle Authority advanced to **1.1.5**. Participants now also receive a unique immutable registrationOrder, preserving stable ordering across dynamic additions and restoration. Registered participants now carry a normalized actor family, control mode, optional slot, active / eligible flags, stable owner ID, and the existing source-authority reference. Player, player-commanded Dog / Hound, automatic Companions, summoned Charm Yōma, hostile Yōma, and Talkers are classified without moving actor stats or behavior ownership.
- Turn Authority advanced to **1.3.20**. Added a transient phase-entry callback gate with hold / release / cancel lifecycle. Phase callbacks, including round-end effects, wait for presentation release. The gate is excluded from persistence snapshots and is cancelled on restore, reset, and shutdown; round-end continuation checks prevent stale progression after restore.
- CORE_ENTRY advanced to **1.9.170**. Press Turn snapshots still publish immediately; routed commands also consult Turn's transient gate so input remains blocked even if the Interface overlay is unavailable. Genuine phase changes now run a transition before phase-opening effects and actor callbacks; ordinary state publications no longer rerun phase-entry effects. Routed command input is blocked during the transition.
- Interface Authority advanced to **1.27.10**. Added a 360 ms phase label presentation for Player, Companion, Enemy, and Round End, with no timed hold under reduced-motion preference. The overlay is transient and does not alter Press Turn glyphs or combat state.
- Battle persistence adapter remains **0.1.0** with no blob schema change. It accepts compatible prior Battle / Turn owner versions **1.1.4 / 1.1.3 and 1.3.19**, normalizes their participant records during validation, and resets phase / round checkpoint tracking after restoration.
- Extended Battle persistence regression tests for actor registration, callback gating, restore cancellation, and compatible legacy owner-version normalization. Updated stale CORE, Interface, and World Instance version assertions in the Gameplay / World browser tests, and aligned the Log Book browser test with its six current tabs.
- GitHub Actions workflow **52448318453** passed all source syntax checks, all model Node regression suites, all six Chromium IndexedDB integration suites, and the Log Book integration test.


## 2026-12-28 — Reconcile Player class gameplay data and Character Select

- Audited the six Player classes against their current class dossiers, Player Class Combat Authority, Skill Pool, Skill Ledger, and CORE execution paths.
- Corrected the Skill Ledger's Mercenary hierarchy to the active Combat Stim and Bullet Arts disciplines, including Shoot / Conditional Grenade, Adrenaline / Sedative, and Craft Bullet / Fire Shot / Ice Shot. Replaced the obsolete Grenade rule with the current two-shot / four-shot conditional elemental grenade behavior.
- Added declarative Skill Ledger rules for Sedative and Bullet Arts actions, and registered active class / Companion actions missing from the shared Skill Pool.
- Removed the duplicate Hunter Poach definition that overwrote its class-ability classification; Poach now retains its canonical Hunter class-ability definition. Corrected Hunter Mark's two-Player-return duration clock.
- Corrected Soul Etcher Point's Skill Ledger cost and minimum-HP condition to match the live 1-HP cost and 2-HP minimum.
- Corrected Body Horror Heart's Skill Ledger conditions and no-Companion behavior to match its once-per-Player-turn runtime action, including Organelle creation when no Companion is present.
- Documented Absorb's immediate caster recovery from the defeated Companion's remaining HP in the Skill Ledger, Soul Etcher dossier, and Character Select. The existing two-turn regeneration and Guard effect remain unchanged.
- Updated Character Select to place Point's full-Crystal interaction under Point rather than presenting it as a separate Discipline ability, and clarified the Heart's once-per-turn behavior.
- Updated all six Player class dossiers to reference Character Select / Interface Authority 1.27.9, Skill Pool 1.3.19, and Skill Ledger 1.0.45. Corrected Dosa's Player Class Combat Authority reference to 1.4.9.
- Updated Skill Pool to **1.3.19**, Skill Ledger to **1.0.45**, and Interface Authority to **1.27.9**.
- Static source and documentation verification only; no live in-game visual or combat test was performed.

## 2026-12-28 — Align Character Select class catalogue with Player dossiers

- Advanced `Authorities/08_INTERFACE/INTERFACE_AUTHORITY.js` to **1.27.7**.
- Reconciled Character Select class and Discipline summaries against the six Player Class dossiers: corrected Hunter's Mark duration and added Shot Correction; populated the Hound companion status section; corrected Mercenary Adrenaline; corrected Gambler's Miser and 12 Chambers outcomes; corrected Soul Etcher Action Commands, crystal costs, and Body Horror lifecycle; and added Re-Genesis.
- Added compact cost / turn-requirement labels beside skill names. Skill summaries remain limited to two visible lines, with the full description available on hover or keyboard focus.
- Preserved parallel Discipline presentation, with Hunter's Hound represented as its companion status panel and Brawler retaining its single Stance Discipline. Existing gameplay registration, costs, effects, and routing were not changed.
- Updated `Authorities/08_INTERFACE/INTERFACE.md`. Source-level edits were checked against the class dossiers; live browser visual verification and automated regression tests remain outstanding.

## 2026-12-28 — Refine Character Select skill previews

- Advanced `Authorities/08_INTERFACE/INTERFACE_AUTHORITY.js` to **1.27.6**.
- Character Select skill descriptions are constrained to two visible lines; hovering or keyboard-focusing a skill exposes its full description through the native tooltip.
- Removed the redundant Discipline explanatory paragraph from each Discipline panel and applied distinct muted game-palette colors to Discipline headers. Parallel Discipline layout remains in place.
- Preserved class selection, skill catalogue data, skill costs/effects, and gameplay routing. This pass is presentation-only; class catalogue content reconciliation against all six class dossiers remains separate.
- Source-level edits verified by exact block replacement. Live browser visual verification and automated regression tests have not yet been run.

## 2026-12-28 — Add modular World actuation throughput

- Added `Authorities/01_WORLD/WORLD_ACTUATION.js` **0.1.0** as a World-local input/actuation support module; it is not a new Authority and does not take ownership of player position or world state.
- Advanced `WORLD_INSTANCE.js` to **1.7.23**. Forward input now uses a continuous held-input stream with exactly one pending step during the current movement animation. Releasing Forward or losing window focus clears the pending step; blocked movement waits for release before another attempt; every dispatched step still uses the existing World movement and validation path.
- Routed quarter-turn input through an independent discrete actuator and made the 180-degree Pop a single discrete command with deterministic half-turn animation direction.
- Preserved World Authority **1.16.1**, its movement API, movement locks, collision ownership, and CORE successful-step processing.
- Added `WORLD_ACTUATION.test.mjs` for one-step buffering, release cancellation, blocked-input throttling, discrete turn/Pop behavior, and movement-lock cancellation. Updated the focused GitHub Actions workflow to run these tests and syntax-check the new module.
- Source-level implementation and regression coverage added; live browser/gameplay movement and performance profiling have not yet been run.

## 2026-12-28 — Reconcile Log Book documentation with Interface Authority 1.27.4

- Updated the current Log Book structure in INTERFACE.md: Runtime, UI/UX, Battle, Map, and World top-level tabs; Talk and Inspect under Runtime; Battle, Party, and Notifications under Battle.
- Clarified that Party and Notifications are presentation filters over the single Runtime_Notification_Party segment, not separate persistence streams.
- Updated CORE.md, WORLD.md, and STATE_PERSISTENCE_BLOB_RECEPTACLE_DOSSIER.md to supersede stale Log Book and World-reference status descriptions.
- No runtime implementation or Authority version was changed in this documentation-only pass. The 1.27.4 browser test remains unrun.

## 2026-12-28 — Split Log Book Gameplay records into Battle and Map

- Advanced `INTERFACE_AUTHORITY.js` to **1.27.3**.
- Replaced the combined Gameplay tab with separate **Battle** and **Map** tabs.
- Battle displays canonical Gameplay log entries classified as `combat`; Map displays all non-combat Gameplay log entries. The source remains the Gameplay Authority's single event log, with no duplicate log store or altered gameplay ownership.
- Preserved the full combined Event Log and the cosmetic message-speed control in both new Log Book sections.
- Extended the Chromium Log Book integration test to verify tab count and strict Battle/Map record separation.

## 2026-12-28 — Reconnect Log Book after Runtime capture replacement

- Advanced `CORE_ENTRY.js` to **1.9.167**.
- Moved Log Book Runtime model subscription wiring into `startRuntimeBlobCapture()` so fresh-session resets reconnect the view to the newly created Runtime persistence handler, rather than leaving the Log Book subscribed to the closed handler.
- Removed the redundant one-time startup-only connection. Updated CORE version references and browser-test expectations.

## 2026-12-28 — Validate World reference visibility

- Advanced `WORLD_AUTHORITY.js` to **1.16.1**.
- World reference lookup now excludes hidden targets from clickable runtime references. World Instance exposes target visibility; Interface renders unavailable references as ordinary text rather than offering a highlight action that cannot succeed.
- Updated World browser-test version expectations and the World, CORE, persistence catalog, and persistence dossier references.

## 2026-12-28 — Expose UI/UX event history to Log Book

- Advanced `INTERACT_UIUX_STATE_BLOB_RECEPTACLE.js` to **0.2.0** with bounded ordered `getEvents(limit)` access for the current session, implemented by IndexedDB and memory adapters.
- Exposed the history through `window.XANADU_INTERACT_UIUX_PERSISTENCE.getEvents(limit)`; the Log Book UI/UX tab now displays the retained event sequence rather than only the latest event.
- Advanced Interface Authority to **1.27.1** and CORE_ENTRY to **1.9.166**. Updated browser source-contract expectations and persistence documentation.
- No persistence payload schema migration or owner-boundary change.

## 2026-12-28 — Implement model-backed Log Book presentation

- Advanced `INTERFACE_AUTHORITY.js` to **1.27.0** with a separate scroll glyph/window and Runtime, UI/UX, Gameplay, and World tabs. Runtime has Talk, Inspect, and Notification/Party subtabs.
- Added owner-data rendering: Runtime segments are injected from the single Runtime persistence file; Gameplay displays the canonical Gameplay Event Log; World displays World-owned field-object/runtime-record sections; UI/UX displays persistence status/latest event.
- Added UI/UX **Refresh UI** live recovery. It rereads current in-memory Gameplay, World, and Runtime authority state and rerenders without page reload, session/run reset, or historical snapshot restore.
- Added cosmetic Gameplay message reveal speed, retained in the Interact UI/UX presentation snapshot; it does not alter combat or turn timing.
- Advanced `WORLD_AUTHORITY.js` to **1.16.0** and `WORLD_INSTANCE.js` to **1.7.22**. CORE injects structured `worldReferences` into Runtime event results; Interface renders resolved World object labels as gold inline links and delegates highlighting to World. World clears the active outline when its target is unregistered.
- Advanced `CORE_ENTRY.js` to **1.9.165** to inject Runtime segment and World model sections and subscribe to their commits.
- Updated `Persistence_Catalog.md`, `Authorities/08_INTERFACE/INTERFACE.md`, `Authorities/01_WORLD/WORLD.md`, `Authorities/00_CORE/CORE.md`, and `STATE_PERSISTENCE_BLOB_RECEPTACLE_DOSSIER.md`.
- Added `Authorities/08_INTERFACE/INTERFACE_LOG_BOOK.browser.test.mjs` and wired it into `.github/workflows/gameplay-blob-model-tests.yml`.
- GitHub Actions runs **247**, **248**, and **250** passed all model Node suites, all six IndexedDB browser suites, and the new Chromium Log Book interaction test. Run 248 verified Runtime subscription reconnection after session reset; run 250 verified Runtime and World field-object links, message-speed persistence, and UI/UX event history. Run **252** additionally verified Refresh UI rereads the latest Runtime segment while preserving Gameplay session state and the current page without reload. Full live-game visual/transition verification remains outstanding; no live-game visual clearance is claimed.

## 2026-12-28 — Add World-owned object reference and highlight bridge

- Advanced `Authorities/01_WORLD/WORLD_AUTHORITY.js` to **1.16.0**.
- Exposed `getObjectReference(id)` for stable-ID lookup and `highlightObject(id)` for presentation-only highlighting through the World Authority.
- Added World Instance lookup/highlight support backed by its observation-target registry. A gold outline identifies the referenced live object; requesting another highlight replaces the previous one.
- No object state, interaction behavior, or persistence data is changed by highlighting.
- Updated `Authorities/01_WORLD/WORLD.md`, `Authorities/08_INTERFACE/INTERFACE.md`, and `STATE_PERSISTENCE_BLOB_RECEPTACLE_DOSSIER.md`.
- This completes only the World-side bridge. Structured Runtime object-reference fields, inline Log Book links, Log Book tabs, and Refresh UI remain unimplemented.

## 2026-12-28 — Reposition test sandbox environment indicator

- Moved the persistent TEST SANDBOX indicator down from the top edge to a safe upper-right offset (`top: max(58px, safe-area inset + 48px)`) so it no longer occupies the Press Turn display's upper-right region.
- The change is limited to the sandbox indicator's CSS position. Press Turn glyphs, Eye of Inspection, and all gameplay/UI behavior remain unchanged.
- Interface Authority advanced to **1.26.119**; reconciled the Interface dossier, Persistence Model dossier (Section 10.16), and Persistence Catalog. No live browser visual verification was performed.

## 2026-12-28 — Implement Interact UI/UX cross-model persistence

- Added `INTERACT_UIUX_STATE_BLOB_RECEPTACLE.js` **0.1.0** and `INTERACT_UIUX_BLOB_COMMIT_ADAPTER.js` as a separate session-scoped immutable persistence model for Interface presentation/context records.
- Updated Interface Authority to **1.26.118** with a validated presentation snapshot, restore API, and persistence subscriptions. The allowlist retains active panel/tab, discipline disclosure, Event Log minimized state, menu/map selection, Help topic, minimap opacity, Inventory category/sort, and Merchant category; transient searches, hover/drag, prompts, targeting, fusion selections, and open Service Panel state are excluded.
- Updated CORE_ENTRY to **1.9.164** with readers for Gameplay, World, Hostile, Runtime, and Battle. The registry supports future model readers and optional subscribable commit sources. UI/UX records model versions/revisions/context summaries and does not duplicate or own underlying model data.
- UI events and owner-model commits trigger capture. Runtime and Hostile persistence handlers publish commit notifications; explicit Runtime exact restore and Hostile restore reconnect the UI/UX subscriptions to the active handlers. Exact restore requires matching owner context; reconciled transition restore reapplies presentation against current context and records the new context. Automatic browser-reload restore remains disabled.
- Added Node regression coverage and a Chromium IndexedDB integration test; extended the shared persistence workflow to syntax-check and run both.
- Updated the Persistence Catalog, persistence dossier (Section 10.15), Interface documentation, and CORE documentation. No gameplay behavior or underlying owner model was changed.
- Verification: GitHub Actions run **197** passed all source syntax checks, all six persistence-model Node suites, and all six Chromium IndexedDB integration tests, including Interact UI/UX exact restore. Live visual/gameplay transition verification remains outstanding.

## 2026-12-28 — Define Interact UI/UX cross-model presentation persistence

- Clarified Interact UI/UX as a cross-model presentation/context persistence category, not merely local toggle or map-selection memory.
- Required it to read all persistence models (including future models) and record UI-element visual status and relevant context according to each element's native owner model(s).
- Defined the read/own boundary: UI/UX may compose presentation from multiple models and retain its own visual/context record plus owner references, but it does not own, overwrite, or duplicate the underlying model data.
- Required Temperance and Permanence to gate UI capture, retention, transition continuity, and restoration; detailed transition/retention policies remain unspecified.
- Updated the Persistence Catalog, persistence dossier, Interface Authority documentation, and CORE documentation. This is a documentation/specification update only; no runtime code or Authority version changed, and implementation remains unverified.

## 2026-12-28 — Add Interact UI/UX persistence category

- Added Interact UI/UX as a persistence category for the visual state of interface elements, including toggles, maps, and other interface selections/presentation state that must remain consistent across transitions.
- Defined its role as a persistence gate for UI/UX state changes, governed by both Temperance and Permanence.
- Clarified that Interact UI/UX preserves or re-establishes the interface representation of state but does not take ownership of underlying Gameplay, World, Hostile, Runtime, or Battle data.
- Marked implementation and transition-level verification as outstanding; this catalog update does not claim a dedicated UI-state persistence path or enforcement implementation.
- Documentation only. No runtime code or Authority version changed.

## 2026-12-28 — Reconcile Persistence Catalog with implemented owner models

- Updated root `Persistence_Catalog.md` to reflect the implemented Gameplay, Hostile, World, Runtime, and Battle persistence models on `Performance/garbage-collection`.
- Corrected Runtime ownership to one session-scoped persistence file and one handler with three contextual segments: `Runtime_Talk`, `Runtime_Inspect`, and `Runtime_Notification_Party`; matching events append only to the corresponding segment.
- Recorded Battle's distinct player-turn-opening checkpoint occurrences and the shared immutable-blob deduplication behavior.
- Replaced stale implementation tracking with verified implementation status, Runtime Authority/file versions, integration/test coverage, and GitHub Actions run 162.
- Clarified that Logs applet access, retention/garbage collection, and measured performance benchmarks remain outstanding; retention policy remains undecided and no automatic pruning/deletion is authorized.
- The detailed architecture and implementation dossier remains `STATE_PERSISTENCE_BLOB_RECEPTACLE_DOSSIER.md`. No gameplay Authority or runtime code changed.

## 2026-12-28 — Implement single-file segmented Runtime persistence

- Added `Authorities/00_CORE/RUNTIME_STATE_BLOB_RECEPTACLE.js` **0.1.0**: one session-scoped Runtime file containing the three segments `Runtime_Talk`, `Runtime_Inspect`, and `Runtime_Notification_Party`.
- Added `Authorities/00_CORE/RUNTIME_BLOB_COMMIT_ADAPTER.js` as the single Runtime handler. It exposes one contextual headless call per segment; a matching event appends only to that segment while preserving the other two logs.
- Wired CORE Talk lifecycle/command/offering events, World/talker/combat Inspect results, Dog Feed/Infuse events, and Gameplay-observed inventory deltas into the corresponding Runtime segment.
- Runtime uses immutable SHA-256 content-addressed blobs, session-scoped revisions/event identities, parent linkage, IndexedDB storage, integrity verification, explicit read/restore access, and isolated capture errors.
- Advanced `Authorities/00_CORE/CORE_ENTRY.js` to **1.9.160** and connected Runtime capture at startup and both explicit fresh-session reset paths. Gameplay remains the global state record; Runtime does not duplicate inventory state.
- Added five Runtime Node regression tests and a Chromium IndexedDB integration test, including explicit exact-restore revision verification. Extended the shared persistence workflow to syntax-check and test Runtime with Gameplay, Hostile, World, and Battle.
- Verification: GitHub Actions run **162** passed. Runtime Node tests (5/5), Runtime IndexedDB integration (including exact restore), and all existing Gameplay/Hostile/World/Battle suites passed.
- Updated the Persistence Model dossier and `Authorities/00_CORE/CORE.md`. Root `Persistence_Catalog.md` remains untouched.

## 2026-12-28 — Clarify single-file Runtime persistence architecture

- Corrected the Persistence Model dossier: Runtime_Talk, Runtime_Inspect, and Runtime_Notification_Party are three separately addressable segments within one Runtime persistence file, not three separate files or persistence models.
- Defined one Runtime handler that contextually invokes the matching segment's headless call. A matching event updates that segment's log entry; unrelated segments are not written for that event.
- Each segment uses the same immutable blob, event-reference, integrity, and restoration pattern as the other persistence streams.
- The initial clarification was followed by implementation in the Runtime persistence pass below.

## 2026-12-28 — Reconcile branch sandbox and persistence dossier status

- Corrected `WORLD_BRANCH_STREAMING_DOSSIER.md` to match the implemented selector lifecycle: the selector appears on every fresh page load/reload, the selected runtime remains pinned to its resolved commit for that runtime's lifetime, and the in-memory `branchSelected` flag hides the selector after successful startup.
- Removed contradictory references to `sessionStorage` branch retention and automatic resume.
- Reconciled `STATE_PERSISTENCE_BLOB_RECEPTACLE_DOSSIER.md`: its introduction now makes clear that the document retains historical proposal notes while Sections 10.10–10.12 record the implemented Gameplay, Hostile, World, and Battle models; Runtime_Talk, Runtime_Inspect, and Runtime_Notification_Party, Logs access, retention/GC, and measured performance benchmarks remain outstanding. Battle Authority **1.1.3**, Turn Authority **1.3.19**, and CORE_ENTRY **1.9.159** are recorded.
- Left the root `Persistence_Catalog.md` unchanged, per the prior scope instruction.
 
## 2026-12-28 — Implement Battle persistence and Player-turn checkpoints

- Added the Battle state blob receptacle and composite Battle/Turn capture adapter on `Performance/garbage-collection`.
- Battle Authority: **1.1.3**; Turn Authority: **1.3.19**; CORE_ENTRY: **1.9.159**.
- Battle captures participant/session state, Participant Log, participant slot metadata, and Turn Authority's phase, round, active actors, action-consumption state, and Press Turn pools.
- Every Player-turn opening is retained as a distinct `player-turn-checkpoint` occurrence. Identical payloads may reuse the same immutable blob while retaining separate checkpoint history entries.
- Exact restoration validates and applies through Battle and Turn owner APIs, then verifies the composite read-back. The original encounter setup is retained so retry still restarts from the authored battle baseline. Automatic reload restoration remains disabled.
- Gambler cylinder spin sequence is now retained in Player participant metadata. Combat narrative is also appended to Battle's Participant Log while preserving the existing Gameplay log feed for UI compatibility.
- Added Battle Node and Chromium IndexedDB integration tests and extended the persistence workflow to run them with the existing Gameplay, Hostile, and World suites.
- Updated `STATE_PERSISTENCE_BLOB_RECEPTACLE_DOSSIER.md`. Runtime_Talk, Runtime_Inspect, and Runtime_Notification_Party remain outstanding.
 
## 2026-12-28 — Show branch selector on every page load

- Removed automatic branch resume and tab-scoped sessionStorage retention from the root entry shell.
- The selector now appears on every fresh page load and reload. After a branch is explicitly selected and its entry module imports successfully, the entry shell marks the in-memory `XANADU_BOOT.state.branchSelected` flag and hides the selector for that runtime.
- Failed branch loads keep the selector available for retry. Map loads and gameplay navigation do not reopen it.
- Updated WORLD_BRANCH_STREAMING_DOSSIER.md to match the implemented lifecycle. No gameplay Authority version changed.

## 2026-12-28 — Document branch-backed runtime sandboxes and selector lifecycle

- Expanded WORLD_BRANCH_STREAMING_DOSSIER.md to define Git branches as independently selectable runtime/game-mode sandboxes and distinguish client-side isolation from hosted virtual servers, multiplayer sessions, server-side authority, or security boundaries.
- Documented the root index.html selector lifecycle: branch list retrieval, explicit selection, branch-to-commit resolution, pinned jsDelivr module import, xanaduRef propagation, tab-scoped session storage, same-tab automatic resume, new-tab selection, and retry after load failure.
- Recorded current reload behavior accurately: a valid remembered branch is automatically resumed and the selector is hidden. Showing the selector on every reload would be a separate entry-shell behavior change.
- Documentation only. No runtime code, gameplay Authority, or branch behavior changed.

## 2026-12-28 — Retain selected runtime sandbox across page reloads

- The published entry page stores the successfully loaded source branch in `sessionStorage` and automatically resumes that branch when the page is reloaded in the same browser tab. Map loads and gameplay navigation do not reopen the branch selector.
- The entry page resolves the selected branch to an immutable Git commit SHA and imports the runtime entry module from jsDelivr at that exact revision. The selected branch name is passed to CORE as `xanaduRef` for branch-sensitive content discovery.
- A failed automatic resume clears the stale selection and restores the branch selector for retry. A new tab/session starts with branch selection.
- This selects the complete client runtime source revision for the current tab. It does not implement cross-branch world-data streaming, multiplayer server isolation, or server-side virtual machines.
- Updated `index.html`, this changelog, and `WORLD_BRANCH_STREAMING_DOSSIER.md`. No gameplay Authorities or Authority versions changed.

## 2026-12-28 — Correct branch module MIME and pin startup to branch commit

- Fixed startup module loading: GitHub raw JavaScript responses are served as `text/plain`, which browsers reject for ES modules.
- The branch selector now resolves the selected branch to its current 40-character commit SHA through the GitHub commits API, then imports `CORE_ENTRY.js` from jsDelivr using that immutable SHA.
- Relative ES-module imports and relative assets therefore resolve from the same selected commit, avoiding branch movement during startup and preserving the selected branch's source ref for XMAP discovery.
- The resolved commit SHA is retained in the boot runtime state for diagnostics. Failed resolution or module loading returns to the branch selector for retry.
- No gameplay Authority version changed; this is root entry-shell loading behavior.

## 2026-12-28 — Replace source-branch text entry with compact dropdown

- Replaced the free-text/datalist branch prompt with a compact native dropdown in a small centered panel before runtime startup.
- The dropdown retains `main` and `Performance/garbage-collection` as immediate choices and adds repository branches returned by GitHub without duplicates. Loading requires an explicit selection.
- LOAD imports `CORE_ENTRY.js` from the selected branch and passes that exact branch as `xanaduRef`; CORE's branch-aware XMAP discovery and relative asset/module URLs therefore continue using the selected ref.
- A failed branch import returns control to the selector for retry rather than trapping the player behind the fatal initialization overlay.
- No gameplay Authority version changed; this is root entry-shell behavior.

## 2026-12-28 — Add source-branch startup interstitial

- Added a compact page-load interstitial that asks the player to select or enter a Git branch before the game runtime starts. The branch list is populated from GitHub, with `main` and `Performance/garbage-collection` as offline-list fallbacks.
- The selected branch's `CORE_ENTRY.js` and its relative ES-module dependencies are loaded from that branch's raw GitHub source. CORE_ENTRY now uses the same selected ref for XMAP directory discovery and archive fallback URLs; legacy and XMAP asset URLs derived from module locations therefore resolve against the selected branch.
- CORE_ENTRY: **1.9.157**. Updated the Gameplay browser wiring version assertion.
- The branch choice is requested on every page load; no branch preference is silently persisted.

## 2026-12-28 — Repair Hostile startup wiring and XMAP menu backdrop

- Imported the existing Hostile blob runtime factory into CORE_ENTRY; startup no longer references an undefined factory.
- Updated the menu backdrop loader to use the cached/generated Preview Floor snapshot for XMAP-backed maps instead of requesting a nonexistent per-floor BMP.
- CORE_ENTRY: **1.9.156**. INTERFACE_AUTHORITY: **1.26.116**.
- Updated the Gameplay Chromium wiring assertion for the CORE_ENTRY version change.

## 2026-12-28 — Harden Hostile exact-restore result semantics

- Hostile exact restoration now reports verified live-state restoration as successful even if writing the separate restore-history event fails.
- The result exposes `restoreEventRetained`, nullable `restoreEventId`, and `persistenceError` so the history failure remains visible without misreporting the restored owner state.
- Added a regression test that forces the restore-history write to fail after a successful owner apply/read-back.

## 2026-12-28 — Reconcile Gameplay browser wiring assertion with CORE version

- Updated the Gameplay Chromium lifecycle test's expected CORE_ENTRY version to **1.9.155** after the Hostile exact-restore correction.
- The initial combined workflow run had passed source syntax and both Node suites, then stopped at the stale Gameplay browser-test version assertion before Hostile Chromium integration could run.

## 2026-12-28 — Correct Hostile exact-restore staging

- Fixed CORE_ENTRY's Hostile exact-restore staging to retain `nextManifestationNumber` from the Yōma Manifestation Authority. Without this field, the staged composite differed from the source blob and the allocator state could not be restored exactly.
- Added a Chromium integration wiring assertion for the allocator field.
- Reconciled Yōma Encounter and Yōma Manifestation source header versions with their internal Authority versions: **1.4.2** and **1.3.1**.
- CORE_ENTRY: **1.9.155**. No encounter behavior, ownership, or World/Battle state was changed.

## 2026-12-28 — Add root persistence ownership catalog

- Added root `Persistence_Catalog.md`, indexing the seven persistence sections and their owning authorities/categories, method responsibilities, ownership boundaries, Battle checkpoint rule, and remaining implementation areas.
- Recorded Gameplay and Hostile as connected on the sandbox branch; World, Runtime_Talk, Runtime_Inspect, Runtime_Notification_Party, and Battle remain outstanding.
- The catalog assigns responsibilities without inventing method signatures, creating authorities, moving state, or changing gameplay behavior.

## 2026-12-28 — Identify the test sandbox in the game UI

- Added a persistent, non-interactive **TEST SANDBOX** label to the Interface Authority root, identifying **PERFORMANCE / GARBAGE-COLLECTION**.
- The label is visible on both the Main Menu and gameplay screens and remains independent of menu navigation and the Service Panel.
- Interface Authority: **1.26.115**. Source-level implementation completed; visual browser verification remains outstanding.

## 2026-12-28 — Extend Gameplay persistence browser lifecycle verification

- Extended the Chromium/IndexedDB browser test to exercise `connectGameplayBlobCapture` using an explicitly supplied test run ID and a controlled Gameplay-shaped Authority.
- Verified initial baseline capture, a committed reroll occurrence with retained operation metadata, ordered capture history, reload-style storage reinitialization, and isolation between distinct run IDs.
- Verified exact Gameplay snapshot restoration after reopening IndexedDB. A World-owned chest and false-door fixture remain outside the Gameplay snapshot and unchanged by the Gameplay restore.
- This is a controlled adapter and ownership-boundary test; it does not claim live World/Hostile integration or production reroll wiring. CI verification of this extended browser test is pending.
- No production bootstrap, session-ID policy, World/Hostile/Battle owner, UI, or retention-policy changes were made.

## 2026-12-28 — Verify Gameplay blob persistence in Chromium

- Added `GAMEPLAY_STATE_BLOB_RECEPTACLE.browser.test.mjs`, a Playwright/Chromium integration test using the browser's real IndexedDB implementation.
- Verified three ordered capture occurrences, content-addressed deduplication, and persistence across a fresh storage/receptacle instance (reload simulation), including latest revision, payload, operation record, parent linkage, and retention of an earlier blob.
- Extended the Gameplay blob model workflow to install Playwright Chromium and run the browser integration test after the existing Node suite. Both test stages passed in GitHub Actions: [Chromium IndexedDB integration run](https://github.com/ArcWerkz/Xanadu/actions/runs/52393590687).
- Updated Section F.10.5 of the persistence dossier. No production bootstrap wiring, run/session identity, other owner, UI, or retention-policy changes were made. No GC/frame-time improvement is claimed.

## 2026-12-28 — Finalize Gameplay blob persistence model and verification

- Changed new Gameplay blobs to store the typed canonical payload string (\`payloadEncoding\`) rather than a second cloned nested object. Capture now canonicalizes the detached Gameplay subscriber snapshot directly; retrieval verifies the hash before decoding.
- Advanced new blob records to schema **3** and retained verified reads/deduplication for legacy schema **2** object-payload blobs. IndexedDB object-store schema remains **4**.
- Preserved explicit \`undefined\`, sparse array slots, negative zero, and typed primitive/object/array values in canonical payload encoding.
- Corrected integrity handling so corrupted canonical bytes fail hash verification before JSON decoding.
- Added the focused GitHub Actions workflow \`.github/workflows/gameplay-blob-model-tests.yml\`.
- The expanded Node suite passed **10/10 tests** in GitHub Actions (run: [Gameplay Blob Model Tests](https://github.com/ArcWerkz/Xanadu/actions/runs/52392723384)).
- Updated Section F.10 of \`STATE_PERSISTENCE_BLOB_RECEPTACLE_DOSSIER.md\` with the canonical-string storage model, allocation boundary, schema compatibility, and test result.
- No automatic blob pruning/deletion is enabled; historical restore points are retained until an explicit retention policy is defined.
- No production bootstrap integration was made because the runtime does not yet expose a canonical stable Gameplay run/session identifier. No visual applet, \`index.html\`, or non-Gameplay owner changes were made. IndexedDB browser execution and real GC/frame-time benchmarking remain outstanding.

## 2026-12-28 — Complete first Gameplay exact-state blob model

- Added \`Authorities/07_GAMEPLAY/GAMEPLAY_BLOB_COMMIT_ADAPTER.js\` to observe successful Gameplay commits, queue persistent captures in order, retain an initial baseline, and isolate persistence failures from Gameplay execution.
- Expanded \`GAMEPLAY_STATE_BLOB_RECEPTACLE.js\` with durable monotonic capture sequencing independent of the Authority's resettable runtime revision, latest-capture lookup, serialized capture operations, duplicate-event suppression, and restore-operation identity retention.
- Added \`validateSnapshot(snapshot)\` to \`GAME_STATE_AUTHORITY.js\`, which clones, normalizes, and validates a snapshot without committing or mutating live state. Gameplay Authority header and internal version are now **1.5.16**.
- Exact restoration now stages through Gameplay's real non-mutating validation path, verifies that validation did not alter the payload, restores through the normal Authority commit path, and verifies the live payload hash.
- Added \`GAMEPLAY_STATE_BLOB_RECEPTACLE.test.mjs\` covering content deduplication, ordered captures, parent linkage, typed-value fidelity, integrity failure, exact restoration, prevalidation isolation, subscription capture, and fail-safe startup.
- Rewrote Section F.10 of \`STATE_PERSISTENCE_BLOB_RECEPTACLE_DOSSIER.md\` to document the completed model, exact restoration rules, schema versions, verification limits, and the remaining need for a canonical Gameplay run/session identifier before production bootstrap integration.
- IndexedDB schema version is **4**; blob schema remains **2**; receptacle version remains **0.1.0**.
- The adapter is not instantiated by \`CORE_ENTRY.js\`. No \`index.html\`, visual applet, popup, or non-Gameplay owner changes were made. The test suite and browser IndexedDB behavior have not yet been executed in this environment; no performance improvement is claimed.

## 2026-12-28 — Add first Gameplay exact-state blob model

- Added `Authorities/07_GAMEPLAY/GAMEPLAY_STATE_BLOB_RECEPTACLE.js` **0.1.0**, a standalone Gameplay-only blob receptacle with IndexedDB storage, an in-memory model adapter, Authority-version-scoped SHA-256 payload identity, deduplicated immutable blobs, revision references, operation/event records, and read-only history access.
- Added blob integrity verification before deduplication, versioned IndexedDB/schema migrations, typed canonical encoding that preserves undefined values, read-only revision/operation retrieval, and staged exact snapshot restoration. Restoration requires an isolated Gameplay Authority factory and verifies the staged payload before applying it through the live Authority's normal restore interface.
- The model is not wired into `GAME_STATE_AUTHORITY.js`; Gameplay Authority remains **1.5.15**. No live commit capture, method-call instrumentation, applet, UI, or `index.html` changes were made.
- Updated `STATE_PERSISTENCE_BLOB_RECEPTACLE_DOSSIER.md` Section F.10 with implementation boundaries and remaining integration requirements.
- Source-level review only. No browser persistence, restoration, or performance benchmark has been run.

## 2026-12-28 — Implement HUMANITY favorable world-event modifier

- CORE_ENTRY advanced to **1.9.147**. HUMANITY now contributes +0.01 percentage points per point to each positive outcome in supported world-event tables.
- The aggregate positive increase is subtracted evenly from negative outcomes; neutral outcomes are unchanged. Adjustments are capped so negative outcomes cannot fall below zero.
- Wired the modifier into unlinked False Candle room events, False Door lockpicks, Booby-Trapped Door lockpicks, Booby-Trapped Chest disarm outcomes, and Magically Sealed Door dispels. Combat ability probabilities and unrelated random selections are unchanged.
- Updated CORE, Gameplay State, Glossary, and this changelog. Source-level verification only; no live browser or in-game event test performed.



## 2026-12-28 — Implement Player primary-stat runtime contributions

- CORE_ENTRY **1.9.146** replaces the legacy +0.10-per-point damage calculation with WIT +0.5 Spell damage and +0.5 Discipline damage, MIGHT +0.20 Discipline damage, MIGHT +0.25 Class Ability damage, and SOUL +0.25 Companion damage per point. WIT and MIGHT contributions stack for Discipline damage.
- CORE's shared damage pipeline applies MIGHT's +0.01% general damage reduction per point to damage received by the Player.
- Gameplay State Authority **1.5.15** starts the Player at 11/11 HP and 5.1/5.1 MP from the baseline SOUL contribution, applies SOUL / WIT resource gains as stats increase, includes equipped SOUL / WIT stat bonuses in effective maxima, and retains the existing random level-up resource gains and full restoration.
- Skill Execution Authority **1.1.11** applies SOUL Companion damage and MIGHT Player damage reduction to Yōma skill damage. HUMANITY ailment evasion applies at the current hostile Roar stagger application, at +3 percentage points per complete 5 HUMANITY.
- WIT Spell damage is wired in the shared stat resolver; no currently connected Player Spellbook Spell deals direct damage.
- HUMANITY's +0.01% favorable-event outcome modifier is not yet wired. Existing multi-outcome event tables do not specify which unfavorable outcome(s) surrender probability to the favorable result; no redistribution rule was invented.
- Updated CORE, Gameplay State, Combat, Player, Glossary, and this changelog. Source-level verification only; no live browser or in-game test performed.


## 2026-12-28 — Revise Player primary-stat contributions

- Replaced the legacy +0.10-per-point category-only damage formula in the current Player, Combat, Gameplay State, CORE, and six Player-class dossier specifications with the defined WIT, SOUL, HUMANITY, and MIGHT contributions.
- WIT now contributes +0.5 Spell damage and +0.5 Discipline damage per point, plus +1 MAX MP per complete 2 WIT.
- SOUL now contributes +1 MAX HP, +0.1 MAX MP, and +0.25 Companion damage per point.
- HUMANITY now contributes +3 percentage points to ailment evasion per 5 points and +0.01% to favorable event outcomes per point.
- MIGHT now contributes +0.25 Class Ability damage, +0.20 Discipline damage, and +0.01% general damage reduction per point.
- Documented additive stacking of WIT and MIGHT for Discipline damage, and distinguished stat-derived MAX HP / MAX MP from existing random per-level resource gains.
- Updated the root Glossary. All Player classes retain the documented baseline of 1 in each stat; no class-specific starting allocations were assigned.
- Documentation only. CORE_ENTRY and Skill Execution Authority still use the legacy +0.10-per-point damage calculation; runtime implementation is pending.


## 2026-12-28 — Room-local feathered glow for all false items

- Replaced the hard-edged hint boxes on False Candles and False Doors with a restrained beige multi-ring contour and soft radial glow.
- Added the same outline treatment to both False Wall target forms (tile-wall and wall-segment), Booby-Trapped Chests, Booby-Trapped Doors, and Magically Sealed Doors.
- Every false-item outline is visible only while the Player occupies the same room as its target; it hides on room exit and reappears on room entry. Ordinary walls, floors, candles, and non-false objects receive no hint outline.
- Eye target registration, scan timing, action verbs, and action resolution are unchanged.
- World Instance advanced to **1.7.21**. Source-level verification only; no live browser or in-game visual test was performed.

## 2026-12-28 — False-item Eye Scan visibility

- Completed the World Instance Eye-observation selection so registered false-item targets are not rejected merely because an unrelated mesh is encountered earlier in the raycast result.
- The Eye now selects the nearest registered observation target when it is unobstructed; visible solid mesh geometry remains an occluder. Co-planar false-wall target proxies are allowed a 0.12-world-unit surface tolerance so the authored wall surface does not hide its own deceptive target. Non-mesh helper outlines do not block acquisition.
- Explicitly documented all false-item Eye targets: tile False Walls, wall-segment False Walls, False Candles, False Doors, Booby-Trapped Chests, Booby-Trapped Doors, and Magically Sealed Doors. Ordinary walls, floors, and ordinary candles remain excluded.
- World Instance: **1.7.20**. Source-level verification only; no live browser or in-game scan test was performed.

## 2026-12-28 — Align deceptive-object runtime with Eye Scan dossiers

- Corrected Booby-Trapped Chest Stalker resolution: the Stalker now manifests at the chest's world position rather than at the Player's position.
- A failed Stalker encounter initialization no longer changes the selected 40% Stalker outcome into the 25% self-destruct outcome or deals the self-destruct damage. The chest remains available for retry because no defined outcome completed.
- Retained the dossier's single-roll 40% Stalker / 35% reward / 25% self-destruct distribution, reward contents, chest depletion on successful encounter/reward, and 1-damage self-destruction.
- Reconciled the World dossier's stale chest-depletion wording with CORE's outcome contract. False Wall, False Candle, False Door, Booby-Trapped Door, and Magically Sealed Door action routing was audited against their target-specific dossier contexts; no additional runtime changes were required.
- CORE_ENTRY: **1.9.145**. Source-level verification only; no live browser or in-game interaction test was performed.

## 2026-12-28 — Soul Etcher Re-Genesis

- Updated Crystallize and Prime to cost 1 MP each in the Skill Ledger and runtime. Prime retains its existing no-Player-turn cost behavior.
- Added Re-Genesis as a registered, executable Soul Etcher Homunculus Arts Action Command. It appears only after Primed Companions complete their turn, while Prime remains active and Detonate has not been used, when Player HP is at or below 50% and at least one living Soul Etcher flesh clone remains.
- Re-Genesis consumes every living Companion instantly. It has a Medium Chance (40%) to also consume one random living Enemy instantly. If an Enemy is consumed, Player MP is set to zero and HP is restored to maximum; an independent Medium Chance (40%) grants temporary Bio Resilience equal to that Enemy's remaining HP before consumption. If no Enemy is consumed, Player restores 50% of lost HP and gains no Bio Resilience.
- Re-Genesis bypasses ordinary Companion death effects so consumed Companions do not trigger retaliation or Organelle-death Bio Resilience. Companion slots and summoned Yōma are cleared through the existing slot cleanup path.
- Updated the Soul Etcher dossier before runtime changes. Source-level verification only; no live browser or in-game combat test was performed.
- CORE_ENTRY: **1.9.144**. Interface Authority: **1.26.114**. Player Class Combat Authority: **1.4.8**. Skill Ledger: **1.0.42**. Skill Pool: **1.3.17**.

## 2026-12-28 — Press Turn action-start consumption

- Defined icon consumption at action start for all three actor categories: validated Player actions consume one Party icon before outcome resolution; Companion actions consume one Party icon when their action handler begins; Enemy actions consume one Enemy icon when their action handler begins.
- One action consumes one icon regardless of target count. Turn Authority publishes the updated pool immediately, allowing the Interface to render the depleted glyph without waiting for phase progression.
- Outcome penalties and additional icon consumption for miss, dodge, block, null, absorb, or reflect remain excluded. No half-icon logic is introduced.
- Updated the Combat, Combat Flow, Player, Dog, Charm Yōma, Enemy Yōma, and Interface dossiers before runtime changes.
- CORE_ENTRY now consumes Companion icons before Companion action resolution, including commanded Dog / Hound actions, Guard, automatic clone actions, and the scheduled Companion interruption paths. Enemy consumption was already at the start of each Enemy handler; Player Combat Authority already consumes before Player action resolution. Turn Authority's immediate publish callback already updates the Interface snapshot.
- CORE_ENTRY version: **1.9.143**. Turn Authority: **1.3.17**; Player Combat Authority remains **1.2.1**.
- Removed Turn Authority's late Player-action fallback charge. Every non-Talk Player action must now reserve its icon at action start or action completion is rejected. Wired direct Charm Call, Osmose, Embalm, Purify, and automatic Player forfeits / Roar interruptions to reserve before their effects or completion.
- Enemy icons are no longer consumed for missing or defeated participants that have no action. The same no-action rule applies to missing or defeated Companions. Frozen, stunned, staggered, and other scheduled interrupted actions still consume their action icon.
- Companion and Enemy action handlers now stop when their pool has no available icon instead of resolving an uncharged action. Direct Companion commands (Guard, Hound actions, Dog Brace, Dog actions, and normal Companion actions) reject when no icon is available.
- Restored the full Combat and Combat Flow dossier contents after the previous Press Turn section update had truncated their trailing content; retained the revised action-start specification. Source-level verification only; no live battle or browser test was performed.

## 2026-12-28 — Press Turn action-resolution consumption

- Player Combat Authority now reserves the Party icon at the start of a validated Player action, before hit/miss/dodge outcomes.
- Turn Authority accepts Player-side consumption during the Player phase, publishes the updated pool immediately, and supports refunding actions that resolve without consuming the Player turn.
- Turn completion recognizes an already-consumed Player action and does not charge it twice. Direct Player command routes that still complete through Turn Authority retain a single fallback charge at action completion.
- Companion and Enemy action consumption remains attached to their individual action handlers; phase progression itself does not spend an icon.

## 2026-12-28 — Press Turn participant-action depletion

- Enforced one full-icon consumption for every action that advances a participant's turn, across both Party and Enemy shared pools. Player actions, Companion actions, and Enemy actions all deplete their side's pool; skipped / interrupted scheduled actions also deplete one full icon when their turn advances.
- Turn Authority now publishes its updated pool snapshot immediately after each consumption so the Interface refreshes the spent glyph state without waiting for a phase transition. Half-icons and partial attenuation remain out of scope for this interim rule.
- Runtime version: Turn Authority **1.3.15**. Updated Combat and Combat Flow dossiers. Source-level verification only; no live browser / gameplay test was performed.

## 2026-12-27 — Dungeon Map Designer directional rotation handles

- Unified the on-map red-arrow rotation handle across directional authored elements. Selected wall-mounted Torches now rotate among cardinal edges; selected Pillars rotate among cardinal edges or diagonal corners. Double-click rotation remains as a shortcut.
- Fixed Preview Player handle dragging and constrained pointer-up / pointer-cancel cleanup to the pointer that owns the drag.
- Preserved Player Position, Battle Player, Preview Player, and UP/DN stair facing behavior, including paired-stair synchronization. Area Portal Pairs remain omnidirectional; centered props and room markers remain non-rotatable.
- Orientation remains in the existing placement slot/direction and marker/transition facing fields. No map-data format migration or Dungeon Builder / World Instance change was needed.
- Updated Geometry and MAPS authoring documentation. Both Designer inline scripts passed JavaScript syntax parsing; no live browser interaction test was performed.

## 2026-12-27 — Combat duration clock runtime reconciliation

- Connected the Skill Ledger's explicit duration clocks to runtime phase boundaries. Positive timed Player effects advance on Player returns; negative conditions on the Player advance after the Player completes a turn; negative conditions on Yōma advance on Yōma turns/round resolution.
- Added a dedicated Player turn-end callback to Turn Authority (**1.3.7**) and routed Player-turn condition expiry through CORE (**1.9.127**). Positive Spellbook effects declared as `player_rounds` now advance at Player-phase entry; Player Spellbook Conditions declared as `player_turns` advance at Player-turn completion.
- Moved Player-round effects including Adrenaline, Ironhide, Gambler's timed effects, Brawler Athletics, Hound's full-gauge reward, and Dog's Player-return restraint to the Player-return clock. Removed their duplicate round-end countdown paths.
- Split Dog's Subsume restraint and its target's latch into independent clocks: Dog's restraint advances on Player returns; the target's negative condition advances on Yōma turns. Dog becomes targetable again only when its restraint actually expires.
- Changed hostile Split Off copies to consume their utility duration after each copy's own completed turn, rather than during round-end processing.
- Preserved Enemy Crystal Stack expiry as its separate two-turn rule and preserved Crystallize's two-Player-return window and cooldown behavior.
- Reconciled CORE, Combat, Combat Flow, Player, class, Yōma, and Dog dossiers with the runtime clock contract. Skill Ledger remains **1.0.41**; no costs, chances, damage values, or cooldown lengths were intentionally changed.
- Source-level JavaScript syntax and phase-hook checks passed. No live browser/gameplay test was performed.

## 2026-12-27 — Falsifier Tool and Exploration Eye interaction implementation

- Added the Dungeon Map Designer's one-tile black open-square Falsifier Tool, deceptive-state dropdown, candle placement, target outlines, undo/resize/floor persistence, and XMAP deception=target|state serialization.
- Extended Dungeon Builder sidecar parsing and validation for False Wall, False Door, False Candle, Booby Trapped Chest, Booby Trapped Door, and Magically Sealed Door states.
- Added World registration and lookup for deceptive chests/doors/candles/walls, normal candles excluded from Eye targets, outlines for False Doors and False Candles, and world operations for extinguishing, chest destruction, door damage, dispel, demolition, and normal chest spawning.
- Implemented the Eye's separate 1,000 ms acquisition ring, Event Log acquisition feedback, release-to-commit behavior, and dynamic INSPECT / INTERACT / DISARM / LOCKPICK / EXTINGUISH / DEMOLISH / DISPEL button routing.
- Implemented special chest rewards and trap damage, booby-door Yes/No outcomes, sealed-door MP and damage outcomes, False Candle room events, and False Candle / False Door switch associations across floors with a maximum 75-tile range and one-floor difference.
- Updated CORE, World, Interface, Geometry, MAPS, Spatial, Rendering, Movement Input, Combat, Player, Game State, Yōma, Service Panel, and Glossary dossiers.
- Runtime versions: CORE_ENTRY **1.9.125**; World Instance **1.7.14**; Interface Authority **1.26.103**; Dungeon Builder **1.7.2**.
- Source-level implementation and repository verification only. No browser gameplay or designer UI session was run.


## 2026-12-27 — Exploration Eye acquisition and deceptive-object dossiers

- Documented the Eye hold-to-acquire tick-ring and release-to-commit interaction while preserving the existing Eye glyph and camera look/recenter behavior.
- Added the dedicated action labels DISARM, LOCKPICK, EXTINGUISH, DEMOLISH, and DISPEL; recorded the eligible target set, outlines, and Event Log acquisition feedback.
- Distinguished the special Booby Trapped Chest instance from ordinary loot chests. Its reward roll selects Tarot, Yōma Charm, or 2,000–5,000 Gold; the Medium Chance reward and Medium Chance 1-damage checks remain separate.
- Recorded False Candle / False Door association limits (75 tiles, maximum one floor difference), multi-candle requirements, the no-door room event, Booby Trapped Door outcomes, and Magically Sealed Door MP/risk rules.
- Added the one-tile black open-square Falsifier Tool and dropdown state-selection contract to Geometry and MAPS documentation.
- Updated the CORE, World, Interface, Geometry, MAPS, and Glossary dossiers. Documentation/design update only: no runtime source, authority versions, or serialized map-data contracts were changed. Runtime implementation remains pending.
- Probability outcomes not fully specified by the design remain unassigned; no missing outcome or percentage was invented.


## 2026-12-27 — Soul Etcher evolution odds and Crystallize resolution

- Pound of Flesh now makes its High Chance (65%) Wild Growth evolution attempt immediately after surviving its 40% Substantiate check on its own Companion turn. A failed attempt leaves it alive at 1 HP without an attack action.
- Organelle now makes one High Chance (65%) Perfect Clone evolution attempt on its next scheduled Companion turn after becoming an Organelle, regardless of HP gained. Evolution takes priority over Absorb for that turn; a failed attempt returns it to normal Organelle behavior.
- Crystallize's two-turn window now adds a cumulative +10 percentage points to the struck enemy's Stun chance on each successful Shoot hit; a successful Stun resets that enemy's accumulated chance.
- At three filled crystal facets, the next Player or Perfect Clone Shoot deals triple damage, then clears all enemy Crystal stacks, accumulated Stun chances, and facets and starts the one-Player-turn cooldown. If the window expires before capacity, it clears those stacks/facets and starts the same cooldown without a triple-damage shot.
- Updated the Soul Etcher, Player, Combat, Combat Flow, and Glossary references to match runtime behavior. No interface presentation changes were made.
- Source-level documentation reconciliation only; no live in-game combat test was performed.

## 2026-12-27 — Authored XMAP Preview Floor and Preview Player

- Replaced automatic connected-room snapshot camera selection with an explicit authoring contract: exactly one `Preview Floor` per XMAP and one walkable `Preview Player` marker carrying cardinal facing.
- The Preview Floor remains a normal map floor; its complete terrain, authored walls, edge markings, transitions, and placements feed the snapshot renderer. Boss Markers render their generated Boss Yōma model in the preview.
- Added the Designer's cyan Preview Player placement/facing controls and a temporary Preview pane. It renders current editor state and is discarded on close; it does not write to the persistent cache.
- CORE generates/reuses one persistent IndexedDB snapshot per XMAP, keyed by dungeon ID, using the designated Preview Floor and Preview Player camera pose. The Main Menu selector now resolves every floor entry through that archive ID (not the individual floor ID) and generates/caches the thumbnail on demand if it is not present yet. Snapshot cache version is 1.1.0. Interface Authority advanced to 1.26.98.
- Dungeon Builder advanced to 1.7.1; World Instance advanced to 1.7.12. Updated Geometry, World, and MAPS documentation.
- Static source review only; browser WebGL, temporary preview disposal, cache regeneration, and Main Menu visual tests remain outstanding.

## 2026-12-27 — Runtime-generated XMAP room snapshots

- CORE retains decoded XMAP archives and generates a first-person room snapshot for every archive floor during game startup.
- World Instance gained an isolated preview-only rendering mode: it builds real floor geometry on a detached canvas, applies the active Material Authority materials, renders one camera frame, and returns a WebP Blob without touching the active world or Player camera.
- Added persistent IndexedDB snapshot caching with content fingerprints and a renderer-version key. Existing valid snapshots are reused; changed map data or snapshot version causes regeneration.
- The Main Menu displays cached 3D snapshots for XMAP floors. Legacy map files retain the existing decoded 2D preview system unchanged.
- Updated CORE, World, Geometry, Interface, and MAPS dossiers. World Instance advanced to 1.7.11; CORE_ENTRY to 1.9.111; Interface Authority to 1.26.97; snapshot cache version is 1.0.0.
- Static source review only; browser WebGL capture, IndexedDB persistence/reload, and UI verification remain outstanding.

## 2026-12-27 — Soul Etcher Heart overheal and special Split Off

- Heart now costs 1 Player HP and overheals every living Companion by 1 HP, without a maximum-HP cap.
- Heart can be used once per Player turn and does not consume the Player's turn. If no Companion is present, its special Split Off creates an Organelle in a free Companion slot.
- The Heart remains enabled with no Companion present when Soul Etcher has at least 2 HP. CORE_ENTRY advanced to **1.9.110**.
- Source-level verification only; no in-game combat test was performed.

## 2026-12-27 — Soul Etcher Substitution, Split Off evolution, Crystallize Stun, and Bio Resilience

- Removed Pound of Flesh's fallback Basic Attack. A failed Wild Growth attempt now leaves it alive at 1 HP with no attack action.
- Added 40% Substitution to Pound of Flesh and Organelle: each eligible clone can sacrifice itself to absorb an incoming Player damage instance. Perfect Clone is excluded.
- Split Off now force-evolves the next eligible Soul Etcher flesh clone in Companion slot order by one stage when both Companion slots are occupied.
- While Crystallize is active, successful Shoot hits independently have a 40% chance to Stun the struck enemy for its next action, alongside existing guaranteed Crystal generation.
- Point-generated Organelles receive Bio Resilience: temporary HP equal to 50% of the Player's post-cost HP, without subtracting that HP from the Player. Unspent bonus HP expires at the next Player turn; damage consumes the temporary HP before it expires.
- CORE_ENTRY advanced to **1.9.109**. Updated the Soul Etcher dossier and glossary.
- Source-level verification only; no in-game combat test was performed.

## 2026-12-27 — Obelisk Inspect menu and tabbed shop

- Obelisk Inspect now presents only Shop and Leave. Leave ends the Talk encounter; Shop opens a four-tab exchange for Craft, Fuse, Distill, and Transmog.
- Craft and Fuse retain their existing transaction authorities; Distill and Transmog retain their existing inventory selection and outcomes.
- CORE_ENTRY advanced to 1.9.108. Interface navigation uses the existing Merchant panel.
- Source-level checks only; no browser or in-game interaction test was performed.

## 2026-12-27 — Make Mimic Chests interactive Stalker triggers

- Mimic Chest models now register an inspect target distinct from ordinary loot chests.
- Inspecting a Mimic Chest starts its assigned Stalker manifestation encounter through the existing encounter authority. The interaction consumes that marker's room ambush to prevent a duplicate trigger; untouched Mimic Chests retain the documented 11-step room ambush.
- Updated the Yōma and Map dossiers and advanced CORE_ENTRY to **1.9.107** and WORLD_INSTANCE to **1.7.10**.

## 2026-12-27 — Restore dungeon-test manifest and Obelisk parity

- Corrected the registered `dungeon-test.dungeon` and `dungeon-test1.dungeon` manifests to match their catalogue IDs and existing floor asset filenames.
- Removed the Obelisk's Safe Room placement requirement and its automatic room-entry condition-cleansing / enemy-suppression coupling. Obelisk remains an authored Talk NPC using the shared Talk spawn and registration path.
- Safe Room terrain alone suppresses Stalker room encounters. Obelisk relocation now shares the Old Hag's room-relocation routine and does not change room terrain.
- Corrected the normalized room-neighbor terrain comparison and advanced CORE_ENTRY to **1.9.106**.

## 2026-12-27 — Fix normalized map room lookup

- Corrected the accepted terrain values in CORE's case-normalized room-component lookup. The lookup now correctly recognizes `room`, `startRoom`, and `safeRoom` after lowercasing, allowing Obelisk Safe Room placements to resolve their room ID and proceed through the shared Talk NPC spawn path.
- CORE_ENTRY advanced to **1.9.105**.
- Source-level comparison verified; no browser or in-game runtime test was performed.

## 2026-12-27 — Unify Talk NPC spawn registration

- Routed the Old Hag, Obelisk, and Nurikabe through one CORE spawn-and-registration helper. Their model factories, placement rules, Safe Room bookkeeping, and Nurikabe edge/inspection geometry remain specific to each NPC.
- Centralized Talk record creation and inspect-target registration so all three enter the same shared Talk lifecycle. CORE_ENTRY advanced to **1.9.104**.
- Source reviewed; no browser or in-game runtime test was performed.

## 2026-12-27 — Align runtime walls to Dungeon Map Designer grid

- Corrected the coordinate-origin mismatch for authored Smart Trace/manual line-segment walls. The Designer stores grid-boundary endpoints in tile-center coordinates; World Instance now adds +0.5 to X and Z before constructing wall geometry and matching door openings.
- Wall centerlines now resolve to the same cell sides and grid intersections shown in the Designer. Profile walls remain tile-relative and are unchanged; saved map data is not rewritten.
- World Instance advanced to **1.7.9**. Updated World, Geometry, and MAPS dossiers.
- Source syntax and coordinate-contract checks performed; no live browser or in-game visual test was performed.

## 2026-12-27 — Open platform floors and authored-only walls

- Removed automatic perimeter-wall generation from World Instance. Floor terrain now renders as open platform surfaces regardless of terrain type; walls are created only from explicitly authored profile or line-segment wall records.
- Unauthored floor edges remain open, preserving sightlines to adjacent platforms and down into recessed void space. The per-floor wall-height setting applies only to authored walls.
- Retained physical void depth: black map cells render lower surfaces at the configured negative elevation (default 2 world units), with vertical drop faces only where floor meets void. No enclosing perimeter wall is generated.
- Updated the World and Geometry runtime dossiers and MAPS authoring guide. World Instance advanced to **1.7.7**; World Authority remains **1.14.2**, Geometry Authority **1.6.6**, Dungeon Builder **1.7.0**, and Architecture **1.1.1**.
- World Instance JavaScript syntax validation passed. Live browser/in-game visual verification of open sightlines, platform edges, and recessed depth remains outstanding.

## 2026-12-26 — Unlocked door models and OPEN Talk action

- Green `unlocked` edge runs now instantiate physical door models, matching the inspectable door treatment used by red `locked` edge runs. Both register inspect targets on both sides.
- Door state is now explicit: locked → unlocked/closed → opened. A matching key unlocks and consumes the key but leaves the door physically closed. Inspecting an unlocked door opens a **TALK // DOOR** menu with one action: **OPEN**. The same action is available for authored green-edge unlocked doors.
- Opening hides the door model and removes its movement obstacle. Per-map persistence now records unlocked doors separately from opened doors, preserving both states across transitions.
- Reconciled the CORE, World, Gameplay State, Interface, Geometry, and map-authoring dossiers, plus the root Glossary and Linkback Index, with the implemented lifecycle and key-consumption behavior.
- CORE_ENTRY is 1.9.102; World Authority is 1.14.2; World Instance is 1.7.6; Dungeon Builder is 1.5.9; Interface Authority advanced to 1.26.96. Corrected the KEY-only Inventory instruction to state that matching keys are consumed on unlock, and corrected stale source comments that described green edges as open passages. Static JavaScript syntax checks passed for the earlier door implementation; this follow-up was source-reviewed but not browser/in-game tested.

## 2026-12-26 — Map room persistence across floor and location transitions

- Added a session-scoped persistence ledger keyed by map ID. CORE captures each outgoing map's runtime map data and restores the destination map's saved state when revisited.
- World Instance now serializes opened locked doors and opened chests; World Authority carries that state through world replacement. Unlocked doors remain non-blocking, and looted chests remain visibly open without repeating their reward interaction.
- Preserved remaining room key-drop queues, Boss manifestation activation/trigger state, Stalker room-step/ambush and mimic-hint progress, Talker positions/demands, defeated Nurikabe barriers, and runtime map-data edits such as Obelisk Safe Room relocation.
- State is isolated per map/floor. Same-map portal travel remains in-place. This is session persistence across transitions, not disk-save persistence.
- CORE_ENTRY advanced to 1.9.101; World Authority to 1.14.1; World Instance to 1.7.5. Static JavaScript syntax checks passed; browser and in-game transition testing remain outstanding.

## 2026-12-26 — Dungeon Map Designer Smart Trace wall authoring

- Replaced the two-click tile-center Line Segment interaction with **Smart Trace**: press and drag along snapped grid intersections and horizontal/vertical tile edges, then release to commit a connected boundary path.
- The live preview follows snapped geometry only. Orientation changes join at shared grid intersections, producing orthogonal wall runs suitable for outlining rooms. Existing wall profiles, subtract behavior, per-floor height, and wall rendering remain intact.
- Smart-traced runs persist through the existing JSON `walls` array and `wallSegment` mapdata records. Segment coordinates now accept finite positions along the map's outer-edge coordinate range while preserving compatibility with existing integer tile-center segments. Dungeon Builder advanced to 1.5.8; Architecture remains 1.1.1.
- Source-level verification only; browser pointer interaction and in-game visual rendering remain outstanding.

## 2026-12-26 — Dungeon Map Designer line-segment walls and authored height

- Added **Line Segment** wall mode. Two clicks define distinct tile-center endpoints; the editor previews the pending line, and the resulting continuous wall is independent of the four preset tile profiles.
- Added per-floor wall height with a live cross-section preview, synchronized slider, and numeric input restricted to whole values from 1–20 world units. The default is 3.
- Persisted line segments and wall height through undo, floor switching, resizing, JSON sidecars, and mapdata sidecars. Legacy sidecars without the new fields remain valid and default to height 3.
- Dungeon Builder validates segment endpoints and height; Architecture builds continuous wall meshes using the authored height and existing wall thickness. Dungeon Builder 1.5.7, Architecture 1.1.1, Geometry Authority 1.6.4.
- Source-level verification only; browser pointer/slider interaction and in-game rendering tests remain outstanding.

## 2026-12-26 — Soul Etcher polygonal Body Horror Heart

- Replaced the anatomical Heart SVG with a polygonal heart constructed using the same SVG polygon syntax as the Homunculus Arts green crystal, including an angular silhouette and internal facets.
- Retained the active red and disabled grey states, Heart interaction, HP overlay, Absorb / health-change markers, and clone-growth layout.
- Interface Authority advanced to 1.26.90. Source-level verification only; no browser visual or in-game rendering test was performed.

## 2026-12-26 — Dungeon Map Designer void geometry controls

- Added a per-floor **Void Geometry** section to Map Settings with all five gradients (Black, Sky, Earth, Stone, Blood), void depth, and drop-face thickness, including a live gradient swatch and contextual tooltips.
- Persisted the three settings through undo, floor switching, new floors, JSON sidecars, and mapdata sidecars; imports restore each floor's settings. Existing sidecars remain compatible and default to Black / 2 / 0.04.
- Geometry Authority applies saved sidecar settings when building a map; explicit runtime options override them. Builder 1.5.6 and Geometry Authority 1.6.3.
- Source-level verification only; no browser interaction or in-game rendering test was performed.

## 2026-12-26 — Dungeon Map Designer authored wall profiles

- Added an independent top-down wall layer with slash, backslash, left-bracket, and right-bracket profiles.
- Added 1×1, 3×3 (9-segment), and 5×5 (25-segment) paint brushes plus drag-to-subtract.
- Persisted wall profiles through undo, resizing, floor changes, JSON sidecars, and mapdata sidecars. Existing sidecars remain compatible.
- Dungeon Builder validates and plans authored wall profiles; Architecture creates their geometry using existing runtime wall-height and wall-thickness settings.
- Left black terrain and all void/fall/death behavior unchanged pending separate parameter design.
- Dungeon Builder advanced to 1.5.4, Architecture to 1.0.1, and Geometry Authority to 1.6.1.
- Source-level verification only; browser visual and in-game tests remain outstanding.

## 2026-12-26 — Dungeon Map Designer directional handles

- Replaced the transition Facing dropdown with shared on-map red-arrow handles: Player Position's arrow is always visible while authored, and a selected UP/DN stair displays its arrow. Dragging snaps to the four cardinal directions and updates only the existing direction field without moving or transforming the object.
- Synchronized the facing edit to the stair counterpart on the adjacent floor. Adjacent stair stamping inherits the edited facing; new independent stairs and Player Position default North. The existing Rotate Start button and R shortcut remain available.
- Kept Area Portal Pairs omnidirectional; their endpoints do not display a facing handle.
- Updated the Geometry dossier, map-authoring guide, Geometry changelog, and root glossary/linkback index. BMP, JSON sidecar, mapdata, and runtime contracts remain unchanged.
- JavaScript syntax validation passed. Browser visual, pointer interaction, undo, and in-game stair traversal tests remain outstanding.

## 2026-12-26 — Optimize startup map detection

- Replaced the GitHub Contents API directory scan with the small same-origin `Authorities/03_GEOMETRY/MAPS/catalogue.json` registry. Startup no longer depends on GitHub API rate limits or directory-listing requests.
- The catalogue explicitly records every published map, its sidecar format, and optional dungeon membership. CORE now loads only the selected map's dungeon manifest instead of fetching every dungeon manifest serially.
- Preserved the session `mapLedger`, requested/random map selection, BMP parsing, sidecar parsing, and dungeon floor validation. Map selection previews now resolve only the selected map's declared dungeon manifest rather than scanning every manifest. Updated the map catalogue workflow, CORE runtime dossier, and Interface dossier. CORE_ENTRY advanced to **1.9.100**; Interface Authority advanced to **1.26.87**.
- Source-level verification only; no browser or in-game test was performed.

## 2026-12-26 — Redraw Soul Etcher anatomical Heart glyph

- Replaced the prior Heart illustration with a larger anatomical silhouette featuring the great vessels, broad myocardium, ventricular separation, and coronary surface detail.
- The 272 px glyph occupies a 284 px interaction area, larger than either individual clone slot. Removed the HP readout from the SVG; the normalized two-decimal value is a separate HTML text element. Health gain / loss feedback is a separate + / − indicator.
- Preserved live health fill, disabled state, Heart action, and clone-slot wiring. Interface Authority advanced to **1.26.83**. Source-level verification only; no live in-game visual test was performed.

## 2026-12-26 — Enlarge and anatomically detail Soul Etcher Heart

- Enlarged the in-game Soul Etcher Body Horror Heart glyph from 156 px to 212 px within a 224 px interaction area.
- Reworked the SVG toward an anatomical human heart, adding major vessels, ventricular contours, septum, and coronary vessels. Preserved the live proportional health fill, normalized decimal Player-health readout, disabled state, and health-change / Absorb markers. Clone slots and their branching wire connection remain beneath the Heart.
- Interface Authority advanced to **1.26.82**. Source-level verification only; no live in-game visual test was performed.

## 2026-12-26 — Retire Tarot Invocation to WIP Player-class reserve

- Removed Tarot Invocation from the active Soul Etcher Homunculus Arts Discipline. The active Discipline now exposes only the three-shard crystal, Crystallize / Process, Point's Crystal interaction, and Prime / Detonate.
- Removed the `homunculus_arts` Tarot-use ability from Skill Pool, Skill Ledger, Combat Actors / Player Class Combat Authority registration, CORE execution, and the Tarot inventory action UI. Tarot inventory no longer exposes USE HOMUNCULUS ARTS for Soul Etcher.
- Preserved the former 1-HP Tarot-to-Yōma invocation behavior in `WIP_PLAYER_CLASSES.md` as a non-executable design concept. It is not selectable or executable in the active runtime.
- Updated Soul Etcher, Player, CORE, Combat, Combat Flow, Interface, Glossary, and WIP class dossiers. CORE_ENTRY advanced to **1.9.98**; Skill Pool to **1.3.16**; Skill Ledger to **1.0.33**; Combat Actors to **1.4.11**; Player Class Combat Authority to **1.4.7**; Interface Authority to **1.26.78**.
- Source-level registration and route inspection performed. No browser or in-game test was performed.

## 2026-12-26 — Character Select viewport fit and complete class loadouts

- Rebuilt the Character Select panel as a viewport-fitted layout with compact responsive sizing, a fixed information card, and no internal vertical scrolling. The class overview, starting stats, class abilities / Player Combat actions, and Discipline loadout are arranged together in the visible window.
- Moved RETURN TO MAIN MENU to the bottom-left and CONTINUE TO MAP SELECT to the bottom-right in a fixed two-column footer. Existing menu action routing and map confirmation behavior remain unchanged.
- Updated Soul Etcher's Character Select reference to include the retained Tarot Invocation and the full Homunculus Arts crystal, Crystallize / Process, Point interaction, and Prime / Detonate rules. Body Horror remains a separate Discipline.
- Updated the Soul Etcher, Player, CORE, Combat, Combat Flow, Interface, and Glossary references. Interface Authority advanced to **1.26.77**.
- Source-level inspection only. No browser screenshot, responsive viewport, touch-device, or in-game visual test was performed; visual fit remains to be confirmed in the running client.

## 2026-12-26 — Homunculus Arts Skill Ledger and duration alignment

- Added declarative Skill Ledger records for Crystallize, Process, and Prime / Detonate, including their costs, target contracts, window/cooldown rules, healing, shard consumption, area damage, and Companion outcome chances. Skill Ledger advanced to **1.0.32**.
- Corrected Crystallize's round boundary so its two-Player-turn application window covers the activation Player turn and the immediately following Player turn, rather than three inclusive Player turns. The existing one-Player-turn cooldown begins after the window closes.
- CORE_ENTRY advanced to **1.9.97**. Updated the CORE, Soul Etcher, and Combat / Combat Flow dossiers to record the verified route and exact timing.
- Source-level checks only; no browser visual or live in-game combat test was performed.

## 2026-12-26 — Implement Soul Etcher Homunculus Arts

- Registered Crystallize, Process, and Prime / Detonate as executable Homunculus Arts Discipline abilities through the existing Player class action validation and execution route; retained the existing Tarot invocation.
- Added the three-shard crystal. Soul Etcher Shoot and automated Perfect Clone Shoot each create one green shard, up to three. Each shard remains through the following Player turn and expires at the end of that turn.
- Implemented Crystallize for 2 MP: Shoot hits apply up to three Crystal stacks to the struck enemy during the two-Player-turn window. Stacks persist after the application window; Crystallize enters a one-Player-turn cooldown after the window ends.
- Implemented Process against a fully stacked enemy: instant defeat, stack consumption, and 3 HP healing to the Player and every living Companion.
- Integrated the full-Crystal Point interaction: consume the selected target's stacks, skip Perfect Clones, force the next flesh-clone evolution, kill the first non-flesh Companion without a bonus, or heal the Player 1 HP if both living Companion slots are Perfect Clones. Preserved Point's existing cost and normal effects.
- Implemented Prime as a one-Player-turn sacrifice that suppresses Companion actions until Detonate, except Perfect Clone Shoot. Detonate consumes all active shards, hits every enemy for active shards + living Companions, gives each Companion a 20% survival chance, and gives survivors a 65% chance to bond into Perfect Clones.
- Added the Homunculus Arts crystal and two-state controls to the Discipline tab. CORE_ENTRY **1.9.97**; Interface Authority **1.26.76**; Combat Actors **1.4.11**; Player Class Combat Authority **1.4.6**; Skill Pool **1.3.15**; Skill Ledger **1.0.32**. Updated the Soul Etcher and CORE dossiers and Glossary.
- No browser visual or in-game combat test was performed.

## 2026-12-26 — Enforce Soul Etcher Absorb caster-owned recovery

- Kept Absorb's success and failure effects on the caster only. The selected Companion is only the kill target and receives neither recovery nor the failure penalty.
- Player recovery now starts from authoritative Gameplay State HP before synchronizing the resulting value to the Battle Authority Player participant, preventing a stale battle-participant HP snapshot from replacing the Player's actual HP during the recovery tick.
- Fixed the recovery-duration decrement: Battle Authority returns cloned participant snapshots, so comparing condition objects by reference never matched. Recovery now decrements the condition by its type and caster ID, ensuring exactly two ticks rather than leaving the effect active indefinitely.
- Recovery conditions are checked against their caster ID. Organelle recovery remains on that Organelle's own Companion turns; Player recovery remains on the Player's next two turn starts.
- Made the success log name the caster explicitly instead of using an ambiguous pronoun. CORE_ENTRY advanced to **1.9.92**.
- Updated CORE, Soul Etcher, and Glossary documentation. Source-level inspection and targeted assertions only; no live in-game test was performed.

## 2026-12-26 — Soul Etcher Split Off one-turn cooldown

- A successful Split Off now sets its next eligible Player-turn round to the current round + 2, skipping the immediately following Player turn. Split Off may trigger again on the subsequent Player turn.
- The cooldown is recorded on the Player battle participant. Failed eligibility checks (both Companion slots occupied or fewer than 2 HP) do not start or extend it.
- CORE_ENTRY advanced to **1.9.91**. Updated CORE, Soul Etcher, and glossary documentation.
- Source-level syntax and behavior assertions only; no in-game test was performed.

## 2026-12-26 — Soul Etcher Heart Absorb result and health feedback

- Player-cast Absorb now records its result on the Player battle participant: success displays a black `+` in the upper-left of the Body Horror Heart; failure displays a white `−`. No result glyph appears before a Player-cast outcome, and automatic Organelle Absorb does not change the Player marker.
- The Interface watches Player HP in Battle Authority snapshots. Any Player HP decrease briefly flashes the white `−`; any increase briefly flashes the black `+`, regardless of the source. After the flash, the latest Player-cast Absorb result marker returns.
- CORE_ENTRY advanced to **1.9.90**; Interface Authority advanced to **1.26.75**. Updated the CORE, Interface, Soul Etcher, and glossary documentation.
- Source-level checks only; no browser visual, animation, or in-game test was performed.

## 2026-12-26 — Pound of Flesh Substantiate passive

- Added **Substantiate** as a passive resolved at the start of Pound of Flesh's own Companion turn.
- Substantiate has a Medium Chance (40%) to kill Pound of Flesh. On death, the clone is removed immediately through existing normal Companion death handling and its turn ends.
- If Pound of Flesh survives, it proceeds to its existing Medium Chance (40%) Wild Growth attempt. If Wild Growth fails, the existing 1-damage Base Attack and 1-HP cost remain unchanged.
- Updated the Soul Etcher dossier, CORE dossier, glossary, and changelog. CORE_ENTRY advanced to **1.9.89**.
- Source-level verification only; no in-game test was performed.

## 2026-12-26 — Share Charm Call slot placement with Soul Etcher Split Off

- Extracted the existing Charm Call vacant-Companion-slot selection into one CORE resolver and reused it for passive Split Off. Both now select the first available slot using the same `companionSlot` participant metadata.
- Split Off retains its Soul Etcher-specific behavior: automatic Player-turn-start trigger, 1 HP cost with a 2-HP minimum, no Charm invocation, no MP or inventory cost, and no Player action consumption.
- Pound of Flesh remains a normal Battle Authority Companion participant. The existing Interface Authority subscription continues to display it in the normal Companion slot and the mirrored Body Horror Discipline growth slot; its action remains scheduled for Companion phase.
- Preserved Point's existing Soul Etcher-specific slot-selection behavior and left the Discipline renderer unchanged.
- CORE_ENTRY advanced to **1.9.88**. Source-level inspection only; no browser or in-game test was performed.

## 2026-12-26 — Correct Soul Etcher Absorb caster healing and Companion death

- Kept Absorb's regeneration attached to its actual caster: the Player receives it when Soul Etcher casts Absorb, and the Organelle receives it when an Organelle auto-casts Absorb.
- Fixed successful Absorb to run the existing Companion-slot cleanup after reducing its selected victim to 0 HP. This removes ordinary Companions, summoned Yōma, and Soul Etcher clones through their established removal paths instead of leaving defeated participants in the party roster.
- Preserved the Medium Chance (40%) success roll, 1 HP per turn for 2 turns, and 2-damage failure penalty. CORE_ENTRY **1.9.87**. Static source inspection only; no in-game test is claimed.

## 2026-12-26 — Apply normal Companion death rules to Flesh clones

- All Soul Etcher clone stages now use normal Companion death handling. Any clone reaching 0 HP is immediately removed from Battle Authority, which clears its actual Companion slot and mirrored Body Horror slot through the existing interface subscription.
- Covered direct enemy damage, failed Absorb killing its selected Companion, and Pound of Flesh's self-consuming fallback Base Attack. Perfect Clone destabilization already removes its participant immediately.
- Updated CORE_ENTRY to **1.9.86** and reconciled CORE, Combat Flow, Soul Etcher, Player, Interface, and Glossary documentation. Static source inspection only; no in-game test is claimed.

## 2026-12-26 — Repair Soul Etcher Companion turn completion and slot timing

- Fixed Turn Authority completion validation: a Companion phase may complete even if its active Companion is defeated or removed by its own scheduled action. This covers Pound of Flesh's self-consuming fallback Base Attack, Organelle's failed Absorb damage, and Perfect Clone destabilization. Player actions still require a living Player.
- Confirmed Split Off creates Pound of Flesh at Player-turn start through Battle Authority participant registration. The participant-added publication immediately refreshes both the actual Companion slot and the mirrored Body Horror clone slot; the Pound remains unable to act until Companion phase.
- Updated Turn Authority to **1.3.6** and reconciled CORE, Combat Flow, Soul Etcher, Player, and Glossary documentation. Static source-path inspection only; no in-game combat test is claimed.

## 2026-12-26 — Perfect Clone destabilization

- Added a Low Chance (20%) destabilization roll as the first event on each Perfect Clone Companion turn. Success removes the clone immediately and ends its turn.
- If the clone survives destabilization, it makes a High Chance (65%) automatic Shoot roll against a random living enemy. The Shoot roll is never made after destabilization.
- Updated CORE_ENTRY to **1.9.85** and reconciled the Soul Etcher, Player, Combat Flow, CORE, and Glossary references. Static source inspection only; no browser or in-game combat test is claimed.

## 2026-12-26 — Soul Etcher clone Companion-turn sequencing

- Moved all clone growth and automatic actions off Player-turn start and onto each clone's scheduled Companion turn. Split Off still triggers at Player-turn start and immediately places Pound of Flesh in a free Companion slot.
- Pound of Flesh prioritizes its 40% Wild Growth attempt; a failed attempt falls back to its 1-damage Base Attack at a 1-HP cost. Organelle's eligible 65% Perfect Clone evolution attempt takes priority over Absorb for that turn. Perfect Clone's 20% automatic Shoot now occurs on its own Companion turn.
- Kept the existing Turn Authority Companion scheduler and normal phase progression; clone actions do not create extra Player actions or additional Companion turns.
- Updated the Soul Etcher, Player, Combat Flow, and Glossary references. CORE_ENTRY **1.9.84**. Static source inspection confirms Player-turn start no longer rolls clone growth or Perfect Clone Shoot; clone actions route through the existing Companion scheduler. No browser or in-game combat test is claimed.

## 2026-12-26 — Soul Etcher class Action Command architecture correction

- Rebuilt Soul Etcher's active class command set as **Shoot, Absorb, and Point**. They are registered as class abilities and appear in the shared Player Combat Action Commands list through the same renderer and class-sourced validation/execution route used by Dosa's Lantern and Mirror.
- Removed the separate Soul Etcher combat-action registry entry and its special menu branch. No additional catalogue category, command dependency, or parallel action route remains.
- Removed the obsolete class ability registrations, Skill Pool / Skill Ledger definitions, CORE executors, Charm-inventory command, damage interception, temporary participant handling, and lifecycle cleanup.
- Preserved the existing Absorb and Point mechanics and their availability rules: Absorb requires a living Companion; Point requires at least 3 Player HP to pay its 2-HP cost.
- Reconciled the Soul Etcher, shared Player, Combat, Combat Flow, CORE, Interface, and Glossary references. Character Select no longer presents a separate combat-action section for Soul Etcher.
- Runtime versions: CORE_ENTRY **1.9.83**; Skill Pool **1.3.14**; Skill Ledger **1.0.30**; Combat Actors **1.4.10**; Player Class Combat Authority **1.4.5**; Interface Authority **1.26.74**.
- JavaScript syntax checks passed for all six changed runtime modules. Targeted registry, class-validation, shared-menu, availability, and retired-registration assertions passed. No browser visual, pointer-interaction, or in-game combat test was performed.

## 2026-12-26 — Soul Etcher Body Horror runtime implementation
- Registered Soul Etcher Shoot / Absorb / Point Player Combat Actions through Skill Pool, Skill Ledger, Combat Actors, Player Class Combat Authority, and the existing Player action pipeline.
- Implemented Absorb's random living-Companion target, Medium Chance (40%) kill result, 2-turn caster HP regeneration, and 2-damage miss penalty. Removed the old weakened-enemy modifier.
- Implemented Point's 2-HP cost, flat 1-damage command to each living Companion, and no-companion Organelle fallback: it strikes for half current Player HP after cost, then joins a Companion slot after the Player turn.
- Implemented Body Horror's anatomical Heart / two SVG growth-slot display, Player HP tracking, 1-HP transfer to every living clone, and disabled grey Heart when no living clone exists.
- Implemented passive Split Off; Pound of Flesh Base Attack / Wild Growth; Organelle expiry, aggression, automatic Absorb, and evolution; Perfect Clone persistence, Genetic Hardening, and automatic Shoot. Point-created Organelle participates in the Companion phase immediately following the Player turn and does not consume expiry during its creation round.
- Extended Turn Authority Companion scheduling to include Soul Etcher clone participants. Removed the former Body Horror low-health subsumption handler, pending corpse condition, and deliberate corpse-creation rule.
- Updated Soul Etcher, Player, Combat, Combat Flow, CORE, Interface, and Glossary dossiers. Versions: CORE_ENTRY 1.9.82; Skill Pool 1.3.13; Skill Ledger 1.0.29; Combat Actors 1.4.9; Player Class Combat Authority 1.4.4; Turn Authority 1.3.5; Interface Authority 1.26.72.
- Aligned the Absorb command's disabled state with runtime eligibility for all living Companions, including currently untargetable participants.
- Prevented passive Split Off and the Heart transfer from reducing Soul Etcher to 0 HP: each requires at least 2 Player HP before its 1-HP transfer/shed. Point requires at least 3 Player HP to pay its 2-HP cost.
- Static JavaScript syntax and targeted source checks passed. No browser visual, pointer, or in-game combat test was performed.

## 2026-12-26 — Soul Etcher Body Horror and Combat Action redesign (design dossier)
- Replaced the former low-health Yōma subsumption description with the approved Body Horror Heart / two growth-slot presentation and living-clone lifecycle.
- Added the Soul Etcher Player Combat Actions list: Shoot, Absorb (Medium Chance to kill a random living Companion; success grants 1 HP per turn for 2 turns, failure deals 2 damage to Soul Etcher), and Point (2 HP; commands living Companions to deal 1 damage each, or generates an Organelle that strikes for current Player HP / 2 and joins a Companion slot after the Player turn).
- Defined passive Split Off at Player-turn start; Pound of Flesh (1 HP, 2-turn Companion-slot occupancy, automatic 1-damage Base Attack costing 1 HP, 40% Wild Growth); Organelle (2 starting HP, no MAX HP cap, +1 expiry turn, 40% aggression, 65% Absorb when another Companion is present, 65% Perfect Clone evolution after gaining at least 3 HP); and Perfect Clone (5 HP, no expiry, Genetic Hardening, 20% Shoot at Player-turn start).
- Clarified that Split Off and Base Attack are automatic effects, not Action Commands; the Heart reflects Player HP and transfers 1 HP to each living clone when clicked.
- Updated Soul Etcher and Player dossiers, glossary terms, and linkback index. This is approved design documentation only; no runtime implementation is claimed.

## 2026-12-26 — Adjust outer Dog silhouette eyes
- Lowered the left and right red eyes on the Dog silhouette overlay by 3 px; the center eye remains unchanged.
- Applied the same placement adjustment to both awake/open and hibernating/closed eye glyphs.
- Interface Authority advanced to **1.26.68**. Updated Interface dossier.
- Static JavaScript syntax and targeted source checks passed. No browser or in-game visual test was performed.


## 2026-12-26 — Fix immutable result handling in Dark Gnash
- Fixed Dosa's Dark-dominant Gnash follow-up. Skill Execution Authority returns frozen result objects, so assigning the second hit into `result.targets` threw a read-only-property TypeError.
- CORE now creates a new aggregate result containing both hit records and the second-hit marker. The second hit still uses normal Gnash damage without paying Dog's HP cost twice; Light Gnash and Neutral Gnash behavior are unchanged.
- CORE_ENTRY advanced to **1.9.79**. Updated CORE, Combat, Combat Flow, Dog, and Glossary documentation.
- Static syntax and targeted source checks passed. No browser or in-game battle test was performed.


## 2026-12-26 — Reciprocal Dosa Light / Dark balance

- Made Light and Dark opposing balances: gaining an amount on one side subtracts the same amount from the other side, clamped at 0; each side remains capped at 5.
- Equal Light and Dark values are Neutral; the greater value determines dominance.
- Routed all positive gains through one CORE helper: Lantern +1 Dark / -1 Light; Mirror +1 Light / -1 Dark; Embalm +2 Dark / -2 Light; Purify +2 Light / -2 Dark.
- Kept explicit balance spending separate: Dark/Light Gnash consumption and the cap backlash reset still consume/reset values rather than generating the opposing balance.
- Updated Skill Ledger on-cast metadata, Dosa Character Select, live Mystic Arts tab help text, CORE/Dosa/Combat/Combat Flow/Dog dossiers, Interface dossier, glossary, and changelog.
- Runtime versions: CORE_ENTRY **1.9.78**; Skill Ledger **1.0.27**; Interface Authority **1.26.65**.
- Static syntax and targeted source checks only; no browser or in-game balance test was performed.

## 2026-12-26 — Dosa Character Select Discipline alignment

- Updated the Dosa Character Select card to present exactly two Disciplines: **Mystic Arts** and **Dog**, matching the live sidebar tabs.
- Combined Occultism and Purification as internal Mystic Arts branches rather than separate Disciplines.
- Reconciled the displayed ability details with current gameplay: Embalm, Purify, Osmose, Light/Dark cap backlash, Dog Brace and Great Hunt, automatic Hibernate recovery, and Form 5 Spellbook Transfer.
- Updated Interface Authority to **1.26.64** and the Interface dossier.
- Static source checks only; browser and in-game presentation testing have not been performed.

## 2026-12-26 — Dosa balance cap and Dog Gnash interactions

- Capped persistent Dosa Light and Dark balance independently at 5.
- Added a Player-turn cap streak: when the same balance remains at 5 through two complete Player turns, Dosa takes 1 damage at the following Player-turn start and both balances reset to 0. Dropping below the cap or changing the capped side resets the streak.
- Added Dosa-specific Dog Gnash interactions. Dark dominance consumes all Dark and has a 20% chance to land a second normal-damage hit without a second Dog HP cost. Light dominance consumes all Light and has a 20% chance to restore 1 Player HP when the initial Gnash deals damage. Balanced / Neutral Gnash remains unchanged and consumes no balance.
- A failed Gnash execution that falls back to Swipe does not consume balance. The bonus Dark hit uses the Skill Execution Authority's free-HP-cost path.
- Updated CORE, Skill Execution Authority, Skill Ledger, Interface Authority, Dog dossier, both Dosa dossiers, Combat Flow, Interface dossier, Glossary, and linkback index.
- Runtime versions: CORE_ENTRY **1.9.77**; Skill Execution Authority **1.2.1**; Skill Ledger **1.0.26**; Interface Authority **1.26.63**.
- Static syntax and targeted source assertions only; no browser or in-game test was performed.

## 2026-12-26 — World branch streaming architecture dossier

- Added root-level `WORLD_BRANCH_STREAMING_DOSSIER.md` as a revisit reference for treating major-area Git branches as independent world-development sandboxes in Xanadu's GitHub-hosted browser/WebGL game.
- Describes transition-marker destination contracts, World ID / World Registry resolution, branch-to-commit pinning, direct browser retrieval of declarative data from raw GitHub content, manifest and dependency loading, destination activation, failure handling, and World Instance persistence.
- Compares direct raw-file streaming, GitHub API revision resolution, CDN/static package delivery, and local installation. Includes weighted assessment (100 total weight; direct branch streaming prototype score 3.83/5), pros, cons, risks, alternatives, open decisions, and a staged prototype plan.
- Recommends keeping executable/shared authorities on the stable game branch and world-specific maps/configuration as declarative data on world branches. Do not execute arbitrary branch-supplied code in the initial design.
- Design documentation only: no runtime implementation or browser-origin CORS, latency, rate-limit, or load test was performed.

## 2026-12-26 — Obelisk Talk NPC and Safe Room economy

- Added the Obelisk as the third map-authored Talk NPC. Inspect starts the existing Talk encounter; the silent, pulsing stone and bone/wire altar exposes Craft, Fuse, Distill, and Transmog through the shared Player Talk interface.
- Added canonical dossier `Authorities/07_GAMEPLAY/TALK/Obelisk.md`; updated CORE, World, Geometry, Gameplay State, Interface, Player, Dosa, WIP Player-class, Merchant, Service Panel, Glossary, and map authoring references.
- **Craft:** spends 500 Gold; 80% chance to create a regular Tarot carrying a random canonical Yōma skill, 20% failure with no item. Gold is spent on failure.
- **Fuse:** spends 1,100 Gold; 80% chance to create a Lucky Tarot carrying a random canonical Yōma skill, 20% failure that creates a regular Tarot instead. Gold is spent on failure. This is distinct from shared Inventory Tarot fusion.
- **Distill:** consumes one regular or Lucky Tarot and restores up to 4 HP and 4 MP, capped by current maximums.
- **Transmog:** consumes one physical Spellbook and one separate Tarot on every attempt. Mutually exclusive outcomes: 20% random Accessory, 40% unowned Spellbook, 40% failure. If no unowned Spellbook remains, that outcome resolves as failure. Failure closes the Talk encounter and relocates the Obelisk to another eligible ordinary room on the same floor.
- Added Gameplay State transactions for all four economy actions and an atomic Condition-clear operation that removes all persistent Player Conditions and Dog's equipped Spellbook Condition slot.
- Added the Safe Room behavior: the Obelisk's current room suppresses random Yōma encounters and Stalker manifestations. Entering the room clears Conditions. Failed Transmog transfers Safe Room terrain/material assignment, moves the Obelisk model and Inspect target, updates the map placement and minimap, and restores the previous room to ordinary room terrain.
- Added map-editor terrain `safeRoom` (#F4B6D2 / RGB 244, 182, 210) and centered `obelisk` marker (black upward-facing triangle). Safe Room uses the same start-room floor material. Builder and Designer validation enforce one Obelisk per floor, an additional ordinary relocation room, and no enemy/Yōma key spawn markers anywhere in the connected Safe Room.
- Runtime versions: CORE_ENTRY **1.9.76**; Gameplay State **1.5.12**; Interface Authority **1.26.62**; World Authority **1.14.0**; World Instance **1.7.4**; Dungeon Builder **1.5.3**.
- JavaScript syntax checks passed for CORE, Interface, World Authority, World Instance, Gameplay State, Dungeon Builder, and the Designer script. Five targeted map-parser cases passed, including safe-room placement, enemy-marker exclusion, duplicate Obelisk rejection, and relocation-room requirement. No browser or in-game test was performed.

## 2026-12-25 — Miser Bribe path dossier and Dosa catalogue reconciliation

- Added the canonical Gambler Miser path dossier at `Authorities/07_GAMEPLAY/COMBAT/Player/Classes/GAMBLER/miser.md`. Linked it from the Gambler, shared Player, Combat, Combat Flow, CORE, Glossary, and Interface references.
- Recorded the active Miser order and controls: Haggle → Bribe → Extort; upturned hand, waving hand, and pointing finger; Bribe opens vertically stacked 333 / 666 / 999 Gold offer controls.
- Reconciled Bribe's runtime rules across the path dossiers: exact affordable offers are paid from `player.gold` on success or failure; base chances are 40/20/0%, 75/40/20%, and 100/75/20% for Unit / Swarm / Stalker at 333 / 666 / 999 Gold; CORE scales the selected chance by Player current HP / maximum HP. Only living, targetable Unit / Swarm / Stalker Yōma are eligible. Success removes the target as a departure, not a defeat. Extort remains unchanged.
- Traced the existing runtime path through Interface command submission, CORE action construction and resolution, Player Combat turn/target validation, Player Action Validator class dispatch, Player Class Combat Authority executable Miser registration, Skill Pool, and Skill Ledger. Bribe mechanics and execution routing were already implemented; no Bribe behavior change was required.
- Updated Player Class Combat Authority to **1.4.3** and removed two stale Dosa discipline catalogue entries: Fuse Tarots is a shared Inventory function, not Dosa / Occultism; Transmog is WIP-only, not Dosa / Purification. Active Dosa discipline registration now matches the class dossiers.
- Reconciled the nested Dosa class-path dossier with the canonical Dosa Player-class dossier. Removed obsolete Tarot-feeding descriptions, documented shared Fuse Tarots and WIP-only Transmog boundaries, and explicitly separated Gambler-only Bribe from Dosa.
- Static source assertions and JavaScript syntax checks only; no browser or in-game test was performed.

## 2026-12-25 — Dog Brace Great Hunt and Dosa balance generation

- Brace's reactive Swipe chance is now **Medium (40%)** after each positive damage instance Dog takes while the stance is active, provided Dog survives.
- A reactive Swipe must deal damage to qualify for **Great Hunt**. Great Hunt has a **High (65%)** trigger chance; if triggered, its reward roll is a separate **High (65%)** chance.
- Light dominance selects one Mirror charge; Dark dominance selects one Lantern charge. Found charges are granted at the start of the next Player turn. Neutral balance yields no reward. Extra charges can exceed the encounter's initial 3 Lantern / 2 Mirror allotment.
- Removed Brace's former Light no-damage healing and Dark Swipe Freeze effects.
- Casting Mirror adds **1 persistent Light balance**; casting Lantern adds **1 persistent Dark balance**, independent of attack hit or miss.
- Great Hunt rewards are queued on the Player battle participant and resolved at the next Player-turn phase transition. CORE applies the Dosa command charge changes before refreshing the combat action interface.
- Updated Dog, Dosa, Combat, Combat Flow, CORE, Interface, Skill Ledger, and Glossary dossiers. Runtime versions: CORE_ENTRY 1.9.75; Skill Ledger 1.0.25; Interface Authority 1.26.61.
- Static syntax and source assertions only; no browser or in-game test was performed.

## 2026-12-25 — Reactive Dog Brace and shared Call ledger correction

- Replaced Dog's former Guard action with the redesigned **Brace** stance. Dog Guard's innate access, `dog.guard` command route, and shared Guard companion access are removed; generic Player Guard, Hunter's Hound Guard, and friendly Charm Yōma Guard remain separate.
- Brace now costs **0 MP**, has a **2-turn cooldown**, and lasts **1 turn**. While active, each positive damage instance Dog takes has a **Low Chance (20%)** to trigger an immediate free Swipe if Dog survives.
- With **Light dominant**, Brace restores 1 Dog HP at turn end only if Dog took no damage during the active turn. With **Dark dominant**, each enemy hit by Dog's Swipe has a **Low Chance (20%)** to receive the existing Frozen condition for one enemy turn.
- Removed Brace's old enemy-aggro redirection, fatal-survival roll, 1-HP interception, and Swipe-on-failure behavior. Fatal damage now enters Hibernate at 0 HP regardless of Brace.
- Wired Brace's damage reaction through CORE's direct damage resolver and Skill Execution Authority's damage callback. Dark Freeze applies to both commanded Swipe and Brace-triggered Swipe.
- Corrected Skill Ledger Call: it is now a shared `player_ability`, owned by Player, with a 3 MP base cost and no Talisman cost or Dosa/Purification assignment. Removed Call from the Dosa Purification hierarchy and corrected CORE's stale error text.
- Updated Dog, Player, Dosa, Combat, Combat Flow, CORE, Interface, and Glossary references. Combat Flow's Brace and Call audit discrepancies are now marked resolved.
- Runtime versions: CORE_ENTRY 1.9.74; Skill Execution Authority 1.2.0; Skill Ledger 1.0.24; Dog Combat Authority 1.2.5; Combat Actors 1.4.8; Interface Authority 1.26.60.
- Static syntax and source assertions only; no browser or in-game test was performed.

## 2026-12-25 — Tarot and Dosa catalogue audit / dossier reconciliation

- Cross-checked the active Dosa catalogues, Skill Ledger, CORE handlers, Gameplay State transaction, Inventory UI, Help reference, and gameplay dossiers.
- Found residual active catalogue records for **Fuse Tarots** under Dosa/Occultism and **Transmog** under Dosa/Purification, plus an obsolete Fuse Tarots ledger rule that still described Dog HP/GP rewards. Removed those entries: Fuse Tarots is exclusively a shared Inventory function, and Transmog is WIP-only.
- Removed Embalm from the Skill Ledger's deliberate-corpse-creation list; its mark leaves an Unstable Talisman on any-source defeat without forfeiting normal loot.
- Corrected the in-game Help class catalogue: Occultism now lists Embalm only; Purification lists Purify and Osmose; Fuse Tarots is described in the shared Inventory reference.
- Reconciled Dosa, Player, Combat Flow, CORE, Interface, and root Glossary dossiers. Combat Flow now describes the live FEED DOG transaction rather than the retired Stalker / Player-and-Dog recovery lottery. Documented the current 1-or-3 GP award, 40% chance for 3 GP, HP/Hibernate behavior, eligibility, and five-step expiry.
- Runtime catalogue versions: Combat Actors 1.4.7; Skill Ledger 1.0.22; Interface Authority 1.26.59. CORE_ENTRY remains 1.9.73; Gameplay State remains 1.5.12.
- The audit also confirmed two unrelated discrepancies for follow-up: Dog Brace's approved 0-MP / 1-turn / Hibernate-at-1-HP design still differs from CORE's 1-MP / 2-turn / 40%-roll / Swipe-on-failure behavior; and the Skill Ledger still misclassifies shared Player Call under Dosa/Purification with obsolete 3-Talisman + all-MP costs. These are explicitly recorded in Combat Flow and were not changed in this pass.
- Static syntax and source assertions only; no browser or in-game test was performed.

## 2026-12-25 — Retire Transmog to Player-class WIP

- Removed Transmog from the Dosa Mystic Arts wheel, Purification discipline panel, and Spellbook Inventory context actions.
- Removed the CORE command handler that consumed a Spellbook, charged 1 MP, and created a Talisman. Transmog is no longer registered or executable in the active Player runtime.
- Moved the former 1 MP Spellbook-to-Talisman concept into `Authorities/07_GAMEPLAY/COMBAT/Player/WIP_PLAYER_CLASSES.md` as an unassigned, non-executable Player-class concept.
- Updated Dosa, Combat Flow, and Interface dossiers. CORE_ENTRY is now 1.9.73; Interface Authority is now 1.26.58.
- Source-level syntax and routing checks only; no browser or in-game test was run.

## 2026-12-25 — Shared Tarot Inventory actions

- Removed the obsolete FEED DOG action from regular and Lucky Tarots, along with its CORE command route and Gameplay State transaction. Dog's FEED DOG command remains attached to Unstable Talismans; INFUSE INTO DOG remains a separate Dosa/Dog capability.
- Confirmed Create Tarot remains removed: no Burial Mound conversion command or Inventory action is present in current runtime.
- Moved FUSE TAROTS into the shared Inventory interface for every Player. Fusion remains unavailable during battle, consumes two distinct regular Tarots with one stored skill each, and creates one Lucky Tarot retaining either input skill at equal 50/50 odds. Lucky Tarots remain ineligible as inputs.
- Removed Fuse Tarots from Mystic Arts / Occultism. Updated CORE_ENTRY to 1.9.72, Gameplay State to 1.5.12, and Interface Authority to 1.26.57.
- Updated Player/Dog dossiers, Help reference, and root Glossary. Source-level validation only; no browser or in-game test was run.

## 2026-12-25 — Skill Pool companion category validation

- Fixed `SKILL_POOL` validation to accept the already-declared `companion` category in both skill registration and category lookup.
- This resolves startup failure when registering Dog's `Embody` command skill. The category remains a classification only; actor eligibility is still determined by the existing access/loadout authorities.

## 2026-12-25 — Unstable Talisman feeding

- Replaced the Unstable Talisman's former Stalker / Player-and-Dog recovery lottery with the Inventory **FEED DOG** command.
- Feeding a living Dog restores 3 HP. Feeding while Dog is Hibernating immediately ends Hibernate and restores Dog to 50% MAX HP.
- Feeding grants 1 GP, with a Medium Chance (40%) to grant 3 GP instead. Dog's existing Form GP cap and evolution transaction apply.
- Kept the five-successful-movement-step expiry after battle for unused Unstable Talismans. Dog's Tarot Infuse remains a separate skill-inheritance interaction.
- Updated CORE command routing, Gameplay State's atomic inventory/HP/GP transaction, Inventory UI, Skill Ledger, Dog and Dosa dossiers, and glossary.

## 2026-12-25 — Dog Embody, Balance Portrait, and Form 5 Transfer
- Added Dog's commanded Embody action alongside Yōma Ledger Gnash and Swipe. Embody requires Light or Dark dominance and remains active until that dominance shifts. Light restores 1 Dog HP per Dog turn and adds Player Humanity × 0.100 damage; Dark adds 1 damage and costs Dog 1 HP per Dog turn.
- Wired Embody through the canonical Skill Pool, Skill Ledger, Dog Combat Authority, Combat Actors access catalogue, CORE Dog command route, turn-start effect resolution, and shared damage resolver.
- Redesigned Dog's Discipline header with a wolf silhouette: neutral grey, Dark purple, Light white. Brace and automatic Hibernation remain available.
- Moved Dog Spellbook Transfer unlock from Form 13 to Form 5 in Gameplay State and Interface; condition selection and replacement confirmation remain unchanged.
- Moved Bargain to the Player-class WIP reserve as an unassigned, non-executable concept; no runtime registration remains.
- Updated Dog, Interface, WIP Player Classes, and Glossary dossiers/linkbacks. Static syntax checks are required; no in-game Dog turn test has been performed.

## 2026-12-25 — Dosa Purify, Osmose, and Light/Dark Balance
- Replaced the legacy Purification Seal command with Purify: 2 MP + 1 Mirror charge, Low Chance (20%) instant kill; a miss consumes one additional Mirror charge. Success uses the shared enemy-defeat/reward transaction.
- Reworked Osmose to sacrifice 1 HP and 1 MP and restore 1 Lantern and 1 Mirror charge, capped at 3 and 2 per battle.
- Added persistent Dosa Light/Dark balance to Gameplay State. Embalm adds 2 Dark and removes 1 Light; Purify adds 2 Light and removes 1 Dark.
- Light-dominant Osmose additionally restores 2 Player HP, 1 Dog HP, and 1 Dog MP. Dark dominance gives Dog +1 outgoing damage and -1 incoming damage, and a Medium Chance (40%) to damage a random enemy for 1 at Enemy-turn start.
- Redesigned the Mystic Arts wheel: Embalm / Osmose / Purify from left to right, Hangul glyphs 파 / ☯ / 봉, beige spiral field, Light gold / Dark purple gradients, and neutral grey. Fuse Tarots is available from the shared Inventory interface; Transmog has been retired to the WIP Player-class reserve.
- Updated CORE, Gameplay State, Skill Pool, Skill Ledger, Combat Actors, Interface Authority, Dosa/Player/Combat/Combat Flow/Dog dossiers, and the root Glossary linkback index.
- Static source integration and syntax checks are required; no browser or in-game battle test has been performed.

## 2026-12-25 — Dosa Embalm and Unstable Talisman drop
- Replaced Embalm's legacy 30%-HP corpse-creation rule with a two-turn mark that deals 1 damage at each round end.
- Any source that defeats an enemy while the mark is active now creates one Unstable Talisman at defeat resolution; normal combat loot is unchanged.
- Removed Dosa's Burial Mound storage and Create Tarot conversion route. Unstable Talismans begin their five-successful-movement-step expiry after the battle ends.
- Updated the Skill Ledger, Dosa actor discipline catalogue, Interface inventory/Discipline controls, and Player/Dosa dossiers. Added outside-battle Unstable Talisman use: Medium Chance (40%) Stalker ambush, Medium Chance (40%) restoring 2 HP and 2 MP to both Player and Dog, and Low Chance (20%) for no effect. The item is consumed on use.

## 2026-12-25 — Gambler Commitment and Sharpshooter bullet loading rules

- Added Commitment as a Gambler passive that runs at the start of every Player turn: one independently random Sharpshooter round is generated, with a 20% Low Chance to generate a second.
- Restricted duplicate loading only for Tower and Judgement. Each may occupy at most one Sharpshooter chamber at a time; Devil, Empress, Hierophant, and Fool may load repeatedly.
- Preserved all six event-driven triggers: Companion damage → Devil; Player Ability/Skill miss → Empress; Player HP regeneration → Tower; one incoming Player damage instance of 3+ → Judgement; Spellbook Spell cast → Hierophant; spending all remaining MP → Fool.
- All Commitment and event rounds use the existing random-vacant-chamber loader. Occupied chambers are not overwritten; a full cylinder rejects additional loads.
- CORE_ENTRY advanced to 1.9.63. Updated CORE, Gambler, and root Glossary dossiers.
- Source-level integration verification only; no live in-game battle test was run.

## 2026-12-25 — Gambler paired 12 Chambers cylinders and bullet activation

- Reduced both cylinder displays to two-thirds of the previous size and arranged them diagonally: Gambler upper-right, Sharpshooter lower-left.
- CORE now prepares a random Gambler validator chamber and glyph when 12 Chambers becomes ready. The loaded bullet is displayed in the Gambler cylinder and is the activation control; the separate ACTIVATE button is removed.
- Clicking the displayed bullet consumes that prepared validator and runs the existing 12 Chambers resolution. CORE publishes the actual Sharpshooter landing chamber/glyph and spin sequence; the Sharpshooter cylinder animates three revolutions and settles on the resolved chamber.
- Preserved the existing random landing, empty-chamber mismatch, glyph match, established chamber effects, explosion, and Sharpshooter event-loading mechanics.
- CORE_ENTRY advanced to 1.9.61; Interface Authority advanced to 1.26.44. Updated CORE, Interface, and Gambler dossiers.
- Source-level integration inspection only; no browser visual or in-game battle test was run.

## 2026-12-25 — Gambler 12 Chambers live cylinder UI

- Replaced the six-name outcome grid in the 12 Chambers Discipline with a front-facing six-chamber cylinder: six circular, recessed cartridge-base openings arranged radially around a center hub.
- Each chamber displays the actual Sharpshooter round glyph loaded into that exact slot; empty chambers remain visibly empty. Chamber placement is read from CORE's existing six-slot state, not independently randomized by the Interface.
- CORE now publishes a read-only `gamblerCylinder` projection in the Player battle participant metadata when the cylinder state is initialized or a round is loaded. The existing event triggers, random vacant-chamber selection, occupied-slot protection, validator selection, and 12 Chambers resolution are unchanged.
- CORE_ENTRY advanced to 1.9.60; Interface Authority advanced to 1.26.43. Updated CORE, Gambler, and Interface dossiers.
- Source-level integration inspection only; no browser visual or in-game battle test was run.

## 2026-12-25 — Gambler follow-up activation timing

- Moved pending All In / Double Down resolution to the first operation on normal Player-phase entry, before combat-turn UI publication and all other Player-turn start effects.
- Preserved Take Cover's existing one-hit active window and consumption behavior. Actual positive HP damage during that window queues Tower; an evade during that window, including a Vigilance evade on the same hit, queues Judgement.
- Preserved independent two-Player-turn prevention windows, existing Tower/Judgement effects, and the separation from Sharpshooter ammunition loading.
- CORE_ENTRY advanced to 1.9.59. Updated Gambler, Combat, Combat Flow, CORE, and the root Glossary.
- Source-level verification only; no browser or in-game battle test was run.

## 2026-12-25 — Gambler All In and Double Down follow-ups

- Implemented Take Cover-conditioned follow-ups in CORE: actual positive damage while Take Cover is active queues All In; a successful Take Cover evade queues Double Down.
- The queued effect activates at the start of the next Player turn. All In applies Tower's existing 2-damage incoming reduction for 2 turns; Double Down applies Judgement's 1 immediate damage to all living enemies and 1 damage per Player action for 3 turns.
- Each trigger has an independent 2-turn prevention window after its effect activates. The follow-ups directly activate effects and do not load, consume, or modify Sharpshooter ammunition. Existing 12 Chambers event-to-round loading remains unchanged.
- CORE_ENTRY advanced to 1.9.58. Updated the Gambler, Combat, Combat Flow, CORE, and root Glossary dossiers.
- Source-level integration review only; no browser or in-game battle test was run.

## 2026-12-25 — Gambler Miser action controls

- Replaced the always-visible Haggle/Bribe/Extort layout with a three-button glyph row in Haggle → Bribe → Extort order: open palm, waving hand, and pointing finger.
- Bribe now opens a dedicated cost panel. Eligible targets are listed with three vertically stacked offer buttons (333, 666, 999 Gold); each button displays its cost and the category's base success chance, and is disabled when the Player cannot afford it.
- Selecting an offer continues to use the existing Bribe command and runtime validation/payment/resolution. This is a presentation and interaction-flow change; Bribe mechanics are unchanged.
- Interface Authority version: 1.26.42. Source-level syntax and UI structure checks only; no browser or in-game interaction test was run.
- Synchronized the Gambler and Interface dossiers with the glyph row and Bribe offer-panel interaction; no Bribe mechanics or runtime routing changed.

## 2026-12-25 — Gambler Bribe and Take Cover runtime implementation

- Registered Bribe in Skill Pool, Gambler's Miser Discipline, and the executable discipline catalogue. The Miser interface now presents eligible Unit / Swarm / Stalker targets with 333 / 666 / 999 Gold offer controls.
- Bribe reads the Player's existing `player.gold` value directly. The selected offer is capped by the current balance and deducted whether the attempt succeeds or fails. Success removes the target from the encounter; Bosses, non-eligible categories, and untargetable participants are rejected.
- Battle completion now reports victory when no hostile Yōma remain, covering both defeated and Bribed-away enemies without describing a fleeing target as defeated.
- Bribe chance tiers follow the Combat dossier's canonical probabilities: 333 Gold = Unit 40% / Swarm 20% / Stalker 0%; 666 = Unit 75% / Swarm 40% / Stalker 20%; 999 = Unit 100% / Swarm 75% / Stalker 20%. The base chance is multiplied by current Player HP / maximum HP.
- Added Take Cover to Gambler's Player Combat action catalogue and menu in place of shared Guard. It costs 0 MP, has a 40% chance to evade the next positive incoming damage instance, includes DOT, is consumed whether its roll succeeds or fails, and has a 1-turn cooldown.
- Take Cover's shared damage-resolution hook runs after Substitute and Hound interception but before the separate Vigilance evade roll. Whenever the Gambler actually takes positive damage, whether or not Take Cover was active, CORE automatically applies Coin Toss Tails' secondary escape effect without casting Coin Toss or consuming an additional Player action, then places the normal Coin Toss skill on a 1-turn cooldown. This blocks a manual Coin Toss on the next Player turn after the automatic trigger.
- Preserved automatic Tails through the round-end Player DOT condition update so the local condition snapshot cannot overwrite the new effect or restore a consumed Take Cover condition.
- Routed Gambler's Devil per-action damage through the shared damage resolver, allowing Take Cover and the automatic Tails response to handle that damage instance consistently with other direct and DOT damage.
- Recorded the automatic Tails response as a Gambler class passive in the Skill Ledger, separate from Take Cover; it triggers on any positive Player damage and applies the 50% secondary escape modifier without casting.
- Removed Bluff from active class registration, executable class abilities, Skill Pool, CORE execution, and interface presentation. Its WIP record remains in WIP_PLAYER_CLASSES.md.
- Removed the Tails Shoot damage penalty. Ordinary manual Coin Toss cost and two-turn result behavior remain otherwise unchanged. Take Cover's automatic trigger does not call Player-action tick logic or bypass Twelve Chambers event processing.
- Updated CORE_ENTRY to 1.9.57, Player Class Combat Authority to 1.4.0, Combat Actors to 1.4.0, Skill Ledger to 1.0.15, Skill Pool to 1.3.8, and Interface Authority to 1.26.41.
- Updated Gambler, Player, Combat, Combat Flow, Interface, Glossary, and WIP Player Classes documentation to match runtime behavior. The earlier design-only changelog entry remains historical.
- Verification: traced catalogue registration, class/discipline validation, command parsing and routing, executor effects, damage interception, DOT handling, cooldowns, and interface controls. Static JavaScript syntax checks passed for CORE_ENTRY, Interface Authority, Skill Ledger, Player Class Combat Authority, Combat Actors, and Skill Pool. No browser gameplay session was run; live in-game verification remains outstanding.

## 2026-12-25 — Gambler design reconciliation and Bribe offer source

- Reconciled Gambler's active class catalogue in the dossiers: Bluff is moved to WIP; Shoot and ordinary Coin Toss remain active and unchanged.
- Added the approved Miser Bribe design: the offer is selected directly from the existing Player `player.gold` value, capped at 999 and by the current balance; the offered amount is paid from that balance. No Gold inventory item, denomination, stack, or inventory-consumption model is required.
- Bribe success tiers: 333 Gold (Unit 40%, Swarm 20%, Stalker 0%); 666 Gold (Unit 75%, Swarm 40%, Stalker 20%); 999 Gold (Unit 100%, Swarm 75%, Stalker 20%). Scale the resulting chance by Player current HP / maximum HP. Bosses and other categories are ineligible.
- Recorded Take Cover as the approved Gambler replacement for shared Guard: 0 MP, 40% chance to evade the next incoming Player damage instance including DOT, 1-turn cooldown. If Gambler actually takes damage, its automatic response grants Coin Toss Tails' secondary escape effect without casting or consuming an extra Player action, and puts the normal Coin Toss skill on a 1-turn cooldown. This prevents a passive defensive trigger followed by another Coin Toss roll on the Player's turn.
- Tails no longer carries the Shoot damage penalty in the approved design; its secondary escape effect is retained. Normal manually cast Coin Toss behavior remains otherwise unchanged.
- No CORE or runtime files were modified. Bribe and Take Cover, including the automatic Coin Toss trigger and cooldown, remain design-only pending runtime executor and damage-resolution integration. They have not been exposed as executable actions.
- Updated Gambler, WIP Player Classes, Combat, Combat Flow, Player, Interface, Glossary, and this changelog to distinguish approved design from verified runtime behavior.

## 2026-12-25 — Brawler Stance panel alignment

- Replaced the Brawler Stance controls' generic two-column command grid with a dedicated three-column row matching the stance-indicator grid above it.
- Grit, Release, and Grin now occupy one equal-width horizontal row, aligned directly beneath Shield/Guard, Fist/Neutral, and Dagger/Killer respectively. Positive and Negative effects remain in two side-by-side columns beneath the buttons.
- Clarified the Brawler and Interface dossiers: the Stance Discipline contains only Grit / Release / Grin controls and stance status; the separate Player Combat action menu contains exactly Pummel, Stinger, and Athletics.
- Interface Authority advanced to 1.26.40. Static source/layout inspection confirms the dedicated three-column control grid and the separate two-column effects grid; browser visual verification remains outstanding.

## 2026-12-25 — Interface authority duplicate declaration fix

- Fixed duplicate block-scoped `participant` and `conditions` declarations in the Brawler Stance renderer by reusing the participant and conditions resolved at the start of the renderer block.
- Renamed the second local `commands` container to `stanceCommands`, keeping the Discipline ability buttons and Grit/Release/Grin controls as separate command groups.
- Interface Authority advanced to 1.26.38; updated the Interface dossier version marker. No combat rules, action eligibility, or routing behavior changed.
- Static source syntax validation passed after the fix; browser runtime verification remains outstanding.

## 2026-12-25 — Brawler Stinger validation terminology

- Corrected the CORE Stinger executor's class-validation error message: Stinger is identified as a Brawler Combat action, not as belonging to a Pugilism Discipline. Pugilism remains a combat-action grouping.
- No Stinger eligibility, cost, hit, damage, resistance, or action-routing behavior changed. The existing Malice stack progression was rechecked in Guard turn maintenance and remains one stack per active Guard turn, ending on the third stack.
- CORE_ENTRY advanced to 1.9.56. Updated the Brawler runtime dossier. Static source verification only; no in-game combat test was performed.

## 2026-12-25 — Root terminology glossary and linkback index

- Added `GLOSSARY.md` as the living terminology reference for combat terms, general gameplay verbs, Player terminology, and canonical documentation/source linkbacks.
- Explicitly separated the class-independent shared **Guard** Player Combat action from the Brawler's **Guard Stance**, activated by **Grit**. Recorded that Pummel replaces the shared Guard action in the Brawler Combat menu but does not replace Grit or Guard Stance.
- Established action-path vocabulary (registration, eligibility, validation, routing, execution, resolution, and turn completion) and maintenance rules for future changes.
- This glossary is a navigation and terminology reference; canonical dossiers and verified runtime source remain authoritative for detailed behavior.

## 2026-12-25 — Brawler catalogue, validation, and dossier reconciliation

- Reconciled the active Brawler model around one Discipline (Stance: Grit, Release, Grin) and three Player Combat actions (Pummel, Stinger, Athletics). Pugilism is a combat-action grouping, not a Discipline; Athletics is not a Discipline ability.
- Added a dedicated Brawler combat-action registry and validation route for class-sourced Stinger and Athletics. Pummel retains its Player-sourced ability route. The interface now sources Stinger/Athletics from the combat-action catalogue and exposes only the Stance Discipline tab.
- Rebuilt the Brawler Skill Ledger entries to match the implemented rules for stance controls, Pummel, Stinger, and Athletics. Removed Wild Instinct from the active Skill Pool and Ledger; archived Wild Instinct, Roundhouse, and Blitz design data in Player/WIP_PLAYER_CLASSES.md.
- Corrected the interface Athletics text: first non-evaded hit triggers a 2-damage Stage 1 Counter; second triggers a separate 2-damage Counter with a 40% chance to deal 4 damage. Corrected Guard's automatic full-gauge Counter description.
- Updated Player Class Combat Authority to 1.3.0, Combat Actors to 1.3.3, Skill Pool to 1.3.7, Skill Ledger to 1.0.13, and Interface Authority to 1.26.37. Updated Brawler, Player, Combat, Combat Flow, CORE, and WIP dossiers.
- Static source, validation-route, syntax, and documentation verification only; no live in-game combat or browser visual test was performed.

## 2026-12-25 — Athletics Counter: first and second hit triggers

- Corrected Athletics Counter timing: the first non-evaded enemy hit triggers Stage 1 (2 damage); the second non-evaded enemy hit triggers a separate Counter, Stage 1 (2 damage) with a Medium Chance (40%) to become Stage 2 (4 damage).
- Both Counters occur during the same 2-turn Athletics activation. Later hits in that activation do not trigger additional Counters, and each Counter leaves Athletics' remaining duration intact.
- CORE_ENTRY advanced to 1.9.55. Updated CORE, Combat, Brawler, Player, and this changelog to match the runtime behavior.
- Static source-path verification only; no live in-game combat test was performed.

## 2026-12-25 — Athletics second-hit Counter refinement

- Athletics retains its existing 2-turn duration and 20% per-incoming-enemy-hit evade chance.
- The first non-evaded enemy hit during an Athletics activation is counted but does not trigger Counter. The second non-evaded enemy hit during that same activation triggers Stage 1 Counter (2 damage), with a Medium Chance (40%) to upgrade to Stage 2 Counter (4 damage).
- Counter release leaves the Athletics condition active for its existing remaining duration. Only one Counter triggers per activation; the hit count and trigger flag reset when Athletics is activated again.
- CORE_ENTRY advanced to 1.9.54. Updated CORE, Combat, Brawler, Player, and this changelog to match the runtime behavior.
- Static source-path verification only; no live in-game combat test was performed.

## 2026-12-25 — Automatic Brawler Guard Counter

- Corrected the full-gauge behavior: when the third damaging hit that passes Guard's gate fills the Counter gauge to 3/3, the full 6-damage Counter triggers immediately. It targets the incoming enemy source, or the default living enemy when the source is not an enemy.
- The automatic Counter then ends Guard and returns Brawler to Neutral, applying the 2-turn Guard cooldown. It removes Guard stance, Athletics, and Malice; unrelated ongoing conditions remain.
- Updated the Stance Discipline display and CORE, Combat, Brawler, Player, Combat Flow, and Interface dossiers to reflect automatic release.
- CORE_ENTRY advanced to 1.9.53; Interface Authority advanced to 1.26.36.
- Static source and syntax verification only; no live in-game combat or browser visual test was performed.

## 2026-12-25 — Brawler Guard damage gate and Counter progression

- Corrected Guard Stance's incoming-damage rule in the shared combat damage resolver: every positive incoming hit from any source is gated by 3 damage. Hits of 3 or less apply 1 damage; hits above 3 apply total damage minus 3.
- Counter gauge progression is tied to each damaging hit that gets through the gate, adding exactly +1 stage regardless of source or hit amount, up to 3/3. Gauge fill still does not auto-release Counter; manual Release at 3/3 during the Player turn triggers the full 6-damage Counter.
- Updated the Stance Discipline display to describe the 3-point gate and +1 Counter stage behavior.
- CORE_ENTRY advanced to 1.9.52; Interface Authority advanced to 1.26.35. Updated CORE, Combat, Brawler, Player, Combat Flow, Interface, and this changelog.
- Static source and syntax verification only; no live in-game combat or browser visual test was performed.

## 2026-12-25 — Guard Counter gauge and manual Release

- Changed Guard Counter gauge progression: each damaging hit received while Guard is active adds exactly one stage, up to 3/3, regardless of raw damage amount. Guard's 1-HP-per-hit cap remains in place.
- Removed automatic Counter release on gauge fill and the separate excessive-force Stage 1 trigger. A full gauge is held until the Brawler uses Release during the Player turn.
- Release at 3/3 in Guard now executes the full 6-damage Counter against the selected living enemy (falling back to the default living enemy), returns the Brawler to Neutral, clears ongoing conditions, and reapplies the 2-turn Guard cooldown. Release below full gauge retains its normal Neutral return and condition cleanse.
- Updated the Stance Discipline's Guard instructions to distinguish gauge buildup from manual Counter activation.
- CORE_ENTRY advanced to 1.9.51; Interface Authority advanced to 1.26.34. Updated CORE, Combat, Brawler, Player, Combat Flow, Interface, and this changelog.
- Static source and syntax verification only; no live in-game combat or browser visual test was performed.

## 2026-12-25 — Brawler Release and Athletics Counter progression

- Added Release to the Brawler Stance Discipline as a registered, executable class-sourced action between Grit and Grin. It is disabled in Neutral; when used in Guard or Killer it returns the Brawler to Neutral and clears every ongoing condition on the Brawler regardless of source. The Neutral stance and initialization markers remain as state; HP and MP are not restored.
- Restricted Athletics to Neutral in the CORE executor, Player Combat menu, and Discipline interface. The button is greyed out in Guard and Killer (and while Athletics is already active), the view states “REQUIRED STANCE // NEUTRAL”, and entering Guard/Killer or attempting an out-of-stance activation logs “Athletics requires Neutral stance.”
- Athletics retains its 2-turn duration and 20% evade chance. The first non-evaded enemy hit triggers Stage 1 Counter for 2 damage; the second Athletics Counter trigger in the same battle upgrades to full Stage 3 Counter for 6 damage. The active Athletics duration continues after either Counter. The battle-scoped trigger tally resets on a new encounter and is separate from removable Player conditions.
- Registered Release in Combat Actors and both discipline/executable catalogues in Player Class Combat Authority. CORE_ENTRY advanced to 1.9.50, Combat Actors to 1.3.2, Player Class Combat Authority to 1.2.9, and Interface Authority to 1.26.33.
- Updated CORE, Combat, Brawler, Player, Combat Flow, and Interface dossiers to match the runtime routes and effects. Static source verification only; no live in-game combat or browser visual test was performed.

## 2026-12-25 — Brawler action availability and Stance layout correction

- Corrected CORE Athletics validation: Athletics is now available in Neutral, Guard, and Killer; its 2-turn evade / full-Counter effect remains unchanged and does not change stance.
- Removed the Neutral-only disabled state from Athletics in the Player Combat action menu and its secondary command presentation.
- Confirmed Pummel remains the Player Action Command and is not stance-gated. Its Neutral / Guard / Killer effects and stance-dependent resource costs remain as specified; Stinger and Athletics are likewise available in every stance.
- Reordered the Stance Discipline displays from left to right: Guard (Shield), Neutral (Fist), Killer (Dagger). Current effects remain directly beneath them, with positive effects in the left column and negative effects in the right.
- Roundhouse and Blitz remain retired. CORE_ENTRY advanced to 1.9.49; Interface Authority advanced to 1.26.32. Updated CORE, Brawler, Player, Combat, Combat Flow, and Interface dossiers.
- Static source checks only; no live in-game combat or browser visual test was performed.

## 2026-12-25 — Brawler runtime and dossier alignment audit

- Re-traced the live Brawler action path from Interface Authority command construction through CORE command routing, Player Action Validator, Player Class Combat Authority, Player Action Pipeline, and the registered CORE executors.
- Verified Pummel is dispatched as a Player-sourced ability, explicitly accepted by the Player ability validator only for Brawler, and executed by the registered Player ability handler. Stinger and Athletics are class-sourced discipline abilities accepted by the Brawler executable-discipline registry and executed by the shared class-ability handler.
- Verified Athletics' two-turn condition, per-hit 20% evade roll, non-evaded enemy-hit Counter release, Neutral-only guard, and turn-duration decrement against CORE_ENTRY. Verified Pummel's Neutral Concussed damage reduction, Guard Malice stack/retaliation flow, Killer Controlled Breathing MP restoration and missed-hit cooldown clearing against the shared damage and action-execution paths.
- Reconciled the Brawler and master Player runtime dossiers with CORE_ENTRY 1.9.48 and documented the concrete validation/execution routes in CombatFlow. CORE, Combat, CombatFlow, Brawler, Player, and Interface dossiers were audited; unrelated class, Companion, Yōma, and Spellbook dossiers contain no Brawler mechanics requiring edits. The WIP dossier retains only the explicitly retired Berserk concept.
- No gameplay code was changed in this audit. Static source-path and documentation comparison only; no in-game combat or browser visual test was performed.

## 2026-12-25 — Brawler Pummel runtime dispatch correction

- Corrected the CORE action-command source classification so Brawler Pummel is submitted as a Player-sourced ability. This routes it through the Player Action Validator's ordinary ability check and into the existing Pummel executor in CORE_ENTRY; it no longer enters the class-skill route, where the Brawler class registry does not list Pummel.
- Stinger and Athletics remain class-sourced discipline abilities and continue through Player Class Combat Authority validation into the shared class-ability executor. Their discipline registration and executable registration are both present.
- No Pummel damage, cost, stance, or status-effect rules were changed. CORE_ENTRY version: 1.9.48. Updated CORE, Brawler, Player, Combat, Combat Flow, and Interface dossiers.
- Static source-path checks only; no browser visual or in-game combat test was performed.

## 2026-12-25 — Brawler Pummel stance effects and action-list revision

- Retired Roundhouse and Blitz from the active Brawler combat executor, Player Class Combat Authority catalogues, Combat Actors discipline data, canonical Skill Pool, and Skill Ledger. The Brawler Player Combat action list is now exactly Pummel, Stinger, and Athletics; Pummel replaces the Brawler's shared Guard action while other classes retain Guard.
- Neutral Pummel: a successful hit has a Medium Chance (40%) to apply Concussed to the target, reducing that enemy's outgoing damage by 1 per stack. The effect ends and its counter resets on the third stack.
- Guard Pummel: a successful hit establishes Malice. Its damage bonus gains 1 per turn while Guard is active; while Malice is active, being struck has a Low Chance (20%) to trigger a retaliatory Pummel. Malice ends and resets on its third stack or when Guard is left.
- Killer Pummel: a successful hit has a Low Chance (20%) to prepare Controlled Breathing. The next Player Skill costs 0 MP; if any of its hits miss, that Skill's cooldown is cleared.
- Updated the Stance Discipline with persistent Dagger (Killer), Shield (Guard), and Fist (Neutral) glyphs. The active glyph is white and inactive glyphs are grey. Current positive effects appear in the left column and negative effects in the right column beneath the stance indicator.
- CORE_ENTRY version: 1.9.47; Player Class Combat Authority: 1.2.8; Combat Actors: 1.3.1; Skill Pool: 1.3.6; Skill Ledger: 1.0.12; Interface Authority: 1.26.31. Updated the CORE, Brawler, Player, Combat, Combat Flow, and Interface dossiers.
- Static source and documentation checks only; no browser visual, in-game combat, or gameplay testing was performed.

## 2026-12-25

### Brawler Pummel combat action

- Replaced the shared Guard command with Pummel in the Brawler's Player Combat menu only; other Player classes retain Guard, and the Grit Guard Stance control is unchanged.
- Implemented one 0–3 damage roll per cast. A zero roll is a miss and causes 1 recoil damage. Neutral costs 1 MP; Guard consumes 1 Counter gauge charge; Killer has no MP or Counter cost.
- A hit has a Low Chance (20%) to grant one additional Player action. A successful Killer-stance hit returns the Brawler to Neutral.
- Pummel damage inherits the active stance's outgoing modifier: Guard's escalating penalty or Killer's kill-count bonus.
- Updated the Brawler, Player, Combat, Combat Flow, and Interface dossiers. CORE_ENTRY version: 1.9.46; Interface Authority version: 1.26.30.
- Static source checks only; no browser visual or in-game combat test was performed.


### Brawler Stance tab controls

- Removed the clickable Neutral / Guard / Killer status-selector cards from the Stance Discipline. Neutral is the default state; Grit is the Guard Stance control and Grin is the Killer Stance control.
- The single Stance view now reports the current stance, keeps the live Counter gauge and 2 / 4 / 6 stages visible, and shows stance-specific details according to the active stance. Removed the obsolete selector click handling and styling.
- Updated Brawler and Interface dossiers. Interface Authority version: 1.26.29.
- Static source verification only; no browser visual or in-game combat test was performed.

### Brawler action presentation cleanup

- Removed the duplicate Stinger, Roundhouse, Blitz, and Athletics command rendering from the general Abilities panel. All four remain available from the Player Combat action menu only.
- Kept the Stance Discipline as the sole Brawler Discipline tab, with Neutral / Killer / Guard status views, Grit / Grin controls, and the live three-stage Counter gauge visible across all stance views. Updated the gauge's accessible label to identify it as the Brawler Counter gauge.
- Clarified the Brawler Abilities panel heading so it no longer incorrectly inherits the Stance tab label. Interface Authority version: 1.26.28.
- Static source review only; no browser visual or in-game combat test was performed.

### Brawler action-menu and Counter-gauge source alignment

- Aligned the active skill catalogues with the Brawler interface contract: Stance now contains only Guard Stance and Killer Stance controls; Pugilism groups Stinger, Roundhouse, and Blitz as combat actions; Athletics is registered and displayed separately.
- The Player Combat action menu now renders the four commands directly. Athletics is disabled unless the Brawler is in Neutral stance and no Athletics effect is already active. No Pugilism Discipline sidebar tab is created.
- Added a segmented, accessible three-stage Counter gauge to the Stance Discipline tab. Its live progress reflects Guard's accumulated raw incoming damage; the 2 / 4 / 6 damage stages remain visible across Neutral, Killer, and Guard status views.
- Updated Combat Actors to 1.3.0, Player Class Combat Authority to 1.2.7, and Interface Authority to 1.26.27. Updated the Brawler, Player, and Interface dossiers.
- Static source review only; no browser visual or in-game combat test was performed.


### Brawler Combat actions and Stance Discipline separation

- Moved Stinger, Roundhouse, and Blitz out of the Discipline sidebar presentation and into the Player Combat action menu. They remain registered as Pugilism skills and remain usable in Neutral, Guard, and Killer.
- Added Athletics as a Neutral-only Brawler Player Combat action. Selecting it consumes the Player action without changing stance and grants a 2-turn effect: each incoming enemy hit has a Low Chance (20%) to be completely evaded; if an enemy hit is not evaded, the Brawler immediately releases a full Stage 3 Counter for 6 damage. The action is disabled outside Neutral stance.
- Removed automatic Athletics initialization at battle start and after Guard Counter / Killer redirection. An Athletics-triggered Counter preserves only the remaining duration of the explicitly activated effect; it does not refresh it.
- Made the Stance Discipline the sole Brawler sidebar tab. It owns Neutral / Guard / Killer status and Grit / Grin controls; the live Counter gauge and 2 / 4 / 6 damage stages are visible regardless of which stance status tab is selected. Pugilism is a skill grouping, not a separate Discipline tab.
- Updated the Brawler Character Select card to list Stinger, Roundhouse, Blitz, and Athletics as Combat actions and Stance as its sole Discipline. Updated CORE_ENTRY to 1.9.45, Player Class Combat Authority to 1.2.6, Combat Actors to 1.2.9, and Interface Authority to 1.26.26. Updated Brawler, Player, Combat, Combat Flow, CORE, and Interface dossiers.
- Static source and documentation checks only; no browser visual or in-game combat test was performed.

### Brawler Roundhouse accuracy

- Changed Roundhouse from guaranteed damage to an independent Medium Chance (40%) hit roll against each living enemy. Each successful hit deals 2 damage; misses deal no damage. The existing 2 MP and 1 HP cost is unchanged.
- Updated the Character Select ability description and Brawler, Player, Combat, Combat Flow, and CORE dossiers. CORE_ENTRY version: 1.9.44; Interface Authority version: 1.26.25.
- Static source/documentation checks only; no browser or in-game combat test was performed.

### Remove Berserk from Brawler and rework Pugilism
- Removed Berserk / Wild Instinct from the active Brawler class catalogue, Combat Actors loadout, Character Select discipline data, and CORE combat executor. Preserved the former Wild Instinct design in `Authorities/07_GAMEPLAY/COMBAT/Player/WIP_PLAYER_CLASSES.md` as a non-executable WIP Player-class concept.
- Renamed the active Brawler combat Discipline to Pugilism. Stinger, Roundhouse, and Blitz remain grouped there; all Pugilism actions are available regardless of Neutral, Guard, or Killer stance.
- Reworked Stinger: 1 MP, four rapid jabs at random living enemies, 20% hit chance per jab, 1 base damage, +1 subsequent jab base damage after each landed hit, 40% double-damage chance per landed hit, and resistance piercing.
- Reworked Blitz: 2 MP, up to three strikes against one selected enemy, 1 base damage and 40% hit chance per strike. Any landed strike causes the living target to forfeit its next Enemy-phase action.
- Roundhouse remains unchanged at 2 MP and 1 HP for 2 damage to all living enemies.
- Updated CORE_ENTRY to 1.9.43, Combat Actors to 1.2.9, Player Class Combat Authority to 1.2.5, and Interface Authority to 1.26.24. Updated the Brawler, Player, Combat, Combat Flow, and CORE dossiers.
- Static source review and repository checks only; browser presentation and in-game combat tests remain outstanding.

## 2026-12-25

### Reconcile Brawler dossiers and runtime references
- Re-audited Brawler behavior against CORE_ENTRY 1.9.42 and Interface Authority 1.26.23.
- Synchronized the Brawler sections in `Authorities/07_GAMEPLAY/COMBAT/Combat.md`, `CombatFlow.md`, and `Player/Player.md`; refreshed the CORE runtime dossier and the Brawler class dossier.
- Removed stale 5-point/10-point stance gauges, stance-switch consumption, first-hit doubling, and direct-attacker retaliation descriptions from the gameplay dossiers. Current documentation records Neutral Athletics, Grit/Grin activation, Guard's 1-HP per-hit cap and maintenance, cumulative 2/4/6 Counter stages, independent 5+ raw-hit Stage 1 trigger, Guard cooldown, and Killer's Kills-derived damage / MP redirection.
- Updated the current Interface Authority reference to 1.26.23. Character Select source and Brawler Discipline status presentation are documented separately; this documentation pass does not claim browser or in-game visual verification.
- Static repository comparison only; no gameplay source changed during this documentation pass.

### Implement Brawler stance and Counter system
- Replaced the legacy stance gauges and retaliation effects with Neutral, Guard, and Killer runtime behavior. Grit activates Guard; Grin activates Killer. Guard caps each incoming hit at 1 HP, accumulates raw incoming damage toward its three Counter stages (2 / 4 / 6), charges 1 HP per turn, and increases its outgoing damage penalty by 1 per active turn. Counter release returns the Brawler to Neutral and starts a 2-turn Guard cooldown.
- A single incoming hit of 5+ raw damage releases Guard Counter immediately at Stage 1 for 2 damage. Neutral Athletics has a 20% complete-evade chance for 2 turns; a non-evaded enemy hit triggers a full 6-damage Counter. Killer takes +2 damage, adds 0.01 outgoing damage per recorded kill, and redirects a 5+ damage hit to MP before returning to Neutral.
- Added the Brawler Stance discipline/status display with selectable Neutral, Killer, and Guard glyph tabs and live gauge, penalty, maintenance, cooldown, Athletics, and Kills information. Renamed the stance command labels to Grit and Grin.
- Updated CORE_ENTRY to 1.9.42, COMBAT_ACTORS to 1.2.8, Skill Pool to 1.3.5, and Interface Authority to 1.26.23. Enemy basic attacks now identify their source so Counter can retaliate; Neutral Athletics is initialized before the first combat phase, its two-turn duration is counted correctly, and its own Counter does not refresh it. Static source review only; no browser visual or in-game combat testing was performed.

## 2026-12-25

### Define Brawler Counter stages
- Clarified the Counter gauge as three damage stages: 2 / 4 / 6. Three cumulative incoming damage fully charges and releases Stage 3; a single incoming hit of 5+ raw damage immediately releases Stage 1 for 2 damage.
- Excessive force is a Stage 1 trigger, not a separate Counter type. It is evaluated independently of cumulative gauge progress and before Guard's per-hit HP cap.
- This entry recorded the design clarification before runtime integration. The system was subsequently implemented in CORE_ENTRY 1.9.42; see the current Brawler implementation and dossier entries above.

## 2026-12-25 — Gameplay State accessory dossier audit

- Corrected the Gameplay State dossier's exported authority version from 1.5.3 to the current runtime version, 1.5.7.
- Documented ownership of accessory inscription data, legacy inscription backfill, the named `addChestAccessory(slot, rarity)` API, and the boundary between persistent item data, CORE/combat effect resolution, and Interface presentation.
- Rechecked the Accessories, CORE, Interface, Geometry, Dungeon Builder, and Maps dossiers against the current runtime. Existing coverage already describes inscription effects, activation conditions, equipment glyph/layout and hover behavior, and authored chest loot settings; no duplicate dossier was added.
- Documentation-only change. No gameplay source changed; prior static verification and outstanding browser/in-game testing status remain unchanged.

## 2026-12-25

### Export chest accessory reward API by name
- Added `addChestAccessory` to Gameplay State's named exports as well as its authority object, keeping both public access paths consistent. Bumped Gameplay State to 1.5.7.

## 2026-12-25

### Guarantee configured chest accessories
- A map-authored chest with either accessory type or rarity set to a specific value now guarantees one accessory reward; any remaining Random field is rolled. Chests with both fields Random retain the 20% accessory chance. Updated the Map Designer helper text and loot documentation to state this distinction.
- Bumped CORE_ENTRY to 1.9.38. Static source checks only; no in-game chest testing was performed.

## 2026-12-25

### Add accessory drops and authored chest loot settings
- Added an independent 20% accessory drop roll to normal chest openings, preserving guaranteed Gold and the existing 40% Spellbook roll. Chest drops use a configured or random accessory slot and rarity, and receive normal accessory STAT, inscription, slot bonuses, and rarity bonus data.
- Added Chest Loot properties to the Dungeon Map Designer Properties dock: Random or a specific Head / Face, Ring, Earring, Brooch, or Amulet; Random or Common, Rare, Brilliant, Prismatic, or Ancestral rarity.
- Preserved the settings through map selection, movement, undo, resizing, floor switching, JSON sidecars, and extended `.mapdata` records. Old five-field mapdata and sidecars without settings remain compatible. Dungeon Builder validates and preserves chest-only settings; World Instance returns them with the chest-open result.
- Updated Dungeon Builder to 1.5.2, World Instance to 1.7.3, Gameplay State to 1.5.6, and CORE_ENTRY to 1.9.37. Updated Geometry, Maps, Dungeon Builder, Gameplay State, Accessories, and CORE dossiers. Static source checks only; no browser or in-game chest testing was performed.

## 2026-12-25

### Apply accessory modifiers to skill-based damage
- Routed the same active inscription damage and mitigation modifiers through Skill Execution Authority, so class/discipline skills receive the effects in addition to direct attacks. Skill damage now reports its source actor to CORE so Companion kills correctly activate For A Time.
- Updated Skill Execution Authority to 1.1.9 and CORE_ENTRY to 1.9.36; synchronized the CORE dossier. Static source checks only; no in-game combat testing was performed.

## 2026-12-25

### Validate discounted Transmog cost before inventory mutation
- Moved Transmog's adjusted Hope MP-cost validation ahead of the Spellbook-to-Talisman inventory transaction, so an unaffordable action cannot consume the Spellbook before failing.
- Bumped CORE_ENTRY to 1.9.35 and synchronized the CORE dossier. Static source checks only; no in-game testing was performed.

## 2026-12-25

### Extend Hope MP discount to direct Player commands
- Applied Hope's active MP-cost reduction to direct Player command paths that bypass the standard action wrapper: Burn, Dosa Call, and Transmog. Costs are clamped at zero and their affordability checks use the adjusted cost.
- Bumped CORE_ENTRY to 1.9.34 and synchronized the CORE dossier. Static source checks only; no in-game combat testing was performed.

## 2026-12-25

### Ensure inscription regeneration reaches every Companion slot
- Moved the Hope regeneration hook to the shared Companion-turn entry in CORE_ENTRY so manually controlled Dog and Hound receive the same per-turn effect as autonomous Companion units.
- Bumped CORE_ENTRY to 1.9.33 and synchronized the CORE dossier. Static source checks only; no in-game combat testing was performed.

## 2026-12-25

### Implement accessory inscriptions and equipment silhouette
- Accessory purchases now roll and persist one inscription from the Player or Companion family; legacy accessories receive an inscription when equipped.
- Connected all 18 inscription combinations to combat: Player regeneration, incoming damage reduction, Player damage, Companion damage, Companion regeneration, Player damage trade-offs, and Hope's MP-cost reduction. All six suffix activation conditions are evaluated at runtime; matching active inscriptions stack.
- Reworked Equipment into a Path of Exile-inspired six-slot silhouette: Head / Face centered above the separated Ring pair, with Earring, Brooch, and Amulet aligned below. Added distinct glyphs and hover tooltips that reveal only the inscription phrase, never its effect.
- Updated CORE_ENTRY to 1.9.32, Gameplay State Authority to 1.5.5, and Interface Authority to 1.26.20. Updated Accessories, Merchant, Combat, Combat Flow, CORE, and Interface dossiers. Static source checks only; no browser visual or in-game combat testing was performed.

## 2026-12-24

### Hunter Mark and Shot Correction
- Mark now applies for 2 turns while retaining its 2-turn cooldown and +1 damage bonus for Charm Yōma and Companions.
- Added Shot Correction as a temporary Hunter class ability available only while Mark is active. The Hunter selects the marked target and spends the Player action concentrating; the shot fires automatically at the start of Hound's next turn, before Hound acts.
- Shot Correction resolves as Shoot's 1 base damage plus MIGHT, Mark's +1 Companion damage bonus, and Shot Correction's additional +1 damage. Normal Shoot remains unchanged. The queued shot is discarded if its target is no longer alive and marked when Hound's turn begins.
- Updated CORE_ENTRY to 1.9.31, Interface Authority to 1.26.19, COMBAT_ACTORS to 1.2.7, Player Class Combat Authority to 1.2.4, Skill Ledger to 1.0.11, and Skill Pool to 1.3.4. Updated CORE, Hunter, Combat, Combat Flow, Player, Interface dossiers. Static source checks only; no browser visual or in-game combat testing was performed.

### Rework Hunter Poach and Hunt Collection
- Moved Poach from the Hunt Discipline into Hunter's Player Combat actions; Hunt now contains only Bodyguard and Assault.
- Poach retains its 1 MP cost. It now has a Medium Chance (40%) to instantly kill a target other than a Boss or Stalker; a failed attempt retains the existing next-Player-turn forfeiture penalty.
- On an instant kill, Poach independently rolls Medium Chance (40%) for a Hide and Low Chance (20%) for a Tarot. Hides are individual inventory items carrying their source Yōma physical size.
- Added a fixed 3×3 Hunt Collection with distinct Small, Medium, Large, and X-Large glyphs. Poach is disabled and rejected at 9/9 until a Hide is sold to the Merchant; each Hide sells for 10 Gold.
- Updated CORE_ENTRY to 1.9.30, Interface Authority to 1.26.18, COMBAT_ACTORS to 1.2.6, Player Class Combat Authority to 1.2.3, and Skill Ledger to 1.0.10 and Skill Pool to 1.3.3. Updated Hunter, Combat, Combat Flow, Player, Interface dossiers and root changelog. Static source checks only; no browser visual or in-game combat testing was performed.

## 2026-12-24

### Rework Options as a tabbed Service Panel window
- Replaced the Options dropdown/submenu with a normal shared Service Panel window. The header OPTIONS button now opens and closes the pane using the same behavior as Inventory, Merchant, Status, and Equipment.
- Added five peer tabs inside the Options window: Return to Main Menu, Audio, Visual, Controls, and Reset Run. Selecting a tab updates the content area in place without closing the window.
- Preserved Yes/No confirmations for Return to Main Menu and Reset Run, the existing CORE lifecycle command routes, the Controls reference, and the Audio/Visual TBD placeholders.
- Interface Authority updated to 1.26.16. Updated the Interface and Service Panel dossiers. Source-level checks only; no browser visual or in-game testing was performed.

## 2026-12-24

### Defer enemy reward narration until the killing action completes
- Reworked enemy defeat/consumption reward messaging into queued transactions. CORE still applies Gold, XP, progression, keys, and kill/session counters once at the point of defeat, but reward messages are emitted only after the action's own killshot narration.
- Applied the flush boundary across Player actions, Companion actions, enemy turns, round-end damage/effects, battle completion, and the direct Seal command. Multi-target actions batch their defeat rewards until the full action narration is complete.
- Preserved key/Gold/XP calculations, Cursed Mirror modifiers, loot-forfeiture behavior, level-up changes, and idempotent defeat tracking. Dog Subsume follow-up messages remain after the reward messages.
- CORE_ENTRY updated to 1.9.29. Updated CORE, Combat, Combat Flow, and root changelog. Static source checks only; no in-game test was performed.

## 2026-12-24

### Put enemy defeat narration before rewards
- Moved the confirmed defeat and consumption messages to the start of CORE's once-only enemy defeat transaction.
- Killshot/final defeat narration now appears before key, Gold, XP, and level-up messages. Reward amounts, progression, and once-only bookkeeping are unchanged.
- CORE_ENTRY updated to 1.9.28. Updated CORE, Combat, Combat Flow, and root changelog. Static source checks only; no in-game test was performed.

## 2026-12-24

### Repair Stalker follow-up Player-turn handoff
- Fixed the encounter-completion ordering in Turn Authority. The completed encounter's phase state is cleared before Battle Authority publishes battle completion, so an immediate Stalker follow-up can initialize its own Player phase without a later reset erasing it.
- Turn Authority now reports the handoff as a successful phase transition when a chained encounter is already active. The Player action guard remains unchanged.
- TURN_AUTHORITY updated to 1.3.3. Updated CORE, Combat, Combat Flow, and root changelog. Static source checks only; no in-game test was performed.

## 2026-12-24

### Correct Combat Stim ammunition requirements
- Normal Adrenaline does not require or consume Bullet Arts ammunition: it retains one Player turn of preparation, costs 0 MP, grants +1 Class Ability damage for 1 Player turn, and has a 2-turn cooldown.
- Red-rifle Adrenaline remains instant and overrides cooldown; only red-rifle casts spend one Bullet Arts round and stack +1 Class Ability damage per cast up to 4×. The red-rifle effect ends immediately when the magazine reaches zero.
- Sedative is usable at any ammunition count. Its current ammunition tier still determines success chance; blue-rifle Sedative retains its special one-round-per-attempt cost and missed-turn protection.
- Corrected runtime gates so empty ammunition does not block normal Adrenaline preparation/casting or Sedative use. Normal Adrenaline is not cleared when the magazine reaches zero; only the red-rifle ammunition-bound effect is cleared.
- CORE_ENTRY updated to 1.9.27. Synchronized CORE, Combat, Combat Flow, Mercenary, Interface dossiers and root changelog.

## 2026-12-24

### Mercenary Combat Stim rifle-color skull glyph
- Added a skull glyph to the Combat Stim Discipline tab.
- The glyph follows the rifle’s retained elemental state: red when the rifle is red (Fire), blue when the rifle is blue (Ice), and neutral gray before an elemental shot has been fired.
- The glyph is presentation-only; it reads the existing Bullet Arts rifle state and does not change combat behavior.
- Interface Authority version: 1.26.15. Updated the Interface and Mercenary dossiers. Source-level checks only; no browser visual or in-game test was performed.

### Mercenary Adrenaline ammunition and red-rifle stacking
- Clarified the existing 0 MP cost and 2-turn cooldown: normal use prepares for one Player turn before casting; red-rifle instant casting and cooldown override remain unchanged.

- Every completed Adrenaline cast consumes one Bullet Arts round. The normal preparation turn does not consume the round; the subsequent cast does.
- Adrenaline's Class Ability damage bonus remains active only while at least one Bullet Arts round remains and is removed immediately when the magazine reaches zero, regardless of which action spent the final round.
- Red (Fire) rifle casts remain instant and override Adrenaline cooldown. Each red-rifle cast adds +1 damage to Class Abilities, stacking to a maximum of 4×. Non-red casts provide the standard +1 damage effect.
- Adrenaline no longer expires on a fixed turn timer; its lifetime is governed by remaining Bullet Arts ammunition.
- Updated CORE_ENTRY to 1.9.26 and synchronized the Mercenary, Player, Combat, Combat Flow, CORE, and Interface dossiers. Source-level checks only; no in-game combat test was performed.


### Mercenary runtime dossier audit

- Re-audited the non-UI/UX gameplay and CORE dossiers affected by the Mercenary Combat Stim / Bullet Arts runtime changes: CORE, Combat, Combat Flow, Player, and Mercenary.
- Confirmed the Adrenaline preparation/red-rifle override, Sedative ammunition tiers, blue-rifle bullet consumption and miss-penalty suppression, and existing Combat Stim / Bullet Arts discipline boundaries are consistently documented.
- Corrected CORE's current CORE Entry version reference from 1.9.21 to 1.9.25. Historical feature-version references were retained as historical records.
- UI/UX dossiers were excluded from this audit. No gameplay code changed; documentation consistency only.


### Mercenary Combat Stim and rifle-state interactions

- Adrenaline normally consumes one Player turn to prepare and becomes available to activate on the next Player turn. It then grants +1 damage to Class Ability actions for the following Player turn and starts its two-turn cooldown.
- A red (Fire) rifle removes Adrenaline preparation time and permits instant activation even while its cooldown is active, overriding that cooldown.
- Sedative success chance now scales with remaining Bullet Arts ammunition: Low 20% at 1 or fewer bullets, Medium 40% at 2, High 65% at 3 or more.
- A blue (Ice) rifle removes Sedative's missed-turn penalty and spends one Bullet Arts round on every attempt, whether successful or not.
- Updated CORE_ENTRY to 1.9.25 and Interface Authority to 1.26.14. Updated Mercenary, Player, Combat, Combat Flow, CORE, and Interface dossiers. Source-level validation only; no in-game combat test was performed.

### Mercenary conditional elemental Grenades

- Replaced the always-available Grenade command with a conditional loaded-grenade action. Two consecutive successful Fire Shots load an Incendiary Grenade; two consecutive successful Ice Shots load a Stasis Grenade. Four consecutive matching shots fully charge the corresponding grenade.
- Incendiary Grenade deals 3 immediate damage and 1 damage per turn for 2 turns. Stasis Grenade deals 4 immediate damage and drains 1 enemy MP per turn for 3 turns. Full charge doubles grenade damage; Stasis MP drain remains 1 per turn.
- Grenade launch costs 0 MP, affects all living enemies, clears all remaining Bullet Arts rounds, and makes Craft Bullet unavailable for the next 2 Player turns.
- Added persistent shot-streak state, enemy Stasis MP-drain resolution, post-grenade Craft Bullet lockout, and conditional Combat-menu presentation. The Bullet Arts tab continues to contain only its rifle/bullet graphics and Craft Bullet.
- Updated CORE_ENTRY to 1.9.24 and Interface Authority to 1.26.13. Updated the Mercenary, Player, Combat, Combat Flow, CORE, and Interface dossiers. Source-level checks only; no browser visual, interaction, or in-game combat test was performed.

### Mercenary Combat actions and Discipline presentation separation

- Restricted the Mercenary Player Combat action menu to its baseline Shoot, Grenade, and shared Guard actions. When at least one Bullet has been crafted, Fire Shot and Ice Shot become conditional Combat actions and replace normal Shoot; at zero ammunition, normal Shoot returns.
- Removed Adrenaline, Sedative, Craft Bullet, and all Bullet Arts rifle/receptacle graphics from the Player Combat action menu.
- Kept Adrenaline and Sedative exclusively in the Combat Stim Discipline tab.
- Restricted the Bullet Arts Discipline tab to the rifle silhouette, four bullet receptacles/current bullet state, and Craft Bullet. Fire Shot and Ice Shot are no longer displayed as Discipline-tab commands.
- Updated Mercenary, Player, Combat, CORE, and Interface dossiers to state the same presentation and availability contract.
- Interface Authority version advanced to 1.26.12. Source-level checks only; no browser visual, interaction, or in-game combat test was performed.

## 2026-12-24 — Repository-wide Player and combat dossier audit

- Standardized the Player Discipline construction across all six class dossiers: each class-catalogued Discipline is a peer tab in the fixed sidebar. Dosa remains the proof of concept; Mystic Arts and Dog's Discipline are separate tabs, while Occultism/Purification remain within Mystic Arts.
- Refreshed all eight Spellbook dossiers to remove obsolete statements that the Dog's Discipline Transfer interface was pending. Transfer presentation is available and remains separate from READ acquisition.
- Updated Melancholy's Quickstep record: its 4-tile forward-warp effect exists in the Skill Ledger, but no Player Spell execution route is registered, so it remains unavailable.
- Added an explicit source-to-dossier discrepancy register covering retired Mercenary skill registrations, Quickstep execution coverage, Hunter Hound's inconsistent discipline/Companion classification, and Dissonance target scope.
- No gameplay behavior was changed during this documentation audit. Runtime discrepancies remain open for design confirmation and coordinated implementation.

## 2026-12-24 — Shared Player Discipline construction

- Standardized the Player process: Character Select selects the class; the class catalogue supplies its class abilities and named Disciplines; each Discipline is presented as its own peer tab in the fixed Discipline sidebar.
- Used Dosa as the proof of concept: Mystic Arts and Dog's Discipline remain separate tabs, with Occultism/Purification composed within Mystic Arts. Hunter's Hound status remains a separate Companion panel.
- Updated Interface Authority to generate peer Discipline tabs from the shared class catalogue. Mercenary has separate Combat Stim and Bullet Arts tabs, including the existing rifle silhouette and four ammunition receptacles within Bullet Arts. Brawler, Gambler, and Soul Etcher follow the same one-tab-per-Discipline construction.
- Updated the Player and Interface dossiers. Interface Authority version: 1.26.11.
- Source-level inspection only; browser visual/interaction and live gameplay testing were not performed.

## 2026-12-24 — Standardize the Player Discipline process

- Corrected the Player process to use one invariant class construction: Character Select selects the class, the class catalogue supplies its Disciplines, and each Discipline receives its own peer tab in the fixed sidebar.
- Recorded Dosa as the proof of concept: Mystic Arts and Dog's Discipline are separate tabs; Occultism and Purification remain composed within the Mystic Arts design. Hunter's Hound status is a Companion panel, not a Player Discipline.
- Applied the same construction rule to Mercenary, Brawler, Gambler, and Soul Etcher. Class differences determine tab count, labels, and content—not a different Player process.

## 2026-12-24 — Mercenary Bullet Arts visual refinement

- Replaced the approximate CSS rifle and bullet shapes with inline SVG vector graphics: a side-profile sniper rifle with stock, receiver, scope, grip, barrel, and detail lines, plus four individual cartridge glyphs seated in recessed receptacles.
- Loaded rounds render in illuminated brass/gold; empty wells remain dark. The rifle retains its neutral, red Fire Shot, or blue Ice Shot presentation according to the last elemental shot fired.
- Kept the graphics presentation-only and data-driven from the existing encounter-local Bullet Arts count; no image asset, ammunition inventory item, or gameplay authority was added.
- Updated the Interface Authority and Mercenary, Player, Combat, Combat Flow, and CORE dossiers. Interface Authority version: 1.26.10.
- Source-level markup/CSS checks only. Browser rendering/responsive visual inspection and live gameplay testing were not performed.

## 2026-12-24 — Mercenary Bullet Arts and Combat Stim

- Replaced the previous Mercenary Combat Stim and Bullet discipline loadouts with Adrenaline / Sedative and Craft Bullet / Fire Shot / Ice Shot.
- Added encounter-local abstract Bullet Arts state with a hard capacity of four. Craft Bullet sacrifices the Player turn, has a 40% chance to craft two, and is hidden at capacity.
- Fire Shot and Ice Shot share the Bullet Arts supply. Both are available while at least one bullet remains; normal Shoot is hidden during that time and returns at zero. Fire Shot deals 2 damage and has a 65% Burn chance for 2 turns; Ice Shot deals 1 damage and has a 40% Freeze chance for 2 turns.
- Added a sniper-rifle silhouette and four recessed bullet receptacles to the combat menu. Crafted rounds fill receptacles with gold glyphs; the rifle retains red/blue color based on the last elemental shot fired.
- Revised Adrenaline to grant +1 damage to all Class Ability actions for the following Player turn (0 MP; 2-turn cooldown).
- Added Sedative (0 MP; 40% success): successful subdual defeats an eligible target and creates a Tarot; a miss forfeits the next Player turn. Bosses and Stalkers are excluded.
- Updated Combat Actors, Player Class Combat Authority, CORE_ENTRY, Interface Authority, the Mercenary dossier, and the related Player, Combat, Combat Flow, CORE, and Interface dossiers.
- Versions: CORE_ENTRY 1.9.23; Combat Actors 1.2.5; Player Class Combat Authority 1.2.2; Interface Authority 1.26.9.
- Source-level verification only. No browser visual test or live gameplay test was performed.

## 2026-12-25 — Reset Run clears Talk presentation

- CORE_ENTRY version: **1.9.22**.

- Corrected the CORE reset transaction to clear Interface Authority's active Talk encounter as well as CORE's Talk encounter record. Reset Run can now leave a Talk encounter without stale Talk UI remaining over the reset instance; Return to Main Menu uses the same cleanup before its refresh.
- Synchronized the CORE, Combat, and Combat Flow dossiers with the Talk cleanup.
- The existing battle, Gameplay State, World, encounter, manifestation, Charm, and battle-local reset behavior remains unchanged.

## 2026-12-25 — Options dropdown dossier and gameplay lifecycle synchronization

- Synchronized the CORE, Gameplay State, World, Combat, Combat Flow, Player, Movement Input, Interface, and Service Panel dossiers with the direct-entry **OPTIONS** tray dropdown.
- Documented the distinct gameplay contracts for **Reset Run** (retain the active instance and restore its authored start without browser reload) and **Return to Main Menu** (fresh-session reset followed by application refresh/reload). Both require confirmation and can clear an active battle; No preserves the run.
- Verified the existing CORE_ENTRY handlers for `session.resetRun` and `session.returnToMenu`, including battle, Gameplay State, World, encounter, manifestation, Charm, cooldown, and companion-turn cleanup. The gameplay command paths already implement the required behavior, so no duplicate reset authority or speculative gameplay logic was added.
- Corrected the Service Panel design dossier, which still described Options as a placeholder.
- Source-level contract checks only; browser dropdown interaction and live gameplay reset tests remain outstanding.

## 2026-12-25 — Options service-tray dropdown correction

- Moved the dropdown trigger to the existing **OPTIONS** service-tray button. Pressing that button now exposes the five entries directly beneath it; the Options panel no longer contains a second dropdown button or nested entry list.
- Selecting an entry closes the tray dropdown and opens its content in the service pane. Return to Main Menu and Reset Run retain their Yes/No confirmations; Audio and Visual remain TBD; Controls retains the technical reference.
- Replaced the previous purple-gradient styling with the existing interface's dark panel, muted text, gold accent, border, and hover treatment.
- Updated Interface Authority to 1.26.9 and synchronized the Interface dossier. Source-level syntax and interaction checks only; browser visual/interaction and in-game testing were not performed.

## 2026-12-24 — Options dropdown and tab submenus

- Replaced the flat Options action grid with a dropdown containing the five defined entries: Return to Main Menu, Audio: TBD, Visual: TBD, Controls, and Reset Run.
- Selecting an entry closes the dropdown and opens that entry's submenu. Audio and Visual show TBD placeholders; Controls shows the technical control reference; Return to Main Menu and Reset Run show their existing Yes/No confirmations.
- Preserved the existing session return and current-instance reset actions.
- Updated Interface Authority to 1.26.8 and synchronized the Interface dossier.

## 2026-12-24 — Dog's Discipline and Occultism redesign; Brace / Hibernate correction

- Rebuilt Dog's Discipline to present Brace, the Form 13 Transfer interface, and a live Hibernation recovery display. While hibernating, it shows Dog's current HP, a wolf-silhouette portrait filled with bright purple, and remaining combat turns or successful world movement steps until 50% MAX HP.
- Moved Fuse Tarots out of Dog's Discipline and into Mystic Arts → Occultism as a third round-style button beside Embalm and Create Tarot. It opens a compact two-slot interface in the Occultism half of the Mystic Arts wheel, preserving the existing 50/50 fusion transaction.
- Removed only Fuse Tarots from Dog's Discipline. Restored and retained the Form 13 Transfer interface in Dog's Discipline; its existing Gameplay State/CORE transaction remains unchanged.
- Brace now costs 1 Dog MP, has a two-turn cooldown and two-turn duration, and redirects all enemy aggro without reducing incoming damage. While active, it has a 40% Medium Chance to leave Dog at 1 HP after a fatal hit. If the check fails, Swipe resolves immediately before Hibernate.
- Hibernate begins when Dog reaches 0 HP. In combat, Dog recovers 25% MAX HP per Dog turn and revives at 50% MAX HP with an immediate free Swipe. Outside combat, he recovers 1 HP per successful world movement step and revives at 50% MAX HP without an automatic action.
- Updated CORE, Skill Execution, Dog Combat, Skill Ledger, Interface, Dog, Combat, Combat Flow, Player, Gameplay State, and CORE dossiers.
- Runtime versions: CORE_ENTRY 1.9.21; Dog_COMBAT_AUTHORITY 1.2.1; SKILL_EXECUTION_AUTHORITY 1.1.8; INTERFACE_AUTHORITY 1.26.5.
- Source-level JavaScript syntax checks and static interaction-path assertions passed; browser and in-game gameplay testing have not been performed.

- Removed the active-battle restriction from Return to Main Menu; the session reset now clears an in-progress battle before returning to the menu.
## 2026-12-24 — Options controls reference completion
- Added the concrete keyboard and Eye control mapping to the Movement Input dossier and linked it to the in-game Options → Controls reference.
- Made the Controls entry scroll directly to its reference section in the Options pane.

## 2026-12-24 — Options panel and run reset
- Added the in-game Options service panel with separately confirmed Return to Main Menu and Reset Run actions.
- Reset Run resets battle, gameplay, world position/state, encounter counters, manifestations, Charm registrations, and battle-local state to the current instance beginning without returning to the Main Menu.
- Added the technical Controls reference using current World Instance mappings and documented movement locks.
- Audio and Visual remain visible as disabled TBD entries; no unsupported settings were invented.
- Interface Authority version: 1.26.4. Source syntax and interaction checks pending.

## 2026-12-24 — Dog fatal Hibernate, Brace counter, and recovery

- Fatal damage or reaching 0 HP now always enters Hibernate; the obsolete 75% Brace survival roll and below-2-HP trigger are removed.
- Brace remains a free Dog's Discipline ability with a two-turn cooldown and one-turn duration. It redirects enemy attacks and halves incoming damage. A fatal hit during Brace triggers Swipe before Hibernate. If Dog survives Brace expiration, he heals half the damage received during that Brace, rounded down.
- During combat Hibernate restores 25% of MAX HP per Dog turn. Dog cannot attack while hibernating; reaching 50% MAX HP immediately revives him and triggers a free Swipe.
- If combat ends before revival, Dog recovers 1 HP per successful world movement step. Reaching 50% MAX HP revives him outside combat without an automatic attack.
- Battle and Turn Authorities retain a zero-HP hibernating Dog as a recoverable Companion, including when a new encounter begins before his recovery is complete.
- Updated CORE, Skill Execution, Battle, Turn, Dog, Combat, Combat Flow, Player, and Gameplay State/CORE dossiers.
- Runtime versions: CORE_ENTRY 1.9.20; BATTLE_AUTHORITY 1.1.1; TURN_AUTHORITY 1.3.2; SKILL_EXECUTION_AUTHORITY 1.1.7.
- Static source assertions passed; browser and in-game gameplay tests have not been performed.

## 2026-12-24 — Area Transition portal contact behavior

- Area Transitions now behave as paired portals. A successful movement step onto either authored endpoint tile transports the Player to the opposite endpoint, regardless of approach direction; same-map pairs need no separate destination assignment.
- Same-map portal travel uses a direct Player position handoff, preserving the current World and map-local state. Explicit cross-map destination assignments remain supported, while UP/DN stairs retain their existing facing-sensitive activation. If a portal endpoint overlaps a stair tile, the portal contact takes priority.
- Removed the misleading connecting line from the runtime world and Designer preview; both portal endpoints remain visible as separate tile markers.
- Updated CORE, World, Dungeon Map Designer, MAPS README, and Dungeon Builder changelog. Runtime versions: CORE_ENTRY 1.9.19; WORLD_AUTHORITY 1.13.0; WORLD_INSTANCE 1.7.2.
- Source-level contract checks only; browser visual and in-game portal traversal tests remain outstanding.

## 2026-12-24 — Physical Bosses and condition-driven Stalker ambushes

- Boss markers now instantiate a generated physical Boss Yōma model in the authored room and register a contact-triggered battle. The map model remains in exploration while the normal battle presentation supplies the combat participant.
- Stalker markers no longer register as proximity/contact manifestations. They are invisible room-condition triggers: 11 successful movement steps inside the marked room produce an Event Log warning; the next successful step starts the ambush regardless of direction or room exit. Turning and blocked movement do not count.
- Added the Stalker (Mimic Chest) marker option. It places a decorative, non-interactive chest model and logs a subtle uncanny hint on first room entry; it does not reveal a threat or create a normal loot chest.
- After a non-Talk battle resolves in a room containing a Stalker marker, runtime independently rolls Low Chance (20%) for an immediate Stalker follow-up. Follow-up battles do not recursively chain, and the room-step ambush state remains independent.
- Canonical probability tiers: Low 20%, Medium 40%, High 75%, Inevitable 100%.
- Updated CORE, World, Yōma, Combat Flow, Geometry, Dungeon Builder, Designer schema, and MAPS documentation. Runtime versions: CORE_ENTRY 1.9.18; WORLD_AUTHORITY 1.12.0; WORLD_INSTANCE 1.7.1; YOMA_MANIFESTATION_AUTHORITY 1.2.0; DUNGEON_BUILDER 1.5.1.
- Static source/schema review only; browser visual and in-game behavior tests remain outstanding.

## 2026-12-24 — Dog's Discipline: Brace and Hibernate

- Moved Brace out of Dog's innate combat abilities and into the dedicated Dog's Discipline tab; added Hibernate there as an automatic Discipline trait. Neither appears in Dog's combat skill menu.
- Brace is free, has a two-turn cooldown and duration, redirects enemy attacks to Dog, halves incoming damage, and grants a 75% chance to survive a fatal hit at 1 HP.
- Hibernate now triggers whenever Dog remains alive but falls below 2 HP, including when a skill's HP cost crosses the threshold. Dog skips two complete Companion turns without attacking or healing, then automatically awakens and uses Swipe without paying Swipe's normal HP cost.
- Applied aggro redirection, damage reduction, fatal-survival roll, and Hibernate trigger to both CORE direct damage and Skill Execution damage paths. Updated enemy target selection so enemy actions prioritize Dog while Brace is active.
- Removed the old Hibernation HP regeneration and manual Dosa Purification Awaken / Hidden Potential recovery loop.
- Removed the obsolete Purification Awaken command and its class-catalogue entry; updated Dosa and Player references so the retired recovery route is no longer offered.
- Updated Dog Combat Authority, Gameplay State, CORE, Skill Execution, Interface, Dog, Combat, Combat Flow, Player, and Gameplay State dossiers.
- Runtime versions: CORE_ENTRY 1.9.17; Dog_COMBAT_AUTHORITY 1.2.0; GAME_STATE_AUTHORITY 1.5.4; SKILL_EXECUTION_AUTHORITY 1.1.6; INTERFACE_AUTHORITY 1.26.3.
- Source-level review and repository diff verification performed; browser and in-game gameplay testing were not performed.

## 2026-12-24 — Exploration Eye dossier synchronization

- Synchronized the CORE, World, Spatial, Rendering, Movement Input, Combat, Combat Flow, Player, Gameplay State, Interface, and Service Panel dossiers with the current Eye HUD.
- Removed obsolete planned/implemented Compass descriptions: the Eye is free-floating, with no circular background, graduated band, degree marks, ordinal labels, or numeric bearing display. A single N/E/S/W cardinal letter appears directly beneath it.
- Recorded the contextual tooltip contract consistently: hidden by default, shown only while a registered inspectable target is under the Eye's center ray, and hidden again when no target is in view.
- Clarified that camera heading/readout is separate from Player movement facing; existing free-look limits, spring return, observation range/line-of-sight, movement lock, Combat/Talk unavailability, and Inspect/minimap separation remain unchanged.
- Documentation-only synchronization; runtime implementation remains Interface Authority 1.26.2.

## 2026-12-24 — Free-floating Eye HUD and contextual observation tooltip

- Removed the circular Compass background, graduated dial, tick marks, ordinal labels, and degree bearing display. The Eye remains free-floating at its existing screen position with its existing drag/free-look and spring-return behavior unchanged.
- Added a single cardinal direction letter (N, E, S, or W) directly beneath the Eye. It follows camera heading, including temporary Eye look, without changing Player movement facing.
- The observation tooltip is hidden unless the Eye's center ray currently intersects a registered inspectable object; it disappears when no inspectable target is under view. It continues to show the target's live description and does not write to the Event Log or Gameplay State.
- Preserved the three-tile raycast, line-of-sight, registered target set, movement lock, and Combat/Talk unavailability. Existing Inspect and the World Map minimap are unchanged.
- Interface Authority version: 1.26.2. Source-level syntax and UI contract checks passed; browser visual/pointer and in-game testing remain outstanding.

## 2026-12-24 — Decoded logical map-selection previews

- Replaced the Main Menu map selector’s raw BMP image preview with a canvas rendered from `DUNGEON_BUILDER` decoded map data. Terrain and edge markings use the same parser and strict palette validation as runtime map loading.
- Loaded the selected map’s manifest-declared `.mapdata` or `.objects.json` sidecar through shared parser functions and overlaid authored object placements, Player start position/facing, and transition markers/lines.
- Preserved map catalogue discovery, selected-map confirmation, and Start Game launch behavior. Invalid images or sidecars show a preview error rather than a misleading raw image.
- Interface Authority version: 1.26.1. Source syntax and parser-backed static checks passed; browser visual/interaction and in-game start-flow testing remain outstanding.

## 2026-12-24 — Compass and Eye exploration instrument implementation

- Added a circular HUD Compass beneath the top Service tray with 72 graduated tick marks, cardinal/ordinal labels, and a continuously updated numeric camera bearing.
- Added the central draggable Eye socket. Dragging changes camera yaw within ±30° and pitch within ±45° without changing Player position, grid facing, movement steps, or encounter progress. Releasing returns the Eye to center and eases the camera back to Player-forward over 260 ms.
- World Instance owns a read-only center-screen observation raycast limited to three world units/tiles, respecting visible line-of-sight blockers, and a registry for Object3D targets. Authored torches, loot chests, and locked doors provide live descriptions; Interface updates the Eye tooltip without writing to the Event Log or Gameplay State. World Authority exposes registration/removal for future world-object authorities.
- Movement and turning are rejected while the Eye is held or returning. Position handoff/reset clears look offsets. Battle movement locking releases the Eye; Interface hides the Compass throughout active battle phases, including Talk encounters.
- CORE declares World Authority as an Interface dependency. Existing Inspect behavior, World Map minimap, movement step accounting, and encounter logic remain unchanged. No objective/quest/destination markers or automatic enemy radar/tracking were added.
- Updated World, Interface, CORE, Spatial, Rendering, Movement Input, Player, Combat, Combat Flow, Gameplay State, and Service Panel dossiers.
- Source syntax/static contract checks passed. Browser visual, pointer interaction, camera orientation, raycast-range, occlusion, and in-game combat-transition tests remain outstanding.

## 2026-12-24 — Compass and Eye navigation design boundary

- Audited the current World, Interface, Player, and CORE integration paths before the Compass/Eye design proceeds. The prototype currently has no HUD Compass, Eye control, objective-marker system, destination guidance, or enemy-radar/tracking implementation to remove or modify.
- Recorded the Compass as the Eye's central socket and graduated directional instrument: cardinal/ordinal bearings, symmetric degree tick marks, and camera-look orientation independent of Player movement facing.
- Recorded the Eye's pull-out free-look, spring return to center/forward view, three-tile object observation range, live tooltip (not Event Log) behavior, and Combat unavailability. Proposed 45-degree vertical and 30-degree left/right limits remain provisional.
- Explicitly excluded objective/quest/destination markers and automatic enemy tracking/radar. Skyrim remains a reference for compass orientation and spatial presentation only; no additional location/discovery marker behavior is assumed.
- Clarified that the existing World Map minimap, in-world diagnostic transition cylinders, and forward-facing Inspect registry are separate systems and retain their current behavior.
- Updated the World, Interface, and Player dossiers. No runtime code was changed because no prior Compass/Eye or objective-marker logic exists in the current source. Source audit/documentation consistency checks only; no browser or in-game testing applies to this design-only pass.

## 2026-12-24 — Snappy grid movement with visual interpolation

- Added a 120 ms smooth ease-in/ease-out visual translation for successful one-tile movement in World Instance. The Player's logical tile changes immediately; collision validation, successful-step recording, Spellbook movement effects, encounter modifiers, and encounter/manifestation callbacks retain their existing once-per-step timing.
- Movement and turning inputs are ignored while the visual step is in progress, preventing overlapping steps. Stationary turns remain immediate. The interpolation finishes by snapping the rendered World to the exact destination; explicit Player position handoffs and session resets cancel any in-flight interpolation and snap immediately.
- Kept interpolation in World Instance. Spatial Grid/Collision/Movement and Gameplay/encounter authorities retain their existing ownership and discrete step contracts.
- World Instance version: **1.6.6**. JavaScript syntax parsing and static contract checks passed; browser visual and in-game movement/encounter testing remain outstanding.

## 2026-12-24 — Tile-sized staircases and continuous Stairs Tool stamping

- Resized runtime UP/DN staircases to fit a single 1×1×1 tile volume. Three graduated treads each occupy one-third of the tile run, and both models have matching-color banisters on both sides. UP remains blue and DN remains green; transition pairing/activation is unchanged and the stair geometry remains passable.
- Updated the Dungeon Map Designer stair preview and Stairs Tool: one stamp creates one tile segment; dragging across tiles or clicking an orthogonally adjacent tile extends the run. Each segment receives its own generated counterpart on the adjacent floor; non-adjacent stamps start separate runs.
- World Instance version: **1.6.5**. Source-level syntax and structural checks only; browser visual and in-game traversal testing remain outstanding.

## 2026-12-24 — Transition point runtime visibility markers

- Added purple, visual-only CylinderGeometry markers to every authored transition point in World Instance. Stair transitions receive one marker; Area Transitions receive markers at both endpoints.
- Each cylinder is 0.8 units in diameter within its 1-unit tile and 3.5 units high, with its base at floor level and top at the ceiling boundary. Markers are deliberately excluded from movement occupancy and placement obstacles.
- Added `getTransitionMarkers()` and transition-point marker counts to the World Instance runtime inspection API. Invalid points without a corresponding floor tile are skipped with a warning.
- World Instance version: **1.6.4**.
- Updated the World and Geometry runtime dossiers. Static source checks passed; browser and in-game visibility/movement testing remain to be performed.

## 2026-12-24 — Dog Brace, Hibernation, and Awaken runtime integration

- Implemented Dog Brace as a free Companion stance with a two-turn cooldown and one-turn protection window. Fatal damage during the active window leaves Dog at 1 HP and records persistent Hibernation in both CORE damage resolution and the shared Skill Execution Authority damage path.
- Hibernation preserves Dog's Form and passive effects, prevents active actions while allowing passive turn effects to resolve, and restores 1 HP per Dog turn up to 50% maximum HP without automatically waking him. Dosa Purification Awaken requires at least 40% maximum HP; at full HP it forces an unblockable, unavoidable Roar for 2 damage plus the Player's missing HP to each living enemy, stuns enemies for two turns, and stuns the Player for one turn.
- Fatal damage without Brace defeats Dog at 0 HP. Removed the BARGAIN command, interface control, Help entry, and Skill Ledger rule. No automatic post-victory recovery was added; the planned map recovery room remains future work.
- Added the conditional Awaken action to the Purification interface and Dog Hibernation status to the Companion panel. Corrected the interface's disabled-state polarity so Brace and Awaken are enabled only when their requirements are met. Updated Dog, Combat, CombatFlow, Player, Dosa class, all class-specific Player, Accessories, and Interface dossiers alongside the runtime and Help reference. Source-level checks passed; browser and in-game testing were not performed.

## 2026-12-24 — Dog Brace, Hibernation, and Awaken rules

- Updated the Dog dossier with Brace (0 MP, 2-turn cooldown, 1-turn duration), fatal-damage interception at 1 HP, Hibernation behavior, and the Dosa Purification Awaken ability with its full-HP Hidden Potential effect.
- Clarified the distinction between Brace-protected Hibernation and actual defeat at 0 HP. Hibernation preserves Dog's Form and passives, prevents active attacks, and regenerates 1 HP per Dog turn to 50% maximum HP without automatically waking him. Awaken requires at least 40% maximum HP; at full HP it forces an unblockable, unmissable Roar, deals 2 + the Player's missing HP to each living enemy, stuns enemies for 2 turns, and stuns the Player for 1 turn.
- Removed the obsolete Dog resurrection design from the Dog and Player dossiers. Dog remains defeated at 0 HP; victory does not restore him. The future map-based special recovery room remains undesigned.
- Synchronized the Combat and Combat Flow dossiers with the same defeat, Hibernation, and Awaken rules.
- Runtime audit: Brace, Hibernation, and Awaken are not implemented in the current CORE, Gameplay State, Dog Combat, Turn, or Skill Execution authorities. The legacy resurrection command remains in runtime and requires a separate implementation/removal pass. No runtime code or UI was changed in this documentation pass. No gameplay tests were run.

## 2026-12-24 — Cursed Pot cost and curse timing revision

- Increased Cursed Pot's combat-turn payment from 100 to 1,000 Gold for each of its first two turn resolutions.
- Its curse now triggers once immediately when a 1,000-Gold payment cannot be made, or when the second-turn limit is reached even if the second payment succeeds. It still departs after the second resolution.
- Updated CORE runtime, Charm Yōma profile metadata, and the CORE / Combat / Combat Flow / Charm Yōma dossiers.
- Runtime versions: CORE_ENTRY 1.9.13; CHARM_YOMA_PROFILE 3.1.3.
- Source verification passed: the modified Cursed Pot runtime block and Charm Yōma profile parse successfully; static checks confirm the 1,000-Gold payment, immediate unpaid trigger, second-turn fallback trigger, one-time curse guard, and departure after two resolutions. No browser or in-game combat test was performed.

## 2026-12-24 — Charm Invoke, Spectre encounter protection, and Cursed Pot payment

- Added a profile-driven **INVOKE** action to physical Charm Inventory entries only when the summoned Yōma defines an outside-combat effect. Invocation consumes one durability use immediately through Gameplay State; carrying a Charm alone does not activate its field effect. Master Charms retain unlimited durability.
- Replaced Spectre's stationary cloak placeholder with Inventory Invoke: random-encounter threshold progress is reduced to 25% for six successful movement steps. World Authority applies the active encounter-step modifier multiplicatively with existing movement-condition modifiers.
- Implemented Cursed Pot's 100-Gold cost at each of its first two combat-turn resolutions. If the full cost cannot be paid, its random-target curse triggers; otherwise the payment is collected without triggering the curse. Cursed Pot departs after two resolutions.
- Removed the Charm Yōma **ACT** label/ability. END TURN resolves the profile action, while GUARD remains selectable; passive traits remain continuously active without manual activation.
- Updated Charm Yōma, Combat, Combat Flow, Gameplay State, World, Interface, and CORE dossiers.
- Runtime versions: CORE_ENTRY 1.9.12; GAME_STATE_AUTHORITY 1.5.3; WORLD_AUTHORITY 1.10.0; CHARM_YOMA_PROFILE 3.1.2; INTERFACE_AUTHORITY 1.25.24.
- JavaScript syntax checks passed for all six changed runtime modules (module wrappers and `import.meta` references normalized for the check). Static checks confirmed the Inventory Invoke command pattern, profile-driven Invoke eligibility, immediate durability transaction exports, and the World encounter-step modifier hook. A Gameplay State harness passed finite-Charm breakage and unlimited Master Charm durability checks. No browser or in-game test has been performed.

## 2026-12-24 — Charm Yōma combat action and passive integration

- Connected Raven's registered skills to the Companion action: it uses Needle Rain against multiple living enemies and Snipe when one remains, with a basic-attack fallback if Snipe cannot be paid. These actions run through Skill Execution and receive the existing HUMANITY, Mark, and Sad Flute modifiers.
- Added the missing ACT / END TURN command to the automatic Charm Yōma turn menu. Guard remains player-selectable; passive-only Yōma can end their slot without an attack. Inugami retains its automatic Gnash / conditional Devour behavior.
- Applied Sad Flute's damage doubling to executable Companion skills, not only CORE's direct damage path. Implemented Cursed Mirror's double-Gold kill reward using its profile multiplier.
- Aligned Cursed Pot's damage and departure profile triggers with its actual round-end runtime counter. Its separate per-combat-turn Gold cost remains unimplemented because the amount is still TBD; Spectre's outside-combat cloak remains unimplemented because its effect is unspecified.
- Updated CORE, Skill Execution, Charm profiles, Interface Authority, and the Combat / Combat Flow / Charm Yōma / CORE / Interface dossiers. Runtime versions: CORE_ENTRY 1.9.11; SKILL_EXECUTION_AUTHORITY 1.1.3; CHARM_YOMA_PROFILE 3.1.1; INTERFACE_AUTHORITY 1.25.23.
- Source-level verification only; no browser or in-game combat test was performed.

## 2026-12-24 — Remove automatic post-combat Companion recovery

- Removed the victory-time recovery transaction for persistent Companions from CORE_ENTRY. Dog and Hunter's Hound no longer return at 1 HP after a successful battle.
- A persistent Companion defeated at 0 HP remains defeated after combat. Hunter's Hound's existing human-form Eat behavior while at 0 HP during an encounter is unchanged. Dog's separate Brace/Hibernation and BARGAIN rules are not altered by this change.
- Updated Combat, Combat Flow, Dog, and Interface Help so the documented rules match the runtime.
- Recorded the intended replacement as future work: a special recovery room placed on the world map. Its identity, placement, access, and recovery behavior remain undesigned and unimplemented.
- Source-level consistency checks only; no in-game battle or map-room test performed.

## 2026-12-24 — Remove Lucky Tarot from Nurikabe demands

- Removed `lucky_tarot` from Nurikabe's randomized demand pool. Its remaining demands are a randomly selected specific Spellbook, a regular Tarot, or a Yōma Charm.
- Old Hag demand options and Lucky Tarot functionality for fusion, feeding, and other systems are unchanged.
- Updated CORE_ENTRY, Combat Flow, Combat, and this changelog. Source-level verification only; no in-game Talk encounter test performed.

## 2026-12-24 — Dungeon keys are single-use

- Corrected the locked-door success transaction: after World Authority confirms that the selected matching key opened the inspected door, CORE removes that exact Inventory item through Gameplay State's `removeCollectionItem` operation.
- All keys are single-use and destroyed after a successful unlock. Wrong keys and cancelled selections are not consumed. A failed door unlock does not consume the key.
- CORE_ENTRY version: 1.9.9. Updated CORE, Gameplay State, Player, Combat, Combat Flow, Interface dossiers, and this changelog.
- Source-level syntax and transaction-order checks only; no in-game test has been performed.

## 2026-12-24 — Explicit locked-door key selection

- Corrected locked-door interaction: Inspect now presents the door's configured description and asks whether to use a key. Yes opens Inventory in KEY-only selection mode; selecting the matching key unlocks the inspected door. No automatically turns the Player 180 degrees away from the door.
- Added an explicit `unlockDoor(doorId, keyType)` World Instance / World Authority operation. Movement attempts no longer auto-open doors, even when the Player carries a matching key.
- Gameplay State exposes its canonical key resolver for exact selected-item validation, including legacy Inventory records identified by exact item name. Wrong keys do not open doors or get consumed; matching keys remain reusable.
- Added the key prompt, key-only Inventory view, and **USE KEY** actions to Interface Authority. Updated CORE, World, Gameplay State, Player, Combat, Combat Flow, Interface dossiers, and this changelog.
- Runtime versions: CORE_ENTRY 1.9.8; WORLD_AUTHORITY 1.9.4; WORLD_INSTANCE 1.6.3; GAME_STATE_AUTHORITY 1.5.2; INTERFACE_AUTHORITY 1.25.22. The key-only Inventory view also classifies legacy keys by canonical key name when category/type metadata is incomplete.
- Source-level syntax and interaction-path checks only; no browser or in-game visual/movement test has been performed.

## 2026-12-24 — Dog's Discipline tab and Spellbook Transfer interface

- Added a dedicated **DOG'S DISCIPLINE** sidebar tab for Dosa runs, separate from Dosa's **MYSTIC ARTS** tab.
- Moved **FUSE TAROTS** under Dog's **TAROT SKILLS** section. The existing two-slot fusion layout, 50/50 skill preview, drag/drop behavior, and FUSE transaction remain unchanged; the former standalone panel route redirects to Dog's Discipline for compatibility.
- Added Dog's **TRANSFER** Spellbook slot. It is visibly greyed out until Form 13. At Form 13, physical Spellbooks can be dragged from Inventory into the slot without prior READ acquisition. Multi-Condition books present a selection prompt; replacing an equipped book presents Yes/No confirmation. Yes consumes the incoming book and destroys the old equipped book; No preserves both. Removed the old Inventory Spellbook context-menu Transfer action so the Dog's Discipline slot is the single UI entry point.
- Reused the existing Gameplay State equip transaction and CORE command protocol; no gameplay authority or transfer rules were duplicated. Updated the Dog Help article, Dog dossier, Combat Flow dossier, Interface dossier, and this changelog.
- Interface Authority version: 1.25.20. Source-level syntax and interaction-path checks only; no browser or in-game visual test performed.

## 2026-12-24 — Primary-stat damage scaling runtime integration

- Implemented the additive rule **Final Damage = Base Damage + (Relevant Stat × 0.10)** in CORE and Skill Execution Authority.
- Player Class Ability damage uses MIGHT; Player Discipline Ability damage uses SOUL; Companion-origin attacks and skills use HUMANITY. Player Spell damage is assigned to WIT, but none of the currently connected Player Spellbook Spells deals direct damage, so that category has no live damage-producing route yet.
- Applied the contribution once per damage instance before existing outgoing modifiers. Preserved the category through target redirection and Wild Instinct splash; multi-hit and area attacks resolve the bonus independently per hit. Supported damage-over-time effects use their originating category: Burn/Grenade Burn use MIGHT; Phosphorous Burn, Embalm, and 12 Chambers Judgement use SOUL.
- Corrected Companion attribution for Cursed Pot and Cursed Mirror damage so their attacks also receive HUMANITY; reflected Companion skill damage is attributed to the Companion that owns the Reflex effect. Enemy and environmental damage remain unaffected.
- Runtime versions: CORE_ENTRY 1.9.7; SKILL_EXECUTION_AUTHORITY 1.1.2. Updated the Player and Combat dossiers, Combat Flow, CORE, all six Player class dossiers, and this changelog. The prior documentation-only entry recorded the implementation gap; this pass closes that gap for the currently implemented damage routes.
- Source-level verification only; no browser or in-game damage test or deployment performed.

## 2026-12-24 — Correct Player primary-stat damage scaling rule

- Corrected the primary-stat rule: each stat inherently contributes to damage in its assigned category using an additive calculation: **Final Damage = Base Damage + (Relevant Stat × 0.10)**.
- WIT contributes to Player Spell damage; SOUL to Discipline ability damage; HUMANITY to Companion attacks/abilities; MIGHT to Player Class Ability damage. Other categories do not receive that stat contribution.
- Confirmed the arithmetic: stat 1 adds 0.1 damage; stat 10 adds 1; stat 20 adds 2. This is not a multiplier of base damage.
- Updated the Player dossier, Combat dossier, Main Menu Help → Player Stats, Interface Authority dossier, and this changelog. Interface Authority version: 1.25.19.
- Runtime audit found the current CORE and Skill Execution damage resolvers accept base damage and apply other modifiers but do not yet add the primary-stat contribution. No combat runtime code was changed in this documentation correction; runtime integration remains outstanding and must be implemented separately.
- Source inspection only; no in-game damage test or deployment performed.

## 2026-12-23 — Character Select, Player stats, and level-up dossier reconciliation

- Reconciled the repository dossiers with the Character Select and Help changes: shared Player Abilities belong in Help → Abilities; the four-stat profile is displayed in the Character Select class header beneath PLAYER CLASS//01; Help → Player Stats documents each stat and its damage category.
- Updated the Player dossier and all six Player class dossiers with the shared stat definitions: WIT (Spell damage), SOUL (Discipline damage), HUMANITY (Companion damage), and MIGHT (Class Ability damage). Stat scaling applies only where an individual ability definition specifies it; stats are not universal flat damage bonuses.
- Updated Gameplay State, Combat, and CORE dossiers with the authoritative level-up transaction: one random primary stat gains 1–3; maximum HP independently gains either 1 or 3; maximum MP independently gains either 1 or 2; current HP and MP refill to their new maxima. The existing XP threshold formula remains unchanged.
- Confirmed the runtime authorities already contain this behavior: INTERFACE_AUTHORITY 1.25.16, GAME_STATE_AUTHORITY 1.5.1, and CORE_ENTRY 1.9.6. This reconciliation updates documentation only; no gameplay code was changed.
- Documentation verification performed against the current main branch. No browser/in-game visual test or deployment performed.

## 2026-12-23 — Character Select, Help reference, and Player level-up growth

- Moved the shared Player Ability explanations out of the Character Select lower-right panel into Main Menu → Help → Player Abilities.
- Added Help → Player Stats with player-facing explanations of WIT, SOUL, HUMANITY, and MIGHT, their damage categories, primary-stat growth, XP threshold, and HP/MP progression. The reference clarifies that stats do not grant a universal automatic damage bonus; scaling applies only where an individual ability defines it.
- Moved the four starting primary stats into the Character Select class header, directly beneath the PLAYER CLASS index and alongside the selected character name/class title.
- Updated the Gameplay State level-up transaction: each level randomly adds either 1 or 3 maximum HP and independently either 1 or 2 maximum MP; current HP and MP refill to their new maxima. Existing random +1–3 increase to one primary stat and the existing XP threshold formula remain intact.
- Updated Interface Authority to 1.25.16, Gameplay State Authority to 1.5.1, and CORE Entry to 1.9.6. CORE reports each level's maximum HP/MP gains and full restoration in the combat log. Updated Player, Combat, Gameplay State, CORE, all six Player class dossiers, and this changelog.
- Source-level checks performed for the updated JavaScript and progression transaction; no browser/in-game visual test or deployment.

## 2026-12-23 — Companion victory recovery and Seal HP safeguard

- On successful battle victory, a defeated persistent Companion (Dog or Hunter's Hound) recovers at exactly 1 HP. This occurs after the battle is resolved as a victory and does not revive Companions during the encounter or after a party defeat.
- Summoned Charm Yōma are excluded; their survival and destruction continue to follow Charm rarity/durability rules. Explicit Companion destruction rules are also not overridden.
- Seal now requires at least 3 Player HP before casting. Below 3 HP, the command is rejected before MP is consumed, cooldown is started, or a success/miss roll occurs. At 3 HP or above, the existing all-current-MP cost, 40% success chance, 3-turn cooldown, target exclusions, and 1-HP miss penalty remain unchanged.
- Updated CORE Entry to 1.9.5 and Skill Ledger to 1.0.9. Updated Combat Flow, Combat, Player, Dog, CORE, and this changelog.
- Source-level verification only; no full repository build, browser/in-game test, or deployment.

## 2026-12-23 — Spellbook Condition timing and Dog Discipline integration

- Confused remains dormant after field READ acquisition and activates at the start of the next non-Talk combat encounter for its first 2 turns. READ during an active combat encounter activates it immediately; Talk encounters do not activate it.
- Temperance restores 1 MP and advances the randomized encounter movement threshold twice as fast on each of 4 successful movement steps. This is threshold progress, not a separate per-step probability roll. It expires after step four or immediately when an encounter begins while active.
- Replaced the former direct acquired-Condition Transfer route with a physical Spellbook equip transaction. READ acquisition is not required. A multi-Condition book returns explicit choices; Melancholy offers Befuddled or Confused, and the player equips exactly one.
- An occupied Transfer slot pauses for explicit Yes/No confirmation. Yes consumes the incoming physical Spellbook and destroys/replaces the old equipped Spellbook; No preserves both. The transaction and CORE command protocol are connected. The visual Dog Discipline tab, drag/drop interaction, and choice/replacement dialogs remain unimplemented.
- Runtime versions: Gameplay State 1.5.0; CORE Entry 1.9.4; Skill Ledger 1.0.8. World Authority remains 1.9.3; its existing encounter multiplier already advances threshold progress by the supplied multiplier.
- Updated Dog, Player, Combat, Combat Flow, Gameplay State, CORE, World, and all eight Spellbook dossiers that contain Conditions. Fuse Tarots retains its existing layout and behavior as a separate Dog Discipline capability.
- Targeted transaction harness passed for Melancholy's two choices, one-Condition equip, Confused's pending combat activation, No cancellation, and Yes replacement/consumption. Extracted transaction and CORE command branches passed Node syntax checks. No full repository build, browser or in-game UI test was run; no deployment.

## 2026-12-23 — Spellbook Condition runtime integration

- READ now activates a Condition immediately on the Player while retaining it in the acquired Condition collection. Defined movement-step and combat-turn durations advance in their corresponding contexts; expiry removes the Condition from the collection so it can be READ again. During battle, CORE refreshes the live Player and Dog participant markers immediately after READ or Transfer.
- Form 13 Transfer now moves only an already acquired Condition from the selected Spellbook into Dog's single slot, removes it from the Player collection, preserves its remaining duration, retains the physical Spellbook, and replaces the previous slot occupant. The equipped passive contributes only while Dog is present.
- Connected all nine Condition effects: Burned exploration/combat damage; Befuddled Class Ability restriction; Confused Medium Chance (40%) friendly-Yōma misdirection; Stalwart incoming damage reduction; Frenzied outgoing/incoming damage doubling; Dissonance's 20% Yōma Companion attack; Temperance MP restoration and doubled random-encounter threshold progress per movement step; Curse Word aggro and damage reduction; Silenced Spell/Discipline Skill restriction.
- Wired movement effects through World Authority, condition durations and action restrictions through Gameplay State / Player Action Validator, and combat damage, targeting, and Companion-turn effects through CORE and Skill Execution.
- Updated CORE, World, Gameplay State, Combat, Combat Flow, Player, Dog, Yōma, Charm Yōma, and all nine Spellbook dossiers. Runtime versions were advanced for the touched authorities.
- JavaScript syntax parsing passed for all eight modified runtime modules. No automated behavioral suite, browser test, or in-game test was run. No deployment.

## 2026-12-23 — Repository dossier audit (non-UI/UX scope)

- Audited the repository's non-UI/UX authority, gameplay, companion, Yōma, Spellbook, and creature-generation documentation against current source/runtime ownership.
- Created missing runtime/status dossiers for CORE, World, Spatial, Geometry, Rendering, Movement Input, Gameplay State, Asset, and Validation. The reserved Movement Input, Asset, and Validation directories currently have no standalone executable authority; their dossiers record the actual distributed ownership and explicitly mark those systems as not implemented.
- Updated Combat and Player runtime coverage, the Charm Yōma and Dog dossiers, the Yōma encounter dossier, and all nine individual Spellbook pages.
- Brought dossiers forward to implemented code for the seven connected Player Spellbook Spells, Dog Subsume, canonical Charm Yōma profiles and their connected runtime effects, and random-encounter/manifestation thresholds and pools.
- Recorded code-ahead gaps and source discrepancies rather than inventing implementation: Dog Scratch Fleas and Form 15 Shares Burden of Life remain design-only; Spellbook Condition passives remain unimplemented; Safeguard and several Player Spells remain unavailable; accessory six-offer/rareness/sale/pricing/inscription rules remain ahead of the current flat-price Common shop; Cursed Pot Gold cost, Spectre's outside-combat cloak, and Cursed Mirror double-kill Gold remain unimplemented.
- Recorded source metadata mismatches: World Authority comment header 1.9.1 vs exported version 1.9.0; Gameplay State header 1.3.7 vs exported version 1.3.8; Skill Pool header 1.3.2 vs exported version 1.3.0. Cursed Pot profile trigger metadata says combat-turn while CORE currently resolves it at round end.
- UI/UX files and presentation changes were excluded. No runtime code was changed. Documentation/source inspection only; no browser, in-game, or automated runtime tests were run. No deployment.

## 2026-12-23

### Hunter Poach — successful hit instantly kills eligible targets

- Updated Hunter's Poach execution: when either the 40% Hide roll or independent 20% Spellbook roll succeeds, the selected target is immediately defeated.
- Bosses and Stalkers are exempt from Poach's instant-kill effect; successful reward rolls still resolve normally against them.
- If neither reward roll succeeds, the target survives and the existing Hunter next-turn forfeiture remains.
- Normal enemy defeat handling is invoked for eligible kills, preserving key, Gold, experience, kill-count, session, and Dog subsume processing.
- Updated the Hunter, Player, Combat, and Combat Flow dossiers. CORE_ENTRY version: 1.9.2.
- Source-level verification only; no browser or in-game combat test was run.

## 2026-12-23 — Synchronize World Map minimap with active floor

- Corrected the minimap source: it now reads the active map from World Authority instead of the startup `worldMap` runtime asset, which remains unchanged when a stair or area transition replaces the active world.
- Expanded minimap redraw identity to include map ID, dungeon ID, floor index, map dimensions, tile/edge counts, and Player position/direction. The canvas therefore redraws when the active floor changes even if the Player arrives at the same coordinates.
- Applies to both UP/DN stair travel and Area Transitions because both use the shared active-world replacement path.
- Updated the Player dossier. Interface Authority 1.25.13 → 1.25.14.
- Source-level verification only; no browser visual/interaction or in-game transition test was run.

## 2026-12-23 — Separate Hunter Hunt actions from Hound forms

- Moved Bodyguard, Assault, and Poach into the Hunter's Hunt discipline. They now appear in the HUNT discipline tab, execute as Hunter actions, and spend Hunter MP; they are no longer part of Hound's Companion turn.
- Corrected Hound's wolf-form command set to Guard, Roar, and Swipe. Human form exposes Guard and Eat, with Revert available from 50% HP. Eat is human-form only and is rejected outside that form.
- Restored human-form Eat recovery from 0 HP so its HP leech can fill Hound's recovery gauge; wolf form remains unable to regenerate HP.
- Updated the initial Hound participant abilities, live form-change abilities, and commanded-turn menu in CORE. Updated the Hunter discipline registries, skill ownership, and combat validation.
- Synchronized Combat, Combat Flow, Player, Hunter, and Yōma dossiers. CORE Entry 1.9.0 → 1.9.1; Combat Actors 1.2.3 → 1.2.4; Player Class Combat Authority 1.2.0 → 1.2.1; Skill Ledger 1.0.4 → 1.0.6.
- Source-level verification only; no browser visual/interaction or in-game test was run.

## 2026-12-23 — Reduce initial Event Log height

- Reduced the Event Log's initial open height by 40px on desktop and narrow layouts, preserving its minimum size, drag behavior, and user resizing.
- Updated the Player dossier. Interface Authority version 1.25.12 → 1.25.13.
- Source-level verification only; no browser visual/interaction or in-game test was run.

## 2026-12-23 — Lower-left Player and Companion slots

- Anchored the three party slots to the lower-left edge of the interface.
- Reserved a fixed right-side clearance for the Discipline sidebar; opening and collapsing the sidebar no longer shifts the party slots.
- Removed the obsolete left-offset layout workaround and its state-dependent styling. Player and Companion slot dimensions and order are unchanged.
- Updated the Player dossier. Interface Authority version 1.25.11 → 1.25.12.
- Source-level verification only; no browser visual/interaction or in-game test was run.

## 2026-12-23 — World Map status ticker

- Moved the Player status strip into the World Map panel as a compact ticker along the lower edge.
- The ticker displays Level, carried Key count, Gold, and the current location label (TOWER), using the existing live Level/Key/Gold values.
- Removed the separate screen-level footer and retained the ticker on narrow layouts.
- Updated the Player dossier. Interface Authority version 1.25.10 → 1.25.11.
- Source-level verification only; no browser visual/interaction or in-game test was run.

## 2026-12-23 — Collapsible World Map and Discipline sidebar

- Added minimization for the World Map: its open panel remains draggable and resizable, and can now collapse into a draggable glyph that restores the previous panel position and dimensions.
- Made the Discipline sidebar horizontally collapsible to a narrow right-edge tab.
- Preserved the Player and Companion slot dimensions. With the Discipline sidebar collapsed, the three slots shift right together, leaving reserved space to their left; opening the sidebar shifts them left without changing their individual sizes or layout.
- On narrow screens, the collapsed Discipline control remains a narrow right-edge tab above the party slots; the party strip retains its responsive placement.
- Updated the Player dossier. Interface Authority version 1.25.9 → 1.25.10.
- Source-level verification only; no browser visual/interaction or in-game test was run.

## 2026-12-23 — Movable, resizable, minimizable Event Log

- Updated Interface Authority Event Log presentation. The open panel can be dragged by its title bar and resized from its native resize handle; its position and dimensions remain intact when minimized and restored.
- Added a compact draggable log glyph that replaces the panel while minimized. Clicking the glyph restores the Event Log; dragging it repositions it without accidentally opening the panel.
- Preserved existing log rendering, message history, ordering, and Gameplay Authority integration. Interface Authority version 1.25.8 → 1.25.9.
- No gameplay authority or event storage behavior changed. Source-level checks only; no browser or in-game interaction test was run.

## 2026-12-23 — Inspect behavior and combat dossier synchronization

- Synchronized the shared Inspect contract across Combat, Combat Flow, Player, Yōma, Dog, and Charm Yōma dossiers.
- Ordinary combat Inspect reports the Player, all active party members, and every enemy using readable injury descriptions and recognizable active effects. It exposes no numbers or internal/technical status terminology and consumes no action.
- Talk Inspect repeats the Talker's exact stored offering and current mood without rerolling or changing the encounter. Specific Spellbook demands retain their exact name and canonical identity.
- Clarified that Hound, Dog, and summoned Charm Yōma are included in the shared party condition report. Corrected the Player dossier's Talk menu description to include the Old Hag-only Shop action.
- Documentation-only synchronization; runtime behavior and authority versions were unchanged. No browser or in-game test was run.

## 2026-12-23 — Rename Hunter discipline tab to Hunt

- Renamed Hunter's discipline tab and discipline heading from POACH to HUNT. The discipline still contains Bodyguard, Poach, and Assault; Poach remains the name of one skill.
- Hound remains a separate sidebar tab with its active form, vitals, and form risk.

## 2026-12-23 — Hunter discipline and Hound form-risk display

- Corrected Hunter's sidebar tab label to POACH and confirmed its discipline contains Bodyguard, Poach, and Assault; Hound remains a separate tab.
- HOUND now displays only the active form silhouette and HP/MP vitals, plus the active form risk: human form carries a risk of death; wolf form cannot regenerate HP normally.
- Kept Hound's form-dependent abilities in its commanded combat-turn menu. No Hound skills are listed in the HOUND sidebar tab; all other effects remain unchanged.
- Updated the Hunter and Player dossiers.

## 2026-12-23 — Hunter Poach discipline and Hound status correction

- Corrected Hunter's discipline catalogue: POACH contains Bodyguard, Poach, and Assault; these are no longer classified as Hound discipline skills.
- Replaced the two-form Hound sidebar display with a HOUND STATUS view showing only Hound's active form silhouette and HP/MP vitals. Removed Hound skill listings from the sidebar; form-dependent abilities remain on Hound's commanded combat turn.
- Updated Hunter and Player dossiers to reflect the separation between Hunter discipline actions and Hound's form-dependent Companion abilities.

## 2026-12-23 — Discipline sidebar cleanup and Hunter Hound status

- Removed explanatory paragraph copy from the class Discipline sidebar, including Dosa's Mystic Arts panel, and tightened command-button and icon layout to prevent overlap.
- Moved Hunter's wolf and human Hound silhouettes into the Hound discipline display with their form-specific skill sets. Added a Hunter-only HOUND STATUS sidebar tab for current form and vitals.
- Returned Hound's party entry to the standard Companion slot presentation, including its normal HP bar and HP/MP vitals. Updated the Hunter and Player dossiers.
- Interface Authority version: 1.25.7. Source-level checks only; no browser visual or interaction test was run.

## 2026-12-23 — Dungeon key matching and triple-door mapping

- Made Gameplay State resolve carried keys by canonical key type or exact key item name, so existing Inventory records without the newer `keyType` field still match. The HUD key count uses the same recognition.
- Made World Authority require the Gameplay `hasKey()` contract at initialization and explicitly accept only a successful matching-key result. Door widths remain mapped as one = Rusty, two = Silver, three = Boss.
- Updated the Player and Combat dossiers to state the single / double / triple mapping and key persistence. Updated the MAPS README to distinguish the triple/grand Boss Key class.
- Source-level checks only; no browser or in-game movement test was run.

## 2026-12-23 — Old Hag shop encounter action

- Added **SHOP** as the fourth Player action during Old Hag encounters, alongside Give, Refuse, and Attack. The action is shown only for the Old Hag (yamauba); Nurikabe's Talk menu is unchanged.
- Reused the existing talk.shop route and five-slot accessory storefront. Returning from the shop restores the Old Hag's encounter options without ending the encounter.
- Incremented Interface Authority to version 1.25.6. Updated the Combat, Yōma, and Merchant dossiers.
- Source-level checks only; no browser or in-game test was run.

## 2026-12-23 — Unified collapsible Dungeon Map Designer settings sidebar

- Consolidated DOCUMENT, FLOORS, and TRANSITIONS into one horizontally collapsible sidebar, with each section independently collapsible in a vertical stack.
- Removed the separate Properties strip while preserving all existing controls, IDs, handlers, and map editing behavior. Import/Export remains in the workspace footer.
- Updated the MAPS README and Dungeon Builder changelog. Source-level checks only; no browser visual or interaction test was run.

## 2026-12-23 — Dungeon Map Designer document settings sidebar

- Moved only Width, Height, and Apply into a collapsible Document sidebar over the map viewport. The DOCUMENT toggle opens/closes it; the close control and Escape dismiss it.
- Kept Floors and Transitions in the existing horizontal Properties strip. All map data and editor behavior remain unchanged.
- Updated the MAPS README and Dungeon Builder changelog. Source-level checks only; no browser visual or interaction test was run.

## 2026-12-23 — Player Room startup fallback

- World Instance now uses the authored beige Player Room (`startRoom`) terrain when a map has no explicit Player Position marker.
- The fallback selects the Player Room cell nearest the map center and faces north. An explicit authored `startPosition` remains authoritative; the existing fixed start coordinate and nearest-walkable-cell fallback remain as later fallbacks only when no Player Room exists.
- Fresh-session reset continues to return to the resolved initial position. Transition-arrival and explicit Player handoff positions are unchanged.
- Incremented World Instance to version 1.6.1. Updated the Player dossier and MAPS README.
- Source-level checks only; no browser or in-game test was run.

## 2026-12-23 — Map Designer horizontal properties and workspace footer

- Moved map dimensions, floor controls, and transition editing into one horizontal Properties strip directly beneath the map status and zoom bar.
- Moved Dungeon manifest, BMP, and sidecar selection plus the First map name and Export Map action into horizontal Import Map / Export Map footer groups inside the workspace.
- Added multi-file selection for placement sidecars so a manifest import can select all referenced per-floor sidecars in one operation.
- Kept the first-map naming rule authoritative: its suffix establishes the floor separator, zero-padding width, and starting number; subsequent BMP, JSON, mapdata, and manifest names are generated and validated from that convention.
- Preserved the BMP, `.objects.json`, `.mapdata`, and `.dungeon` formats, map content, placement data, transition behavior, and runtime parser contracts.
- Updated the MAPS README and Dungeon Builder changelog. Source-level verification only; no browser visual or interaction test was run.

## 2026-12-23 — First-name-driven dungeon packaging

- Added one first-map name control to the Dungeon Map Designer. It establishes the dungeon ID and naming convention for the complete floor set.
- Generated BMP, legacy JSON sidecar, mapdata sidecar, and manifest filenames now share a deterministic floor sequence. Existing trailing floor suffixes preserve their separator, numeric width, and starting number; otherwise the standard three-digit sequence is used.
- Designer manifest import and runtime Dungeon Builder parsing validate the sequence and matching sidecar/bitmap basenames, rejecting inconsistent packages before loading.
- Updated the MAPS README and Dungeon Builder changelog. Source-level checks only; no browser or in-game test was run.

## 2026-12-23 — Dungeon MAPS filename alignment

- Updated both dungeon manifests to reference the BMP and sidecar filenames that exist in `Authorities/03_GEOMETRY/MAPS/`.
- Gave the two manifests distinct IDs (`dungeon-test` and `dungeon-test1`) to avoid export-name collisions.
- Renamed the third Dungeon Test BMP to match its existing zero-padded `.mapdata` and `.objects.json` sidecars.
- Updated the MAPS README and Dungeon Builder changelog. Map data content was not modified; browser import testing was not performed.

## 2026-12-23

### Dungeon Map Designer — formatting and contextual tooltips

- Cleaned up the Toolbox and Properties presentation and slightly tightened panel spacing and tool sizing.
- Removed static instructional paragraphs from the Toolbox and Properties docks. Their guidance now appears contextually on the relevant tool or control.
- Added tool-specific descriptions for terrain, edge markings, room markers, objects, and transitions, plus contextual help for toolbar actions, zoom controls, dimensions, floors, transition assignments, and import/export.
- Tooltips appear on pointer hover or keyboard focus and disappear when the pointer leaves the control or focus moves elsewhere.
- Updated the MAPS README and Dungeon Builder changelog. Map data formats, validation, painting, placement, transition pairing, undo, and export behavior are unchanged.
- Source-level JavaScript syntax verification only; no browser visual, pointer, or keyboard test was run.

## 2026-12-23

### Xanadu IDE Surfacer — workspace formatting and contextual tooltips

- Refined the browser editor's spacing, typography, contrast, toolbar, repository tree, and responsive layout while preserving its existing file browsing, editing, token handling, and direct-to-main commit behavior.
- Removed persistent explanatory copy from the connection panel and workspace welcome area; retained concise state and workspace labels.
- Added contextual tooltips for GitHub connection controls, repository navigation, file and folder entries, file creation, save, and repository/branch context.
- Tooltips appear while a control is hovered or keyboard-focused and disappear when the pointer leaves or focus moves away. Added accessible labels and live status announcements.
- Updated the Service README with the new tooltip interaction.
- Source-level verification only; no browser visual, pointer, keyboard, or GitHub integration test was run.

## 2026-12-23

### Dungeon Map Designer — local map editing and paired export

- Added local BMP loading to the existing Dungeon Map Designer, with optional matching `.objects.json` sidecar loading. The map and sidecar must share the same map ID.
- BMP import restores terrain and edge markings. Sidecar import restores object placements, room markers, key markers, and Player Position/facing. The sidecar remains optional for BMP-only maps.
- Added input validation for BMP encoding, dimensions, exact palette colors, reserved pixels, sidecar format/dimensions, placement types/slots/directions, room terrain, and Player Position. The current editor state is replaced only after all selected files validate.
- Fixed BMP filename parsing: `.bmp` is now stripped correctly before map-ID validation, so `test-002.bmp` is accepted.
- Export now regenerates a fresh JSON sidecar from current editor state and downloads a matching `<map-id>.bmp` / `<map-id>.objects.json` pair. New maps retain the `dungeon-map` default ID.
- Local export does not upload or overwrite repository files. Undo history also preserves the previous map dimensions and map ID when a local map is loaded. Both files are intended to be added/replaced together in `Authorities/03_GEOMETRY/MAPS/` when the user chooses to publish.
- Designer-only change; no runtime authority or map format version changed.
- Source-level verification only; no browser file-picker/download test or in-game map-load test was run.

## 2026-12-23

### Documentation audit — map startup integration

- Corrected the Dungeon Builder changelog's outdated startup guidance. Core now loads the requested catalogue map, or randomly selects one when no map is specified, and registers its decoded BMP and matching sidecar before world startup.
- Retained the explicit Geometry Authority `loadMap()` and `buildMap()` examples as optional caller-driven APIs rather than describing them as required for normal game startup.
- Verified the Combat, Combat Flow, Player, Yōma, and Hunter class dossiers against current combat, encounter, key-loot, and door integration. Corrected one stale Player dossier summary for Hound Eat to match the Hunter dossier and live runtime: 65% success against any living enemy, 1 damage, leeches up to 3 HP and 1 MP, and does not consume the target.
- Documentation-only correction; no runtime files or authority versions changed.

## 2026-12-23

### Debug map selection and character-aware game launch

- Replaced the main-menu **START GAME** action with **SELECT MAP // DEBUG**. The selector reads the registered map catalogue and presents every listed BMP as a selectable preview; it is not hardcoded to the current `test-001` map.
- Linked the existing Character Select data to the map-selection screen. The chosen Player name/class is shown with the selected map and is included in the launch URL parameters.
- Added a map-screen **START GAME** action. It launches with the selected `map` and `class` parameters plus a one-time `start=1` flag. Core validates the map against `catalogue.json`, applies the selected class to Gameplay State before authority startup, and constructs world geometry/collision from the selected BMP and sidecar.
- A launch flag bypasses the menu after the selected world is built. The flag is removed from browser history after startup; returning to the Main Menu also clears map/class launch parameters.
- Updated the map catalogue instructions. Current catalogue still contains only `test-001`; additional maps appear automatically when their IDs are added.
- Runtime versions: CORE_ENTRY 1.8.14; INTERFACE_AUTHORITY 1.25.4.
- Source-level verification only; no browser, multi-map, or in-game start-flow test was run.

## 2026-12-23

### Return to Main Menu — full session reset correction

- Corrected Gameplay State's fresh-session reset so it no longer preserves the previous Player's selected class or name; it restores the complete initial Player and Companion state and regenerates Merchant session values.
- The defeat-screen confirmation still issues the Core reset command first. The interface now calls the host-provided `window.refresh()` when available and falls back to a full page reload when that method is absent, ensuring the application reinitializes into its Main Menu instead of continuing the previous run.
- Updated the Combat, Combat Flow, and Player dossiers to remove the prior claim that the selected Player class is retained.
- Runtime versions: GAME_STATE_AUTHORITY 1.3.7; INTERFACE_AUTHORITY 1.25.3. CORE_ENTRY remains 1.8.13.
- Source-level verification only; no browser or in-game refresh test was run.

## 2026-12-23

### Room markers, Yōma key loot, and width-based locked doors

- Extended Dungeon Map Designer room markers with Boss Marker, Stalker Spawn Marker, Rusty Key, Silver Key, and Boss Key. All are tile-centered room placements in the existing `.objects.json` sidecar; they are not edge markers.
- Player Position now records north/east/south/west facing. The editor provides a Rotate Player Position control and the R shortcut; World Instance applies the authored camera direction.
- Dungeon Builder validates the new room placement types and generates door-run data from consecutive red locked-door edges. One edge is a single door, two are a double door, and three or more are a grand door.
- World Instance builds blocking door meshes, registers Inspect targets on both sides, and opens a door on passage attempt only when Gameplay State confirms the matching carried key. Matching keys remain in Inventory.
- Boss and Stalker room markers register map-positioned Yōma manifestations selected from their existing category rosters.
- Each key marker queues one key for one Yōma spawned in that room. Random encounters and map manifestations receive at most one queued key; the defeated carrier drops it. Deliberate corpse creation that forfeits normal combat loot also forfeits the key. Fresh-session reset restores room key queues.
- Added Rusty, Silver, and Boss Keys to persistent Inventory and added the carried-key count to the compact Level / Keys / Gold / TOWER footer.
- Updated the Dungeon Builder changelog, map catalogue instructions, Player, Yōma, and Combat dossiers.
- Runtime versions: DUNGEON_BUILDER 1.4.0; WORLD_INSTANCE 1.6.0; WORLD_AUTHORITY 1.7.0; CORE_ENTRY 1.8.13; GAME_STATE_AUTHORITY 1.3.6; YOMA_ENCOUNTER_AUTHORITY 1.1.0; YOMA_MANIFESTATION_AUTHORITY 1.1.0; INTERFACE_AUTHORITY 1.25.2.
- Source-level review only. No browser, generated-map, movement, encounter, inventory, or in-game visual test was run. Existing map BMPs and sidecars were left unchanged; new marker data is authored through the editor and exported sidecar.

## 2026-12-23

### Confirmed fresh-session return and explicit retry opening state
- Replaced the immediate Return to Main Menu action with an in-interface **Yes / No** confirmation. No leaves the defeat screen and session untouched; Yes issues the existing session reset command and then calls `window.refresh()` to create a fresh runtime instance.
- Preserved Retry's opening-encounter snapshot behavior and documented its resulting state explicitly: the Player and party return to their battle-start vitals/conditions and the turn authority begins again at round 1, Player phase.
- Updated the Player, Combat Flow, and Combat dossiers to match the runtime interaction and restart contract.
- Runtime version: INTERFACE_AUTHORITY 1.25.1; CORE_ENTRY remains 1.8.12 because its session-reset and battle-retry handlers already perform the required state restoration.
- Source-level verification only; no browser or in-game refresh/retry test was run.

## 2026-12-23

### Fresh gameplay session after Return to Main Menu

- Corrected the defeat-screen **RETURN TO MAIN MENU** action so it issues a Core session-reset command instead of only toggling the menu overlay.
- Added a Gameplay State reset for Player and Companion vitals, progression, resources, inventory, equipment, conditions, and session counters while preserving the selected Player class. Merchant stock is regenerated for the new session.
- Added World Instance / World Authority position reset to restore the authored map starting tile and facing, and clear world movement/encounter counters.
- Core now resets the ended battle, random encounter counter, battle-local ability/companion state, Charm registrations, and rearms map manifestations before the next start.
- Updated Combat and Combat Flow dossiers.
- Runtime versions: CORE_ENTRY 1.8.12; WORLD_AUTHORITY 1.6.1; WORLD_INSTANCE 1.5.1; GAME_STATE_AUTHORITY 1.3.5; INTERFACE_AUTHORITY 1.25.0.
- Source-level verification only; no browser or in-game session restart test was run.

## 2026-12-23

### Fuse Tarots sidebar drag-and-drop menu

- Replaced the Tarot item-card index-selection workflow with a Dosa-only **FUSE TAROTS** sidebar menu, available outside battle.
- Regular Tarot cards can be dragged from Inventory into either of two fusion slots. The slots reject duplicate selections and only accept regular Tarots containing a stored skill.
- Added a Lucky Tarot result preview showing both input skills and their equal 50/50 selection chance. **FUSE** submits the two inventory indexes to the existing Core fusion handler.
- Preserved Core validation, two-item consumption, Lucky Tarot creation, and the existing random 50/50 skill selection. Lucky Tarots remain ineligible as inputs.
- Updated the Skill Ledger activation metadata and the Player, Combat Flow, and Combat dossiers.
- Runtime versions: INTERFACE_AUTHORITY 1.24.9 and SKILL_LEDGER 1.0.5; CORE_ENTRY remains 1.8.11 because its existing fusion validation and result logic are unchanged.
- Source-level verification only; no browser or in-game drag-and-drop test was run.

# Changelog

## 2026-12-27 — Aligned doorway architecture and exposed floor depth
- Advanced World Instance to **1.7.8**.
- Door edge records now reserve structural openings in collinear authored wall runs. Runtime builds aligned jambs and headers around each opening, with the door panel inset and sized against the configured wall height; opening the door leaves its frame intact.
- Exposed floor-tile edges now render vertical side faces from floor elevation to the configured void depth. Shared edges between floor tiles remain hidden; floor-to-void faces use the selected void gradient, and other exposed platform sides use the floor material. No automatic perimeter walls were restored.
- Updated World, Geometry, and MAPS dossiers to document the runtime contract. JavaScript syntax validation passed; live browser/in-game visual verification remains outstanding.


## 2026-12-26 — Remove Mystic Arts balance placeholder paragraph

- Removed the explanatory balance paragraph from the live Dosa Mystic Arts Discipline panel. The balance wheel, Light/Dark gauges, and commands remain unchanged.
- Interface Authority version: 1.26.67.


## 2026-12-26 — Dog Brace Combat Action and Hibernation eyes

- Moved Brace from Dog's Discipline tab into Dog's Combat Action list; it remains selectable only during Dog's active turn and is disabled while Dog is defeated or Hibernating.
- Removed the Brace explanation placeholder from the Discipline panel.
- Added three red eyes over the existing Dog silhouette: open while awake and closed while Hibernating. The same status glyph appears in the Dog status portrait and Hibernation portrait.
- Updated the Dog and Interface dossiers to match the live panel placement and status presentation. Interface Authority version: 1.26.66.


## 2026-12-25 — Brawler Character Select data synchronization

- Replaced Character Select's obsolete Brawler stance descriptions (legacy 5-point/10-point gauges and stance-switch bonuses) with the implemented Neutral, Guard, and Killer rules.
- Character Select now describes Grit/Grin activation, Neutral Athletics, the three Counter damage stages, the 3-point cumulative threshold, the independent 5+ excessive-force Stage 1 release, Guard maintenance/cooldown, and Killer's damage/MP-redirection rules.
- Interface Authority version advanced to 1.26.23. This corrects presentation data only; the Brawler combat runtime remains in CORE_ENTRY 1.9.42.
- Static source checks only; browser Character Select verification and in-game combat testing remain outstanding.



## 2026-12-23

### Combat dossier and runtime synchronization audit

- Reconciled Dog's Form 10 Infuse documentation with the connected **INFUSE INTO DOG** Inventory action: selected Tarot consumption, Dosa/Dog eligibility, Yōma-skill validation, and acquired-skill registration.
- Clarified that **FEED DOG** grants HP/GP while **INFUSE INTO DOG** teaches the stored skill; the two Tarot actions are separate.
- Updated Combat Flow to record both item-specific Tarot routes and their defeat/eligibility guards.
- Audited current Talk encounter Inspect / Give / Refuse / Attack routing, defeated-participant HP lock and Retry, Burial Mound / Create Tarot handling, Dog BARGAIN, and the 1.24.6 dimmed Dog HUD against live runtime. No additional runtime discrepancy requiring a code change was found in these areas.
- Runtime versions verified: CORE_ENTRY 1.8.10, INTERFACE_AUTHORITY 1.24.6, BATTLE_AUTHORITY 1.1.0, TURN_AUTHORITY 1.3.1, GAME_STATE_AUTHORITY source current.
- Source-level verification only; no browser, in-game, or gameplay test was run.

## 2026-12-23

### Defeated Dog party status presentation

- Kept Dog's name and current HP, MP, and GP visible in the Companion slot when he has 0 HP, while dimming the normal status display.
- Kept the available BARGAIN command visually prominent and outside the dimmed status content; no vitals, revival rules, or command availability were changed.
- Incremented Interface Authority to 1.24.6 and updated the Player HUD contract.
- Source-level verification only; no browser or in-game visual test was run.

## 2026-12-23

### Talk encounter Player command menu

- Restored the Player's active-turn handoff to the Interface during Talk encounters, allowing the contextual command menu to display.
- Talk encounters now present **Give**, **Refuse**, and **Attack**. Attack ends the encounter neutrally and produces the Talker's response without executing an attack or skill, spending resources, dealing damage, or applying combat effects.
- Companion and Enemy turns remain suppressed throughout Talk encounters.
- Incremented CORE_ENTRY to 1.8.10 and INTERFACE_AUTHORITY to 1.24.5.
- Updated the Player, Combat, and Combat Flow dossiers.
- Source-level verification only; no browser or in-game test was run.

## 2026-12-23

### Burial Mound Tarot selection

- Added an item-specific **CREATE TAROT** action to each Burial Mound in Inventory for the Dosa. Each card identifies its source Yōma and displays the abilities recorded in the mound.
- The selected mound's inventory index is passed to the existing Create Tarot command. Multiple Burial Mounds can now be converted individually instead of the generic command failing without a selection.
- Preserved the existing conversion rules, random ability selection, Tarot contents, and costs; no combat skill mechanics were changed.
- Incremented Interface Authority to 1.24.4.
- Updated the Player, Combat, and Combat Flow dossiers.
- Source-level verification only; no browser or in-game test was run.

## 2026-12-23

### Main menu visibility during gameplay

- Corrected the main-menu visibility rule: the main-menu layer is hidden by default and displayed only while the interface has the active menu state. Resetting its content after Begin As no longer exposes the main menu over gameplay.
- Incremented Interface Authority to 1.24.2.
- Source-level verification only; no browser or in-game test was run.

## 2026-12-23

### Character Select cleanup after Begin As

- The shared Start action now resets the menu content to the main-menu screen before closing the menu. This removes the selected class details and clears the Character Select panel styling when gameplay begins, regardless of the chosen Player class.
- Incremented Interface Authority to 1.24.1.
- Source-level verification only; no browser or in-game test was run.

## 2026-12-23

### Feed Dog disabled-state presentation

- Feed Dog remains visible for an eligible Tarot while Dog is present, but uses the native disabled/greyed-out button state when Dog has 0 HP. The command-side and state-side defeat guards remain in place.
- Updated the Dog dossier to match the interface behavior.



### Defeat lock, Dog feeding restriction, and battle retry

- Feed Dog is hidden and rejected while Dog is at 0 HP; Tarot feeding can no longer revive him.
- Battle Authority prevents any participant at 0 HP from gaining HP through later participant updates. This covers the Player, Dog, Hound, summoned Charm Yōma, and enemies. Hound's 0-HP human form remains present but cannot heal above 0 during battle.
- Dog no longer returns to full HP when Subsume ends if he has already been defeated. BARGAIN remains an out-of-battle revival and is rejected during an active battle.
- Added a red skull **YOU DIED** screen with **Retry** and **Return to Main Menu**. Retry restores the original encounter roster, HP, MP, conditions, and metadata, clears battle-local defeat/cooldown state, and restarts the Player phase.
- Updated Battle Authority to 1.1.0, Core Entry to 1.8.9, Gameplay State Authority to 1.3.4, and Interface Authority to 1.24.0; synchronized Dog, Combat, and Combat Flow dossiers.
- Source-level verification only; no browser or in-game test was run.



### Combat and Talk contextual Inspect reports

- During active combat, Inspect now summarizes the current condition of the party and every enemy, including injury severity and recognizable ongoing effects, using plain language without numerical values or internal status terminology. Inspect does not consume an action.
- During a Talk encounter, Inspect repeats the target's requested offering and describes its current mood. It does not alter the demand or encounter state.
- Outside combat and Talk encounters, existing world Inspect behavior remains unchanged.
- Updated Core Entry to 1.8.8 and synchronized the Player, Combat, and Combat Flow dossiers. Source-level verification only; no browser or in-game test was run.


### Inspect encounter-data contract and dossier synchronization

- Combat Inspect is documented as a live reassessment of the Player, active party, and every enemy, describing current injury severity and recognizable active effects without numerical values, internal status names, or technical design terminology. It remains informational and does not consume the Player action.
- Talk Inspect repeats the exact stored demand and current mood. Specific Spellbook demands retain and expose both their exact display name and canonical Spellbook ID.
- Core Entry now includes the current Talker mood label and canonical demand ID in the structured Interface encounter state, alongside the existing demand label/type and availability flag. Existing demand generation, validation, and encounter outcomes are unchanged.
- Synchronized the Player, Combat, Combat Flow, Yōma, and Dosa dossiers.
- Core Entry version: 1.8.16. Source-level verification only; no browser or in-game test was run.

### Talk encounter contextual Player Abilities

- Moved Refuse and Give into the Player's active-turn command menu as contextual Player Abilities during Talk encounters. The Talk menu replaces ordinary combat abilities while the encounter is active.
- Give opens Inventory; exact-demand item selection and Gold offering retain their existing validation and resolution. Refuse retains each Talker's existing negative outcome.
- The turn menu is hidden while the offering Inventory is open, then returns to the Talk context when the Player returns.
- Updated Interface Authority to 1.23.0 and synchronized the Player, Combat, and Combat Flow dossiers. Existing Talk command handlers remain authoritative; no new encounter resolution path was introduced.
- Source-level verification only; no browser or in-game test was run.


### Discipline selection removal and class-wide discipline access

- Removed the obsolete Dosa command gate that required an active Occultism or Purification selection. Both Mystic Arts disciplines now execute whenever Dosa is the selected Player class.
- Removed the Player subclass field from initial Gameplay State and Character Select writes; Gameplay State strips legacy `subclass` / `subclassId` values from every committed Player record.
- Removed the stale active-subclass field from Combat Actors and renamed the shared skill categories, class discipline registries, Skill Ledger ownership metadata, and validation metadata to use discipline terminology.
- Discipline eligibility is resolved from the selected Player class's complete discipline catalogue. Character Select offers only Player class selection and displays every discipline belonging to that class; Dosa's Mystic Arts wheel displays Occultism and Purification together.
- Updated Core Entry to 1.8.7, Interface Authority to 1.22.0, Gameplay State Authority to 1.3.3, Combat Actors to 1.2.3, Player Class Combat Authority to 1.2.0, Skill Pool to 1.3.2, and Skill Ledger to 1.0.4.
- Synchronized the Dosa, Player, Combat, and Combat Flow dossiers. Source-level verification only; no browser or in-game test was run.


### Gambler 12 Chambers dossier and changelog reconciliation

- Removed the obsolete claim that six additional chamber outcomes remain undefined; all six defined glyph outcomes are documented.
- Reconciled the Gambler dossier and historical runtime entry with the final Sharpshooter loading rule: every qualifying event loads its glyph into a randomly selected vacant chamber, repeated events may load duplicate glyphs into separate vacant chambers, and occupied chambers are never overwritten.
- Confirmed Hierophant restores MP equal to current HP without consuming HP, raises maximum MP by any overflow, and grants one immediate additional Player action.
- Confirmed the Player, Combat, Combat Flow, and Skill Ledger references already reflect the corrected cylinder and Hierophant rules.


### Player Guard restored alongside inherent Companion Guard

- Restored Guard as a standalone Player ability available independently of class. It uses the Player action and caps incoming damage at 1 per hit during the following Enemy turn, expiring at round end.
- Kept Guard out of the shared Yōma Skill Pool. Dog, Hunter's Hound, and every summoned Charm Yōma retain their separate inherent Companion Guard.
- Routed Player Guard through the Player ability action path, added it to every Player active-turn menu, and documented it as a Player ability in the Skill Ledger.
- Updated Combat Actors with the Player's inherent Guard access and synchronized the Player, Combat, Combat Flow, and interface reference documentation.
- Updated Core Entry to 1.8.6, Combat Actors to 1.2.2, and Skill Ledger to 1.0.3.
- Source-level verification only; no browser or in-game test was run.

### Dog commanded skills and inherent Companion Guard

- Connected Dog's active turn menu to his complete commanded loadout: innate Gnash and Swipe, all acquired Yōma skills, and all learned Spellbook skills. Removed the interface whitelist that hid acquired skills.
- Updated the Dog sidebar command list to expose the same complete skill set.
- Removed Guard from the shared Yōma Skill Pool and removed the Player's Guard action and Player-turn menu entries.
- Reclassified Guard in the Skill Ledger as an inherent Companion ability. Dog retains Guard as an inherent ability; every Charm Yōma receives Guard separately from its profile skill list.
- Made Charm Yōma Guard selectable during that Yōma's own Companion slot while leaving its other profile skills informational and its existing automatic action behavior intact.
- Synchronized Player, Dog, Charm Yōma, Combat, Combat Flow, and Talker dossiers.
- Updated Core Entry to 1.8.5, Interface Authority to 1.21.0, Skill Pool to 1.3.1, Skill Ledger to 1.0.2, Charm Yōma Profile to 3.1.0, and Charm Yōma Participant Adapter to 3.1.0.
- Source-level verification only; no browser or in-game test was run.


### Class dossier runtime-status reconciliation

- Reconciled the Mercenary, Hunter, Brawler, and Soul Etcher class dossiers against current combat execution in `CORE_ENTRY.js`, `SKILL_EXECUTION_AUTHORITY.js`, and the Player action pipeline.
- Marked implemented mechanics as connected rather than merely registered: Mercenary Panacea and Phosphorous; Hunter Mark and all Hound commands; Brawler stances, Wild Instinct, and Stinger; Soul Etcher Homunculus Arts and Body Horror.
- Recorded runtime-specific details where they differ from shorthand design descriptions, including Grenade's shared hit roll and independent burn rolls, Hound's 65% Eat roll, independent Poach reward rolls, Stinger's four independent 20% jab rolls, and current target/actor handling for Soul Etcher abilities.
- Updated the master Player dossier to include Stinger and state the current class-wide implementation boundary.
- Documentation-only reconciliation. No gameplay code was changed and no in-engine test was run.


### Class-first Character Select and dual-discipline access

- Repositioned Character Select to the same upper-center window position used by the gameplay service panel. The class controls occupy a dedicated selector row; each button selects one Player class.
- Replaced the multi-card selection grid and separate discipline-selection controls with one large class information card. The card displays class abilities and all recorded discipline data together, with Hunter's Hound clearly presented as a Companion; selecting a class automatically grants access to its full discipline loadout.
- Removed active-subclass gating from the Discipline sidebar. Dosa's Purification and Occultism Mystic Arts are both executable, and other classes display all of their registered discipline panels together.
- Updated combat actor skill aggregation and Player Class Combat validation so discipline abilities are available across the full class loadout rather than requiring an active subclass selection.
- Updated the Player dossier to describe class-wide discipline access and the fixed Character Select layout.
- Updated Interface Authority to 1.18.0, Combat Actors to 1.2.0, and Player Class Combat Authority to 1.1.0. Source-level checks only; no browser or in-engine visual test was run.


### Fixed party HUD and Companion-slot CALL

- Standardized the party presentation around three persistent positions: Player, Companion 1, and Companion 2. All slots remain visible regardless of class, companion presence, or changing companion data.
- Kept Player Class Abilities in the Player active-turn menu and Discipline interfaces in the sidebar. Active-unit menus remain anchored beside the active slot; companion skill presentation does not alter the underlying layout.
- Vacant Companion slots now display CALL. Selecting CALL opens the available Charm Yōma from Inventory; the control is disabled when no Charm exists or Player MP is below 3.
- Charm Call now assigns the summoned Yōma to the specific vacant Companion slot whose CALL control was selected (or the first vacant slot for Inventory-originated calls), rather than rejecting all additional summons after the first. Participant IDs include the assigned slot.
- Hunter's Hound is now represented as a fixed-slot Companion participant with HP/MP. Hound vitals remain persistent in Player state and synchronize with battle vitals; Hound-discipline skills remain Hunter-controlled Player-phase actions.
- Updated the Player, Hunter, Combat, and Combat Flow dossiers to define the fixed interface contract and Hound's Companion classification.
- Updated Interface to 1.17.0 and Core Entry to 1.8.3. Source-level verification only; no browser or in-engine visual test was run.


### Combat HUD and discipline interface

- Moved Player Class Abilities into a single vertical command menu that appears beside the active party slot on Player and Dog turns. Dog's available combat skills remain selectable; Charm Yōma companion skills are displayed as read-only options while their existing automatic action path remains unchanged.
- Replaced the sidebar's persistent vitals cards with three always-visible bottom party slots in Player / Companion 1 / Companion 2 order. Empty companion slots remain visible, HP / MP / GP values are retained, and the active unit's slot is highlighted.
- Expanded the event log and moved it to the right side of the battlefield area.
- Reserved the sidebar for discipline interfaces. Dosa's six Mystic Arts are arranged in a Purification / Occultism yin-yang wheel; the selected discipline remains the executable branch. Gambler's 12 Chambers remains in its own discipline panel.
- Updated the Player-facing class and companion names to Dosa and Dog while preserving existing internal class and companion identifiers.
- Updated Interface Authority to 1.16.0, Core Entry to 1.8.2, and Gameplay State Authority to 1.3.1. Source-level structure checks only; no browser or in-engine visual test was run.


### 12 Chambers revolver runtime alignment

- Replaced the old independent random-tumbler rolls with two six-round Army Action cylinder states. Gambler's right-handed cylinder begins empty, rotates clockwise once on activation, and locks one random chamber with a random glyph as the validator.
- Sharpshooter's left-handed ghost cylinder begins empty and passively loads one round of the triggering glyph into a randomly selected vacant chamber. Glyphs are not tied to chamber numbers; repeated qualifying events can load additional rounds of the same glyph into other vacant chambers. Occupied chambers are never overwritten, and further triggers load nothing once all six chambers are full.
- Activation spins the Sharpshooter cylinder counterclockwise three revolutions and selects a random final chamber, including the possibility of an empty chamber. Only matching glyphs trigger an effect and the half-current-HP explosion.
- Connected all six defined glyph outcomes. Devil adds +1 damage and deals 1 Player damage after each Player action for 2 turns; Empress makes enemies ignore Gambler for 1 turn; Tower reduces incoming damage by 2 for 2 turns; Judgement deals 1 immediate damage to all enemies and 1 damage per Player action for 3 turns; Hierophant restores MP equal to current HP without consuming HP, increases maximum MP by any overflow, and grants one immediate additional Player action; Fool seals abilities for 1 turn and gives the next Ability or Skill cast +3 damage.
- Routed Yōma skill damage events into the same chamber trigger path as core combat damage. Empress redirection and Tower's flat damage reduction also apply to Yōma skill damage.
- Player action ticks resolve Devil self-damage and Judgement enemy damage before turn advancement, including battle defeat/victory checks.
- Updated Core Entry to 1.8.1, Turn Authority to 1.3.0, and Skill Execution Authority to 1.1.0.
- Updated the Gambler, Player, Combat, Combat Flow, and Skill Ledger references.
- Source-level verification only; no gameplay, browser, or in-engine test was run.



### Class-specific combat runtime and Hound/Dog authority

- Added active subclass selection to Character Select and exposed executable discipline actions through the unified Abilities panel. Dosa Occultism and Purification remain legacy direct-command routes but now require the selected discipline.
- Restricted Dog participation, commands, Tarot feeding, Infuse, Transfer, and Spellbook learning to Dosa runs. Non-Dosa party construction never adds Dog.
- Implemented Mercenary Grenade, Panacea, and Phosphorous; Hunter Mark and the Hound skill set (Eat, Bodyguard, Assault, Roar, Swipe, Poach); Brawler stances and Wild Instinct; Gambler Haggle, Extort, and 12 Chambers; Soul Etcher Homunculus Arts and Body Horror.
- Added persistent Hunter Hound vitals under Player state without creating a Companion participant. Poach stores Hide in Inventory; the Merchant buys each Hide for 10 Gold.
- Implemented Stinger's four random jabs (1 base + 1 hit bonus, 20% per jab, resistance pierce). Extort now derives Tarot skills from the target's actual combat-assigned abilities and Gold from the shared size/category reward formula, with a separate Charm roll.
- Documented the revised 12 Chambers revolver design and connected all six defined glyph outcomes to runtime, including the random vacant-chamber loading rule and Hierophant MP overflow behavior.
- Corrected Crystalize's third-hit sequence to deal 2 damage to all enemies and implemented Body Horror corpse creation with normal combat loot forfeited.
- Source-level verification only. No browser, in-game, or gameplay test was performed.

### Character Select implementation and combat documentation alignment

- Reconciled the Player, Combat, Combat Flow, hostile Yōma, Charm Yōma, and Dosa reference dossiers with the latest approved class and enemy-generation decisions.
- Corrected shared Call / Dismiss classification and the exact 3 MP Call cost; removed the obsolete Talisman and all-current-MP cost.
- Updated Mercenary Grenade, Panacea, and Phosphorous; Hunter Hound's 8 MP baseline, Eat, and Poach; Brawler stance gauges and ability timing; Gambler's three defining abilities, Haggle, Extort, and double-tumbler rules; and Soul Etcher's Crystalize, Substitute penalty, and Body Horror restoration.
- Clarified that the consolidated Yōma dossier and `YOMA_ROSTER.js` are the canonical enemy references used by the creature-generation pipeline.
- Replaced the informational-only Character Select class reference with an interactive six-class selection screen. Selecting a class updates the existing Gameplay State `player.class` and display `player.name`, clears the active subclass, and marks the current class. Start Game begins with the selected class; no separate character system was added.
- Updated Interface Authority to 1.15.0 and documented Character Select behavior.
- Source-level verification only. No browser, in-game, or gameplay test was performed.

## 2026-12-22

### Character Select Player class cards

- Replaced the Character Select placeholder with six class reference cards: Dosa, Mercenary, Hunter, Brawler, Gambler, and Soul Etcher.
- Added each class identity, class abilities, subclass paths, ability costs/effects, and current runtime availability labels.
- Added the shared Player combat framework: starting WIT / SOUL / HUMANITY / MIGHT values, stat responsibilities, level-up behavior, XP formula, and shared Inspect / Guard information.
- Kept Character Select informational only; it does not change the active Player class or add a character-selection transaction.
- Expanded the menu panel and added responsive class-card layouts for desktop, tablet, and mobile widths.
- Incremented Interface Authority to 1.14.0. Source-level verification only; no browser or in-game visual test was run.

### Dosa Call cost adjustment

- Changed Charm summoning to require and consume exactly 3 MP. Removed the 3-Talisman requirement and stopped draining all remaining Player MP.
- Updated the Yōma Charm and Merchant dossiers. Dog BARGAIN and other Talisman costs remain unchanged.

### Yōma Charm Merchant acquisition

- Assigned each of the eight canonical Yōma Charm offers an independent random rarity at runtime start; each offer's rarity remains fixed for the session, matching the Merchant Spellbook model.
- Implemented the four Charm tiers: Apprentice (2 regular Tarots / 3 summoned battles), Novice (5 regular Tarots / 7 battles), Herald (3 Lucky Tarots / 10 battles), and Master (5 Lucky Tarots / does not break).
- Enabled Merchant Charm purchases using the required Tarot category and quantity. Gameplay State atomically consumes Tarot stacks and adds a physical Charm carrying its rarity and durability.
- Connected the Merchant storefront to display Charm rarity, durability, exact Tarot cost, and an affordability-gated PURCHASE action; Inventory also displays each acquired Charm's rarity and remaining summons.
- Connected Core command routing for Charm acquisition and added summoned-battle durability tracking for Dosa Call and Soul Etcher Substitute. Durability decreases once when the battle ends; finite-durability Charms are removed after their final summoned battle.
- Changed Dosa Call to a flat 3 MP cost; no Talismans are required and the Player retains any MP beyond the 3 spent.
- Updated Authorities/07_GAMEPLAY/COMBAT/Companions/Charms/CharmYomas.md and Documentation/Merchant.md.
- Incremented Gameplay State to 1.3.0, Core Entry to 1.8.0, and Interface Authority to 1.13.0.
- Isolated Gameplay State smoke checks passed for session offer initialization, Tarot consumption, durability decrement/idempotence, and Master permanence. No browser, gameplay, or in-engine test was run.

### Resident Evil-style item context menus

- Replaced hover-following item tooltips across Inventory, General Merchant, and Old Hag with click-selected contextual submenus anchored beside the selected item.
- Context menus remain open when the pointer leaves the item; clicking the selected item again or clicking elsewhere closes them, and selecting another item switches the active submenu.
- Kept item-specific descriptions, details, purchase controls, and inventory actions within each item's contextual submenu. Existing transaction rules and command routes remain unchanged.
- Added viewport-aware positioning that opens the submenu to the right or left as space allows, repositions it on scroll or resize, and bounds long menus with their own internal scrolling.
- Incremented Interface Authority version to 1.12.3.
- Updated `Documentation/ServicePanel.md`. Source-level verification only; no browser or in-game visual test was run.

### Strict item-hover tooltip behavior

- Tooltips appear immediately when the pointer enters an item and hide immediately when it leaves the item's actual bounds.
- Hit-testing treats grid gaps, panel padding, and the tooltip overlay itself as outside the item. Only one tooltip is shown at a time, with no hover-start or linger delay.
## 2026-12-22

### Status service navigation

- Removed Status from the legacy sidebar navigation. Status and its expandable Session Status sub-menu are accessed through the header Service Panel; the sidebar now contains Abilities, Dog, Occult, and Purification.
- Kept `setPanel("STATUS")` and the legacy `setPanel("SESSION")` compatibility route directed to the header Status service.

## 2026-12-22

### Dosa Shield, Tarot, and Dog BARGAIN alignment

- Changed Shield to reduce incoming damage by 1 per hit for the entire party for 2 turns, while restoring 1 HP to the Player for 1 turn. Runtime now applies and expires the reduction on each living party participant.
- Confirmed Fuse Tarots consumes two regular Tarots and creates a Lucky Tarot with one randomly retained input skill at equal 50/50 odds. Updated the Skill Ledger and dossiers to record the existing feed rewards: regular Tarot restores 1 HP and grants 1 GP; Lucky Tarot restores 2 HP and grants 3 GP.
- Renamed Dog's former CALL command to BARGAIN. When Dog has 0 HP, the Player pays 50% of current HP, 1 Talisman, and 1 MP; Dog revives at 50% maximum HP with full MP.
- Kept Dosa's separate Charm Call unchanged: it summons a Charm's Yōma into an empty Companion slot for 3 Talismans and all current Player MP.
- Updated the Dosa, Player, Dog, and Skill Ledger records to distinguish Charm Call from Dog BARGAIN.

### Dosa Seal — Medium Chance alignment

- Corrected the Dosa class dossier to specify Seal's Medium Chance (40%) instant-kill probability.
- Made the runtime's 40% Seal success threshold explicit as `SEAL_SUCCESS_CHANCE` and used it for the legacy Purification command resolution.
- Verified the Skill Ledger already specifies 0.40 (40%). Seal continues to consume all current MP, use a 3-turn cooldown, exclude Boss and Swarm Yōma while allowing Stalkers, and cost 1 HP on a miss.


### Swarm size and derived combat stats

- Changed Wisp Colony from Large to Medium; its Swarm-derived profile is now 4 HP / 3 damage.
- Changed Worm Swarm from Large to Small; its Swarm-derived profile is now 2 HP / 2 damage.
- Updated the canonical Yōma dossier and runtime roster. Existing Swarm category modifiers and skill assignments remain unchanged.

### Dog — Scratch Fleas regeneration

- Documented the independent 20% HP-restoration roll that occurs when the existing 20% Scratch Fleas turn-interruption trigger activates. A successful HP roll restores 1 HP, capped at Dog's maximum; this is a 4% overall chance per Dog turn.
- Scratch Fleas continues to restore 1 MP on its trigger, capped at 5 MP, and still consumes Dog's entire Companion slot, including Pester bonus actions.
- Updated the Dog and Combat Flow dossiers to record the passive's complete behavior.

### Talker encounters — shared turn integration

- Added a dedicated Talk encounter mode to Turn Authority. Talkers use the existing Battle/Turn lifecycle and Player phase, while Companion turns, Enemy AI, and ordinary round-end combat resolution are bypassed.
- Replaced Inspect with Talk during an active Talk encounter. Talk exposes Refuse and Give Item; Give Item opens inventory and validates the selected entry against canonical skill, Spellbook, and Charm ledgers before consuming one exact requested item.
- Added Yamauba and Nurikabe demand records. Yamauba requests Tarot, Lucky Tarot, or Gold; Nurikabe requests a specific Spellbook from the Spellbook ledger, Tarot, Lucky Tarot, or a Yōma Charm. Demands persist across refusals and relocation.
- Refusal ends negatively. Yamauba relocates to a different valid brown room region on the same floor; Nurikabe remains blocking. Returning from inventory without the requested item resolves as a negative encounter without consuming anything.
- Attack, Guard, and active skill attempts end neutrally before their executors run. No costs, combat actions, damage, or effects are applied; Yamauba is impressed by the Player's viciousness and Nurikabe is intimidated.
- A satisfied Yamauba delivers ominous commentary. A satisfied Nurikabe crumbles, its movement-blocking edge markers and inspect targets are removed, and the passage becomes traversable.
- Added actual geometry-bound placement validation for initial and relocated Yamauba instances against wall, pillar, and chest geometry. Initial placement remains valid on any non-water floor tile; post-refusal relocation is restricted to a different room region.
- Updated Yōma battle adaptation to recognize Talk encounters without trying to instantiate combat-profile enemies.
- Static JavaScript syntax parsing passed for the six modified runtime modules. An isolated Turn Authority check confirmed Talk mode remains in the Player phase and bypasses Companion, Enemy, and round-end callbacks. No browser/gameplay test was run; in-game verification remains required.

### Generated dungeon map runtime integration

- Connected the generated dungeon map asset to startup: `CORE_ENTRY.js` loads and decodes the selected catalogue BMP before runtime initialization, then registers it as the `worldMap` asset.
- Updated `WORLD_AUTHORITY.js` to require the registered map asset and pass it into `WORLD_INSTANCE.js`.
- Updated `WORLD_INSTANCE.js` to build floor, wall, walkability, and collision data from decoded map tiles when map data is supplied; retained the existing hardcoded layout only for direct callers that omit map data.
- Kept player spawn on the existing start tile when walkable; otherwise, selected the nearest walkable tile to the map center.
- Routed the selected map to the interface menu backdrop so the menu and runtime use the same map asset.
- Retained the soft `MAP_OBJECTS_NOT_INSTANTIATED` warning for door edge markers; yellow wall-Yōma markers now instantiate Nurikabe wall runs.
- Generated-map mode now loads the map-matched `.objects.json` sidecar alongside the BMP. Chest, torch, and pillar placements are passed to World Instance and use their existing construction, lighting, inspection, and material-registration logic.
- Normalized editor cardinal edge labels (`N/E/S/W`) for the existing torch and pillar placement functions; torch and pillar placements remain independent and can share an edge.
- Old Hag placements use the existing Yamauba model through Yōma Instance Authority, positioned at the authored tile center.
- Consecutive collinear yellow wall markers are grouped into one Nurikabe instance. Its midpoint, facing, and horizontal model span are derived from the authored run length; a two-edge run creates one two-tile-wide model. Separate runs create separate instances.
- Maps without an object sidecar remain compatible; they load with no editor-authored object placements.

### Interface Authority — configurable world minimap

- Added a world minimap beneath the XANADU header in the upper-left of the game interface.
- Draws terrain, decoded edge markers, and the live Player position and facing direction from the shared `worldMap` asset and World Authority state.
- Added an opacity control, title-bar dragging, and native window resizing with minimum dimensions and interface-bound positioning.
- Hides the minimap while the main menu is active and cancels its animation frame during interface shutdown.
- Updated Interface Authority version from `1.7.0` to `1.8.0`.
- The minimap was confirmed working in the user's browser. No broader browser or automated test suite was run.

## 2026-12-22

### Dungeon Map Designer — standalone pixel editor

- Added a standalone browser-based dungeon map editor at `Authorities/03_GEOMETRY/DUNGEON_MAP_DESIGNER.html`.
- Added four exact terrain colors: black boundary/blocked cells, grey corridors, brown rooms, and blue water.
- Added three edge-marking colors: green unlocked doors, red locked doors, and yellow wall Yōma.
- Added grid dimension controls, pixel painting, edge marking, erasing, clearing, undo, and PNG export.
- Defined the parseable `XANADU_DUNGEON_MAP_V1` PNG encoding: logical cells occupy center pixels and shared/boundary edges occupy separate pixels in a `(2W+1) × (2H+1)` image.
- Added `parseMapImageData` to `DUNGEON_BUILDER.js` to validate and decode terrain cells and edge markers; preserved terrain labels in build-plan floor descriptors.
- Each painted corridor cell represents exactly one map tile. The editor/export does not expand, contract, smooth, or infer corridor dimensions.
- Existing Architecture and Material Authority texture-placement behavior was left unchanged. Door and wall-Yōma markers are decoded as layout metadata; their runtime object placement is not yet connected.


### Repository authority directory consolidation

- Consolidated the numbered authority systems under the root `Authorities/` directory, covering `00_CORE` through `11_VALIDATION`.
- Preserved the established `Authorities/03_GEOMETRY/04_MATERIAL/` nesting.
- Removed the duplicate root-level `10_GENERATION/CREATURE_GENERATION_PIPELINE.md`; retained the canonical document at `Authorities/10_GENERATION/CREATURE_GENERATION_PIPELINE.md`.
- Preserved the root `index.html` and `CHANGELOG.md`.
- Verified that no numbered authority directories remain at the repository root and that exactly one creature-generation pipeline document remains.


### Creature generator — dossier submission and bone preview

- Selected Google Gemini Helium as the default LLM through Google's OpenAI-compatible API; configured the model and endpoint by default while keeping provider settings replaceable.
- Added a browser authoring page for uploading Markdown or text creature dossiers and submitting optional structural notes.
- Extended the API with a multipart dossier-upload route while retaining the JSON backend-call route.
- Added persistent per-generation skeleton JSON and a generated PNG showing front and side projections of the actual bone endpoints.
- Added retrieval endpoints for generation metadata, preview images, and skeleton JSON.
- Added Free-tier data-use and quota warnings to the setup guide and browser page; no API credentials were committed.
- No live Gemini call or service runtime test was performed in this commit.


### Creature generator service — first executable stage

- Established a Python FastAPI authoring service inside `Authorities/10_GENERATION/SERVICE/`.
- Added a configurable OpenAI-compatible LLM adapter and `POST /api/generation/bones` for dossier-to-skeleton generation.
- Added a normalized bone schema and validation for unique IDs, one root, parent references, non-zero bone lengths, and hierarchy cycles.
- Added local setup instructions, environment configuration, and secret-file exclusions.
- Reframed the full pipeline as three production processes: bone generation, physical anatomy construction, and skin/texture generation. Marching cubes extracts surface geometry; diffusion generates texture imagery.
- No LLM provider credentials or diffusion model were selected or committed. No runtime enemy integration was added.
- Automated tests and live model calls were not run.


### Creature generation pipeline design

- Added the proposed anatomy-first creature-generation pipeline under `Authorities/10_GENERATION/`.
- Defined the Anatomical Interpreter, Anatomical Commonality Library, Skeletal Generator, Creature Builder, and Creature Wrapper, with the skeleton serving as the builder's structural contract.
- Recorded separation of marching-cubes surface extraction from mesh optimization, and the WebGL/Three.js browser-runtime requirements.
- Defined authoring approval and runtime instancing boundaries; combat authority and canonical enemy data remain separate.
- Documentation only; no generator, model integration, asset processing, or runtime instancer has been implemented or tested.


## 2026-12-22

### Combat ability runtime integration

- Connected Mercenary Combat Stim Adrenaline (0 cost, 2-turn cooldown, +1 friendly damage for 1 turn) and Ironhide (2 MP, half incoming damage for 2 turns) through the Player class/subclass executor.
- Connected Mercenary Bullet Diamond Rain (4 MP, 1 damage to all enemies, 20% cast-level double-damage roll) and retained the existing Salpeter handler.
- Connected Brawler/Pugilist Blitz (3 MP, three 1-damage hits, then suppresses the target's next Enemy-phase action for 1 turn) and retained Roundhouse.
- Connected Soul Etcher Crystalize (1 damage per use; third consecutive use adds a 3-damage explosion and resets the combo) and Substitute.
- Substitute now summons a selected targetable Charm Yōma by Charm ID, redirects incoming Player damage to it for 2 turns, prevents it from taking a normal Companion action, and removes it on defeat, expiry, or battle end. The Charm item is retained.
- Extended shared damage resolution so Adrenaline and Ironhide apply to both core combat damage and Yōma skill damage.
- Completed Embalm's 1 damage-per-round-end effect until target death. Embalmed deaths forfeit normal combat loot and create a persistent Burial Mound in inventory when battle resolves.
- Create Tarot now converts a selected Burial Mound into one Tarot containing one recorded fallen-Yōma ability. Fuse Tarots now consumes two regular Tarots and creates a Lucky Tarot with an equal random choice between their two stored skills. Existing Dog Tarot feeding awards 1 GP for a regular Tarot and 3 GP for a Lucky Tarot.
- Added explicit target-selection command suffixes for Embalm, Seal, Adrenaline, Ironhide, and Substitute.
- Kept Seal at the established 40% Medium Chance; did not apply the conflicting 20% value from the later outline. Removed an unspecified Shield cooldown. Kept Dosa Burn attached to its selected target rather than transferring the effect to another enemy if the first target dies.
- Corrected the Spell executor's fallback error string and kept incomplete or underspecified abilities unavailable, including Panacea (activation cost), Mark (active duration), Phosphorous (damage duration), Hound's MP payer, Stinger base damage, and the unresolved stance/chamber/Body Horror rules.
- Updated the Player, Combat, Combat Flow, Yōma, Charm Yōma, and Dog dossiers to reflect the implementation and remaining gaps.
- Corrected Dog's MP reference: Dog starts with 6 MP, maximum MP is unspecified, and MP restoration is not implemented.
- Static JavaScript syntax parsing passed for the modified combat entry, class authority, skill executor, skill ledger, and Player action validator/resolver. No gameplay test suite or in-engine runtime test was available/run; behavior still requires in-game verification.

### Combat class and companion design guide

- Updated the Player dossier with the supplied class and subclass rules for Dosa, Mercenary, Hunter/Hound, Brawler, Gambler, and Soul Etcher.
- Preserved established rules where the new outline conflicted or omitted a previously defined effect: Seal remains 40% (Medium Chance); Osmose remains 1 HP for 1 MP; Transmog remains 1 MP to convert the selected Spellbook into one Talisman.
- Added Mercenary Adrenaline's 0 cost / 2-turn cooldown, Panacea's Medium Chance (40%), Ironhide's 2 MP / 2-turn half-damage effect, and Diamond Rain's Low Chance (20%) double-damage rule.
- Expanded the Yōma dossier with Hound's Poach ability and explicitly recorded the unresolved conflict between Hound's 0 MP baseline and the MP costs listed for Bodyguard and Assault.
- Expanded the Charm Yōma dossier with Hunter Mark, Mercenary support abilities, and Soul Etcher interactions.
- Rewrote Combat and Combat Flow as the shared authority/turn reference, preserving the distinction between Player Class Abilities, Subclass Abilities, Spellbook Spells, and Yōma Skills.
- Recorded incomplete parameters rather than inventing costs, probabilities, durations, target rules, or resource payers. Six of the twelve 12 Chambers outcomes are defined; the other six and the explosion's HP basis remain unspecified.
- Documentation pass only; runtime implementation changes follow this guide and will be recorded separately.

## 2026-12-22

### Spellbook spell design documentation

- Documented the canonical effects for Entice, Embolden, Enthrall, Vigilance, Inspired, Restore, and Renew on their individual Spellbook pages and in the Player dossier.
- Recorded Entice and Enthrall as Low Chance (20%), target-bound effects that persist until the affected enemy dies, with no fixed turn duration.
- Recorded Embolden's +1 damage for all friendly Companions on their next turn.
- Recorded Vigilance's independent 50% dodge roll for every incoming hit during its 1-turn duration.
- Recorded Inspired's +1 MP per turn and +1 damage for the same 2 turns.
- Recorded Restore's 2 MP cost / 4 HP heal and Renew's consumption of one eligible friendly Yōma to restore 30% of Player maximum HP; Dog and class-based Companions are excluded.
- Updated the Player dossier with the defined Spellbook Spell catalogue and an explicit runtime-status boundary: acquisition is connected, but general Player Spellbook Spell combat execution is not yet connected.
- These are documentation updates only; no Spellbook Spell runtime handlers were added in this change.


### Spellbook catalogue and Merchant corrections

- Added Silenced to Writhing Tome while retaining Dog-exclusive Subsume.
- Replaced the incorrect Dissonance spell-restriction entry with its 20% Companion Yōma attack effect; added Silenced as the 2-turn Player Spell/Subclass Skill restriction.
- Added canonical descriptions and structured rule metadata for all nine Spellbook Conditions.
- Updated Merchant Spellbook contents and inventory Spellbook inspection to display Condition descriptions. Spell names now use Skill Ledger display names, preserving Quickstep spelling.


### Combat, progression, and inventory

Merged in [PR #2](https://github.com/ArcWerkz/Xanadu/pull/2) — *Implement exploration, combat, XP, and Spellbook updates*.

- Added size-based Player XP rewards for defeated Yōma: Small 2, Medium 4, Large 6, and X-Large 8 XP. An active living Cursed Mirror participant halves the award.
- Defined Dosa's Seal: consumes all current MP, has a 3-turn cooldown and a 40% instant-kill chance, excludes Boss and Swarm targets, and costs the Player 1 HP on a miss.
- Added Dog's Form 3 Bite follow-up after positive direct Player damage to a living enemy. The follow-up is limited to a live Dog participant at Form 3 or higher; damage-over-time and companion damage do not trigger it.
- Gated Dog's Pester response passive behind Form 5.
- Added Guard as a player-selected ability for the Player, Dog, and friendly Charm Yōma. Guard consumes the acting character's action and caps incoming damage at 1 per hit during the following enemy turn; it expires at round end.
- Changed the exploration back input (S / ArrowDown) to turn the Player around rather than move backward. Extended Inspect to scan one tile ahead and then two tiles ahead, nearest first.
- Connected Spellbook READ: it uniformly selects one unlearned Player-eligible Spell or unacquired Condition from the selected book, grants exactly one result, and consumes the book. Dog-exclusive Spells are excluded; a book with no eligible result is retained.
- Added Form 13 Dosa Transfer context action for Spellbooks with Conditions. It equips one listed Condition in Dog's single persistent slot, replacing the prior Condition; the physical book is retained. The slot marker is attached to Dog in battle only while he is present; Condition-specific passive execution remains outstanding.
- Preserved TRANSMOG: converts the selected Spellbook into one Talisman. Selected-item targeting supports inventories containing multiple Spellbooks.
- Reconciled Merchant Spellbook entries with the nine-book canonical catalogue and corrected Spell/Condition assignments. Restored the currently defined Temperance, Dissonance, and Curse Word descriptions.

- Corrected the canonical Condition descriptions: Burned, Befuddled, Confused, Stalwart, Frenzied, Dissonance, Temperance, and Curse Word. Added Silenced to Writhing Tome; Silenced prevents Player Spell and Subclass Skill use for 2 turns. Dissonance is not a spellcasting restriction.

### Files changed

- `Authorities/00_CORE/CORE_ENTRY.js` — XP awards and level-ups, Dog Bite/Pester gates, Seal resolution, and Spellbook Read/Transfer commands.
- `Authorities/01_WORLD/WORLD_INSTANCE.js` — back-input turning and extended Inspect range.
- `Authorities/07_GAMEPLAY/COMBAT/Companions/Charms/CHARM_YOMA_PROFILE.js` — Guard added to all eight Charm Yōma profiles.
- `Authorities/07_GAMEPLAY/COMBAT/SKILL_LEDGER.js` — Seal target exclusions and 40% instant-kill chance.
- `Authorities/08_INTERFACE/INTERFACE_AUTHORITY.js` — canonical Merchant Spellbook entries, READ / TRANSMOG / conditional TRANSFER context actions, and Player XP progress display.
- `Authorities/07_GAMEPLAY/GAME_STATE_AUTHORITY.js` — Spellbook Read/Transfer state operations and Player XP threshold/level-up progression.
- `Authorities/07_GAMEPLAY/COMBAT/Player/Player.md` and `Companions/Dog.md` — updated runtime, progression, and canonical Spellbook Condition records.
- `Authorities/07_GAMEPLAY/COMBAT/Spellbooks/*.md` — documented canonical Condition effects on the corresponding Spellbook pages; added Silenced to Writhing Tome.


### Follow-up reference and design records

- Recorded Player starting stats (WIT/SOUL/HUMANITY/MIGHT = 1), Dog's 6/6 MP baseline and 1 MP per 2 turns restoration rule, 20% Scratch Fleas trigger, unique Boss random skill slots, and the continued doubling GP thresholds through Form 14.
- Extended Gameplay State validation and Dog GP caps through Form 15; initialized the Player's four stats and Dog's MP pool.
- Added unique, without-replacement Spellbook/Condition random slot assignment for manifestation Bosses.
- Updated the Dog dossier with the Condition effects already present in the Skill Ledger and the remaining undefined Conditions.

- Expanded the Dog dossier to the full 16-form model, recorded confirmed form/level passives and their effects, and marked unresolved GP thresholds and progression details without extrapolating them.
- Added the shared Guard definition to `SKILL_LEDGER.js`, covering its 1-damage-per-hit cap during the following enemy turn and round-end expiration.
- Updated the Yōma dossier with the Boss/Swarm-only Seal exclusions, confirming Stalkers remain eligible, and recorded size-based XP rewards plus the Cursed Mirror penalty.
- Updated the Player dossier with the current Seal and Spellbook inventory behavior, Player stat/level rules, additive accessory stat values, and both independent inscription families.
- Added nine individual Spellbook Markdown pagers under `Authorities/07_GAMEPLAY/COMBAT/Spellbooks/`, one for each entry in the canonical catalogue.

### Validation

- Automated tests were not run for this change set.

## 2026-12-23

### Accessory design dossier

- Added the Player Accessories dossier with the confirmed equipment slots, additive rarity bonuses, both mechanical inscription families and their activation conditions, and the Old Hag's 500-Gold accessory price.
- Recorded unresolved generation and timing details explicitly rather than inventing them.

### Accessory runtime — first implementation slice

- Added Old Hag accessory purchases at 500 Gold each, with a random WIT / SOUL / HUMANITY / MIGHT assignment on purchase.
- Added the Equipment submenu with Head/Face, two Ring positions, Earring, Brooch, and Amulet slots; inventory accessories can be equipped and equipped items can be returned to inventory.
- Accessory STAT and MAX HP / MAX MP bonuses are derived from currently equipped items and are removed when unequipped; base Player stats are not permanently changed.
- Old Hag purchases currently use Common rarity because rarity roll weights are not defined. Amulets currently roll either +1 MAX MP or +1 MAX HP.
- Inscription generation and combat effects remain unconnected pending confirmation of the original inscription data and unresolved timing/stacking rules.
- Updated the Player and Accessories dossiers to reflect the equipment rules and runtime boundary.
- No browser/gameplay test was run; in-game verification remains outstanding.

### Inventory and shop interface presentation

- Updated Inventory, Merchant, and Old Hag item presentation to use compact icon-sized grid cells with hover-revealed item details.
- Item actions are hidden until the corresponding item is clicked; the selected item's action area then opens within the grid.
- Inventory stack quantities are displayed as badges on item icons rather than as separate quantity rows.
- Added representative icons to inventory category tabs.
- Preserved existing inventory search, category filtering, sorting, purchase availability, and command routing.
- Updated `Authorities/08_INTERFACE/INTERFACE_AUTHORITY.js` only. No separate UI dossier was found for these presentation rules; this changelog entry records the interface change.
- Source verification completed; browser/gameplay visual testing was not run.

### Merchant integration dossier

- Added `Documentation/Merchant.md` as a root-level process dossier tracing the general Merchant catalogue and the Old Hag accessory shop through Interface, Core command routing, and Gameplay State.
- Documented the implemented versus unfinished purchase paths, merchant inventory data seam, current accessory runtime behavior, and mismatch with the defined accessory economy.
- Source-level trace only; no browser/gameplay test was performed.

### Merchant Spellbook rarity pricing

- Gameplay State now assigns each canonical Spellbook a random Nameless, Timeless, or Transcendent rarity once at runtime start and stores the result for the session.
- Spellbook prices use a 100 Gold base multiplied by the literal rarity Gold factor: Nameless ×100 (10,000 Gold), Timeless ×250 (25,000 Gold), Transcendent ×400 (40,000 Gold).
- Merchant product cards now display the assigned rarity and calculated Gold price. Purchase controls remain disabled; this change does not implement buying.
- Updated `Documentation/Merchant.md` with the runtime assignment, pricing formula, and current purchase boundary.


### Merchant Spellbook purchasing

- Connected the general Merchant's session-priced Spellbook offers to a working purchase command.
- Gameplay State validates the canonical Spellbook offer and available Gold, then deducts the displayed price and adds one physical Spellbook carrying its session rarity in a single state commit.
- Interface product cards now expose PURCHASE for configured Spellbook offers and disable it when the Player cannot afford the item. Charm purchasing remains unavailable because its Tarot costs and purchase rules are not defined.
- Core routes `merchant.buy.<spellbookId>` and records successful purchases or errors in the gameplay log.
- Purchasing acquires the physical Spellbook only; existing Inventory READ / TRANSFER behavior remains the next step. Offers remain listed because finite stock and refresh rules have not been defined.
- Updated `Documentation/Merchant.md`. Source-level verification only; no browser or gameplay test was run.


### Inventory and shop category glyph identity

- Applied category-specific fallback glyphs and backgrounds across Inventory, Merchant, and Old Hag item icons and category tabs.
- Spellbooks use a gold open-book glyph on blue; Accessories use a gold Ring on brown; Tarots use a gold coffin silhouette on purple; Talismans use a gold Chinese talisman silhouette on red.
- Gold uses its own gold coin icon with no category background and is excluded from the Inventory category-tab strip.
- Preserved optional per-item and per-category image sources; missing or failed images fall back to the category glyph.
- Updated the Merchant and Accessories dossiers with the shared visual specification.
- Source-level verification only; no browser or in-game visual test was run.


### Inventory and storefront hover tooltips / icon grid correction

- Corrected the shared Inventory, General Merchant, and Old Hag product-card CSS so item details are hidden at rest and appear only for the card currently hovered.
- Removed the selected-card rule that permanently exposed item details; selection no longer pins the tooltip. Context actions remain associated with the clicked item and appear when that item is hovered.
- Converted the item collection to a fixed 68 × 68 CSS-pixel icon grid with 12-pixel gaps, preventing cells from stretching to fill the row.
- Kept stack quantity badges on the icon cells and preserved existing purchase and inventory command routes.
- Updated the Merchant dossier with the corrected interaction and layout behavior.
- Source-level verification only; no browser or in-game visual test was run.


### Header service tray and expandable service panes

- Moved Inventory, Merchant, Session Status, and Equipment out of the permanent sidebar navigation into a compact header service tray to the right of the Xanadu title.
- Added an Options placeholder button. Selecting a service opens one shared display pane beneath the tray; selecting another switches the pane, and selecting the active button or close control collapses it.
- Reused the existing Inventory, Merchant/Old Hag, Equipment, and Session renderers and preserved their existing data and command paths. The sidebar retains Status, Abilities, Dog, Occult, and Purification.
- Changed item hover details to viewport-positioned overlays so they no longer extend the service pane's scrollable content or push purchase controls out of view.
- Updated `Documentation/Merchant.md` with the service-tray layout and interaction model.
- Source-level verification only; no browser or in-game visual test was run.


### Service Panel implementation dossier

- Added `Documentation/ServicePanel.md` describing the header service tray, shared accordion-style display pane, five service buttons, open/close behavior, and the relationship to the retained sidebar.
- Documented the current Inventory, Merchant / Old Hag, Session Status, and Equipment contents and command/data boundaries; recorded Options as a presentation-only placeholder.
- Documented the viewport-positioned hover inspector and the pane's independent scroll region.
- Source-level documentation only; no interface implementation changes or browser/gameplay tests were performed.


### Service Panel navigation and command context correction

- Routed Equipment's **OPEN INVENTORY** control to the header Inventory service, opening the shared Service Panel pane instead of selecting the legacy sidebar BAG panel.
- Corrected emitted interface command metadata to identify the currently active service or sidebar panel, rather than always reporting the previously selected sidebar panel.
- Incremented the Interface authority version to 1.11.1.
- Updated `Documentation/ServicePanel.md` to describe the corrected Equipment-to-Inventory route.
- Source-level verification only; no browser or gameplay test was run.

### Status service and cursor-following item tooltips

- Added Status to the header Service Panel tray. Status displays the existing Player / Dog status, active conditions, and equipment summary.
- Added a bottom-left icon control within Status that expands or collapses Session Status in place as a nested sub-menu; it does not open a separate service window. Legacy programmatic SESSION selection opens Status with the sub-menu expanded.
- Changed item tooltips to appear beside the pointer cursor, follow pointer movement, and flip sides near viewport edges.
- Kept the Service Panel's existing bounded frame and content scrolling. Only item tooltips escape clipping: the active cursor-following tooltip is temporarily moved to the interface root and displayed above the panel as an overlay.
- Incremented Interface authority version to 1.12.0.
- Updated `Documentation/ServicePanel.md`.
- Source-level verification only; no browser or in-game visual test was run.


### 12 Chambers loading-rule correction

- Corrected the Sharpshooter cylinder: a qualifying event loads one round of its glyph into a randomly selected vacant chamber; the glyph is not assigned to a fixed chamber number.
- Repeated qualifying events may load additional rounds of the same glyph into other vacant chambers. Occupied chambers are never overwritten, and loading stops when all six chambers are full.
- Kept the six defined event triggers and their corresponding effects unchanged.
- Updated the Gambler dossier, Combat and Combat Flow references, and Skill Ledger metadata to match the corrected random-vacant-chamber rule.
- Corrected the prior documentation claim that six outcomes remained undefined; all six outcomes are defined.


### Hierophant MP overflow update

- Updated Hierophant to restore current MP by an amount equal to the Player's current HP, without consuming HP.
- If restored MP exceeds the existing maximum MP, maximum MP increases by the overflow amount; the restored MP is not capped or discarded.
- Synchronized current MP and maximum MP in both Player state and the active combat participant.
- Preserved Hierophant's immediate additional Player action.
- Updated the Skill Ledger and Gambler, Combat, and Combat Flow dossiers.

### Combat HUD interaction placement

- Moved **Inspect** out of the turn-context command menu and placed it persistently above the Player party slot, so world inspection remains available regardless of the active combat turn.
- Repositioned the Event Log directly beneath the minimap's default starting position on desktop and mobile layouts.
- Incremented `INTERFACE_AUTHORITY.js` to version 1.19.0 and updated the Player HUD contract.
- Source-level verification only; no browser or in-game visual test was run.

### Hunter Hound two-form discipline
- Implemented Hound as a player-commanded Companion turn, including the 0-HP human-form turn exception.
- Added wolf and human silhouette gauges to the party HUD; the red fill tracks Hound's HP.
- Hound enters human form at 0 HP. Human form permits only Guard and Eat; Revert appears on Hound's turn once the HP gauge reaches 50%.
- Reworked Eat to a 65% chance to deal 1 damage to any living enemy and leech up to 3 HP / 1 MP without consuming the target.
- Reverting at a full human-form gauge grants +2 damage and +1 HP regeneration for 2 Hound turns.
- Updated Gameplay State validation, Turn Authority, Hound skill registration and Skill Ledger, Hunter, master Player, and Yoma dossiers, Combat and CombatFlow documentation.
- Updated `INTERFACE_AUTHORITY.js` to version 1.20.0.
- Source-level verification only; no browser or in-game visual test was run.
- Authority versions advanced for this pass: CORE_ENTRY 1.8.4, TURN_AUTHORITY 1.3.1, GAME_STATE_AUTHORITY 1.3.2, SKILL_LEDGER 1.0.1, COMBAT_ACTORS 1.2.1, and INTERFACE_AUTHORITY 1.20.0.

### Main menu interface version

- Added the current Interface Authority version to the main menu, positioned unobtrusively at the lower-right edge.
- Kept the existing in-game header version display unchanged.
- Incremented Interface Authority to 1.24.3.
- Source-level verification only; no browser or in-game visual test was run.


### Dog BARGAIN companion-slot visibility

- Added an immediate **BARGAIN** control over Dog's Companion slot when his current HP reaches 0 or below.
- The control overlays the dimmed Dog status without inheriting its reduced opacity; Dog's name and HP / MP / GP remain visible beneath it.
- The control routes through the existing `Dog.bargain` command. Revival requirements and effects are unchanged.
- Incremented `INTERFACE_AUTHORITY.js` to version 1.24.7.
- Updated the Player dossier to specify the slot-overlay presentation.
- Source-level verification only; no browser or in-game visual test was run.


### Fuse Tarots as a Dosa-only Tarot item command

- Removed the standalone **FUSE TAROTS** action from the Mystic Arts / Occultism command wheel while preserving Fuse Tarots as a Dosa-exclusive Occultism skill.
- Added a Tarot Inventory selection flow: select one regular Tarot, then choose **FUSE WITH SELECTED** on a second regular Tarot. The item command submits both inventory indexes to Core.
- Core now validates Dosa eligibility, out-of-battle use, distinct inventory entries, regular Tarot categories, and each Tarot's stored skill before consuming both and creating one Lucky Tarot.
- Preserved the existing equal 50/50 choice between the two stored skills and the Lucky Tarot's existing Dog feed rewards. Lucky Tarots cannot be selected as fusion inputs.
- Updated the Skill Ledger and Player, Combat, and Combat Flow dossiers. Runtime versions: CORE_ENTRY 1.8.11; INTERFACE_AUTHORITY 1.24.8.
- Source-level verification only; no browser or in-game test was run.


### Runtime map discovery ledger and confirmed map preview

- CORE now scans the public GitHub MAPS folder at session startup instead of treating `catalogue.json` as the runtime allow-list.
- The session `mapLedger` records every discovered BMP map ID and whether its matching `.objects.json` sidecar exists. New maps committed to the folder are recognized automatically on the next session start; sidecars remain optional for BMP-only maps.
- The existing `mapCatalogue` runtime asset name remains as a compatibility alias to the discovered ledger.
- Rebuilt Map Select as a two-column layout: available map IDs in a sidebar and a large preview of the currently highlighted map.
- Changing the highlighted map clears confirmation. A dedicated checkbox confirms the previewed map; Start Game remains disabled until that exact map is confirmed and launches with its ID.
- Preserved the selected character display and existing Start Game, Change Character, and Return to Main Menu flow.
- Updated the MAPS README and Dungeon Builder changelog to document automatic discovery, optional sidecars, and explicit map confirmation.
- Runtime versions: CORE_ENTRY 1.8.15; INTERFACE_AUTHORITY 1.25.5.
- Source-level verification only; no browser, hosted GitHub API/CORS, map-preview, or in-game test was run.

## 2026-12-23

### Dungeon Map Designer — docked desktop workspace

- Redesigned the standalone Dungeon Map Designer around a professional graphics/CAD-style workspace: compact application/action bar, persistent left Toolbox, central fitted map viewport, and right Properties dock.
- Moved editing actions into the top bar and grouped dimensions plus local BMP/JSON import into the Properties dock. Terrain, edge, room-marker, and object palettes remain visible beside the canvas.
- Removed routine page/canvas scrolling on desktop. The map now scales to fit the available viewport while retaining pixelated rendering and accurate pointer-to-cell mapping.
- Preserved the existing map data model, BMP and sidecar formats, painting/placement logic, validation, undo, and paired export.
- Updated the Dungeon Builder changelog and MAPS README with the new layout and operating locations.
- Source-level verification completed: embedded script parses, required control IDs are present and unique, and the canvas is constrained to the workspace viewport. Browser visual/interaction testing was not performed.

### Dungeon Map Designer — canvas navigation and collapsible docks

- Added mouse-wheel zoom centered on the pointer, toolbar zoom controls, 100% view, and Fit View.
- Added middle-mouse and Space + left-mouse panning, including when starting from empty viewport space. The pan modifier prevents painting during navigation.
- Added independent TOOLS and PROPERTIES dock collapse/restore controls, allowing the central map workspace to expand.
- Kept map painting, edge snapping, room-marker placement, object placement, and the BMP/JSON data contract unchanged. Pointer-to-map coordinates account for canvas zoom and pan.
- Fit View is applied at startup, viewport resize, dock changes, local map import, dimension changes, and undo across different map dimensions.
- Updated the Dungeon Builder changelog and MAPS README with the navigation and dock controls.
- Source-level verification completed; browser gesture and visual testing was not performed.


### Authored dungeon Player start-position handoff

- Replaced the Dungeon Builder parser's hidden, non-enumerable `startPosition` property on the placements array with an explicit parsed object containing `placements` and `startPosition`.
- Updated CORE and Geometry Authority map loading to transfer authored start coordinates and cardinal facing as explicit map data; CORE startup diagnostics now report the parsed Player start position.
- Preserved the sidecar schema and direction convention (0 North, 1 East, 2 South, 3 West), along with World Instance startup and fresh-session reset behavior.
- Updated Geometry Authority to version 1.4.1 and synchronized the Dungeon Builder changelog and MAPS README.
- Source-level verification only; no browser or in-game test was run.


### Dungeon Map Designer — Boss and Stalker skull markers

- Replaced Boss Marker and Stalker Spawn Marker color swatches with skull glyphs in the Toolbox and on the map canvas.
- Retained red Boss and violet Stalker distinction, existing marker data, sidecar format, and runtime spawn behavior.
- Source-level verification only; no browser visual test was run.



### Dungeon Builder — floor manifest and transition data functions

- Added the `.dungeon` plain-text manifest contract with explicit floor count and ordered per-floor BMP/sidecar references.
- Added the `.mapdata` plain-text sidecar contract for existing placements and Player start position plus identified Area Transition, UP Stairs, and DN Stairs records.
- Preserved legacy BMP + optional `.objects.json` maps; manifests may reference legacy sidecars or `.mapdata` per floor, supporting single-floor and multi-floor authoring without mandatory conversion.
- Added validation for unique transition IDs, transition kinds, map bounds, area-line endpoints, cardinal facing, and optional destination references.
- Added ordered-floor stair pairing rules using top-to-bottom floor indices: UP creates DN below; DN creates UP above. Invalid top/bottom placements are rejected.
- This pass is limited to map data parsing and validation. It does not implement Designer floor-layer controls, transition registry UI, runtime map switching, Player instancing, or session logic.
- Updated the Dungeon Builder changelog and MAPS README. Source-level checks only; no browser or in-game tests were run.


### Dungeon Map Designer — floor layers, transition authoring, and sidecar integration

- Added 1–32 independent floor layers with floor selection, per-floor terrain/edge/object/start-position data, multi-file .dungeon manifest import, and per-floor export.
- Added blue Area Transition line placement using two selected endpoints, cross-floor transition registry selection, destination map/floor/transition assignment, and one-way or reciprocal-link authoring.
- Added UP/DN stair tools with blue/green reversed step and indicator geometry. Stair placement creates the adjacent-floor counterpart; repositioning and deletion maintain the generated pair.
- Export now includes each floor's BMP, legacy .objects.json, plain-text .mapdata, and both mapdata and legacy-JSON dungeon manifests.
- Extended .objects.json backward-compatibly with an optional transitions array. Dungeon Builder validates these records and includes parsed transition metadata in map plans.
- CORE and Geometry now load .mapdata preferentially, fall back to .objects.json, and expose transition metadata in the map asset. No Player instancing, runtime floor/map replacement, or session lifecycle changes were made.
- Updated Dungeon Builder changelog and MAPS README. Designer, Builder, manifest, and sidecar parser syntax/round-trip tests passed; no browser visual or in-game tests were run.
- Added optional generatedFrom references to transition sidecars so automatic stair counterparts remain paired through mapdata and legacy JSON export/import.

- CORE's map ledger now discovers and records .dungeon manifest IDs while retaining the existing BMP map-selection contract; multi-floor runtime loading remains deferred with session/world replacement.


### Player camera handoff foundation

- Kept the existing first-person camera as the Player's spatial representation; no separate Player scene object was introduced.
- World Instance now accepts an optional validated Player position when constructed, allowing a future replacement world to receive the existing position or a transition destination.
- Added a validated position setter for integer map coordinates and cardinal facing. Destinations must be unoccupied walkable floor cells.
- Exposed the map's authored transition records through the World Instance API and added a transition count to map diagnostics.
- Updated the Player dossier and MAPS README to distinguish this handoff foundation from the still-unimplemented coordinated world replacement and active travel.
- Source-level checks only; no browser or in-game test was run.


### World Authority replacement lifecycle

- World Authority now retains the active canvas, decoded map asset, and door-key callback needed to construct a replacement World Instance.
- Added `getMapData()` and `replaceWorld(mapData, playerPosition)`. Replacement carries the camera-based Player's current position by default or accepts a validated destination position, preserves the movement lock, and attempts to reconstruct the previous map/position if destination construction fails.
- Added the World Instance position/transition methods to World Authority's required interface and exposed the replacement operation through its authority API. World Authority version: 1.8.0.
- This operation is not yet called by CORE. Spatial, Geometry, Rendering, and map-content rebinding must be completed before it is safe to invoke during play.
- Updated Player and MAPS documentation. Source-level checks only; no browser or in-game test was run.


### Spatial world rebinding

- Added `SPATIAL_AUTHORITY.rebindWorld(world)` for use after World Authority replaces its World Instance.
- The operation validates the new World Instance, constructs a matching Grid, Collision, and Movement chain, and only then shuts down and replaces the previous Spatial systems. If construction fails, the current Spatial systems remain intact.
- Spatial Authority version advanced to 1.1.0. Existing movement and collision contracts are unchanged; no second Player position or floor map was introduced.
- Updated Player and MAPS documentation. Source-level checks only; no browser or in-game test was run.


### Geometry world rebinding

- Added `GEOMETRY_AUTHORITY.rebindWorld(world)` for an already-started Geometry Authority.
- The operation prepares a new Architecture instance and Material Authority against the replacement world's scene before releasing the previous Geometry resources. The Dungeon Builder is retained because its parsing/planning functions are not bound to a particular world scene.
- Geometry Authority version advanced to 1.5.0. The new method is exposed through both the authority object and named module exports.
- Updated Player and MAPS documentation. Rendering rebinding and CORE orchestration remain outstanding. Source-level checks only; no browser or in-game test was run.


### Rendering world rebinding

- Added `RENDERING_AUTHORITY.rebindWorld()` for an already-started Rendering Authority.
- The method reads the current Geometry systems, validates the replacement world's scene/camera/renderer and Material Authority, then refreshes Rendering's references and resets the material-application report to pending.
- Rendering Authority version advanced to 1.2.0. Rendering continues to borrow ownership from World and Geometry; it does not dispose or construct those resources.
- Updated Player and MAPS documentation. CORE orchestration and map-content rebinding remain outstanding. Source-level checks only; no browser or in-game test was run.


### Yōma instance world-root rebinding

- Added `YOMA_INSTANCE_AUTHORITY.rebindWorldRoot(worldRoot)` for map/world replacement.
- The method validates the replacement root, removes all currently tracked Yōma instances from their parents, and updates the authority's root reference. Yōma Generator's shared model templates remain untouched.
- Yōma Instance Authority version advanced to 1.1.0. Updated the Yōma and Player dossiers and MAPS README. CORE map-content reconstruction is still outstanding; source-level checks only, no browser or in-game test was run.


### Runtime dungeon manifest loading

- Added `GEOMETRY_AUTHORITY.loadDungeon(dungeonId)` to parse a `.dungeon` manifest and load all referenced floor maps in top-to-bottom order.
- Manifest-declared sidecar formats are honored per floor (`.mapdata` or legacy `.objects.json`); standalone `loadMap` retains automatic sidecar preference.
- Loaded floor records carry `dungeonId`, `floorIndex`, and `floorCount`, preserving existing terrain, placements, authored starts, and transition metadata.
- Geometry Authority version advanced to 1.6.0. Updated the Dungeon Builder changelog, MAPS README, and Player dossier. CORE has not yet been wired to this loader; no active runtime transitions are claimed. Source-level checks only; no browser or in-game test was run.


### World Authority Player-step callback

- Added `WORLD_AUTHORITY.setStepHandler(handler)` and invoked the registered handler after successful movement/session-step recording but before random encounter and manifestation checks.
- A handler returning `true` claims the step and suppresses ordinary encounter checks for that movement. Handler errors are logged and do not interrupt the movement pipeline.
- World Authority version advanced to 1.9.0. At this intermediate stage CORE had not yet registered the transition handler; the subsequent runtime transition integration below connects it.
- Updated Player and MAPS documentation. Source-level checks only; no browser or in-game test was run.


### Runtime dungeon transitions and camera-preserving world replacement

- Kept the existing first-person camera as the Player's spatial representation. No separate Player scene object, page reload, or session reset was introduced.
- World Instance accepts and validates destination position handoffs, exposes authored transition records, and can reposition the camera on a valid destination tile. World Authority replaces the active World Instance while retaining the current map/position for rollback; a different destination without an explicit arrival uses its authored start or normal fallback.
- Spatial Authority rebuilds Grid, Collision, and Movement against the replacement world. Geometry Authority rebuilds Architecture and Material Authority while retaining Dungeon Builder. Rendering refreshes its scene/camera/renderer/material references and reapplies destination materials. Yōma Instance Authority clears old instances and rebinds to the new World root.
- Geometry Authority 1.6.0 loads .dungeon manifests and every referenced floor in order, honoring each floor's declared .mapdata or .objects.json sidecar format. It validates adjacent-floor stair pairs and synthesizes a missing generated counterpart where appropriate.
- CORE_ENTRY 1.9.0 extracts reusable map-content activation, resolves UP/DN generated stair pairs and assigned Area Transition destinations, locks movement during handoff, rebuilds map-authored Yōma/inspect targets and key-drop routing, and reapplies world materials. Unassigned Area Transition lines remain inert. Transition movement does not also roll a random encounter.
- Gameplay State, Player identity/condition/inventory/progression, and session encounter counters are not reset during world replacement. Failed destination construction/rebinding triggers an attempt to restore the previous map and Player position.
- World Instance now renders lightweight stair-step markers and Area Transition floor lines from the authored records; these are functional indicators, not final art assets.
- Map-local Yōma, manifestation progress, and room key-drop assignments are not persisted across visits; authored content is recreated on re-entry.
- Updated Player and Yōma dossiers, MAPS README, and Dungeon Builder changelog. Source checks: JavaScript syntax parsing for CORE, World Authority, World Instance, Spatial, Geometry, Rendering, and Yōma Instance; transition matching checks for stair facing and Area Transition line/facing; manifest parser checks for ordered floors and declared sidecar formats. No browser visual or in-game tests were run.


- Updated Dungeon Map Designer transition-facing controls: Area Transitions can author their trigger facing, and generated stair pairs remain synchronized when facing is edited.
- World Instance renders lightweight UP/DN stair-step and Area Transition line indicators; the Player remains camera-based and the markers do not block movement.
- A transition arrival does not replace the map's authored reset position; session reset returns to the destination map's authored Player start.


### Final verification pass

- JavaScript syntax parsing passed for CORE_ENTRY, WORLD_AUTHORITY, WORLD_INSTANCE, SPATIAL_AUTHORITY, GEOMETRY_AUTHORITY, RENDERING_AUTHORITY, and YOMA_INSTANCE_AUTHORITY; the Dungeon Map Designer's embedded script also parsed.
- Mocked runtime checks passed for dungeon manifest ordering and sidecar selection, mapdata generatedFrom parsing, automatic stair counterpart generation, stair and Area Transition activation/destination resolution, CORE replacement/rollback, World Authority replacement/rollback/fatal restoration, and World Instance transition marker construction.
- No browser rendering, device, or in-game tests were run. The implementation is committed to main but still requires browser/gameplay validation.


### Dungeon Map Designer — two-point transitions and object selection

- Area Transition authoring now explicitly guides the user through Location 1 (start tile) followed by Location 2 (destination tile). Both endpoints are stored together and shown with numbered markers.
- Added a Select Objects tool that manipulates placements and room markers without selecting floor tiles: click to select, drag to move, right-click to delete, and double-click to rotate directional torches/pillars clockwise by 90 degrees.
- Room marker/key movement preserves room-terrain restrictions. Undo captures object moves, rotations, and deletions.
- Updated the MAPS README and Dungeon Builder changelog. Embedded JavaScript syntax validation passed; no browser interaction/visual or in-game testing was run.

- Kept the Toolbox independently scrollable so all tool groups remain accessible when the added selection controls exceed the viewport height.

### Player Room placement as startup fallback

- Corrected World Instance startup fallback to use the authored beige Player Room terrain placement, selecting the available tile nearest the center of that room's footprint rather than the center of the overall map.
- An explicit authored Player Position remains the first priority. The existing fixed coordinate and nearest-walkable fallback remain available only when no Player Room terrain exists.
- No Player Room object is spawned or instantiated; the existing map placement is only used to resolve the Player's starting tile.
- Updated the Player and MAPS documentation. World Instance version: 1.6.2.
- Source-level verification only; no browser or in-game test was run.

### Dungeon Map Designer — responsive layout without horizontal scrolling

- Reworked the Properties strip into a responsive grid so document, floor, and transition controls wrap within the available workspace width.
- Reworked Import Map / Export Map footer groups to wrap labels and controls rather than extending the workspace horizontally.
- Narrow layouts use vertical page scrolling only; the map viewport remains constrained and the Toolbox keeps its independent vertical scroll.
- Updated the MAPS README and Dungeon Builder changelog. Map data and import/export behavior are unchanged.
- Source-level CSS and markup checks only; no browser visual or interaction test was run.

## 2026-12-23 — Civilopedia-style Main Menu Help reference

- Rebuilt Main Menu → Help as a browsable reference library inspired by the Civilization VI Civilopedia's information architecture: major category tabs, a topic index for the selected category, and a dedicated article pane.
- Added six subject categories: Getting Started, Player, Combat, Companions, Exploration, and Items & Equipment, with focused articles covering Character Select, shared Player abilities, stats and level progression, class/discipline distinctions, turn order and action types, Inspect/Guard, defeat/retry, party Companions, Dog, Hunter's Hound, summoned Charm Yōma, movement and encounters, world transitions, Talk encounters, Spellbooks, Charms, Tarots, Inventory, and Equipment.
- Kept the content grounded in current runtime rules and existing gameplay dossiers; Help is explanatory and does not become gameplay authority.
- Added responsive category/index/article layout, article text escaping, and category/topic navigation. Interface Authority version: 1.25.17.
- Updated the Interface, CORE, Player, Combat, Gameplay State, and World dossiers to document the Help structure and authority boundaries.
- JavaScript syntax validation passed after removing module-only import/export syntax for the parser check. No browser visual/interaction test or in-game test was performed; no deployment was performed.

### Main Menu Help — expanded three-pane reference layout

- Corrected Help's menu-panel sizing: it now uses a dedicated full-width, centered panel instead of inheriting the 430px default Main Menu width.
- Kept major category tabs in a horizontal strip across the top, with horizontal scrolling when the tab row exceeds the available width.
- Kept category entries in a vertically scrollable left sidebar and the selected subject article in the main pane; the sidebar and article scroll independently.
- Preserved the two-column sidebar/article structure on narrow screens using compact sizing rather than collapsing the entries into the article column.
- Explicitly enabled pointer interaction on the Help panel, content region, navigation, and return control. Existing category/topic click handlers and article content are unchanged.
- Interface Authority version: 1.25.18. Updated the Interface Authority dossier.
- Source-level syntax and layout/navigation selector checks only; no browser visual/interaction or in-game test was performed.
## 2026-12-25 — Options service-tray dropdown correction

- Moved the dropdown trigger to the existing **OPTIONS** service-tray button. Pressing that button now exposes the five entries directly beneath it; the Options panel no longer contains a second dropdown button or nested entry list.
- Selecting an entry closes the tray dropdown and opens its content in the service pane. Return to Main Menu and Reset Run retain their Yes/No confirmations; Audio and Visual remain TBD; Controls retains the technical reference.
- Replaced the previous purple-gradient styling with the existing interface's dark panel, muted text, gold accent, border, and hover treatment.
- Updated Interface Authority to 1.26.9 and synchronized the Interface dossier. Source-level syntax and interaction checks only; browser visual/interaction and in-game testing were not performed.

## 2026-12-24 — Options dropdown and tab submenus

- Replaced the flat Options action grid with a dropdown containing the five defined entries: Return to Main Menu, Audio: TBD, Visual: TBD, Controls, and Reset Run.
- Selecting an entry closes the dropdown and opens that entry's submenu. Audio and Visual show TBD placeholders; Controls shows the technical control reference; Return to Main Menu and Reset Run show their existing Yes/No confirmations.
- Preserved the existing session return and current-instance reset actions.
- Updated Interface Authority to 1.26.8 and synchronized the Interface dossier.

## 2026-12-24 — Dog's Discipline and Occultism redesign; Brace / Hibernate correction

- Rebuilt Dog's Discipline to present Brace, the Form 13 Transfer interface, and a live Hibernation recovery display. While hibernating, it shows Dog's current HP, a wolf-silhouette portrait filled with bright purple, and remaining combat turns or successful world movement steps until 50% MAX HP.
- Moved Fuse Tarots out of Dog's Discipline and into Mystic Arts → Occultism as a third round-style button beside Embalm and Create Tarot. It opens a compact two-slot interface in the Occultism half of the Mystic Arts wheel, preserving the existing 50/50 fusion transaction.
- Removed only Fuse Tarots from Dog's Discipline. Restored and retained the Form 13 Transfer interface in Dog's Discipline; its existing Gameplay State/CORE transaction remains unchanged.
- Brace now costs 1 Dog MP, has a two-turn cooldown and two-turn duration, and redirects all enemy aggro without reducing incoming damage. While active, it has a 40% Medium Chance to leave Dog at 1 HP after a fatal hit. If the check fails, Swipe resolves immediately before Hibernate.
- Hibernate begins when Dog reaches 0 HP. In combat, Dog recovers 25% MAX HP per Dog turn and revives at 50% MAX HP with an immediate free Swipe. Outside combat, he recovers 1 HP per successful world movement step and revives at 50% MAX HP without an automatic action.
- Updated CORE, Skill Execution, Dog Combat, Skill Ledger, Interface, Dog, Combat, Combat Flow, Player, Gameplay State, and CORE dossiers.
- Runtime versions: CORE_ENTRY 1.9.21; Dog_COMBAT_AUTHORITY 1.2.1; SKILL_EXECUTION_AUTHORITY 1.1.8; INTERFACE_AUTHORITY 1.26.5.
- Source-level JavaScript syntax checks and static interaction-path assertions passed; browser and in-game gameplay testing have not been performed.

- Removed the active-battle restriction from Return to Main Menu; the session reset now clears an in-progress battle before returning to the menu.
## 2026-12-24 — Options controls reference completion
- Added the concrete keyboard and Eye control mapping to the Movement Input dossier and linked it to the in-game Options → Controls reference.
- Made the Controls entry scroll directly to its reference section in the Options pane.

## 2026-12-24 — Options panel and run reset
- Added the in-game Options service panel with separately confirmed Return to Main Menu and Reset Run actions.
- Reset Run resets battle, gameplay, world position/state, encounter counters, manifestations, Charm registrations, and battle-local state to the current instance beginning without returning to the Main Menu.
- Added the technical Controls reference using current World Instance mappings and documented movement locks.
- Audio and Visual remain visible as disabled TBD entries; no unsupported settings were invented.
- Interface Authority version: 1.26.4. Source syntax and interaction checks pending.

## 2026-12-24 — Dog fatal Hibernate, Brace counter, and recovery

- Fatal damage or reaching 0 HP now always enters Hibernate; the obsolete 75% Brace survival roll and below-2-HP trigger are removed.
- Brace remains a free Dog's Discipline ability with a two-turn cooldown and one-turn duration. It redirects enemy attacks and halves incoming damage. A fatal hit during Brace triggers Swipe before Hibernate. If Dog survives Brace expiration, he heals half the damage received during that Brace, rounded down.
- During combat Hibernate restores 25% of MAX HP per Dog turn. Dog cannot attack while hibernating; reaching 50% MAX HP immediately revives him and triggers a free Swipe.
- If combat ends before revival, Dog recovers 1 HP per successful world movement step. Reaching 50% MAX HP revives him outside combat without an automatic attack.
- Battle and Turn Authorities retain a zero-HP hibernating Dog as a recoverable Companion, including when a new encounter begins before his recovery is complete.
- Updated CORE, Skill Execution, Battle, Turn, Dog, Combat, Combat Flow, Player, and Gameplay State/CORE dossiers.
- Runtime versions: CORE_ENTRY 1.9.20; BATTLE_AUTHORITY 1.1.1; TURN_AUTHORITY 1.3.2; SKILL_EXECUTION_AUTHORITY 1.1.7.
- Static source assertions passed; browser and in-game gameplay tests have not been performed.

## 2026-12-24 — Area Transition portal contact behavior

- Area Transitions now behave as paired portals. A successful movement step onto either authored endpoint tile transports the Player to the opposite endpoint, regardless of approach direction; same-map pairs need no separate destination assignment.
- Same-map portal travel uses a direct Player position handoff, preserving the current World and map-local state. Explicit cross-map destination assignments remain supported, while UP/DN stairs retain their existing facing-sensitive activation. If a portal endpoint overlaps a stair tile, the portal contact takes priority.
- Removed the misleading connecting line from the runtime world and Designer preview; both portal endpoints remain visible as separate tile markers.
- Updated CORE, World, Dungeon Map Designer, MAPS README, and Dungeon Builder changelog. Runtime versions: CORE_ENTRY 1.9.19; WORLD_AUTHORITY 1.13.0; WORLD_INSTANCE 1.7.2.
- Source-level contract checks only; browser visual and in-game portal traversal tests remain outstanding.

## 2026-12-24 — Physical Bosses and condition-driven Stalker ambushes

- Boss markers now instantiate a generated physical Boss Yōma model in the authored room and register a contact-triggered battle. The map model remains in exploration while the normal battle presentation supplies the combat participant.
- Stalker markers no longer register as proximity/contact manifestations. They are invisible room-condition triggers: 11 successful movement steps inside the marked room produce an Event Log warning; the next successful step starts the ambush regardless of direction or room exit. Turning and blocked movement do not count.
- Added the Stalker (Mimic Chest) marker option. It places a decorative, non-interactive chest model and logs a subtle uncanny hint on first room entry; it does not reveal a threat or create a normal loot chest.
- After a non-Talk battle resolves in a room containing a Stalker marker, runtime independently rolls Low Chance (20%) for an immediate Stalker follow-up. Follow-up battles do not recursively chain, and the room-step ambush state remains independent.
- Canonical probability tiers: Low 20%, Medium 40%, High 75%, Inevitable 100%.
- Updated CORE, World, Yōma, Combat Flow, Geometry, Dungeon Builder, Designer schema, and MAPS documentation. Runtime versions: CORE_ENTRY 1.9.18; WORLD_AUTHORITY 1.12.0; WORLD_INSTANCE 1.7.1; YOMA_MANIFESTATION_AUTHORITY 1.2.0; DUNGEON_BUILDER 1.5.1.
- Static source/schema review only; browser visual and in-game behavior tests remain outstanding.

## 2026-12-24 — Dog's Discipline: Brace and Hibernate

- Moved Brace out of Dog's innate combat abilities and into the dedicated Dog's Discipline tab; added Hibernate there as an automatic Discipline trait. Neither appears in Dog's combat skill menu.
- Brace is free, has a two-turn cooldown and duration, redirects enemy attacks to Dog, halves incoming damage, and grants a 75% chance to survive a fatal hit at 1 HP.
- Hibernate now triggers whenever Dog remains alive but falls below 2 HP, including when a skill's HP cost crosses the threshold. Dog skips two complete Companion turns without attacking or healing, then automatically awakens and uses Swipe without paying Swipe's normal HP cost.
- Applied aggro redirection, damage reduction, fatal-survival roll, and Hibernate trigger to both CORE direct damage and Skill Execution damage paths. Updated enemy target selection so enemy actions prioritize Dog while Brace is active.
- Removed the old Hibernation HP regeneration and manual Dosa Purification Awaken / Hidden Potential recovery loop.
- Removed the obsolete Purification Awaken command and its class-catalogue entry; updated Dosa and Player references so the retired recovery route is no longer offered.
- Updated Dog Combat Authority, Gameplay State, CORE, Skill Execution, Interface, Dog, Combat, Combat Flow, Player, and Gameplay State dossiers.
- Runtime versions: CORE_ENTRY 1.9.17; Dog_COMBAT_AUTHORITY 1.2.0; GAME_STATE_AUTHORITY 1.5.4; SKILL_EXECUTION_AUTHORITY 1.1.6; INTERFACE_AUTHORITY 1.26.3.
- Source-level review and repository diff verification performed; browser and in-game gameplay testing were not performed.

## 2026-12-24 — Exploration Eye dossier synchronization

- Synchronized the CORE, World, Spatial, Rendering, Movement Input, Combat, Combat Flow, Player, Gameplay State, Interface, and Service Panel dossiers with the current Eye HUD.
- Removed obsolete planned/implemented Compass descriptions: the Eye is free-floating, with no circular background, graduated band, degree marks, ordinal labels, or numeric bearing display. A single N/E/S/W cardinal letter appears directly beneath it.
- Recorded the contextual tooltip contract consistently: hidden by default, shown only while a registered inspectable target is under the Eye's center ray, and hidden again when no target is in view.
- Clarified that camera heading/readout is separate from Player movement facing; existing free-look limits, spring return, observation range/line-of-sight, movement lock, Combat/Talk unavailability, and Inspect/minimap separation remain unchanged.
- Documentation-only synchronization; runtime implementation remains Interface Authority 1.26.2.

## 2026-12-24 — Free-floating Eye HUD and contextual observation tooltip

- Removed the circular Compass background, graduated dial, tick marks, ordinal labels, and degree bearing display. The Eye remains free-floating at its existing screen position with its existing drag/free-look and spring-return behavior unchanged.
- Added a single cardinal direction letter (N, E, S, or W) directly beneath the Eye. It follows camera heading, including temporary Eye look, without changing Player movement facing.
- The observation tooltip is hidden unless the Eye's center ray currently intersects a registered inspectable object; it disappears when no inspectable target is under view. It continues to show the target's live description and does not write to the Event Log or Gameplay State.
- Preserved the three-tile raycast, line-of-sight, registered target set, movement lock, and Combat/Talk unavailability. Existing Inspect and the World Map minimap are unchanged.
- Interface Authority version: 1.26.2. Source-level syntax and UI contract checks passed; browser visual/pointer and in-game testing remain outstanding.

## 2026-12-24 — Decoded logical map-selection previews

- Replaced the Main Menu map selector’s raw BMP image preview with a canvas rendered from `DUNGEON_BUILDER` decoded map data. Terrain and edge markings use the same parser and strict palette validation as runtime map loading.
- Loaded the selected map’s manifest-declared `.mapdata` or `.objects.json` sidecar through shared parser functions and overlaid authored object placements, Player start position/facing, and transition markers/lines.
- Preserved map catalogue discovery, selected-map confirmation, and Start Game launch behavior. Invalid images or sidecars show a preview error rather than a misleading raw image.
- Interface Authority version: 1.26.1. Source syntax and parser-backed static checks passed; browser visual/interaction and in-game start-flow testing remain outstanding.

## 2026-12-24 — Compass and Eye exploration instrument implementation

- Added a circular HUD Compass beneath the top Service tray with 72 graduated tick marks, cardinal/ordinal labels, and a continuously updated numeric camera bearing.
- Added the central draggable Eye socket. Dragging changes camera yaw within ±30° and pitch within ±45° without changing Player position, grid facing, movement steps, or encounter progress. Releasing returns the Eye to center and eases the camera back to Player-forward over 260 ms.
- World Instance owns a read-only center-screen observation raycast limited to three world units/tiles, respecting visible line-of-sight blockers, and a registry for Object3D targets. Authored torches, loot chests, and locked doors provide live descriptions; Interface updates the Eye tooltip without writing to the Event Log or Gameplay State. World Authority exposes registration/removal for future world-object authorities.
- Movement and turning are rejected while the Eye is held or returning. Position handoff/reset clears look offsets. Battle movement locking releases the Eye; Interface hides the Compass throughout active battle phases, including Talk encounters.
- CORE declares World Authority as an Interface dependency. Existing Inspect behavior, World Map minimap, movement step accounting, and encounter logic remain unchanged. No objective/quest/destination markers or automatic enemy radar/tracking were added.
- Updated World, Interface, CORE, Spatial, Rendering, Movement Input, Player, Combat, Combat Flow, Gameplay State, and Service Panel dossiers.
- Source syntax/static contract checks passed. Browser visual, pointer interaction, camera orientation, raycast-range, occlusion, and in-game combat-transition tests remain outstanding.

## 2026-12-24 — Compass and Eye navigation design boundary

- Audited the current World, Interface, Player, and CORE integration paths before the Compass/Eye design proceeds. The prototype currently has no HUD Compass, Eye control, objective-marker system, destination guidance, or enemy-radar/tracking implementation to remove or modify.
- Recorded the Compass as the Eye's central socket and graduated directional instrument: cardinal/ordinal bearings, symmetric degree tick marks, and camera-look orientation independent of Player movement facing.
- Recorded the Eye's pull-out free-look, spring return to center/forward view, three-tile object observation range, live tooltip (not Event Log) behavior, and Combat unavailability. Proposed 45-degree vertical and 30-degree left/right limits remain provisional.
- Explicitly excluded objective/quest/destination markers and automatic enemy tracking/radar. Skyrim remains a reference for compass orientation and spatial presentation only; no additional location/discovery marker behavior is assumed.
- Clarified that the existing World Map minimap, in-world diagnostic transition cylinders, and forward-facing Inspect registry are separate systems and retain their current behavior.
- Updated the World, Interface, and Player dossiers. No runtime code was changed because no prior Compass/Eye or objective-marker logic exists in the current source. Source audit/documentation consistency checks only; no browser or in-game testing applies to this design-only pass.

## 2026-12-24 — Snappy grid movement with visual interpolation

- Added a 120 ms smooth ease-in/ease-out visual translation for successful one-tile movement in World Instance. The Player's logical tile changes immediately; collision validation, successful-step recording, Spellbook movement effects, encounter modifiers, and encounter/manifestation callbacks retain their existing once-per-step timing.
- Movement and turning inputs are ignored while the visual step is in progress, preventing overlapping steps. Stationary turns remain immediate. The interpolation finishes by snapping the rendered World to the exact destination; explicit Player position handoffs and session resets cancel any in-flight interpolation and snap immediately.
- Kept interpolation in World Instance. Spatial Grid/Collision/Movement and Gameplay/encounter authorities retain their existing ownership and discrete step contracts.
- World Instance version: **1.6.6**. JavaScript syntax parsing and static contract checks passed; browser visual and in-game movement/encounter testing remain outstanding.

## 2026-12-24 — Tile-sized staircases and continuous Stairs Tool stamping

- Resized runtime UP/DN staircases to fit a single 1×1×1 tile volume. Three graduated treads each occupy one-third of the tile run, and both models have matching-color banisters on both sides. UP remains blue and DN remains green; transition pairing/activation is unchanged and the stair geometry remains passable.
- Updated the Dungeon Map Designer stair preview and Stairs Tool: one stamp creates one tile segment; dragging across tiles or clicking an orthogonally adjacent tile extends the run. Each segment receives its own generated counterpart on the adjacent floor; non-adjacent stamps start separate runs.
- World Instance version: **1.6.5**. Source-level syntax and structural checks only; browser visual and in-game traversal testing remain outstanding.

## 2026-12-24 — Transition point runtime visibility markers

- Added purple, visual-only CylinderGeometry markers to every authored transition point in World Instance. Stair transitions receive one marker; Area Transitions receive markers at both endpoints.
- Each cylinder is 0.8 units in diameter within its 1-unit tile and 3.5 units high, with its base at floor level and top at the ceiling boundary. Markers are deliberately excluded from movement occupancy and placement obstacles.
- Added `getTransitionMarkers()` and transition-point marker counts to the World Instance runtime inspection API. Invalid points without a corresponding floor tile are skipped with a warning.
- World Instance version: **1.6.4**.
- Updated the World and Geometry runtime dossiers. Static source checks passed; browser and in-game visibility/movement testing remain to be performed.

## 2026-12-24 — Dog Brace, Hibernation, and Awaken runtime integration

- Implemented Dog Brace as a free Companion stance with a two-turn cooldown and one-turn protection window. Fatal damage during the active window leaves Dog at 1 HP and records persistent Hibernation in both CORE damage resolution and the shared Skill Execution Authority damage path.
- Hibernation preserves Dog's Form and passive effects, prevents active actions while allowing passive turn effects to resolve, and restores 1 HP per Dog turn up to 50% maximum HP without automatically waking him. Dosa Purification Awaken requires at least 40% maximum HP; at full HP it forces an unblockable, unavoidable Roar for 2 damage plus the Player's missing HP to each living enemy, stuns enemies for two turns, and stuns the Player for one turn.
- Fatal damage without Brace defeats Dog at 0 HP. Removed the BARGAIN command, interface control, Help entry, and Skill Ledger rule. No automatic post-victory recovery was added; the planned map recovery room remains future work.
- Added the conditional Awaken action to the Purification interface and Dog Hibernation status to the Companion panel. Corrected the interface's disabled-state polarity so Brace and Awaken are enabled only when their requirements are met. Updated Dog, Combat, CombatFlow, Player, Dosa class, all class-specific Player, Accessories, and Interface dossiers alongside the runtime and Help reference. Source-level checks passed; browser and in-game testing were not performed.

## 2026-12-24 — Dog Brace, Hibernation, and Awaken rules

- Updated the Dog dossier with Brace (0 MP, 2-turn cooldown, 1-turn duration), fatal-damage interception at 1 HP, Hibernation behavior, and the Dosa Purification Awaken ability with its full-HP Hidden Potential effect.
- Clarified the distinction between Brace-protected Hibernation and actual defeat at 0 HP. Hibernation preserves Dog's Form and passives, prevents active attacks, and regenerates 1 HP per Dog turn to 50% maximum HP without automatically waking him. Awaken requires at least 40% maximum HP; at full HP it forces an unblockable, unmissable Roar, deals 2 + the Player's missing HP to each living enemy, stuns enemies for 2 turns, and stuns the Player for 1 turn.
- Removed the obsolete Dog resurrection design from the Dog and Player dossiers. Dog remains defeated at 0 HP; victory does not restore him. The future map-based special recovery room remains undesigned.
- Synchronized the Combat and Combat Flow dossiers with the same defeat, Hibernation, and Awaken rules.
- Runtime audit: Brace, Hibernation, and Awaken are not implemented in the current CORE, Gameplay State, Dog Combat, Turn, or Skill Execution authorities. The legacy resurrection command remains in runtime and requires a separate implementation/removal pass. No runtime code or UI was changed in this documentation pass. No gameplay tests were run.

## 2026-12-24 — Cursed Pot cost and curse timing revision

- Increased Cursed Pot's combat-turn payment from 100 to 1,000 Gold for each of its first two turn resolutions.
- Its curse now triggers once immediately when a 1,000-Gold payment cannot be made, or when the second-turn limit is reached even if the second payment succeeds. It still departs after the second resolution.
- Updated CORE runtime, Charm Yōma profile metadata, and the CORE / Combat / Combat Flow / Charm Yōma dossiers.
- Runtime versions: CORE_ENTRY 1.9.13; CHARM_YOMA_PROFILE 3.1.3.
- Source verification passed: the modified Cursed Pot runtime block and Charm Yōma profile parse successfully; static checks confirm the 1,000-Gold payment, immediate unpaid trigger, second-turn fallback trigger, one-time curse guard, and departure after two resolutions. No browser or in-game combat test was performed.

## 2026-12-24 — Charm Invoke, Spectre encounter protection, and Cursed Pot payment

- Added a profile-driven **INVOKE** action to physical Charm Inventory entries only when the summoned Yōma defines an outside-combat effect. Invocation consumes one durability use immediately through Gameplay State; carrying a Charm alone does not activate its field effect. Master Charms retain unlimited durability.
- Replaced Spectre's stationary cloak placeholder with Inventory Invoke: random-encounter threshold progress is reduced to 25% for six successful movement steps. World Authority applies the active encounter-step modifier multiplicatively with existing movement-condition modifiers.
- Implemented Cursed Pot's 100-Gold cost at each of its first two combat-turn resolutions. If the full cost cannot be paid, its random-target curse triggers; otherwise the payment is collected without triggering the curse. Cursed Pot departs after two resolutions.
- Removed the Charm Yōma **ACT** label/ability. END TURN resolves the profile action, while GUARD remains selectable; passive traits remain continuously active without manual activation.
- Updated Charm Yōma, Combat, Combat Flow, Gameplay State, World, Interface, and CORE dossiers.
- Runtime versions: CORE_ENTRY 1.9.12; GAME_STATE_AUTHORITY 1.5.3; WORLD_AUTHORITY 1.10.0; CHARM_YOMA_PROFILE 3.1.2; INTERFACE_AUTHORITY 1.25.24.
- JavaScript syntax checks passed for all six changed runtime modules (module wrappers and `import.meta` references normalized for the check). Static checks confirmed the Inventory Invoke command pattern, profile-driven Invoke eligibility, immediate durability transaction exports, and the World encounter-step modifier hook. A Gameplay State harness passed finite-Charm breakage and unlimited Master Charm durability checks. No browser or in-game test has been performed.

## 2026-12-24 — Charm Yōma combat action and passive integration

- Connected Raven's registered skills to the Companion action: it uses Needle Rain against multiple living enemies and Snipe when one remains, with a basic-attack fallback if Snipe cannot be paid. These actions run through Skill Execution and receive the existing HUMANITY, Mark, and Sad Flute modifiers.
- Added the missing ACT / END TURN command to the automatic Charm Yōma turn menu. Guard remains player-selectable; passive-only Yōma can end their slot without an attack. Inugami retains its automatic Gnash / conditional Devour behavior.
- Applied Sad Flute's damage doubling to executable Companion skills, not only CORE's direct damage path. Implemented Cursed Mirror's double-Gold kill reward using its profile multiplier.
- Aligned Cursed Pot's damage and departure profile triggers with its actual round-end runtime counter. Its separate per-combat-turn Gold cost remains unimplemented because the amount is still TBD; Spectre's outside-combat cloak remains unimplemented because its effect is unspecified.
- Updated CORE, Skill Execution, Charm profiles, Interface Authority, and the Combat / Combat Flow / Charm Yōma / CORE / Interface dossiers. Runtime versions: CORE_ENTRY 1.9.11; SKILL_EXECUTION_AUTHORITY 1.1.3; CHARM_YOMA_PROFILE 3.1.1; INTERFACE_AUTHORITY 1.25.23.
- Source-level verification only; no browser or in-game combat test was performed.

## 2026-12-24 — Remove automatic post-combat Companion recovery

- Removed the victory-time recovery transaction for persistent Companions from CORE_ENTRY. Dog and Hunter's Hound no longer return at 1 HP after a successful battle.
- A persistent Companion defeated at 0 HP remains defeated after combat. Hunter's Hound's existing human-form Eat behavior while at 0 HP during an encounter is unchanged. Dog's separate Brace/Hibernation and BARGAIN rules are not altered by this change.
- Updated Combat, Combat Flow, Dog, and Interface Help so the documented rules match the runtime.
- Recorded the intended replacement as future work: a special recovery room placed on the world map. Its identity, placement, access, and recovery behavior remain undesigned and unimplemented.
- Source-level consistency checks only; no in-game battle or map-room test performed.

## 2026-12-24 — Remove Lucky Tarot from Nurikabe demands

- Removed `lucky_tarot` from Nurikabe's randomized demand pool. Its remaining demands are a randomly selected specific Spellbook, a regular Tarot, or a Yōma Charm.
- Old Hag demand options and Lucky Tarot functionality for fusion, feeding, and other systems are unchanged.
- Updated CORE_ENTRY, Combat Flow, Combat, and this changelog. Source-level verification only; no in-game Talk encounter test performed.

## 2026-12-24 — Dungeon keys are single-use

- Corrected the locked-door success transaction: after World Authority confirms that the selected matching key opened the inspected door, CORE removes that exact Inventory item through Gameplay State's `removeCollectionItem` operation.
- All keys are single-use and destroyed after a successful unlock. Wrong keys and cancelled selections are not consumed. A failed door unlock does not consume the key.
- CORE_ENTRY version: 1.9.9. Updated CORE, Gameplay State, Player, Combat, Combat Flow, Interface dossiers, and this changelog.
- Source-level syntax and transaction-order checks only; no in-game test has been performed.

## 2026-12-24 — Explicit locked-door key selection

- Corrected locked-door interaction: Inspect now presents the door's configured description and asks whether to use a key. Yes opens Inventory in KEY-only selection mode; selecting the matching key unlocks the inspected door. No automatically turns the Player 180 degrees away from the door.
- Added an explicit `unlockDoor(doorId, keyType)` World Instance / World Authority operation. Movement attempts no longer auto-open doors, even when the Player carries a matching key.
- Gameplay State exposes its canonical key resolver for exact selected-item validation, including legacy Inventory records identified by exact item name. Wrong keys do not open doors or get consumed; matching keys remain reusable.
- Added the key prompt, key-only Inventory view, and **USE KEY** actions to Interface Authority. Updated CORE, World, Gameplay State, Player, Combat, Combat Flow, Interface dossiers, and this changelog.
- Runtime versions: CORE_ENTRY 1.9.8; WORLD_AUTHORITY 1.9.4; WORLD_INSTANCE 1.6.3; GAME_STATE_AUTHORITY 1.5.2; INTERFACE_AUTHORITY 1.25.22. The key-only Inventory view also classifies legacy keys by canonical key name when category/type metadata is incomplete.
- Source-level syntax and interaction-path checks only; no browser or in-game visual/movement test has been performed.

## 2026-12-24 — Dog's Discipline tab and Spellbook Transfer interface

- Added a dedicated **DOG'S DISCIPLINE** sidebar tab for Dosa runs, separate from Dosa's **MYSTIC ARTS** tab.
- Moved **FUSE TAROTS** under Dog's **TAROT SKILLS** section. The existing two-slot fusion layout, 50/50 skill preview, drag/drop behavior, and FUSE transaction remain unchanged; the former standalone panel route redirects to Dog's Discipline for compatibility.
- Added Dog's **TRANSFER** Spellbook slot. It is visibly greyed out until Form 13. At Form 13, physical Spellbooks can be dragged from Inventory into the slot without prior READ acquisition. Multi-Condition books present a selection prompt; replacing an equipped book presents Yes/No confirmation. Yes consumes the incoming book and destroys the old equipped book; No preserves both. Removed the old Inventory Spellbook context-menu Transfer action so the Dog's Discipline slot is the single UI entry point.
- Reused the existing Gameplay State equip transaction and CORE command protocol; no gameplay authority or transfer rules were duplicated. Updated the Dog Help article, Dog dossier, Combat Flow dossier, Interface dossier, and this changelog.
- Interface Authority version: 1.25.20. Source-level syntax and interaction-path checks only; no browser or in-game visual test performed.

## 2026-12-24 — Primary-stat damage scaling runtime integration

- Implemented the additive rule **Final Damage = Base Damage + (Relevant Stat × 0.10)** in CORE and Skill Execution Authority.
- Player Class Ability damage uses MIGHT; Player Discipline Ability damage uses SOUL; Companion-origin attacks and skills use HUMANITY. Player Spell damage is assigned to WIT, but none of the currently connected Player Spellbook Spells deals direct damage, so that category has no live damage-producing route yet.
- Applied the contribution once per damage instance before existing outgoing modifiers. Preserved the category through target redirection and Wild Instinct splash; multi-hit and area attacks resolve the bonus independently per hit. Supported damage-over-time effects use their originating category: Burn/Grenade Burn use MIGHT; Phosphorous Burn, Embalm, and 12 Chambers Judgement use SOUL.
- Corrected Companion attribution for Cursed Pot and Cursed Mirror damage so their attacks also receive HUMANITY; reflected Companion skill damage is attributed to the Companion that owns the Reflex effect. Enemy and environmental damage remain unaffected.
- Runtime versions: CORE_ENTRY 1.9.7; SKILL_EXECUTION_AUTHORITY 1.1.2. Updated the Player and Combat dossiers, Combat Flow, CORE, all six Player class dossiers, and this changelog. The prior documentation-only entry recorded the implementation gap; this pass closes that gap for the currently implemented damage routes.
- Source-level verification only; no browser or in-game damage test or deployment performed.

## 2026-12-24 — Correct Player primary-stat damage scaling rule

- Corrected the primary-stat rule: each stat inherently contributes to damage in its assigned category using an additive calculation: **Final Damage = Base Damage + (Relevant Stat × 0.10)**.
- WIT contributes to Player Spell damage; SOUL to Discipline ability damage; HUMANITY to Companion attacks/abilities; MIGHT to Player Class Ability damage. Other categories do not receive that stat contribution.
- Confirmed the arithmetic: stat 1 adds 0.1 damage; stat 10 adds 1; stat 20 adds 2. This is not a multiplier of base damage.
- Updated the Player dossier, Combat dossier, Main Menu Help → Player Stats, Interface Authority dossier, and this changelog. Interface Authority version: 1.25.19.
- Runtime audit found the current CORE and Skill Execution damage resolvers accept base damage and apply other modifiers but do not yet add the primary-stat contribution. No combat runtime code was changed in this documentation correction; runtime integration remains outstanding and must be implemented separately.
- Source inspection only; no in-game damage test or deployment performed.

## 2026-12-23 — Character Select, Player stats, and level-up dossier reconciliation

- Reconciled the repository dossiers with the Character Select and Help changes: shared Player Abilities belong in Help → Abilities; the four-stat profile is displayed in the Character Select class header beneath PLAYER CLASS//01; Help → Player Stats documents each stat and its damage category.
- Updated the Player dossier and all six Player class dossiers with the shared stat definitions: WIT (Spell damage), SOUL (Discipline damage), HUMANITY (Companion damage), and MIGHT (Class Ability damage). Stat scaling applies only where an individual ability definition specifies it; stats are not universal flat damage bonuses.
- Updated Gameplay State, Combat, and CORE dossiers with the authoritative level-up transaction: one random primary stat gains 1–3; maximum HP independently gains either 1 or 3; maximum MP independently gains either 1 or 2; current HP and MP refill to their new maxima. The existing XP threshold formula remains unchanged.
- Confirmed the runtime authorities already contain this behavior: INTERFACE_AUTHORITY 1.25.16, GAME_STATE_AUTHORITY 1.5.1, and CORE_ENTRY 1.9.6. This reconciliation updates documentation only; no gameplay code was changed.
- Documentation verification performed against the current main branch. No browser/in-game visual test or deployment performed.

## 2026-12-23 — Character Select, Help reference, and Player level-up growth

- Moved the shared Player Ability explanations out of the Character Select lower-right panel into Main Menu → Help → Player Abilities.
- Added Help → Player Stats with player-facing explanations of WIT, SOUL, HUMANITY, and MIGHT, their damage categories, primary-stat growth, XP threshold, and HP/MP progression. The reference clarifies that stats do not grant a universal automatic damage bonus; scaling applies only where an individual ability defines it.
- Moved the four starting primary stats into the Character Select class header, directly beneath the PLAYER CLASS index and alongside the selected character name/class title.
- Updated the Gameplay State level-up transaction: each level randomly adds either 1 or 3 maximum HP and independently either 1 or 2 maximum MP; current HP and MP refill to their new maxima. Existing random +1–3 increase to one primary stat and the existing XP threshold formula remain intact.
- Updated Interface Authority to 1.25.16, Gameplay State Authority to 1.5.1, and CORE Entry to 1.9.6. CORE reports each level's maximum HP/MP gains and full restoration in the combat log. Updated Player, Combat, Gameplay State, CORE, all six Player class dossiers, and this changelog.
- Source-level checks performed for the updated JavaScript and progression transaction; no browser/in-game visual test or deployment.

## 2026-12-23 — Companion victory recovery and Seal HP safeguard

- On successful battle victory, a defeated persistent Companion (Dog or Hunter's Hound) recovers at exactly 1 HP. This occurs after the battle is resolved as a victory and does not revive Companions during the encounter or after a party defeat.
- Summoned Charm Yōma are excluded; their survival and destruction continue to follow Charm rarity/durability rules. Explicit Companion destruction rules are also not overridden.
- Seal now requires at least 3 Player HP before casting. Below 3 HP, the command is rejected before MP is consumed, cooldown is started, or a success/miss roll occurs. At 3 HP or above, the existing all-current-MP cost, 40% success chance, 3-turn cooldown, target exclusions, and 1-HP miss penalty remain unchanged.
- Updated CORE Entry to 1.9.5 and Skill Ledger to 1.0.9. Updated Combat Flow, Combat, Player, Dog, CORE, and this changelog.
- Source-level verification only; no full repository build, browser/in-game test, or deployment.

## 2026-12-23 — Spellbook Condition timing and Dog Discipline integration

- Confused remains dormant after field READ acquisition and activates at the start of the next non-Talk combat encounter for its first 2 turns. READ during an active combat encounter activates it immediately; Talk encounters do not activate it.
- Temperance restores 1 MP and advances the randomized encounter movement threshold twice as fast on each of 4 successful movement steps. This is threshold progress, not a separate per-step probability roll. It expires after step four or immediately when an encounter begins while active.
- Replaced the former direct acquired-Condition Transfer route with a physical Spellbook equip transaction. READ acquisition is not required. A multi-Condition book returns explicit choices; Melancholy offers Befuddled or Confused, and the player equips exactly one.
- An occupied Transfer slot pauses for explicit Yes/No confirmation. Yes consumes the incoming physical Spellbook and destroys/replaces the old equipped Spellbook; No preserves both. The transaction and CORE command protocol are connected. The visual Dog Discipline tab, drag/drop interaction, and choice/replacement dialogs remain unimplemented.
- Runtime versions: Gameplay State 1.5.0; CORE Entry 1.9.4; Skill Ledger 1.0.8. World Authority remains 1.9.3; its existing encounter multiplier already advances threshold progress by the supplied multiplier.
- Updated Dog, Player, Combat, Combat Flow, Gameplay State, CORE, World, and all eight Spellbook dossiers that contain Conditions. Fuse Tarots retains its existing layout and behavior as a separate Dog Discipline capability.
- Targeted transaction harness passed for Melancholy's two choices, one-Condition equip, Confused's pending combat activation, No cancellation, and Yes replacement/consumption. Extracted transaction and CORE command branches passed Node syntax checks. No full repository build, browser or in-game UI test was run; no deployment.

## 2026-12-23 — Spellbook Condition runtime integration

- READ now activates a Condition immediately on the Player while retaining it in the acquired Condition collection. Defined movement-step and combat-turn durations advance in their corresponding contexts; expiry removes the Condition from the collection so it can be READ again. During battle, CORE refreshes the live Player and Dog participant markers immediately after READ or Transfer.
- Form 13 Transfer now moves only an already acquired Condition from the selected Spellbook into Dog's single slot, removes it from the Player collection, preserves its remaining duration, retains the physical Spellbook, and replaces the previous slot occupant. The equipped passive contributes only while Dog is present.
- Connected all nine Condition effects: Burned exploration/combat damage; Befuddled Class Ability restriction; Confused Medium Chance (40%) friendly-Yōma misdirection; Stalwart incoming damage reduction; Frenzied outgoing/incoming damage doubling; Dissonance's 20% Yōma Companion attack; Temperance MP restoration and doubled random-encounter threshold progress per movement step; Curse Word aggro and damage reduction; Silenced Spell/Discipline Skill restriction.
- Wired movement effects through World Authority, condition durations and action restrictions through Gameplay State / Player Action Validator, and combat damage, targeting, and Companion-turn effects through CORE and Skill Execution.
- Updated CORE, World, Gameplay State, Combat, Combat Flow, Player, Dog, Yōma, Charm Yōma, and all nine Spellbook dossiers. Runtime versions were advanced for the touched authorities.
- JavaScript syntax parsing passed for all eight modified runtime modules. No automated behavioral suite, browser test, or in-game test was run. No deployment.

## 2026-12-23 — Repository dossier audit (non-UI/UX scope)

- Audited the repository's non-UI/UX authority, gameplay, companion, Yōma, Spellbook, and creature-generation documentation against current source/runtime ownership.
- Created missing runtime/status dossiers for CORE, World, Spatial, Geometry, Rendering, Movement Input, Gameplay State, Asset, and Validation. The reserved Movement Input, Asset, and Validation directories currently have no standalone executable authority; their dossiers record the actual distributed ownership and explicitly mark those systems as not implemented.
- Updated Combat and Player runtime coverage, the Charm Yōma and Dog dossiers, the Yōma encounter dossier, and all nine individual Spellbook pages.
- Brought dossiers forward to implemented code for the seven connected Player Spellbook Spells, Dog Subsume, canonical Charm Yōma profiles and their connected runtime effects, and random-encounter/manifestation thresholds and pools.
- Recorded code-ahead gaps and source discrepancies rather than inventing implementation: Dog Scratch Fleas and Form 15 Shares Burden of Life remain design-only; Spellbook Condition passives remain unimplemented; Safeguard and several Player Spells remain unavailable; accessory six-offer/rareness/sale/pricing/inscription rules remain ahead of the current flat-price Common shop; Cursed Pot Gold cost, Spectre's outside-combat cloak, and Cursed Mirror double-kill Gold remain unimplemented.
- Recorded source metadata mismatches: World Authority comment header 1.9.1 vs exported version 1.9.0; Gameplay State header 1.3.7 vs exported version 1.3.8; Skill Pool header 1.3.2 vs exported version 1.3.0. Cursed Pot profile trigger metadata says combat-turn while CORE currently resolves it at round end.
- UI/UX files and presentation changes were excluded. No runtime code was changed. Documentation/source inspection only; no browser, in-game, or automated runtime tests were run. No deployment.

## 2026-12-23

### Hunter Poach — successful hit instantly kills eligible targets

- Updated Hunter's Poach execution: when either the 40% Hide roll or independent 20% Spellbook roll succeeds, the selected target is immediately defeated.
- Bosses and Stalkers are exempt from Poach's instant-kill effect; successful reward rolls still resolve normally against them.
- If neither reward roll succeeds, the target survives and the existing Hunter next-turn forfeiture remains.
- Normal enemy defeat handling is invoked for eligible kills, preserving key, Gold, experience, kill-count, session, and Dog subsume processing.
- Updated the Hunter, Player, Combat, and Combat Flow dossiers. CORE_ENTRY version: 1.9.2.
- Source-level verification only; no browser or in-game combat test was run.

## 2026-12-23 — Synchronize World Map minimap with active floor

- Corrected the minimap source: it now reads the active map from World Authority instead of the startup `worldMap` runtime asset, which remains unchanged when a stair or area transition replaces the active world.
- Expanded minimap redraw identity to include map ID, dungeon ID, floor index, map dimensions, tile/edge counts, and Player position/direction. The canvas therefore redraws when the active floor changes even if the Player arrives at the same coordinates.
- Applies to both UP/DN stair travel and Area Transitions because both use the shared active-world replacement path.
- Updated the Player dossier. Interface Authority 1.25.13 → 1.25.14.
- Source-level verification only; no browser visual/interaction or in-game transition test was run.

## 2026-12-23 — Separate Hunter Hunt actions from Hound forms

- Moved Bodyguard, Assault, and Poach into the Hunter's Hunt discipline. They now appear in the HUNT discipline tab, execute as Hunter actions, and spend Hunter MP; they are no longer part of Hound's Companion turn.
- Corrected Hound's wolf-form command set to Guard, Roar, and Swipe. Human form exposes Guard and Eat, with Revert available from 50% HP. Eat is human-form only and is rejected outside that form.
- Restored human-form Eat recovery from 0 HP so its HP leech can fill Hound's recovery gauge; wolf form remains unable to regenerate HP.
- Updated the initial Hound participant abilities, live form-change abilities, and commanded-turn menu in CORE. Updated the Hunter discipline registries, skill ownership, and combat validation.
- Synchronized Combat, Combat Flow, Player, Hunter, and Yōma dossiers. CORE Entry 1.9.0 → 1.9.1; Combat Actors 1.2.3 → 1.2.4; Player Class Combat Authority 1.2.0 → 1.2.1; Skill Ledger 1.0.4 → 1.0.6.
- Source-level verification only; no browser visual/interaction or in-game test was run.

## 2026-12-23 — Reduce initial Event Log height

- Reduced the Event Log's initial open height by 40px on desktop and narrow layouts, preserving its minimum size, drag behavior, and user resizing.
- Updated the Player dossier. Interface Authority version 1.25.12 → 1.25.13.
- Source-level verification only; no browser visual/interaction or in-game test was run.

## 2026-12-23 — Lower-left Player and Companion slots

- Anchored the three party slots to the lower-left edge of the interface.
- Reserved a fixed right-side clearance for the Discipline sidebar; opening and collapsing the sidebar no longer shifts the party slots.
- Removed the obsolete left-offset layout workaround and its state-dependent styling. Player and Companion slot dimensions and order are unchanged.
- Updated the Player dossier. Interface Authority version 1.25.11 → 1.25.12.
- Source-level verification only; no browser visual/interaction or in-game test was run.

## 2026-12-23 — World Map status ticker

- Moved the Player status strip into the World Map panel as a compact ticker along the lower edge.
- The ticker displays Level, carried Key count, Gold, and the current location label (TOWER), using the existing live Level/Key/Gold values.
- Removed the separate screen-level footer and retained the ticker on narrow layouts.
- Updated the Player dossier. Interface Authority version 1.25.10 → 1.25.11.
- Source-level verification only; no browser visual/interaction or in-game test was run.

## 2026-12-23 — Collapsible World Map and Discipline sidebar

- Added minimization for the World Map: its open panel remains draggable and resizable, and can now collapse into a draggable glyph that restores the previous panel position and dimensions.
- Made the Discipline sidebar horizontally collapsible to a narrow right-edge tab.
- Preserved the Player and Companion slot dimensions. With the Discipline sidebar collapsed, the three slots shift right together, leaving reserved space to their left; opening the sidebar shifts them left without changing their individual sizes or layout.
- On narrow screens, the collapsed Discipline control remains a narrow right-edge tab above the party slots; the party strip retains its responsive placement.
- Updated the Player dossier. Interface Authority version 1.25.9 → 1.25.10.
- Source-level verification only; no browser visual/interaction or in-game test was run.

## 2026-12-23 — Movable, resizable, minimizable Event Log

- Updated Interface Authority Event Log presentation. The open panel can be dragged by its title bar and resized from its native resize handle; its position and dimensions remain intact when minimized and restored.
- Added a compact draggable log glyph that replaces the panel while minimized. Clicking the glyph restores the Event Log; dragging it repositions it without accidentally opening the panel.
- Preserved existing log rendering, message history, ordering, and Gameplay Authority integration. Interface Authority version 1.25.8 → 1.25.9.
- No gameplay authority or event storage behavior changed. Source-level checks only; no browser or in-game interaction test was run.

## 2026-12-23 — Inspect behavior and combat dossier synchronization

- Synchronized the shared Inspect contract across Combat, Combat Flow, Player, Yōma, Dog, and Charm Yōma dossiers.
- Ordinary combat Inspect reports the Player, all active party members, and every enemy using readable injury descriptions and recognizable active effects. It exposes no numbers or internal/technical status terminology and consumes no action.
- Talk Inspect repeats the Talker's exact stored offering and current mood without rerolling or changing the encounter. Specific Spellbook demands retain their exact name and canonical identity.
- Clarified that Hound, Dog, and summoned Charm Yōma are included in the shared party condition report. Corrected the Player dossier's Talk menu description to include the Old Hag-only Shop action.
- Documentation-only synchronization; runtime behavior and authority versions were unchanged. No browser or in-game test was run.

## 2026-12-23 — Rename Hunter discipline tab to Hunt

- Renamed Hunter's discipline tab and discipline heading from POACH to HUNT. The discipline still contains Bodyguard, Poach, and Assault; Poach remains the name of one skill.
- Hound remains a separate sidebar tab with its active form, vitals, and form risk.

## 2026-12-23 — Hunter discipline and Hound form-risk display

- Corrected Hunter's sidebar tab label to POACH and confirmed its discipline contains Bodyguard, Poach, and Assault; Hound remains a separate tab.
- HOUND now displays only the active form silhouette and HP/MP vitals, plus the active form risk: human form carries a risk of death; wolf form cannot regenerate HP normally.
- Kept Hound's form-dependent abilities in its commanded combat-turn menu. No Hound skills are listed in the HOUND sidebar tab; all other effects remain unchanged.
- Updated the Hunter and Player dossiers.

## 2026-12-23 — Hunter Poach discipline and Hound status correction

- Corrected Hunter's discipline catalogue: POACH contains Bodyguard, Poach, and Assault; these are no longer classified as Hound discipline skills.
- Replaced the two-form Hound sidebar display with a HOUND STATUS view showing only Hound's active form silhouette and HP/MP vitals. Removed Hound skill listings from the sidebar; form-dependent abilities remain on Hound's commanded combat turn.
- Updated Hunter and Player dossiers to reflect the separation between Hunter discipline actions and Hound's form-dependent Companion abilities.

## 2026-12-23 — Discipline sidebar cleanup and Hunter Hound status

- Removed explanatory paragraph copy from the class Discipline sidebar, including Dosa's Mystic Arts panel, and tightened command-button and icon layout to prevent overlap.
- Moved Hunter's wolf and human Hound silhouettes into the Hound discipline display with their form-specific skill sets. Added a Hunter-only HOUND STATUS sidebar tab for current form and vitals.
- Returned Hound's party entry to the standard Companion slot presentation, including its normal HP bar and HP/MP vitals. Updated the Hunter and Player dossiers.
- Interface Authority version: 1.25.7. Source-level checks only; no browser visual or interaction test was run.

## 2026-12-23 — Dungeon key matching and triple-door mapping

- Made Gameplay State resolve carried keys by canonical key type or exact key item name, so existing Inventory records without the newer `keyType` field still match. The HUD key count uses the same recognition.
- Made World Authority require the Gameplay `hasKey()` contract at initialization and explicitly accept only a successful matching-key result. Door widths remain mapped as one = Rusty, two = Silver, three = Boss.
- Updated the Player and Combat dossiers to state the single / double / triple mapping and key persistence. Updated the MAPS README to distinguish the triple/grand Boss Key class.
- Source-level checks only; no browser or in-game movement test was run.

## 2026-12-23 — Old Hag shop encounter action

- Added **SHOP** as the fourth Player action during Old Hag encounters, alongside Give, Refuse, and Attack. The action is shown only for the Old Hag (yamauba); Nurikabe's Talk menu is unchanged.
- Reused the existing talk.shop route and five-slot accessory storefront. Returning from the shop restores the Old Hag's encounter options without ending the encounter.
- Incremented Interface Authority to version 1.25.6. Updated the Combat, Yōma, and Merchant dossiers.
- Source-level checks only; no browser or in-game test was run.

## 2026-12-23 — Unified collapsible Dungeon Map Designer settings sidebar

- Consolidated DOCUMENT, FLOORS, and TRANSITIONS into one horizontally collapsible sidebar, with each section independently collapsible in a vertical stack.
- Removed the separate Properties strip while preserving all existing controls, IDs, handlers, and map editing behavior. Import/Export remains in the workspace footer.
- Updated the MAPS README and Dungeon Builder changelog. Source-level checks only; no browser visual or interaction test was run.

## 2026-12-23 — Dungeon Map Designer document settings sidebar

- Moved only Width, Height, and Apply into a collapsible Document sidebar over the map viewport. The DOCUMENT toggle opens/closes it; the close control and Escape dismiss it.
- Kept Floors and Transitions in the existing horizontal Properties strip. All map data and editor behavior remain unchanged.
- Updated the MAPS README and Dungeon Builder changelog. Source-level checks only; no browser visual or interaction test was run.

## 2026-12-23 — Player Room startup fallback

- World Instance now uses the authored beige Player Room (`startRoom`) terrain when a map has no explicit Player Position marker.
- The fallback selects the Player Room cell nearest the map center and faces north. An explicit authored `startPosition` remains authoritative; the existing fixed start coordinate and nearest-walkable-cell fallback remain as later fallbacks only when no Player Room exists.
- Fresh-session reset continues to return to the resolved initial position. Transition-arrival and explicit Player handoff positions are unchanged.
- Incremented World Instance to version 1.6.1. Updated the Player dossier and MAPS README.
- Source-level checks only; no browser or in-game test was run.

## 2026-12-23 — Map Designer horizontal properties and workspace footer

- Moved map dimensions, floor controls, and transition editing into one horizontal Properties strip directly beneath the map status and zoom bar.
- Moved Dungeon manifest, BMP, and sidecar selection plus the First map name and Export Map action into horizontal Import Map / Export Map footer groups inside the workspace.
- Added multi-file selection for placement sidecars so a manifest import can select all referenced per-floor sidecars in one operation.
- Kept the first-map naming rule authoritative: its suffix establishes the floor separator, zero-padding width, and starting number; subsequent BMP, JSON, mapdata, and manifest names are generated and validated from that convention.
- Preserved the BMP, `.objects.json`, `.mapdata`, and `.dungeon` formats, map content, placement data, transition behavior, and runtime parser contracts.
- Updated the MAPS README and Dungeon Builder changelog. Source-level verification only; no browser visual or interaction test was run.

## 2026-12-23 — First-name-driven dungeon packaging

- Added one first-map name control to the Dungeon Map Designer. It establishes the dungeon ID and naming convention for the complete floor set.
- Generated BMP, legacy JSON sidecar, mapdata sidecar, and manifest filenames now share a deterministic floor sequence. Existing trailing floor suffixes preserve their separator, numeric width, and starting number; otherwise the standard three-digit sequence is used.
- Designer manifest import and runtime Dungeon Builder parsing validate the sequence and matching sidecar/bitmap basenames, rejecting inconsistent packages before loading.
- Updated the MAPS README and Dungeon Builder changelog. Source-level checks only; no browser or in-game test was run.

## 2026-12-23 — Dungeon MAPS filename alignment

- Updated both dungeon manifests to reference the BMP and sidecar filenames that exist in `Authorities/03_GEOMETRY/MAPS/`.
- Gave the two manifests distinct IDs (`dungeon-test` and `dungeon-test1`) to avoid export-name collisions.
- Renamed the third Dungeon Test BMP to match its existing zero-padded `.mapdata` and `.objects.json` sidecars.
- Updated the MAPS README and Dungeon Builder changelog. Map data content was not modified; browser import testing was not performed.

## 2026-12-23

### Dungeon Map Designer — formatting and contextual tooltips

- Cleaned up the Toolbox and Properties presentation and slightly tightened panel spacing and tool sizing.
- Removed static instructional paragraphs from the Toolbox and Properties docks. Their guidance now appears contextually on the relevant tool or control.
- Added tool-specific descriptions for terrain, edge markings, room markers, objects, and transitions, plus contextual help for toolbar actions, zoom controls, dimensions, floors, transition assignments, and import/export.
- Tooltips appear on pointer hover or keyboard focus and disappear when the pointer leaves the control or focus moves elsewhere.
- Updated the MAPS README and Dungeon Builder changelog. Map data formats, validation, painting, placement, transition pairing, undo, and export behavior are unchanged.
- Source-level JavaScript syntax verification only; no browser visual, pointer, or keyboard test was run.

## 2026-12-23

### Xanadu IDE Surfacer — workspace formatting and contextual tooltips

- Refined the browser editor's spacing, typography, contrast, toolbar, repository tree, and responsive layout while preserving its existing file browsing, editing, token handling, and direct-to-main commit behavior.
- Removed persistent explanatory copy from the connection panel and workspace welcome area; retained concise state and workspace labels.
- Added contextual tooltips for GitHub connection controls, repository navigation, file and folder entries, file creation, save, and repository/branch context.
- Tooltips appear while a control is hovered or keyboard-focused and disappear when the pointer leaves or focus moves away. Added accessible labels and live status announcements.
- Updated the Service README with the new tooltip interaction.
- Source-level verification only; no browser visual, pointer, keyboard, or GitHub integration test was run.

## 2026-12-23

### Dungeon Map Designer — local map editing and paired export

- Added local BMP loading to the existing Dungeon Map Designer, with optional matching `.objects.json` sidecar loading. The map and sidecar must share the same map ID.
- BMP import restores terrain and edge markings. Sidecar import restores object placements, room markers, key markers, and Player Position/facing. The sidecar remains optional for BMP-only maps.
- Added input validation for BMP encoding, dimensions, exact palette colors, reserved pixels, sidecar format/dimensions, placement types/slots/directions, room terrain, and Player Position. The current editor state is replaced only after all selected files validate.
- Fixed BMP filename parsing: `.bmp` is now stripped correctly before map-ID validation, so `test-002.bmp` is accepted.
- Export now regenerates a fresh JSON sidecar from current editor state and downloads a matching `<map-id>.bmp` / `<map-id>.objects.json` pair. New maps retain the `dungeon-map` default ID.
- Local export does not upload or overwrite repository files. Undo history also preserves the previous map dimensions and map ID when a local map is loaded. Both files are intended to be added/replaced together in `Authorities/03_GEOMETRY/MAPS/` when the user chooses to publish.
- Designer-only change; no runtime authority or map format version changed.
- Source-level verification only; no browser file-picker/download test or in-game map-load test was run.

## 2026-12-23

### Documentation audit — map startup integration

- Corrected the Dungeon Builder changelog's outdated startup guidance. Core now loads the requested catalogue map, or randomly selects one when no map is specified, and registers its decoded BMP and matching sidecar before world startup.
- Retained the explicit Geometry Authority `loadMap()` and `buildMap()` examples as optional caller-driven APIs rather than describing them as required for normal game startup.
- Verified the Combat, Combat Flow, Player, Yōma, and Hunter class dossiers against current combat, encounter, key-loot, and door integration. Corrected one stale Player dossier summary for Hound Eat to match the Hunter dossier and live runtime: 65% success against any living enemy, 1 damage, leeches up to 3 HP and 1 MP, and does not consume the target.
- Documentation-only correction; no runtime files or authority versions changed.

## 2026-12-23

### Debug map selection and character-aware game launch

- Replaced the main-menu **START GAME** action with **SELECT MAP // DEBUG**. The selector reads the registered map catalogue and presents every listed BMP as a selectable preview; it is not hardcoded to the current `test-001` map.
- Linked the existing Character Select data to the map-selection screen. The chosen Player name/class is shown with the selected map and is included in the launch URL parameters.
- Added a map-screen **START GAME** action. It launches with the selected `map` and `class` parameters plus a one-time `start=1` flag. Core validates the map against `catalogue.json`, applies the selected class to Gameplay State before authority startup, and constructs world geometry/collision from the selected BMP and sidecar.
- A launch flag bypasses the menu after the selected world is built. The flag is removed from browser history after startup; returning to the Main Menu also clears map/class launch parameters.
- Updated the map catalogue instructions. Current catalogue still contains only `test-001`; additional maps appear automatically when their IDs are added.
- Runtime versions: CORE_ENTRY 1.8.14; INTERFACE_AUTHORITY 1.25.4.
- Source-level verification only; no browser, multi-map, or in-game start-flow test was run.

## 2026-12-23

### Return to Main Menu — full session reset correction

- Corrected Gameplay State's fresh-session reset so it no longer preserves the previous Player's selected class or name; it restores the complete initial Player and Companion state and regenerates Merchant session values.
- The defeat-screen confirmation still issues the Core reset command first. The interface now calls the host-provided `window.refresh()` when available and falls back to a full page reload when that method is absent, ensuring the application reinitializes into its Main Menu instead of continuing the previous run.
- Updated the Combat, Combat Flow, and Player dossiers to remove the prior claim that the selected Player class is retained.
- Runtime versions: GAME_STATE_AUTHORITY 1.3.7; INTERFACE_AUTHORITY 1.25.3. CORE_ENTRY remains 1.8.13.
- Source-level verification only; no browser or in-game refresh test was run.

## 2026-12-23

### Room markers, Yōma key loot, and width-based locked doors

- Extended Dungeon Map Designer room markers with Boss Marker, Stalker Spawn Marker, Rusty Key, Silver Key, and Boss Key. All are tile-centered room placements in the existing `.objects.json` sidecar; they are not edge markers.
- Player Position now records north/east/south/west facing. The editor provides a Rotate Player Position control and the R shortcut; World Instance applies the authored camera direction.
- Dungeon Builder validates the new room placement types and generates door-run data from consecutive red locked-door edges. One edge is a single door, two are a double door, and three or more are a grand door.
- World Instance builds blocking door meshes, registers Inspect targets on both sides, and opens a door on passage attempt only when Gameplay State confirms the matching carried key. Matching keys remain in Inventory.
- Boss and Stalker room markers register map-positioned Yōma manifestations selected from their existing category rosters.
- Each key marker queues one key for one Yōma spawned in that room. Random encounters and map manifestations receive at most one queued key; the defeated carrier drops it. Deliberate corpse creation that forfeits normal combat loot also forfeits the key. Fresh-session reset restores room key queues.
- Added Rusty, Silver, and Boss Keys to persistent Inventory and added the carried-key count to the compact Level / Keys / Gold / TOWER footer.
- Updated the Dungeon Builder changelog, map catalogue instructions, Player, Yōma, and Combat dossiers.
- Runtime versions: DUNGEON_BUILDER 1.4.0; WORLD_INSTANCE 1.6.0; WORLD_AUTHORITY 1.7.0; CORE_ENTRY 1.8.13; GAME_STATE_AUTHORITY 1.3.6; YOMA_ENCOUNTER_AUTHORITY 1.1.0; YOMA_MANIFESTATION_AUTHORITY 1.1.0; INTERFACE_AUTHORITY 1.25.2.
- Source-level review only. No browser, generated-map, movement, encounter, inventory, or in-game visual test was run. Existing map BMPs and sidecars were left unchanged; new marker data is authored through the editor and exported sidecar.

## 2026-12-23

### Confirmed fresh-session return and explicit retry opening state
- Replaced the immediate Return to Main Menu action with an in-interface **Yes / No** confirmation. No leaves the defeat screen and session untouched; Yes issues the existing session reset command and then calls `window.refresh()` to create a fresh runtime instance.
- Preserved Retry's opening-encounter snapshot behavior and documented its resulting state explicitly: the Player and party return to their battle-start vitals/conditions and the turn authority begins again at round 1, Player phase.
- Updated the Player, Combat Flow, and Combat dossiers to match the runtime interaction and restart contract.
- Runtime version: INTERFACE_AUTHORITY 1.25.1; CORE_ENTRY remains 1.8.12 because its session-reset and battle-retry handlers already perform the required state restoration.
- Source-level verification only; no browser or in-game refresh/retry test was run.

## 2026-12-23

### Fresh gameplay session after Return to Main Menu

- Corrected the defeat-screen **RETURN TO MAIN MENU** action so it issues a Core session-reset command instead of only toggling the menu overlay.
- Added a Gameplay State reset for Player and Companion vitals, progression, resources, inventory, equipment, conditions, and session counters while preserving the selected Player class. Merchant stock is regenerated for the new session.
- Added World Instance / World Authority position reset to restore the authored map starting tile and facing, and clear world movement/encounter counters.
- Core now resets the ended battle, random encounter counter, battle-local ability/companion state, Charm registrations, and rearms map manifestations before the next start.
- Updated Combat and Combat Flow dossiers.
- Runtime versions: CORE_ENTRY 1.8.12; WORLD_AUTHORITY 1.6.1; WORLD_INSTANCE 1.5.1; GAME_STATE_AUTHORITY 1.3.5; INTERFACE_AUTHORITY 1.25.0.
- Source-level verification only; no browser or in-game session restart test was run.

## 2026-12-23

### Fuse Tarots sidebar drag-and-drop menu

- Replaced the Tarot item-card index-selection workflow with a Dosa-only **FUSE TAROTS** sidebar menu, available outside battle.
- Regular Tarot cards can be dragged from Inventory into either of two fusion slots. The slots reject duplicate selections and only accept regular Tarots containing a stored skill.
- Added a Lucky Tarot result preview showing both input skills and their equal 50/50 selection chance. **FUSE** submits the two inventory indexes to the existing Core fusion handler.
- Preserved Core validation, two-item consumption, Lucky Tarot creation, and the existing random 50/50 skill selection. Lucky Tarots remain ineligible as inputs.
- Updated the Skill Ledger activation metadata and the Player, Combat Flow, and Combat dossiers.
- Runtime versions: INTERFACE_AUTHORITY 1.24.9 and SKILL_LEDGER 1.0.5; CORE_ENTRY remains 1.8.11 because its existing fusion validation and result logic are unchanged.
- Source-level verification only; no browser or in-game drag-and-drop test was run.

# Changelog

## 2026-12-23

### Combat dossier and runtime synchronization audit

- Reconciled Dog's Form 10 Infuse documentation with the connected **INFUSE INTO DOG** Inventory action: selected Tarot consumption, Dosa/Dog eligibility, Yōma-skill validation, and acquired-skill registration.
- Clarified that **FEED DOG** grants HP/GP while **INFUSE INTO DOG** teaches the stored skill; the two Tarot actions are separate.
- Updated Combat Flow to record both item-specific Tarot routes and their defeat/eligibility guards.
- Audited current Talk encounter Inspect / Give / Refuse / Attack routing, defeated-participant HP lock and Retry, Burial Mound / Create Tarot handling, Dog BARGAIN, and the 1.24.6 dimmed Dog HUD against live runtime. No additional runtime discrepancy requiring a code change was found in these areas.
- Runtime versions verified: CORE_ENTRY 1.8.10, INTERFACE_AUTHORITY 1.24.6, BATTLE_AUTHORITY 1.1.0, TURN_AUTHORITY 1.3.1, GAME_STATE_AUTHORITY source current.
- Source-level verification only; no browser, in-game, or gameplay test was run.

## 2026-12-23

### Defeated Dog party status presentation

- Kept Dog's name and current HP, MP, and GP visible in the Companion slot when he has 0 HP, while dimming the normal status display.
- Kept the available BARGAIN command visually prominent and outside the dimmed status content; no vitals, revival rules, or command availability were changed.
- Incremented Interface Authority to 1.24.6 and updated the Player HUD contract.
- Source-level verification only; no browser or in-game visual test was run.

## 2026-12-23

### Talk encounter Player command menu

- Restored the Player's active-turn handoff to the Interface during Talk encounters, allowing the contextual command menu to display.
- Talk encounters now present **Give**, **Refuse**, and **Attack**. Attack ends the encounter neutrally and produces the Talker's response without executing an attack or skill, spending resources, dealing damage, or applying combat effects.
- Companion and Enemy turns remain suppressed throughout Talk encounters.
- Incremented CORE_ENTRY to 1.8.10 and INTERFACE_AUTHORITY to 1.24.5.
- Updated the Player, Combat, and Combat Flow dossiers.
- Source-level verification only; no browser or in-game test was run.

## 2026-12-23

### Burial Mound Tarot selection

- Added an item-specific **CREATE TAROT** action to each Burial Mound in Inventory for the Dosa. Each card identifies its source Yōma and displays the abilities recorded in the mound.
- The selected mound's inventory index is passed to the existing Create Tarot command. Multiple Burial Mounds can now be converted individually instead of the generic command failing without a selection.
- Preserved the existing conversion rules, random ability selection, Tarot contents, and costs; no combat skill mechanics were changed.
- Incremented Interface Authority to 1.24.4.
- Updated the Player, Combat, and Combat Flow dossiers.
- Source-level verification only; no browser or in-game test was run.

## 2026-12-23

### Main menu visibility during gameplay

- Corrected the main-menu visibility rule: the main-menu layer is hidden by default and displayed only while the interface has the active menu state. Resetting its content after Begin As no longer exposes the main menu over gameplay.
- Incremented Interface Authority to 1.24.2.
- Source-level verification only; no browser or in-game test was run.

## 2026-12-23

### Character Select cleanup after Begin As

- The shared Start action now resets the menu content to the main-menu screen before closing the menu. This removes the selected class details and clears the Character Select panel styling when gameplay begins, regardless of the chosen Player class.
- Incremented Interface Authority to 1.24.1.
- Source-level verification only; no browser or in-game test was run.

## 2026-12-23

### Feed Dog disabled-state presentation

- Feed Dog remains visible for an eligible Tarot while Dog is present, but uses the native disabled/greyed-out button state when Dog has 0 HP. The command-side and state-side defeat guards remain in place.
- Updated the Dog dossier to match the interface behavior.



### Defeat lock, Dog feeding restriction, and battle retry

- Feed Dog is hidden and rejected while Dog is at 0 HP; Tarot feeding can no longer revive him.
- Battle Authority prevents any participant at 0 HP from gaining HP through later participant updates. This covers the Player, Dog, Hound, summoned Charm Yōma, and enemies. Hound's 0-HP human form remains present but cannot heal above 0 during battle.
- Dog no longer returns to full HP when Subsume ends if he has already been defeated. BARGAIN remains an out-of-battle revival and is rejected during an active battle.
- Added a red skull **YOU DIED** screen with **Retry** and **Return to Main Menu**. Retry restores the original encounter roster, HP, MP, conditions, and metadata, clears battle-local defeat/cooldown state, and restarts the Player phase.
- Updated Battle Authority to 1.1.0, Core Entry to 1.8.9, Gameplay State Authority to 1.3.4, and Interface Authority to 1.24.0; synchronized Dog, Combat, and Combat Flow dossiers.
- Source-level verification only; no browser or in-game test was run.



### Combat and Talk contextual Inspect reports

- During active combat, Inspect now summarizes the current condition of the party and every enemy, including injury severity and recognizable ongoing effects, using plain language without numerical values or internal status terminology. Inspect does not consume an action.
- During a Talk encounter, Inspect repeats the target's requested offering and describes its current mood. It does not alter the demand or encounter state.
- Outside combat and Talk encounters, existing world Inspect behavior remains unchanged.
- Updated Core Entry to 1.8.8 and synchronized the Player, Combat, and Combat Flow dossiers. Source-level verification only; no browser or in-game test was run.


### Inspect encounter-data contract and dossier synchronization

- Combat Inspect is documented as a live reassessment of the Player, active party, and every enemy, describing current injury severity and recognizable active effects without numerical values, internal status names, or technical design terminology. It remains informational and does not consume the Player action.
- Talk Inspect repeats the exact stored demand and current mood. Specific Spellbook demands retain and expose both their exact display name and canonical Spellbook ID.
- Core Entry now includes the current Talker mood label and canonical demand ID in the structured Interface encounter state, alongside the existing demand label/type and availability flag. Existing demand generation, validation, and encounter outcomes are unchanged.
- Synchronized the Player, Combat, Combat Flow, Yōma, and Dosa dossiers.
- Core Entry version: 1.8.16. Source-level verification only; no browser or in-game test was run.

### Talk encounter contextual Player Abilities

- Moved Refuse and Give into the Player's active-turn command menu as contextual Player Abilities during Talk encounters. The Talk menu replaces ordinary combat abilities while the encounter is active.
- Give opens Inventory; exact-demand item selection and Gold offering retain their existing validation and resolution. Refuse retains each Talker's existing negative outcome.
- The turn menu is hidden while the offering Inventory is open, then returns to the Talk context when the Player returns.
- Updated Interface Authority to 1.23.0 and synchronized the Player, Combat, and Combat Flow dossiers. Existing Talk command handlers remain authoritative; no new encounter resolution path was introduced.
- Source-level verification only; no browser or in-game test was run.


### Discipline selection removal and class-wide discipline access

- Removed the obsolete Dosa command gate that required an active Occultism or Purification selection. Both Mystic Arts disciplines now execute whenever Dosa is the selected Player class.
- Removed the Player subclass field from initial Gameplay State and Character Select writes; Gameplay State strips legacy `subclass` / `subclassId` values from every committed Player record.
- Removed the stale active-subclass field from Combat Actors and renamed the shared skill categories, class discipline registries, Skill Ledger ownership metadata, and validation metadata to use discipline terminology.
- Discipline eligibility is resolved from the selected Player class's complete discipline catalogue. Character Select offers only Player class selection and displays every discipline belonging to that class; Dosa's Mystic Arts wheel displays Occultism and Purification together.
- Updated Core Entry to 1.8.7, Interface Authority to 1.22.0, Gameplay State Authority to 1.3.3, Combat Actors to 1.2.3, Player Class Combat Authority to 1.2.0, Skill Pool to 1.3.2, and Skill Ledger to 1.0.4.
- Synchronized the Dosa, Player, Combat, and Combat Flow dossiers. Source-level verification only; no browser or in-game test was run.


### Gambler 12 Chambers dossier and changelog reconciliation

- Removed the obsolete claim that six additional chamber outcomes remain undefined; all six defined glyph outcomes are documented.
- Reconciled the Gambler dossier and historical runtime entry with the final Sharpshooter loading rule: every qualifying event loads its glyph into a randomly selected vacant chamber, repeated events may load duplicate glyphs into separate vacant chambers, and occupied chambers are never overwritten.
- Confirmed Hierophant restores MP equal to current HP without consuming HP, raises maximum MP by any overflow, and grants one immediate additional Player action.
- Confirmed the Player, Combat, Combat Flow, and Skill Ledger references already reflect the corrected cylinder and Hierophant rules.


### Player Guard restored alongside inherent Companion Guard

- Restored Guard as a standalone Player ability available independently of class. It uses the Player action and caps incoming damage at 1 per hit during the following Enemy turn, expiring at round end.
- Kept Guard out of the shared Yōma Skill Pool. Dog, Hunter's Hound, and every summoned Charm Yōma retain their separate inherent Companion Guard.
- Routed Player Guard through the Player ability action path, added it to every Player active-turn menu, and documented it as a Player ability in the Skill Ledger.
- Updated Combat Actors with the Player's inherent Guard access and synchronized the Player, Combat, Combat Flow, and interface reference documentation.
- Updated Core Entry to 1.8.6, Combat Actors to 1.2.2, and Skill Ledger to 1.0.3.
- Source-level verification only; no browser or in-game test was run.

### Dog commanded skills and inherent Companion Guard

- Connected Dog's active turn menu to his complete commanded loadout: innate Gnash and Swipe, all acquired Yōma skills, and all learned Spellbook skills. Removed the interface whitelist that hid acquired skills.
- Updated the Dog sidebar command list to expose the same complete skill set.
- Removed Guard from the shared Yōma Skill Pool and removed the Player's Guard action and Player-turn menu entries.
- Reclassified Guard in the Skill Ledger as an inherent Companion ability. Dog retains Guard as an inherent ability; every Charm Yōma receives Guard separately from its profile skill list.
- Made Charm Yōma Guard selectable during that Yōma's own Companion slot while leaving its other profile skills informational and its existing automatic action behavior intact.
- Synchronized Player, Dog, Charm Yōma, Combat, Combat Flow, and Talker dossiers.
- Updated Core Entry to 1.8.5, Interface Authority to 1.21.0, Skill Pool to 1.3.1, Skill Ledger to 1.0.2, Charm Yōma Profile to 3.1.0, and Charm Yōma Participant Adapter to 3.1.0.
- Source-level verification only; no browser or in-game test was run.


### Class dossier runtime-status reconciliation

- Reconciled the Mercenary, Hunter, Brawler, and Soul Etcher class dossiers against current combat execution in `CORE_ENTRY.js`, `SKILL_EXECUTION_AUTHORITY.js`, and the Player action pipeline.
- Marked implemented mechanics as connected rather than merely registered: Mercenary Panacea and Phosphorous; Hunter Mark and all Hound commands; Brawler stances, Wild Instinct, and Stinger; Soul Etcher Homunculus Arts and Body Horror.
- Recorded runtime-specific details where they differ from shorthand design descriptions, including Grenade's shared hit roll and independent burn rolls, Hound's 65% Eat roll, independent Poach reward rolls, Stinger's four independent 20% jab rolls, and current target/actor handling for Soul Etcher abilities.
- Updated the master Player dossier to include Stinger and state the current class-wide implementation boundary.
- Documentation-only reconciliation. No gameplay code was changed and no in-engine test was run.


### Class-first Character Select and dual-discipline access

- Repositioned Character Select to the same upper-center window position used by the gameplay service panel. The class controls occupy a dedicated selector row; each button selects one Player class.
- Replaced the multi-card selection grid and separate discipline-selection controls with one large class information card. The card displays class abilities and all recorded discipline data together, with Hunter's Hound clearly presented as a Companion; selecting a class automatically grants access to its full discipline loadout.
- Removed active-subclass gating from the Discipline sidebar. Dosa's Purification and Occultism Mystic Arts are both executable, and other classes display all of their registered discipline panels together.
- Updated combat actor skill aggregation and Player Class Combat validation so discipline abilities are available across the full class loadout rather than requiring an active subclass selection.
- Updated the Player dossier to describe class-wide discipline access and the fixed Character Select layout.
- Updated Interface Authority to 1.18.0, Combat Actors to 1.2.0, and Player Class Combat Authority to 1.1.0. Source-level checks only; no browser or in-engine visual test was run.


### Fixed party HUD and Companion-slot CALL

- Standardized the party presentation around three persistent positions: Player, Companion 1, and Companion 2. All slots remain visible regardless of class, companion presence, or changing companion data.
- Kept Player Class Abilities in the Player active-turn menu and Discipline interfaces in the sidebar. Active-unit menus remain anchored beside the active slot; companion skill presentation does not alter the underlying layout.
- Vacant Companion slots now display CALL. Selecting CALL opens the available Charm Yōma from Inventory; the control is disabled when no Charm exists or Player MP is below 3.
- Charm Call now assigns the summoned Yōma to the specific vacant Companion slot whose CALL control was selected (or the first vacant slot for Inventory-originated calls), rather than rejecting all additional summons after the first. Participant IDs include the assigned slot.
- Hunter's Hound is now represented as a fixed-slot Companion participant with HP/MP. Hound vitals remain persistent in Player state and synchronize with battle vitals; Hound-discipline skills remain Hunter-controlled Player-phase actions.
- Updated the Player, Hunter, Combat, and Combat Flow dossiers to define the fixed interface contract and Hound's Companion classification.
- Updated Interface to 1.17.0 and Core Entry to 1.8.3. Source-level verification only; no browser or in-engine visual test was run.


### Combat HUD and discipline interface

- Moved Player Class Abilities into a single vertical command menu that appears beside the active party slot on Player and Dog turns. Dog's available combat skills remain selectable; Charm Yōma companion skills are displayed as read-only options while their existing automatic action path remains unchanged.
- Replaced the sidebar's persistent vitals cards with three always-visible bottom party slots in Player / Companion 1 / Companion 2 order. Empty companion slots remain visible, HP / MP / GP values are retained, and the active unit's slot is highlighted.
- Expanded the event log and moved it to the right side of the battlefield area.
- Reserved the sidebar for discipline interfaces. Dosa's six Mystic Arts are arranged in a Purification / Occultism yin-yang wheel; the selected discipline remains the executable branch. Gambler's 12 Chambers remains in its own discipline panel.
- Updated the Player-facing class and companion names to Dosa and Dog while preserving existing internal class and companion identifiers.
- Updated Interface Authority to 1.16.0, Core Entry to 1.8.2, and Gameplay State Authority to 1.3.1. Source-level structure checks only; no browser or in-engine visual test was run.


### 12 Chambers revolver runtime alignment

- Replaced the old independent random-tumbler rolls with two six-round Army Action cylinder states. Gambler's right-handed cylinder begins empty, rotates clockwise once on activation, and locks one random chamber with a random glyph as the validator.
- Sharpshooter's left-handed ghost cylinder begins empty and passively loads one round of the triggering glyph into a randomly selected vacant chamber. Glyphs are not tied to chamber numbers; repeated qualifying events can load additional rounds of the same glyph into other vacant chambers. Occupied chambers are never overwritten, and further triggers load nothing once all six chambers are full.
- Activation spins the Sharpshooter cylinder counterclockwise three revolutions and selects a random final chamber, including the possibility of an empty chamber. Only matching glyphs trigger an effect and the half-current-HP explosion.
- Connected all six defined glyph outcomes. Devil adds +1 damage and deals 1 Player damage after each Player action for 2 turns; Empress makes enemies ignore Gambler for 1 turn; Tower reduces incoming damage by 2 for 2 turns; Judgement deals 1 immediate damage to all enemies and 1 damage per Player action for 3 turns; Hierophant restores MP equal to current HP without consuming HP, increases maximum MP by any overflow, and grants one immediate additional Player action; Fool seals abilities for 1 turn and gives the next Ability or Skill cast +3 damage.
- Routed Yōma skill damage events into the same chamber trigger path as core combat damage. Empress redirection and Tower's flat damage reduction also apply to Yōma skill damage.
- Player action ticks resolve Devil self-damage and Judgement enemy damage before turn advancement, including battle defeat/victory checks.
- Updated Core Entry to 1.8.1, Turn Authority to 1.3.0, and Skill Execution Authority to 1.1.0.
- Updated the Gambler, Player, Combat, Combat Flow, and Skill Ledger references.
- Source-level verification only; no gameplay, browser, or in-engine test was run.



### Class-specific combat runtime and Hound/Dog authority

- Added active subclass selection to Character Select and exposed executable discipline actions through the unified Abilities panel. Dosa Occultism and Purification remain legacy direct-command routes but now require the selected discipline.
- Restricted Dog participation, commands, Tarot feeding, Infuse, Transfer, and Spellbook learning to Dosa runs. Non-Dosa party construction never adds Dog.
- Implemented Mercenary Grenade, Panacea, and Phosphorous; Hunter Mark and the Hound skill set (Eat, Bodyguard, Assault, Roar, Swipe, Poach); Brawler stances and Wild Instinct; Gambler Haggle, Extort, and 12 Chambers; Soul Etcher Homunculus Arts and Body Horror.
- Added persistent Hunter Hound vitals under Player state without creating a Companion participant. Poach stores Hide in Inventory; the Merchant buys each Hide for 10 Gold.
- Implemented Stinger's four random jabs (1 base + 1 hit bonus, 20% per jab, resistance pierce). Extort now derives Tarot skills from the target's actual combat-assigned abilities and Gold from the shared size/category reward formula, with a separate Charm roll.
- Documented the revised 12 Chambers revolver design and connected all six defined glyph outcomes to runtime, including the random vacant-chamber loading rule and Hierophant MP overflow behavior.
- Corrected Crystalize's third-hit sequence to deal 2 damage to all enemies and implemented Body Horror corpse creation with normal combat loot forfeited.
- Source-level verification only. No browser, in-game, or gameplay test was performed.

### Character Select implementation and combat documentation alignment

- Reconciled the Player, Combat, Combat Flow, hostile Yōma, Charm Yōma, and Dosa reference dossiers with the latest approved class and enemy-generation decisions.
- Corrected shared Call / Dismiss classification and the exact 3 MP Call cost; removed the obsolete Talisman and all-current-MP cost.
- Updated Mercenary Grenade, Panacea, and Phosphorous; Hunter Hound's 8 MP baseline, Eat, and Poach; Brawler stance gauges and ability timing; Gambler's three defining abilities, Haggle, Extort, and double-tumbler rules; and Soul Etcher's Crystalize, Substitute penalty, and Body Horror restoration.
- Clarified that the consolidated Yōma dossier and `YOMA_ROSTER.js` are the canonical enemy references used by the creature-generation pipeline.
- Replaced the informational-only Character Select class reference with an interactive six-class selection screen. Selecting a class updates the existing Gameplay State `player.class` and display `player.name`, clears the active subclass, and marks the current class. Start Game begins with the selected class; no separate character system was added.
- Updated Interface Authority to 1.15.0 and documented Character Select behavior.
- Source-level verification only. No browser, in-game, or gameplay test was performed.

## 2026-12-22

### Character Select Player class cards

- Replaced the Character Select placeholder with six class reference cards: Dosa, Mercenary, Hunter, Brawler, Gambler, and Soul Etcher.
- Added each class identity, class abilities, subclass paths, ability costs/effects, and current runtime availability labels.
- Added the shared Player combat framework: starting WIT / SOUL / HUMANITY / MIGHT values, stat responsibilities, level-up behavior, XP formula, and shared Inspect / Guard information.
- Kept Character Select informational only; it does not change the active Player class or add a character-selection transaction.
- Expanded the menu panel and added responsive class-card layouts for desktop, tablet, and mobile widths.
- Incremented Interface Authority to 1.14.0. Source-level verification only; no browser or in-game visual test was run.

### Dosa Call cost adjustment

- Changed Charm summoning to require and consume exactly 3 MP. Removed the 3-Talisman requirement and stopped draining all remaining Player MP.
- Updated the Yōma Charm and Merchant dossiers. Dog BARGAIN and other Talisman costs remain unchanged.

### Yōma Charm Merchant acquisition

- Assigned each of the eight canonical Yōma Charm offers an independent random rarity at runtime start; each offer's rarity remains fixed for the session, matching the Merchant Spellbook model.
- Implemented the four Charm tiers: Apprentice (2 regular Tarots / 3 summoned battles), Novice (5 regular Tarots / 7 battles), Herald (3 Lucky Tarots / 10 battles), and Master (5 Lucky Tarots / does not break).
- Enabled Merchant Charm purchases using the required Tarot category and quantity. Gameplay State atomically consumes Tarot stacks and adds a physical Charm carrying its rarity and durability.
- Connected the Merchant storefront to display Charm rarity, durability, exact Tarot cost, and an affordability-gated PURCHASE action; Inventory also displays each acquired Charm's rarity and remaining summons.
- Connected Core command routing for Charm acquisition and added summoned-battle durability tracking for Dosa Call and Soul Etcher Substitute. Durability decreases once when the battle ends; finite-durability Charms are removed after their final summoned battle.
- Changed Dosa Call to a flat 3 MP cost; no Talismans are required and the Player retains any MP beyond the 3 spent.
- Updated Authorities/07_GAMEPLAY/COMBAT/Companions/Charms/CharmYomas.md and Documentation/Merchant.md.
- Incremented Gameplay State to 1.3.0, Core Entry to 1.8.0, and Interface Authority to 1.13.0.
- Isolated Gameplay State smoke checks passed for session offer initialization, Tarot consumption, durability decrement/idempotence, and Master permanence. No browser, gameplay, or in-engine test was run.

### Resident Evil-style item context menus

- Replaced hover-following item tooltips across Inventory, General Merchant, and Old Hag with click-selected contextual submenus anchored beside the selected item.
- Context menus remain open when the pointer leaves the item; clicking the selected item again or clicking elsewhere closes them, and selecting another item switches the active submenu.
- Kept item-specific descriptions, details, purchase controls, and inventory actions within each item's contextual submenu. Existing transaction rules and command routes remain unchanged.
- Added viewport-aware positioning that opens the submenu to the right or left as space allows, repositions it on scroll or resize, and bounds long menus with their own internal scrolling.
- Incremented Interface Authority version to 1.12.3.
- Updated `Documentation/ServicePanel.md`. Source-level verification only; no browser or in-game visual test was run.

### Strict item-hover tooltip behavior

- Tooltips appear immediately when the pointer enters an item and hide immediately when it leaves the item's actual bounds.
- Hit-testing treats grid gaps, panel padding, and the tooltip overlay itself as outside the item. Only one tooltip is shown at a time, with no hover-start or linger delay.
## 2026-12-22

### Status service navigation

- Removed Status from the legacy sidebar navigation. Status and its expandable Session Status sub-menu are accessed through the header Service Panel; the sidebar now contains Abilities, Dog, Occult, and Purification.
- Kept `setPanel("STATUS")` and the legacy `setPanel("SESSION")` compatibility route directed to the header Status service.

## 2026-12-22

### Dosa Shield, Tarot, and Dog BARGAIN alignment

- Changed Shield to reduce incoming damage by 1 per hit for the entire party for 2 turns, while restoring 1 HP to the Player for 1 turn. Runtime now applies and expires the reduction on each living party participant.
- Confirmed Fuse Tarots consumes two regular Tarots and creates a Lucky Tarot with one randomly retained input skill at equal 50/50 odds. Updated the Skill Ledger and dossiers to record the existing feed rewards: regular Tarot restores 1 HP and grants 1 GP; Lucky Tarot restores 2 HP and grants 3 GP.
- Renamed Dog's former CALL command to BARGAIN. When Dog has 0 HP, the Player pays 50% of current HP, 1 Talisman, and 1 MP; Dog revives at 50% maximum HP with full MP.
- Kept Dosa's separate Charm Call unchanged: it summons a Charm's Yōma into an empty Companion slot for 3 Talismans and all current Player MP.
- Updated the Dosa, Player, Dog, and Skill Ledger records to distinguish Charm Call from Dog BARGAIN.

### Dosa Seal — Medium Chance alignment

- Corrected the Dosa class dossier to specify Seal's Medium Chance (40%) instant-kill probability.
- Made the runtime's 40% Seal success threshold explicit as `SEAL_SUCCESS_CHANCE` and used it for the legacy Purification command resolution.
- Verified the Skill Ledger already specifies 0.40 (40%). Seal continues to consume all current MP, use a 3-turn cooldown, exclude Boss and Swarm Yōma while allowing Stalkers, and cost 1 HP on a miss.


### Swarm size and derived combat stats

- Changed Wisp Colony from Large to Medium; its Swarm-derived profile is now 4 HP / 3 damage.
- Changed Worm Swarm from Large to Small; its Swarm-derived profile is now 2 HP / 2 damage.
- Updated the canonical Yōma dossier and runtime roster. Existing Swarm category modifiers and skill assignments remain unchanged.

### Dog — Scratch Fleas regeneration

- Documented the independent 20% HP-restoration roll that occurs when the existing 20% Scratch Fleas turn-interruption trigger activates. A successful HP roll restores 1 HP, capped at Dog's maximum; this is a 4% overall chance per Dog turn.
- Scratch Fleas continues to restore 1 MP on its trigger, capped at 5 MP, and still consumes Dog's entire Companion slot, including Pester bonus actions.
- Updated the Dog and Combat Flow dossiers to record the passive's complete behavior.

### Talker encounters — shared turn integration

- Added a dedicated Talk encounter mode to Turn Authority. Talkers use the existing Battle/Turn lifecycle and Player phase, while Companion turns, Enemy AI, and ordinary round-end combat resolution are bypassed.
- Replaced Inspect with Talk during an active Talk encounter. Talk exposes Refuse and Give Item; Give Item opens inventory and validates the selected entry against canonical skill, Spellbook, and Charm ledgers before consuming one exact requested item.
- Added Yamauba and Nurikabe demand records. Yamauba requests Tarot, Lucky Tarot, or Gold; Nurikabe requests a specific Spellbook from the Spellbook ledger, Tarot, Lucky Tarot, or a Yōma Charm. Demands persist across refusals and relocation.
- Refusal ends negatively. Yamauba relocates to a different valid brown room region on the same floor; Nurikabe remains blocking. Returning from inventory without the requested item resolves as a negative encounter without consuming anything.
- Attack, Guard, and active skill attempts end neutrally before their executors run. No costs, combat actions, damage, or effects are applied; Yamauba is impressed by the Player's viciousness and Nurikabe is intimidated.
- A satisfied Yamauba delivers ominous commentary. A satisfied Nurikabe crumbles, its movement-blocking edge markers and inspect targets are removed, and the passage becomes traversable.
- Added actual geometry-bound placement validation for initial and relocated Yamauba instances against wall, pillar, and chest geometry. Initial placement remains valid on any non-water floor tile; post-refusal relocation is restricted to a different room region.
- Updated Yōma battle adaptation to recognize Talk encounters without trying to instantiate combat-profile enemies.
- Static JavaScript syntax parsing passed for the six modified runtime modules. An isolated Turn Authority check confirmed Talk mode remains in the Player phase and bypasses Companion, Enemy, and round-end callbacks. No browser/gameplay test was run; in-game verification remains required.

### Generated dungeon map runtime integration

- Connected the generated dungeon map asset to startup: `CORE_ENTRY.js` loads and decodes the selected catalogue BMP before runtime initialization, then registers it as the `worldMap` asset.
- Updated `WORLD_AUTHORITY.js` to require the registered map asset and pass it into `WORLD_INSTANCE.js`.
- Updated `WORLD_INSTANCE.js` to build floor, wall, walkability, and collision data from decoded map tiles when map data is supplied; retained the existing hardcoded layout only for direct callers that omit map data.
- Kept player spawn on the existing start tile when walkable; otherwise, selected the nearest walkable tile to the map center.
- Routed the selected map to the interface menu backdrop so the menu and runtime use the same map asset.
- Retained the soft `MAP_OBJECTS_NOT_INSTANTIATED` warning for door edge markers; yellow wall-Yōma markers now instantiate Nurikabe wall runs.
- Generated-map mode now loads the map-matched `.objects.json` sidecar alongside the BMP. Chest, torch, and pillar placements are passed to World Instance and use their existing construction, lighting, inspection, and material-registration logic.
- Normalized editor cardinal edge labels (`N/E/S/W`) for the existing torch and pillar placement functions; torch and pillar placements remain independent and can share an edge.
- Old Hag placements use the existing Yamauba model through Yōma Instance Authority, positioned at the authored tile center.
- Consecutive collinear yellow wall markers are grouped into one Nurikabe instance. Its midpoint, facing, and horizontal model span are derived from the authored run length; a two-edge run creates one two-tile-wide model. Separate runs create separate instances.
- Maps without an object sidecar remain compatible; they load with no editor-authored object placements.

### Interface Authority — configurable world minimap

- Added a world minimap beneath the XANADU header in the upper-left of the game interface.
- Draws terrain, decoded edge markers, and the live Player position and facing direction from the shared `worldMap` asset and World Authority state.
- Added an opacity control, title-bar dragging, and native window resizing with minimum dimensions and interface-bound positioning.
- Hides the minimap while the main menu is active and cancels its animation frame during interface shutdown.
- Updated Interface Authority version from `1.7.0` to `1.8.0`.
- The minimap was confirmed working in the user's browser. No broader browser or automated test suite was run.

## 2026-12-22

### Dungeon Map Designer — standalone pixel editor

- Added a standalone browser-based dungeon map editor at `Authorities/03_GEOMETRY/DUNGEON_MAP_DESIGNER.html`.
- Added four exact terrain colors: black boundary/blocked cells, grey corridors, brown rooms, and blue water.
- Added three edge-marking colors: green unlocked doors, red locked doors, and yellow wall Yōma.
- Added grid dimension controls, pixel painting, edge marking, erasing, clearing, undo, and PNG export.
- Defined the parseable `XANADU_DUNGEON_MAP_V1` PNG encoding: logical cells occupy center pixels and shared/boundary edges occupy separate pixels in a `(2W+1) × (2H+1)` image.
- Added `parseMapImageData` to `DUNGEON_BUILDER.js` to validate and decode terrain cells and edge markers; preserved terrain labels in build-plan floor descriptors.
- Each painted corridor cell represents exactly one map tile. The editor/export does not expand, contract, smooth, or infer corridor dimensions.
- Existing Architecture and Material Authority texture-placement behavior was left unchanged. Door and wall-Yōma markers are decoded as layout metadata; their runtime object placement is not yet connected.


### Repository authority directory consolidation

- Consolidated the numbered authority systems under the root `Authorities/` directory, covering `00_CORE` through `11_VALIDATION`.
- Preserved the established `Authorities/03_GEOMETRY/04_MATERIAL/` nesting.
- Removed the duplicate root-level `10_GENERATION/CREATURE_GENERATION_PIPELINE.md`; retained the canonical document at `Authorities/10_GENERATION/CREATURE_GENERATION_PIPELINE.md`.
- Preserved the root `index.html` and `CHANGELOG.md`.
- Verified that no numbered authority directories remain at the repository root and that exactly one creature-generation pipeline document remains.


### Creature generator — dossier submission and bone preview

- Selected Google Gemini Helium as the default LLM through Google's OpenAI-compatible API; configured the model and endpoint by default while keeping provider settings replaceable.
- Added a browser authoring page for uploading Markdown or text creature dossiers and submitting optional structural notes.
- Extended the API with a multipart dossier-upload route while retaining the JSON backend-call route.
- Added persistent per-generation skeleton JSON and a generated PNG showing front and side projections of the actual bone endpoints.
- Added retrieval endpoints for generation metadata, preview images, and skeleton JSON.
- Added Free-tier data-use and quota warnings to the setup guide and browser page; no API credentials were committed.
- No live Gemini call or service runtime test was performed in this commit.


### Creature generator service — first executable stage

- Established a Python FastAPI authoring service inside `Authorities/10_GENERATION/SERVICE/`.
- Added a configurable OpenAI-compatible LLM adapter and `POST /api/generation/bones` for dossier-to-skeleton generation.
- Added a normalized bone schema and validation for unique IDs, one root, parent references, non-zero bone lengths, and hierarchy cycles.
- Added local setup instructions, environment configuration, and secret-file exclusions.
- Reframed the full pipeline as three production processes: bone generation, physical anatomy construction, and skin/texture generation. Marching cubes extracts surface geometry; diffusion generates texture imagery.
- No LLM provider credentials or diffusion model were selected or committed. No runtime enemy integration was added.
- Automated tests and live model calls were not run.


### Creature generation pipeline design

- Added the proposed anatomy-first creature-generation pipeline under `Authorities/10_GENERATION/`.
- Defined the Anatomical Interpreter, Anatomical Commonality Library, Skeletal Generator, Creature Builder, and Creature Wrapper, with the skeleton serving as the builder's structural contract.
- Recorded separation of marching-cubes surface extraction from mesh optimization, and the WebGL/Three.js browser-runtime requirements.
- Defined authoring approval and runtime instancing boundaries; combat authority and canonical enemy data remain separate.
- Documentation only; no generator, model integration, asset processing, or runtime instancer has been implemented or tested.


## 2026-12-22

### Combat ability runtime integration

- Connected Mercenary Combat Stim Adrenaline (0 cost, 2-turn cooldown, +1 friendly damage for 1 turn) and Ironhide (2 MP, half incoming damage for 2 turns) through the Player class/subclass executor.
- Connected Mercenary Bullet Diamond Rain (4 MP, 1 damage to all enemies, 20% cast-level double-damage roll) and retained the existing Salpeter handler.
- Connected Brawler/Pugilist Blitz (3 MP, three 1-damage hits, then suppresses the target's next Enemy-phase action for 1 turn) and retained Roundhouse.
- Connected Soul Etcher Crystalize (1 damage per use; third consecutive use adds a 3-damage explosion and resets the combo) and Substitute.
- Substitute now summons a selected targetable Charm Yōma by Charm ID, redirects incoming Player damage to it for 2 turns, prevents it from taking a normal Companion action, and removes it on defeat, expiry, or battle end. The Charm item is retained.
- Extended shared damage resolution so Adrenaline and Ironhide apply to both core combat damage and Yōma skill damage.
- Completed Embalm's 1 damage-per-round-end effect until target death. Embalmed deaths forfeit normal combat loot and create a persistent Burial Mound in inventory when battle resolves.
- Create Tarot now converts a selected Burial Mound into one Tarot containing one recorded fallen-Yōma ability. Fuse Tarots now consumes two regular Tarots and creates a Lucky Tarot with an equal random choice between their two stored skills. Existing Dog Tarot feeding awards 1 GP for a regular Tarot and 3 GP for a Lucky Tarot.
- Added explicit target-selection command suffixes for Embalm, Seal, Adrenaline, Ironhide, and Substitute.
- Kept Seal at the established 40% Medium Chance; did not apply the conflicting 20% value from the later outline. Removed an unspecified Shield cooldown. Kept Dosa Burn attached to its selected target rather than transferring the effect to another enemy if the first target dies.
- Corrected the Spell executor's fallback error string and kept incomplete or underspecified abilities unavailable, including Panacea (activation cost), Mark (active duration), Phosphorous (damage duration), Hound's MP payer, Stinger base damage, and the unresolved stance/chamber/Body Horror rules.
- Updated the Player, Combat, Combat Flow, Yōma, Charm Yōma, and Dog dossiers to reflect the implementation and remaining gaps.
- Corrected Dog's MP reference: Dog starts with 6 MP, maximum MP is unspecified, and MP restoration is not implemented.
- Static JavaScript syntax parsing passed for the modified combat entry, class authority, skill executor, skill ledger, and Player action validator/resolver. No gameplay test suite or in-engine runtime test was available/run; behavior still requires in-game verification.

### Combat class and companion design guide

- Updated the Player dossier with the supplied class and subclass rules for Dosa, Mercenary, Hunter/Hound, Brawler, Gambler, and Soul Etcher.
- Preserved established rules where the new outline conflicted or omitted a previously defined effect: Seal remains 40% (Medium Chance); Osmose remains 1 HP for 1 MP; Transmog remains 1 MP to convert the selected Spellbook into one Talisman.
- Added Mercenary Adrenaline's 0 cost / 2-turn cooldown, Panacea's Medium Chance (40%), Ironhide's 2 MP / 2-turn half-damage effect, and Diamond Rain's Low Chance (20%) double-damage rule.
- Expanded the Yōma dossier with Hound's Poach ability and explicitly recorded the unresolved conflict between Hound's 0 MP baseline and the MP costs listed for Bodyguard and Assault.
- Expanded the Charm Yōma dossier with Hunter Mark, Mercenary support abilities, and Soul Etcher interactions.
- Rewrote Combat and Combat Flow as the shared authority/turn reference, preserving the distinction between Player Class Abilities, Subclass Abilities, Spellbook Spells, and Yōma Skills.
- Recorded incomplete parameters rather than inventing costs, probabilities, durations, target rules, or resource payers. Six of the twelve 12 Chambers outcomes are defined; the other six and the explosion's HP basis remain unspecified.
- Documentation pass only; runtime implementation changes follow this guide and will be recorded separately.

## 2026-12-22

### Spellbook spell design documentation

- Documented the canonical effects for Entice, Embolden, Enthrall, Vigilance, Inspired, Restore, and Renew on their individual Spellbook pages and in the Player dossier.
- Recorded Entice and Enthrall as Low Chance (20%), target-bound effects that persist until the affected enemy dies, with no fixed turn duration.
- Recorded Embolden's +1 damage for all friendly Companions on their next turn.
- Recorded Vigilance's independent 50% dodge roll for every incoming hit during its 1-turn duration.
- Recorded Inspired's +1 MP per turn and +1 damage for the same 2 turns.
- Recorded Restore's 2 MP cost / 4 HP heal and Renew's consumption of one eligible friendly Yōma to restore 30% of Player maximum HP; Dog and class-based Companions are excluded.
- Updated the Player dossier with the defined Spellbook Spell catalogue and an explicit runtime-status boundary: acquisition is connected, but general Player Spellbook Spell combat execution is not yet connected.
- These are documentation updates only; no Spellbook Spell runtime handlers were added in this change.


### Spellbook catalogue and Merchant corrections

- Added Silenced to Writhing Tome while retaining Dog-exclusive Subsume.
- Replaced the incorrect Dissonance spell-restriction entry with its 20% Companion Yōma attack effect; added Silenced as the 2-turn Player Spell/Subclass Skill restriction.
- Added canonical descriptions and structured rule metadata for all nine Spellbook Conditions.
- Updated Merchant Spellbook contents and inventory Spellbook inspection to display Condition descriptions. Spell names now use Skill Ledger display names, preserving Quickstep spelling.


### Combat, progression, and inventory

Merged in [PR #2](https://github.com/ArcWerkz/Xanadu/pull/2) — *Implement exploration, combat, XP, and Spellbook updates*.

- Added size-based Player XP rewards for defeated Yōma: Small 2, Medium 4, Large 6, and X-Large 8 XP. An active living Cursed Mirror participant halves the award.
- Defined Dosa's Seal: consumes all current MP, has a 3-turn cooldown and a 40% instant-kill chance, excludes Boss and Swarm targets, and costs the Player 1 HP on a miss.
- Added Dog's Form 3 Bite follow-up after positive direct Player damage to a living enemy. The follow-up is limited to a live Dog participant at Form 3 or higher; damage-over-time and companion damage do not trigger it.
- Gated Dog's Pester response passive behind Form 5.
- Added Guard as a player-selected ability for the Player, Dog, and friendly Charm Yōma. Guard consumes the acting character's action and caps incoming damage at 1 per hit during the following enemy turn; it expires at round end.
- Changed the exploration back input (S / ArrowDown) to turn the Player around rather than move backward. Extended Inspect to scan one tile ahead and then two tiles ahead, nearest first.
- Connected Spellbook READ: it uniformly selects one unlearned Player-eligible Spell or unacquired Condition from the selected book, grants exactly one result, and consumes the book. Dog-exclusive Spells are excluded; a book with no eligible result is retained.
- Added Form 13 Dosa Transfer context action for Spellbooks with Conditions. It equips one listed Condition in Dog's single persistent slot, replacing the prior Condition; the physical book is retained. The slot marker is attached to Dog in battle only while he is present; Condition-specific passive execution remains outstanding.
- Preserved TRANSMOG: converts the selected Spellbook into one Talisman. Selected-item targeting supports inventories containing multiple Spellbooks.
- Reconciled Merchant Spellbook entries with the nine-book canonical catalogue and corrected Spell/Condition assignments. Restored the currently defined Temperance, Dissonance, and Curse Word descriptions.

- Corrected the canonical Condition descriptions: Burned, Befuddled, Confused, Stalwart, Frenzied, Dissonance, Temperance, and Curse Word. Added Silenced to Writhing Tome; Silenced prevents Player Spell and Subclass Skill use for 2 turns. Dissonance is not a spellcasting restriction.

### Files changed

- `Authorities/00_CORE/CORE_ENTRY.js` — XP awards and level-ups, Dog Bite/Pester gates, Seal resolution, and Spellbook Read/Transfer commands.
- `Authorities/01_WORLD/WORLD_INSTANCE.js` — back-input turning and extended Inspect range.
- `Authorities/07_GAMEPLAY/COMBAT/Companions/Charms/CHARM_YOMA_PROFILE.js` — Guard added to all eight Charm Yōma profiles.
- `Authorities/07_GAMEPLAY/COMBAT/SKILL_LEDGER.js` — Seal target exclusions and 40% instant-kill chance.
- `Authorities/08_INTERFACE/INTERFACE_AUTHORITY.js` — canonical Merchant Spellbook entries, READ / TRANSMOG / conditional TRANSFER context actions, and Player XP progress display.
- `Authorities/07_GAMEPLAY/GAME_STATE_AUTHORITY.js` — Spellbook Read/Transfer state operations and Player XP threshold/level-up progression.
- `Authorities/07_GAMEPLAY/COMBAT/Player/Player.md` and `Companions/Dog.md` — updated runtime, progression, and canonical Spellbook Condition records.
- `Authorities/07_GAMEPLAY/COMBAT/Spellbooks/*.md` — documented canonical Condition effects on the corresponding Spellbook pages; added Silenced to Writhing Tome.


### Follow-up reference and design records

- Recorded Player starting stats (WIT/SOUL/HUMANITY/MIGHT = 1), Dog's 6/6 MP baseline and 1 MP per 2 turns restoration rule, 20% Scratch Fleas trigger, unique Boss random skill slots, and the continued doubling GP thresholds through Form 14.
- Extended Gameplay State validation and Dog GP caps through Form 15; initialized the Player's four stats and Dog's MP pool.
- Added unique, without-replacement Spellbook/Condition random slot assignment for manifestation Bosses.
- Updated the Dog dossier with the Condition effects already present in the Skill Ledger and the remaining undefined Conditions.

- Expanded the Dog dossier to the full 16-form model, recorded confirmed form/level passives and their effects, and marked unresolved GP thresholds and progression details without extrapolating them.
- Added the shared Guard definition to `SKILL_LEDGER.js`, covering its 1-damage-per-hit cap during the following enemy turn and round-end expiration.
- Updated the Yōma dossier with the Boss/Swarm-only Seal exclusions, confirming Stalkers remain eligible, and recorded size-based XP rewards plus the Cursed Mirror penalty.
- Updated the Player dossier with the current Seal and Spellbook inventory behavior, Player stat/level rules, additive accessory stat values, and both independent inscription families.
- Added nine individual Spellbook Markdown pagers under `Authorities/07_GAMEPLAY/COMBAT/Spellbooks/`, one for each entry in the canonical catalogue.

### Validation

- Automated tests were not run for this change set.

## 2026-12-23

### Accessory design dossier

- Added the Player Accessories dossier with the confirmed equipment slots, additive rarity bonuses, both mechanical inscription families and their activation conditions, and the Old Hag's 500-Gold accessory price.
- Recorded unresolved generation and timing details explicitly rather than inventing them.

### Accessory runtime — first implementation slice

- Added Old Hag accessory purchases at 500 Gold each, with a random WIT / SOUL / HUMANITY / MIGHT assignment on purchase.
- Added the Equipment submenu with Head/Face, two Ring positions, Earring, Brooch, and Amulet slots; inventory accessories can be equipped and equipped items can be returned to inventory.
- Accessory STAT and MAX HP / MAX MP bonuses are derived from currently equipped items and are removed when unequipped; base Player stats are not permanently changed.
- Old Hag purchases currently use Common rarity because rarity roll weights are not defined. Amulets currently roll either +1 MAX MP or +1 MAX HP.
- Inscription generation and combat effects remain unconnected pending confirmation of the original inscription data and unresolved timing/stacking rules.
- Updated the Player and Accessories dossiers to reflect the equipment rules and runtime boundary.
- No browser/gameplay test was run; in-game verification remains outstanding.

### Inventory and shop interface presentation

- Updated Inventory, Merchant, and Old Hag item presentation to use compact icon-sized grid cells with hover-revealed item details.
- Item actions are hidden until the corresponding item is clicked; the selected item's action area then opens within the grid.
- Inventory stack quantities are displayed as badges on item icons rather than as separate quantity rows.
- Added representative icons to inventory category tabs.
- Preserved existing inventory search, category filtering, sorting, purchase availability, and command routing.
- Updated `Authorities/08_INTERFACE/INTERFACE_AUTHORITY.js` only. No separate UI dossier was found for these presentation rules; this changelog entry records the interface change.
- Source verification completed; browser/gameplay visual testing was not run.

### Merchant integration dossier

- Added `Documentation/Merchant.md` as a root-level process dossier tracing the general Merchant catalogue and the Old Hag accessory shop through Interface, Core command routing, and Gameplay State.
- Documented the implemented versus unfinished purchase paths, merchant inventory data seam, current accessory runtime behavior, and mismatch with the defined accessory economy.
- Source-level trace only; no browser/gameplay test was performed.

### Merchant Spellbook rarity pricing

- Gameplay State now assigns each canonical Spellbook a random Nameless, Timeless, or Transcendent rarity once at runtime start and stores the result for the session.
- Spellbook prices use a 100 Gold base multiplied by the literal rarity Gold factor: Nameless ×100 (10,000 Gold), Timeless ×250 (25,000 Gold), Transcendent ×400 (40,000 Gold).
- Merchant product cards now display the assigned rarity and calculated Gold price. Purchase controls remain disabled; this change does not implement buying.
- Updated `Documentation/Merchant.md` with the runtime assignment, pricing formula, and current purchase boundary.


### Merchant Spellbook purchasing

- Connected the general Merchant's session-priced Spellbook offers to a working purchase command.
- Gameplay State validates the canonical Spellbook offer and available Gold, then deducts the displayed price and adds one physical Spellbook carrying its session rarity in a single state commit.
- Interface product cards now expose PURCHASE for configured Spellbook offers and disable it when the Player cannot afford the item. Charm purchasing remains unavailable because its Tarot costs and purchase rules are not defined.
- Core routes `merchant.buy.<spellbookId>` and records successful purchases or errors in the gameplay log.
- Purchasing acquires the physical Spellbook only; existing Inventory READ / TRANSFER behavior remains the next step. Offers remain listed because finite stock and refresh rules have not been defined.
- Updated `Documentation/Merchant.md`. Source-level verification only; no browser or gameplay test was run.


### Inventory and shop category glyph identity

- Applied category-specific fallback glyphs and backgrounds across Inventory, Merchant, and Old Hag item icons and category tabs.
- Spellbooks use a gold open-book glyph on blue; Accessories use a gold Ring on brown; Tarots use a gold coffin silhouette on purple; Talismans use a gold Chinese talisman silhouette on red.
- Gold uses its own gold coin icon with no category background and is excluded from the Inventory category-tab strip.
- Preserved optional per-item and per-category image sources; missing or failed images fall back to the category glyph.
- Updated the Merchant and Accessories dossiers with the shared visual specification.
- Source-level verification only; no browser or in-game visual test was run.


### Inventory and storefront hover tooltips / icon grid correction

- Corrected the shared Inventory, General Merchant, and Old Hag product-card CSS so item details are hidden at rest and appear only for the card currently hovered.
- Removed the selected-card rule that permanently exposed item details; selection no longer pins the tooltip. Context actions remain associated with the clicked item and appear when that item is hovered.
- Converted the item collection to a fixed 68 × 68 CSS-pixel icon grid with 12-pixel gaps, preventing cells from stretching to fill the row.
- Kept stack quantity badges on the icon cells and preserved existing purchase and inventory command routes.
- Updated the Merchant dossier with the corrected interaction and layout behavior.
- Source-level verification only; no browser or in-game visual test was run.


### Header service tray and expandable service panes

- Moved Inventory, Merchant, Session Status, and Equipment out of the permanent sidebar navigation into a compact header service tray to the right of the Xanadu title.
- Added an Options placeholder button. Selecting a service opens one shared display pane beneath the tray; selecting another switches the pane, and selecting the active button or close control collapses it.
- Reused the existing Inventory, Merchant/Old Hag, Equipment, and Session renderers and preserved their existing data and command paths. The sidebar retains Status, Abilities, Dog, Occult, and Purification.
- Changed item hover details to viewport-positioned overlays so they no longer extend the service pane's scrollable content or push purchase controls out of view.
- Updated `Documentation/Merchant.md` with the service-tray layout and interaction model.
- Source-level verification only; no browser or in-game visual test was run.


### Service Panel implementation dossier

- Added `Documentation/ServicePanel.md` describing the header service tray, shared accordion-style display pane, five service buttons, open/close behavior, and the relationship to the retained sidebar.
- Documented the current Inventory, Merchant / Old Hag, Session Status, and Equipment contents and command/data boundaries; recorded Options as a presentation-only placeholder.
- Documented the viewport-positioned hover inspector and the pane's independent scroll region.
- Source-level documentation only; no interface implementation changes or browser/gameplay tests were performed.


### Service Panel navigation and command context correction

- Routed Equipment's **OPEN INVENTORY** control to the header Inventory service, opening the shared Service Panel pane instead of selecting the legacy sidebar BAG panel.
- Corrected emitted interface command metadata to identify the currently active service or sidebar panel, rather than always reporting the previously selected sidebar panel.
- Incremented the Interface authority version to 1.11.1.
- Updated `Documentation/ServicePanel.md` to describe the corrected Equipment-to-Inventory route.
- Source-level verification only; no browser or gameplay test was run.

### Status service and cursor-following item tooltips

- Added Status to the header Service Panel tray. Status displays the existing Player / Dog status, active conditions, and equipment summary.
- Added a bottom-left icon control within Status that expands or collapses Session Status in place as a nested sub-menu; it does not open a separate service window. Legacy programmatic SESSION selection opens Status with the sub-menu expanded.
- Changed item tooltips to appear beside the pointer cursor, follow pointer movement, and flip sides near viewport edges.
- Kept the Service Panel's existing bounded frame and content scrolling. Only item tooltips escape clipping: the active cursor-following tooltip is temporarily moved to the interface root and displayed above the panel as an overlay.
- Incremented Interface authority version to 1.12.0.
- Updated `Documentation/ServicePanel.md`.
- Source-level verification only; no browser or in-game visual test was run.


### 12 Chambers loading-rule correction

- Corrected the Sharpshooter cylinder: a qualifying event loads one round of its glyph into a randomly selected vacant chamber; the glyph is not assigned to a fixed chamber number.
- Repeated qualifying events may load additional rounds of the same glyph into other vacant chambers. Occupied chambers are never overwritten, and loading stops when all six chambers are full.
- Kept the six defined event triggers and their corresponding effects unchanged.
- Updated the Gambler dossier, Combat and Combat Flow references, and Skill Ledger metadata to match the corrected random-vacant-chamber rule.
- Corrected the prior documentation claim that six outcomes remained undefined; all six outcomes are defined.


### Hierophant MP overflow update

- Updated Hierophant to restore current MP by an amount equal to the Player's current HP, without consuming HP.
- If restored MP exceeds the existing maximum MP, maximum MP increases by the overflow amount; the restored MP is not capped or discarded.
- Synchronized current MP and maximum MP in both Player state and the active combat participant.
- Preserved Hierophant's immediate additional Player action.
- Updated the Skill Ledger and Gambler, Combat, and Combat Flow dossiers.

### Combat HUD interaction placement

- Moved **Inspect** out of the turn-context command menu and placed it persistently above the Player party slot, so world inspection remains available regardless of the active combat turn.
- Repositioned the Event Log directly beneath the minimap's default starting position on desktop and mobile layouts.
- Incremented `INTERFACE_AUTHORITY.js` to version 1.19.0 and updated the Player HUD contract.
- Source-level verification only; no browser or in-game visual test was run.

### Hunter Hound two-form discipline
- Implemented Hound as a player-commanded Companion turn, including the 0-HP human-form turn exception.
- Added wolf and human silhouette gauges to the party HUD; the red fill tracks Hound's HP.
- Hound enters human form at 0 HP. Human form permits only Guard and Eat; Revert appears on Hound's turn once the HP gauge reaches 50%.
- Reworked Eat to a 65% chance to deal 1 damage to any living enemy and leech up to 3 HP / 1 MP without consuming the target.
- Reverting at a full human-form gauge grants +2 damage and +1 HP regeneration for 2 Hound turns.
- Updated Gameplay State validation, Turn Authority, Hound skill registration and Skill Ledger, Hunter, master Player, and Yoma dossiers, Combat and CombatFlow documentation.
- Updated `INTERFACE_AUTHORITY.js` to version 1.20.0.
- Source-level verification only; no browser or in-game visual test was run.
- Authority versions advanced for this pass: CORE_ENTRY 1.8.4, TURN_AUTHORITY 1.3.1, GAME_STATE_AUTHORITY 1.3.2, SKILL_LEDGER 1.0.1, COMBAT_ACTORS 1.2.1, and INTERFACE_AUTHORITY 1.20.0.

### Main menu interface version

- Added the current Interface Authority version to the main menu, positioned unobtrusively at the lower-right edge.
- Kept the existing in-game header version display unchanged.
- Incremented Interface Authority to 1.24.3.
- Source-level verification only; no browser or in-game visual test was run.


### Dog BARGAIN companion-slot visibility

- Added an immediate **BARGAIN** control over Dog's Companion slot when his current HP reaches 0 or below.
- The control overlays the dimmed Dog status without inheriting its reduced opacity; Dog's name and HP / MP / GP remain visible beneath it.
- The control routes through the existing `Dog.bargain` command. Revival requirements and effects are unchanged.
- Incremented `INTERFACE_AUTHORITY.js` to version 1.24.7.
- Updated the Player dossier to specify the slot-overlay presentation.
- Source-level verification only; no browser or in-game visual test was run.


### Fuse Tarots as a Dosa-only Tarot item command

- Removed the standalone **FUSE TAROTS** action from the Mystic Arts / Occultism command wheel while preserving Fuse Tarots as a Dosa-exclusive Occultism skill.
- Added a Tarot Inventory selection flow: select one regular Tarot, then choose **FUSE WITH SELECTED** on a second regular Tarot. The item command submits both inventory indexes to Core.
- Core now validates Dosa eligibility, out-of-battle use, distinct inventory entries, regular Tarot categories, and each Tarot's stored skill before consuming both and creating one Lucky Tarot.
- Preserved the existing equal 50/50 choice between the two stored skills and the Lucky Tarot's existing Dog feed rewards. Lucky Tarots cannot be selected as fusion inputs.
- Updated the Skill Ledger and Player, Combat, and Combat Flow dossiers. Runtime versions: CORE_ENTRY 1.8.11; INTERFACE_AUTHORITY 1.24.8.
- Source-level verification only; no browser or in-game test was run.


### Runtime map discovery ledger and confirmed map preview

- CORE now scans the public GitHub MAPS folder at session startup instead of treating `catalogue.json` as the runtime allow-list.
- The session `mapLedger` records every discovered BMP map ID and whether its matching `.objects.json` sidecar exists. New maps committed to the folder are recognized automatically on the next session start; sidecars remain optional for BMP-only maps.
- The existing `mapCatalogue` runtime asset name remains as a compatibility alias to the discovered ledger.
- Rebuilt Map Select as a two-column layout: available map IDs in a sidebar and a large preview of the currently highlighted map.
- Changing the highlighted map clears confirmation. A dedicated checkbox confirms the previewed map; Start Game remains disabled until that exact map is confirmed and launches with its ID.
- Preserved the selected character display and existing Start Game, Change Character, and Return to Main Menu flow.
- Updated the MAPS README and Dungeon Builder changelog to document automatic discovery, optional sidecars, and explicit map confirmation.
- Runtime versions: CORE_ENTRY 1.8.15; INTERFACE_AUTHORITY 1.25.5.
- Source-level verification only; no browser, hosted GitHub API/CORS, map-preview, or in-game test was run.

## 2026-12-23

### Dungeon Map Designer — docked desktop workspace

- Redesigned the standalone Dungeon Map Designer around a professional graphics/CAD-style workspace: compact application/action bar, persistent left Toolbox, central fitted map viewport, and right Properties dock.
- Moved editing actions into the top bar and grouped dimensions plus local BMP/JSON import into the Properties dock. Terrain, edge, room-marker, and object palettes remain visible beside the canvas.
- Removed routine page/canvas scrolling on desktop. The map now scales to fit the available viewport while retaining pixelated rendering and accurate pointer-to-cell mapping.
- Preserved the existing map data model, BMP and sidecar formats, painting/placement logic, validation, undo, and paired export.
- Updated the Dungeon Builder changelog and MAPS README with the new layout and operating locations.
- Source-level verification completed: embedded script parses, required control IDs are present and unique, and the canvas is constrained to the workspace viewport. Browser visual/interaction testing was not performed.

### Dungeon Map Designer — canvas navigation and collapsible docks

- Added mouse-wheel zoom centered on the pointer, toolbar zoom controls, 100% view, and Fit View.
- Added middle-mouse and Space + left-mouse panning, including when starting from empty viewport space. The pan modifier prevents painting during navigation.
- Added independent TOOLS and PROPERTIES dock collapse/restore controls, allowing the central map workspace to expand.
- Kept map painting, edge snapping, room-marker placement, object placement, and the BMP/JSON data contract unchanged. Pointer-to-map coordinates account for canvas zoom and pan.
- Fit View is applied at startup, viewport resize, dock changes, local map import, dimension changes, and undo across different map dimensions.
- Updated the Dungeon Builder changelog and MAPS README with the navigation and dock controls.
- Source-level verification completed; browser gesture and visual testing was not performed.


### Authored dungeon Player start-position handoff

- Replaced the Dungeon Builder parser's hidden, non-enumerable `startPosition` property on the placements array with an explicit parsed object containing `placements` and `startPosition`.
- Updated CORE and Geometry Authority map loading to transfer authored start coordinates and cardinal facing as explicit map data; CORE startup diagnostics now report the parsed Player start position.
- Preserved the sidecar schema and direction convention (0 North, 1 East, 2 South, 3 West), along with World Instance startup and fresh-session reset behavior.
- Updated Geometry Authority to version 1.4.1 and synchronized the Dungeon Builder changelog and MAPS README.
- Source-level verification only; no browser or in-game test was run.


### Dungeon Map Designer — Boss and Stalker skull markers

- Replaced Boss Marker and Stalker Spawn Marker color swatches with skull glyphs in the Toolbox and on the map canvas.
- Retained red Boss and violet Stalker distinction, existing marker data, sidecar format, and runtime spawn behavior.
- Source-level verification only; no browser visual test was run.



### Dungeon Builder — floor manifest and transition data functions

- Added the `.dungeon` plain-text manifest contract with explicit floor count and ordered per-floor BMP/sidecar references.
- Added the `.mapdata` plain-text sidecar contract for existing placements and Player start position plus identified Area Transition, UP Stairs, and DN Stairs records.
- Preserved legacy BMP + optional `.objects.json` maps; manifests may reference legacy sidecars or `.mapdata` per floor, supporting single-floor and multi-floor authoring without mandatory conversion.
- Added validation for unique transition IDs, transition kinds, map bounds, area-line endpoints, cardinal facing, and optional destination references.
- Added ordered-floor stair pairing rules using top-to-bottom floor indices: UP creates DN below; DN creates UP above. Invalid top/bottom placements are rejected.
- This pass is limited to map data parsing and validation. It does not implement Designer floor-layer controls, transition registry UI, runtime map switching, Player instancing, or session logic.
- Updated the Dungeon Builder changelog and MAPS README. Source-level checks only; no browser or in-game tests were run.


### Dungeon Map Designer — floor layers, transition authoring, and sidecar integration

- Added 1–32 independent floor layers with floor selection, per-floor terrain/edge/object/start-position data, multi-file .dungeon manifest import, and per-floor export.
- Added blue Area Transition line placement using two selected endpoints, cross-floor transition registry selection, destination map/floor/transition assignment, and one-way or reciprocal-link authoring.
- Added UP/DN stair tools with blue/green reversed step and indicator geometry. Stair placement creates the adjacent-floor counterpart; repositioning and deletion maintain the generated pair.
- Export now includes each floor's BMP, legacy .objects.json, plain-text .mapdata, and both mapdata and legacy-JSON dungeon manifests.
- Extended .objects.json backward-compatibly with an optional transitions array. Dungeon Builder validates these records and includes parsed transition metadata in map plans.
- CORE and Geometry now load .mapdata preferentially, fall back to .objects.json, and expose transition metadata in the map asset. No Player instancing, runtime floor/map replacement, or session lifecycle changes were made.
- Updated Dungeon Builder changelog and MAPS README. Designer, Builder, manifest, and sidecar parser syntax/round-trip tests passed; no browser visual or in-game tests were run.
- Added optional generatedFrom references to transition sidecars so automatic stair counterparts remain paired through mapdata and legacy JSON export/import.

- CORE's map ledger now discovers and records .dungeon manifest IDs while retaining the existing BMP map-selection contract; multi-floor runtime loading remains deferred with session/world replacement.


### Player camera handoff foundation

- Kept the existing first-person camera as the Player's spatial representation; no separate Player scene object was introduced.
- World Instance now accepts an optional validated Player position when constructed, allowing a future replacement world to receive the existing position or a transition destination.
- Added a validated position setter for integer map coordinates and cardinal facing. Destinations must be unoccupied walkable floor cells.
- Exposed the map's authored transition records through the World Instance API and added a transition count to map diagnostics.
- Updated the Player dossier and MAPS README to distinguish this handoff foundation from the still-unimplemented coordinated world replacement and active travel.
- Source-level checks only; no browser or in-game test was run.


### World Authority replacement lifecycle

- World Authority now retains the active canvas, decoded map asset, and door-key callback needed to construct a replacement World Instance.
- Added `getMapData()` and `replaceWorld(mapData, playerPosition)`. Replacement carries the camera-based Player's current position by default or accepts a validated destination position, preserves the movement lock, and attempts to reconstruct the previous map/position if destination construction fails.
- Added the World Instance position/transition methods to World Authority's required interface and exposed the replacement operation through its authority API. World Authority version: 1.8.0.
- This operation is not yet called by CORE. Spatial, Geometry, Rendering, and map-content rebinding must be completed before it is safe to invoke during play.
- Updated Player and MAPS documentation. Source-level checks only; no browser or in-game test was run.


### Spatial world rebinding

- Added `SPATIAL_AUTHORITY.rebindWorld(world)` for use after World Authority replaces its World Instance.
- The operation validates the new World Instance, constructs a matching Grid, Collision, and Movement chain, and only then shuts down and replaces the previous Spatial systems. If construction fails, the current Spatial systems remain intact.
- Spatial Authority version advanced to 1.1.0. Existing movement and collision contracts are unchanged; no second Player position or floor map was introduced.
- Updated Player and MAPS documentation. Source-level checks only; no browser or in-game test was run.


### Geometry world rebinding

- Added `GEOMETRY_AUTHORITY.rebindWorld(world)` for an already-started Geometry Authority.
- The operation prepares a new Architecture instance and Material Authority against the replacement world's scene before releasing the previous Geometry resources. The Dungeon Builder is retained because its parsing/planning functions are not bound to a particular world scene.
- Geometry Authority version advanced to 1.5.0. The new method is exposed through both the authority object and named module exports.
- Updated Player and MAPS documentation. Rendering rebinding and CORE orchestration remain outstanding. Source-level checks only; no browser or in-game test was run.


### Rendering world rebinding

- Added `RENDERING_AUTHORITY.rebindWorld()` for an already-started Rendering Authority.
- The method reads the current Geometry systems, validates the replacement world's scene/camera/renderer and Material Authority, then refreshes Rendering's references and resets the material-application report to pending.
- Rendering Authority version advanced to 1.2.0. Rendering continues to borrow ownership from World and Geometry; it does not dispose or construct those resources.
- Updated Player and MAPS documentation. CORE orchestration and map-content rebinding remain outstanding. Source-level checks only; no browser or in-game test was run.


### Yōma instance world-root rebinding

- Added `YOMA_INSTANCE_AUTHORITY.rebindWorldRoot(worldRoot)` for map/world replacement.
- The method validates the replacement root, removes all currently tracked Yōma instances from their parents, and updates the authority's root reference. Yōma Generator's shared model templates remain untouched.
- Yōma Instance Authority version advanced to 1.1.0. Updated the Yōma and Player dossiers and MAPS README. CORE map-content reconstruction is still outstanding; source-level checks only, no browser or in-game test was run.


### Runtime dungeon manifest loading

- Added `GEOMETRY_AUTHORITY.loadDungeon(dungeonId)` to parse a `.dungeon` manifest and load all referenced floor maps in top-to-bottom order.
- Manifest-declared sidecar formats are honored per floor (`.mapdata` or legacy `.objects.json`); standalone `loadMap` retains automatic sidecar preference.
- Loaded floor records carry `dungeonId`, `floorIndex`, and `floorCount`, preserving existing terrain, placements, authored starts, and transition metadata.
- Geometry Authority version advanced to 1.6.0. Updated the Dungeon Builder changelog, MAPS README, and Player dossier. CORE has not yet been wired to this loader; no active runtime transitions are claimed. Source-level checks only; no browser or in-game test was run.


### World Authority Player-step callback

- Added `WORLD_AUTHORITY.setStepHandler(handler)` and invoked the registered handler after successful movement/session-step recording but before random encounter and manifestation checks.
- A handler returning `true` claims the step and suppresses ordinary encounter checks for that movement. Handler errors are logged and do not interrupt the movement pipeline.
- World Authority version advanced to 1.9.0. At this intermediate stage CORE had not yet registered the transition handler; the subsequent runtime transition integration below connects it.
- Updated Player and MAPS documentation. Source-level checks only; no browser or in-game test was run.


### Runtime dungeon transitions and camera-preserving world replacement

- Kept the existing first-person camera as the Player's spatial representation. No separate Player scene object, page reload, or session reset was introduced.
- World Instance accepts and validates destination position handoffs, exposes authored transition records, and can reposition the camera on a valid destination tile. World Authority replaces the active World Instance while retaining the current map/position for rollback; a different destination without an explicit arrival uses its authored start or normal fallback.
- Spatial Authority rebuilds Grid, Collision, and Movement against the replacement world. Geometry Authority rebuilds Architecture and Material Authority while retaining Dungeon Builder. Rendering refreshes its scene/camera/renderer/material references and reapplies destination materials. Yōma Instance Authority clears old instances and rebinds to the new World root.
- Geometry Authority 1.6.0 loads .dungeon manifests and every referenced floor in order, honoring each floor's declared .mapdata or .objects.json sidecar format. It validates adjacent-floor stair pairs and synthesizes a missing generated counterpart where appropriate.
- CORE_ENTRY 1.9.0 extracts reusable map-content activation, resolves UP/DN generated stair pairs and assigned Area Transition destinations, locks movement during handoff, rebuilds map-authored Yōma/inspect targets and key-drop routing, and reapplies world materials. Unassigned Area Transition lines remain inert. Transition movement does not also roll a random encounter.
- Gameplay State, Player identity/condition/inventory/progression, and session encounter counters are not reset during world replacement. Failed destination construction/rebinding triggers an attempt to restore the previous map and Player position.
- World Instance now renders lightweight stair-step markers and Area Transition floor lines from the authored records; these are functional indicators, not final art assets.
- Map-local Yōma, manifestation progress, and room key-drop assignments are not persisted across visits; authored content is recreated on re-entry.
- Updated Player and Yōma dossiers, MAPS README, and Dungeon Builder changelog. Source checks: JavaScript syntax parsing for CORE, World Authority, World Instance, Spatial, Geometry, Rendering, and Yōma Instance; transition matching checks for stair facing and Area Transition line/facing; manifest parser checks for ordered floors and declared sidecar formats. No browser visual or in-game tests were run.


- Updated Dungeon Map Designer transition-facing controls: Area Transitions can author their trigger facing, and generated stair pairs remain synchronized when facing is edited.
- World Instance renders lightweight UP/DN stair-step and Area Transition line indicators; the Player remains camera-based and the markers do not block movement.
- A transition arrival does not replace the map's authored reset position; session reset returns to the destination map's authored Player start.


### Final verification pass

- JavaScript syntax parsing passed for CORE_ENTRY, WORLD_AUTHORITY, WORLD_INSTANCE, SPATIAL_AUTHORITY, GEOMETRY_AUTHORITY, RENDERING_AUTHORITY, and YOMA_INSTANCE_AUTHORITY; the Dungeon Map Designer's embedded script also parsed.
- Mocked runtime checks passed for dungeon manifest ordering and sidecar selection, mapdata generatedFrom parsing, automatic stair counterpart generation, stair and Area Transition activation/destination resolution, CORE replacement/rollback, World Authority replacement/rollback/fatal restoration, and World Instance transition marker construction.
- No browser rendering, device, or in-game tests were run. The implementation is committed to main but still requires browser/gameplay validation.


### Dungeon Map Designer — two-point transitions and object selection

- Area Transition authoring now explicitly guides the user through Location 1 (start tile) followed by Location 2 (destination tile). Both endpoints are stored together and shown with numbered markers.
- Added a Select Objects tool that manipulates placements and room markers without selecting floor tiles: click to select, drag to move, right-click to delete, and double-click to rotate directional torches/pillars clockwise by 90 degrees.
- Room marker/key movement preserves room-terrain restrictions. Undo captures object moves, rotations, and deletions.
- Updated the MAPS README and Dungeon Builder changelog. Embedded JavaScript syntax validation passed; no browser interaction/visual or in-game testing was run.

- Kept the Toolbox independently scrollable so all tool groups remain accessible when the added selection controls exceed the viewport height.

### Player Room placement as startup fallback

- Corrected World Instance startup fallback to use the authored beige Player Room terrain placement, selecting the available tile nearest the center of that room's footprint rather than the center of the overall map.
- An explicit authored Player Position remains the first priority. The existing fixed coordinate and nearest-walkable fallback remain available only when no Player Room terrain exists.
- No Player Room object is spawned or instantiated; the existing map placement is only used to resolve the Player's starting tile.
- Updated the Player and MAPS documentation. World Instance version: 1.6.2.
- Source-level verification only; no browser or in-game test was run.

### Dungeon Map Designer — responsive layout without horizontal scrolling

- Reworked the Properties strip into a responsive grid so document, floor, and transition controls wrap within the available workspace width.
- Reworked Import Map / Export Map footer groups to wrap labels and controls rather than extending the workspace horizontally.
- Narrow layouts use vertical page scrolling only; the map viewport remains constrained and the Toolbox keeps its independent vertical scroll.
- Updated the MAPS README and Dungeon Builder changelog. Map data and import/export behavior are unchanged.
- Source-level CSS and markup checks only; no browser visual or interaction test was run.

## 2026-12-23 — Civilopedia-style Main Menu Help reference

- Rebuilt Main Menu → Help as a browsable reference library inspired by the Civilization VI Civilopedia's information architecture: major category tabs, a topic index for the selected category, and a dedicated article pane.
- Added six subject categories: Getting Started, Player, Combat, Companions, Exploration, and Items & Equipment, with focused articles covering Character Select, shared Player abilities, stats and level progression, class/discipline distinctions, turn order and action types, Inspect/Guard, defeat/retry, party Companions, Dog, Hunter's Hound, summoned Charm Yōma, movement and encounters, world transitions, Talk encounters, Spellbooks, Charms, Tarots, Inventory, and Equipment.
- Kept the content grounded in current runtime rules and existing gameplay dossiers; Help is explanatory and does not become gameplay authority.
- Added responsive category/index/article layout, article text escaping, and category/topic navigation. Interface Authority version: 1.25.17.
- Updated the Interface, CORE, Player, Combat, Gameplay State, and World dossiers to document the Help structure and authority boundaries.
- JavaScript syntax validation passed after removing module-only import/export syntax for the parser check. No browser visual/interaction test or in-game test was performed; no deployment was performed.

### Main Menu Help — expanded three-pane reference layout

- Corrected Help's menu-panel sizing: it now uses a dedicated full-width, centered panel instead of inheriting the 430px default Main Menu width.
- Kept major category tabs in a horizontal strip across the top, with horizontal scrolling when the tab row exceeds the available width.
- Kept category entries in a vertically scrollable left sidebar and the selected subject article in the main pane; the sidebar and article scroll independently.
- Preserved the two-column sidebar/article structure on narrow screens using compact sizing rather than collapsing the entries into the article column.
- Explicitly enabled pointer interaction on the Help panel, content region, navigation, and return control. Existing category/topic click handlers and article content are unchanged.
- Interface Authority version: 1.25.18. Updated the Interface Authority dossier.
- Source-level syntax and layout/navigation selector checks only; no browser visual/interaction or in-game test was performed.

- Updated the Charm Yōma dossier to reflect the current Mercenary Combat Stim pair (Adrenaline/Sedative) and marked retired Panacea/Ironhide as legacy registry residue. Updated CORE's Bullet Arts presentation boundary to include the Discipline tab as well as combat-turn presentation.
- Recorded the unresolved Dissonance target-scope conflict between the Skill Ledger, Yōma dossier, and Charm Yōma dossier without inventing a resolution.

- Corrected Dog, Combat, and Combat Flow dossiers to the approved Brace design (0 MP, 2-turn cooldown, 1-turn active stance; fatal damage during the active turn triggers Hibernate at 1 HP). Corrected Cursed Pot's design payment to 100 Gold per combat-turn resolution. Runtime still implements the superseded values; these are explicitly recorded as discrepancies, not presented as completed gameplay changes.
- Expanded the combat discrepancy register with the Dosa-specific executor dependency in the shared Player Action Pipeline and the remaining Mercenary registry/handler drift.

- Completed the cross-dossier correction for Brace in Player.md and CombatFlow.md and updated the Player Spellbook summary for Quickstep. Dissonance scope is now aligned between the Yōma and Charm Yōma dossiers with the current CORE Companion-turn predicate; it is no longer listed as an unresolved documentation conflict.

- Refined Spellbook dossiers and the Player spell reference against Skill Ledger data: Quickstep, Instigate, Shadewalk, Falcon, Samsara, and Subjugation have recorded effects or partial parameters despite lacking an executable Player Spell route or complete rules. Inspire remains effect-undefined. The dossiers now distinguish recorded effect data from runtime availability.

- Updated the Mercenary class and Player presentation contracts to state that the rifle and four cartridge receptacles appear in the Bullet Arts Discipline tab as well as the combat menu.

- Removed remaining stale Brace statements from the Player, Dog, Combat, and Combat Flow dossiers. All now distinguish the approved 0-MP/1-turn/hibernate-at-1-HP design from the still-unmodified runtime's 1-MP/2-turn/40%-roll behavior.

- Updated Interface, Dog, Combat Flow, and Player presentation text to consistently distinguish ordinary Hibernate entry at 0 HP from the approved Brace-triggered Hibernate at 1 HP. Clarified that Adrenaline activates on the Mercenary rather than targeting a friendly Companion.

- Updated the Interface dossier's top-level Mercenary presentation description and Dog recovery controls to match the separate Bullet Arts Discipline tab and approved Brace design.

- Added the remaining Player architecture discrepancy: Dosa's Occultism/Purification groups remain separate in the combat catalogues but are combined by an Dosa-specific interface branch into one Mystic Arts tab. The displayed Dosa design is retained; catalogue normalization remains an open source-structure issue.


## 2026-12-25 — Conceal Gambler 12 Chambers validator glyph
- The ready bullet in the upper-right Gambler cylinder now displays only a **?** glyph. The actual randomly prepared validator remains private to CORE and is not exposed through visible text, title, or accessibility labels.
- Clicking the question-mark bullet still invokes the same prepared validator and existing 12 Chambers resolution; the Sharpshooter landing reveals the outcome.
- Interface Authority advanced to 1.26.45; updated Interface and Gambler dossiers.


### 2026-12-25 — Reveal Gambler pick after 12 Chambers spin
- CORE now retains the consumed Gambler validator glyph and chamber index alongside the Sharpshooter landing record, exposing the exact prepared pick to the Interface without changing selection or resolution.
- The Gambler cylinder keeps its loaded bullet marked **?** during the Sharpshooter's three-revolution animation. On the Sharpshooter cylinder's animation completion, the Gambler bullet reveals the actual validator glyph and updates its accessible label and result status.
- Re-renders during an unfinished spin preserve the pending reveal state; the glyph is not shown before the matching spin completes.
- CORE_ENTRY advanced to 1.9.62; Interface Authority advanced to 1.26.46. Updated CORE, Interface, and Gambler dossiers.
- Source-level checks only; no browser visual or in-game animation test was performed.


### 2026-12-25 — Smooth 12 Chambers cylinder rotation
- Reworked the Sharpshooter cylinder as a rotating chamber face inside a fixed frame, with a stationary central axle pin layered above it.
- Replaced the short single-ease spin with a 2.8-second three-revolution profile: sustained rotation followed by progressive deceleration and precise final alignment to the authoritative landing chamber.
- Preserved the existing animation-completion event as the Gambler validator reveal gate; reduced-motion preferences shorten the animation without removing completion behavior.
- Interface Authority advanced to 1.26.47; updated Interface and Gambler dossiers.
- JavaScript syntax/source checks only; no browser visual or in-game animation test was performed.


### 2026-12-25 — 12 Chambers dice-pip round glyphs
- Replaced text-name round marks in both cylinders with dice-style pip faces: Devil 3, Empress 4, Tower 5, Judgement 2, Hierophant 6, Fool 0 (blank).
- The concealed Gambler validator remains a question mark until the Sharpshooter spin finishes, then reveals the corresponding pip face. Round identity, random loading, matching, and effects are unchanged.
- Updated Interface, Gambler, and root Glossary references. Interface Authority advanced to 1.26.48.
- JavaScript syntax/source checks only; no browser visual or in-game test was performed.


## 2026-12-25 — Dosa and Dog runtime identity migration
- Standardized the Player class identity as `dosa` across class registration, Player action validation/resolution, class combat authority and skill executor, Skill Pool classification, Skill Ledger ownership, Gameplay State, CORE, and Interface.
- Standardized the Companion identity as `dog` across actor registration, battle participants, turn phases, Gameplay State keys/APIs, Dog combat authority, Skill Execution, CORE orchestration, and Interface routing.
- Renamed canonical source and dossier paths to `Player/Classes/DOSA/DOSA_COMBAT_AUTHORITY.js`, `DOSA_SKILL_EXECUTOR.js`, `DOG_COMBAT_AUTHORITY.js`, `PLAYER_CLASS-DOSA.md`, and `Companions/Dog.md`; updated imports and glossary linkbacks.
- Preserved existing ability IDs, action mechanics, costs, effects, progression, and Companion behavior. This change is naming and identity migration only.
- Advanced CORE_ENTRY to 1.9.64, Interface Authority to 1.26.49, Gameplay State to 1.5.8, and the affected combat authorities/modules. Static syntax checks passed; runtime browser and in-game testing were not performed.


## 2026-12-25 — Legacy Dosa launch URL compatibility
- CORE_ENTRY now accepts the former `?class=onmyoji` launch parameter as a backward-compatible alias and normalizes it to canonical `dosa` before class validation, Player state initialization, and Dog presence setup.
- Invalid class errors continue to report the original requested URL value.
- New launch links should use `?class=dosa`; existing map and class launch URLs using `onmyoji` continue to work.
- CORE_ENTRY version: **1.9.65**.


## 2026-12-25 — Dosa Lantern and Mirror Action Commands
- Replaced Dosa's generic class actions Burn and Shield with class-sourced Lantern and Mirror commands across Combat Actors, Dosa Combat Authority, Dosa Skill Executor, CORE, and the Interface combat menu.
- Lantern initializes at 3 charges per battle, deals 1 immediate damage, and applies a 3-turn Burn. Each tick dynamically adds 1 damage per point of Dog's missing MAX HP; MIGHT scaling applies to immediate and periodic damage.
- Mirror initializes at 2 charges per battle and arms the next incoming enemy hit against Dosa or Dog. The hit is split in half, with the other half reflected instantly. Dog's successful enemy hits advance reflection strength x1 → x3 → x6; the sequence resets after x6 resolves or charges are exhausted.
- Charge state is encounter-local and shown in the Player Action menu. Exhausted commands are disabled. Mirror is consumed by the next incoming hit only, not the entire enemy turn.
- CORE_ENTRY advanced to 1.9.66; Combat Actors to 1.4.2; Dosa Combat Authority and Skill Executor to 1.0.2; Interface Authority to 1.26.50.
- Static JavaScript syntax checks passed for all five changed runtime modules; nine targeted source assertions passed. No live battle simulation or browser UI test was performed.


## 2026-12-25 — Register Dosa Action Commands in canonical skill systems
- Resolved the runtime `unknown_skill` validation for Lantern and Mirror. Added both IDs to SKILL_POOL, replaced the retired Burn/Shield ledger entries with Lantern/Mirror rules, and updated the Dosa class hierarchy and Combat Actors' inherent skill access.
- Combat Authority now resolves Lantern and Mirror through its existing canonical registry and actor-access path. No bypass or special-case validation was added.
- SKILL_POOL advanced to 1.3.9; SKILL_LEDGER to 1.0.17; Combat Actors to 1.4.3.
- Static syntax checks passed for all three changed modules; seven targeted registration/access assertions passed.

## 2026-12-26 — Soul Etcher Character Select Action Commands
- Corrected the Soul Etcher Character Select catalogue: Crystalize and Substitute remain under **CLASS ABILITIES**, while Shoot, Absorb, and Point now appear under a separate **PLAYER COMBAT ACTIONS** heading, matching the Soul Etcher dossier.
- Kept the existing in-combat command menu and runtime action classification unchanged; this closes the Character Select presentation omission without conflating class abilities and combat actions.
- Interface Authority advanced to 1.26.73; updated the Interface dossier.
- Source-level verification only; no browser visual or live in-game test was performed.


## 2026-12-26 — Clarify Soul Etcher Crystal generation
- Clarified the Homunculus Arts Crystal rule across the Soul Etcher dossier, shared Player reference, Interface reference, and root Glossary: each successful Player Shoot or automated Perfect Clone Shoot hit has a Low Chance to generate one Crystal stack while Crystallize is inactive; while Crystallize is active, each successful hit guarantees one stack.
- Confirmed Crystallize remains an active 2-MP Discipline cast, not a passive. Its two-Player-turn window upgrades Crystal generation to guaranteed application; existing enemy Crystal stacks persist after the window closes.
- At the time of this documentation clarification, CORE still used unconditional facet growth outside the active window; that implementation gap is corrected in the subsequent same-day runtime update below.


## 2026-12-26 — Implement Soul Etcher Crystal generation chance
- Updated CORE_ENTRY to roll the canonical Low Chance (20%) for each successful Soul Etcher Player Shoot and automated Perfect Clone Shoot while Crystallize is inactive. During Crystallize's active window, each successful hit generates one Crystal stack without a chance roll.
- A successful generation fills one available crystal facet (up to three) and adds one Crystal stack to the struck living enemy (up to three). A Shoot that deals no damage does not trigger Crystal generation. The same helper serves Player and Perfect Clone Shoot.
- Updated Skill Ledger's Crystallize effect metadata to record the inactive 20% chance, active guaranteed generation, per-successful-hit roll scope, and facet generation.
- Updated Soul Etcher and shared Player dossiers, Interface reference, and Glossary to match the implemented behavior. CORE_ENTRY is now 1.9.99; Skill Ledger is 1.0.34.
- Static source inspection only; no browser or in-game combat test has been performed.

## 2026-12-26 — Remove Soul Etcher Discipline placeholder descriptions
- Character Select no longer displays the introductory description paragraphs for Soul Etcher's Homunculus Arts and Body Horror disciplines. Discipline names and their ability descriptions remain intact; other classes are unchanged.
- Interface Authority advanced to 1.26.79; updated the Interface dossier. Presentation-only source change; no browser visual test was performed.


## 2026-12-26 — Remove Soul Etcher in-game Discipline paragraphs
- Removed the explanatory paragraph blocks from both in-game Soul Etcher Discipline tabs. Homunculus Arts retains its live crystal display and both control buttons; Body Horror retains its live Heart and clone-growth slots.
- No gameplay behavior, controls, or other classes were changed. Interface Authority advanced to 1.26.80; updated the Interface dossier.
- Static source verification only; no live in-game visual test was performed.


## 2026-12-26 — Restructure Soul Etcher Body Horror tab
- Enlarged and centered the Heart glyph; overlaid Player health as a normalized two-decimal value (1.00 = 100%) without an HP label.
- Moved the two clone slots beneath the Heart and added branching wire connectors from the Heart to each slot. Existing interaction, feedback markers, clone details, and live occupancy remain intact.
- Interface Authority advanced to 1.26.81; updated the Interface dossier. Static source verification only; no live in-game visual test was performed.


## 2026-12-26 — Make Soul Etcher Heart SVG responsive and larger
- Enlarged the rendered Heart SVG to fill a responsive 360 px maximum-width, 6:7 aspect-ratio container. The container now flexes to the available panel width instead of imposing a fixed 284 px square, and the SVG scales with it.
- Kept the separate HP text and + / − indicators, Heart interaction, and clone-slot wiring unchanged.
- Interface Authority advanced to 1.26.84. Source-level verification only; no live in-game visual test was performed.


## 2026-12-26 — Replace Soul Etcher Heart SVG with anatomical image
- Removed the hand-drawn Heart SVG and replaced it with a high-resolution 1,207 × 1,694 NIH BioArt anatomical heart PNG (NIAID / Ryan Kissinger; public domain in the United States), hosted by Wikimedia Commons.
- The image renders at its natural portrait aspect ratio, up to 360 px wide; the interaction container follows the image's intrinsic height instead of using a fixed square/aspect-ratio box.
- Player health remains a separate HTML text element over the image. The + / − feedback remains separate HTML text; clone slots and wires are unchanged.
- Interface Authority advanced to 1.26.85. Source-level verification only; no live in-game image-load or visual test was performed.


## 2026-12-26 — Soul Etcher Heart scale consistency

- Matched the Body Horror Heart image's maximum rendered width to the 230 px Homunculus Arts crystal artwork reference. Preserved the anatomical image's intrinsic portrait ratio and separate HTML health / feedback text. Updated Interface Authority dossier to 1.26.86.


## 2026-12-26 — Enlarge Soul Etcher Body Horror Heart artwork

- Increased the anatomical Heart image and its interactive area from a 230 px to a 360 px maximum width, restoring the larger Discipline-tab presentation. The image keeps its intrinsic portrait aspect ratio.
- Left the Homunculus Arts crystal artwork, health overlay / feedback, Heart action, clone slots, and every other Player class unchanged.
- Interface Authority advanced to **1.26.88**. Source-level verification only; no browser visual or in-game rendering test was performed.

## 2026-12-26 — Soul Etcher Discipline SVG construction parity
- Replaced the Body Horror anatomical Heart PNG with the inline anatomical Heart SVG.
- Matched the Heart's graphic wrapper construction to Homunculus Arts: centered flex-column wrapper, shared 5 px gap, and 230 px maximum graphic width.
- Preserved the Heart command, disabled-state styling, normalized HP overlay, Absorb/health feedback markers, and clone wiring/slots.
- Updated Interface Authority to 1.26.89 and documented the verified source behavior. No browser or in-game visual test was performed.

## 2026-12-26 — Black void elevation and gradient materials

- Decoded black BMP cells into explicit void cells and planned lower surfaces at configurable `voidDepth` (default 2 world units).
- Added continuous meshes for connected void regions and floor-to-void vertical drop faces while preserving ordinary perimeter walls at the map boundary. Void depth and edge thickness are independent of standard wall dimensions.
- Added five reusable gradient materials: Black (default), Sky (blue to white), Earth (green to dark brown), Stone (white to gray), and Blood (black to blood red). Select with the `voidMaterial` build option.
- Rendering only; collision, falling, traversal, and death behavior remain undefined. Geometry Authority 1.6.2, Dungeon Builder 1.5.5, Architecture 1.1.0.
- Source-level verification only; no live browser or in-game visual test was performed.

## 2026-12-26 — Dungeon Map Designer collapsible Toolbox

- Reorganized Terrain, Walls, Edge Markings, Room Markers, Selection, Objects, and Transitions into individually expandable/collapsible bordered sections stacked vertically in the Toolbox. Sections start expanded and maintain independent disclosure state.
- Removed the persistent wall-tool instruction paragraph; brush and subtract guidance now appears as contextual tooltips on the relevant controls. Existing tool buttons retain their contextual tooltips.
- Presentation-only change. Map authoring, wall data, and runtime behavior are unchanged. No browser visual or interaction test was performed.


## 2026-12-26 — Soul Etcher live Heart health meter

- Converted the polygonal Body Horror Heart into a background-image meter with a clipped red blood fill that tracks current Player HP relative to maximum HP.
- Replaced the normalized decimal with a white mechanical-counter readout showing current / maximum HP. The text itself is the clickable HP-transfer control; the heart artwork is not clickable.
- Removed the button frame, border, and background from the readout. Preserved the existing transfer command, disabled conditions, health/Absorb feedback, and clone-slot presentation.
- Interface Authority advanced to **1.26.91**. Source-level verification only; no browser visual or in-game rendering test was performed.


## 2026-12-26 — Correct Body Horror Heart SVG rendering

- Changed the Heart from an SVG serialized into a CSS background image to a styled inline SVG element, matching the Homunculus Arts green crystal's direct SVG rendering pattern.
- The Heart retains its polygon silhouette and facets, clipped red blood fill driven by current / maximum Player HP, white unframed clickable HP counter, feedback markers, and clone-slot wiring. SVG width is responsive up to 230 px and its intrinsic viewBox controls height.
- No gameplay action, transfer routing, clone behavior, or other class Discipline tab was changed. Interface Authority advanced to **1.26.92**.
- Source-level verification only; browser visual and in-game rendering tests remain outstanding.


## 2026-12-26 — Normalize Body Horror Heart HP readout

- Changed the Heart counter from current / maximum HP to a two-decimal normalized ratio: **1.00 = 100% HP**, **0.50 = 50% HP**, and **0.00 = 0% HP**.
- The counter and clipped red blood fill now use the same finite, clamped current-HP / maximum-HP ratio; invalid or non-positive maximum HP displays 0.00.
- Preserved the clickable transfer action, accessible actual HP values, and percentage description. Interface Authority advanced to **1.26.93**.
- Source-level verification only; no browser visual or in-game rendering test has been performed.


## 2026-12-26 — Extend Soul Etcher Heart HP readout precision

- Extended the normalized Body Horror Heart readout from two to six decimal places. The main mechanical counter displays four decimal places, followed by a smaller two-digit micro value representing the final two places (for example, 0.4625 with micro 46 represents 0.462546).
- The primary and micro values are formatted from the same clamped HP ratio that drives the red blood fill. The micro value remains inside the existing unframed clickable Heart transfer control.
- Interface Authority advanced to **1.26.94**. Source-level verification only; no browser visual or in-game rendering test was performed.


## 2026-12-27 — Revise Soul Etcher Prime / Detonate and Crystal lifetimes

- Reworked Prime to cost 2 MP without consuming the Player turn. It preserves normal Companion actions and grants all living Companions +1 damage on their next Companion turn only; a Primed Companion killed before Detonate deals 1 damage to its attacker. The bonus and death detonation are applied through both CORE and Skill Execution Authority damage paths.
- Prime remains in its primed state through the Companion phase. Detonate becomes available on the next Player turn, requires at least one Player Crystal Facet, and deals **Player Crystal Facets consumed + surviving Primed Companions** to every living enemy. Only Companions that survived their Primed turn without dying while Primed count toward the explosion; any Companion that died while Primed is excluded even if restored before Detonate. Existing 20% Companion survival and 65% survivor-to-Perfect-Clone bonding rolls are preserved.
- Separated Player Crystal Facets from enemy Crystal Stacks throughout runtime rules and presentation. Successful Player / Perfect Clone Shoot hits are the only source of Player facets. Enemy Crystal Stacks and their accumulated Stun buildup expire two turns after their latest application.
- Corrected Point's full-Crystal interaction: when targeting an enemy with three Enemy Crystal Stacks, Point clears the Player's accumulated facets and preserves the enemy's Stacks before applying its existing Companion slot-order effect.
- Updated CORE_ENTRY to 1.9.117, Skill Execution Authority to 1.2.2 (runtime authority 1.1.10), Skill Ledger to 1.0.38, and Interface Authority to 1.26.101. The live crystal counter now labels the resource as PLAYER FACETS, Character Select describes the revised Homunculus Arts rules, and primed Companions are no longer held in reserve during their turn. Updated Soul Etcher, Player, Combat, CombatFlow, Interface, Glossary, and this changelog.
- Static source and documentation checks only; no live browser or in-game combat test was performed.


## 2026-12-28 — Add canonical Gameplay session seed

- Added `Authorities/00_CORE/SESSION_SEED.js` v1.0.0 to create and persist the canonical active-session identifier.
- Runtime startup reuses the existing seed after reload; the explicit `session.resetRun` and `session.returnToMenu` fresh-session paths plant a new seed after Gameplay reset succeeds.
- Updated `Authorities/00_CORE/CORE_ENTRY.js` to version **1.9.148** and connect the packet at startup and both reset paths.
- The seed packet fails visibly if secure randomness or persistent local storage is unavailable rather than silently producing a non-stable ID.
- Extended the browser integration test and workflow path filters to verify reload stability and fresh-session seed replacement.
- Identity establishment only: no blob adapter startup wiring or live state persistence was added.


## 2026-12-28 — Connect Gameplay blob capture to canonical session identity

- Updated `Authorities/00_CORE/CORE_ENTRY.js` to version **1.9.149**.
- After runtime startup, connect `createGameplayBlobRuntime()` to Gameplay Authority using the canonical session seed and capture the initial baseline plus subsequent committed Gameplay snapshots.
- On both explicit fresh-session reset paths, close the previous adapter, reset Gameplay, plant a new seed, and connect a new session-scoped adapter.
- Persistence initialization/capture errors remain isolated from gameplay startup and actions.
- Browser verification now covers canonical-seed adapter creation and static `CORE_ENTRY.js` lifecycle wiring for startup and both reset paths.
- No automatic reload restoration, World/Hostile/Battle persistence, or retention pruning was added.


## 2026-12-28 — Implement Hostile persistence category

- Added `HOSTILE_STATE_BLOB_RECEPTACLE.js` **0.1.0** and `HOSTILE_BLOB_COMMIT_ADAPTER.js`. Hostile is a persistence category spanning existing owners, not a new Authority.
- Added immutable canonical Hostile blobs, SHA-256 integrity verification, content deduplication, separate event identities, durable session-scoped event sequencing, parent-blob linkage, IndexedDB storage, and deterministic memory storage.
- Added owner-mediated snapshot validation/restoration to Yōma Encounter Authority **1.4.2** and Yōma Manifestation Authority **1.3.1**.
- Updated CORE_ENTRY to **1.9.154**. Hostile capture uses the canonical session seed and observes Yōma Encounter and Yōma Manifestation commits; the composite payload includes CORE stalker markers and map identity. Fresh-session capture is reconnected after reset state is established.
- Split map-bound manifestation/stalker persistence into a separate Hostile ledger, leaving World map persistence with World and Talker state.
- Added Node and real-browser IndexedDB diagnostics and extended the existing workflow to run both Gameplay and Hostile suites.
- Added explicit capture hooks for CORE-owned stalker progression at successful exploration-step processing, safe-room transitions, marker registration, mimic activation, and map persistence boundaries. Hostile owner snapshots are captured synchronously at each commit boundary so queued writes do not collapse intermediate committed states.
- Added owner-authority validation/restore tests, manifestation allocator continuity checks, adapter commit-boundary/no-op tests, corrupted-blob and failed-write diagnostics, and real-browser IndexedDB diagnostics. No Battle persistence, Logs applet/UI, automatic reload restore, pruning, or measured GC/frame-time benchmark is claimed.


## 2026-12-28 — Update Persistence Model dossier ownership and implementation status

- Updated `STATE_PERSISTENCE_BLOB_RECEPTACLE_DOSSIER.md` (the Persistence Model dossier; not the root `Persistence_Catalog.md`) with the canonical ownership assignments for Gameplay, World, Hostile, Battle, Runtime_Talk, Runtime_Inspect, and Runtime_Notification_Party.
- Clarified that Gameplay remains the unchanged global state record; CORE_ENTRY is orchestration only; and Hostile hands active combat ownership to Battle.
- Reconciled the dossier's current implementation boundary: Gameplay and Hostile capture models are connected; World, Battle, and the three Runtime interaction owners still require their own persistence integrations. Logs access, retention/GC, and measured performance benchmarks remain outstanding.
- Documentation-only update. No runtime authority, code, or root `Persistence_Catalog.md` was changed.


## 2026-12-28 — Implement World persistence category

- Added `Authorities/01_WORLD/WORLD_STATE_BLOB_RECEPTACLE.js` **0.1.0** and `WORLD_BLOB_COMMIT_ADAPTER.js` with immutable content-addressed blobs, SHA-256 integrity verification, deduplication, session-scoped revision/event history, IndexedDB storage, and exact owner-mediated restoration.
- Updated `WORLD_AUTHORITY.js` to **1.15.0** with committed-state subscriptions, owner revision tracking, detached snapshots, non-mutating validation, exact restore, World runtime records, and field-object registration/location updates.
- Expanded `WORLD_INSTANCE.js` snapshots to include door/chest progression, extinguished candles, blocked Yōma edges, and destroyed false-wall state, including restoration of the removed wall geometry and false-wall target.
- Updated `CORE_ENTRY.js` to **1.9.158** to connect World capture after runtime startup and both explicit fresh-session resets. Talker field identity, presence, location, transforms, Eye/Inspect targets, and NPC-conversation start triggers now belong to World; CORE reconstructs known Talker models when needed. Talker demand/dialogue state is excluded and remains Runtime_Talk-owned.
- Routed World mutations through World Authority commit APIs and retained room key-loot queues, false-door requirements, and candle progression as World runtime records. CORE remains orchestration and restore projection only.
- Added World Node and Chromium IndexedDB tests and extended CI to run Gameplay, Hostile, and World persistence suites.
- Exact World restoration is explicit and requires the matching map to be active. Automatic reload restore remains disabled. Runtime_Talk, Runtime_Inspect, Runtime_Notification_Party, Battle, Logs UI, retention pruning, and measured GC/frame-time benchmarks remain outstanding.
## 2026-12-28 — Correct World object interaction in Log Book specification

- Replaced the proposed manual **Mark Object** function with inline World-object references in runtime-displayed log text.
- World-handled objects and interaction points (including false objects and doors) appear as gold clickable text within the sentence; surrounding text keeps its normal styling.
- Clicking the object name highlights the specific referenced object in the world. Highlighting is presentation-only and does not change object behavior, state, or persistence ownership.
- Reconciled the persistence architecture dossier and Interface dossier. Specification only; no runtime code or Authority version changed, and implementation is not claimed.

- Interface Authority 1.27.2: replaced the Log Book button's Event Log-like glyph with a distinct open-book line graphic; control behavior and placement are unchanged.


## 2026-12-28 — Add in-game Diagnostics Log Book tab

- Interface Authority **1.27.5** adds a DIAG tab with FPS capture, ZIP export of Gameplay Event Log plus Runtime/UI/UX histories, and non-destructive Refresh Logs cache reinitialization.
- Refresh Logs rereads the latest authority/persistence data and rebuilds cached views; persisted histories and live gameplay/World/service state are preserved.
- Added browser integration assertions for Diagnostics controls and FPS capture lifecycle. Browser test execution remains pending.

## 2026-12-28 — Update Persistence Catalog for Diagnostics and log ownership

- Updated `Persistence_Catalog.md` to reflect Interface Authority **1.27.5** and the current Log Book tabs: Runtime, UI/UX, Battle, Map, World, and Diagnostics.
- Documented Diagnostics as a non-owning debug/presentation surface, not a new persistence model.
- Recorded the existing data sources for ZIP export and the non-destructive Refresh Logs cache-reinitialization behavior.
- Clarified that Gameplay, Runtime, and Interact UI/UX remain the owning persistence sources; Runtime remains one file/handler with three segments.


## 2026-12-28 — Soul Etcher Prime / Point Detonate routing

- Prime is now a standalone Homunculus Arts skill (1 MP, no Player turn cost); the separate Prime / Detonate skill entry and button state have been removed.
- Point becomes the Detonate verb on the first Player return after Primed Companions complete their next Companion turn. Detonate is routed through Point's Action Command and retains the existing detonation resolution.
- Re-Genesis remains eligible on that same first Player return when the existing low-HP and living-flesh-clone conditions are met.
- Crystallize's cast turn does not count; the active window expires on the third subsequent return to Player control.
- Updated the Soul Etcher dossier, Skill Pool, Skill Ledger, Player Class Combat Authority, Interface Authority, and Interface dossier.

## 2026-12-28 — Normalize High Chance runtime and registry values; reconcile discrepancy documentation

- Standardized all identified High-tier chance handlers and declarations to the canonical **75%** value: Hunter's Hound Eat, Mercenary Fire Shot Burn, Mercenary Sedative at 3–4 Bullet Arts, and Dog Brace's Great Hunt and reward rolls. CORE handlers now reference the shared `HIGH_CHANCE` constant.
- Preserved Soul Etcher's separate **65%** survivor-to-Perfect-Clone bonding roll; it is not a High-tier chance.
- Updated CORE_ENTRY to **1.9.176** and Skill Ledger to **1.0.46**.
- Reconciled `CharmYomas.md` and `CODE_DISCREPANCY_REGISTER.md` to runtime truth: Cursed Pot currently charges **1,000 Gold** per combat-turn resolution, for at most two resolutions. The former 100-Gold dossier statement was stale; no Cursed Pot runtime behavior was changed.
- Rewrote the discrepancy register so remaining entries describe actual runtime/registry mismatches or unavailable functionality, rather than treating unimplemented dossier contracts as implemented behavior.
- Source-level checks only; no live browser or in-game combat test was performed.


## 2026-12-28 — Add Detonate as a separate Soul Etcher Action Command

- Added Detonate to Soul Etcher's class Action Command access and canonical skill registry / ledger. Detonate becomes available on the first Player return after Primed Companions complete their next Companion turn, subject to the existing Player-facet and living-enemy requirements.
- Routed the new Detonate command through the existing Prime / Detonate resolver. No duplicate detonation executor or altered detonation effects were introduced.
- Corrected the existing Detonate survivor-bonding roll to its declared 65% value; the runtime had been using the generic 75% High Chance constant.
- Restored Point as an independent command at all times; it no longer changes its label, availability, or execution behavior when Soul Etcher is Primed.
- Updated the Soul Etcher class dossier, Player and Combat dossiers, Interface dossier, and command presentation. Prime remains a 1 MP, no-turn Discipline action; the existing 20% Companion survival and 65% Perfect Clone bonding chances are preserved.
- Updated Combat Actors to 1.4.12, Skill Pool to 1.3.20, Skill Ledger to 1.0.50, Player Class Combat Authority to 1.4.10, CORE_ENTRY to 1.9.190, and Interface Authority to 1.27.17.
- Source-level verification only; no live browser or in-game combat test was performed.


## 2026-12-28 — Declare Soul Etcher Detonate turn cost
- Added the canonical `turnCost: "sacrifices_turn"` declaration to the standalone Detonate Skill Ledger entry, matching the existing ledger convention and the runtime resolver's consumed-turn behavior.
- Updated the Soul Etcher dossier's Skill Ledger version reference. Skill Ledger advanced to **1.0.51**.


## 2026-12-29 — Introduce Utility Box tabs

- Replaced the standalone Event Log panel with a Utility Box container in the existing position beneath the Map UI.
- Added Event Log and Combat Data as sibling Utility Box tabs. Event Log retains its general information feed; the Log Book remains separate and unchanged.
- Added the Combat Data presentation for the selected living enemy: name, HP, MP when applicable, explicitly classified ailments, and explicit Normal / Weakened / Critical status indicators.
- Added Interface Authority setCombatDataTarget(participantId) and made the full active Battle participant snapshot available to the Interface. The targeting-selection owner is not yet wired to this setter, so Combat Data remains at No enemy selected until that integration is made.
- Preserved Utility Box drag, resize, minimize, restore, and existing Event Log persistence behavior. Interface Authority advanced to **1.27.19**.
- Source-level inspection only; live browser layout, interaction, and targeting integration were not tested.


## 2026-12-29 — Add Embalm enemy selection and Combat Data attribution

- Dosa's Embalm action now opens an eligible-enemy picker instead of submitting a bare `occult.embalm` command.
- The picker lists living enemies without an active Embalm mark, matching CORE's eligibility rules. Selecting an enemy sets the Combat Data target, switches Utility Box to Combat Data, and submits `occult.embalm.<participantId>` through the existing CORE route.
- Cancel clears pending target selection and Combat Data attribution. Battle snapshot updates clear stale/dead target attribution and close an Embalm picker when no eligible targets remain.
- Interface Authority advanced to **1.27.20**. Updated the Interface dossier and its earlier Utility Box integration note.
- Scope is action-specific Embalm selection; universal world-space targeting and other action targeting remain subsequent work. Source-level verification only; no live browser or in-game interaction test was performed.


## 2026-12-29 — Correct False Wall target geometry and demolition

- Advanced World Instance to **1.7.30**. False Wall observation targets now derive from the actual authored wall profile or Smart Trace segment endpoints, including diagonal, vertical, and multi-segment profiles; the former fixed-orientation proxy boxes are removed.
- DEMOLISH now preflights every authored target segment against the physical wall's local coordinate system before changing geometry, then applies each exact-width cut. A failed multi-segment attempt cannot leave partial cuts; nearby misaligned wall meshes are rejected. The existing 2.0-world-unit opening, full wall-thickness cut, upper lintel, and original-geometry restoration are preserved. Removing a deceptive observation target also clears its room hint outline and glow.
- Kept CORE's Falsifier action routing and the existing False Door, False Candle, Booby-Trapped Chest, Booby-Trapped Door, and Magically Sealed Door outcomes unchanged. Updated the World dossier and discrepancy register to reflect the corrected runtime.
- Source-level verification only. Live Eye targeting, wall demolition/restoration, and deceptive-object gameplay tests have not been run.


## 2026-12-29 — Make False Wall demolition atomic

- World Instance advanced to **1.7.31**.
- False Wall target segments are grouped by physical wall mesh and applied as one combined cutout per mesh.
- World Instance snapshots affected geometry and cutout-registry state before applying cuts. If any geometry rebuild fails, all touched meshes and registry entries roll back and the False Wall remains registered for another attempt.
- Existing False Wall target geometry, 2.0-unit opening, full wall thickness, upper lintel, and persistence restoration are unchanged.
- False-object Eye target registration and CORE action routes were audited; the six deceptive object types retain their existing distinct actions and outcomes. No unrelated false-object behavior was changed.
- Source-level verification only; no live browser or in-game test was performed.

## 2026-12-29 — Repair Map Designer runtime Room View module loading

- Updated the Dungeon Map Designer's runtime Room View dynamic import of `WORLD_INSTANCE.js` to use the explicit `refs/heads/` raw-GitHub URL for `Performance/garbage-collection`, removing ambiguity from the slash-containing branch name.
- Updated the Geometry dossier and Dungeon Builder changelog. No World Instance implementation, geometry, or map data changed.
- Repository and dependency URLs were checked; browser Room View rendering still requires runtime verification.


## 2026-12-29 — Correct Map Designer Room View module MIME delivery

- The previous raw-GitHub `refs/heads/` URL change was insufficient: raw GitHub serves JavaScript source as `text/plain`, which browsers reject for ES-module imports under strict MIME checking.
- Changed the Room View import to jsDelivr, pinned to the verified branch commit `328aa69b81386e99ec3d1123acf722e7982a66ef`. The World Instance's relative module dependency resolves from the same commit. Update this pin when that module graph changes.
- This corrects the diagnosed delivery mechanism; browser Room View rendering still requires confirmation.
- Updated Temporary Preview's `WORLD_INSTANCE.js` and `MAP_SNAPSHOT_CACHE.js` dynamic imports from raw GitHub to jsDelivr, pinned to the same commit as Room View (`328aa69b81386e99ec3d1123acf722e7982a66ef`). Relative module dependencies resolve from that immutable revision.


## 2026-12-29 — Complete Map-Map implementation documentation reconciliation

- Reconciled `Authorities/01_WORLD/WORLD.md`, `Authorities/03_GEOMETRY/GEOMETRY.md`, and `Authorities/03_GEOMETRY/MAPS/README.md` with the Map-Map implementation recorded in `MAP_MAP_DOSSIER.md`.
- Documented World Instance 1.7.40 in-place preview updates, 1.7.41 stable material target IDs, 1.7.43 XML material overrides, and the Designer's draggable Light/Candleholder emitter handle.
- Clarified the authored-XMAP versus runtime-generated GL resource boundary, the screenshot-only Viewfinder limitation, and outstanding AO/shadow, Zone, prop, snap-point, browser/WebGL, and XMAP round-trip work.
- Documentation-only reconciliation; no runtime code or Authority version changed in this entry.


## 2026-12-29 — Decouple Player Action Command UI from party member targeting

- Interface Authority advanced to **1.27.22**.
- Player Action Command menu is now hidden until the Player clicks an eligible enemy model during the active Player turn. The existing command menu is revealed beside the click and remains a detached contextual UI element rather than being positioned beside the Player party card.
- The menu continues to use the active Player class's existing combat-action and class-ability registries, including existing availability and disabled-state rules.
- Clicking an action reuses the existing target validator and command dispatch. Single-enemy actions receive the selected enemy participant ID; multi-enemy actions retain their existing full target set. Clicking another eligible enemy changes the selected target and repositions the menu. Escape closes without spending the action.
- Companion/non-Player turn menu positioning and all Combat, Skill, Battle, and Turn execution authorities remain unchanged.
- Source-level verification only; browser pointer interaction, menu placement, and live combat execution have not been tested.


## 2026-12-29 — Soul Etcher Perfect Clone commands

- Perfect Clone is no longer an automatic attacker. After its existing 20% destabilization check, it becomes a manually commanded Companion with exactly two actions: Shoot and Absorb.
- Shoot uses shared enemy targeting and retains Genetic Hardening, Prime damage, and Soul Etcher crystal / Crystallize hit effects.
- Absorb retains the existing random-other-Companion target selection and caster-specific success/failure effects.
- Removed the automatic 75% Shoot roll and random enemy selection.
- Implemented in CORE_ENTRY **1.9.199** and Interface Authority **1.27.27**; Soul Etcher dossier updated.

## 2026-12-29 — Developer Workbench inspection views

- Expanded the existing optional World Investigator into a three-view Developer Workbench: World Investigator, Asset Manager, and Task Monitor.
- Added read-only inspection of selected-object geometry, material, texture, and render flags; runtime map registrations and Material Authority profiles; and available world/gameplay/battle/render/material/persistence status.
- CORE_ENTRY advanced to **1.9.203** to pass the runtime, Geometry Authority, and Rendering Authority into the workbench.
- The Task Monitor does not invent a task queue: no general-purpose runtime job-queue API was found in the inspected runtime surface.
- Updated CORE, World, and map bridge dossiers. Source-level implementation only; browser and live-game interaction tests remain outstanding.

## 2026-12-29 — Complete selected MAPS source routing

- Corrected the remaining CORE dungeon-manifest fetch to resolve from MAPS_RAW_BASE, ensuring .dungeon manifests use the selected MAP_SOURCE_REF rather than the runtime module's relative branch path.
- Audited CORE map resource references: catalogue, BMP, object/mapdata sidecars, XMAP manifests/archives, and dungeon manifests now resolve through the selected map source.
- CORE_ENTRY remains 1.9.203.


## 2026-12-30 — Relax XMAP filename identity validation

- XMAP archive filenames are validated as descriptive hyphen-separated slugs rather than required to equal the internal dungeon ID.
- The parsed `dungeon.json` payload ID is authoritative for dungeon registration; duplicate internal IDs remain an error, and floor-ID collision checks are unchanged.
- CORE_ENTRY advanced to **1.9.207**.
- Static source and archive inspection only; browser startup and live map loading remain unverified.
