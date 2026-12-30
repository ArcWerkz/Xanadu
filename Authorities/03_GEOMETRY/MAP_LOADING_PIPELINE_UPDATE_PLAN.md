# Map Loading Pipeline — Update Plan

**Status:** Implemented on `Performance/garbage-collection`; Designer remains the read-only map-data source.  
**Authoring branch:** `Designer/map-suite`  
**Runtime validation branch:** `Performance/garbage-collection`  
**Promotion destination:** `main`  
**Scope:** Establish the standard, format-driven path by which maps authored in Dungeon Map Designer are published from Designer and loaded by the Performance runtime.

This document records the intended update process and its rationale so the work can be resumed without losing architectural decisions. It is a plan, not evidence that every item below is already implemented or verified.

---

## 1. Goal and non-goals

### Goal

A map exported by Dungeon Map Designer in the supported XMAP format must be discoverable, validated, registered, selectable, and loadable by the Performance runtime through the ordinary map-loading pipeline.

The loader must work from the archive's **format and structure**, not from a map's name, purpose, author, or status. Every conforming archive in the configured Designer map directory follows the same path.

The branch pipeline is:

1. **Designer** — author and publish map data in the standard format.
2. **Performance** — run the Performance code against the published Designer map source and validate the actual game-loading path.
3. **Main** — receive approved runtime and map data only after the Performance validation process.

Performance must not silently read maps from Main when the intended map source is Designer.

### Explicit non-goals

- No special handling for `mapsize-test`, `mapsize-tester`, or any other individual map ID.
- No test-only map, fixture archive, special test dungeon, or test-specific loader branch.
- No map-specific allowlist, hardcoded filename, or one-off registration rule.
- No requirement to edit `catalogue.json` to register a standard XMAP archive.
- No requirement for a developer or player to manually select individual GitHub files or convert an archive before normal gameplay loading.
- No parallel map format or parallel runtime renderer.
- No promotion of unapproved map data to Main.
- No change to the existing legacy BMP/sidecar/manifest compatibility path unless a concrete compatibility defect is found and explicitly included in scope.

Verification must use ordinary, production-format map archives and the same loading route used by the game. Verification is not a reason to add special map content or special-case code.

---

## 2. Existing format and runtime baseline to preserve

### 2.1 XMAP archive contract

The current documented XMAP interchange format is one ZIP-based `.xmap` archive per dungeon. The archive contains `dungeon.json`, which carries the dungeon identity and ordered floor data, including each floor's terrain and complete mapdata.

The current archive contract includes:
- Dungeon ID and ordered floor records.
- Floor IDs and floor data.
- BMP terrain payload for each floor.
- Complete floor mapdata, including authored placements, walls, Player start, Preview Floor role, Preview Player camera pose, void settings, and transitions.
- Exactly one designated Preview Floor and one walkable Preview Player marker for newly exported archives.
- Standard ZIP storage and the `.xmap` extension.

The archive filename without `.xmap` is the dungeon ID. The internal dungeon ID must match that filename-derived ID. Floor IDs are supplied by the archive and are registered individually by the runtime.

Existing pre-contract archives remain subject to the compatibility behavior already documented by the Maps README and parser. Do not silently redefine or invalidate legacy archives as part of this update.

### 2.2 Discovery and registration

The intended XMAP path is directory-driven:
1. Resolve the configured map-source branch.
2. Discover the `.xmap` files in that branch's `Authorities/03_GEOMETRY/MAPS` directory.
3. Retrieve each discovered archive.
4. Parse and validate the archive with Dungeon Builder's existing XMAP parser.
5. Confirm archive identity and floor identity.
6. Register every valid floor in the session map ledger.
7. Make the registered floors available to the ordinary map-selection and game-start flow.

XMAP registration is independent of the legacy `catalogue.json` entries. The catalogue remains relevant to legacy BMP maps and legacy dungeon manifests; it must not become a hidden prerequisite for standard XMAP discovery.

