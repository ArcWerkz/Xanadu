# Repair Ticket — Major Fix

**Date:** 2026-12-30  
**Area:** Published browser page / source and map loading  
**Status:** Open — repair scope recorded; implementation not yet performed  
**Target branch:** `Performance/garbage-collection`

## Problem

The published Xanadu page cannot reliably resolve repository branches. The browser console reports HTTP 403 responses while requesting the GitHub branches and commits APIs. When branch discovery fails, the selector falls back to only `main` and `Performance/garbage-collection`, even though the repository currently has seven branches.

Map startup also depends on the GitHub Contents API to enumerate XMAP archives. This creates a second REST API dependency that can prevent map registration when the API request is unavailable.

## Required repairs

### 1. Root `index.html` — branch discovery and selection

- [ ] Remove the browser dependency on `api.github.com/repos/ArcWerkz/Xanadu/branches` for branch-list population.
- [ ] Populate the selector with all seven currently verified repository branches:
  - `Data/Hero`
  - `Designer/map-suite`
  - `Performance/garbage-collection`
  - `backup/pre-destructible-false-object-check-2026-12-29`
  - `feature/combat-runtime-prototype`
  - `feature/dungeon-direction-handles`
  - `main`
- [ ] Preserve branch names exactly, including slashes.
- [ ] Retain the current branch-selection interface and useful error reporting.
- [ ] Remove the browser dependency on the GitHub commits API for resolving branch SHAs.
- [ ] Resolve the selected branch to an immutable commit using a credential-free mechanism that works in the published browser page.
- [ ] Preserve the purpose of `runtimeState.sourceCommit`.
- [ ] Keep runtime module imports pinned to the resolved commit.

### 2. `Authorities/00_CORE/CORE_ENTRY.js` — map discovery

- [ ] Remove the GitHub Contents API directory-listing dependency for XMAP archive discovery.
- [ ] Establish a reliable, credential-free way to discover available XMAP archives. The current map catalogue does not enumerate archive filenames, so this discovery mechanism must be specified rather than assumed.
- [ ] Preserve existing XMAP parsing and validation.
- [ ] Preserve map catalogue and dungeon registration behavior.
- [ ] Preserve legacy BMP and sidecar map formats.
- [ ] Keep map-source selection separate from runtime-source selection.

### 3. Source consistency

- [ ] Keep the selected runtime branch and its resolved commit identifiable.
- [ ] Preserve the existing `Performance/garbage-collection` → `Designer/map-suite` map-source relationship.
- [ ] Prevent accidental mixing of runtime code and map data from unintended sources.
- [ ] Keep public-source loading credential-free.

## Verification requirements

- [ ] Verify all seven branch options are available.
- [ ] Verify each branch resolves to the correct immutable commit.
- [ ] Verify runtime modules load from the selected commit.
- [ ] Verify map catalogue and XMAP archive discovery/registration.
- [ ] Verify legacy BMP and sidecar map loading.
- [ ] Inspect browser console errors and failed network requests on the published page.
- [ ] Update the relevant repository dossier/authority documentation and changelog to reflect the implemented behavior.
- [ ] Audit documentation against the resulting code and runtime behavior.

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
- Relevant existing documentation/dossier and changelog files, identified during implementation.

## Implementation note

This ticket records the repair scope only. The XMAP archive discovery strategy remains an implementation decision that must be checked against the repository's existing specifications before code is changed.
