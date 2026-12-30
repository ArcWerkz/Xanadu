# Repair Ticket — Major Fix

**Date:** 2026-12-30  
**Area:** Published browser page / source and map loading  
**Status:** Implementation committed; source-index workflow and automated syntax checks passed; published-page/browser verification pending  
**Target branch:** `Performance/garbage-collection`

## Problem

The published Xanadu page cannot reliably resolve repository branches. The browser console reports HTTP 403 responses while requesting the GitHub branches and commits APIs. When branch discovery fails, the selector falls back to only `main` and `Performance/garbage-collection`, even though the repository currently has seven branches.

Map startup also depends on the GitHub Contents API to enumerate XMAP archives. This creates a second REST API dependency that can prevent map registration when the API request is unavailable.

## Required repairs

### 1. Root `index.html` — branch discovery and selection

- [x] Remove the browser dependency on `api.github.com/repos/ArcWerkz/Xanadu/branches` for branch-list population.
- [x] Populate the selector with all seven currently verified repository branches:
  - `Data/Hero`
  - `Designer/map-suite`
  - `Performance/garbage-collection`
  - `backup/pre-destructible-false-object-check-2026-12-29`
  - `feature/combat-runtime-prototype`
  - `feature/dungeon-direction-handles`
  - `main`
- [x] Preserve branch names exactly, including slashes.
- [x] Retain the current branch-selection interface and useful error reporting.
- [x] Remove the browser dependency on the GitHub commits API for resolving branch SHAs.
- [x] Resolve the selected branch to an immutable commit using a credential-free mechanism that works in the published browser page.
- [x] Preserve the purpose of `runtimeState.sourceCommit`.
- [x] Keep runtime module imports pinned to the resolved commit.

### 2. `Authorities/00_CORE/CORE_ENTRY.js` — map discovery

- [x] Remove the GitHub Contents API directory-listing dependency for XMAP archive discovery.
- [x] Establish a reliable, credential-free way to discover available XMAP archives. The current map catalogue does not enumerate archive filenames, so this discovery mechanism must be specified rather than assumed.
- [x] Preserve existing XMAP parsing and validation.
- [x] Preserve map catalogue and dungeon registration behavior.
- [x] Preserve legacy BMP and sidecar map formats (existing catalogue and sidecar paths retained; live loading verification pending).
- [x] Keep map-source selection separate from runtime-source selection.

### 3. Source consistency

- [x] Keep the selected runtime branch and its resolved commit identifiable.
- [x] Preserve the existing `Performance/garbage-collection` → `Designer/map-suite` map-source relationship.
- [x] Prevent accidental mixing of runtime code and map data from unintended sources.
- [x] Keep public-source loading credential-free.

## Verification requirements

- [x] Verify the generated source index contains all seven exact branch options.
- [x] Verify the generated source index contains valid immutable runtime and map-source commit SHAs for all seven branch records.
- [ ] Verify runtime modules load from the selected commit (browser verification pending).
- [ ] Verify map catalogue and XMAP archive discovery/registration (browser verification pending).
- [ ] Verify legacy BMP and sidecar map loading.
- [ ] Inspect browser console errors and failed network requests on the published page.
- [x] Update the relevant repository dossier/authority documentation and changelog to reflect the implemented behavior.
- [x] Audit documentation against the resulting code. Live runtime behavior remains subject to the separate browser verification items above.

## Explicit exclusions

- No OAuth or GitHub login.
- No exposed personal access tokens.
- No new authentication system.
- No gameplay authority changes or unrelated UI changes.
- No branch creation, deletion, renaming, or history rewriting.
- No unrelated source or architecture rewrite.

## Files in scope

- `index.html`
- `Authorities/00_CORE/CORE_ENTRY.js`
- `source-index.json`
- `.github/workflows/update-source-index.yml`
- `Authorities/00_CORE/CORE.md`
- `WORLD_BRANCH_STREAMING_DOSSIER.md`
- `CHANGELOG.md`
- `Repair-ticket.md`

## Implementation note

Implementation uses a generated root `source-index.json` and `.github/workflows/update-source-index.yml`. The workflow inventories all repository branches and their recursive trees server-side; CORE consumes the pinned map-source commit and manifest-provided XMAP filenames. XMAP parsing/validation and legacy BMP/sidecar code paths remain unchanged. Live browser and map-load verification are still required.

## Authorization