### 2.3 Runtime consumers

The implementation audit must follow the data beyond initial discovery:
- CORE map discovery and registration.
- Session map ledger and map-selection UI.
- Selected map validation and game launch.
- Archive lookup and floor decoding.
- Geometry Authority dungeon/floor loading and paired stair-transition validation.
- World construction and placement restoration.
- Preview snapshot generation and cache identity.
- Any other consumer of map IDs, dungeon IDs, floor order, or archive URLs.

A map is not considered loaded merely because it appears in a directory listing or map selector. The selected floor must build through the existing production World/Geometry pipeline with its authored data intact.

---

## 3. Branch and source contract

Runtime code and map data are separate source decisions.

| Environment | Runtime code | Map data source |
|---|---|---|
| Designer authoring | `Designer/map-suite` | `Designer/map-suite` |
| Performance validation | `Performance/garbage-collection` | `Designer/map-suite` |
| Main production | `main` | `main` after approved promotion |

For Performance, the selected runtime branch remains Performance while the map directory and archive download URLs resolve against Designer. This is a source-routing rule, not a special case for a particular map.

The launch path must pass both source identities to CORE:
- `xanaduRef` identifies the runtime code branch.
- `mapSource` identifies the branch containing the map archives.

The Performance launch page must consistently provide the Designer map source whenever the Performance runtime is selected. The loader must use the same resolved map-source ref for both directory discovery and archive download/fallback URLs. It must not discover an archive on one branch and attempt to download it from another.

The default must be explicit and documented for each environment. A missing or invalid source selection must not accidentally route Performance map reads to Main. Source selection is read-only: loading from Designer does not write to, modify, or promote Designer map data.

Before changing code, inspect all launch/import entry points that can start CORE. A correct root launch page is insufficient if another supported Performance entry point bypasses the source configuration.

---

## 4. Planned implementation sequence

### Phase 1 — Baseline audit and source-of-truth inventory

1. Read the current Designer and Performance versions of:
   - `index.html`
   - `Authorities/00_CORE/CORE_ENTRY.js`
   - `Authorities/03_GEOMETRY/DUNGEON_BUILDER.js`
   - `Authorities/03_GEOMETRY/GEOMETRY_AUTHORITY.js`
   - `Authorities/03_GEOMETRY/MAPS/README.md`
   - Relevant Map Designer dossier and changelog.
2. Trace the exact archive shape emitted by the Designer export function.
3. Trace the exact archive shape accepted by `parseXmapBuffer`.
4. Trace every use of the map-source ref from launch URL through discovery, download, registration, selection, and floor loading.
5. Record any Designer/Performance/README/parser/runtime discrepancy before editing.
6. Confirm the existing legacy BMP and manifest path remains separate and intact.

**Exit condition:** there is a verified end-to-end source map of the current implementation, with discrepancies identified rather than assumed away.

### Phase 2 — Establish one environment source contract

1. Keep runtime branch selection independent from map-source selection.
2. Configure Performance launch to use Performance code and Designer map data.
3. Ensure every supported Performance launch route applies that pairing.
4. Ensure CORE uses the configured map-source ref for:
   - GitHub directory discovery.
   - Archive download URLs.
   - Any raw-content fallback.
   - Diagnostics that identify the source of a discovered archive.
5. Keep the production Main pairing independent: Main code reads Main map data after promotion.
6. Remove ambiguity in documentation about `xanaduRef` versus `mapSource`; they are not interchangeable.
7. Do not add map-name conditions or map-specific exceptions.

**Exit condition:** source routing is predictable from the environment and is identical for every XMAP in that source directory.

### Phase 3 — Make XMAP discovery complete and format-driven

