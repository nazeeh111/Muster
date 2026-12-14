# Verification

## Current source · 0.2.2-dev.1

Run `npm test` from a fresh checkout. The December 14 local run passed 77 tests with Node 24.14.0. An out-of-order worker regression reopens a preview before the previous close event and checks the saved volunteer and retained lock. The suite includes 160 small comparisons against independently enumerated edits, 90 named-block objective and capacity checks, and 120 timed objective checks. [The pantry test](../tests/pantry.test.js) checks all three alternatives against the README, the original saved proposal and the Saturday CSV.

For the [Chrome check](../CONTRIBUTING.md#browser-check), start at **Compare 3 options**. Switch to Cy on Saturday and press Escape. Check that focus returns and coverage remains 4/5. Reopen, save the confirmed change, then undo and recalculate. The reference stays unchanged and Bob stays locked. Below 761 CSS pixels the position, role, comparison and actions share a stacked row. Inspect 320, 390, 768 and 1440 pixel captures from the workflow for the exact revision under review. A local DOM replay exercised the handlers with a simulated worker boundary. That check cannot establish rendered layout, browser focus behavior or assistive technology support.

### Cost of comparing edits

Run `node tests/compare-benchmark.mjs`. This synthetic workload fills 63 of 64 positions across 16 blocks and 32 people. Each person lacks one block of availability. One cap is 1 and the other 31 are 2. The [benchmark](../tests/compare-benchmark.mjs) checks **the identities** of all 32 useful cap increases against both algorithms on every run. Adding availability cannot raise coverage when the sum of caps is already exhausted.

The JSON gives wall-clock milliseconds for a single solve with residual analysis and for a sweep of all 64 variants, including cloning and solving each. Both use the current version. This compares two ways to find the same options. It does not measure a speedup over an earlier release, isolate worker startup or bound performance on other inputs or devices. The script reports sample counts, minimum, median and maximum without imposing a time threshold.

In the independent [overlapping distribution regression](../tests/timed-solver.test.js), 12 driver positions share six drivers, and seven additional people qualify for one support position. The previous solver at `d346fe5` exhausted a synthetic 5,000-tick budget. The current solver proves coverage of 7/13 with two reads of the injected clock, one at startup and one at the root. **Clock reads count search progress, not milliseconds.** Other intervals may still require branching or exhaust the budget.

## Historical checks

The following sections describe their own revisions, layouts and test counts. They are retained as evidence of earlier behavior.

The v0.2.1 interface pass retained all 31 passing tests and unchanged scheduling algorithms. Chrome checks covered the compact desktop worksheet, the 2/3 timed whole-rota limit, the named-block subset limit and full-coverage branch, and an actual search-limited 24/64 proposal. The unproven branch says **Not proven optimal**, shows feasible coverage, and omits maximum-coverage and minimum-unfilled claims. At 390×844 the table scrolls horizontally within its own region using the keyboard; endpoint inputs stack, complete intervals wrap, and editor actions remain reachable by vertical scrolling. Neutral colors, compact headings and numeric facts replace the former decorative panels and repeated descriptions.

Local work on September 29, 2026, macOS arm64, Node 24.14.0: **31 Node tests passed** after adding explicit-offset timestamps, v1/v2 validation, timed-lock overlap checks, timed CSV output, timed search and a release module-graph check. The six timestamp tests also passed with `TZ=Pacific/Auckland`, checking that host timezone does not change parsed instants. Model tests cover required endpoints on every v2 block, invalid dates and reversed intervals, overlapping locks, allowed adjacency, and conflicting references that remain valid repair inputs. CSV tests cover exact endpoints on assigned and unfilled positions while retaining the v1 header. Timed solver tests cover overlap chains, locks, cross-day intervals, timeout labeling, objective order, and 120 seeded tiny cases against independent exhaustive enumeration. An independent integration review found no blockers and separately ran the then-current 30-test suite; a focused review also checked the later versioned module graph and ran its new release test. The historical CI run below belongs to v1.

Chrome acceptance of the timed release:

- The synthetic Early 09:00–10:00, Bridge 09:30–10:30, Late 10:00–11:00 chain with one eligible Alex and an Early lock filled Early and Late, leaving Bridge unfilled. The UI reported whole-rota demand 3, maximum coverage 2 and deficit 1, without a named-block subset certificate.
- Locking Late succeeded. Changing its start to 09:45 was rejected for overlapping locks; the editor retained the invalid draft and the saved model retained Late's 10:00 start and both locks.
- Actual downloaded project JSON preserved the exact offset endpoints and locks. Importing that download, then reloading, restored the same 2/3 proposal. Actual timed CSV contained all three rows and seven columns, including both endpoints for the unfilled Bridge position.
- A 64-position, 16-block, 12-person staircase fixture reached the worker's search budget and returned 24 assignments labeled **Best found, not proven optimal** with **Search limit reached** and no shortage certificate. An independent check of its downloaded CSV verified role eligibility, availability, caps and pairwise interval feasibility. This observed case does not establish a portable performance bound; the outer eight-second stop path was not forced in this acceptance pass.
- At 390×844, endpoint inputs stack so the complete date and minute time fit. The selected block's full interval wraps below its native selector and updates on selection. Availability labels show complete intervals. The time editor scrolls vertically within the viewport and has no horizontal overflow.

Acceptance also exposed an upgrade mismatch on a reused local origin: the applied, exported v2 chain incorrectly showed 3/3 while the exact downloaded input returned 2/3 in the current Node solver and a fresh Chrome origin. The HTTP-served solver bytes matched local source; older-origin requests showed no worker/solver fetch. This supports a cached older worker graph as the cause, although the stale cached bytes were not extracted. All browser module imports and the worker URL now carry the same release version. Ordinary reload on the previously failing origin restored 2/3, with versioned worker and solver requests observed. The release test traverses the actual entry and worker graphs, checking version consistency and file resolution.

Local work on September 27, 2026, macOS arm64, Node 24.14.0:

- 11 Node tests passed. The seeded tiny-case test independently enumerates feasible assignments and compares the complete objective tuple and shortage-subset capacity.
- An independent reviewer ran 600 additional mixed-role/block cases with valid multiple locks against exhaustive enumeration, checked deterministic repeats, and found no objective/capacity discrepancy in that sample.
- A dense synthetic case with 32 people, 16 blocks and 64 positions completed locally in approximately 18 ms. A 64-position single-block shortage completed in approximately 16 ms. These are small feasibility observations, not a portable performance benchmark.
- A fresh review found advanced JSON drafts were overwritten on result rendering. The bug was reproduced in Chrome and a separate DOM harness. Draft retention, explicit discard/apply, worker-completion and model-change handling, and navigation protection were then checked. The harness used an existing local happy-dom installation; it is not part of the dependency-free project test suite.
- Chrome desktop: initial pantry example covered 4/5 and explained demand2/capacity1; adding Cy's Saturday availability yielded 5/5 with the Bob lock retained. Reload restored saved inputs and recalculated. Recalculation retained an unapplied JSON draft after the fix.

- The in-page asynchronous confirmation paths were independently checked for approval-before-mutation and cancellation preserving drafts, stored data, and nested editors.
- Chrome exported the repaired project and assignment CSV. The actual downloaded JSON retained Cy's Saturday availability and Bob's lock; CSV parsed as a header plus five assignments. Cancelling example replacement preserved the repaired model, approving replacement restored the shortage, and importing the actual downloaded repaired project restored full coverage.
- At 390×844, the staffing table stays within a horizontally scrollable region. It receives keyboard focus and ArrowRight scrolls it. The final desktop layout opens directly on the worksheet. This is not an accessibility certification. Captured console errors were from an installed browser extension, not the application origin.

- Chrome rejected an imported duplicate-key JSON file with an explicit error while retaining the repaired five-position proposal and its lock.

[GitHub CI 36339990912](https://github.com/nazeeh111/Muster/actions/runs/36339990912) passed on `98a3e052d13dfb096dec4d96fd8ada3b679cfc7b`: both Node 22 and 24 ran all 11 tests and browser-module syntax checks. The public GitHub Pages deployment of that revision was exercised in Chrome: the initial 4/5 shortage displayed Ada's remaining capacity and per-block limits; editing Cy's Saturday availability produced 5/5 and retained Bob's lock. Module and worker paths worked under `/Muster/`. Subsequent source formatting does not change the scheduling contract.

These checks do not establish universal solver correctness, accessibility compliance, real-world volunteer availability or suitability for labor-law scheduling. The September 27 browser and CI checks covered disjoint named blocks. Browser storage is neither encrypted storage nor a durable backup.


## Workspace and local-session pass (2026-11-16)

At that revision, the README image was an actual 1280 × 720 native browser capture of the synthetic pantry example. Four of five positions are filled; the two driver positions form a subset with maximum coverage one, so Deliver parcels remains unfilled. The prior timed-rota image was preserved with the task evidence.

At that revision, a native browser check changed Cy's Saturday availability and recalculated five of five positions while retaining Bob's lock. A project JSON was exported, an earlier project imported and recalculated four of five, and the exported project imported back and recalculated five of five. The downloaded assignment CSV contained five rows, including the locked Bob assignment. Keyboard checks retained Calculate focus after completion and Edit Cy focus after Save and Escape. These checks use synthetic data and cover the exercised paths, not every scheduling case or assistive technology.

Native phone layout checks at 320 and 390 CSS pixels kept the project menu and its actions within the viewport. An attempted phone screenshot had a mismatched physical capture width and is not used as visual evidence. The local `npm test` suite passed 59 tests, including generation-guarded saves, async confirmations, worker startup failure and controlled focus lifecycle cases. Browser storage and Web Locks remain subject to the limitations in the README; project export is the backup route.