**Approved:** 2026-12-30 — user authorized the generated source-index manifest and GitHub Actions workflow while retaining the restrictions: no new branch and no destructive processes without prior consent.

## Discoveries

### Addendum to the first ticket entry — architecture/specification conflict

**Logged:** 2026-12-30 01:08:50 PST (UTC−08:00)  
**Status:** Discovery recorded; proposed scope expansion subsequently approved and implemented.

Repository documentation review found that the requested removal of GitHub REST API dependencies conflicts with the currently documented loading contracts:

1. **CORE map-loading contract:** `Authorities/00_CORE/CORE.md` documents directory discovery through the GitHub Contents API as mandatory. It requires complete discovery of every `.xmap` archive, rejects incomplete listings (including the API's 1,000-entry limit), and fails startup rather than silently treating the legacy BMP catalogue as a complete map inventory.
2. **XMAP inventory gap:** The current `Authorities/03_GEOMETRY/MAPS/catalogue.json` does not enumerate XMAP archive filenames. Removing the Contents API request without replacing its inventory function would therefore lose dynamic XMAP discovery. Existing XMAP parsing, validation, collision checks, and registration must remain intact.
3. **Branch-resolution contract:** The World Branch Streaming dossier documents resolving a selected branch through the GitHub Commits API to a 40-character commit SHA, then importing the runtime from that immutable revision. Replacing this request must preserve immutable commit pinning and source consistency.

**Proposed resolution for review:** introduce a generated, public source-index manifest containing the repository branch names and their resolved commit SHAs, together with the XMAP archive inventory for each relevant map source. A GitHub Actions workflow would maintain the manifest as repository refs and map archives change. The browser would read the manifest without GitHub REST API authentication, resolve the selected branch to its recorded immutable SHA, and discover XMAP archives from the recorded inventory.

**Scope impact:** This proposal adds a generated manifest and a GitHub Actions workflow to the files in scope. It is an architectural addition beyond the original ticket's direct file list.

**Authorization update:** The user subsequently approved the generated source-index manifest and GitHub Actions workflow on 2026-12-30, retaining the restrictions against new branches and destructive processes. Implementation proceeded within that approved scope.


## Implementation log

**Logged:** 2026-12-30 12/30/2026, 01:15:30 PST (UTC−08:00)

- Updated root `index.html` to read `source-index.json`; browser-side GitHub Branches and Commits API requests removed.
- Updated `Authorities/00_CORE/CORE_ENTRY.js` to require the manifest-provided immutable map-source commit and XMAP inventory; browser-side Contents API directory discovery and fallback removed.
- Added the generated source index and Actions workflow. The workflow is scoped to pushes/manual dispatch on the existing `Performance/garbage-collection` branch; it does not create or switch branches.
- Updated CORE and World Branch Streaming documentation and root changelog.
- CORE_ENTRY version: **1.9.208**.
- Static source validation: source-index generation succeeded; automated syntax/manifest validation is in progress. Browser runtime and published-page verification remain pending.


**Verification update:** The source-index workflow completed successfully on 2026-12-30. The generated JSON parses and contains all seven verified branch names and immutable runtime/map-source SHA fields. The workflow discovered the Designer XMAP archives and recorded the Performance-to-Designer map-source pairing. `feature/combat-runtime-prototype` has no MAPS directory and is now explicitly rejected before runtime import; no alternate map source is silently substituted. Repository CI for the CORE_ENTRY commit completed successfully. Published-page browser console, dynamic import, and full map-registration checks remain unverified.


**Final static verification update:** The latest source-index workflow run completed successfully. Its validation step passed for the inline root entry script, CORE_ENTRY module syntax, and JSON parsing. The generation step completed and refreshed the seven-branch inventory. The manifest records the Performance runtime code revision and pins its map data to the Designer/map-suite revision. The source-index refresh commit itself is metadata-only; the Performance runtime SHA intentionally points to the immediately preceding code revision to avoid a self-referential commit SHA. The repository's Gameplay/Hostile/World/Battle/Runtime/Interact UI/UX CI run for CORE_ENTRY **1.9.208** also passed. Live published-page startup, network inspection, and actual map registration remain unverified.


**Documentation audit:** Updated the older CORE map-source paragraph and World Branch Streaming implementation sections so they no longer describe the retired browser Branches/Commits API flow or the old sessionStorage resume behavior. The dossier now explicitly distinguishes the updated Performance branch from the unchanged `main` entry shell. Logged 12/30/2026, 01:21:17 PST (UTC−08:00).