1. Discover all eligible `.xmap` files in the configured MAPS directory.
2. Do not rely on catalogue entries to discover XMAP archives.
3. Do not filter by a known map ID, test prefix, dungeon name, or hand-maintained list.
4. Define and enforce the supported filename/ID rules consistently with Dungeon Builder.
5. Inspect directory-listing limits and failure behavior so a successful partial listing cannot be mistaken for a complete map inventory.
6. Treat an unavailable directory as a source/discovery failure with a clear diagnostic; do not silently present a partial or misleading map list.
7. Keep the existing legacy catalogue path available for legacy maps.

**Exit condition:** any archive meeting the standard naming and XMAP format contract is discovered without a code change or catalogue edit.

### Phase 4 — Validate archive structure at the format boundary

Use the existing Dungeon Builder XMAP parser and extend it only where the audit proves a missing contract check.

Validation must cover, at minimum:
- ZIP structure and supported compression/storage behavior.
- Presence and parseability of `dungeon.json`.
- Supported payload/version structure.
- Valid dungeon ID and match between filename-derived ID and internal ID.
- Valid floor array and declared floor count.
- Ordered floor records and valid, unique floor IDs.
- Valid floor terrain and mapdata structure.
- Bounds and structural constraints already enforced by Dungeon Builder.
- Preview Floor and Preview Player contract for newly exported archives.
- Transition and floor-link integrity where represented in the archive.
- Duplicate/conflicting IDs against other discovered archives and legacy map entries.

A malformed archive must fail with a useful archive-specific diagnostic. The loader must not silently skip a discovered archive and continue as though the map inventory were complete. Error reporting must identify the source branch, archive filename, and failed validation stage without depending on a special map name.

**Exit condition:** the same parser and validation rules accept every conforming archive and reject malformed archives consistently.

### Phase 5 — Register all floors through the normal map ledger

1. Register the dungeon once by its archive ID.
2. Register every floor from its ordered archive floor list.
3. Preserve dungeon membership, floor index, archive URL, and the `xmap` format identity for each floor entry.
4. Detect duplicate floor IDs and collisions with legacy map IDs before publishing the ledger.
5. Keep the archive object available to the existing runtime consumers.
6. Ensure map selection reads the normal session ledger rather than maintaining a separate XMAP-only selector.
7. Ensure requested-map validation resolves against the registered floor IDs.
8. Preserve random/default map selection behavior only where it is already part of the normal game flow; do not add a test-map default.

**Exit condition:** every floor in every discovered valid archive is represented once in the normal ledger and can be selected through the standard UI.

### Phase 6 — Load the selected floor through the production world pipeline

1. Resolve the selected floor entry to its owning archive and dungeon ID.
2. Retrieve the already validated archive from the session archive registry.
3. Resolve the requested floor by its registered floor ID.
4. Pass the decoded floor data to the existing Geometry/World construction path.
5. Preserve terrain, mapdata, placements, wall and door data, Player start, transitions, room metadata, and other authored fields.
6. Preserve floor order and paired stair-transition behavior.
7. Confirm that changing floors uses the same archive identity and does not fall back to an unrelated loose BMP or catalogue record.
8. Confirm that the map selector preview uses the designated Preview Floor/Preview Player data and the existing snapshot cache identity.
9. Confirm that preview generation does not mutate the source archive or authored map.

**Exit condition:** a selected floor starts in the actual game with its authored data intact, and floor transitions remain within the correct XMAP dungeon.

### Phase 7 — Failure handling and diagnostics

Define clear behavior for:
- Map-source branch not found or inaccessible.
- MAPS directory request failure.
- Empty directory or no XMAP archives.
- Archive download failure and raw/API fallback failure.
- Invalid ZIP or missing `dungeon.json`.
- Unsupported or malformed payload.
- Filename/internal ID mismatch.
- Invalid floor data or duplicate IDs.
- Missing requested map/floor.
- Preview snapshot generation failure.
- Runtime world construction failure.

Errors must distinguish source discovery, archive retrieval, archive parsing, registration, preview generation, and world construction. A failed archive must not be disguised as an empty map list or a successful partial load.

Do not introduce a silent fallback to Main for Performance. If Designer map data is unavailable, surface that failure so the source problem can be corrected.

**Exit condition:** failures are actionable and cannot silently change the intended branch source.

### Phase 8 — Verification using the normal production path

Verification will use existing, ordinary XMAP archives authored in Map Designer. No test-only maps or test-specific code will be created.

Verify:
1. Performance launch identifies Performance as the runtime source and Designer as the map source.
2. Directory discovery returns the full set of standard XMAP archives from Designer.
3. Every conforming archive is parsed and all its floors are registered.
4. The map selector lists the registered floors using the existing ledger.
5. Selecting a floor loads its terrain and authored mapdata.
6. Multi-floor archive membership, floor order, and stair transitions remain correct.
7. Preview Floor/Preview Player snapshots resolve through the existing preview system.
8. Legacy BMP/sidecar maps still load through their existing catalogue path.
9. Main remains untouched during Designer-to-Performance validation.
10. A malformed archive produces a clear validation failure rather than a special-case workaround.

Static syntax and parser checks should be run where the available environment permits. Browser and gameplay verification must be reported separately from source-level checks. Do not claim live verification unless the actual published Performance page has been launched and observed.

**Exit condition:** the normal map authoring, publishing, discovery, selection, and gameplay path works without a map-specific exception.

### Phase 9 — Documentation and authority reconciliation

Update, as appropriate:
- This update plan with implementation status and decisions.
- `DUNGEON_MAP_DESIGNER_DOSSIER.md` with the authoring/export responsibilities.
- `MAPS/README.md` with the canonical XMAP contract and branch source behavior.
- `DUNGEON_BUILDER_CHANGELOG.md` with parser/format changes only.
- `GEOMETRY.md` with the authoritative interchange/runtime contract where necessary.
- CORE or other Authority changelogs/dossiers where runtime behavior changes.

Keep responsibilities clear:
- Designer owns authoring and export.
- Dungeon Builder owns format parsing and validation.
- CORE owns discovery, registration, and launch-time map selection.
- Geometry/World runtime owns construction and in-game floor behavior.
- Branch configuration owns which code and map-data sources are paired.

Do not duplicate conflicting specifications across documents. Link to the canonical contract where possible. Record exact Authority version changes and state which checks were actually performed.

**Exit condition:** dossier, changelog, format documentation, and executable behavior agree.

### Phase 10 — Promotion discipline

1. Author and export map data on Designer.
2. Confirm the archive conforms to the standard XMAP contract.
3. Validate it through the Performance runtime, which reads map data from Designer.
4. Correct authoring or format defects on Designer and repeat Performance validation.
5. Promote only approved map data and any separately approved runtime changes to Main.
6. Confirm Main reads the promoted archive from its own branch after promotion.
7. Do not use Main as the authoring or pre-approval validation source.

Promotion is an explicit workflow step. Performance reading Designer is not itself a promotion and must not write back to Designer or Main.

**Exit condition:** Main contains only approved map data, and the branch pipeline remains Designer → Performance → Main.

---

## 5. Invariants that must not regress

- No map-specific loader logic.
- No test-only map requirement.
- No XMAP catalogue registration requirement.
- No silent Performance-to-Main map-source fallback.
- No mismatch between discovery branch and archive download branch.
- No duplicate or ambiguous floor registration.
- No loss of authored floor data during parse, registration, selection, or world construction.
- No alternate renderer or parallel gameplay loading path.
- Legacy map compatibility remains intact.
- Designer remains the authoring source; Performance remains the pre-promotion validation environment.
- Main is not used as the pre-promotion map source.

---

## 6. Completion report format

When implementation begins, report each pass using this structure:

1. **Scope completed** — exact behavior implemented.
2. **Files changed** — exact repository paths.
3. **Authority versions** — old and new version numbers for every changed Authority.
4. **Branch/source behavior** — runtime branch and map-source branch verified.
5. **Validation** — syntax, parser, structural, and collision checks performed.
6. **Runtime verification** — browser/gameplay checks performed, or explicitly not performed.
7. **Documentation** — dossier, README, and changelog updates made.
8. **Outstanding issues** — concrete remaining work only.

Do not label the pipeline complete while any required stage remains unimplemented or unverified.


---

## 7. Implementation record — 2026-12-30

The Designer → Performance map-loading path described above has been implemented in the Performance runtime.

### Implemented behavior

1. The root launcher continues to select Performance runtime code and Designer map data independently.
2. CORE loads the Designer MAPS catalogue for legacy BMP registrations and discovers `.xmap` archives directly from the Designer MAPS directory.
3. XMAP archives are parsed with the existing Dungeon Builder parser. Every floor is registered in the ordinary session map ledger, and the parsed archive is retained in the runtime asset registry.
4. An unavailable or invalid MAPS directory response now fails map registration instead of silently continuing with only legacy catalogue maps. A directory listing that reaches the GitHub Contents API's 1,000-entry limit is rejected rather than treated as complete.
5. CORE passes the configured Designer MAPS base to Geometry Authority for dungeon/floor loading and standalone BMP destination loading.
6. Geometry reuses the XMAP archive already parsed and registered by CORE. It does not refetch the archive relative to the Performance module URL.
7. Legacy `.dungeon` manifests, `.bmp` terrain, `.mapdata`, and `.objects.json` sidecars resolve against the same configured Designer MAPS base.
8. The existing Dungeon Builder parser and existing Geometry/World construction path remain in use. No map-specific IDs, test-only maps, alternate renderer, new map format, catalogue registration requirement for XMAP, or Main fallback were introduced.

### Files changed

**Performance/garbage-collection**
- `Authorities/00_CORE/CORE_ENTRY.js` — CORE_ENTRY **1.9.205 → 1.9.206**.
- `Authorities/03_GEOMETRY/GEOMETRY_AUTHORITY.js` — GEOMETRY_AUTHORITY **1.6.10 → 1.6.11**.
- `Authorities/00_CORE/CORE.md` — documented source pairing, discovery, archive handoff, BMP path, and failure behavior.
- `Authorities/03_GEOMETRY/GEOMETRY.md` — documented configured map-source propagation through Geometry.
- `Authorities/03_GEOMETRY/MAPS/README.md` — documented both XMAP and legacy BMP production paths.
- `CHANGELOG.md` — recorded the implementation and Authority versions.

**Designer/map-suite**
- This plan — implementation status and exact implementation record.

### Source-level checks

- Confirmed the root launch page pairs `Performance/garbage-collection` runtime code with `Designer/map-suite` map data.
- Confirmed Designer's current MAPS directory contains XMAP archives and legacy BMP files, and confirmed the Designer catalogue entries and declared sidecar formats.
- Confirmed CORE's catalogue, archive discovery, archive parsing, floor registration, and retained archive registry use the selected map source.
- Confirmed CORE passes the registered archive and Designer MAPS base into Geometry for dungeon/floor transitions.
- Confirmed Geometry resolves legacy BMP, mapdata, object sidecars, and dungeon manifests against the supplied map-source base.
- Confirmed directory-discovery failures no longer produce a successful partial inventory.
- Confirmed no files were changed on Main and no new branch was created.

### Runtime execution

The source and branch wiring were inspected through the repository. Browser startup, live cross-branch fetch, map selection, and in-game floor transition execution were not run in this implementation pass. No live-gameplay result is claimed.

### Completion status

The code path for loading Designer XMAP and catalogue-registered BMP map data into the Performance runtime is implemented. Runtime execution remains the final environment-level check; it is not represented as having passed.
