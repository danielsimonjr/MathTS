# MathTS TODO

Generated: 2026-01-13
Updated: 2026-08-30 (#7 COMPLETE; #8 Risch L1–L3 COMPLETE; #9 spheroidal SHIPPED. Remaining open items are human-blocked: fork publishes, NPM_TOKEN/OIDC, first-party typed-function/workerpool ADR.)
Location: relocated to repo root in 2026-05-23 (was `docs/refactoring/TODO.md`)

> **See [`ROADMAP.md`](ROADMAP.md) for the forward-looking plan.** This file is the
> working tracker + completed-work history; the queue below is the live short list.

## 🔜 Active / Pending (top of queue — reconciled 2026-07-09 against the live tree)

- [x] 2026-12-25 · #3020 wave 7 (compat) merge 7. Merged `origin/main` (`c7b1a97d0`, the wave-7
      assembly pages, PR #3092) into this branch as a union: `CATEGORIES` and
      `PACKAGE_ROOT_PAGED_CATEGORIES` now hold the five assembly pairs beside the four compat
      pairs, the four matrix pairs, `gpu/(root)`, the seven core pairs, the three plot pairs
      (with the exported `PLOT_PACKAGE_ROOT_PAGED_CATEGORIES` guard limited to them) and
      `autograd/(root)`; `selectedFunctions` keeps the branch's kind-gated `loadPublicApiEntries`
      and pass-3 alias rule beside main's `packageRootPagedNames` committed-list gate — pass 2
      walks the `resolveUnresolvedRecord` output and applies both the
      names-file gate and the wave-7 sibling owner gate, so compat's cross-package
      `create`/`factory` pages beside core's hold, and pass 3 reads the alias-kind column.
      The layout allowlist is the order-insensitive per-key union of both sides (248 keys, one
      entry per key: the six-pair `(root)` entry and the `c`/`e` bucket entries hand-merged, the
      assembly buckets of main added, the branch's compat entries kept, 0 stale paths). Layout
      pin 0 errors. `docs/api/API.md` keeps every detail link main serves (per-path occurrence
      audit vs `origin/main`: 6,941 unique paths, 0 dropped; the two count shifts are compat's
      `create`/`factory` rows moving to their own compat pages through the documented sibling
      exception — `core/factory-substrate/c-r/factory.md` 2 → 1,
      `core/typed-function/c-t/create.md` 3 → 2) and gains the 15 compat links (6,941 → 6,956
      unique). Gates: generator `--check`, generator suite 40/40, doc-test 5/5, API index
      `--check` (12,435 entries), layout 0 errors, `docs:code-check` 0 MUST, prettier clean on
      every changed tools file. `bun.lock` stays at blob
      `57f50cd93847030113214cf4a04418e160e25894`.
- [x] 2026-12-25 · #3020 wave 7 (compat) merge 6. Merged `origin/main` (`849be35fd`, the wave-7
      plot pages) into this branch as a union: `CATEGORIES` and `PACKAGE_ROOT_PAGED_CATEGORIES` now
      hold the four compat pairs beside the four matrix pairs, `gpu/(root)`, the seven core pairs,
      the three plot pairs (with the exported `PLOT_PACKAGE_ROOT_PAGED_CATEGORIES` guard limited to
      them) and `autograd/(root)`; `selectedFunctions` keeps the branch's kind-gated
      `loadPublicApiEntries` and pass-3 alias rule beside main's two-pass `pagePairIndex` gate,
      prose-carry `writePage` and the plot `create*` exception (`listedAnywhere`), and the compat
      pairs keep their cross-package `create`/`factory` pages beside core's through the wave-7
      sibling exception. `pageHref` unites the branch's `<pkg>|<name>` package-unique key and
      lexicographically-last plain-name fallback with main's plot package-root guard, the multi-page
      `PageIndexMap.pages` rule and the canonical-record fallback. `docs/api/API.md` keeps every
      detail link main serves (per-path occurrence audit vs `origin/main`: 6,565 paths, 2 count
      shifts are compat's `create`/`factory` rows moving to their own compat pages through the
      documented sibling exception; main's own rows keep their links — 6,565 → 6,580 unique paths,
      +15 compat). Gates: generator `--check`, generator suite 38/38, doc-test 5/5, API index
      `--check` (12,435 entries), API-index unit tests 17/17, layout 0 errors, `docs:code-check`
      0 MUST, prettier clean on every changed tools file. `bun.lock` stays at blob
      `57f50cd93847030113214cf4a04418e160e25894`.
- [x] 2026-12-25 · #3020 wave 7 (compat) merge 5. Merged `origin/main` (`fcf714d29`, the wave-7 autograd pages) into this branch as a union: `CATEGORIES` and `PACKAGE_ROOT_PAGED_CATEGORIES` hold the compat pairs beside matrix, gpu, core and now `autograd/(root)`; the two-pass `selectedFunctions` (pages-tree `pagePairIndex` gate, kind-gated `loadPublicApiEntries`, pass-3 alias rule), main's prose-carry `writePage` and main's `pageHref` canonical-record API-index fallback compose unchanged. `docs/api/API.md` keeps every detail link of both parents (per-path occurrence audit vs origin/main: 0 dropped; the one count change is compat's `factory` alias linking its own committed page, the documented cross-package sibling exception), the 5 autograd links among them; the compat links hold 19 rows. The layout allowlist needed no change (layout 0 errors, the `f-v` bucket is unique and needs no entry). Gates: generator `--check`, generator suite 36/36, doc-test 5/5, API index `--check` (12,435 entries), layout 0 errors + flat-dir pin, `docs:code-check` 0 MUST, prettier clean on every changed tools file. `bun.lock` stays at blob `57f50cd93847030113214cf4a04418e160e25894`.
- [x] 2026-12-25 · #3020 wave 7 (compat) merge 4. Merged `origin/main` (`d8acc34fa`, the wave-7 matrix pages) into this branch as a union: main's four matrix `PACKAGE_ROOT_PAGED_CATEGORIES` pairs, main's CATEGORIES `matrix/backends` entry, main's `pagePairIndex` still-unlinked gate and its prose-carry `writePage`, beside this branch's four compat pairs, `loadPublicApiEntries` kind gate and pass-3 alias rule. The two gates compose with the one wave-7 sibling exception (`create` and `factory` keep their cross-package pages beside core's, because a same-named page of another `PACKAGE_ROOT_PAGED_CATEGORIES` pair does not make the name detailed elsewhere); `selectedFunctions` gains the `apiEntries` parameter so pass 3 reads the kind column without re-reading the index, and every check is green: generator unit tests 35/35, doc-test 5/5, generator `--check`, API index `--check` (12,435 entries), layout 0 errors (no allowlist move), `docs:code-check` 0 MUST, prettier clean on the changed tools files; `docs/api/API.md` keeps every detail link of origin/main (6,552 links, 0 lost) plus the compat links.
- [x] 2026-12-25 · #3020 wave 7 (compat). Mathematica-style reference pages for the 15 compat package-root names of `.w7-unlinked-compat.txt` under `docs/reference/functions/compat/`: `create` (1 page in `(root)`), the 12 `factories` pages (the fraction bridges and their two deprecated aliases, the `_` type guards, `compile`, `evaluateWithOptions`, `parserWithOptions`, and the `factory` re-export alias whose declaring record is classified `alias` with kind `function`), `isCompatFractionValue` (1, `fraction`) and `expm` (1, `linear-algebra`), each with a Details section grounded in the real implementation and runtime-verified `// =>` values. The generator selects the four pairs through `PACKAGE_ROOT_PAGED_CATEGORIES`, gated on `docs/api/API.md` listing the name (new `loadPublicApiEntries` kind reader: only `function` and `type-guard` rows page, so the compat class and function aliases listed as `alias` rows take no page) and on the name having no page from an earlier wave (the functions-export sibling rule), pinned by four new unit tests with the per-category counts; the doc-test scope gains the compat namespace (`compat` plus its exports spread first, so no earlier-wave example changes its binding). The layout allowlist gains the `compat` key and extends `(root)`, `c`, `e`, `factories`, `fraction`, `i` and `linear-algebra`. Gates: doc-test 5/5, layout 0 errors (pin 32/32), exactcase 6,553 pages bad links 0, allowpaths dropped 0, API index `--check` 12,435 entries with 15/15 compat links, generator `--check`.
- [x] 2026-12-25 · #3020 wave 7 (typed-function) merge 9 with origin/main (`083512253`, the workbook wave, PR #3130). Union merge onto docs/function-pages-wave7-typed-function: the 19 typed-function pages keep their prose and their 19 new `docs/api/API.md` detail links (7,114 unique paths; 0 of main's 7,095 lost), `packages/typed-function/(root)` stays in `CATEGORIES`/`PACKAGE_ROOT_PAGED_CATEGORIES` beside main's four workbook pairs, the generator test's outside-length pin reconciles at 6,323 (main's 6,304 + the 19 typed-function pages), and the layout allowlist resolves one entry per key with 257 keys — the `(root)` entry documents nine packages and `forbiddenPaths`/`baseline`/`flatDirectoryExceptions` keep their shape. `CHANGELOG.md` stays byte-equal to `origin/main`; `bun.lock` stays at blob `57f50cd93847030113214cf4a04418e160e25894`. Gates: generator `--check`, generator suite 46/46, doc-test 6/6, API index `--check` (12,435 entries), layout 0 errors, runner pin, `docs:code-check` 0 MUST, prettier clean on every changed tools file.

- [x] 2026-12-25 · #3020 wave 7 (typed-function) merge 8 with origin/main (`950432782`, the statistics-kernels wave, PR #3097; on top of the expression #3096, parallel #3095, parallel-workerpool #3093 and plot/autograd `849be35fd`/`fcf714d29` waves). Union merge onto docs/function-pages-wave7-typed-function: every conflict resolved as a union — `CATEGORIES` and `PACKAGE_ROOT_PAGED_CATEGORIES` keep the branch's `packages/typed-function/(root)` beside all of main's pairs (assembly, parallel, expression, plot, autograd, matrix, gpu, statistics kernels), the two-pass `selectedFunctions`, the listed-name gate with the functions-listing exception, the prose-carry `writePage`, `pagePairIndex`, `resolveUnresolvedRecord` and the runner pin stay. The outside-length pin reconciles at 6301 (main's 6282 + the 19 typed-function pages). The layout allowlist's `(root)` entry documents eight packages (geometry, matrix, gpu, parallel, assembly, autograd, statistics, packages/typed-function); main's moved-page states kept (scalar-tree `d-r`→`d-s`, descriptive-measures `a-c`→`_-c`, hand-written prose carried on every moved page; the stale `a-c`/`d-r` paths gone). `docs/api/API.md` keeps every detail link of both parents (0 of main's 7,073 `reference/functions/` links lost, 19 typed-function links added, 7,092 unique; the moved pages link at their new paths only). CHANGELOG.md stays byte-equal to origin/main; bun.lock stays at blob `57f50cd93847030113214cf4a04418e160e25894`. Gates: generator `--check`, generator suite 46/46, doc-test pass, API index `--check` (12,435 entries) + 20/20 tests, layout 0 errors, runner pin pass, `docs:code-check` 0 MUST, prettier clean on every changed tools file. Fragment: `changelog-fragments/2026-12-25-function-pages-wave7-typed-function.md`.
- [x] 2026-12-25 · #3020 wave 7 (typed-function) merge 7 with origin/main (`c7b1a97d0`, the wasm wave, PR #3092). Union merge onto docs/function-pages-wave7-typed-function: the typed-function rows, generator rules, tests and fragment of this branch kept, and everything main carries — the five assembly pairs and their 286 pages, the committed `tools/function-pages/package-root-paged-names.json` and the `PACKAGE_ROOT_PAGED_NAMES_FILE` gate, `resolveUnresolvedRecord` and its tests, and the docs-only runner pin. The outside-length pin reconciles at 6191 (main's 6172 + the 19 typed-function pages). The layout allowlist's `(root)` entry documents six packages (geometry, matrix, gpu, autograd, assembly, packages/typed-function) and keeps the branch's `packages` and `typed-function` entries; 0 duplicate keys. `docs/api/API.md` keeps every detail link of both parents (0 of main's 6,942 `reference/functions/` links lost, 19 typed-function links added). bun.lock stays at blob `57f50cd93847030113214cf4a04418e160e25894`. Gates: generator `--check`, generator suite 38/38, doc-test 5/5, API index `--check` (12,435 entries), layout 0 errors + pin 32/32, runner pin 18/18, `docs:code-check` 0 MUST, prettier clean on every changed tools file.

- [x] 2026-12-25 · #3020 wave 7 (typed-function) merge 6 with origin/main (`849be35fd`, the plot wave, PR #3091). Union merge onto docs/function-pages-wave7-typed-function: the typed-function rows, generator rules, tests, layout-allowlist entries and fragment of this branch kept, and everything main carries — the three plot pairs `charts`, `three` and `render` and their 24 pages, `functions/numeric` gaining `createMesh`/`createSpace` beside the `c-1`→`c-2` move of `cubature`/`cumulativeSimpson` with hand-written prose kept, the `PLOT_PACKAGE_ROOT_PAGED_CATEGORIES` guard limited to the plot pairs, `autograd/(root)` in `CATEGORIES` and `PACKAGE_ROOT_PAGED_CATEGORIES`, the `pageHref` canonical-functions-export fallback, the four matrix pairs and their rules, the two-pass `selectedFunctions`, prose-carry `writePage` and the statistics listed-name gate. The layout allowlist keeps main's plot, `c-2` and autograd entries beside the branch's `(root)`, `packages` and `typed-function` entries; no allowlist edit the layout check asked for. `docs/api/API.md` keeps every detail link of both parents (only the 19 lines of the typed-function section differ from `origin/main` — each `typed-function.md` fallback link replaced by its detail link; 0 of main's `reference/functions/` links lost). The outside.length pin reconciles at 5905 (main's 5886 + the 19 typed-function pages). bun.lock stays at blob `57f50cd93847030113214cf4a04418e160e25894`. Gates: generator `--check`, generator suite 36/36, doc-test 5/5, API index `--check` (12,435 entries), layout 0 errors, `docs:code-check` 0 MUST, prettier clean on every changed tools file.

- [x] 2026-12-25 · #3020 wave 7 (typed-function) merge 5 with origin/main (`fcf714d29`, the autograd wave, PR #3090). Union merge onto docs/function-pages-wave7-typed-function: the typed-function rows, generator rules, tests, layout-allowlist entry and fragment of this branch kept, and everything main carries — the autograd/(root) pages, `autograd/(root)` in `CATEGORIES` and `PACKAGE_ROOT_PAGED_CATEGORIES`, main's layout-allowlist autograd path, the `pageHref` canonical-functions-export fallback, the four matrix pairs and their rules, the two-pass `selectedFunctions`, prose-carry `writePage` and the statistics listed-name gate. The layout-allowlist `(root)` entry now documents five packages (geometry, matrix, gpu, autograd, packages/typed-function). `docs/api/API.md` keeps every detail link of both parents (0 of main's 10,394 `reference/functions/` link lines lost, 19 typed-function links added, 10,413 total; 0 of the branch tip's lost). The outside.length pin reconciles at 5882 (5863 + the 19 typed-function pages). bun.lock stays at blob `57f50cd93847030113214cf4a04418e160e25894`. Gates: generator `--check`, generator suite 34/34, doc-test 5/5, API index `--check` (12,435 entries), layout 0 errors, `docs:code-check` 0 MUST, prettier clean on every changed tools file.
- [x] 2026-12-25 · #3020 wave 7 function pages, typed-function. Mathematica-style reference pages for the 21 public package-root names of `@danielsimonjr/mathts-typed-function` under `docs/reference/functions/packages/typed-function/(root)/b-p/`: the generator pages the `packages/typed-function/(root)` pair through the `PACKAGE_ROOT_PAGED_CATEGORIES` surface and skips the eleven type-guard names (`isArray`, `isBigInt`, `isBoolean`, `isFunction`, `isInteger`, `isNaN`, `isNull`, `isNumber`, `isObject`, `isString`, `isUndefined`) another package's functions-export surface already pages (unit-tested), so no committed page elsewhere loses its API-index link. Every page carries a specific Details section, Examples whose `// =>` values are checked against the built packages (typed-function `create`/`typed` examples run against the vendored dispatcher semantics, verified identical for the core-bound scope names), and a `## See Also` section of exact-case relative links. Gates: doc-test 5/5, generator tests 29/29, `tools/function-pages` node tests, async-samples, generator `--check`, API index `--check` (12,435 entries), layout 0 errors + allowlist tests 32/32, `docs:code-check`, cast budget, prettier and oxlint clean, exact-case links 0 bad, `bun.lock` restored to `57f50cd9`.
- [x] 2026-12-25 · #3020 wave 7 (typed-function) merge 4. The branch merged origin/main (d8acc34fa, the matrix lane) into docs/function-pages-wave7-typed-function; every conflict resolved as a union. Root-cause fix the merge surfaced: `pagePairIndex` derived a page pair from the first two path segments, which misread the pages of a nested package (`packages/typed-function/(root)` read as `packages/typed-function`) and made the still-unlinked gate skip all 19 typed-function records; the index now takes every directory before the bucket. Gates: generator --check, generator tests 33/33, doc-test 5/5, API index --check (12,435 entries, 0 of main's reference/functions links lost, 19 typed-function links added), layout 0 errors (no allowlist edit needed), `docs:code-check` 0 MUST, prettier clean on every changed tools file, bun.lock at blob 57f50cd9.
      [x] 2026-12-25 · #3020 wave 7 statistics-kernels merge 9 with origin/main (`9a26d944f`, the wave-7 expression pages, PR #3096, on top of the parallel pages, PR #3095). Resolved as a union on both conflicts: TODO.md (union of rows), and the generator test takes main's `a package-root record is skipped when another package exports the same name` test beside this lane's subpath-listing and `listedForPackage` tests, unions the `PUBLIC_API_ONLY_CATEGORIES` JSDoc pair list (expression pairs now named) and recomputes the `outside.length` pin at 6,282 (6,250 main-side + the 32 package-root pages of the five expression pairs; main's 6,278 + this lane's 4 kernels pages). The merged `CATEGORIES`/`PACKAGE_ROOT_PAGED_CATEGORIES` hold the statistics, expression, parallel, plot, matrix, assembly, gpu, core and autograd pairs; main's two-pass `selectedFunctions`, cited `PACKAGE_ROOT_PAGED_NAMES_FILE` gate, `resolveUnresolvedRecord`, listed-name gates, `pagePairIndex` gate, `PLOT_PACKAGE_ROOT_PAGED_CATEGORIES` guard, prose-carry `writePage` and canonical-record API-index fallback all stay (verified present after the auto-merge). The 11 scalar-tree pages main moved `d-r` → `d-s` sit at their moved paths with hand-written prose after `<!-- END GENERATED -->` (byte-verified); the 23 `descriptive-measures` pages main linked under `a-c` re-link at this lane's `_-c` paths, each prose-verified (0 of main's 6,948 unique `reference/functions/` detail links lost, 28 gained — 23 re-targeted `_-c` paths, the 4 kernels pages, 1 statistics `/(root)` index link). `CHANGELOG.md` equals origin/main's blob (`34d1efe76`); `bun.lock` stays at blob `57f50cd93847030113214cf4a04418e160e25894`; the 44 escaped-quote occurrences of the merged layout allowlist equal main's (no spread). Gates: generator `--check`, generator suite 44/44, doc-test 5/5, API index `--check` (12,435 entries) and 20/20 tests, docs-only-runner tests 18/18, layout 0 errors + pin 32/32 (allowlist needed no change), `docs:code-check` 0 MUST, prettier clean on every changed `tools/` file.
- [x] 2026-12-25 · #3020 wave 7 (workbook) merge 9 with origin/main (`950432782`, the wave-7 statistics-kernels pages, PR #3097). Union merge on branch `docs/function-pages-wave7-workbook`: keeps this branch's four workbook pairs in `CATEGORIES`/`PACKAGE_ROOT_PAGED_CATEGORIES` and their 25 hand-prose pages, and keeps main's two `statistics` pairs (`(root)` + `descriptive-measures`) with the `a-c` → `_-c` re-bucketing of the 22 re-targeted descriptive-measures pages and the four new kernels pages (`_kendallTauCore`, `centralMoment`, `kendallPExact`, `kendallShouldUseExact`), plus whole wave-7 set (five assembly, five expression, four parallel, four matrix, seven core, three plot, `gpu/(root)`, `autograd/(root)` pairs) and every generator/API-index feature (two-pass `selectedFunctions`, `PACKAGE_ROOT_PAGED_NAMES_FILE` gate, `resolveUnresolvedRecord`, the three listed-name gates, `pagePairIndex`, `PLOT_PACKAGE_ROOT_PAGED_CATEGORIES`, prose-carry `writePage`, the canonical-record API-index fallback). The generator test's `outside.length` pin recomputes at 6,304 (main's 6,282 + the 22 workbook package-root pages). The layout allowlist unions the `(root)` entry to eight packages and the `a-t` entry to four bucket paths (one entry per key, no duplicate JSON keys); the stale `descriptive-measures/a-c` path stays gone; check-layout reports 0 errors and the layout pin 32/32 (allowlist needed no further change). `docs/api/API.md` keeps every detail link of main (0 of main's 6,953 unique detail links lost against origin/main after regeneration) and adds the 22 workbook links (6,975 unique paths). Gates on the merged tree: generator regeneration and `--check` green, generator suite 44/44, doc-test 6/6, API index `--check` (12,435 entries), layout 0 errors, layout pin 32/32, docs-only runner pin 18/18, `docs:code-check` 0 MUST, prettier clean on every changed `tools/` file, `bun.lock` at blob `57f50cd93847030113214cf4a04418e160e25894`, `CHANGELOG.md` equal to origin/main's blob `34d1efe76`.
- [x] 2026-12-25 · #3020 wave 7 (workbook) merge 8 with origin/main (`9a26d944f`, the wave-7 expression pages, PR #3096, which carries the parallel pages of #3093 and #3095). Union merge on branch `docs/function-pages-wave7-workbook`: keeps this branch's four workbook pairs in `CATEGORIES`/`PACKAGE_ROOT_PAGED_CATEGORIES` and their 22 hand-prose pages, and keeps main's expression pairs (including the 11 scalar-tree pages in their `d-s` buckets) and four parallel pairs, main's two-pass `selectedFunctions`, the statistics listed-name gate, prose-carry `writePage`, the `pagePairIndex` gate, the committed `PACKAGE_ROOT_PAGED_NAMES_FILE` gate and `resolveUnresolvedRecord`. The layout allowlist unions the `(root)` and `r` bucket entries (workbook AND parallel paths, one entry per key, no duplicate JSON keys). `docs/api/API.md` keeps every detail link of both parents (0 of main's 6,942 unique detail paths lost; the merged index has 6,963) and the API index holds 12,435 entries. Gates on the merged tree: generator regeneration and `--check` green, generator suite 38/38, doc-test 6/6, API index `--check` (12,435 entries), layout 0 errors, layout pin 32/32, docs-only runner pin 18/18, `docs:code-check` 0 MUST, prettier clean on every changed `tools/` file, `bun.lock` at blob `57f50cd93847030113214cf4a04418e160e25894`.
- [x] 2026-12-25 · #3020 wave 7 (workbook) merge 7 with origin/main (`c7b1a97d0`, the wave-7 wasm pages, #3092). Union merge on branch `docs/function-pages-wave7-workbook`: keeps this branch's four workbook pairs in `CATEGORIES`/`PACKAGE_ROOT_PAGED_CATEGORIES` and main's whole wave-7 set (the five assembly pairs with the committed `PACKAGE_ROOT_PAGED_NAMES_FILE` gate and `resolveUnresolvedRecord`, main's four matrix pairs, the gpu and seven core pairs, the three plot pairs with the exported `PLOT_PACKAGE_ROOT_PAGED_CATEGORIES` guard, the `autograd/(root)` pair with its API-index canonical-record fallback, and the two-pass `selectedFunctions` both parents share); the generator doc comments describe the whole set. `docs/api/API.md` keeps every detail link of both parents (10,563 on origin/main and 10,308 on the branch before regeneration; 0 lost either side, and regeneration is byte-equal to the merged tree). The layout allowlist merge had produced 86 duplicate JSON keys shadowing each other's paths; it is de-duplicated to 250 keys, one per letter bucket, paths path-unioned and reasons sentence-unioned. The `workbook/document` count pin reconciles to 16 (`topologicalSort` is paged by `functions/typed`; the pages root stays name-unique) and the outside-the-public-set pin to 6,194 (main's 6,172 + the 22 workbook pages). Gates on the merged tree: generator regeneration and `--check` green, generator suite 36/36, doc-test 6/6, API index `--check` (12,435 entries), layout 0 errors, layout pin 32/32, docs-only runner pin 18/18, `docs:code-check` 0 MUST, prettier clean on every changed `tools/` file, `bun.lock` at blob `57f50cd9`. Removed the corrupted `> > > > > > >` residue line a branch merge left in TODO.md.
- [x] 2026-12-25 · #3020 wave 7 (workbook) merge 5 with origin/main (`fcf714d29`, the autograd wave). Union merge of the autograd pages onto the workbook branch: `CATEGORIES` and `PACKAGE_ROOT_PAGED_CATEGORIES` hold the four workbook pairs beside the autograd pair, main's `pagePairIndex` gate, prose-carry `writePage` and the functions-statistics listed-name gate stand, and the API index keeps the canonical-functions-export fallback for `derivative`/`jacobian`. The outside-the-public-set expectation reconciles to 5,885 (5863 main + the 22 workbook pages), pinned in the test that now also asserts the 5 autograd names. Gates on the merged tree: generator regeneration and `--check` green, function-pages suite, doc-test, API index `--check`, layout 0 errors, `docs:code-check` 0 MUST, prettier clean on every changed `tools/` file, `bun.lock` at blob `57f50cd9`.
- [x] 2026-12-25 · #3020 wave 7 (workbook) merge 4. The branch merged `origin/main` (`d8acc34fa`, the wave-7 matrix pages) and reconciled the shared generator and tests as a union: the generator doc comments describe the whole wave-7 set (matrix package-root surface, gpu package root, the seven core pairs and the four workbook pairs), the per-category test pins keep main's `matrix/operations` 313 beside the workbook counts, the outside-the-public-set expectation is 5,880, and both `PACKAGE_ROOT_PAGED_CATEGORIES` members lists (workbook and matrix) stand. The layout allowlist keeps ONE `a-t` entry with the three bucket paths (statistics/matlab-procedures, matrix/types, workbook/document) — the merge had left two same-key JSON entries that shadowed each other. Gates on the merged tree: generator regeneration "up to date", function-pages suite 31/31, doc-test 6/6, generator `--check`, API index `--check` (12,435 entries), layout 0 errors, `docs:code-check` 0 MUST, prettier clean on every changed `tools/` file, `bun.lock` at blob `57f50cd9`.
- [x] 2026-12-25 · #3020 wave 7 statistics-kernels merge 9 with origin/main (`9a26d944f`, the wave-7 expression pages, PR #3096, on top of the parallel pages, PR #3095). Resolved as a union on both conflicts: TODO.md (union of rows), and the generator test takes main's `a package-root record is skipped when another package exports the same name` test beside this lane's subpath-listing and `listedForPackage` tests, unions the `PUBLIC_API_ONLY_CATEGORIES` JSDoc pair list (expression pairs now named) and recomputes the `outside.length` pin at 6,282 (6,250 main-side + the 32 package-root pages of the five expression pairs; main's 6,278 + this lane's 4 kernels pages). The merged `CATEGORIES`/`PACKAGE_ROOT_PAGED_CATEGORIES` hold the statistics, expression, parallel, plot, matrix, assembly, gpu, core and autograd pairs; main's two-pass `selectedFunctions`, cited `PACKAGE_ROOT_PAGED_NAMES_FILE` gate, `resolveUnresolvedRecord`, listed-name gates, `pagePairIndex` gate, `PLOT_PACKAGE_ROOT_PAGED_CATEGORIES` guard, prose-carry `writePage` and canonical-record API-index fallback all stay (verified present after the auto-merge). The 11 scalar-tree pages main moved `d-r` → `d-s` sit at their moved paths with hand-written prose after `<!-- END GENERATED -->` (byte-verified); the 23 `descriptive-measures` pages main linked under `a-c` re-link at this lane's `_-c` paths, each prose-verified (0 of main's 6,948 unique `reference/functions/` detail links lost, 28 gained — 23 re-targeted `_-c` paths, the 4 kernels pages, 1 statistics `/(root)` index link). `CHANGELOG.md` equals origin/main's blob (`34d1efe76`); `bun.lock` stays at blob `57f50cd93847030113214cf4a04418e160e25894`; the 44 escaped-quote occurrences of the merged layout allowlist equal main's (no spread). Gates: generator `--check`, generator suite 44/44, doc-test 5/5, API index `--check` (12,435 entries) and 20/20 tests, docs-only-runner tests 18/18, layout 0 errors + pin 32/32 (allowlist needed no change), `docs:code-check` 0 MUST, prettier clean on every changed `tools/` file.

- [x] 2026-12-25 · #3020 wave 7 statistics-kernels merge 8 with origin/main (`1e0796edd`, the wave-7 workerpool pages, PR #3093, and `104e003d0`, the wave-7 parallel pages, PR #3095). Resolved as a union on every conflict: the generator keeps this lane's `statistics/(root)` + `statistics/descriptive-measures` pairs beside main's four parallel pairs in `CATEGORIES` and `PACKAGE_ROOT_PAGED_CATEGORIES` (main's duplicate `parallel/workerpool` entry from the conflict hunk dropped — the pair already sat in the set), main's `PACKAGE_ROOT_PAGED_NAMES_FILE` gate, `resolveUnresolvedRecord`, the two-pass `selectedFunctions`, the listed-name gates, the exported `PLOT_PACKAGE_ROOT_PAGED_CATEGORIES` guard, the canonical-record API-index fallback, the prose-carry `writePage`, the matrix/plot/gpu/core/autograd/assembly rules and the layout allowlist entries of both parents. The generator test's per-category count table takes both new rows, and its `outside.length` pin recomputes: `outside.length 6250` (main's 6,246 + the 4 kernels pages of `descriptive-measures`; the 22 `statistics/(root)` records sit inside the public-only set; generator suite 43/43). The 24 `parallel/workerpool` pages and the parallel pages keep their hand-written prose after `<!-- END GENERATED -->`. The `(root)` layout-allowlist reason unites both sides' texts (seven packages). `docs/api/API.md` keeps every detail link of main (6,916 unique `reference/functions/` targets: 0 lost, the 23 paths of the lane's older `descriptive-measures` `a-c` → `_-c` re-bucketing re-linked at their new paths each still carrying hand-written prose, 28 gained — the 23 re-targeted paths of the lane's older `descriptive-measures` `a-c` → `_-c` re-bucketing plus the 4 new kernels links (`_kendallTauCore`, `centralMoment`, `kendallPExact`, `kendallShouldUseExact`; each re-targeted path still carries its hand-written prose). `CHANGELOG.md` equals origin/main's; `bun.lock` stays at blob `57f50cd93847030113214cf4a04418e160e25894`. Gates: generator `--check`, generator suite 43/43, doc-test 5/5, API index `--check` (12,435 entries) and 20/20 tests, layout 0 errors (allowlist needed no change), `docs:code-check` 0 MUST, prettier clean on every changed `tools/` file.

- [x] 2026-12-25 · #3020 wave 7 statistics-kernels merge 7 with origin/main (`c7b1a97d0`, the wave-7 wasm pages, PR #3092). Resolved as a union: the generator keeps this lane's `listedForPackage` subpath-listing gate and `statistics/(root)` + `statistics/descriptive-measures` pairs beside main's assembly pairs in `CATEGORIES` and `PACKAGE_ROOT_PAGED_CATEGORIES`, main's `PACKAGE_ROOT_PAGED_NAMES_FILE` gate, `resolveUnresolvedRecord` and its two tests, the two-pass `selectedFunctions` (pass 1 now walks the `resolveUnresolvedRecord` output), main's exported `PLOT_PACKAGE_ROOT_PAGED_CATEGORIES` guard, the listed-name gate that also accepts a statistics record whose public listing sits under `@danielsimonjr/mathts-functions`, the prose-carry `writePage`, the matrix generator rules (`matrix/backends` in `CATEGORIES`, the four matrix pairs, the exported `pagePairIndex` gate) and the layout allowlist entries of both parents; the merged regenerations keep main's assembly pages and the docs-only runner pin. `docs/api/API.md` keeps every detail link of both parents (name-keyed against origin/main: 0 link names lost, 4 gained — the `descriptive-measures` kernels; unique-path against the pre-merge branch tip: 0 lost, 276 assembly paths gained). The page-count pin reconciles: `outside.length 6176` (main's 6,172 + the 4 kernels pages of `descriptive-measures`; the 22 `statistics/(root)` records sit inside the public-only set; generator suite 41/41). The layout allowlist merge took main's tree plus this lane's `(root)` and `a-t` statistics paths; regeneration re-bucketed the two `descriptive-measures` `a-c` pages, so the stale `a-c` path dropped from the allowlist (check-layout 0 errors, layout pin 32/32). Gates after regeneration: generator `--check`, generator suite 41/41, doc-test 5/5, API index `--check` (12,435 entries), docs-only-runner tests 18/18, `docs:code-check` 0 MUST, prettier clean on every changed `tools/` file; `bun.lock` stays at blob `57f50cd93847030113214cf4a04418e160e25894`; CHANGELOG.md equals origin/main's.
- [x] 2026-12-25 · #3020 wave 7 statistics-kernels merge 4 with origin/main (`d8acc34fa`, the wave-7 matrix pages). Resolved as a union: the generator keeps both lanes' rules — the branch's `listedForPackage` subpath-listing gate beside main's `pagePairIndex` still-unlinked gate and matrix `PACKAGE_ROOT_PAGED_CATEGORIES` pairs, both pinned by unit tests in the merged suite (36/36) — and `docs/api/API.md` keeps every detail link of both sides (main's 6,627 and the branch's: 0 link names lost against origin/main and against the pre-merge branch tip, 23 and 107 targets re-targeted to bucket moves). The 352 changed pages are bucket re-bucketings from the merged name sets with hand-written prose carried (`writePage` moves prose and recomputes links). The merged `a-t` letter-bucket allowlist entry holds the three paths (matlab-procedures, matrix/types, statistics/(root)); one duplicate JSON key removed. Gates after regeneration: generator `--check`, generator suite 36/36, doc-test 5/5, API index `--check` (12,435 entries), layout 0 errors, `docs:code-check` 0 MUST, prettier clean on every changed tools/ file; `bun.lock` stays blob 57f50cd9.
- [x] 2026-12-25 · #3020 wave 7 statistics-kernels merge 5 with origin/main (`fcf714d29`, the wave-7 autograd pages). Resolved as a union: `CATEGORIES` keeps `statistics/(root)` beside main's `autograd/(root)`, `PACKAGE_ROOT_PAGED_CATEGORIES` holds both pairs beside the matrix, gpu and core pairs, and main's `pagePairIndex` gate, canonical-record API-index fallback and prose-carry `writePage` stay; the branch's `listedForPackage` subpath-listing gate and layout-allowlist fixes stay. `docs/api/API.md` keeps every detail link of both parents (main's link classes incl. the fcf714d29 autograd links; verified against origin/main after regeneration). Statistics-kernels detail links: the merged regeneration keeps main's 10,394 `reference/functions/` detail links and adds this lane's 26 (verified by a name-keyed diff against origin/main: 0 lost, 26 gained). The page-count pins reconcile: `statistics/(root): 22`, `autograd/(root): 5`, `outside.length 5867` (5,862 + the 5 autograd pages). The `(root)` allowlist entry now documents five packages (geometry, matrix, gpu, autograd, statistics).
- [x] 2026-12-25 · #3020 wave 7 statistics-kernels merge 6 with origin/main (`849be35fd`, the wave-7 plot pages). Resolved as a union: `CATEGORIES` holds the plot pairs `plot/charts`, `plot/three`, `plot/render` and `autograd/(root)` beside this lane's `statistics/(root)` and `statistics/descriptive-measures`; `PACKAGE_ROOT_PAGED_CATEGORIES` holds the plot, matrix, gpu, core, autograd and statistics pairs, and main's exported `PLOT_PACKAGE_ROOT_PAGED_CATEGORIES` index guard, two-pass `selectedFunctions`, listed-name gate and prose-carry `writePage` stay, as does this lane's `listedForPackage` subpath-listing gate (unit tests pin the mixed form: generator suite 39/39). `docs/api/API.md` keeps every detail link of both parents (name-keyed comparison after regeneration: 0 lost from origin/main, 0 lost from the branch, 23 link paths re-targeted by the branch's `a-c` → `_-c` descriptive-measures bucket move, 4 names gained — the kernels `_kendallTauCore`, `centralMoment`, `kendallPExact`, `kendallShouldUseExact`; 6,565 unique link paths). The page-count pin reconciles: `outside.length 5890` (main's 5,886 + the 4 kernels pages of `descriptive-measures`; the 22 `statistics/(root)` records sit inside the public-only set). The four merge-added pages of `functions/numeric` (`createMesh`/`createSpace`) and the two `c-1` → `c-2` moves carry their prose. Gates after regeneration: generator `--check`, generator suite 39/39, doc-test 5/5, API index `--check` (12,435 entries), layout 0 errors (`check-layout.mjs`; the merged allowlist needed no change), `docs:code-check` 0 MUST, prettier clean on every changed `tools/` file; `bun.lock` stays blob `57f50cd9`; CHANGELOG.md equals origin/main's.
- [x] 2026-12-25 · #3020 wave 7 statistics-kernels pages. Mathematica-style reference pages for the 26 public names of the `@danielsimonjr/mathts-statistics/kernels` subpath: the 22 `statistics/(root)` quantile and numeric kernels (`assertNumpyQuantileMethod`, `assertQuantileParams`, `blendNumber`, `countNumberLeaves`, `exactOrder`, `flattenForStatistics`, `foldNumberLeaves`, `harrellDavisQuantile`, `isConstantArrayLike`, `orderedSquaredDeviations`, `orderStatistics`, `parseQuantileThirdArg`, `partitionSelectInPlace`, `productNumberLeaves`, `quantileOfSorted`, `quantileOfUnsorted`, `quantilePlan`, `quantilePlanFromParams`, `reduceExtreme`, `rejectMisusedIndexedSum`, `sumNumberLeaves`, `typedArrayPairToNumbers`) and the 4 `descriptive-measures` cores (`_kendallTauCore`, `centralMoment`, `kendallPExact`, `kendallShouldUseExact`) — every `// =>` value computed against the built packages and checked by the doc-test at 1e-12. Generator at root cause: the new `listedForPackage` rule pages a name a documented subpath section of its own package lists (the `kernels` section of `API.md`), with unit tests; `PACKAGE_ROOT_PAGED_CATEGORIES` gains `statistics/(root)` and `statistics/descriptive-measures`; a package-root listed-gate branch keeps the 6 pre-existing orphans (`clamp`, `sigmoid`, `weightedMean`, `weightedMedian`, `weightedQuantile`, `weightedVariance`) paged through their functions-export listing, which their reflowed bucket move (`a-c` → `_-c`) required; 21 hand-written links across other categories updated for the bucket move; the doc-test scope gains the `kernels` subpath. Gates: generator suite 29/29 (`tools/function-pages` 34/34), doc-test 5/5, `generate-function-pages --check`, API index `--check` (12,435 entries; all 26 kernels names link `reference/functions/` pages), async-samples 28/28, layout 0 errors (allowlist pinned 32/32, paths dropped 0), `docs:code-check` 0 MUST, cast budget 0, exactcase 6,478 pages / 49,164 links / 0 bad, prettier clean, oxlint 0, `bun.lock` unchanged.
- [x] 2026-12-25 · #3020 wave 7, expression lane merge 8 (parallel pages in). Merged
      `origin/main` (`104e003d0`, the parallel lane's #3095, catching up the workerpool
      lane's #3093 `1e0796edd` in the same merge) into
      `docs/function-pages-wave7-expression`. Conflicts: TODO.md (union of rows), the
      generator (union of the `PUBLIC_API_ONLY_CATEGORIES` duplicate-name JSDoc prose) and
      the generator test (union of the pair-set comment and the outside-length count
      reconciled at 6,278 = 6,172 + the 32 expression pages + the 74 parallel pages; the
      24-listed-workerpool-names and package-root-skip tests of the parallel lane kept
      whole). The layout allowlist needed no change (0 errors, bucket set already one
      entry per key; the pre-existing `parallel/workerpool` double entry on main left
      untouched). `docs/api/API.md` keeps every `reference/functions/` detail link of both
      parents (distinct-href sets: 6,910 main + 6,869 branch → 6,942 merged, 0 lost; the
      11 main scalar-tree links renamed `d-r` → `d-s` sit again at the moved paths, each
      moved page byte-verified for hand-written prose after `<!-- END GENERATED -->`). All
      24 `parallel/workerpool` detail pages and the parallel pair entries stay; main's
      `pageHref` (both calling conventions) and `buildPageIndexMap` (nameRecords) stay.
      Regenerated; bun.lock stays at blob `57f50cd93847030113214cf4a04418e160e25894`.
      Gates: generator suite 39/39, doc-test 5/5, generator `--check`, API index
      `--check` (12,435 entries) + 20/20 index tests, layout 0 errors + pin 32/32,
      `docs:code-check` 0 MUST, prettier clean on every changed tool file.

- [x] 2026-12-25 · #3020 wave 7, expression lane merge 7 (assembly pages in). Merged
      `origin/main` (`c7b1a97d0`, the wasm lane's #3092) into
      `docs/function-pages-wave7-expression`. Conflicts: TODO.md (union of rows), the
      generator (union of the JSDoc pair-list prose — the five expression pairs beside
      main's assembly, plot, core, gpu and autograd text — and of the
      `PACKAGE_ROOT_PAGED_CATEGORIES` doc comment, the
      `selectedFunctions` doctest-scope union keeping both the `expr` package-namespace key
      and main's bare `wasm` key, and the `resolveUnresolvedRecord` sentence kept beside
      this branch's duplicate-name paragraph) and the generator test (union of the
      package-root set pin, main's `resolveUnresolvedRecord` and assembly-name-list tests
      kept whole, and the outside-length count reconciled at
      6,204 = 4,486 + 767 + 286 + 143 + 32 + 18 + 73 + 85 + 21 + 5 + 2 + 286). The layout
      allowlist is main's list plus this branch's entries (`c` path
      `expression/compiler/c`, `d-s`, `v`, `evaluator` docs path, `node`, `worksheet`,
      `compiler`, `c-r`); the stale single-path `d-r` entry dropped after check-layout
      named it (dropped in the follow-up commit after the merge head). `docs/api/API.md` keeps every `reference/functions/` detail link of both
      parents (distinct-href set: 6,593 branch + 6,837 main → 6,869 merged, 0 lost; the 11
      main scalar-tree links renamed `d-r` → `d-s` sit again at the moved paths, each moved
      page byte-equal in hand-written prose to main's). Regenerated; bun.lock stays at blob
      `57f50cd93847030113214cf4a04418e160e25894`. Gates: generator suite 37/37, doc-test
      5/5, generator `--check`, API index `--check` (12,435 entries), layout 0 errors +
      pin 32/32, `docs:code-check` 0 MUST, prettier clean on the changed tool files.

- [x] 2026-12-25 · #3020 wave 7, expression lane merge 5 (autograd pages in). Merged
      `origin/main` (`fcf714d29`, the autograd lane's #3090) into
      `docs/function-pages-wave7-expression`. Conflicts: TODO.md (union of rows), the
      generator (union of the JSDoc pair lists, `CATEGORIES` — the `autograd/(root)` pair
      joins the five expression pairs — and the `PACKAGE_ROOT_PAGED_CATEGORIES` doc
      comment) and the generator test (union of the package-root set pin, main's autograd
      two-pass test kept whole, and the outside-length count reconciled at
      5,895 = 5,890 + the 5 autograd pages). `docs/api/API.md` keeps every
      `reference/functions/` detail link of both parents (row-level comparison: 10,394
      on main → 10,435 merged, 0 lost; the 22 main links whose names moved sit again at
      the moved `d-s` paths; 0 lost from the branch) with the 5 autograd rows linking
      their autograd detail pages. Regenerated; bun.lock stays at blob
      `57f50cd93847030113214cf4a04418e160e25894`. Gates: generator suite 33/33,
      doc-test 5/5, generator `--check`, API index `--check` (12,435 entries), layout
      0 errors (allowlist needed no change), `docs:code-check` 0 MUST, prettier clean.
- [x] 2026-12-25 · #3020 wave 7, expression lane merge 4 (matrix pages in). Merged
      `origin/main` (`d8acc34fa`, the matrix lane's #3089) into
      `docs/function-pages-wave7-expression`. Conflicts: TODO.md (union of rows),
      the generator (union of the JSDoc pair lists and of
      `PACKAGE_ROOT_PAGED_CATEGORIES` — the four matrix pairs join the five
      expression pairs) and the generator test (union of the count map, the
      package-root set pin and the outside-length count at 5,890). Regenerated
      with `node tools/function-pages/generate-function-pages.mjs` +
      `node tools/generate-public-api-index.mjs`; bun.lock stays at blob
      `57f50cd93847030113214cf4a04418e160e25894`. Gates: generator suite 32/32,
      doc-test 5/5, generator `--check`, API index `--check` (12,435 entries),
      layout 0 errors + allowlist pin 32/32 (no allowlist change needed),
      `docs:code-check` 0 MUST, prettier clean. Every `reference/functions/`
      detail link on origin/main is in the merged index (6,538 distinct; the 11
      `d-r` links sit again at the moved `d-s` paths), plus this branch's
      expression links.
- [x] 2026-12-25 · #3020 wave 7, expression layout-gate fix. Only
      `tools/test/layout-allowlist.json` changed: a new `d-s` entry documents
      the two paths the checker named (`docs/reference/functions/expression/scalar-tree/d-s`,
      `docs/reference/functions/gpu/(root)/d-s`), joined by the wave 7 merge under
      one key. Reason text follows the other letter-bucket entries; no directory
      renamed, no page content changed. Verified: `node tools/test/check-layout.mjs`
      0 errors, `node --test tools/test/check-layout.test.mjs` 32/32,
      `bun.lock` still blob `57f50cd93847030113214cf4a04418e160e25894`. Commit
      `75174af7e` pushed to `docs/function-pages-wave7-expression` (no PR, no
      rebase, per brief). Fragment: `changelog-fragments/2026-12-25-function-pages-wave7-d-s-allowlist.md`.
- [x] 2026-12-25 · #3020 wave 7, expression pages. 32 hand-written pages for the public function and type-guard names of `@danielsimonjr/mathts-expression` whose only surface is the package root (`expression/compiler` 1: `compile`; `expression/evaluator` 4: `compileExpression`, `compileExpressionWithDeps`, `resolveMode`, `reviveFunctionDefinition`; `expression/node` 12; `expression/scalar-tree` +14 package-root names; `expression/worksheet` 1: `vectorize`), under `docs/reference/functions/expression/` with the scalar-tree bucket moving `d-r` → `d-s` (25 pages). The generator gains the five expression pairs in `CATEGORIES` + `PACKAGE_ROOT_PAGED_CATEGORIES` and the duplicate-name rule: a package-root record whose name another package's functions-export page already documents is skipped (the `evaluate`/`parse` shapes), pinned by a unit test. Every `// =>` value computed against the built packages; doc-test at 1e-12. Gates: doc-test 5/5, generator suite 28/28, `generate-function-pages --check`, API index `--check` (12,435 entries), layout 0 errors + pin 32/32, `docs:code-check` 0 MUST, cast budget 0, prettier clean, oxlint 0, exactcase bad links 0, allowpaths dropped 0.
- [x] 2026-12-25 · #3020 wave 7 parallel merge 7 with origin/main (`c7b1a97d0`, the wasm wave, PR #3092). Union merge of the assembly pages onto the parallel branch: `CATEGORIES` holds the four parallel pairs beside the five assembly pairs, `PACKAGE_ROOT_PAGED_CATEGORIES` holds all lane pairs, and main's `PACKAGE_ROOT_PAGED_NAMES_FILE` gate, `resolveUnresolvedRecord` and its tests, the docs-only runner pin and its run-docs-only-runner test stay; the branch keeps its four parallel pairs, `PLOT_PACKAGE_ROOT_PAGED_CATEGORIES`, `autograd/(root)`, main's two-pass `selectedFunctions`, listed-name gate, `pagePairIndex` gate and prose-carry `writePage`. The outside-count pin unites both lanes' additions: 6,246 (6,172 on main + the 74 parallel pages). The layout-allowlist merge had duplicated 86 keys (both lanes re-added them at different positions); deduped to one entry per key with the union of paths (the branch's `parallel/(root)/r`, `parallel/operations/p-1` and `p-2` paths kept, 818 paths vs the 818-path union of both parents, 0 lost) and the layout pin passes again (32/32). `docs/api/API.md` keeps every detail link of both parents (6,837 main links preserved, 0 lost, row-level comparison; +73 parallel links). bun.lock stays at blob `57f50cd93847030113214cf4a04418e160e25894`. Gates: page generator `--check`, generator suite 36/36, doc-test 5/5, API index `--check` (12,435 entries) and 20/20 tests, layout 0 errors, `docs:code-check` 0 MUST, prettier clean on every changed tools file.
- [x] 2026-12-25 · #3020 wave 7 parallel merge 8 with origin/main (`1e0796edd`, the workerpool prose, PR #3093). Union merge: the 24 `parallel/workerpool` detail pages and the index take main's side — hand-written prose after <!-- END GENERATED --> survives regeneration unchanged on all 25 pages (0 pages generated-only). The branch keeps its four parallel pairs beside `parallel/workerpool` in `PACKAGE_ROOT_PAGED_CATEGORIES`, its layout-allowlist entries for `parallel/(root)`, `parallel/operations`, `parallel/strategies` and their letter buckets, and the backslash-escape fixes; the `workerpool` allowlist reason unites both sides' texts. TODO.md keeps both lanes' wave-7 rows (union, 3 marker lines removed). The API-index generator test's count object had duplicated the `parallel/workerpool` key at the merge (same value 24 both sides); de-duplicated to one entry. docs/api/API.md is unchanged by the merge (the branch links main already had; 0 of main's 6,861 unique reference/functions targets lost, row-level subset comparison). CHANGELOG.md identical to origin/main; bun.lock stays at blob `57f50cd93847030113214cf4a04418e160e25894`. Gates: page generator `--check`, generator suite 38/38, doc-test 5/5, API index `--check` (12,435 entries) and 20/20 tests, layout 0 errors (allowlist needed no change), `docs:code-check` 0 MUST, prettier clean on every changed tools file. Merge commit `939544d9d`.
- [x] 2026-12-25 · #3020 wave 7 parallel merge 6 with origin/main (`849be35fd`, the plot wave). Union merge of the main plot pages (`849be35fd`) onto the parallel branch: `CATEGORIES` holds the four parallel pairs beside the three plot pairs and `autograd/(root)`, `PACKAGE_ROOT_PAGED_CATEGORIES` holds all lane pairs with `PLOT_PACKAGE_ROOT_PAGED_CATEGORIES` limited to the plot pairs, and main's two-pass `selectedFunctions`, listed-name gate, `pagePairIndex` gate and prose-carry `writePage` stay. `pageHref` unites both lanes' resolution layers in one function — the record-package key, main's canonical functions-export fallback, the plot package-root guard and the multi-page `PageIndexMap` rule — accepting both calling conventions (main's object context; the record-package string plus context), so both lanes' unit-test sets pass on the union (20/20 API-index, 34/34 generator). `docs/api/API.md` keeps every detail link of both parents (6,561 main links preserved, 0 lost, row-level comparison; +73 parallel links, 0 broken). The two functions/numeric `c-1→c-2` moves main carries (cubature, cumulativeSimpson) keep their hand-written prose, and the create* rows (createMesh, createSpace) page as on main. Page-count pins reconcile: `outside.length 5960` (5,937 + plot 21 + create* 2). CHANGELOG.md identical to origin/main. bun.lock stays at blob `57f50cd93847030113214cf4a04418e160e25894`. Gates: page generator `--check`, generator suite 34/34, doc-test 5/5, API index `--check` (12,435 entries) and 20/20 tests, layout 0 errors (allowlist needed no change), `docs:code-check` 0 MUST, prettier clean on every changed tools file. Fragment: `changelog-fragments/2026-12-25-function-pages-wave7-parallel.md`.
- [x] 2026-12-25 · #3020 wave 7 parallel merge 5 (`fcf714d29`, the autograd wave). Union merge of the autograd pages onto the parallel branch: `PACKAGE_ROOT_PAGED_CATEGORIES` now holds the four parallel pairs beside gpu, the seven core pairs, the four matrix pairs and `autograd/(root)`; the generator comment and the doc-test scope carry both the parallel surface (`...parallel` first, examples written against it) and main's autograd namespace object (`derivative`/`jacobian` not spread). `pageHref` keeps both resolution layers — the record-package key of the parallel link fix (tried after the row package, before the plain name) and main's canonical functions-export fallback (pinned by main's ambiguous-name test, which now passes by shape detection: the object form in the record-package slot) — so `docs/api/API.md` keeps every detail link of both parents (row-level link comparison: 0 lost from main's 10,263 links, 0 lost from the branch's 10,360; +97 links: the 74 parallel pages, the 24 workerpool subpath-index rows and the 5 autograd pages). The page-count pin reconciles: `outside.length 5937` (5863 + the 74 parallel pages). `CHANGELOG.md` reset to origin/main's blob exactly (`34d1efe76`, no changelog entry there); the branch fragments stay. bun.lock at blob `57f50cd93847030113214cf4a04418e160e25894`. Gates: generator `--check`, generator suite 32/32 (the count test passes at 5937), doc-test 5/5, API index `--check` (12,435 entries) and 15/15 tests, layout 0 errors, `docs:code-check` 0 MUST, prettier clean on every changed tools file.
- [x] 2026-12-25 · #3020 wave 7 parallel comment restore (`c4dba6970`). The parallel merge cut two generator comments short: the `CATEGORIES` block comment ended `the seven \`core\` pairs with _/`(its terminator swallowed, tail dropped from the merge source) and the`PUBLIC_API_ONLY_CATEGORIES`sentence carried a stray`_` and a lost line break (`whole-record gate is * unchanged.`). Both restored from origin/main text — the `core/config`, `core/error`, `core/function-registry`, `core/typed-function`tail and its close on its own line before`export const CATEGORIES`; the sentence break without the stray `*`. Comment-only: no code, page, test or `docs/api/API.md`change;`bun.lock`still`57f50cd9`. Gates: `node --check`, function-pages tests 31/31, prettier clean, diff comment-only.
- [x] 2026-12-25 · #3020 wave 7 parallel merge 2 (`9a1ab53ee`, the wave 7 core pages). Resolution keeps both sides: the branch's 84 parallel pages shrink to 74 under main's two-pass name-unique selection — the 10 names an earlier selection already pages (`bitAnd`, `bitNot`, `bitOr`, `bitXor`, `leftShift`, `rightArithShift`, `rightLogShift`, `shouldParallelize`, `initializePool`, `terminatePool`) keep their earlier wave's page and lose the parallel duplicate, their 33 stale bucket paths are re-bucketed (`operations` `b-l`/`r` drop, `strategies` `c-s`→`c-p`, `workerpool` `a-t`→`a-v`), and the 4 prose pages with links into the moved buckets are relinked. The API.md repointing shrinks to the 74 rows whose pages exist — the 24 workerpool subpath-index rows (parallel-workerpool.md) also gain reference links. `API.md` reference/functions links 10,224 → 10,322 (+98, none dropped); bun.lock unchanged (`57f50cd9`). Gates: generator tests 28/28, doctest 5/5, function-pages `--check`, API index `--check` (12,435 entries) and 14/14 tests, layout 0 errors + 32/32 pin, `docs:code-check` 0 MUST, bun.lock 0 diff.
- [x] 2026-12-25 · #3020 wave 7 parallel link fix. The wave-7 parallel pages made ten export names ambiguous, and the API-index generator's unique-plain-name fallback silently fell back to the package overview for ten existing `API.md` detail rows (the three pool-lifecycle rows of the functions section and the seven compat bitwise aliases). The generator resolution is fixed at root cause: `pageHref` now tries the row-package key, then the record-package key, then the plain name, and `buildPageIndexMap` indexes, for a multi-page name, the page of the single package whose record carries the functions-export surface (a tie keeps no plain key). All ten rows link `reference/functions/` again; the 84 parallel pages and their section links are unchanged. Gates: generator `--check` (12,435 entries), API-index tests 14/14 (three new pins), regenerated diff exactly the 10 restored rows, oxlint 0, prettier clean.
- [x] 2026-12-25 · #3020 wave 7 parallel. Mathematica-style reference pages for the package-root surface of `@danielsimonjr/mathts-parallel`: the generator gains the four pairs `parallel/(root)`, `parallel/operations`, `parallel/strategies` and `parallel/workerpool`, listed in both `CATEGORIES` and `PACKAGE_ROOT_PAGED_CATEGORIES` (the gate now pages only names `docs/api/API.md` lists for the root entry). 84 pages under `docs/reference/functions/parallel/` in 6 first-letter buckets plus 4 generated indexes; all 74 unlinked names of `.w7-unlinked-parallel.txt` now link to `reference/functions/` pages, the 10 already-linked cross-package re-exports (`bitAnd` family, `shouldParallelize`, `initializePool`, `terminatePool`) gain their own parallel pages stating the re-export relation. The doc-test scope imports the parallel package first, so the earlier-wave bindings win the ten shared names, and the Promise-returning operations keep their example values in prose (no `// =>` in non-runnable fences). Gates: doc-test 5/5, `tools/function-pages` tests, generator `--check`, API index `--check` (12,435 entries), layout 0 errors + allowlist tests 32/32 + allowpaths dropped 0, async-samples, `docs:code-check`, cast budget, prettier, oxlint, exactcase 6,622 pages / 0 bad links.
- [x] 2026-12-25 · #3020 wave 7 (parallel-worker) merge7 with origin/main (`c7b1a97d0`, the wasm merge #3092). Union merge of the wasm pages onto the parallel-worker branch: `CATEGORIES` keeps `parallel/workerpool` beside the five assembly pairs, `PACKAGE_ROOT_PAGED_CATEGORIES` holds both beside gpu, the seven core pairs, the four matrix pairs, the three plot pairs and `autograd/(root)`, and main's committed `PACKAGE_ROOT_PAGED_NAMES_FILE` gate, `resolveUnresolvedRecord` and its tests, and the docs-only runner pin (`package-root-paged-names.json` → the generator test) stay beside the branch's two-pass `selectedFunctions`, statistics listed-name gate, prose-carry `writePage`, `pagePairIndex` gate and the API-index canonical-record fallback. `docs/api/API.md` keeps every detail link of both parents (0 of main's 6,837 unique `reference/functions/` links lost) beside the 24 parallel-worker detail links (6,861 unique). The page-count pins reconcile: `parallel/workerpool: 24`, the five assembly pairs (286 package-root pages), `outside.length 6196` (main's 6,172 + workerpool's 24). bun.lock stays at blob `57f50cd93847030113214cf4a04418e160e25894`. Gates: generator `--check`, generator suite 38/38, doc-test 5/5, API index `--check` (12,435 entries), layout 0 errors (allowlist needed no change), `docs:code-check` 0 MUST, prettier clean on every changed tools file, merge commit `d0820f24b`, branch pushed.
- [x] 2026-12-25 · #3020 wave 7 (parallel-worker) merge6 with origin/main (`849be35fd`, the plot merge). Union merge of the plot pages onto the parallel-worker branch: `CATEGORIES` keeps `parallel/workerpool` beside the three plot pairs and `autograd/(root)`, `PACKAGE_ROOT_PAGED_CATEGORIES` holds the four matrix pairs, gpu, the seven core pairs, the three plot pairs via `PLOT_PACKAGE_ROOT_PAGED_CATEGORIES` and `parallel/workerpool`, and main's re-exported `create*` exception (`createMesh`/`createSpace`) joins the two-pass `selectedFunctions`, the statistics listed-name gate, the prose-carry `writePage`, the `pagePairIndex` gate and the API-index canonical-record fallback. `docs/api/API.md` keeps every detail link of both parents (0 lost from main; 48 parallel-worker detail-link rows over the two `worker` sections) beside main's autograd, functions, core, gpu and plot links. The page-count pins reconcile: `plot/charts 17`, `plot/three 3`, `plot/render 1`, `autograd/(root): 5`, `parallel/workerpool: 24`, `outside.length 5910` (main's 5,886 + workerpool's 24). The two `functions/numeric` pages main moved `c-1` → `c-2` keep their hand-written prose. bun.lock stays at blob `57f50cd93847030113214cf4a04418e160e25894`. Gates: generator `--check`, generator suite 36/36, doc-test 5/5, API index `--check` (12,435 entries), API-index suite 17/17, layout 0 errors, `docs:code-check` 0 MUST, prettier clean on every changed tools file.
- [x] 2026-12-25 · #3020 wave 7 (parallel-worker). Mathematica-style reference pages for the
      worker-pool surface of `@danielsimonjr/mathts-parallel`: the 24 public function and
      type-guard names of lane list `.w7-unlinked-parallel-worker.txt` take their pages under
      `docs/reference/functions/parallel/workerpool/a-v/` plus the generated category
      `index.md`. `parallel/workerpool` joins `CATEGORIES` and is the first entry of
      `PACKAGE_ROOT_PAGED_CATEGORIES`; a package-root record whose name another covered
      package already pages through a functions-export record adds no page, so the
      `initializePool` / `terminatePool` public names keep their arithmetic `arith-dispatch`
      pages and their API.md rows keep those links, pinned by unit tests (generator suite
      29/29). The doc-test scope reads the 24 names from `@danielsimonjr/mathts-parallel` as
      one object, so no `bitAnd`/`shouldParallelize` shadowing of an earlier-wave page can
      occur. Every page's Details is grounded in the real implementation, and every `// =>`
      value was computed against the built packages (Promise-returning `initWorkerWasm` and
      `resolveDefaultWorkerScript` keep their example values in prose comments). API.md
      regenerated: 24 of 24 listed names link from the `…/parallel/worker` section into
      `reference/functions/`, and no existing detail link was removed. The layout allowlist
      gains the wave-7 paths under the `parallel`, `workerpool` and `a-v` keys. Gates:
      doc-test 5/5, generator suite 29/29, `tools/function-pages` 34/34, generator `--check`,
      API index `--check` (12,435 entries), layout 0 errors (staged tree) and allowlist tests
      32/32, exactcase 6,559 pages / 0 bad links, allowpaths dropped 0, async-samples 28/28,
      `docs:code-check` 0 MUST, cast budget 0, prettier clean, oxlint 0. Merge 4 (merge
      `40f3c7f52` of origin/main `d8acc34fa`, the wave-7 matrix pages #3089): the union
      resolution keeps main's two-pass selection, its statistics listed-name gate, its
      prose-carry `writePage` and its `pagePairIndex` skip gate beside this branch's
      `parallel/workerpool` pair, keeps every main `API.md` detail link (6,501 leaf
      targets, 0 lost) beside the 24 branch links (6,525 total), and keeps the merge's
      `outside.length` recomputed at 5,882 (main's 5,858 + workerpool's 24). Follow-up
      `d2e877016` (the merge commit carried the pre-fix test file): the sorted pair-set
      expectation spells `parallel/workerpool` last, and the `initializePool` test pins
      the committed-tree skip (duplicate alone pages nothing under the default
      `pagePairIndex()`) and the owner/no-owner cases over an explicit empty pages map.
      Gates re-run green on the merged tree: generator suite 33/33, doc-test 5/5,
      generator `--check`, API index `--check`, layout 0 errors, `docs:code-check` 0
      MUST, prettier clean; runner CI (workflow dispatch `51813637051`) success.

- [x] 2026-12-25 · #3020 wave 7 (parallel-worker) merge5 with origin/main (`fcf714d29`, the autograd merge). Union merge of the autograd pages onto the parallel-worker branch: `CATEGORIES` keeps `parallel/workerpool` beside main's `autograd/(root)`, `PACKAGE_ROOT_PAGED_CATEGORIES` holds both pairs beside gpu, the seven core pairs and the four matrix pairs; main's two-pass `selectedFunctions`, its statistics listed-name gate, its prose-carry `writePage` and its `pagePairIndex` gate stay (the merged generator gains no code row beyond the entries and doc hunks). `docs/api/API.md` keeps every detail link of both parents (autograd's `forwardDiagonalGrad`, `forwardGrad`, `grad`, `reverseGrad` and `valueAndGrad` links included) beside the 24 branch links. The page-count pins reconcile: `autograd/(root): 5`, `parallel/workerpool: 24`, `outside.length 5887` (5863 + workerpool's 24). TODO rows: both sides' wave-7 rows kept in full. bun.lock stays at blob `57f50cd93847030113214cf4a04418e160e25894`. Gates: generator `--check`, generator suite, doc-test 5/5, API index `--check` (12,435 entries), layout 0 errors, `docs:code-check` 0 MUST, prettier clean on every changed tools file.

- [x] 2026-12-25 · #3020 wave 7 (wasm) docs-gate CI selection fix (#3092). PR #3092 changes the non-`.mjs` tool file `tools/function-pages/package-root-paged-names.json`, which no `tools/test/*.test.mjs` source names, so the docs-only runner fail-closed to every `tools/test/*.test.mjs` on the Node 22 documentation-gates job and hit the `repo-tools` code-docs gate that job does not install (`spawnSync repo-tools ENOENT`, 6 failures); Node 24 passed because it does not run the gates. The runner pins the basename to `tools/function-pages/generate-function-pages.test.mjs` (`pinnedToolDataTests`, no CLI command: the generator's `--check` validates the rendered pages, not the committed name list) and the selection test pins that the file selects the generator test, not the fallback, under both a real scan and a `pathExists => false` stub. Fail-closed fallback unchanged; no `repo-tools` install workaround. Gates: runner tests 18/18, generator suite 36/36, commit `43f27326e` pushed.
- [x] 2026-12-25 · #3020 wave 7 (wasm) merge6 of `origin/main` (`849be35fd`, the plot wave). Union merge on branch `docs/function-pages-wave7-wasm`: keeps this branch's assembly pairs, the committed `PACKAGE_ROOT_PAGED_NAMES_FILE` gate, `resolveUnresolvedRecord` and its tests, and keeps main's plot pairs (`plot/charts`, `plot/three`, `plot/render` in `CATEGORIES`), the exported `PLOT_PACKAGE_ROOT_PAGED_CATEGORIES` guard, the `listedAnywhere` create* exception and the prose-carry `writePage`; pass 2 now walks the `resolveUnresolvedRecord` output so the assembly runtime names keep their pages. The layout-allowlist merge had produced 95 duplicate JSON keys whose last-wins parse silently dropped the assembly bucket paths (7 layout errors); the file is de-duplicated to one entry per key (`c-s` keeps the plot/three path) and the `flatDirectoryExceptions` duplicate pair the autograd merge introduced is removed, so the layout pin passes again (32/32). `docs/api/API.md` keeps every detail link of both parents (0 of main's 6,565 reference/functions links lost, 277 assembly links gained); the two `numeric` pages main moved between letter buckets carry their hand-written prose. The outside-count pin is 6,172 (5,886 + the 286 assembly pages); generator suite 36/36. bun.lock stays at blob `57f50cd93847030113214cf4a04418e160e25894`. Gates: generator `--check`, generator suite 36/36, doc-test 5/5, API index `--check` (12,435 entries), layout 0 errors + pin 32/32, `docs:code-check` 0 MUST, prettier clean on the changed tool files.
- [x] 2026-12-25 · #3020 wave 7 (wasm) merge of `origin/main` (`d8acc34fa`, wave 7 matrix). Union merge on branch `docs/function-pages-wave7-wasm`: keeps this branch's assembly pages, `PACKAGE_ROOT_PAGED_NAMES_FILE` gate and generator tests, and keeps main's matrix wave-7 pages, generator rules (`matrix/backends` in `CATEGORIES`, the four matrix pairs in `PACKAGE_ROOT_PAGED_CATEGORIES`, the exported `pagePairIndex` still-unlinked gate), the listed-name gate that reads the functions-export set for statistics records, and prose-carry in `writePage`. `selectedFunctions` takes the pages gate (`pagesByPair`, third parameter, main's position) and the committed name list (`packageRootPagedNames`, fourth); pass 2 walks the `resolveUnresolvedRecord` output and applies both gates. Regeneration re-bucketed the moved matrix pages with their prose and the API index keeps every detail link (6,538 on `origin/main` → 6,814, 0 lost). Layout allowlist is the path union of both sides; after regeneration 6 stale paths (the old matrix buckets) dropped, 0 errors. Gates: function-pages generator tests 33/33, doc-test 5/5, generator `--check`, API index `--check` (12,435 entries), check-layout 0 errors, check-layout tests 32/32, `bun run docs:code-check` 0 MUST, prettier clean on the changed tool files.
- [x] 2026-12-25 · #3020 wave 7 (wasm) merge5 of `origin/main` (`fcf714d29`, the wave 7 autograd pages). Union merge on branch `docs/function-pages-wave7-wasm`: keeps this branch's assembly pairs in `CATEGORIES`/`PACKAGE_ROOT_PAGED_CATEGORIES`, the committed `PACKAGE_ROOT_PAGED_NAMES_FILE` gate, `resolveUnresolvedRecord` and its tests, and keeps main's `autograd/(root)` pair in both sets and its API-index canonical-record fallback. The doc-test scope spreads the wasm namespace first (the assembly pages call `wasm.<name>` for names a JS package exports too) and keeps main's autograd namespace plus `Tensor`; the 34 generator tests hold the union of both parents' cases (`outside.length` 6149 = 6144 + the 5 autograd pages). `docs/api/API.md` keeps every detail link of both parents (0 of main's 10,394 detail rows lost) and keeps the 287 assembly detail rows this branch added; regeneration is byte-stable on both parents' page trees. bun.lock stays at blob `57f50cd93847030113214cf4a04418e160e25894`. Gates: generator `--check`, generator suite 34/34, doc-test 5/5, API index `--check` (12,435 entries), layout 0 errors, `docs:code-check` 0 MUST, prettier clean on every changed tools file. Autograd row: the 5 `autograd/(root)` pages.
- [x] 2026-12-25 · #3020 wave 7 plot merge5 with origin/main (`fcf714d29`, the autograd wave). Union merge of the autograd pages onto the plot branch: `CATEGORIES` holds `autograd/(root)` beside the three plot pairs, `PACKAGE_ROOT_PAGED_CATEGORIES` holds the four matrix pairs, gpu, the seven core pairs, the three plot pairs and autograd, and the two-pass `selectedFunctions`, the listed-name gate, main's `pagePairIndex` gate and the prose-carry `writePage` stay. `pageHref` unites the branch's plot package-root guard and multi-page `PageIndexMap` rule with main's canonical functions-export fallback (both unit-test sets pin the mixed form). `docs/api/API.md` keeps every detail link of both parents (6,542 unique links on main; 0 lost, the 2 paths main carries as `c-1` moved to `c-2` on this branch with their hand-written prose kept per the move rule, and 23 plot links gained: 6,542 → 6,565 unique). The page-count pins reconcile: `plot/charts` 17, `plot/three` 3, `plot/render` 1, `functions/numeric` 419, `autograd/(root)` 5, `outside.length 5886` (5,881 + the 5 autograd pages). bun.lock stays at blob `57f50cd93847030113214cf4a04418e160e25894`. Gates: generator `--check`, generator suite 34/34, API-index suite 17/17, API index `--check` (12,435 entries), doc-test 5/5, `docs:code-check` 0 MUST, layout 0 errors, prettier clean on every changed tools file. Fragment: `changelog-fragments/2026-12-25-function-pages-wave7-plot.md`.
- [x] 2026-12-25 · #3020 wave 7 plot linkfix 2. The first linkfix's package-root guard was too wide: `PACKAGE_ROOT_PAGE_PREFIXES` held every non-`gpu` pair of `PACKAGE_ROOT_PAGED_CATEGORIES`, including the core pairs `main` itself pages, so 42 detail links `main` serves were dropped to the package docs page (compat `create`/`factory`/`typed`/`isIndex`/`isRange`/`isUnit`/`replacer`, typed-function `create`/`typed`, functions `find`, units `dim`/`find` and the exact-scale and SI-dimension names). The guard now covers only the wave-7 plot pairs, exported from the pages generator as `PLOT_PACKAGE_ROOT_PAGED_CATEGORIES` (one source for both `PACKAGE_ROOT_PAGED_CATEGORIES` and the index guard), renamed `isPlotPackageRootPage`; 1 new unit test pins that a core package-root page keeps its link in both the plain-name and the multi-page branches. Regenerated: 0 lost, 0 missing and 23 gained detail links against `origin/main` (`9a1ab53ee`), the same 23 plot pages the branch already links; the plot `area`/`step`/`histogram` rows, the 24 plot pages and the hand-written prose are unchanged. Gates: function-pages `--check` up to date, function-pages tests 30/30, doc-test 5/5, API index `--check` up to date (12,435 entries), `docs:code-check` 0 MUST, API-index tests 16/16, `bun.lock` at blob `57f50cd93847`. Fragment: `changelog-fragments/2026-12-25-function-pages-wave7-plot-linkfix2.md`.
- [x] 2026-12-25 · #3020 wave 7 plot linkfix. The plot pages displaced three `docs/api/API.md` detail links: the functions-section `area` and `histogram` rows fell to the `functions.md` fallback (the new plot `area.md`/`histogram.md` pages removed the unique plain-name link those re-export rows relied on) and the tensor-section `scatter` row was claimed by plot's `scatter.md` (the only page then carrying that name). All three are restored — `area` re-links `geometry/shapes/a-n/area.md`, the `histogram` alias re-links `statistics/descriptive-measures/d-h/histogram.md`, the tensor `scatter` row keeps `tensor.md` — and the API-index generator now decides same-name page collisions instead of losing the link: a unique package-root page of another package may not replace a row's existing detail link; a multi-page name prefers the page of its record's package, then the single non-package-root page, else the package docs page (`PageIndexMap` + collision-aware `pageHref`, 4 new unit tests). `origin/main` (`8c770defe`, the wave-7 gpu pages) merged as a union: `CATEGORIES` and `PACKAGE_ROOT_PAGED_CATEGORIES` hold both the gpu and the three plot pairs, the doc-test scope holds both `plot` and `gpu`, unit-test pins united (`functions/numeric` 419, `gpu/(root)` 21, outside-count 5726), `bun.lock` untouched at blob `57f50cd9`. Plot-section `area`/`step`/`histogram` rows keep their own plot pages — their pre-branch links were the same plain-name artifact pointing at other functions' pages. Gates on the pushed head (`94a21d477`): both generator `--check`s, function-pages 34/34, API-index tests 15/15, doc-test 5/5, `docs:code-check` 0 MUST, prettier and oxlint clean, regen byte-equal to the committed `API.md`. Fragment: `changelog-fragments/2026-12-25-function-pages-wave7-plot-linkfix.md`.

- [x] 2026-12-25 · #3020 wave 7 autograd merge4 with origin/main (`d8acc34fa`, the matrix wave). Union merge of the matrix pages onto the autograd branch: `CATEGORIES` gains `matrix/backends` and keeps `autograd/(root)`, `PACKAGE_ROOT_PAGED_CATEGORIES` holds the four matrix pairs beside gpu, the seven core pairs and autograd, and main's `pagePairIndex` gate (the committed pages tree rules the two-pass selection) and prose-carry `writePage` stay. `docs/api/API.md` keeps every detail link of both parents (diff vs origin/main: the 5 autograd rows gain their `reference/functions/` detail links, and no other line changes) — matrix, functions, core and gpu links intact. The page-count pins reconcile: `matrix/operations: 313`, `autograd/(root): 5`, `outside.length 5863` (5858 + the 5 autograd pages). Matrix row: the 85 matrix wave-7 pages. bun.lock stays at blob `57f50cd93847030113214cf4a04418e160e25894`. Gates: generator `--check`, generator suite 32/32, doc-test 5/5, API index `--check` (12,435 entries), layout 0 errors (allowlist needed no change), `docs:code-check` 0 MUST, prettier clean on every changed tools file.
- [x] 2026-12-25 · #3020 wave 7 autograd merge2 with origin/main (`9a1ab53ee`, the core wave). Union merge of the core pages onto the autograd branch: `CATEGORIES` gains the four core pairs and keeps `autograd/(root)`, `PACKAGE_ROOT_PAGED_CATEGORIES` holds nine pairs (gpu, the seven core pairs, autograd), and the two-pass `selectedFunctions` from main rules the whole pages root. The two-pass keeps the pages root name-unique, so the autograd `derivative`/`jacobian` package-root records page nothing (their names are functions-export records the functions pages already carry) and the 5 remaining autograd AD pages re-bucket from `d-v` to `f-v`; the 7 staged `d-v` pages are removed and the 5 `f-v` pages regenerate. `docs/api/API.md` keeps every detail link of both parents (row-level link class comparison: 0 lost from main, 0 lost from the branch) — the 5 unique autograd names link their autograd pages, and the `derivative`/`jacobian` autograd rows link the functions pages through the index's canonical-record fallback. The page-count pins reconcile: `autograd/(root): 5`, `outside.length 5778`, and the autograd unit test asserts the 5 selected names plus the two-pass skip. `bun.lock` stays at blob `57f50cd93847030113214cf4a04418e160e25894`. Gates: generator `--check`, generator suite 29/29, doc-test 5/5, API index `--check` (12,435 entries), layout 0 errors + pin 32/32, `docs:code-check` 0 MUST.
- [x] 2026-12-25 · #3020 wave 7 (autograd). Mathematica-style reference pages for the `autograd` package root under `docs/reference/functions/autograd/(root)/d-v/` (7 pages): the AD entry points `derivative`, `forwardDiagonalGrad`, `forwardGrad`, `grad`, `jacobian`, `reverseGrad` and `valueAndGrad`. The generator gains the package-root pair `autograd/(root)` in `CATEGORIES` and `PACKAGE_ROOT_PAGED_CATEGORIES` — the listed-name gate keeps the pages public-API-only (a name must be listed under `## @danielsimonjr/mathts-autograd` in `docs/api/API.md`), pinned by a new unit test, and the per-category counts test pins `autograd/(root): 7`. The doc-test scope gains the autograd namespace and the `Tensor` type; the two same-named `derivative`/`jacobian` exports of the functions package keep their scope bindings, and the autograd pages disambiguate through the namespace object (`const { derivative } = autograd;`). The layout allowlist's `(root)` entry gains the autograd path (`d-v` is a unique directory name and needs no entry). The 5 unlinked names of the wave-7 list all gained detail links; the 2 already-linked names gained their own autograd pages. Every `// =>` value was computed against the built packages and is checked by the doc-test at 1e-12 tolerance. Gates: generator suite 28/28, doc-test 5/5, async-samples 28/28, generator `--check`, API index `--check` (12,435 entries), layout 0 errors and 32/32 pin, allowlist paths dropped 0, `docs:code-check` 0 MUST, cast budget 0, prettier clean, oxlint 0, exactcase 0 bad links.
- [x] 2026-12-25 · #3020 wave 7 linkfix + gpu merge. `docs/api/API.md` lost the compat section's `derivative` detail link when wave 7 paged `derivative` under both `functions` and `autograd`: the API index resolves an unqualified page by plain-name uniqueness, and the name stopped being unique. `pageHref` in `tools/generate-public-api-index.mjs` now falls back to the page of the name's canonical functions-export record (pinned by a new unit test), so the compat row links `../reference/functions/functions/factories/d-h/derivative.md` again and regeneration is byte-equal (`--check` pass). origin/main (`8c770defe`, the gpu wave) merged as a union: main's `gpu/(root)` pages and generator changes plus this branch's `autograd/(root)` pages, `PACKAGE_ROOT_PAGED_CATEGORIES` holds both pairs, both doc-test scopes and both TODO lines kept. Gates: generator `--check`, generator suite 28/28, doc-test 5/5, API index `--check` (12,435 entries), layout 0 errors + pin 32/32, `docs:code-check` 0 MUST, oxlint 0, prettier clean, `bun.lock` at blob `57f50cd93847030113214cf4a04418e160e25894`.
- [x] 2026-12-25 · #3020 wave 7 (matrix). Mathematica-style reference pages for the wave-7 package-root surface of `@danielsimonjr/mathts-matrix`: `matrix/(root)` (42 new), `matrix/backends` (14), `matrix/operations` (27 new beside the pair's 286 from wave 6) and `matrix/types` (2 new) — 85 pages under `docs/reference/functions/`, every one of the 90 listed unlinked `mathts-matrix` public functions detail-linked from `docs/api/API.md` (checked: 90 of 90; the 5 of them the gpu lane's #3086 pages cover link there, the other 85 from this lane's pages), and no committed detail link removed (6,393 → 6,496 linked names, 0 lost). The generator gains the `PACKAGE_ROOT_PAGED_CATEGORIES` wave-7 rule: pairs `(root)`, `backends`, `operations` and `types` of `matrix` joined the `gpu/(root)` entry the gpu lane's #3086 already carried, a record pages only when `API.md` lists the name for its package (`loadPublicApiNames`) and no pair other than its own already holds a page of the name (`pagePairIndex` over the committed pages), which keeps the 44 matrix names whose rows already link another package's page pageless and keeps the rule stable when the API index regenerates (an index-based gate would orphan the generator's own pages); the five `create*` backend constructors page because the index keeps them (`CREATE_FACTORY_KEEP`). Unit tests pin the pair set, the listing gate, the pages gate and the per-category counts (`matrix/(root)` 43, `matrix/backends` 14, `matrix/operations` 313, `matrix/types` 11, `gpu/(root)` 21). The 110 pages whose first-letter buckets moved with the new names moved with their prose, and their prose links were rewritten. Gates: doc-test 5/5, function-pages suite 32/32 (generator unit tests 27/27), async-samples 28/28, generator `--check`, API index `--check` (12,435 entries), layout 0 errors (allowlist tests 32/32, allowlist paths dropped 0), `docs:code-check` 0 MUST, cast budget 0, prettier clean, oxlint 0, exact-case audit 6,638 pages / 0 bad links.
- [x] 2026-12-25 · #3020 wave 7 prose restore. The bucket split of the wave-7 statistics categories dropped the hand-written prose after the END GENERATED marker of the 69 moved pages; every page carries its prose again, restored verbatim from the pre-split commit with the restored links recomputed to the moved targets (the .md links in 28 of the 69). The generator now carries hand-written prose across a page move between buckets: writePage finds a stale page of the same function, rewrites the new page with that prose, removes the stale page and returns carriedFrom; pinned by two unit tests (carry + fresh-page control). Gates: generator --check, function-pages suite 30/30, doc-test 5/5, full regeneration left the tree unchanged. bun.lock at blob 57f50cd9.
- [x] 2026-12-25 · #3020 wave 7 functions. Mathematica-style reference pages for the 51 listed functions-export names with no detail page — 58 hand-written pages under `docs/reference/functions/statistics/`: the probability-laws specials (15, `erfi` paged through its statistics record), the `api-bindings` wrapper `logSoftmax`, `bernoulliNumbers`, the `parallel-summaries` pool lifecycle pair, 4 correlation measures, 26 `statistical-inference` tests and effect sizes, and 9 `statistical-models` diagnostics/estimators, plus the 7 same-defect public exports the gate fix surfaced (`energyDistance`, `wassersteinDistance`, `gstd`, `gzscore`, `pmean`, `siegelSlopes`, `theilSen`). Root-cause fix in the generator: the listed-name gate of the public-API-only categories checks the functions-export set (`@danielsimonjr/mathts-functions`) beside the record's own package, so a wave-6 statistics record whose public listing is a functions-root re-export takes its page; pinned by unit tests with updated per-category counts. `PACKAGE_ROOT_PAGED_CATEGORIES` stays empty: every listed name pages through its functions-export record, and adding `assembly/ops` would page the ~210 wasm-kernel exports that are the wasm lane's catalog. The generator's re-bucketing of `parallel-summaries` (25 → 27), `probability-laws` (3 → 18) and `statistical-inference` (42 → 68) moved the 70 stale pages of the old letter buckets to the new ones and the layout allowlist documents the new keys; the 3 hand-written links to the moved `parallel-summaries/m-q` bucket followed the pages. Every `// =>` value computed against the built packages and checked by the doc-test at 1e-12; every page carries Details, Examples and See Also, and every listed name links from the `@danielsimonjr/mathts-functions` section of `docs/api/API.md` (51/51). Gates: doc-test 5/5, function-pages suite, generator `--check`, API index `--check`, layout 0 errors (staged), allowlist tests, `bun run docs:code-check`, cast budget, prettier and oxlint clean, exactcase 0 bad links, allowpaths dropped 0, async-samples.
- [x] 2026-12-25 · #3020 wave 7 core. Mathematica-style reference pages for the 73 package-root exports of `@danielsimonjr/mathts-core` that still had no detail page (`core/config` 2, `core/error` 4, `core/factory-substrate` +1 `factory`, `core/function-registry` 1 `createFactory`, `core/numeric` 21, `core/typed-function` 8, `core/types` 36) under `docs/reference/functions/core/`. The generator gained the four new pairs and the package-root selection: functions-export coverage first (the five unlisted `core/factory-substrate` pages stay), then package-root records gated on the `API.md` listing and on name uniqueness across the pages root, both pinned by unit tests. The three earlier categories whose letter buckets moved are re-bucketed in place and the cross-package links into them are relinked (`functions/typed` pages into `core/types/s-v/value.md` and `core/numeric/a-r/precision.md`), and the layout allowlist documents the new category and bucket directories with the four stale paths removed. Every `// =>` was computed against the built packages and checked by the doc-test at 1e-12, and `docs/api/API.md` links all 73 names from the `@danielsimonjr/mathts-core` section. The gpu lane merged `PACKAGE_ROOT_PAGED_CATEGORIES` mid-run, so the branch merged `origin/main` (`8c770defe`) and reconciled the shared generator and tests, then re-ran every gate green; a prettier follow-up (`425cbe073`) reformats the merged test file. Branch pushed to `docs/function-pages-wave7-core` at tip `425cbe073` (no PR, per brief). Gates: generator tests 28/28, function-pages 33/33, doc-test 5/5, async-samples 28/28, generator `--check`, API index `--check` (12,435 entries), layout 0 errors and 32/32 pin, allowlist paths dropped 0, exactcase 6,543 pages / bad links 0, `docs:code-check` 0 MUST, cast budget 0, prettier and oxlint clean, `bun.lock` 0 diff vs `origin/main`.
- [x] 2026-12-25 · #3020 wave 7 gpu. Mathematica-style reference pages for the 18 package-root functions of `@danielsimonjr/mathts-gpu` (`gpu/(root)`, 21 pages total) under `docs/reference/functions/gpu/(root)/`. `PACKAGE_ROOT_PAGED_CATEGORIES` gained `gpu/(root)`: the 18 records are package-root-only (the gpu package ships no `functions` export) and are all listed in the `API.md` gpu root section, so they paged nothing before this entry; the 18 listed names all link from the `API.md` gpu section now. The three wave-6 pages moved from `d-i` to the single `d-s` bucket with their hand-written prose intact; the doc-test scope gained the gpu package exports. Every `// =>` value was computed against the built packages and checked by the doc-test. Gates: async-samples 28/28, doc-test 5/5, generator suite 32/32, generator `--check`, API index `--check` (12,435 entries, 18/18 links), layout 0 errors, layout pin 32/32, `docs:code-check` 0 MUST, cast budget 0, prettier clean on the changed files, oxlint 0, exact-case sweep 6,552 pages 0 bad links, allowlist paths dropped 0. `bun.lock` matches origin/main (nothing committed).
- [x] 2026-12-25 · #3020 wave 7 statistics-kernels prose restore. The bucket move (`a-c` → `_-c`) recreated the 23 existing descriptive-measures pages without the hand-written prose after the generated block; every page's summary, Details, Examples and See Also restored exactly from the wave base 9039043db with the current generated block and path kept, no link rewrites needed (0 moved-link hits in the restored prose). Generator fixed at root cause: `collectProse` + `writePage` carry-over + `pruneMovedPages`, unit tests pin the carry-over, the pruning and the no-leak cases. Merge with origin/main (8c770defe) resolved as a union (statistics-kernels + gpu); `bun.lock` stays blob 57f50cd9. Gates: generator `--check`, generator suite 32/32, doc-test 5/5.
- [x] 2026-12-25 · #3020 wave 7 inventory merged with origin/main (`c7497ee06`, the wave 6 statistics and typed pages). Resolution: `PUBLIC_API_ONLY_CATEGORIES` holds main's 26 statistics categories under main's rule (the functions-export surface pages, and only for a name `API.md` lists), and the wave-7 package-root rule moved to its own `PACKAGE_ROOT_PAGED_CATEGORIES`, empty in wave 7, so the merge adds no page and deletes none; 5,726 pages, 2 of them (`functions/typed/p-1/parallelFFT.md`, `parallelIFFT.md`) gain the `**Aliases:**` line the branch's declaring-file alias rule resolves. `loadPublicApiNames` stays the only reader of `docs/api/API.md` and returns main's `apiListedNames` set for all 24 root sections (a `…/kernels`-only name is not a root export). Pre-existing defect fixed at root cause: the dependency-graph CLI guarded `main()` with `require.main === module` in an ES module, so `node --test tools/create-dependency-graph/` threw `ReferenceError: require is not defined`; the guard now compares the resolved file URL with `process.argv[1]`. Gates: census 6,089 files pass, `generate-function-pages --check`, API index `--check` (12,435 entries), `docs:functions:check` 10/10, layout 0 errors, function-pages 30/30, doc-test 5/5, CDG 24/24, API-index tests 11/11, exactcase 5,726 pages / 0 bad links, prettier and oxlint clean, `bun.lock` 0 diff vs main.
- [x] 2026-12-25 · #3020 wave 7 inventory. The function inventory gained a fourth surface, `surfaces.packageRoot`, read at runtime from every public entry point `docs/api/README.md` lists (the 24 public workspace packages plus the documented `./kernels` and worker-pool subpaths) and resolved per entry from that entry's built `.d.ts` — or from its source entry when the build emits one bundled declaration (the wasm package), so no record names a build artifact as its source. Records 7,472 → 8,988, with 8,226 names on the new surface; 27 records stay unresolved and 6 of them are AssemblyScript runtime exports of the wasm entry. The 905 `API.md` functions that no surface reached now all have a record, classified per new package/category. The page generator pages a package-root record only for a pair in `PACKAGE_ROOT_PAGED_CATEGORIES` and only when `API.md` lists the name, and adds no pair here, so no page appeared and no page changed; the API index resolves a record's workspace directory and an index row's basename to one key and indexes multi-segment workspaces (`packages/typed-function`); a page's Aliases line now matches an alias by declaring file, not by name. `bun run docs:deps` hung after its last report because the inventory reads the worker-pool bundle, so the CLI now exits explicitly as the API index CLI does. Gates: `check:file-census` pass, inventory tests 9/9, function-pages tests 27/27, doc-test 5/5, generator `--check`, API index `--check` (12,435 entries) and 11/11 tests, `docs:functions:check` 10/10 blocks, layout 0 errors and 32/32, `docs:code-check` 0 MUST, cast budget 0, prettier and oxlint clean.
- [x] 2026-12-25 · #3020 wave 7 (workbook). Mathematica-style reference pages for the public surface of `@danielsimonjr/mathts-workbook`: 23 pages under `docs/reference/functions/workbook/` — `(root)` 1, `document` 17, `execution` 2, `render` 3 — the first categories paged through the generator's `PACKAGE_ROOT_PAGED_CATEGORIES` set (records with the package-root surface only, each name checked against `docs/api/API.md`). All 22 names of the wave-7 unlinked list plus the public `topologicalSort` now link from the workbook section of the regenerated API index. The doc-test gains a per-page scope: a workbook page resolves its names through the workbook package's exports, so the `addCell` page and the `functions/pde` page run their own declarations (pinned by a unit test), and the generator's per-category counts are pinned (`workbook/(root)`: 1, `workbook/document`: 17, `workbook/execution`: 2, `workbook/render`: 3). Every `// =>` value was computed against the built packages and checked at 1e-12 tolerance; the layout allowlist gains the `workbook`, `document`, `execution`, `render` keys, the `(root)` and `r` entries extend, and the `a-t` entry lists both buckets of that letter range. Gates: function-pages tests 33/33, generator `--check`, API index `--check` (12,435 entries), async-samples 28/28, `docs:code-check` 0 MUST, cast budget 0, layout 0 errors (pin 32/32), prettier clean, oxlint 0, exactcase 6,561 pages / 55,670 links / 0 bad, allowpaths dropped 0, `bun.lock` byte-equal to origin/main.
- [x] 2026-12-24 · #3020 phase 3 wave 6 (leftovers). Mathematica-style reference pages for the remaining categories: `functions/factories` (117 pages, `createUnit` excluded at the generator's selection with a unit test), `functions/gpu-kernels` (6), `functions/matrix-functions` (6), `functions/ml` (5), `functions/statistics` (2), `functions/shared` (2), `functions/wasm` (2) and the `gpu` package root (3) — 143 hand-written pages under `docs/reference/functions/`. See-Also sections follow the wave-5 format, every `// =>` value checked by the doc-test against the built packages, and the layout allowlist gains the new bucket directories. Gates: generator tests 19/19, doc-test 5/5, `tools/function-pages` 24/24, async-samples 28/28, exact-case links 0 bad, layout 0 errors + allowlist tests 32/32 + allowlist paths dropped 0, generator `--check`, API index `--check`, `docs:code-check` 0 MUST, cast budget 0, prettier and oxlint clean.

- [x] 2026-12-24 · #3020 phase 3 wave 6 (stats-a). Mathematica-style reference pages for the four statistics categories under `docs/reference/functions/statistics/`: `statistical-models` (160), `stochastic-processes` (103), `statistical-inference` (42) and `spatial-clustering` (61), 366 pages in letter-bucket folders plus generated indexes. The generator gains the public-API-only rule for these categories: a record takes a page only when `docs/api/API.md` lists the name for the `@danielsimonjr/mathts-statistics` root entry, dropping 35 stale records (9 + 26) whose names the compiled root does not export, pinned by unit tests. Every page's Details is grounded in the real implementation, and every `// =>` value was computed against the built packages and checked by the doc-test at 1e-12 tolerance; the layout allowlist gained the four category keys and the shared letter buckets (`a-c`..`t-w`). Gates: generator suite 19/19, all `tools/function-pages` tests 24/24, doc-test 5/5, async-samples 28/28, `docs:code-check` 0 MUST, cast budget 0, layout 0 errors (pin 32/32), generator `--check`, API index `--check` (12,435 entries), prettier clean, oxlint 0, exactcase 0 bad links, allowpaths dropped 0.
- [x] 2026-12-24 · #3020 phase 3 wave 6. Mathematica-style reference pages for `matrix/operations` (286 public pages; every helper-classified name stays pageless as in every covered category) under `docs/reference/functions/matrix/operations/`, in 17 first-letter buckets plus a generated index. The generator now covers `matrix/operations`; the 8 case-only sibling pairs keep both spellings with a `-2` stem for the later one; the 15 colliding bucket folders join the allowlist entries (the unique `g-i` and `v-w` need no entry), with layout 0 errors and 0 allowlist paths dropped; the per-category unit test pins `matrix/operations: 286`. Every page's Details is grounded in the real implementation, and every `// =>` value was computed against the built packages and checked by the doc-test at 1e-12 tolerance. Gates: generator tests, doc-test pass, async-samples, `docs:code-check`, cast budget, layout, generator `--check`, API index `--check`, prettier and oxlint clean.
- [x] 2026-12-24 · #3020 phase 3 wave 6. Mathematica-style reference pages for every one of the 767 public functions of `functions/typed` (767 pages; 2,634 total under `docs/reference/functions/`) under `docs/reference/functions/functions/typed/`. Every page's Details is grounded in the real implementation, and every `// =>` value was computed against the built packages and checked by the doc-test at 1e-12 tolerance; the layout allowlist documents the new bucket keys and the `typed` directory name beside `functions/src/typed`. Gates: doc-test 5/5, async-samples 28/28, generator suite 23/23, layout 0 errors (pin 32/32), generator `--check`, API index `--check`, `docs:code-check` 0 MUST, cast budget 0, prettier clean, oxlint 0, exactcase bad links 0, allowpaths dropped 0.
- [x] 2026-12-25 · #3020 wave 6 stats-b. The Linux doc-test failed the `ppcc_max` page example:
      the runner read `-0.8498542461409537` against the `-0.8498542647157987` this Windows host
      had computed. The value rests on a golden-section search stopped at a `1e-11` interval
      width with a flat objective, so its output noise (about 2e-8) exceeds the 1e-12 doc-test
      tolerance, while every other example on the branch holds (CI run 51733308176 reported
      exactly one failure). The implementation supports no tolerance option (`PpccMaxOptions`
      holds only `brack` and `dist`), so the example now prints the value rounded to 6 decimals
      with `Math.round(v * 1e6) / 1e6` and expects `-0.849854`: the rounded result of
      `ppcc_max([1, 2, 3, 4, 8])` is the same for both platform readings. Scanned all 429
      statistics pages on the branch for the same defect shape (search-function examples printed
      at full precision: `mle`, `betafit`, `gamfit`, `wblfit`, `gevfit`, `copulafit`, `johnsrnd`,
      `fitdist`); none needs the same fix, because their optimizers converge to machine
      precision. Gates: doctest 5/5, generate-function-pages `--check`, API index `--check`
      (12,435 entries), prettier clean. Commits: the page fix `ddca6c78c`, the tracker row and
      fragment bullet `9f714f9a5` + `43990bd13`, and the CI follow-up `e1c89e691` — the
      docs-only runner's scoped prettier gate exposed an unformatted
      `tools/function-pages/generate-function-pages.test.mjs` once the doc-test failure before
      it was fixed; formatting only, generator test 20/20, CI green (run 51738733661).

- [x] 2026-12-24 · #3020 phase 3 wave 6 (stats-b). Mathematica-style reference pages for the 26 remaining `statistics` categories (404 pages; 5,294 total under `docs/reference/functions/`) under `docs/reference/functions/statistics/`. `CATEGORIES` gained the 26 pairs, and every wave-6 page is restricted to the names `docs/api/API.md` lists for the package root entry point: the new `PUBLIC_API_ONLY_CATEGORIES` mechanism drops the six `statistics/(root)` `create*` DI factories, the api-bindings wrapper `logSoftmax`, four correlation measures, two parallel-summary lifecycle helpers, `bernoulliNumbers` and fifteen probability-laws specials at selection time, pinned by unit tests (counts from 404 to the per-category sums of the pinned test). Every page's Details is grounded in the real implementation, every `// =>` value was computed against the built packages in the exact doc-test scope (promise-returning functions keep their example values in prose), See Also uses exact-case relative links computed from the directory listing, and `docs/api/API.md` links the statistics sections to the pages. The layout allowlist gained the 25 category paths and the new bucket names (`a-e`, `a-s`, `b-s`, `c-s`, `d-r`, `p-x`, `r-w`) with wave-6 reasons and the extended `a-n`, `a-p`, `c`, `l`, `m-s`, `p-s` paths. Pre-existing section gaps in three earlier-wave statistics pages (`descriptive-measures` TimeObject and VariogramFunction, `distribution-functions` directional_stats and zipfPMF, `families` paretotails) are outside this task and stand recorded. Gates on the staged tree: async-samples 28/28, doc-test 5/5 (all `// =>` green), generator suite 25/25, `--check` clean, API index `--check` (12,435 entries), layout CLI 0 errors, layout pin 32/32, `docs:code-check` 0 MUST, cast budget 0, prettier clean, oxlint 0, exactcase bad links 0, allowpaths dropped 0.

- [x] 2026-12-24 · #3020 phase 3 wave 6 stats-b See Also fix. The 665 `{name@category}` placeholder references on the wave-6 statistics pages are real Markdown now: 661 exact-case relative links (every resolution audited to land inside its hinted `statistics/<category>`), and 4 inline code with counted reasons (`ClassifierFunction`, `betainc`, `cumprod` have no page in any case variant or `-2` form among all 4,958 pages; `covarianceFunction` self-references its own page). One placeholder sat in the last Details bullet of `makedist.md` and gets the same swap as its See Also twin. 1 of 404 authored See Also sections keeps no link by design (`distribution-api/l-t/trainClassifier.md`: its only mention is the pageless `ClassifierFunction`). Gates after the edit: layout 0 errors, exactcase 4958 pages bad links 0, allowpaths dropped 0, generator `--check` up to date, async-samples 28/28, prettier clean on all 388 changed files. Commit `3c64f7f72` pushed to `docs/function-pages-wave6-stats-b` (no PR, per brief); changelog covered by the `### Fixed` bullet in `changelog-fragments/2026-12-24-function-pages-wave6-stats-b.md`.

- [x] 2026-12-25 · #3020 phase 3 wave 7 follow-through. Prettier reformatted the wave 7 generator (`tools/function-pages/generate-function-pages.mjs`) and its test module after the gate run caught the two files; no code change. Gates re-run at the pushed tip `26d6095d2`: generator tests 34/34, doc-test 5/5, generator `--check` 0, API-index `--check` 0, layout 0 + pin 32/32, cast budget 0, prettier clean over all 300 branch files, oxlint 0, `exactcase` bad links 0, `allowpaths3` dropped 0.
- [x] 2026-12-25 · #3020 phase 3 wave 7. Mathematica-style reference pages for the 287 package-root function names of `@danielsimonjr/mathts-wasm` that the public API index left unlinked — assembly/(root) (6 + the 4 unresolved runtime functions the generator now resolves), assembly/ops (214), assembly/array-kernels (57), assembly/matrix-kernels (5) and assembly/types (1) — under `docs/reference/functions/assembly/`. Every page is grounded in the real implementation, and every `// =>` value was computed against the built binary and checked by the doc-test at 1e-12 tolerance. The generator pages the package-root surface for the five assembly pairs (PACKAGE_ROOT_PAGED_CATEGORIES + the committed name list, so the 42 camelCase re-exports other packages already page page nothing), and the doc-test scope spreads the wasm entry in first so the later package spreads keep overriding. Gates: generator tests 29/29, doc-test 5/5, generator `--check`, API-index `--check`, async-samples, `docs:code-check`, cast budget, layout 0 errors (allowlist gained `assembly`, `array-kernels`, `matrix-kernels`, `ops` and the shared buckets), prettier and oxlint clean.
- [x] 2026-12-24 · #3020 phase 3 wave 5. Mathematica-style reference pages for `functions/numeric` (417 pages; 1,867 total under `docs/reference/functions/`) under `docs/reference/functions/functions/numeric/`. The generator now covers `functions/numeric` and excludes its three `create*` DI-factory records (`createMesh`, `createOptimProblem`, `createSpace`) at selection time, pinned by unit tests. Every page's Details is grounded in the real implementation, and every `// =>` value was computed against the built packages and checked by the doc-test at 1e-12 tolerance; the layout allowlist gained the numeric `i` bucket path. Gates: generator tests 18/18, doc-test pass, async-samples 28/28, `docs:code-check` 0 MUST, cast budget 0, layout 0 errors, generator `--check`, API index `--check`, prettier and oxlint clean.
- [x] 2026-12-24 · #3020 phase 3 wave 5 See Also fix. Every `functions/cas` page (418)
      now ends its See Also section like the earlier waves: `## See Also` on its own line,
      a blank line, then the same links as real Markdown links (``[`name`](path)``) so
      they render clickable; lists terminate with a period. 308 glued single-line
      sections, 86 code-span-wrapped link-list lines and 20 heading level bumps are fixed;
      4 malformed pages (duplicated heading and link list inside a stray fenced block) and
      1 page with two stray EOF fences are repaired; on 4 pages (Collect, Limit, Solve,
      symChol) a bare first entry (`Expand`, `limit`, `solve`, `chol`) stays a code-span
      reference because no page exists to link. Confirmed: 0 pages match `^### See Also`,
      0 code-span-wrapped links, blank line after the heading on every page, every link
      target resolves with exact filename case. Gates: async-samples 28/28, doc-test 5/5,
      generator tests 21/21, generator `--check`, API index `--check` (12,435 entries),
      layout 0 errors, layout test 32/32, prettier clean. Commit `3f515bd23` pushed.

- [x] 2026-12-24 · #3020 follow-up. The site is sourced from the public API index: the landing
      site (`site/index.html` + `site/functions/*.html`) renders from `assembleData()` of
      `tools/generate-public-api-index.mjs` (one card and page per indexed surface, entries by
      package and category, counts from the index totals), and `tools/site-function-pages.mjs`
      publishes only the 1,308 pages the index links (+31 ancestor category indexes) of the
      1,396 pages — internal pages stay in the repo undeployed; a published category index drops
      its entries for unpublished pages and a published page strips anchors into the unpublished
      set, so every site link resolves. Fixed the three Site-workflow tests the `API.html` copy
      step broke, and made the index generators import the BUILT entry by explicit dist path so
      `bun run docs:site` (bunfig `[run] bun=true` applies root tsconfig `paths` — `core`, `matrix`
      and `workbook` resolve to src, where `__PKG_VERSION__` does not exist) passes on both
      runtimes. `docs/reference/index.md` duplicate Functions row fixed and labelled maintainer
      inventory. Gates: index `--check`, site-generators 23/23, site-workflow 34/34, both
      generator `--check`s, `docs:code-check` 0 MUST, layout 0, prettier + oxlint clean, site
      link integrity 0 broken / 1,368 files, 0 `create*`/internal-only names on the landing pages.
- [x] 2026-12-24 · #3020. Public API index: `docs/api/API.md` + `API.html` on the site — GENERATED, `--check`-gated, linked from the site nav; per-function pages stay linked from it. ✅ Done — commits `bc3fc96df`…`37fc05f0c` on `docs/api-public-index`, pushed (no PR per brief; PR/merge is the separate step). API.md: 12,435 entries / 26 surfaces, 527 `create*` DI + 24 namespace aggregates + 1 `default` excluded with counted reasons; 1,282 unique page links verified. Gates: generator `--check` byte-equal, 10/10 unit tests, site-generators 21/21, docs-only guard 2/2, function-pages 16/16 + `--check`, `docs:code-check` 0 MUST, cast budget 0, layout 0, prettier + oxlint clean.
- [x] 2026-12-24 · CI: the two #3020 function-pages gates joined the docs-only fast path (`tools/ci/docs-only-manifest.json`: `generate-function-pages.mjs --check` in commands after `docs:deps`, `doctest-function-pages.test.mjs` in nodeTest), so a docs-only PR can no longer ship stale or broken reference pages. The fast path itself already existed (the `non_code` classifier and step-level gating in `ci.yml` were not changed). Both gates verified locally (doc-test 2/2 after install + build; generator check clean), prettier and js-yaml PASS, `docs-only-ci-guard` 2/2. Commit `b7d6d42a5` pushed to branch `ci/docs-only-path-filter`; fragment `changelog-fragments/2026-12-24-ci-docs-only-fast-path.md`.
- [x] 2026-12-24 · CI: Daniel-approved — PRs whose only non-docs changes are the function-page tooling count as docs-only. `tools/function-pages/**` and `tools/test/layout-allowlist.json` are documentation for the classifier (`FUNCTION_PAGES_DIRS` / `FUNCTION_PAGES_FILES` in `tools/ci/classify-pr-changes.mjs`); the `Detect changes` tier step drops them from the `full-suite-paths` regex test when the classifier calls the whole PR non-code (fail-closed: an unreachable classifier keeps them). The docs-only manifest gains `generate-function-pages.test.mjs` in nodeTest (the inventory it reads is committed) and a scoped `bunx oxlint --deny-warnings tools/function-pages` command (the Lint step is skipped on non-code PRs). Verified: classifier tests, new `detect-changes-full-suite.test.mjs`, docs-only-ci-guard, generator test, prettier, oxlint, js-yaml, fragment gate. Pushed to `ci/docs-only-path-filter`.
- [x] 2026-12-24 · CI: Daniel-approved — the fast path widens to ALL tooling under `tools/` except `tools/ci/` (`isToolsTrackPath` in the classifier; `tools/ci/**` stays code; the compat budget-followup no longer accepts a tools change as its docs escape). The tier step generalizes its drop to `tools/` except `tools/ci/` and restores the `tools/test/bundle-budget.json` compat-budget block the function-pages edit had replaced, so `compat_bundle_budget_only` reports again. Because tools code can now ship without the full suite, `run-docs-only-tests.mjs` reads the changed-file list (the `BASE_SHA`/`HEAD_SHA` diff the `Documentation gates` step passes, or `CHANGED_FILES`) and, beside the manifest gates, runs every changed tools `*.test.mjs`, the sibling test (same folder or `tools/test/`) of every other changed tool module, and scoped `prettier --check` + `oxlint --deny-warnings` over the changed `tools/` files; fail-closed on an unreadable list (all `tools/test/*.test.mjs`, lint all of `tools/`). The manifest gains `tools/test/site-generators.test.mjs` in nodeTest, and the guard pins nodeTest entries on disk. Verified: classifier tests 19/19, tier test 7/7, runner tests 10/10, docs-only-ci-guard, site-generators test, prettier + oxlint on changed files, js-yaml, fragment gate. Commit pushed to `ci/docs-only-path-filter`.

- [x] 2026-12-24 · CI: the docs-only runner gates changed non-`.mjs` tool files (#3020 residue). `selectToolTests` selected tests only for `.mjs` files, so a changed JSON config or baseline under `tools/` selected nothing — a function-page PR could land a broken or duplicate `tools/test/layout-allowlist.json` unchecked, because its checker (`tools/test/check-layout.mjs` + test) runs only in the full suite. The runner now selects, for every changed non-`.mjs` path under `tools/` except `tools/ci/`: the pinned gate when the basename has one (`layout-allowlist.json` → `tools/test/check-layout.test.mjs`, plus the CLI `node tools/test/check-layout.mjs` the runner runs beside the tests); else every `tools/test/*.test.mjs` whose source names the file's basename; else — fail-closed — every `tools/test/*.test.mjs`. The scoped `oxlint` pass covers code files only (a bare JSON path makes it exit 1 with no report) and quotes its file list with double quotes (a single-quoted path is a literal pattern under `shell: true` on cmd.exe). Merge of `origin/main` kept both tracker entries. Verified: runner tests 16/16, classifier/tier/guard/layout suites 60/60, prettier, oxlint, layout CLI 0 errors, and the end-to-end runner proof (`CHANGED_FILES=tools/test/layout-allowlist.json`: layout test + layout CLI + all manifest gates green).

- [x] 2026-12-24 · #3020 phase 3 wave 5. Mathematica-style reference pages for all 594 public functions of `functions/signal` under `docs/reference/functions/functions/signal/` (the largest category, in 32 first-letter buckets plus a generated index). Every page's Details is grounded in the real implementation, every `// =>` value was computed against the built packages in the exact doc-test scope, API.md links the pages from the signal sections, and the layout allowlist documents the new buckets. Gates: generator tests, doc-test 4/4, layout 0 errors, generator `--check`, API index `--check`, prettier and oxlint clean.
- [x] 2026-12-24 · #3020 phase 3 wave 5 branch prep. The wave-5 image branch (`docs/function-pages-wave5-image`) merged `origin/main` (9b1141b70: special, graph and control pages) and dropped the `bun.lock` change the branch had carried (the workspace dependency-range rewrite; a docs branch must not change `bun.lock`, and earlier wave-5 PRs did not). The merge kept both sides: `CATEGORIES` and the per-category counts gained graph, control, special and image; all four wave-5 tracker entries stand; the layout allowlist was rebuilt on main's file with the image keys merged per key (`a`, `c`, `i-1`, `i-2`) and `g`, `image`, `k-l`, `m`, `n-q`, `r` added, plus the two duplicates the merge itself introduced (`h`, `w-y` shared by graph and image). Every image page verified for `## Details` / `## Examples` / `## See Also` with real Markdown links, and every relative link under `docs/reference/functions/` resolves with matching filename case. Gates on the pushed tree (4a1513435): async-samples 28/28, doc-test 5/5, generator suite 21/21, generator `--check`, API-index `--check` (12,435 entries), layout CLI 0 errors, layout pin 32/32, prettier clean, `git diff origin/main -- bun.lock` empty.
- [x] 2026-12-24 · #3020 phase 3 wave 5 signal main merge. The signal branch (`docs/function-pages-wave5-signal`, head 4a5e9637f) merged `origin/main` (993328370: image pages, #3076) as a normal merge commit. Both sides kept: `CATEGORIES` holds every main category including `functions/image` plus signal/graph/control/special; the generator test keeps main's `functions/image: 368` beside this branch's counts; the layout allowlist is merged per key (149 keys, 446 paths, no duplicates; supersets taken for `c`, `e`, `n-o`, `s-1`, `s-2`, `signal`; unions for `a`, `i-1`, `i-2`, `w-y`; `k-l` from main; `g` and `g-h` as separate keys) and documents the three new signal x image bucket duplicates (`b-1`, `b-2`, `i-3`); every tracker row from both sides stands (the byte-identical #3075 residue row once); `bun.lock` needs no restore (0 diff vs main). Gates on the pushed tree (bfbd42611): async-samples 28/28, doc-test 5/5, generator suite 21/21, generator `--check`, API-index `--check` (12,435 entries), layout CLI 0 errors, layout pin 32/32, prettier clean, `git merge-base --is-ancestor origin/main HEAD` exit 0, allowlist-path sweep `main 416 branch 455 dropped 0`.
- [x] 2026-12-24 · #3020 phase 3 wave 5. Mathematica-style reference pages for `functions/cas` (418 new pages, 1,814 total) under `docs/reference/functions/functions/cas/`, hand-written around the generated facts blocks and grounded in the real implementation; every `// =>` value computed against the built packages and held by the doc-test at 1e-12. The generator category list, its per-category count test and the public API index (418 new page links) moved with it. Gates: generator tests 10/10, doc-test pass, API index `--check`, layout 0 errors, `docs:code-check` 0 MUST, cast budget 0, prettier and oxlint clean.
- [x] 2026-12-24 · #3020 phase 3 wave 5 fix. The lane report's layout 0-errors was read on a pre-commit tree; on the committed tree the checker reported 12 errors, and merging origin/main raised it to 18. Merged `origin/main` (`9b1141b70`) keeping both sides (generator CATEGORIES, per-category counts, TODO.md wave entries), regenerated `docs/api/API.md` (12,435 entries), and documented every cas collision in `tools/test/layout-allowlist.json` (10 new entries, 8 extended). Gates: async-samples 28/28, doc-test 5/5, generator node tests 21/21, generator `--check`, API index `--check`, layout 0 errors, layout test 32/32, prettier clean on the changed files. Commit pushed `04badb90e`.
- [x] 2026-12-24 · #3020 phase 3 wave 5 main merge. The branch merged `origin/main` (`993328370`: the wave 5 image pages, #3076) with a normal merge commit, keeping both sides in the four conflicted files: `CATEGORIES` and the per-category counts hold image (368) and cas (418); the layout allowlist was merged per key with no path from main dropped — the two shared `"m"`/`"r"` baseline keys (cas, image, statistics/families) were merged into single entries — and `TODO.md` keeps both sides' wave-5 rows; the `#3075` residue row was identical on both sides, one copy kept. `docs/api/API.md` regenerated (12,435 entries). `bun.lock` matches origin/main (nothing restored, nothing committed). Gates: async-samples 28/28, doc-test 5/5, generator suite 21/21, generator `--check`, API-index `--check`, layout 0 errors, layout pin 32/32, prettier clean on 375 changed files, `merge-base --is-ancestor origin/main HEAD` exit 0, dropped 0. Commit pushed `ecb650341`.
- [x] 2026-12-24 · #3020 phase 3 wave 5 signal main merge 3. The signal branch (`docs/function-pages-wave5-signal`, prior head `552766954`) merged `origin/main` (`438f5303c`: the wave 5 numeric pages, #3078) as a normal merge commit `d3fe23c30`. Both sides kept: `CATEGORIES` holds `functions/signal` (590) beside every main category including `functions/numeric` (417), `functions/image` (368) and `functions/cas` (418); `CREATE_FACTORY_EXCLUDED_CATEGORIES` and its test stand exactly as on main; the layout allowlist is merged per key (161 keys, 507 path-like strings, no duplicates; 17 shared keys took unions with merged reasons, `q` is the one new duplicate the merge itself introduces, shared by `functions/numeric` and `functions/signal`, and `flatDirectoryExceptions` is kept); `TODO.md` keeps both sides' rows; `bun.lock` matches origin/main (nothing restored). `docs/api/API.md` regenerated (12,435 entries). Gates on the pushed tree: async-samples 28/28, doc-test 5/5, generator suite 23/23, generator `--check`, API-index `--check`, layout 0 errors, layout pin 32/32, prettier clean on 425 changed files, `merge-base --is-ancestor origin/main HEAD` exit 0, allowlist-path sweep `main 468 branch 507 dropped 0`.
- [x] 2026-12-24 · #3020 phase 3 wave 5. Mathematica-style reference pages for `functions/graph` (291) and `functions/control` (181; 472 new pages, 1,008 in the `functions` package, 2,303 in the reference tree) under `docs/reference/functions/functions/`. Every page's Details is grounded in the real implementation, and every `// =>` value was computed against the built packages. Both categories split into first-letter buckets, and one letter of each is chunked (`graph/f-1` … `control/s-1`). Aliases keep a page that states the relation. Gates: generator tests 16/16, doc-test pass, `docs:code-check`, cast budget 0, layout 0 errors (allowlist gained `graph`, `control` and the shared buckets), generator `--check`, async-samples, prettier and oxlint clean.
- [x] 2026-12-24 · #3020 phase 3 wave 5. Mathematica-style reference pages for `functions/special` (390 new pages, 1085 total) under `docs/reference/functions/functions/special/`, in 25 first-letter buckets plus an index. Every page's Details is grounded in the real implementation, and every `// =>` value was computed against the built packages and checked by the doc-test at 1e-12 tolerance. The API index now links these pages, and the two case-colliding names `MeijerG` / `meijerG` keep both pages under the `-2` suffix rule. Gates: doc-test 4/4 pass, generator `--check`, layout 0 errors, `docs:code-check` 0 MUST, cast budget 0, async-samples 28/28, prettier and oxlint clean.
- [x] 2026-12-24 · #3020 phase 3 wave 5 residue (#3075). The linkRankCentrality page's Examples no longer carries the note to the page author ("the function is async, so a fenced sample would need to await the call; keep the values in prose"); the paragraph is reader-facing prose only, with the value `[0.25, 0.25, 0.25, 0.25]` measured against the built `@danielsimonjr/mathts-functions`. A grep over the graph and control pages finds no other author-facing note. Gates: async-samples 28/28, doc-test 5/5, generator tests 21/21, generator `--check`, API-index `--check`, layout 0 errors, prettier clean.
- [x] 2026-12-24 · #3020 phase 3 wave 5. Mathematica-style reference pages for `functions/image` (368 pages; 652 -> 1020 total) under `docs/reference/functions/functions/image/`. Every page is grounded in the real implementation, and every `// =>` value was computed against the built packages and checked by the doc-test at 1e-12 tolerance. The generator gained the `functions/image` category (19 letter buckets + index, all under the 25-file cap), and the public API index links the new pages. The layout gate surfaced the 10 shared letter-bucket and `image`-area duplicates only once the pages were tracked; `tools/test/layout-allowlist.json` documents the 9 bucket keys (`a`, `c`, `g`, `i-1`, `i-2`, `k-l`, `m`, `n-q`, `r`) and the `image` area triplet with wave-5 reasons, and the generator test pins `functions/image` at 368. Gates (on the pushed tree): generator tests 16/16, doc-test 4/4, layout 0 errors and its pin 32/32, `docs:code-check` 0 MUST, cast budget 0, async-samples 28/28, API-index `--check`, generator `--check`, prettier and oxlint clean.
- [x] 2026-12-24 · #3020 phase 3 wave 4. Mathematica-style reference pages for `functions/scalar` (81) and `functions/pde` (114; 195 new pages, 575 total) under `docs/reference/functions/functions/`. The generator writes Promise-returning usage lines as declarations for the async-sample scanner; the doc-test scope gains the `functions` and `expression` packages. Every page's Details is grounded in the real implementation, and every `// =>` value was computed against the built packages. Gates: generator tests, doc-test pass, layout 0 errors, prettier and oxlint clean.
- [x] 2026-12-24 · #3020 phase 3 wave 4. Mathematica-style reference pages for `functions/numbertheory` (144) and `functions/combinatorics` (128; 272 new pages, 652 total) under `docs/reference/functions/functions/`. Every page's Details is grounded in the real implementation and tests, and every `// =>` value was computed against the built packages and checked by the doc-test at 1e-12 tolerance. The doc-test scope now includes `@danielsimonjr/mathts-functions`; a page-local declaration shadows a same-named export, and Prettier-wrapped method chains are joined before evaluation. Promise-returning functions get a `function name(...): Promise<T>;` Usage line and prose-only examples. Gates: generator tests 9/9, doc-test pass, async-samples 28/28, `docs:code-check` 0 MUST, cast budget 0, layout 0 errors (allowlist gained `functions`, `combinatorics`, `numbertheory`, and the shared buckets `a-b`, `c-e`, `i-l`), generator `--check`, prettier and oxlint clean.
- [x] 2026-12-24 · #3020 phase 3 wave 4. Mathematica-style reference pages for the two statistics categories (`statistics/descriptive-measures` 148, `statistics/distribution-functions` 120; 268 new pages, 648 total) under `docs/reference/functions/statistics/`. Every page is grounded in the real implementation and every `// =>` value was computed against the built packages. The generator gained `fileStems` case-collision suffixes, and the doc-test scope covers every documented statistics name (falling back from the statistics package root to the functions package for the cdflib/scipy aliases), validates every relative page link, and injects the `*Dist` distribution objects. Gates: generator tests 9/9, doc-test pass, layout 0 errors, prettier and oxlint clean.
- [x] 2026-12-24 · #3020 phase 3 wave 4. Mathematica-style reference pages for the `statistics/families` category (241 new pages, 621 total) under `docs/reference/functions/statistics/families/`. Every page's Details is grounded in the real implementation, and every `// =>` value was computed against the built packages. The doc-test scope now covers the statistics package (root export, including `Unit` and the stochastic-process helpers), so every families example runs against the built `@danielsimonjr/mathts-statistics`. Gates: generator tests 9/9, doc-test pass, `docs:code-check` 0 MUST, cast budget 0, layout 0 errors (allowlist gained the statistics reference path, the `families` path and the shared `a-b`, `s` and `t-v` buckets), prettier and oxlint clean.
- [x] 2026-12-24 · #3020 phase 3 wave 3. Mathematica-style reference pages for the seven core categories (`core/types` 57, `core/type-guards` 32, `core/numeric` 10, `core/factory-substrate` 7, `core/special-functions` 1, `core/decimal` 1, `core/collections` 1; 109 new pages, 380 total) under `docs/reference/functions/core/`. Every page's Details is grounded in the real implementation, and every `// =>` value was computed against the built packages. The doc-test scope now covers the four core surfaces (root `/internal` `/factory-substrate` `/special`), with the root surface winning name collisions; the two-category selection counts are pinned by a unit test. Gates: generator tests 9/9, doc-test pass, `docs:code-check` 0 MUST, cast budget 0, layout 0 errors (allowlist gained the seven core reference paths plus the shared `i` bucket), prettier and oxlint clean.
- [x] 2026-12-24 · #3020 phase 3 wave 3. Mathematica-style reference pages for 98 more functions across seven pairs — `functions/finance` (28), `functions/composite` (17), `functions/support` (24), `matrix/types` (9), `matrix/bridge` (8), `matrix/(root)` (1), `expression/scalar-tree` (11). File stems now disambiguate case-only collisions (`HadamardMatrix` vs `hadamardMatrix` → `HadamardMatrix.md` / `hadamardMatrix-2.md`), pinned by a unit test. The doc-test scope gained the functions/matrix/expression exports and runs examples inside a `with` scope so a local `const` shadows a same-named export. Gates: generator tests 9/9, doc-test pass, `docs:code-check` 0 MUST, cast budget 0, layout 0 errors (allowlist gained the new reference-page paths and the shared `c` bucket).
- [x] 2026-12-24 · #3020 phase 3 wave 2. Mathematica-style reference pages for all 225 `geometry/regions` functions under `docs/reference/functions/geometry/regions/`, plus a generated category index. `tools/function-pages/generate-function-pages.mjs` now covers several categories, with buckets, indexes and See Also links per category, and splits a single first letter over the 25-file cap into numbered buckets (`r-1`, `r-2`), both pinned by unit tests. The doc-test joins statements Prettier wrapped across lines. Every `// =>` value was computed against the built packages. Gates: generator tests 9/9, doc-test pass, `docs:code-check` 0 MUST, cast budget 0, layout 0 errors (allowlist gained `regions` and `docs/reference/functions/geometry`).
- [x] 2026-12-24 · #3020 phase 2. `tools/generate-functions-reference.mjs` reads the committed function inventory to render classification, surfaces and the first signature of each export in `docs/reference/functions.md` and its `.html` mirror, with inventory counts and the 59-name non-functions gap section. A missing or stale inventory fails `docs:functions:check` with the `bun run docs:deps` instruction. Verified: `node tools/generate-functions-reference.mjs --check` (10 blocks, 6998 exports reconcile), 53 targeted tests, `docs:code-check` 0 MUST issues, cast budget root source=0, prettier clean.
- [x] 2026-12-19 · #2691 Lane A (`99ef3f3a7`). Core source and tests each have zero forced casts. CI and prepush check separate budgets for each package. All 3,146 core tests and both packed consumer checks passed.
- [x] 2026-12-19 #2669 Part 2b. Extract native statistics and delegate MathJS reductions through the 32-line compat shim. All 213 targeted compat tests passed. Functions uses the statistics kernels workspace to avoid a dependency cycle with the statistics facade.
- [x] 2026-12-19 · #1855 Slice 4. Compat matches mathjs 15.3.0 for sparse storage, statistics, diagnostics, ODE results, ranges, unit products and zeta. Large numeric Bernoulli indices use native overflow handling to prevent hangs. All 26 pins and 603 related tests passed.
- [x] 2026-12-19 · #1855 Slice 3 (`53112d944`). Compat matches mathjs 15.3.0 for F5, F8, F11, F16, F17, F19, and F24 matrix results. All 31 parity checks and 6,061 compat tests passed with Node 22 for child processes. BigNumber and bigint cases remain under #2416.
- [x] 2026-12-19 #2484. Compat now matches mathjs for dynamic scope and parser lookups and recursive numeric array dispersion. [Strict NodeNext verification](compat/docs/baseline/issue-2484-closeout-2026-12-19.md) confirms 34 diagnostics remain, with seven shared upstream and 27 intentionally strict. Both packed consumer checks passed.
- [x] 2026-12-19 · #1855 Slice 1 (#2669). Compat delegates `lyap`, `pinv`, and `corr` to shared factories to remove duplicate implementations. The adapters preserve mathjs result classes, getter order, and empty-row errors. All 6,030 compat tests passed with Node 22 for child processes.
- [x] 2026-11-21 · five-axis pass (Batch K2, ODE and #968 items: #968, #1156): speed - typed `floor` of 1e6 non-integer values takes 21 to 26 ms (the `Math.floor` loop 3 ms; the first draft read the config once for each element and took 174 ms, then an exact pre-filter and one config read for each call), mathjs 15.2.0 takes 8 to 12 s for the same Array; a repeated Bluestein length is about 1.6 times faster (interleaved old and new `fftExactFloat64` in one process, median ratio 1.55 to 1.9 at n = 1000, 1e4 and 1e5 on Node and Bun; through the public `fft` separate runs give 1.3 to 1.6), not the 5x of the issue (the cache removes one of three length-`convLen` transforms and the chirp); the stiffness hint costs n + 1 calls of `f` and one `eigvals` at the failure point only, for n up to 200; stability - every new test was RED first (1156 file 10 of 13; 968 file 51 of 62 plus the two `sampleN` allocation cases that crash the worker before the fix), and passes under `bun test` (75 of 75) and vitest; no time-based assertion, every ODE bound is a count of calls of `f`; five old pins changed with the rule that they encoded (the `csd` doubling convention, the `Math.floor` and `Math.ceil` oracles near 1e-300, the `subtract(sparse, dense)` Array result, the mod grid `x + 0`, the BigNumber `fix` oracle that was core, which has no snap); no tolerance widened; reliability - functions 13136 tests (4 failed in the first full run: three are the pins above, the fourth is the guard that no file passes `arraySize(...)` as a result size, which the new array-to-matrix helpers broke and which now use `collectionSize`; the four files and 133 arithmetic and sparse files rerun green after the last source edit), compat 616, expression 2304, workbook 381, plot 128, integration 251; typecheck 47 of 47 tasks; `bun run lint` zero warnings; `check-code-docs` 0 MUST issues; the bundle line `functions/dist/subpath-evaluate.js` raised by hand from 1395643 to 1413399 bytes (+17756, 1.27%: about 600 lines of new code); security - `sampleN` rejects a count that is not a non-negative integer and a count above `MAX_ALLOC_ELEMENTS` before it allocates (`sampleN(1e12)` allocated until the engine refused); the hint computation is bounded by a dimension cap and a try/catch that never replaces the budget error; maintainability - one `modWithFloor` kernel serves the typed and the factory `mod`, one `odeForwardJacobian` serves the hint and the stiff solvers, one `_isNonFinite` replaces three inline tests, one snap helper serves the number rows; clones before and after: exact groups 11 to 10 (units 23 to 21), text-identical 3 and 3, near pairs 297 and 297 (0.9 or more: 19 to 18); the removed exact group is `forwardTwiddles` of `functions/src/signal/fft-core-f64.ts` and `packages/workerpool/src/fft-core.ts`, now a near pair (0.71), declined: the workerpool copy is a published fork with no Bluestein path, so the recency stamp that the shared byte budget needs would be dead code there; left - findings filed by the lead: #1370, #1371, #1374 (dense and sparse `multiply` and `divide` result type), #1375 (BigNumber tableau from doubles), #1376 (negative `tol`); the same-pattern item not changed: `modNumber` of `functions/src/plain/number/arithmetic.ts` (no caller); code review added five changes: the BigNumber row of `mod` snaps as the number row does, one overflow-safe first-step norm (`odeRmsNorm`) serves `solveODE`, `solveODESystem`, `solveDDE` and `solveDAE`, `floor` of an integer BigNumber skips the snap (1e5 calls take 5 to 13 ms; a non-integer takes about 330 ms), `mod` of a finite pair with a quotient of 2^53 or more is exact, and the budget error of a BigNumber run names the real time; `csd` and `coherence` keep the symmetric Hann window and no detrend, so a default call still differs from SciPy there; the absolute error test of RK23 and RK45 stays (mathjs parity), a design decision for the lead.
- [x] 2026-11-21 · five-axis pass (Batch A2, wasm-backend: #1172, #1260, #1026, #1028, #1019): speed - an in-place glue call (`array_scale_inplace`, 4 values, with the new write-back) takes 1.07 us (best of 3 x 20000 calls, Node 26.13); not compared with the base, whose glue wrote nothing back; the cancellation sum adds O(n) work per pivot to an O(n^3) elimination and is not benchmarked; `round_f64` has no caller on a hot path; `assembly/build/mathts.js` is 95918 bytes (base 93147), `mathts.wasm` 64867 bytes (base budget 64091); stability - 8 new test files (matrix 1172 and 1260, functions 1260, core `wasm-abort`, assembly `glue-write-back`, `glue-table-sweep`, `subpath-imports`, `qr-column-range`) and 2 edited (`assembly/tests/run.js`, the #1113 kernel test), each matrix test under `bun test` and vitest, each assembly test under Node 22.12.0, 22.23.5, 24.22.3, 26.13.0 and Bun; red counts at base: 108 of 163 (#1260), 19 of 26 (#1172), 1 of 44 (#1028), 43 of 46 (#1026), 8 of 10 on Node and 6 of 10 on Bun (#1019); the sweep calls all 175 exports of the table through the debug glue with two argument sets (175 of 175 exercised, 0 kernels write an input); the abort-text pins of the #1113 kernel test are unchanged, and each surface pins its abort text of before (the glue, the two `WasmLoader` classes, `WASMBackend`); reliability - full `matrix` suite 1772 pass, matrix backends and security 240, `tests/wasm` 38, assembly chain exit 0 under Bun and each test file exit 0 under Node, `consumer-typecheck` PASS (29 entry points, 3095 callable exports, 36 README fences) with the new `./debug.js`, export lock: the new entry `./debug.js`, the five `abort_*` exports of the two glue entries and three names of `core` `/internal` (`guardWasmAborts`, `translateWasmAbort`, `WASM_ABORT_TEXT`), bundle budget raised by hand on 7 lines; security - the SHA-384 manifest regenerates in the build and the new test pins the digest of both binary subpaths; both binaries lost their only import (`env.abort`), so a loader needs no host function; maintainability - `OUTPUT_PARAMS` classifies each of the 317 typed-array parameters and the build fails on drift in either direction, the stale limitation note of `assembly/COVERAGE_AUDIT.md` is rewritten, declutter 11 exact groups, 3 text-identical groups and 298 near pairs before and after (no new clone); left, by decision - the glue never frees lowered buffers (#1365), fixed absolute floors in other kernels and the determinant partial-product overflow (#1366), `size` and `parallelMatrixSize` read only the first entry (#1367). The abort message and position are kept: the binary stores them in globals before its trap, the glue throws them as its `Error` text of before, and the loaders (`guardWasmAborts` of `core`) throw their own text of before (`WASM abort`, `AS WASM abort`) with the message and position as the `cause`; the guard costs about 15 ns a call (one call per `WASMBackend.multiply`, about 7 us at the threshold).
- [x] 2026-11-21 · five-axis pass (Batch I2, bessel-engine-legendre-zeta: #1331, #1332, #1334, #1327): speed - `besselJ(4e9 + 0.5, 1000)` 15.8 s to 0 ms and `besselY(4e9 + 0.5, 1e8)` 15.7 s to 0 ms (the zero and overflow bounds run before the loop), the real-order recurrence costs 5.7 to 5.9 ns a step (1e7 steps in 57 ms, bun, one process) against 7.4 ns for the integer forward loop of main; the step divides by x (`2 (mu + i) y / x`) and does not multiply by `2 / x`, which is Infinity below x = 5.6e-309, and the division is not visible next to the 5.7 ns of the step; `besselI(0, x)` for x from 0 to 20 3.0 to 3.4 us to 0.47 to 0.59 us a call (200000 calls); `hermiteH` runs the full degree with the power-of-2 scale, 7.2 ns a step (1e8 steps in 716 ms), so one call at its new limit 2.5e9 takes about 18 s, `laguerreL` 15.3 ns a step (algorithm unchanged); stability - `functions/tests/special/bessel/bessel-engine-i2.test.ts` is new and runs under `bun test` and vitest, written RED first (D1 5 of 6, polynomials 14 of 22, zeta 12 of 24, J and Y 19 of 120 plus the loop bounds that did not return, I and K 40 of 50), the pinned `hermiteH` NaN tests and two `RangeError` pins (`besselY(MAX, 2)`, `besselY(3e9, 5)`) moved with a reason, no tolerance widened, every value from mpmath 1.3.0 on the exact double, the measured error of each family is in its test comment (B1 worst 0.083 of its bound, besselI 2.2e-15, besselK 6.3e-16 and 3.9e-14 at x = 1e-300); reliability - the closure test of `kernel-serialization-special.test.ts` finds a scalar that a kernel calls and does not list (it failed RED on besselI, besselJ, besselY, beta, betainc, gamma, then passed), the AssemblyScript `legendreP`, `chebyshevT`, `hermiteH`, `laguerreL`, `lgamma` and `_besselJn` give the JavaScript bits (the Miller-path test pins `Object.is`), WASM binary and SHA-384 manifest rebuilt; security - the work of one call is bounded in total: the order limit 2500000000 for real orders and `hermiteH`, the array forms of besselJ, besselY and besselI count their steps and throw `RangeError` above the budget of one call (the array form of a non-integer order had no guard); maintainability - one `sinPiScalar`/`cosPiScalar` pair serves gamma, lgamma, besselJ, zeta and the AS copy, one K core (`besselKReal`) serves besselK and the negative-order besselI, `besselK01` is gone, one Temme/Steed core (`besselJYTemme`) with `besselCF1`, `besselYTemmeStart` and `besselYUpward`, the zeta reflection is one typed path for number, BigNumber and Complex, `besselIScalar` lost its `factorial` and `pow` loop; left - #1361 (order near the limit takes up to 18 s), `zeta(-1e-10)` loses digits (`zeta(1 + 1e-10)` has no `expm1`, #1364), the Complex `zeta` overflows above |s| of about 341 (#1363); the review and fix rounds closed #1362, the integer-order Hankel phase, the AS `bessel_yn_f64`, the dead `x === 0` branch and the `wasm <label>` rows (see the next line). Clones before (3b2ffe60) and after: 11 exact groups, 3 text-identical groups, 298 near pairs both times; 4 pairs added and 4 removed, all in the code of this batch, and each declined: the AssemblyScript `_sinPi` against `sinPiScalar` (the AS module cannot import JavaScript, the parity test pins the two), `hermiteH` against `laguerreL` and `chebyshevT` against `legendreP` in AS and in JavaScript (two different three-term recurrences with a scale in the loop; a shared helper adds a call to a loop of 5 to 15 ns a step and a new entry in each kernel list), and the pair `besselJRealOrder` against `besselYRealOrder` is gone. Bundle budget: five lines raised by hand to the measured head value, `mathts-as.wasm` (functions, matrix, `assembly/build/mathts.wasm`) 64091 to 65226 bytes (+1135, +1.8%: exact `_sinPi`, the scaled `hermiteH` and `laguerreL`, the `_besselJn` bound and product), `assembly/build/mathts-debug.wasm` 124385 to 125911 and `functions/dist/subpath-evaluate.js` 1395643 to 1417491 (+21848 against the line, +1.6%; main was not rebuilt, so its own offset from the line, up to 1%, is inside the figure; the J/Y engine, the I/K core and the zeta reflection are the additions); `functions/dist/index.js` grew 14740 bytes (+0.7%, inside the tolerance, line not changed).
- [x] 2026-11-21 · five-axis pass (Batch I2 fix round: #1362, code review F1 to F6): speed - `besselK(1e15, 701)` did not return with the challenger rescale and is now Infinity in 0 ms (a gate from the uniform exponent runs before any loop), `besselK(2e8, 701)` 0 ms; J0 and Y1 (median ns per call, 6 interleaved rounds, three runs, bun and node): [4, 13) 255-451 to 964-1165 (CF1 needs about x steps), [13, 17) 598-880 to 863-1095, [17, 100) 778-1042 to 370-690 (the exact-phase Hankel expansion), [0, 4) the same code and 151-247 to 210-419 (run-to-run noise of the module, not a code change); stability - `functions/tests/special/bessel/bessel-fixer-i2.test.ts` (25 tests), `bessel-integer-order-engine.test.ts` and `bessel-huge-x.test.ts` were RED first (30 of 37) and pass under `bun test` and vitest, every value from mpmath 1.3.0 at 60 or 300 digits; three pins moved with a reason (`besselK(MAX, 1e4)` 0 to Infinity, Y and J_n of Infinity NaN to 0); reliability - one rule in two copies for the integer-order J0, J1, Y0, Y1 (JS and AS: series to 4, CF1 and Steed below 17, exact Hankel phase), the AS `_besselYn` uses the `besselYLogBound` expression, `special-as-wasm.test.ts` stays at 1e-12; security - besselK has the order limit 2500000000 and an array guard (`assertBesselKArrayWork`) that counts only the elements that the gate does not decide; maintainability - one `besselKGate` serves the scalar and the array guard. Bundle budget, raised by hand to the measured value: `mathts-as.wasm` (functions, matrix, `assembly/build/mathts.wasm`) 65226 to 66447 bytes (+1221, +1.9%: `_besselJYSteed`), `mathts-debug.wasm` 125911 to 127683, and the three `evaluate` bundles that main added 1293525 to 1308714, 1293892 to 1309081 and 1303496 to 1318681 (+15189, +1.2%: the JS of this batch). Clones: 298 near pairs before, 297 after, none added (the `_besselHankel` and `besselHankel` pair is gone). Left: none of F1 to F6.
- [x] 2026-11-20 · five-axis pass (Batch C2, DenseMatrix arguments: #976, #977, #1003, #1036): speed - the receiver test of the expression sandbox is O(1) (internal slot and prototype); a key count there made `x[1]+x[2]+x[3]` on a 1e6-entry `Float64Array` take 5.5 s, against 0.1 s at main, so the key count stays in the result guard only (about 1 us per stored entry, ruling L2); the entry check of `new DenseMatrix(rows, cols, array)` copies in one pass, and no slowdown was seen for a 1000 x 1000 input; the matrix bundle grows by 3.4 KB (the right-hand-side reader and the entry checks), and its budget line is raised to the measured size; stability - every new test was RED first under `bun test` (plain numeric buffer 3 of 6 and receiver 1 of 1, decomposition entry check 3 of 4, right-hand-side reader and typed or sparse `b` 11 of 16) and passes under `bun test` and vitest, with no wall-clock assertion; the expression heap-budget test timed out once in an earlier full run under load and passes alone and in the final run (F10, filed by the lead, not changed here); reliability - on the final tree, suites matrix 1624, expression 2263, functions 12836, linalg 7, tensor 502, compat 432 tests pass, and core 2000 after the conversion change; typecheck of core, matrix, expression and functions; `bun run lint` zero warnings; `check-code-docs` 0 MUST issues; export lock refreshed for the new names; security - the result guard accepts a typed array only as a plain numeric buffer inside a branded matrix, and the receiver allowlist refuses a typed-array subclass, a changed prototype and a Proxy (before, `instanceof` let a subclass method run); maintainability - one right-hand-side reader (`readRightHandSide`) for `linsolve` and `lstsq`, one matrix-argument reader (`matrixRows`), one typed-array rule (`isNumberTypedArray`) and one set of to-number conversions (`core/src/typed-function/number-input.ts`, which the typed-function conversions also use), one entry check (`assertNestedEntry`), one brand definition (`NATIVE_MATRIX_BRAND`); clones before and after: 10 exact groups, 3 text-identical groups and 297 near pairs each (clones.json of both runs); no pair names a file of this change. the zero axis of a matrix argument comes from the core size reader `matrixSize` of B2 (#1348) in `linsolve`, `lstsq`, `readRightHandSide` and the matrix functions, and `keepReportedShape` is gone; NOT done: the 98 functions that index a native matrix as a nested array are batch C3; where mathjs throws on an inexact implicit number-to-BigNumber or number-to-Fraction conversion (for example `lusolve([[1, 2], [3, 4]], [bignumber(5), bignumber(11)])`), MathTS returns a value, because the core conversion table has no such guard (a library-wide change, returned to the lead with a measured patch); `lstsq` refuses a BigNumber, Fraction or Complex entry (mathjs has no `lstsq`, lead decision); `det('abc')` returns `'abc'`, as mathjs 15.2.0 does (ruling L1).
- [x] 2026-11-20 · five-axis pass (Batch G, complex-scalar: #1283, #1282, #1086, #996, #1259): speed - factory `round(x)` of a number 38.8 us a call (the string path) to 0.18 us (1e6 calls 38804 ms to 177.5 ms), typed `round(x, 2)` 1e6 calls 403 ms to 168 ms on data with no tie, 7.1 us a call on data where every value is within the snap of a tie (the exact path; mathjs takes about 39 us on the same data), `round(Array 1e6)` 174 ms to 95 ms, `round(matrix 1e6)` 655 ms to 206 ms, `round(Float64Array 1e6)` 15.7 ms to 17.1 ms; best of 3 on a machine that two other worktrees loaded, so a figure moves 2x between runs; stability - 12 new test files and 4 edited (the old pins of the wrong tie rule), each under `bun test` and vitest, the red counts at base were 49 of 75 (#1283), 18 of 34 (#1086), 7 of 7 (#1282), 9 of 18 (#1259), 10 of 21 (the Complex modulus) and 100 of 136, 51 of 89 and 4 of 4 (#996 in core, functions and compat); the differentials are seeded and carry no explicit time limit (the core one took 6.2 s under `bun test` against the limit of 5 s, so each tolerance pair is its own test of 4224 comparisons); reliability - core 2240 tests, compat 445, functions 12670 in 636 files (one timeout of the 120 s type-fixture test when six shards ran at once; it passes alone in 10.6 s), the reference differential of the shipped dist against mathjs 15.2.0 has 0 mismatches in 1,140,426 checks, the 400k-string differential of `Complex.parse` has 0 differences, export lock clean (4 names added), `bun run lint` zero warnings, typecheck clean, three bundle budget lines raised by hand with a measured reason (core +1.05% and +1.11%, `expression evaluate` +1.22%; main did not change those sources); security - `Complex.parse` and `complex(string)` reject text that is not a number (the old code read a prefix and gave NaN or a wrong value), `round` throws a `TypeError` for a count that is not an integer; maintainability - one number kernel (`roundNumberTol`) serves the factory and the typed round, one BigNumber kernel (`roundBigNumberDecimals`) serves both, a false `ComplexConstructor` type in `nthRoots` is gone, the Complex modulus has one NaN rule for abs, log and sqrt; left - N1 the dead `createTyped` with a false `string` overload, N2 default-scope `nthRoot(-4, 2)` (NaN, mathjs throws), N3 default-scope `mod(-5, 3)` (-2, mathjs 1), N4 wasm `round_f64` ties to even (not wired), N5 `floor`, `ceil` and `fix` take no count, N6 `Complex.abs` of two infinite parts (Infinity by design), N7 the global conversion order (typed `round(5n)` is Fraction 5), and plan section 9: `round(array, n)` throws, `F.pow(-8, 1/3)` is 1 ulp off, typed `hypot(Infinity, NaN, bignumber(1))` returns a number, default-scope `sqrt(-4)^2` has a 4.9e-16 imaginary part, core BigNumber `round` has no snap.
- [x] 2026-11-21 · five-axis pass (Batch G fixer, review F1 to F5): speed - `hypot` of a list longer than 32768 numbers no longer spreads onto the stack (130000 ones threw `RangeError`, now `Math.sqrt(130000)`), `norm(v, Infinity)` loops instead of spreading; the wall-clock gate self-test ran on the final build; stability - 5 test files new or rewritten (core `complex-pow-1086`, `complex-modulus-nan-1259`; functions `complex-pow-1086`, `round-collection-count-996`, `hypot-nan-1259`; workerpool `scaled-ssq-infinity-1259`) and the #1285 pin moved by the ruling, each red first and green under `bun test` and vitest; the pow and cbrt oracles are live mathjs in the same process on a seeded corpus of 20000 pairs, so no literal depends on the libm of one engine; reliability - one IEEE rule for `hypot`, `abs` of a Complex, `norm` (vector, Frobenius, matrix 2-norm) and `distance` on the typed, factory, BigNumber, compat and worker paths; `Complex.pow` equals complex.js bit for bit; full suites core 2288, compat 448, parallel 589, functions 12765; security - the linear-time `Complex.parse` (#1283, ReDoS) has its gate `complex-parse-linear`; maintainability - one cube-root formula (`Complex.cbrt`, `Complex.cbrtRoots`) replaces three copies (typed `cbrtAllRoots`, factory `_cbrtComplex`, `pow(1/3)` in the typed and default-scope rows), the bypass in `powReal` is gone, `round` collection rows reuse `mapEachLeaf`; `Complex.pow` keeps the IEEE value where complex.js computes Infinity * 0 (named in the changeset); round 2 fixed the typed `hypot` of a BigNumber with two or more numbers, the AssemblyScript `complex_abs`/`complex_array_abs`, the spreads in `gradientDescent` and `eig` (one `hypotList` in `functions/src/utils/hypot-list.ts`); the factory `distance` d*d loop takes no Complex (each caller rejects it), so it has no defect; left - `Complex.log` against complex.js is #1350, the sign of zero of `sqrt(complex(-7, -0))` is #1351.
- [x] 2026-11-20 · five-axis pass (Batch B2, expm, sylvester, empty pow: #1264, #1265, #1278): speed - not measured; the `Array, number` body of `pow` moved into `matrixPowNumber` without a change of the loop, `expm` of a boxed matrix still calls the same Padé kernel, and `sylvester` of a wrong shape now stops before `schur` and `multiply` (it ran a failing product and printed a fallback line); stability - 2 new test files, each run under `bun test` and vitest (`functions/tests/dogfood-1264-1265-1278-b2.test.ts` 15 tests, 13 failed at base and 2 are pins of the unchanged paths; `compat/tests/dogfood-1278-native-empty.test.ts` 7 tests, 7 failed at base), no tolerance widened, the iterative `sqrtm` values use `toBeCloseTo(.., 9)`; reliability - 56 `functions` test files that name `pow`, `expm`, `sqrtm`, `sylvester`, `lyap`, `kron` or the adapter pass under vitest (1794 tests), the `compat` suite passes (35 files, 439 tests), `bun run typecheck` and `bun run lint` are clean, `node tools/test/check-code-docs.mjs` reports 0 MUST issues, the bundle budget passes; one existing test changed its pin (`expm` of a non-empty sparse matrix is a sparse matrix, was an Array); security - no change (a wrong shape is rejected earlier, with a `RangeError`; no new input path); maintainability - one shape read (`squareOrder`), one `SparseLike` type, one `sparseToArray` and one exponent check (`assertMatrixExponent`) serve `expm` and `pow`; the adapter rule for an empty result is in one place (`denseToPublic`). Clones before and after: 10 exact groups, 3 text-identical groups, 298 near pairs, no change; the 6 near pairs that name a changed file are the same before and after and are old code. NOT done (outside the three issues): `multiply`, `add`, `subtract`, `concat` and `diag` of 0 x 0 bridge matrices give a result of the 1-D size `[0]`, so a compat call with a native `zeros(0, 0)` still returns `[]` (a new issue); `add(Matrix, Array)` returns an Array (#993); `pow([], -1)` still throws, while `factory_pow([], -1)` returns `[]`; `pow` of a matrix with a BigNumber or Complex entry still throws `TypeError`.
- [x] 2026-11-20 · five-axis pass (Batch B2 fixer: #1264, #1265, #1278, #1337, #1335): speed - not measured as a wall clock; the square error text is built only on the failing branch (no closure on the WASM and eig paths), `collectionSize` allocates one size array per matrix call, not per entry; stability - 4 new test files and 4 extended (core `matrix-size-square-error`, functions `dogfood-1337-conversion-size`, `dogfood-1337-freqz-vector`, `dogfood-1264-unary-container`, square-error class, pinv container, result size, compat empty shape); one existing pin changed its class (`dogfood-1219-lusolve-complex`: the lu square error is a `RangeError`, was `Error`) and one its size (`pinv(matrix([3, 4]))` is `[2]`, was `[2, 1]`); the `concat` and `diag` items of #1337 are pins (mathjs gives `[0]` too), RED with the src diff reverted (functions 28, compat 6, core 4 failed) and GREEN under `bun test` and vitest, no tolerance widened; reliability - functions 639 files and 12648 tests, matrix 1583, core 2004, compat 457, tensor 502, autograd 382, expression 2247 pass under vitest, typecheck 17 of 17 tasks of the six changed packages, lint zero warnings, `check-code-docs` 0 MUST; security - no new input path (a wrong shape is refused with a `RangeError`); maintainability - one size reader (`matrixSize`, core) replaces the local size reads of eleven sites in `functions` and `compat` (the factory `size` among them), one square error (`notSquareError`, core) serves 58 sites in five packages, the sparse constructor holds the one empty-size rule (`sparseOfSize` lost its copy), one `pinvOfSize` serves the Array and the boxed `pinv`. Bundle budget: two lines raised by hand to the measured head value, functions/dist/index.js 2152724 to 2175028 bytes (main measures 2170878, the branch adds 4150) and compat/dist/index.js 31427 to 32037 (the branch adds 610). Clones before (8ed27bf9) and after: 10 exact groups, 3 text-identical groups, 298 near pairs, no change. Filed (pre-existing, outside the mechanism): #1342 set functions, #1343 logical and binary functions of a matrix pair, #1344 reductions of an empty matrix, #1345 `fraction(matrix)`, #1346 `multiply(sparse, dense)` storage. NOT done: compat `add`, `subtract` and `multiply` of non-empty matrices give an Array (#993, lead ruling L1); #1335 stays open for the boolean storage decision with #993; `keepReportedShape` of the matrix package is left to batch C2, which imports `matrixSize`.
- [x] 2026-11-20 · five-axis pass (Batch F2, bignumber-integer: #1164, #1097, #1096, #1137, #1093): speed - `isPrime(bignumber('4294967296.5'))` 0.38 ms (did not end), `permutations(2^53, 2)` 0.003 ms (stack overflow), `combinations(bignumber(1000), bignumber(500))` 1.4 ms, `xgcd` of a 24-digit and a 15-digit BigNumber 0.61 ms, `isPrime(2^127 - 1)` 8.1 ms, `new MathJSDenseMatrix(rows)` of a 500 x 500 array 1.5 ms where HEAD takes 2.5 ms (ratio 0.60 to 0.64, median of 200 runs, node, three processes; the first version of the leaf test gave 1.41 to 1.50, and the test `typeof child === 'number'` first removed the cost); stability - 81 tests in `functions/tests/bignumber-integer-f2.test.ts` and 132 in `compat/tests/bignumber-integer-f2.test.ts`, written RED first (48 of 67 failed and 1 was skipped because the old code does not end; 61 of 87 failed), then GREEN under vitest and `bun test --isolate`; per issue (functions + compat): #1164 29 + 6, #1097 31 + 40, #1096 5 + 2, #1137 3, #1093 13 + 84; no wall-clock assertion; reliability - `tsc` of `functions`, `compat` and `expression` (source and test configs) exit 0, `oxlint --deny-warnings` exit 0, suites functions 633 files and 12629 tests, compat 35 files and 564 tests, expression 83 files and 2247 tests, export lock 3887 names unchanged (the only change of the lock is `gcdBigInt` of #1137), both compat name generators `--check` pass; security - the exact bigint loops of `combinations`, `combinationsWithRep`, `permutations` and `multinomial` call `assertLoopOrder` before they run, so a BigNumber argument has the bound of a number argument; `isPrime` is a proof below 3317044064679887385961981 and probabilistic above it, as in mathjs; maintainability - 5 factory files and the digit-array code of decimal.js (`utils/bignumber/bitwise.ts` lost about 100 lines) are deleted, the shared bigint gcd has one copy (`gcdBigInt`; the factory `gcd` and `lcm` keep their own loops, D2), parse and evaluate run one implementation of `combinations`, `combinationsWithRep`, `permutations` and `multinomial`, and one floored `mod` of two BigNumbers (`flooredModBigNumber`), clones before and after: 298 near pairs and 10 exact groups both times (0 added, 0 removed), 1362 files before and 1357 after; deviations - xgcd of BigNumbers is exact and not rounded to the precision (D-A), `xgcd(0, 0)` of BigNumbers keeps the mathjs middle number 0 (D-B), typed `multinomial([[1, 2], [3]])` flattens (60) and the parse path throws `DimensionError` (D-C), the parse-path `nthRoot` stays on the factory (D-D), `bigint` and Fraction arguments of `combinations` and `permutations` keep number results (D-E), `combinationsWithRep` joined the batch (D-F), the `Array.isArray` count of the validation-cost test in `dogfood-1092-1273-ragged-matrix.test.ts` uses bigint leaves because a number leaf is tested by `typeof` (D-G), `combinations(200, 100)` is the correctly rounded `9.054851465610328e+58` (mathjs `...331e+58`) and `combinationsWithRep(1e20, 2)` is `5e+39` (mathjs `5e+19`); NOT done - the container of `xgcd` (Array or DenseMatrix) is unchanged by order, it shares its cause with `compile.ts:470`; `gcd`, `lcm` and `nthRoot` keep two implementations (factory and typed); bigint modular inverse has 3 copies (`modInverseBig`, `invModP`, `invMod`) and number gcd has 5 copies (`gcdNum`, `gcdInt`, `_gcd`, `elementary-solve.ts:112`, `algebra.ts:392`); typed `bitXor`, `bitNot` and the shifts throw for an infinite BigNumber (mathjs returns a value); typed `gcd` and `lcm` have no collection rows; `factorial(bignumber(2.5))` gives the gamma value (mathjs throws); `sparse` is not in the parse scope.
- [x] 2026-11-21 · five-axis pass (Batch F2 fixer: code-review findings 1-3, lead rulings; #1164, #1097): speed - `BigNumber.fromBigInt(10n ** 40000n)` 2722 ms to 24 ms and `xgcd(bignumber('1e100000'), bignumber('1e99999'))` 24.4 s to 60 ms (trailing zeros removed by powers 10^(2^j); new gate `bignumber-from-bigint-zeros`: `fromBigInt(10^40000)` against one division of the same number, median 6.6 on Node 22 and 8.1 on Node 26, limit 40, old ratio 600 to 1800); `combinations(bignumber('1e10000'), 2)` 1285 ms to 3 ms (the working precision no longer grows with the operand digits); stability - 3 new test files (core trailing zeros, functions rounded loop with 7 rounding modes, the gate script), no wall-clock assertion in a test; the 6000-digit cost pin is replaced by pins that follow from the new cost model; reliability - every BigNumber `combinations`, `combinationsWithRep`, `permutations`, `multinomial`, `catalan` and `bellNumbers` result is the exact value rounded one time (interval proof, exact ends, fallback to the exact loop), and `xgcd` of numbers throws a `RangeError` in place of a coefficient that breaks a*x + b*y = g; suites core 2005, compat 574, expression 2247, functions 12627 tests pass; security - no change; maintainability - one rounding helper (`probability/rounded-loop.ts`) for six functions, one trailing-zero helper for two core sites, a cost model in limb operations with two measured constants in place of two fitted ones; clones before 10 exact groups and 298 near pairs, after 10 and 299 (the new pair, `complexEigs` and `_pinv`, containment 0.024, names no file of this change). NOT done: rounding a coefficient of millions of digits rebuilds 10^n powers (#1353); gamma and zeta keep working precision without a series error bound (other mechanism).
- [x] 2026-11-20 · five-axis pass (infrastructure PR 1: stable verification claims, untracked census files, `.sync-main.json`): speed - the removed `docs:deps:format` step took about 76 s per run (the sum of its 19 prettier timings) and changed no byte, and `bun run docs:deps` now takes 29 s; stability - the six hand documents hold no count that moves with a file, an export or a line, so the Architecture docs job does not turn red after an unrelated merge, and `git merge-tree` of two commits that each add one export gives no conflict (two commits that each edit the README count block conflict in `README.md`, which is what the removed `--check` forced); reliability - in a fresh clone the old hook failed a `.md`-only commit with "file-inventory.json not found" and the new hook passes it, and `docs:graph`, `check:browser-safety`, `check:duplicates:fast` and `docs:functions:check` print the instruction when a report is missing; security - no new action, no secret and no permission change; `.sync-main.json` lists `regen` and `check` commands that run on the machine of whoever runs `sync-main.mjs`, so run it only on a branch you trust; maintainability - one source for each of the 19 reports (the generator) and 10 claims in 6 documents that `repo-tools check` gates. Clones before and after: 10 exact groups, 3 text-identical groups, 304 near pairs; no pair names a file of this change. NOT done (kept as Refs): the root `CHANGELOG.md` has two `## [Unreleased]` headings (issue 1329); `bun.lock` lags the workspace versions after a fresh `bun install` (not caused by this change); vitest does not discover the `tools/**/*.test.mjs` files (they run under `node --test` and `bun test`); PRs 2 to 4 of the infrastructure plan.
- [x] 2026-11-20 · five-axis pass (Batch E, multiply-sparse: #1271, #1007, #992, #975, #1302, #1307): speed - `multiply` of two CSC matrices of order 2000 with 0.1% extra entries 8 ms (was 11370 ms), a CSR pair of order 1000 9 ms (was 1288 ms); gate `sparse-product-1271` (n = 5000 against n = 10000) median 2.089, limit 3 (n = 10000 against n = 20000 measured 2.56; the cost has a step between n = 10000 and n = 20000 that stays when the workspace is allocated outside the timed call (2.4 to 2.9), so it is not an allocation effect and its cause is not established; the gate uses the smaller sizes, where the ratio is near 2); A/B of `add` and `subtract` (limit 1.25) add number[] n = 1 1.120 (the first read 1.290 was rerun with R = 9), n = 10 0.736, n = 1,000 1.019, subtract n = 1,000 0.989, control 0.934; gates gemm 0.511 and compat-add 0.532, 13 of 13 pass; stability - 9 new test files (214 tests in `functions`, 19 in tensor, 15 in autograd, 2 in the root integration suite), each under `bun test` and vitest except the root test (vitest only), the failures at base were 11 of 22 (#1271), 20 of 22 (#1007), 17 of 24 (#1302), 108 of 120 (comparisons), 11 of 12 (divide), 4 of 13 (element-wise), 17 of 19 (tensor) and 13 of 14 (autograd), and the rest of each file are pins (the `pinv` test is a pin at base and at the change); the first full `functions` run found one regression of the new `multiply` (`eigs` of a defective Complex matrix multiplied a rank-3 operand and relied on the old loose product) which is fixed at the source; reliability - `functions` 622 files and 12247 tests, tensor 502, autograd 380, compat 423, root integration 251 tests, typecheck of the four changed packages 15 of 15 tasks, `bun run lint` zero warnings, export lock and `gen-public-overloads --check` clean, gate self-test 58 of 58, two bundle budget lines raised by hand (autograd +3.5%, `subpath-evaluate` +1.06%); security - no change (the sparse kernel reads the stored entries only; no new input path); maintainability - one row helper (`collectionRelationalRows`) serves seven comparison functions, `unaryOnMatrix` is fixed once for every function of `unaryCollection`, the sparse product has one kernel for CSC and one conversion for a mixed pair. Clones before and after: 10 exact groups, 3 text-identical groups, 304 near pairs, no change. Review round: the compat shim sends a pair that the matrix package cannot take to the typed function (a differential run of compat `add`, `subtract` and `multiply` against mathjs 15.2.0, 1500 cases each, went from 593, 617 and 321 differences to 0); a tall sparse operand uses a compact row workspace; `unequal` of two Units agrees with `equal`; `TapedTensor.matmul` folds the batch for a rank-2 right operand. Fixer pass (2026-11-20): scalar `equal` and `unequal` of two Units use the number tolerance (one helper `unitsEqual` serves both); `divide(4, [-2])` is `[-2]`; `multiply([[1], [2]], [[]])` is `[[], []]` and `multiply([[], []], [])` throws `TypeError`; the comparison collection test of #949 pins values, not only no-throw; 4 compat pins for the 1-D shape; 13 new or changed tests; 6 failed before the fix, and the #949 and compat tests are pins. NOT done: the class and the shape of a mixed Array and sparse result (#993); #1310; the DenseMatrix `pinv` of #1036; a sparse-by-sparse comparison stores 1 and 0, where mathjs stores booleans for `equal`.
- [x] 2026-11-21 · five-axis pass (Batch T1, CI test time: #1356): speed - the Test (22.x) leg drops from 1140-1180 s to about 660 s on a slow runner, because the Bun suite ran on both legs and the packaging checks ran after both suites; stability - the 20-minute cancel is gone without a raised limit; reliability - every check still runs on every pull request (branch protection must name no new context); security - no change to permissions; maintainability - one place per check. Left: Node 22 vitest is 10-20% slower than Node 24 on the same runner, not examined.
- [x] 2026-11-21 · five-axis pass (Batch Q, CI timing: #1185, #1198): speed - the two G17 `tsc` runs (NodeNext, Node16) leave the vitest pool and run as the last part of the `typecheck` script of `functions` (about 5.6 s for both configs on a loaded machine); stability - the 120 s wall-clock assertion is gone and no new test holds a time limit, and the test and typecheck tasks of `functions` and `expression` can no longer start before the builds that their tests read (11 missing edges, to the builds of units, arithmetic, compat, statistics, trigonometry and functions); reliability - `check-typecheck-graph.mjs` derives those edges from the `tests/` folders and the test configs, so a new import fails the check until the edge exists, and the G17 runs are part of `bun run typecheck`, which the job `compile` runs on every pull request and a developer runs locally; security - no change to permissions; maintainability - the scan rules replace the hand-kept map `CROSS_PACKAGE_EDGES`, and the G17 check needs no script, test or CI step of its own. #1198 needs no code (fixed by #1200, `compat-fast-instance.test.mjs` pins the mechanism, the gate limit is unchanged). The tests `#697`, `#708`, `#789`, `#930` and `#792` of `tests/integration` pin their CI steps and start no child; `tools/test/packaging-gates.test.mjs` runs the three heavy checks in their own CI step (about 121 s on this machine). Left: the scan reads text, so a `dist` path that a test builds at run time from several strings is not seen; the root `tests/` folder is not a task (`bun run test` runs it after `turbo run test` ends) and is not scanned.
- [x] 2026-11-21 · five-axis pass (Batch L, callbacks and parallel input: #1151, #1160, #1142): speed - the parameter-list scan `callbackArity` costs 1.5 us for `x => x + 1` and 4.1 us for `(a, b = (1), ...r) => a + b`, against 0.2 to 0.4 us for the old regex (2e5 calls each), and it runs once for each `map` or `forEach` call, not for each element (`map` of 2e5 numbers with `x => x + 1` takes 5.2 ms); typed `fraction(1)` is 0.68 us a call against 0.38 us for a direct `new Fraction(1, 1)` (the dispatch), `map` of 2e5 numbers with `fraction` 172 ms, `map` of 2e5 strings with `number` 43 ms; no base figure was taken for `fraction`, `number` or `transpose`; the guards of the pool entries run before the path choice and copy only an array-like that is not a `Float64Array` or an `Int32Array`; bundle: against a build of the base commit, the `functions` closure grows 9555 bytes (index) and 9600 bytes (evaluate subpath); `workerpool` and `parallel` grow 2655 and 1132 bytes against their old budget lines (this batch holds the only source change in both); six lines of `bundle-budget.json` are raised by hand to the measured head value, and the other drift of main stays inside the tolerance; stability - each of the new test files was RED first under `bun test` and passes under `bun test` and vitest (functions: `function-source` 25, `dogfood-1151-param-list` 33, `dogfood-1160-callback-constructors` 23; compat: `dogfood-1160-compat-fraction` 10; workerpool: `data-guards` 27; parallel: `dogfood-1142-entry-validation` 194), no wall-clock assertion; the inputs that ended the process (a `number[]` on a forced parallel path) never ran inside the test runner before the fix, they ran in a child process (`scratch-planrev/v8.mjs crash N`), and the tests that crashed before the fix carry the tag `[crash before the fix]`; reliability - on the final tree the suites functions 659 files and 13142 tests, compat 626, parallel 783, workerpool 247 (both under `bun test --isolate`), matrix 1624 pass, `bun run typecheck` 47 of 47 tasks, `bun run lint` zero warnings, `check-code-docs` 0 MUST issues, the architecture check passes, the export lock lists the four new `workerpool` names and no new `functions` name (the `transpose` call type is inline), the bundle budget passes; security - a wrong-typed argument of a pool entry now gives a `TypeError` where it ended the Node process (`DataCloneError` in a later tick) or gave wrong numbers (a typed array of another element type read as Float64), the scanner reads text and never runs it, and `WorkerPool.ts`, the expression sandbox helpers and every `transfer:` list are unchanged; maintainability - one scanner (`functions/src/utils/function-source.ts`) replaces the regex copies at the four call sites (`optimizeCallback`, `matrix-functions/map`, `matrix-bridge`, `typed/integration`), one guard module (`packages/workerpool/src/data-guards.ts`) serves every pool entry, and `ComputePool.runOnArray` is the one body of `map`, `reduce`, `filter`, `find` and `sort`; clones before and after: 11 exact groups (23 units), 3 text-identical groups and 297 near pairs before, 11, 3 and 294 after; one new near pair names a changed file (`MathWorkerPool.applyKernel2` and `distance`, jStruct 0.604, a signature and two guard lines), declined: the two kernels differ in body; left - `ParallelMatrix.ts` is not guarded (out of scope by the plan); a bound function hides its rest parameter (its source is native code), so a bound callback with a rest parameter gets the index as one argument; the `compat` instance `fraction` is a constant, not a function, with its declared type kept by `CompatFraction`.
- [x] 2026-11-20 · five-axis pass (Batch I, special functions: #1116, #1132, #1290, #1102, #1105, #1289): speed - `besselY(1e9, 1)` is `-Infinity` at once, `mathieuA(99, 1e8)` takes 9 ms and `mathieuA(99, 1.5e10)` 8 ms, one `mathieuCe` at the cap of 1e6 harmonics takes 1.2 s, `siegelZ(2e7)` 4.2 s and `siegelZ(1e8)` 26 s (limit 8e7), `rootsHermite(5000)` 6.2 s and `rootsLaguerre(9000)` 29 s (limit 7000); every new limit sits near 20 s; stability - 122 tests in `dogfood-batch-i-special.test.ts` (111 written RED first, 11 more pin the code review) (#1116 18 of 30, #1290 3 of 11, #1102 8 of 12 and 4 of 8, #1105 7 of 9, #1289 6 of 8 and 6 of 11 failed; the #1132 tests start the unbounded loop, so the run was killed) and run under `bun test` and `vitest`, tolerances set from the measured errors, no wall-clock assertion added; the one `bun test` failure of the checker list (a prime sieve test, 5.6 s against the 5 s limit under load) passes alone; reliability - the checker list passes under vitest (1019 tests in 20 files), `bun run test:wasm` 30 of 30, `bun run typecheck` 47 of 47, `bun run lint` zero warnings, `bun run build` exit 0, oracles are mpmath 1.3.0 and SciPy (the `mathieuA(99, 1)` pin of #989 held the 50-harmonic value, not the SciPy value); security - one work bound per array call for `besselJ`, `besselY`, `chebyshevT`, `legendreP` and `laguerreL` (`assertArrayWork`), limits for `siegelZ`, the Gauss rules and the Mathieu harmonics (one call at the cap holds about 72 MB); maintainability - one internal module `numeric/tridiagonal-eigen.ts` (implicit QL, Sturm bisection, inverse iteration) serves the Gauss rules and the Mathieu functions, `mathieu.ts` no longer imports `eig`, one class lookup for `a`, `b`, `ce` and `se`, two scan helpers of `gauss-nodes-extra.ts` are gone. Clones before and after: 590 and 591 files, 2111 and 2127 units, 0 and 0 exact groups, 70 and 66 near pairs; no pair names a function that this batch changed. Bundle budget: two lines rose by hand, each to the value of main plus the growth of the branch: `functions/dist/index.js` from 2127498 to 2152724 bytes and `functions/dist/subpath-evaluate.js` from 1368849 to 1379493 bytes. NOT done (found, outside the six issues): `besselJ` and `besselY` of a real order have no order limit (the integer order stops at 2.5e9) (`besselJ(4e9 + 0.5, 1000)` takes 28 s and `besselY(4e9 + 0.5, 1e8)` 24 s and both return NaN); `jacobiP(3, 1, 1, Float64Array)` coerces the array and returns -0.625; `sphericalBesselK(1.8e9, 1.2e9)` still takes 10 s; `laguerreL` counts the full degree, so an array element that overflows early at a huge degree now throws; `siegelZ` loses accuracy as `t` grows (1.5e-7 absolute at 1e8); `legendreP(1000, 1.5)` and `laguerreL` overflow to NaN (true +Infinity, the #1116 chebyshevT defect); `besselJ(-0.5, 1e-300)` is NaN (true 7.98e149; the series covers `nu > 0` only); `mathieuCe(3, 1.8e19, NaN)` solves for 3.2 s before it returns NaN; a subnormal `q` meets the pivot floor (`mathieuA(0, 1e-160)` is -4.9e-314, true -5e-321). `besselJ` and `besselY` of a real order with `1e5 < x < 4 nu^2` stop the CF1 loop of `besselJYTemme` at 100000 steps (it needs about `x` steps), so `besselY(400.3, 1.5e5)` is -8.17e-4 (true 1.47e-3), as on main; a negative real order with `x <= 1e-40` is `NaN` or wrong also where the true value is a double, as on main: `besselY(-0.3, 1e-300)` is `NaN` (true -6.9e89), `besselJ(-1.7, 1e-100)` is `Infinity` (true -7.6e169), `besselY(-2.5, 1e-100)` is -2.1e-320 (true 5.3e-252), `besselJ(-10.25, 1e-60)` is `NaN`.
- [x] **Batch F1: BigNumber elementary functions (#1249, #1166, #1115, #1291).** `add` and `subtract` use a sticky operand for a large exponent gap, `ln` splits `c * 10^q`, `sinh` uses `expm1`, the functions `expm1` calls the method, `zeta` follows the precision and `factorial` has a Stirling path. Five-axis (2026-11-19): speed `ln(1e100000)` 12 s to 4 ms, `factorial(1e9)` never returned to milliseconds, `zeta(2)` p64 20 ms, the `bignumber-sum` gate passes (median 0.894, limit 1.5); stability the new tests are deterministic (no wall-clock assertion, a 10 s bound that only a hang reaches); reliability the tests hold mpmath values for `ln`, `sinh`, `cosh`, `tanh`, `expm1`, `zeta` and `factorial`, and `add` equals an exact bigint sum in nine rounding modes (1080 cases); security no change; maintainability the Borwein `d` table replaces the sums of factorials for BigNumber only. The BigNumber `gamma` takes a non-integer (shift and Stirling, reflection below 0), so `zeta` of a negative non-integer has a value (#1291), and `zeta` next to the pole returns 1 / (s - 1) + gamma. Left: the challenger saw a premature underflow of `rounded()` near `minExponent` (4 of 30000 cases) with no failing input kept; file it when an input is found. Five-axis (2026-11-20, fixer): speed `zeta(1 + 1e-3001)` p64 0.2 s (was no result in 170 s), 126 new tests 11 s under bun; stability exact-string oracle tests, no wall-clock assertion; reliability 120 mpmath values of `gamma` and `zeta` at precision 20 and 64; security no change; maintainability `stirlingFactorial` serves the integer and the real argument. Left: the window where gamma(1 - s) overflows but zeta(s) fits (|s| from about 6.3e14 to 6.6e14 at the default exponent range) returns a signed Infinity (#1327).
- [x] 2026-11-20 · five-axis pass (Batch D, matrix shape: #1013, #1092, #1273, #1284, #1279, #1155, #1288): speed - gate gemm median 0.500 (limit 1.15) and compat-add median 0.565 (limit 2); `matrix(array)` checks the shape once and the internal producers pass `{ data, size }` without a second check; stability - 11 new test files, each run under `bun test` and vitest; the `functions` suite passed 11062 of 11063 and the one timeout (G17 typecheck, 120 s under load) passes alone in 48 s; reliability - package suites matrix 1513, compat 420, expression 2243, workbook 381, `bun run typecheck` 47 of 47, `bun run lint` zero warnings, bundle budget and both compat name generators pass; security - no change; maintainability - bridge `resize`, `reshape` and `subset` use the core array helpers (two hand loops removed), compat `zeros` and `ones` share one body, `lusolve` reads a jagged size with `arraySize`. Clones before and after: 10 exact groups, 3 text-identical groups, 311 near pairs; six pairs name a file of this change and all six are old code that this change did not touch. NOT done (kept as Refs): compat `zeros(n)` still returns `number[]` (mathjs: a matrix of size [n]); an explicit `undefined` format stays accepted; `kron([[[1]]], zeros(0, 0))` keeps size [1, 1, 0], which is the mathjs 15.2.0 result, not the [1, 0, 0] in the issue; R1 changes the native `DenseMatrix` for a 1-D input to a 1 x n row, so a caller that expected a column needs a check (batch E). Fixer pass (2026-11-20): `subset` and `set` grow the matrix as the mathjs `_fit` and check each index, `get` checks each index, the `reshape` method changes its matrix, `resize([])` gives the first entry, the `resize` methods take a matrix size, `matrix(data)` and `matrix(m)` copy, `diag` of a 1-D matrix is fixed and the sparse matrix has `reshape`; a fuzz of 40000 subset, set, get, resize and reshape calls and 3000 sparse reshapes against mathjs 15.2.0 gave 0 differences. Speed of the copy in `matrix(data)` was not measured reliably (9 agents on the machine); mathjs does the same pass. Left: `add` broadcast (#1302).
- [x] **Batch H1 simplify (#1167 #1175 #1176 #1177 #1178 #1014).** Six CAS fixes in `functions` and `expression`. Five-axis (2026-11-20): speed `rationalize('(2*x+1)^6')` 136 ms (was minutes or no result), worst `symbolicEqual` exact test 0.5 s, bounded by a 100000 term-pair budget; stability 6 new deterministic test files, full `functions` vitest run 566 files and 11007 tests pass; reliability `bun run typecheck` 47 of 47 tasks, `bun run lint` zero warnings; security polynomial term limit (10000) stops memory growth in `expand`, exact test refuses a degree above 1000; maintainability one limits module, `exact-identity.ts` reuses `MultiPoly`, no second constant. Clones before and after: 3 exact groups, 135 near pairs, no pair names a unit of this change. Review round: `rationalize('(x+1)*(x-1)')` gives `x ^ 2 - 1`; the exact test of `symbolicEqual` has a 4096-bit coefficient limit (`(x+1e300)^300` 12 s to 0.06 s); the `expand` fallback keeps the value of 11869 random numeric trees. Fixer pass (2026-11-20, #1321): `simplify('gcd(4,6)')` gives `2` and `simplify('gcd(12,18)+x')` gives `x + 6` (the Fraction signature of `gcd` called a no-argument `Fraction.gcd()`; `lcm` called a missing method); `replacer` tags a bigint, so `simplify` on a `number: 'bigint'` instance no longer throws; no wall-clock gate covers simplify. Left open: `simplify` of a 50-term sum (#1314); `rationalize('-2*x')` prints `(-2) * x` (#1318); the exported typed `gcd` returns a BigNumber for two Fractions (#1322).
- [x] 2026-11-20 · five-axis pass (sprint A, eigs: #1238 #1240 #1242 #1179 #1285): speed — not measured; the factory `eigs` double-shift step costs one extra QR of `A^2 - sA + tI` for each iteration of a real matrix of order 3 or more, and it replaces a throw; stability — 99 new tests in 7 files (7 in matrix, 90 in functions, 2 in compat); on the commit before its fix the tests fail as follows: 4 of 7 (matrix eig), 6 of 6 (#1240), 12 of 17 (#1238), 9 of 32 (#1242), 3 of 10 (#1179), 14 of 25 (#1285), and the 2 compat tests pass there because #1238 already fixed the convergence, so they only guard the Matrix path; reliability — the matrix suite (1512 tests) and the compat suite (358) pass, and every existing `eigs`, `norm` and `corr` test of functions passes; security — no dependency or CI change; maintainability — `usolveAll` is no longer a dependency of `eigs`, `defineRemovedVectorsGetter` replaces an inline getter, and `nullSpaceUpper` states its tolerance. Fixer pass: `balanceForEig` (permutation and power-of-2 scaling) before hqr2, the scale exponent of hqr2 taken from the active block (a pair beside an isolated 1e300 stays complex), the QR step no longer stops on a shift of 0, and number/Fraction matrices take the native `eigs`; 17 matrix and 29 functions tests. NOT done: the `prec / 20` limit of the factory `eigs` is a trade: of 20 seeded dense BigNumber matrices `P D P^-1` per scale (order 3 to 5, a double eigenvalue), 20, 20 and 19 keep every eigenvector at the scales 1, 2^40 and 2^-60; the lead files the defective dense matrices (false eigenvectors), complex eigenvectors beyond 1e150 and the near-triangular Complex residual.
- [x] **Issues 1148, 1146, 1154: hypothesis tests against SciPy, non-finite input and bootstrap counts.** `mannWhitneyTest` and `wilcoxon` use the SciPy default methods, 13 functions changed, and `theilSen` is pinned as correct (the issue swapped the SciPy arguments). Five-axis (2026-11-19): speed `fisherExact([[1e6, 1e6 + 5000], [1e6, 1e6]])` 22 ms (3.3 to 9.4 s before), `[[1e9, 1e9 + 1e5], [1e9, 1e9]]` 0.2 s, `[[1e9, 1e9], [1e9, 1e9]]` 0.3 ms (did not end), Mann-Whitney 8 against 1,500 values 2.7 ms; stability 144 new deterministic tests (31, 31 and 82) and two old pins moved to the SciPy and NumPy values; reliability 740 random Mann-Whitney cases, 829 Wilcoxon cases and 4,603 Fisher tables checked against SciPy 1.16.3 (worst relative difference 1e-14 for the first two and 2e-10 for Fisher), 256 Fisher tables against exact integers (subnormal p-values to 1 unit in the last place) and 13 tables with counts from 1e6 to 6e15 against a 50-digit oracle (worst 3e-12); security `bootstrap` is capped at 10,000,000 the `chiSquareTest` bootstrap at 200,000,000 draws, and `bootstrap` times the sample size at 20,000,000 (`kolmogorovSmirnovTest`), 100,000,000 (`shapiroWilkTest`) and 300,000,000 (`mannWhitneyTest`, pooled), and `fisherExact` rejects non-integer entries; maintainability the Mann-Whitney recurrence table and its 400-product limit are gone and one `_bootstrapCount` helper replaces five unchecked reads. Left: `quickSelect`, `minSelect` and `maxSelect` still have no defined result for NaN (not in the issue); `fisherExact` throws for a table that needs more than 400,000,000 walk steps (counts above about 1e14 in each cell). Clones before and after: 10 exact groups, 311 near pairs, none names a file of this change.
- [x] **Pivot cutoffs (#1157, #1162, #1169, #1277, #1100, #1287, #1294).** `lup`, `linsolve`, `lusolve`, `rank`, `nullspace`, `inv`, `slu`, `owensT` and `quad` no longer judge a value against an absolute tolerance. Five-axis (2026-11-19): speed `rank` of a finite matrix decides by a pivoted QR and runs the SVD only near the cutoff, so one run of a random 100 x 100 matrix takes 9 ms and 200 x 200 takes 68 ms (the SVD alone: 139 ms and 1138 ms on the same loaded machine; gate `rank-vs-svd`, limit 0.25), `nintegrate(sin(1/x), 0, 1)` fell from 19 to 37 s to 0.25 s (`maxPanels`), the `lusolve` wall-clock gate passes (median 0.973, limit 1.2); stability 6 new test files (RED first, GREEN under `bun test` and `vitest`), `rank` and `nullspace` now agree on every tested matrix; reliability `functions` suite 10987 of 10989 passed, and the 2 timeouts under load pass alone, `compat` suite 356 passed; security no change; maintainability one helper `createNumberFieldOps` replaced two copies in `lup` and `qr` (clones before: 10 exact groups and 311 near pairs, after: 10 and 308, no pair names a file of this change). Fixer pass (2026-11-20): `lsolve`, `lsolveAll` and `usolveAll` treat only an exactly zero number diagonal as singular; `quad` refuses a `maxPanels` that is not a positive integer or `Infinity`; `owensT(h, 1)` matches `Phi(h) Phi(-h) / 2` to 1e-10 for `h` from 5 to 37 (#1294); `tTestPower` with `solveFor: 'nobs'` stops its bisection at convergence (70 steps, not 200), so one call takes 3 s, not 8 to 13 s, on a loaded machine; `functions` suite 11069 of 11069 passed (vitest, 8 shards), `compat` 356 passed, gates `lusolve` (median 1.047) and `rank-vs-svd` (median 0.093) pass; clones after: 10 exact groups and 307 near pairs, no pair names a file of the fixer pass. Left on purpose: `qrcpRankOf` keeps its own pivoted QR, because the `matrix` `columnPivotedQr` has no early stop and is 13 times slower than the whole `rank` call on a rank-2 200 x 200 matrix; the residue rule for a right side of an exactly zero diagonal in `lsolve` and `lsolveAll` is unchanged.
- [ ] **Lower the limit of the A/B gate (1.25) from A/A ratios of the CI runner.** The limit of `tools/benchmark/ab` comes from three A/A sessions on a developer machine. One PR run on the runner (Node 22, R = 5) gave ratios of 0.988 to 1.025 for the gated cases, with A/A ratios of 0.956 to 1.005 and per-run ratios from 0.962 to 1.065. Collect the A/A ratios of the "Base-against-head perf gate" step from N more PR runs, then set the limit at the highest ratio plus a stated margin. Do not change the limit from local data.
- [x] **Batch H2 (2026-11-20): #1022 `limit`, #1023 `taylor`, #1024 `symbolicIntegral`, `laplace` and `inverseLaplace`, #966 `solve` and `expand` follow-ups.** Open after the batch: (a) a quadratic with an irrational coefficient (`pi*x^2 - 1`) still takes its radical text from `quadraticRadicals`; (b) the sampling path of `limit` reads a pattern of samples at 1e-4 to 1e-10, so a slow convergence such as `x^0.001` gives its sample at 1e-10 (0.977), not 1. Five-axis (2026-11-20): speed: the numeric scan of `solve` on 1e6 intervals with 16000 local minima takes 5.4 s where it took 3.9 s (worst case, +36%), and `expand('(x+y+z+w)^900')` ends in 2 ms where it did not end in 180 s; `taylor` by jet arithmetic: `tan(x)` to order 9 in 1.1 ms (2749 ms with the symbolic pass, 39 ms on main), `x/(1-x-x^2)` to order 10 in 13 ms (4.2 to 5.8 s), `asin(x)` to order 7 in 1.7 ms (7.4 s), `exp(-x^2)` to order 8 in 0.8 ms (4.1 s); stability: 4 new test files (13, 9, 37 and 61 tests) with no wall-clock assertion; reliability: full `functions` suite 564 files and 11040 tests pass, compat 356, expression 2243 and workbook 380 pass (the worker-timeout test and the G29 packaging test time out under load and pass alone); security: `expand` refuses a power by its term count; maintainability: exact reading of coefficients lives in one module (`cas/exact-roots.ts`), and the fraction match of `coefficientTexts` is relative to the coefficient (a fixed floor wrote 1e-20 as `0/1`). Clones before: 10 exact groups and 311 near pairs. Clones after the fixes (new module `cas/taylor-jet.ts`): 10 and 311; no exact group or near pair names `cas/taylor-jet.ts`, `cas/exact-roots.ts` or `typed/cas.ts`. Left: `limit('x*log(x)', 'x', 0, 'right')` is -2.3e-9 (true 0) and `limit('sin(1/x)', 'x', 0, 'right')` is a number (no limit exists); the public `inverseLaplaceTransform('1/(s^2-1e-14)')` gives `t`, because its sampled table cannot separate the poles.
- [x] **Signal batch K1 (#1145, #1153, #1147, #933).** `peakWidths`, `unwrapPhase`, the odd-length `fftshift`/`ifftshift`, the Matrix and degenerate input of `dct`, `idct`, `dst`, `idst`, `hilbertTransform`, `spectrogram`, `welchPSD` and `multiTaperPSD`, and the last bin of an odd frame in `welchPSD`/`bartlettPSD` (JavaScript path) now equal SciPy 1.16.3 or NumPy 2.3.5. The `welch_psd_f64` and `bartlett_psd_f64` kernels return an empty array for a frame that is not a power of two (the bridge sends them only a power-of-two frame). A window with no power (Hann of length 2) now throws `RangeError` in `welchPSD`, `periodogram`, `csd`, `coherence` and `spectrogram`; `multiTaperPSD` checks `nfft` and `K`; `fftshift`/`ifftshift` shift every axis; `unwrapPhase`, `medfilt` and `findPeaks` reject a Matrix (and `unwrapPhase` a nested array) by name; `peakWidths` of an `Int32Array` of peaks returns fractional widths. `docs/performance.md` has the measured FFT table against `fft.js` 4.0.4. Five-axis (2026-11-20, #1145 #1153 #1147 #933): speed `unwrapPhase` of 2000 alternating samples 2812 ms to 0.2 ms, and the FFT entry points measured at 2^16 and 2^20 (`tools/benchmark/functions/fft-entry-points.bench.mjs`); stability the oracle tests of `dogfood-1145`, `dogfood-1147` and `dogfood-1153` (103 tests) run under `bun test` and `vitest`, among them a 200,000-sample `unwrapPhase` cost test, two new kernel checks in `assembly/tests/signal.test.mjs`, the full `functions` suite under vitest in 6 shards (two timeouts on a host at 100% CPU, `sym3` 10,000 draws and `fft-twiddle-table` 2^20, files this batch does not touch; `sym3` passes with a 200 s limit and `fft-twiddle-table` passes alone) and a whole-suite `bun test` that stopped in its first chunk on `vi.resetModules is not a function` and `vi.stubGlobal is not a function` (vitest-only test APIs), so the 28 signal-related files ran under `bun test` instead (484 pass, 3 fail, each passing alone); reliability `typecheck` 47 of 47, `lint` zero warnings, `test:wasm`, both `wasm-integrity` tests and the bundle budget pass; security no change (the WASM manifest checks pass for the rebuilt binary); maintainability one `floatMod` and one `prominenceAndBases` replace three ad hoc loops, `interpolateCrossing` and `UNWRAP_SUBTRACT_LIMIT` are deleted. Left: `parallelFFT` is no faster than `fft.js` with a reused plan (2.0 to 2.6 times slower than that case); a plan cache for `fft` would need its own measurement. Clones (`repo-tools@2.6.1`, the command of `docs/roadmap/CLONES_REMAINING.md`): before 10 exact groups and 311 near pairs, after 10 and 312; the new pair is `dct` and `idct` in `functions/src/typed/signal.ts` (jStruct 0.615, in the 0.6 to 0.7 band): declined, because the two functions differ in the transform they compute and share only the argument check and the output loop shape.
- [x] **Issue 376: quaternion module.** Part 1 (2026-11-10): the 12 functions are in `functions/src/geometry/quaternion.ts` with the convention stated once and five behaviour fixes (non-unit input, gimbal lock, zero input). Part 2: add `quaternionToAxisAngle`, `quaternionFromRotationMatrix` and `quaternionFromEuler`, then close the issue. Five-axis (2026-11-10): speed not measured (no hot path changed); stability 44 new deterministic tests; reliability full `functions` suite 7759 passed; security no change; maintainability two helper sets and two files became one module. Clones after: 12 exact groups, 301 near pairs, none names a file of this change; the count before was not taken.
- [x] **B1: `sqrtm`, the Schur deflation test and `matrixLogm` (#1158, #1163, #1170, #1171, #1174).** The deflation test of `schur.ts` also reads the superdiagonal entry, so `matrixSqrtm` and `matrixLogm` keep a 2x2 block with complex eigenvalues, and `matrixLogm` returns the real principal logarithm of such a matrix. `matrixLogm` confirms a small eigenvalue on a second Schur form, so a singular matrix at a large scale throws. `sqrtm` keeps a result only when it squares back to the matrix, and takes a scaled run or the Schur method when Denman-Beavers does not give a root. Five-axis (2026-11-20): speed `matrixLogm` of a matrix of size 100 from 13.1 s to 0.3 s (one Padé elimination for each node, not for each column; results identical); the added cost is one O(n^3) residual check in `sqrtm`, and a second Schur form in `matrixLogm` only for an eigenvalue or a complex pair at most 1e-8 of the largest diagonal entry; stability the new tests use fixed data and a fixed generator; reliability 4 new test files (matrix package 1528 pass, linalg 6 pass, the focused `functions` list 144 pass), 0 of 500 singular matrices accepted by `matrixLogm`, 0 of 280 graded matrices changed; security no change; maintainability one deflation test (`negligibleSubdiagonal`) for Schur, `sqrtm` and `logm`, and `relativeDifference` moved to `common.ts`. Left: `complexEigs` in `functions` has its own deflation test; the Denman-Beavers loop still spends 1000 iterations on a large matrix before the scaled run; a matrix with a NaN or infinite entry keeps the unchecked result; 20 of 2,000 ill-conditioned test matrices that `matrixLogm` returned now throw (limit 1e-3); a matrix with a complex pair and an eigenvalue below 1e-8 of the scale returns a value with an error up to 2.6e-4 against SciPy (conditioning). Clones: 10 exact groups and 311 near pairs before and after.
- [x] **Batch J1: `quantileSeq` (#1130, #1131, #1005).** BigNumber, Fraction and Unit data and a BigNumber probability use the NumPy method through one plan; every dimension form takes a method and an options object (also in the expression language); a NaN probability gives NaN; an infinite end or an overflowing difference follows one blend rule; one probability on 1e6 numbers takes 37 ms (was 1685 ms; `median` 25 ms). Five-axis (2026-11-19): speed `quantileSeq(a, 0.9)` on 1e6 numbers 1685 ms to 37 ms, gate `quantile-vs-median` (limit 2, measured median ratio 1.38) in `tools/test/wall-clock-gates.json`; stability new tests pin the unsorted path against the sorted path on 200 random samples x 13 methods and a sort-call counter replaces a timing test; reliability a BigNumber probability no longer reads a method as `linear`, and a NaN probability no longer returns `undefined`; security no change; maintainability one plan for every type replaced two code paths and a second mode switch, and the option parser is one function (`parseQuantileThirdArg`). Left: the sort threshold of 24 probabilities and the timings come from two sessions on a loaded machine (the break-even is 12 to 20 probabilities, so 24 is within 1.9x of the best value); the gate headroom is 1.45x (limit 2; 12 of 12 runs passed on a 12-core machine, none on the 2-core runner), so it fails for a sort (ratio near 40) and cannot see a slowdown below 1.45x. The selection from numbers (`quickSelectInPlace`, shared by `quantileSeq`, `median`, `quickSelect`, `medianSelect`, `minSelect` and `maxSelect`) uses a pseudo-random pivot above 64 values and a pass budget (introselect), so no number input costs more than O(n log n); a work-count test and the gate `quantile-rotated-vs-random` pin it. Clones (2026-11-20, repo-tools 2.6.1, one method before and after): exact groups 10 to 10 (21 units), near pairs 311 to 310 (the copy of the selection in `typed/statistics.ts` is gone), none names a file of this change. In the same batch (#1292, #1293): `quantileSeq` and `median` select with one exact order (`exactOrder`), so BigNumber data within `relTol` no longer gives an order-dependent result, and `partitionSelect` uses a three-way partition, so equal values take one pass (was one pass per value; 2000 equal BigNumbers took 8.2 s).
- [x] **Batch J3: subnormal squares, distribution conventions, statistics overloads (#1280, #940, #964).** A statistic of data whose squares are subnormal (`std([1e-160, 3e-160])`, error 5.6e-6) or overflow (Infinity) keeps every digit: one core helper set (`SQUARES_SAFE_MIN`, `ROOT_SAFE_MIN`, `powerOfTwoBelow`, `powerOfTwoScaleOf`, `scaleForVariance`, `divideByScale`, `stdFromSquaredDeviations`) rescales by an exact power of 2 only when the squares leave the safe window, and ordinary data keep the plain path bit for bit. The distribution constructors throw for an argument that they would ignore (`gammaDist(2, 2, { scale: 2 })` gave the rate distribution), and `docs/advanced.md` has the SciPy table. `median`, `mode` and `mad` have exact public types, `mode` of a Matrix in the list throws a `TypeError`, and `toSamples` rejects an array entry with no numeric reading (`''`, `' '`, `true` and `null` keep their reading 0, 0, 1, 0) (NaN bins in `parallelFFT`; the same defect in `dct`, `dst`, `hilbertTransform`, `polymul`, `newtonInterp` and `polyFit`). Five-axis (2026-11-21): speed the scaled path runs only for data outside the safe window, and the checked copy of `toSamples` costs nothing measurable: 5.51 ms against 5.60 ms for `new Float64Array(arr)` on 2^20 numbers (median of 75 runs), `parallelFFT` of 2^16 numbers 6.9 to 8.2 ms (was 8.5 to 14.5 ms in the main checkout, three runs each) and `dct` of 256 numbers 1.7 to 2.0 ms (was 2.1 to 2.6 ms); stability 89 new tests in four packages pin the 1280 census (every site within 1.6e-16 of the scaled baseline, was 5.7e-6 to NaN and Infinity), a parity test pins the worker-pool copies (`_WORKER_SQUARES_SAFE_MIN`, `_workerPowerOfTwoBelow`) against core, and the full functions suite (13266 tests in 8 vitest shards) passes; reliability a nested array, an object or `undefined` in sample data now throws instead of giving NaN, and a BigNumber, a Fraction and a numeric string still convert (#1042); security no change; maintainability the moment sums of `describe` and `dagostino` are one function (`utils/deviation-sums.ts`), the `det` special case of the overload generator is the manifest field `leadingOverloads`, and the median, mode and mad overloads read the readonly forms. Left: the class census still has OPEN sites (`regularized-regression` 1e-15 absolute threshold, `monte-carlo`, `propagate-uncertainty`, `gaussian-process`, the `fit-scalar` normal equations, `reflectVector` and `projectVector`, and the log term of `bartlett` that cancels); `P_NORM_SUM_MIN` and `SUM_SQ_MIN` are not yet `SQUARES_SAFE_MIN`; the free-function argument counts of the distribution functions stay (#1286); `gammaDist` with a BigNumber parameter is #1360; compat `std(matrix, dim)` returns an Array, not a DenseMatrix; the other `unknown` returns stay open in #1359 (`matrix`, `sparse` and `bignumber` now have declared types: `BridgeMatrix`, `MatrixValue`); `distance2D` and `distance3D` stay two unrolled kernels (one near pair, jStruct 0.739). Clones (2026-11-21, repo-tools 2.6.1, one method before and after): exact groups 11 to 11 (23 units), near pairs 298 to 298 at the final head (the one new pair `distance2D` ~ `distance3D` is declined: two fixed-size kernels; the three copies of the correlation-sum test are one core helper, `squareSumsKeepDigits`).
- [x] UPT integration gaps (`docs/archive/plans/2026-11-05-upt-integration-gaps.md`): one task per PR in the plan's order (MT-1 … MT-10, D1, D4–D7), PRs #607–#622. MT-5 and MT-7 are not implemented (spec §4.10, §4.8).

- [x] **`turbo run typecheck` races the builds it reads, and a failed run leaves a cleaned `dist/` behind.** `typecheck` depends on `^build` only, but
      `expression`'s `tsc -p tsconfig.test.json` includes `../functions/src/**`, which imports the built `.d.ts` of `matrix`, `functions` and
      `expression` itself. After any source edit that misses the Turbo cache, `matrix#build` cleans `matrix/dist` while `expression#typecheck`
      runs: `TS7016 Could not find a declaration file for module '@danielsimonjr/mathts-matrix'`, 77 errors on the `tsup` tree and the same on
      the `tsdown` tree. Turbo cancels the other tasks on the first failure, so the cleaned `dist/` stays and the next run fails the same way until
      `bun run build` completes. CI is unaffected (it builds first). **Fix at root cause:** declare the edges that exist (per-package
      `typecheck` `dependsOn` for `expression` -> `@danielsimonjr/mathts-matrix#build` and `@danielsimonjr/mathts-functions#build`), or give
      `expression`'s test tsconfig `paths` to the source.
- [ ] **Bun 1.4.4 reports lower `bun test --coverage` line coverage than 1.4.2 for the same code.** Measured 2026-11-05 on `packages/typed-function`: 95.52% (1.4.2) vs 92.68% (1.4.4). CI on a 1.4.4 pin (PR 604) also gave matrix 83.92, autograd 95.88, workbook 54.42, plot 86.76, each under its floor. Before a Bun bump: diff the two `lcov.info` files per line, find what 1.4.4 counts differently, and re-derive the floors from that evidence. Do not lower a floor without it. The release machine runs 1.4.4 (sciengjs pin), so local `check:bun-version` fails there.
- [ ] **Dependabot cannot update this repo's dependencies in ANY configuration, and the config entry that
      pretended otherwise was removed (2026-10-01).** Both ecosystems abort: `bun` with "Unsupported bun.lock
      'lockfileVersion' 2" (Dependabot's bundled bun reads v1; Bun 1.4.2 writes v2), and `npm` with "Dependabot's
      npm_and_yarn ecosystem cannot update bun.lock". The npm workaround WORKED until upstream added the abort
      between 2026-09-21 and 2026-09-25; the same clean break hit `deepthinking-mcp` and `fzf-mcp` on the same day,
      so it is fleet-wide, not a MathTS fault. `.github/dependabot.yml` carries the full evidence and the revisit
      condition. **Until Dependabot's bun reads lockfileVersion 2, a dependency bump here is a HUMAN action:**
      `bun outdated`, then `bun update <pkg>`, then commit the regenerated `bun.lock`. Security ALERTS still fire
      (dependency-graph based), so the repo still reports vulnerabilities - nothing proposes the fix.
- [x] **(Closed 2026-11-04: ported `tools/create-dependency-graph` to js-yaml 5 — named `dump` import, `quotingType` → `quoteStyle` — and raised the override to `^5.5.0` in the same commit; `@types/js-yaml` dropped because v5 ships its own declarations.) `js-yaml` is pinned to 4.x by the root `overrides` floor, and the Dependabot ignore that recorded this is
      gone with the npm entry - so the fact is recorded HERE instead.** `overrides.js-yaml: ^4.3.0` silently clamps
      any 5.x bump of the root devDependency back to 4.x, which is how #275 left the root manifest claiming ^5.4.1
      while 4.3.2 was installed. `tools/create-dependency-graph` (its only importer) and `@types/js-yaml@4` are both
      written against 4.x. **The fix is ONE change, not two:** port the tool to js-yaml 5 and raise the override in
      the same commit. Doing either alone re-creates the manifest/installed mismatch.

Newest/most-actionable first. Detailed history for each area is in its section below.

> ## Round-2 follow-ups (open after PR #327, released as functions@0.65.0 / core@0.15.5 in #328)
>
> **Decisions for the maintainer** (default in place; say which way to go):
>
> - [ ] **`solveODE`, `freqz` and `zpk2tf` return `unknown`.** They were published as `any` and are now
>       declared `TypedFunction` like every other typed function (functions@0.65.0 CHANGELOG), so code
>       that reads `solveODE(...).y` needs a cast. Option: give the three precise result types.
> - [ ] **Upload `test-output.log` as a CI artifact.** It is what `tools/test/check-skip-budget.mjs`
>       reads; the downloaded job log is not a substitute (every line carries the job, step and a
>       timestamp, and later steps print their own `Tests` summaries). Needs an `actions/upload-artifact`
>       step with `if: always()`, pinned by SHA like the other actions: the maintainer picks the pin.
>
> **Engineering follow-ups:**
>
> - [ ] **core's `deepMap` / `deepForEach` / `reduce` (`/internal`) are typed for flat arrays.** They take
>       `T[] | Matrix<T>` with `T` tied to the callback's element type but recurse into nested arrays;
>       `functions`' `sum`/`max` cast around it. The honest signature is `NestedArray<T> | Matrix<T>` with
>       a nested result type, which changes return types at about 40 import sites (see CLAUDE.md, Known
>       Issues).
> - [ ] **Retire (or make reachable) three WASM paths with no public caller:** `applyWindowDispatch`
>       (`functions/src/wasm/signal/wasm-bridge.ts`), `rankF64Dispatch` (`functions/src/wasm/sort/wasm-bridge.ts`)
>       and `shapiroWilkTest`'s WASM sort (n is capped at 5,000; the sort threshold is 16,384). The
>       dispatch policy lists no band for `apply_window_f64` or `rank_f64`.
> - [ ] **`polynomialGCD` is inexact for non-integer coefficients.** Integer inputs take the exact bigint
>       primitive PRS (`polyGcdZ`); everything else keeps float Euclid, where a coprime high-degree pair
>       can return a spurious low-degree factor. Option: scale rational coefficients to integers and reuse
>       `polyGcdZ`, falling back to float Euclid only for irrational input.
> - [ ] **The element-wise JS fallback is slow until V8 optimizes it.** It measured about 90 ns per element
>       before optimization and about 10 ns after (opt-in benchmark, 2026-09-26). A dedicated synchronous
>       JS path would help every consumer, not only those who call `loadWasm()`. Re-measure with
>       `node tools/benchmark/wasm/run-node.mjs opt-in` (interleaved tiers, control case) before and after.

> ## Bun migration — later phases (tracked here from 2026-09-18; Phase 1 = PR #274)
>
> - [ ] **Phase 2 — replace vitest with `bun test`.**
>   - [x] **2a — assessment + pilot** (branch `bun-phase2a`, PR not merged): `trigonometry` and
>         `statistics` now run `bun test`. Same tests, same counts (1 -> 1, 6 -> 6); the full CI gate
>         is green. The `vitest` import specifier is kept: `bun test` resolves it to `bun:test`, so
>         `vitest.config.ts`, the root aggregate run and `test:coverage` keep working unchanged.
>   - [x] **2b — the other 8 drop-in facade packages** (merged in #281) (`arithmetic`, `ast`, `evaluator`, `linalg`,
>         `numbers`, `parser`, `signal`, `units`): one-line `test` script change each.
>   - [x] **2c — the plain-vitest packages** (branch `bun-phase2c`, PR not merged): six of the seven
>         now run `bun test --isolate --timeout 30000`. Same tests, same counts (autograd 259 -> 259,
>         compat 165 -> 165, expression 1949 -> 1949, tensor 390 -> 390, workbook 337 -> 337,
>         typed-function 55 -> 55); the full CI gate is green. All seven vitest configs set 30 s (none
>         set 5 s), so the ported headroom is `--timeout 30000`. `--isolate` is required: `bun test`
>         shares one global across files, and `compat` (`config().precision`) and `expression`
>         (`addConversion` run twice) failed without it. `workbook` has a `bunfig.toml` `[test] preload`
>         that supplies `__PKG_VERSION__` (Bun reads `bunfig.toml` from the working directory only,
>         not the repo root).
>   - [x] **2c follow-up — `packages/workerpool` stays on vitest.** Its suites dispatch to real
>         workers, and the `workerpool` library never answers under Bun 1.4.2 (`workerType` `thread`
>         and `process` both hang; the same probe passes under Node). 20 tests timed out at 30 s each
>         and none passed. Revisit when Bun's `worker_threads` / `child_process` fixes land, or when
>         `workerpool` is replaced.
>         **Closed by `fix/bun-workers`:** root cause found (see the 2d follow-up); 87 -> 87 under `bun test`.
>   - [x] **2d — the packages that use `vi.*` mocks** (branch `chore/bun-phase-2d`): `core` and `gpu`
>         now run `bun test --isolate --timeout 30000`. Same counts (core 811 -> 811, gpu 26 -> 26).
>         `core` has a `bunfig.toml` `[test] preload` for `__PKG_VERSION__`. `gpu` replaces
>         `vi.stubGlobal`/`vi.unstubAllGlobals` (absent in Bun 1.4.2) with a local helper that has
>         vitest's semantics. `core` wraps two `Fraction` values in `Number()`, because Bun's
>         `toBeCloseTo` rejects a non-number and vitest coerces it.

- [x] **2d follow-up — `functions`, `matrix` and `parallel` stay on vitest.** Their suites dispatch
      to real workers, which never answer under Bun 1.4.2 (as for `workerpool`): `functions` 16
      worker tests time out, `matrix` `ParallelBackend` times out and the module mock of
      `@danielsimonjr/mathts-parallel` does not intercept, `parallel` `ComputePool` hangs.
      **Closed by `fix/bun-workers`:** the workers never received a task. Bun exposes the Web Worker
      globals in a `worker_threads` worker, so workerpool's worker took its browser branch, and Bun
      delivers `worker.postMessage` only to `parentPort`. `packages/workerpool/src/bun-worker-bridge.ts`
      makes workerpool take its Node branch. `matrix`, `parallel` and `workerpool` now run `bun test`
      with the same counts (matrix 915 + 4 skip, parallel 435, workerpool 87); see CHANGELOG.
- [ ] **2d follow-up — `functions` stays on vitest: Bun 1.4.2 segfaults.** Under
      `bun test --isolate --timeout 30000` the counts are identical (4874 pass + 94 skip, 290 files),
      but about 1 full run in 5 ends in `panic(main thread): Segmentation fault at address 0x8`. It
      also crashes in runs that spawn no worker, and with `--parallel`. Switch the `test` script when
      a Bun release fixes it (re-measure: 10 clean full runs).
- [x] **2e — `plot`** (`toMatchSnapshot` in `golden-svg.test.ts`: Bun writes its own snapshot

>         format, so regenerate and review the goldens) and the **root aggregate**, coverage
>         (`@vitest/coverage-v8` -> `bun test --coverage`), the `test:bench` config and the browser
>         config (`@vitest/browser` + Playwright has no `bun test` equivalent: expect it to stay on vitest).
>         **Done (branch `chore/bun-phase-2e`):** root aggregate runs each package's own runner;
>         coverage on `bun test --coverage` for 21 packages. `plot` stays on vitest: Bun's
>         `Math.sin` differs by 1 ulp and reorders two tied quads in the `surface` golden (see
>         CHANGELOG). `test:bench` and browser stay on vitest.
>
> - [x] **2e follow-up — `plot` on `bun test`.** Tie-tolerant depth sort with a face-index key in
>       `plot/src/three/surface.ts`; the `surface` golden is now the same under Node and Bun (see CHANGELOG).
>
> - [x] **Phase 3 — force Bun as the process runtime** (`[run].bun = true` in `bunfig.toml`). Blocked by
>       `asc` (AssemblyScript) and every `node tools/*.mjs` script: verify each under the Bun runtime.
>       **Done (branch `chore/bun-phase-3`):** `asc` wasm byte-identical under both runtimes; see CHANGELOG.
> - [x] **Phase 4 — drop the Node requirement** (`engines.node`, the CI Node matrix and setup-node)
>       where nothing needs it. Consumers of the published packages still run Node: keep the Node matrix
>       for a smoke test of the built `dist`, and drop it only for the toolchain. _Done in PR #288._
>
> ## 🎉 BACKLOG BURN-DOWN SWEEP — 2026-07-18/19 (13 items, 9 releases, all oracle-pinned)
>
> Quick-win + medium + large-tractable tiers all driven to released. **Releases:** functions@0.43.3
> (CODATA-2022 constants) → 0.44.0 (exact Parks–McClellan `remez` [breaking convention] + `buttord`
> bandpass) → matrix@0.7.0 + functions@0.45.0 (`luSolve` + `solveODE` events) → 0.46.0 (sparse `svds`,
> ILU/IC preconditioners, O(k²) `minres`, `qz` throw fixed) → 0.47.0 (GP regression + Dirichlet/Wishart) →
> 0.48.0 (CAS: real `casExpand`/`casFactor`, multivariate `expand`/`factor`, partial-frac + by-parts
> integration) → 0.49.0 (special fns: Riemann–Siegel Z, Lerch Φ, parabolic-cylinder, Coulomb F) → 0.50.0
> (computational-geometry engine: hull/Delaunay/Voronoi/sphericalVoronoi/alphaShape) → 0.51.0 (BDF + Radau
> stiff solvers + adaptive `solveODESystem`). Plus infra: census-gate wiring fix, orphan/dead-copy cleanup.
> **Verify-before-building paid off** — WASM-FFT kept-on-merit (tested, not dead), care/dare eigenvector
> routing measured _worse_ (declined), qz's real bug was a throw (not eigen-routing), WS-2 already done.
> **Surfaced for future** (scoped designs recorded): full multivariate factorization (Wang/Zassenhaus),
> Risch integration, coulombG/Mathieu/spheroidal, halfspace/n-D vertex enumeration, general PDE-MOL/DAE/DDE.
> **⑭ GUI epic remains — DESIGN-GATED** (the user's call): backend contract (`--expect-hash`, event streaming,
> multi-doc serve, SVG typesetting) is tractable-autonomous; the UI layer (interactive charts framework +
> Electron shell) needs a brainstorming/design pass before build.
>
> ## 🎉 A-LIST BURN-DOWN — 2026-07-19 (#1–#6 released, functions@0.52.0 → 0.57.0)
>
> The "surfaced for future" items above were then executed in ranked order. **Releases:** functions@0.52.0
> (irregular Coulomb wave `coulombG`/`coulombFG`) → 0.53.0 (`solveParabolicPDE`, MOL + BDF) → 0.54.0
> (`solveDAE`, index-1 via BDF + coupled Newton) → 0.55.0 (`solveDDE`, method of steps + BS23) → 0.56.0
> (Mathieu `mathieuA/B/Ce/Se` via symmetric tridiagonal eigenproblem) → 0.57.0 (`halfspaceIntersection`,
> polytope vertex enumeration via the dual-hull route). All oracle-pinned (scipy / mpmath / closed forms).
>
> **#6's review caught two Critical scale-invariance bugs before ship** — absolute epsilons on
> scale-dependent geometric quantities; row-scaling by `1e-8` (a semantic no-op) silently returned an
> EMPTY vertex list, and a side-2000 cube threw false `unbounded`. All 14 original fixtures used O(1)
> coordinates and were structurally blind to both. Fixed at root (normalise the cloud, divide by facet
> extent, Hadamard bound, relative dedup) + 7 cross-scale regression tests. See memory
> `feedback-relative-epsilons-for-scale-dependent-quantities`.
>
> **A-list remainder — the two genuinely large efforts left:**
>
> - ✅ **#7 polynomial factorization over ℤ/ℚ — COMPLETE (both layers).** **Layer 1** (univariate,
>   Zassenhaus) shipped **functions@0.58.0**; **Layer 2** (multivariate, **Kronecker substitution**)
>   shipped **functions@0.59.0** (2026-07-20). `factor`/`casFactor` now factor any integer polynomial —
>   uni- or multivariate — completely into irreducibles over ℤ/ℚ. bigint engine
>   `functions/src/typed/factorization/`; sympy-oracle-pinned (Layer 2: 320-case adversarial review, 0
>   soundness failures); 346-test regression preserved on both. ADR: Kronecker chosen over Wang/EEZ for
>   v1 (reuses Layer 1, no multivariate-Hensel risk); **Wang/EEZ is the documented future performance
>   upgrade** for very-high-degree many-variable inputs (§5b of the spec). Spec:
>   `docs/superpowers/specs/2026-07-20-multivariate-factorization-design.md`; plans:
>   `docs/archive/plans/2026-07-20-factorization-layer1-univariate.md` +
>   `…-layer2-multivariate-kronecker.md`.
> - ✅ **#8 Risch integration — COMPLETE (Layers 1–3).** Layer 1 @0.60.0, Layer 2 @0.61.0,
>   **Layer 3 SHIPPED 2026-08-30** (`functions/src/cas/layer3.ts`): Hermite + Rothstein–Trager /
>   residue formula for deg-≥3 irreducibles and repeated pos-disc quadratics. Differentiation-verified.
>   Nested non-elementary transcendental towers still return the marker (honest decision, not a gap).
>   Also `1/(x log x) → log(log x)`.
> - ✅ **#9 spheroidal wave functions — SHIPPED 2026-08-30.** Prolate `λ_mn(c)`, `S_mn(c, η)`,
>   `R_mn^{(1)}(c, ξ)` via the associated-Legendre expansion (Flammer/Hodge). `c=0` recovers Ferrers
>   `P_n^m`. Exports: `spheroidalLambda` / `spheroidalAngular` / `spheroidalRadial` / `ferrersP`.
>
> **Release-record note (verified 2026-07-19):** this repo publishes via Changesets to npm and does **not**
> carry git tags for these releases — `git ls-remote --tags` shows nothing newer than `mathts-tensor-v0.1.0`
> / `security-2026-05-01`. **npm is the release record**, not `git describe`. Backfilling tags across the
> sweep is an open option, not a done thing.
>
> **Blocked on Daniel (not on the agent):** fork publishes (typed-function alpha.3 / workerpool 10.2.1) ·
> #27 fork first-party integration · NPM_TOKEN/OIDC · wiring `docs:functions:check` into CI ·
> the factory-layer-collapse ADR.

- [x] **CDG complete file census + build-root regression fix (2026-07-18)** — `tools/create-dependency-graph`
      now emits a **complete file inventory** (`docs/Architecture/FILE_INVENTORY.md` + `file-inventory.json`):
      EVERY tracked `.ts` in the repo — package `src/`+`tests/`, repo-root `tests/`, `tools/`, `*.config.ts`,
      `examples/`, `docs/` — tagged `reachable`/`build-entry`/`test-only`/`orphan`/`test`/`tool`/`config`/`example`
      (census: **1705 files** == git-tracked `.ts`; = 1091 src + 550 test + 25 tool + 29 config + 10 example). The
      **self-check gate** (`verifyFileCensus`) uses a MAXIMAL location-agnostic repo walk as ground truth (broader
      than the census's enumerated discovery) + a standing no-regen `npm run check:file-census`; hard-fails on any
      unaccounted disk file or orphan. Proven both probe classes (in-scope src orphan → docs:deps FAIL; root-test
      out-of-scope → check:file-census FAIL; both PASS once deleted). **Defect fixed on re-review:** first cut
      scoped census AND gate per-package, so the gate shared the blind spot and missed 11 repo-root tests — now
      maximal walk == census (1705). Also fixed a **build-root regression**: config-driven `tsup.config.ts` entries
      (`plot/src/render-file.ts`, `workbook/src/run-worker.ts`) were dropped from the module graph after those
      packages moved entries out of the build-script string; CDG now reads `tsup.config.ts`'s `entry:[…]` (module
      total 1086→**1088**, orphaned 1→0). Gates: cycles 0, browser-safety clean, `check:duplicates:fast` 0, eslint clean.
- [x] **Post-dedup file hygiene + regression fix (2026-07-18)** — finished the dedup's file-level cleanup (the
      symbol count was 0, but orphaned FILES remained; closes the Bucket-B "natural next slice" notes below):
      **(a) orphans deleted** — `expression`/`functions` `error/MathjsError.ts` (canonical in `core`, reachable from
      nothing). **(b) dead-ship leftovers retired** — `expression/src/utils/switch.ts` + the `expression`/`functions`
      `utils/bignumber/formatter.ts` re-export shims (runtime already on `core`), with **36 tests migrated to
      `core`** (`core/tests/{switch,bignumber-formatter}.test.ts`, 8+28 — no coverage lost) and the moot equivalence
      guards retired; `expression/src/error/DimensionError.ts` **kept** (a frozen slice-2 fixture consumes it).
      **(c) dedup-CAUSED regression fixed** — the matrix-domain slice deleted `cond` from `functions/src/typed/numeric.ts`
      but `cov-numeric.test.ts` imported it by source path (the "no caller" check misses test imports); removed the 3
      obsolete tests (public SVD `cond` is oracle-pinned in `gap-matrix-domain-dedup-parity.test.ts`). Lesson:
      [[feedback-dont-auto-delete-coherent-api]] corollary — grep TESTS before deleting a "dead" symbol. Test-only
      dormant 7→4; orphaned 0.
- [x] **`VERSION` constant derived from `package.json` — RELEASED core@0.13.1/plot@0.3.30/workbook@0.3.4 (2026-07-18).**
      The exported `VERSION` was a hardcoded literal Changesets never bumped, so it drifted (core `0.1.0`, plot `0.2.0`,
      workbook `0.1.0`); `mtsw version` printed `0.1.0` not `0.3.3`. Root-caused (not re-hardcoded): injected at build
      from each package's own `package.json` via a per-package `tsup.config.ts` `define` (mirrored into `vitest.config.ts`
      since tests import source); the `core/tests/version.test.ts` literal that ENCODED the drift now pins `package.json`.
      Verified built dist tracks the bump; can't drift again. (This is what surfaced the tsup.config build-root regression above.)
- [x] **Docs expansion (2026-07-18)** — new `docs/Architecture/COMPONENTS.md` (per-package component reference, all 24
      packages, MemoryJS style); `docs/Architecture/API.md` 456→**1088 lines** (verified method-level signatures for
      every package, extracted from built `.d.ts`); **6 new `docs/api/`** references (gpu/tensor/autograd/expression/
      workbook/plot) + README index; ARCHITECTURE.md §6b + CLAUDE.md WASM-security-invariant pointer synced to the
      `core/src/platform/wasm-loader.ts` consolidation. Generator-owned export-index untouched (`docs:functions:check` green).

### 🗺️ Oracle Gap Roadmap (comprehensive functionality + accuracy sweep vs numpy/scipy/mpmath/MATLAB/Mathematica)

Full inventory: [`docs/roadmap/ORACLE_GAP_INVENTORY_2026-07-15.md`](docs/roadmap/ORACLE_GAP_INVENTORY_2026-07-15.md)
(7 parallel domain surveys, all gaps probed against live oracles). Executed autonomously per-phase,
oracle-pinned, subagent-driven. Phase plan:

- [x] **Phase 0 — Correctness & honesty — ✅ RELEASED `functions@0.28.0`** (2026-07-15; +patch cascade
      compat/statistics/plot/signal/arithmetic/trigonometry). 9 tasks, subagent-driven, oracle-pinned,
      verified in the published tarball from a clean install: `invmod` throw → fixed · `lambertW` W₋₁
      branch implemented (Halley) · `windowFunction` throws on unknown type (was silent rectangular) ·
      `stiffODESolver` → shared `rosenbrockSolve` engine (was 71% err / null on stiff mode) ·
      `summation`/`symbolicProduct` throw on symbolic bound (was silent 0/1) · `taylor`/`series`/
      `seriesCoefficient` exact via Cauchy integral (was garbage past order 3) · `linprog` feasible
      optima (was infeasible on degenerate cases) · `betainc` doc arg-order `(a,b,x)` corrected (impl
      was always right — survey mis-probe) · CAS `factor`/`expand`/`apart`/`together`/`casFactor`/
      `casExpand` annotated as pass-through. **Survey re-verification demoted `butter`/`firwin` to
      Phase 6 features (documented lowpass/scalar-only, not bugs).**
- [x] ✅ **Phase 0 follow-up (doc honesty) — RESOLVED 2026-07-16 (functions@0.37.0).** Verified on dist:
      only `cancel` was pass-through (now wired to real univariate poly-GCD cancellation); `rationalize`/
      `simplify` were already real (the stale claim is corrected). See the Pending/follow-ups entry below.
- [x] **Phase 1 — Foundational primitives — ✅ RELEASED `functions@0.29.0`** (2026-07-15). `numericJacobian` + polymorphic `jacobian` · `newton`/`secant`/`halley` · `fsolve`/`root` (damped Newton) ·
      `minimizeScalar` (Brent) · adaptive Gauss–Kronrod `quad` (+`nintegrate` singular fix ~1.7e-6→1e-10)
      · full `svd` + `orth` exposed. 6 tasks subagent-driven, oracle-pinned vs scipy/numpy, verified in
      the published tarball. (Note: matrix `svd` is synchronous, not async.)
- [x] **Phase 2 — Optimization core — ✅ RELEASED `functions@0.30.0`** (2026-07-16). `bfgs` quasi-Newton
      (optional box projection) · `nnls` + `lsqBounded` · `linprog` two-phase overload (equality/bounds/
      status; legacy signature preserved). 3 tasks subagent-driven, oracle-pinned vs scipy, tarball-verified.
      Follow-up: linprog free-variable (lower=null) bounds path untested.
- [x] **Phase 3 — Regression & ML — ✅ RELEASED `functions@0.31.0`** (2026-07-16). `ols` (multiple
      regression + inference) · `ridge`/`lasso`/`elasticNet` · `logisticRegression` (IRLS) · `dbscan` +
      `knnClassify`/`knnRegress` · `gaussianKDE` · `chi2Contingency` + `multipleTest`. 6 tasks,
      oracle-pinned vs sklearn/scipy/statsmodels, tarball-verified. Follow-up: `chiSquareTest`/
      `multipleComparison` in hypothesis.ts partially overlap the new ones — consolidation decision TBD.
- [x] **Phase 4 — Statistics inference — ✅ RELEASED `functions@0.32.0`** (2026-07-16). `fitDistribution`
      (MLE) · exact Mann–Whitney p (default) + KS exact opt-in + `kendallTauTest` · `pacf`/`ljungBox`/
      `durbinWatson`/`adfuller` · noncentral χ²/F/t CDFs · circular stats (`circmean`/`circstd`/`circvar`/
      `vonMisesPDF`) · `mcnemar`/`cochranQ`. Oracle-pinned vs scipy/statsmodels, tarball-verified.
- [x] **Phase 5 — Special functions & number theory — ✅ RELEASED `functions@0.33.0`** (2026-07-16).
      `hyp0f1`/`hyp1f1`/`hyp2f1`/`pFq` · `polygamma`/`trigamma` · `jacobiP`/`gegenbauerC` · Jacobi elliptic
      `jacobiSN`/`CN`/`DN` · `rootsLegendre` · number theory (`continuedFraction`/`eulerNumbers`/
      `stirlingS1`/`discreteLog`/`primitiveRoot`/`multiplicativeOrder`/`kroneckerSymbol`/`permutationsGen`/
      `combinationsGen`). Oracle-pinned vs mpmath/scipy/sympy, tarball-verified. Niche extras (polylog/
      Lerch/Struve/Kelvin/Barnes-G/Coulomb/Mathieu/Riemann–Siegel) DEFERRED to a Phase-5 extension.
- [x] **Phase 6 — Signal breadth — ✅ RELEASED `functions@0.34.0`** (2026-07-16). FFT helpers (rfft/
      irfft/fftshift/fftfreq/fftn) · IIR design (cheby1/cheby2/ellip[exact] + `butter` btype + sosfilt/
      zpk2sos/bilinear/buttord) · FIR+smoothing (firwinBandpass/firls/remez/savgol/wiener/deconvolve) ·
      wavelets (idwt/wavedec/waverec/cwt) · spectral+peaks (csd/coherence/findPeaks/peakWidths/stft/istft/
      decimate). **Resolves the Phase-0 butter/firwin lowpass-only note.** Oracle-pinned vs scipy.signal,
      tarball-verified. Follow-ups: csd/coherence not hard-pinned; wavelets Haar/db1 only; remez approximate.
- [x] **Phase 7 — Advanced linalg — ✅ RELEASED `functions@0.35.0`** (2026-07-16). Krylov `cg`/`gmres`/
      `bicgstab`/`minres` (+Jacobi precond, dense-or-matvec) · `eigsh` (Lanczos) · structured solvers
      `thomasSolve`/`solveBanded`/`toeplitzSolve`/`ldl` · complex matrix fns `funm`/`cosm`/`sinm` · control
      eqns `dlyap`/`care`/`dare` (sign-fn / SDA). Oracle-pinned vs scipy, tarball-verified. Follow-ups:
      matrix `eig` returns only real eigenvector cols (zeroes complex pairs — blocked Hamiltonian care);
      rank-revealing QR + rq/ql/lq deferred; funm defective-matrix unsupported; minres O(k³).
- [x] **Phase 8 — Graph/geometry/CAS/intervals — ✅ RELEASED `functions@0.36.0`** (2026-07-16). Graph
      (`bfs`/`dfs`/`floydWarshall`/`bellmanFord`/closeness/harmonic/`maxFlow`/`minCut`/`astar`/`hungarian`)
      · geometry (`quaternionSlerp`/`quaternionInverse`/`quaternionToEuler`/`boundingBox`/`procrustes`/
      `kdTreeKNN`/`kdTreeRadius`) + multiset set ops · N-D `interpn` + general `solveBVP` · `interval`/
      `Interval` · **real CAS** `expand`/`factor`/`apart`/`together` (resolves Phase-0 no-ops). Oracle-pinned
      vs scipy/networkx/sympy, tarball-verified.
      Deferred (logged): graph coloring/clique/Louvain/Katz; SphericalVoronoi/alpha-shapes; general PDE/MOL;
      multivariate CAS + symbolic integration; Phase-5-ext niche special fns; matrix `eig` complex-eigenvector fix.

> ## 🎉 ORACLE-GAP ROADMAP COMPLETE (Phases 0–8) — `functions@0.28.0 → 0.36.0`, 2026-07-15/16
>
> All 8 phases planned, executed subagent-driven, oracle-pinned vs numpy/scipy/mpmath/sklearn/statsmodels/
> networkx/sympy, and verified in the published npm tarball. ~44 tasks across correctness fixes,
> foundational primitives, optimization, regression/ML, statistics inference, special functions/number
> theory, signal processing, advanced linalg, and graph/geometry/CAS/intervals.

### ✅ Cross-package function deduplication → unify on a single canonical source (COMPLETE 2026-07-18)

> **✅ CAMPAIGN COMPLETE — `TRUE_DUPLICATE` 253 → 0.** Finder + `check:duplicates` gate live on pre-commit
> (recurrence-proof); 7 real public-API correctness bugs found via oracle audits and fixed+released (4 arithmetic
> → core@0.11.0; 2 transcendental BigNumber/Complex → core@0.12.0; compat `zeros`/`ones` mathjs-parity → compat@0.4.0);
> WasmLoader SHA-384 logic single-sourced to `core/internal` (invariant preserved) → core@0.13.0. All 4 former
> HUMAN-DECISION clusters decided + executed. Allowlist-with-parity-guard discipline ([[feedback-allowlist-needs-parity-guard]]).
> Disposition record: `docs/Architecture/duplicate-backlog.md`. Slice-by-slice history retained below.

Systematically find and consolidate duplicate implementations of the same function scattered across the
~24 packages (the "multiple implementations of one name" trap), then unify each on ONE canonical source
the other packages import. Extends the standing "all libraries build on core" principle
([[project-all-libraries-build-on-core]]). Known duplicates already observed: **3 `fft`s**;
`sum`/`distance`/`cumsum`/`variance` (typed + factory + compat layers); **`fftshift`/`ifftshift`**
(`signal/fft.ts` generic `<T>` — dead — vs `fft-helpers.ts` public `number[]`, found 2026-07-17). The
CDG tool did NOT create these — it accurately surfaces them; the duplication is in the code.

- **FIND (reusable tooling, not one-off greps):**
  1. [x] ✅ **DONE 2026-07-17** — CDG emits `docs/Architecture/duplicate-symbols.{md,json}` via
         `npm run docs:deps` (new `detectDuplicateSymbols`/`docs:duplicates` alias): groups every
         OWN-defined export by NAME across all files/packages (excluding re-export forwards via
         `exports.reExported`), tags public-vs-internal per FILE (new shared `computePublicSurface`,
         extracted from `detectUnused` — needed per-file granularity, not the flat
         `package-export-surfaces.json` union, to correctly resolve `fftshift`→`fft-helpers.ts` as
         canonical instead of AMBIGUOUS) + a canonical-candidate hint. Found **287 runtime + 71 type**
         duplicate names (the `is*` guard family, `format`/`create`/`transpose`/`abs`/`add`, the
         `fft`/`fftshift`/`ifftshift` family confirmed) — the scoping measurement for steps 2-3 below.
  2. **Gate 2 — deterministic near-duplicate clustering** (no LLM): load all function bodies into an RLM
     Python REPL, normalize (strip idents/whitespace), cluster by token/AST-shingle + type-signature-enriched
     fingerprint. **Add a deterministic clone detector** (jscpd / PMD-CPD for TS) — auditable, model-stable
     (per Adam+Eve: embeddings drift across model versions → non-deterministic CI). Beware shared-import
     over-clustering.
  3. **Gate 3 — LLM judgment** (RLM + sonnet agents) over CLUSTERS ONLY → {true-dup | legit-variant | unrelated}
     - canonical pick. **Auditable:** cache verdicts by content-hash of the normalized pair + COMMIT the cache
       (fossilise; re-runs free & reproducible); log model/prompt/response; LLM = candidate ONLY (it hallucinates
       legitimacy, e.g. "precision tweak, keep both"). Catches same-behavior-DIFFERENT-name that Gate 1 misses.
  4. **Gate 4 — behavioral-equivalence PROOF** (the hard merge gate). ⚠️ **NOT naive deep-equal** (Adam+Eve:
     dangerous for numerics). Use **property-based testing (`fast-check`, already a repo dev-dep)** with
     domain-aware generators, **ULP/epsilon-tolerant** assertions (`0.1+0.2≠0.3`, NaN/±0/Inf/denormals),
     explicit **mutation/side-effect** checks, and config/state coverage. Property tests are the SOLE arbiter;
     an LLM "similar" is never a merge license ([[feedback-rules-for-life]] R4).
- **TRIAGE of the 287 runtime dups (2026-07-17) → 4 buckets, sequenced B → A → C → D (Daniel):**
  - **Bucket B — internal util dupes (SAFE FIRST, ~69):** `deepMap`/`deepForEach`/`clone`/`array`/`collection`/
    `formatter`/`factory` duplicated between `expression/utils` + `functions/utils` (dead-mathjs-sync residue).
    Non-breaking → consolidate to `core/internal` (extends [[project-all-libraries-build-on-core]]; number.ts/
    object.ts already done). Property-gated. **STARTED 2026-07-17.** - [x] ✅ **Slice 1 (factory/string/bignumber-formatter) DONE 2026-07-17.** `isFactory`/
    `assertDependencies`/`isOptionalDependency`/`stripOptionalNotation`, generic `format`/
    `stringify`/`compareText`/`escape`, and BigNumber `format`/`toEngineering`/`toExponential`/
    `toFixed` redirected to `core/internal`, proven equivalent via a new reusable fast-check
    harness (`core/tests/helpers/equivalence.ts`). `duplicate-symbols.json` runtime count
    287→280. **Two divergences found and deliberately NOT merged** (reported for adjudication,
    not silently resolved): `factory()`'s `CreateFunction<TDeps, ...>` generic constraint (core's
    `Record<string, unknown>` breaks `tsc` against real destructured-deps call sites; both
    packages already carry an `any`-workaround for this) and `sortFactories`/`create`'s cyclic-
    dependency handling (core throws on any cycle — an intentional later fix, commit `32fe7051`
    — the package copies silently don't). **Side effect (flagged, not fixed):**
    `expression`/`functions`' `error/MathjsError.ts` lost their only in-package caller and are
    now dead code (per `unused-analysis.md`) — itself a 3-way mathjs-derived duplicate, a natural
    next Bucket B slice. - [x] ✅ **Slice 2 (array/collection/map) DONE 2026-07-17.** Unlike slice 1, core had NONE of
    these — the ~1500-line combined `array.ts`/`collection.ts`/`map.ts` bodies were newly
    relocated into `core/src/{array,collection,map}.ts` + `core/internal.ts` (aliased where
    array.ts's `clone`/`get` collide with `object.ts`'s, and array.ts's/collection.ts's own
    `deepMap`/`deepForEach` collide with each other). `IndexError`/`DimensionError`/
    `getSafeProperty` family/`_switch` got internal-only non-exported mirror copies in core
    (their real canonical homes — `error/IndexError.ts`, `error/DimensionError.ts`,
    `utils/customs.ts`, `utils/switch.ts` — stay package-local, untouched, a future slice).
    Proven equivalent via 43 new fast-check/example tests against a frozen pre-redirect
    snapshot (`functions/tests/shared/dedup-bucketB-slice2-equivalence.test.ts` +
    `functions/tests/fixtures/dedup-bucketB-slice2/*-original.ts`). `duplicate-symbols.json`
    runtime count 280→256 (types 70→69). **Divergences found + reconciled (reported):**
    `ObjectWrappingMap`/`PartitionedMap`'s `[Symbol.iterator]` (functions had already fixed a
    latent `implements Map<K,V>` type-soundness bug that expression's copy still had — core
    adopts the fix); `createEmptyMap`/`createMap`'s generic default (`K=string` vs `K=unknown`,
    compile-time-only, reconciled to `K=string`); `initial()` and `toObject()` were
    expression-only (preserved in its shim only, not invented into functions'). `collection.ts`'s
    two copies were already identical. Full `core`/`expression`/`functions` suites green, no
    regressions; `npm run typecheck` still 32/32. - [x] ✅ **Slice 1/2 dead-ship leftover cleanup DONE 2026-07-18.** Retired the consolidation leftovers that
    survived only via their own unit tests (no runtime consumer): `expression/src/utils/switch.ts` (copy of
    core's `_switch`), `expression/src/utils/bignumber/formatter.ts` + `functions/src/utils/bignumber/
formatter.ts` (re-export shims of `core/src/text-format/bignumber-formatter.ts`). Coverage migrated (no loss) into
    `core/tests/collections/transpose-2d.test.ts` (8) + `core/tests/types/bignumber/format/bignumber-formatter.test.ts` (28); redundant expression
    formatter/switch tests deleted; the `bignumber/formatter` section of `dedup-bucketB-equivalence.test.ts`
    retired (pinned deleted shims ≡ core). **`expression/src/error/DimensionError.ts` KEPT** — a live slice-2
    fixture (`fixtures/dedup-bucketB-slice2/expression-array-original.ts`) still imports it. `unused-analysis.md`
    test-only dormant 7 → 4. Gates: core/expression suites green (796 / 1943), typecheck + eslint + duplicates + cycles all clean.
  - **Bucket A — hot-path guards (KEEP-LOCAL, ~53):** `isNumber`/`isComplex`/`isMatrix`… across core/expression/
    functions/typed-function. DO NOT merge (V8 inlining; `noExternal` does NOT fix it — Rollup keeps module
    scope so V8 still won't inline `import{}` across sub-module boundary, per Adam+Eve). Action = formalize the
    keep-local ALLOWLIST for the prevention gate.
  - **Bucket C — layer-generated public dupes (ADR, ~175 AMBIGUOUS):** `abs`/`add`/`transpose`/`max`/`format`
    publicly defined in `functions/typed` + `compat/shims` + `matrix/typed-ops` + `core`. ROOT CAUSE = the
    typed/factory/compat layering. Fix = **delegation policy** (each layer's public op DELEGATES to ONE canonical
    core/functions impl, no re-implementation) + **deprecate the `factory` layer**. Breaking-change program,
    staged, sequenced with paused #27 (both touch core). Daniel approved the direction 2026-07-17.
    - [x] **Arithmetic slice (temperature split) DONE 2026-07-17:** `pow`/`round`/`fix`/`equal` rich-type
          (BigNumber/Fraction/Complex) + tolerance `equal(number,number)` cases now DELEGATE to core's scalar
          primitive; hot `number`/`bigint` stay inline. Fixed 3 live public bugs at root (`pow(bn,0.5)→1`,
          `round(bn -2.5)→-3`, `equal(0.1+0.2,0.3)→false`) + the Fraction floored-exponent bug. Equivalence guard
          `functions/tests/dedup-bucketC-arithmetic-equivalence.test.ts` (fast-check + edge corpus). Full functions
          suite green (4024), typecheck 0, eslint 0. Microbench: hot path unchanged; +~0.13–0.41µs/call on rich types.
    - [x] **Arithmetic slice 2 (systematic sweep) DONE 2026-07-18:** extended the equivalence guard to the
          remaining core-backed scalar ops — `add`/`subtract`/`multiply`/`divide`/`abs` (the full inventory
          appearing both as a core primitive and a typed dispatcher case, excluding slice 1's pow/round/fix/equal).
          NO divergence found: unlike slice 1, every case in these five ops is a direct one-liner forward to the
          SAME shared instance method (`a.add(b)`, `x.abs()`) in both files — not an independent reimplementation
          of policy — so GUARD-BY-TEST only, no delegation (delegating would add a redundant cross-module call
          with zero divergence-safety gain). 24 new fast-check properties + edge corpus (±0/NaN/±Infinity/
          denormals/negative, incl. non-commutative subtract/divide order checks) added to
          `functions/tests/dedup-bucketC-arithmetic-equivalence.test.ts` (44 tests total, all green). Full functions
          suite green (4041 passed, 1 pre-existing unrelated timeout in gap-stats-breadth-oracle.test.ts confirmed
          via git-stash on baseline), typecheck 0, eslint 0. TRUE_DUPLICATE count unchanged (142 runtime/69 types)
          — confirms these are DISPATCH_VARIANT, not TRUE_DUPLICATE; the win is divergence-safety, not the count.
  - **Bucket D — domain dupes:** `fft`/`fftshift`/`ifft` (functions vs matrix-wasm vs assembly). Case-by-case:
    canonical + redirect + retire dead (e.g. the unreachable matrix WASM-FFT).
    - [x] ✅ **`fftshift`/`ifftshift` DONE 2026-07-18** (`a96f0ef4`). Consolidated onto ONE generic
          `rollBy<T>` in `functions/src/signal/fft.ts` (wire-not-delete): the generic `<T>` toolkit member
          and the public `number[]` surface (`fft-helpers.ts`) both delegate — one algorithm, two thin
          typed surfaces, no behavior change. Parity test (`fftshift-parity.test.ts`) guards identical
          rolls; the residual symbol-name flag is allowlisted as the toolkit-vs-public split.
  - [x] ✅ **Compat-parity + bitwise slice DONE 2026-07-18** (`ec5c48ac`). `TRUE_DUPLICATE` **135 → 116**
        (19 flipped: 11 compat + 6 bitwise + 2 fft). Adversarially-endorsed **allowlist-WITH-parity-guard**:
        new `compat/tests/parity-oracle.test.ts` anchors compat `variance`/`std`/`det`/trig/`conj`/`re`/`im`/
        `arg` to the **numpy oracle** AND cross-checks `compat.X ≡ functions.X`. **Finding: NO divergence/bug
        — compat = functions = numpy to full double precision** (independent-but-convergent impls; guard
        protects them). Allowlisted: compat reimplementing homonyms (guarded), `functions`+`parallel`
        **bitwise** dispatch-variants (verified `parallel` = Int32Array worker kernel vs `functions` scalar
        `mathTyped`; `bitXor` stays, 3rd BigNumber definer), and `fftshift`/`ifftshift`. Baseline re-seeded
        116; `check:duplicates:fast` passes; 0 cycles. **Honest remaining inventory:
        `docs/Architecture/duplicate-backlog.md`** (matrix-domain routing — already-routed dispatch-variants
        vs genuine bodies like `cholesky`; transcendental temp-split; **HUMAN-DECISION**: WasmLoader SHA-384
        security ADR + workerpool `#27`-paused caps).
  - [x] ✅ **Transcendental temperature-split slice DONE 2026-07-18.** `TRUE_DUPLICATE` **116 → 104**
        (12 flipped: `sinh cosh tanh asinh acosh atanh cbrt log2 log10 log1p expm1 sign`). These are
        name-collisions, not accidental dups: `functions` inlines `Math.*` in the `number` case (V8
        hot-path guard, kept local); `core/src/numeric/number.ts` exports the scalar primitive for cold consumers.
        Allowlisted the sole `PLAIN` core definer (functions side already `DISPATCH_VARIANT`). **Oracle
        audit of every rich-type case (mpmath/NumPy) found + fixed 2 real public-API bugs at root in `core`:**
        (1) `BigNumber.divide` large-divisor precision (catastrophic `cbrt(bignumber(2))→~0`; ~11-digit
        `sqrt`/`asinh` loss); (2) `Complex.acosh` wrong branch for `Re(z)<0`. Guarded by new
        `functions/tests/gap-transcendental-richtype-oracle.test.ts` (parity, not bare allowlist).
        Baseline re-seeded 104; `check:duplicates:fast` passes; 0 cycles. **Warrants a `core` release**
        (public-API correctness). Remaining backlog: matrix-domain routing + HUMAN-DECISION clusters.
  - [x] ✅ **Matrix-domain routing slice DONE 2026-07-18.** `TRUE_DUPLICATE` **104 → 89** (15 flipped;
        only `qr` of the 16-name matrix-domain set remains). Classified each by reading BOTH bodies:
        (a) **already dispatch-variants** (`pinv`/`singularValues`/`normFro`/`lowRankApprox`/`cond`/
        `matrixExpm`/`matrixLogm`/`matrixSqrtm`) — `functions/typed/matrix-ops.ts` `mathTyped` wrappers
        route to the matrix primitives (verified by call chain) → allowlisted the matrix `PLAIN` bodies;
        (b) **`cholesky` routed** — `functions`' `number[][]` body now delegates to the matrix DenseMatrix
        primitive (native-accel), symmetry pre-check kept; NumPy audit found **no bug** (both bodies were
        already correct); (c) **dead `cond` removed** — the shadowed power-iteration `cond` in
        `functions/typed/numeric.ts` (unreachable, no caller) deleted at root; **independent-by-design**
        `trace`/`diag`/`dotMultiply`/`row`/`column`/`subset` (mathjs-factory vs DenseMatrix typed-op,
        different contracts) allowlisted **with a parity guard**. New
        `functions/tests/matrix-functions/linear-algebra/gap-matrix-domain-dedup-parity.test.ts` (16 tests, NumPy oracle + cross-package
        parity). Baseline re-seeded 89; `check:duplicates:fast` passes; 0 cycles. **`qr` surfaced as a
        keep-vs-route ADR** (mathjs factory + WASM path vs DenseMatrix primitive — routing would drop both)
        → `docs/Architecture/duplicate-backlog.md` §1. No release warranted (no behavior change / no bug).
  - [x] ✅ **Closing tail slice — DONE 2026-07-18. `TRUE_DUPLICATE` 89 → 12 = THE FLOOR.** Classified and
        dispositioned every remaining non-ADR cluster; the 12 that remain are **exactly** the three surfaced
        HUMAN-DECISION clusters (WasmLoader SHA-384 security ×7, workerpool caps / paused-#27 ×4, `qr` ×1) —
        nothing else is actionable without a Daniel ADR. **Eliminated (1 genuine merge):** `_switch`
        (`functions/src/utils/switch.ts` → re-export of canonical `core/src/collections/transpose-2d.ts` via
        `@danielsimonjr/mathts-core/internal`, no cycle; cumsum cast). **Allowlisted the rest** with reasons +
        parity guards where reimplementation: factory-layer scalar/array ops (new
        `functions/tests/matrix-functions/shape/gap-factory-core-parity.test.ts`, functions≡core≡oracle); compat homonyms
        (`zeros`/`ones`/`size`/`matrix`/`identity`/`transpose`/`bignumber`/`fraction`/`sparse`/`complex`/
        constants — `compat/tests/parity-oracle.test.ts` extended); hot-path `is*`/`typeOf`; distinct-by-domain
        (`scatter`/`area`/`histogram`/`line`/`derivative`/`jacobian`/`topologicalSort`/`dispatch`/`get`/`clone`/
        `format`/`reduce`/`norm2`/`round`/`fix`/`equal`/…); framework (`factory`/`create`/`createChain`/
        `getOperator`/`properties`/`printTemplate`); `to`/`toBest`; `bitXor` BigNumber body; the coherent
        matrix WASM-FFT bridge kept (not deleted). **RFL R4 runtime audit vs numpy/oracle found NO code bug**
        (two false alarms: `functions.transpose` is the parallel `Float64Array` primitive — mis-call, not a
        bug; `compat.zeros(n)`/`ones(n)` = n×n square is compat's intentional `cols??rows` contract —
        **SURFACED** as a mathjs-divergence for Daniel, pinned in the parity test, not changed since it's
        outward-facing). Baseline re-seeded 12; `check:duplicates:fast` passes; 0 cycles; core+functions tsc
        clean; parity + cumsum suites green. **No release warranted.** The factory-layer-collapse ADR remains
        An open call (allowlist-with-parity = interim divergence guard). See
        `docs/Architecture/duplicate-backlog.md` §6.
  - [x] ✅ **Floor-decisions slice — DONE 2026-07-18. `TRUE_DUPLICATE` 12 → 0 = ABSOLUTE ZERO.** Daniel took
        the 4 surfaced HUMAN-DECISIONs; all executed. **D1 (compat bug FIX):** `compat.zeros(n)`/`ones(n)`
        single-arg now return a length-`n` **vector** matching mathjs (`[0,0,0]`, verified vs installed
        mathjs), was an n×n square — two-arg unchanged; `parity-oracle.test.ts` flipped from pinning-the-bug
        to pinning-mathjs; **compat release warranted** (public change). **D2 (`qr` KEEP both):** mathjs
        `createQr` factory (+ `qr_wasm`) vs matrix DenseMatrix primitive — routing drops both; allowlisted +
        guarded by new `functions/tests/gap-qr-parity.test.ts` (functions≡matrix≡numpy on |diag R| + A=QR +
        QᵀQ=I; no divergence). **D3 (WasmLoader consolidate shared, keep divergent):** byte-identical SHA-384
        integrity + resolve logic (`sha384OfBuffer`/`loadWasmManifest`/`verifyWasmIntegrity`/
        `resolvePackagedWasm`/`defaultWasmLocation`) moved to `core/src/platform/wasm-loader.ts` (via `core/internal`,
        both pkgs reach core, no cycle); integrity.ts/resolve.ts now re-export + inject own `import.meta.url`;
        **SHA-384 verify-before-instantiate preserved byte-for-byte**; lazy `import()` keeps core `.` entry
        browser-safe; `WasmLoader` class + singleton stay per-pkg (allowlist — different alloc models). **D4
        (workerpool caps allowlist):** `canUseWasm`/`canUseSharedMemory` = intra-workerpool node/browser-shim
        variant; `initializePool`/`terminatePool` = **distinct-by-target** (functions→`ComputePool`,
        workerpool→`MathWorkerPool` — RFL R4: delegating would've init'd the WRONG pool, a regression).
        **GATES all GREEN:** `check:duplicates:fast` PASS (0 current, baseline re-seeded EMPTY); 0 cycles;
        `check:browser-safety` 23/23; core/functions/matrix/compat tsc clean; security 22 + qr 9 + compat 81 +
        core 829 + WASM-integration 33 GREEN. **Releases:** compat (public); core+functions+matrix (internal
        consolidation, no behavior change) — session lead bundles. See `docs/Architecture/duplicate-backlog.md`
        §7. **Campaign at absolute zero TRUE_DUPLICATE.**
  - [x] ✅ **`types` section — DONE 2026-07-17/18.** Same campaign, the TYPE-declaration counterpart
        to the runtime buckets above (68 flagged `TRUE_DUPLICATE` type/interface names). Triaged
        every name: 14 consolidated onto a single canonical + type-only re-export shim
        (`FactoryMeta`; `Range{ForEachCallback,MapCallback,FormatOptions,JSON}`; `NestedArray`
        in `functions`+`tensor`; `MatrixDimensions`; `ComplexValue`; `ImportOptions`;
        `PoolOptions`/`ExecOptions`/`PoolStats`; `LoadingMetrics`/`WasmManifest` via a new
        `core/src/platform/wasm-loader-types.ts`), ~40+ names across ~20 allowlist entries confirmed
        genuinely distinct (the AST-node/duck-type guards riding with the hot-path `is*` family —
        same Bucket-A reasoning, extended to types — plus per-subsystem shapes like
        `FactoryFunction`/`CreateFunction`, `TypeDef`/`ConversionDef`, `ConfigOptions`,
        `WasmModule`, `CholeskyResult`, `FFTResult`, `SparseMatrixData`, …), and one diverged
        finding reported rather than force-merged (`CompiledExpression`). Type `TRUE_DUPLICATE`
        68 → 0; `duplicate-baseline.json` regenerated (203 → 135, all runtime now). `npm run
typecheck` 32/32, eslint clean, full affected-package suites green, `check:duplicates`
        passes. See CHANGELOG `[Unreleased]` for the per-name breakdown.
- **INTEGRATE (canonical-home rule):** cold shared → `core`/`core/internal`; domain ops → owning accelerated
  package (delete/redirect rest); **HOT-PATH guards STAY LOCAL, period** (no `noExternal` escape hatch — unproven
  - hidden copies defeat central maintenance); back-compat re-export moved symbols; **profile-FIRST** before
    moving any candidate (repo bench suite; before/after in PR — don't repeat the anecdotal 40% regression); pick
    the CORRECT diverged impl ([[feedback-measure-the-symbol-consumers-import]]); prefer WIRING over deleting a
    coherent helper ([[feedback-dont-auto-delete-coherent-api]]).
- **PREVENT ("forever"):** [x] ✅ **pre-commit DONE 2026-07-17** — `check:duplicates:fast`
  (`--no-regen`, reads the `docs:deps`-refreshed report, adds <1s) wired into `.husky/pre-commit`;
  verified FAIL on a synthetic injected duplicate (`__gateProbe`) + PASS on the clean tree. CI
  wiring still open. **Signature/contract-aware** (flag multiple independent bodies for the SAME
  type signature, not just same name — else the allowlist floods with legit typed-dispatch
  overloads) + keep-local allowlist (Bucket A) + **body-similarity-to-canonical** detection
  (catches rename-circumvention `sum`→`_sum`) + suggest-reuse guidance (not just block). New
  unauthorized duplicate fails the build.
- **Adversarially reviewed 2026-07-17** by Adam (Gemini-2.5-pro) + Eve (OpenAI-o3) — convergent: root-cause is
  the layering (Bucket C), Gate-1 needs signature-awareness, Gate-4 needs property-based (not deep-equal),
  hot-path needs profile-first, `noExternal` is NOT a proven fix. All folded in above.

### 📋 Pending / follow-ups (surfaced during the roadmap — genuine future work, not blockers)

Consolidated from the per-phase records above. None gate the released work; each is an additive improvement
or a documented scope limit worth revisiting.

- [ ] **WASM policy for `tan` and `exp`.** Two runs of `docs/benchmarks/wasm-public-call.json` and
      `wasm-public-call-run2.json` show the AssemblyScript kernel at 0.34 to 0.57 of the JavaScript time for
      16,384 to 1,048,576 values, and `policy.ts` keeps both on JavaScript. The kernel `exp` differs from
      `Math.exp` by about 2e-16 relative error. Decide: move the policy bands, or record why the accuracy
      difference blocks it. The benchmark script `tools/benchmark/wasm/opt-in.bench.ts --public` re-measures it.

- [x] ✅ **Doc honesty (Phase 0) — RESOLVED 2026-07-16 (functions@0.37.0).** Rule-4 re-probe of the built
      `dist` found the "pass-through" claim was **stale**: `rationalize` already returns a real transformed
      Node (`(x+1)^2`→`x^2+2x+1`) and `simplify` already reduces (`2x+3x`→`5x`; it just doesn't apply trig
      identities — a mathjs default, not a no-op). Only `cancel` was genuinely pass-through for symbolic
      input, so it was **wired to the real engine** (univariate polynomial-GCD cancellation, matching
      `sympy.cancel`) rather than annotated. `docs/reference/functions.md` `cancel` row updated.
- [~] **CAS breadth** — largely DONE 2026-07-18 (sympy-oracle-pinned): multivariate `expand` ✅ (exact,
  collects like terms, N variables); multivariate `factor` ✅ **tractable subset** (integer-content +
  common-monomial + monomial difference-of-squares); `casExpand`/`casFactor` ✅ **wired to the real
  `expand`/`factor` engines** (were crude string stubs); `cancel`/`rationalize`/`simplify` real
  transforms ✅ (prior work); symbolic integration ✅ **partial-fraction** (composes `apart`) **+
  tabular by-parts** for polynomial·{exp,sin,cos} (differentiate-back verified) **+ Risch Layers
  1–3** (Hermite + Rothstein–Trager / residue formula, 2026-08-30). **Honest remaining
  non-elementary markers** (not gaps): Wang/EEZ as a performance upgrade over Kronecker for
  very-high-degree many-variable inputs; general u-substitution / Fresnel-class
  (`sin(x^2)`); products of two transcendental factors; a full transcendental Risch
  decision procedure.
- [x] ✅ **matrix `eig` complex eigenvectors — RESOLVED 2026-07-16.** `EigResult` gained an additive
      `vectorsIm: number[][]` field; complex-conjugate pairs now emit `vectors[k] ± i·vectorsIm[k]`
      (unit-normalized by the complex 2-norm) instead of an all-zero column, pinned against the
      implementation-independent complex residual (`matrix/tests/eig-complex-eigenvectors-oracle.test.ts`).
      ✅ **routing follow-up RESOLVED 2026-07-18 (measured, declined on merit).** Prototyped the
      Hamiltonian-eigenvector `care` (`X=U₂U₁⁻¹` over the stable subspace, now enabled by `vectorsIm`)
      and measured it vs the retained sign-function path on a complex-Hamiltonian + ill-conditioned
      corpus: the eigenvector path is **strictly less accurate on every case** (Riccati residual gap
      widens on ill-conditioned Hamiltonians — near-uncontrollable 3.3e-10 vs 2.3e-13; chain5×5 7.1e-13
      vs 3.7e-14). Kept sign-function `care` / SDA `dare` (self-contained, more robust); corrected the
      stale docstring; +3 oracle+residual-pinned complex-spectrum tests. `funm`/`cosm`/`sinm` already
      use eigen*values* (Lagrange-Sylvester / confluent Hermite), never eigenvectors — nothing to route.
- [~] **Linalg extension:** ✅ **rank-revealing `qrPivoted` + `rq`/`ql`/`lq` + `condest` DONE 2026-07-16
  (matrix@0.6.0)** — Businger-Golub pivoted QR w/ rank detection, QR-family variants, Hager 1-norm
  condest (=133 exact vs numpy); fixed a shared `householder` degenerate-branch reflection bug.
  **Remaining:** ~~`generalizedEig`/`qz` QZ-hardening (Francis double-shift)~~; ~~sparse `svds` (Lanczos)~~;
  ~~preconditioners beyond Jacobi (ILU/IC)~~; ~~`minres` optimal Givens (O(k³)→O(k²))~~ — ALL DONE 2026-07-18.
  - [x] ✅ **QZ-hardening — DONE 2026-07-18.** Root cause was `qz`'s homegrown single-shift `realSchur`
        (no Hessenberg) _throwing_ on the all-real non-symmetric pencil `A=[[1,2,0],[0,3,1],[1,0,4]]`,
        `B=diag(2,1,3)`. Routed the Schur step to the hardened `matrixSchur` (Hessenberg + Francis
        double-shift + exceptional shift). `generalizedEig` already scipy-matched (real/complex/clustered),
        now oracle-locked. `functions/src/linalg-extra.ts`. **Scoped follow-up:** `generalizedEig` still
        forms `B⁻¹A` (fine for nonsingular `B`); direct eigenvalue extraction from the `qz` factors for
        _singular/near-singular_ `B` is a future enhancement.
  - [x] ✅ **ILU(0)/IC(0) preconditioners — DONE 2026-07-18.** `cg`/`gmres`/`bicgstab`/`minres` accept
        `preconditioner: 'ilu'|'ic'`; `incompleteLU`/`incompleteCholesky` exported. Factor-on-pattern +
        iteration-reduction oracles (IC-CG 12 vs 22; ILU-BiCGSTAB 7 vs 15). `functions/src/numeric/krylov.ts`.
  - [x] ✅ **`minres` O(k³)→O(k·n) — DONE 2026-07-18.** Rewrote to Paige–Saunders short recurrence
        (Lanczos + incremental Givens QR + 3-term `w`-recurrence); no growing least-squares. One matvec
        per iteration (structural test), scipy-pinned solution/residual. `functions/src/numeric/krylov.ts`.
  - [x] ✅ **sparse `svds` (Lanczos) — DONE 2026-07-18 (functions@unreleased).** `svds(A, k)` top-k
        singular triplets via `eigsh` Lanczos on the smaller normal operator (AᵀA / AAᵀ, never formed);
        descending (opposite of scipy). scipy/numpy-pinned + defining-relation + Eckart–Young oracles.
        `functions/src/numeric/svds.ts`.
- [x] ✅ **funm defective matrices — DONE 2026-07-16 (functions@0.39.0).** Replaced the throw with
      **confluent Hermite interpolation** (Newton divided differences over repeated eigenvalue nodes;
      `f(J)=Σ f^(k)(λ)/k!·N^k`). Derivatives of `f` from an optional additive `fDerivs` arg (machine
      precision — wired for `cosm`/`sinm`) or an order-tuned finite-difference fallback (~3–5e-11).
      Verified on Jordan blocks vs closed forms + scipy `expm`/`sqrtm` (scipy's OWN `funm` is wrong here
      — Rule-4). Distinct path bit-for-bit unchanged. ✅ **complex-spectrum _defective_ coverage DONE
      2026-07-18** — +8 oracle-pinned tests (4×4 real-Jordan `[[C,I],[0,C]]` + 6×6 mult-3) vs
      scipy `{expm,cosm,sinm}`; the real-dir FD path measured at 6.6e-11 (4×4) / 1.1e-8 (6×6), analytic
      ~2e-16; **no bug** — impl was already correct. **Remaining:** multiplicity>5 still needs `fDerivs`.
      (This is the Schur-Parlett follow-up; confluent Hermite is the equivalent for this scope.)
- [x] **Signal:** ✅ **`csd`/`coherence` hard-pinned 2026-07-16 (functions@0.37.0)** — implementation-independent
      invariants (coherence∈[0,1]; unity for a scaled/shifted noiseless copy; `csd(x,x)`=welchPSD via the
      one-sided doubling convention; polarization-identity Cauchy bound). Surfaced: public `csd` returns
      **magnitude only** (no re/im) — a pre-existing API limit worth revisiting. ✅ **wavelet families beyond
      Haar/db1 shipped** — `dwt`/`idwt`/`wavedec`/`waverec` now support db1-4/sym2-4/coif1-2 via a general
      periodization filter bank pinned bit-for-bit against pywt 1.8.0 (`functions/tests/signal/wavelets/gap-wavelet-families-oracle.test.ts`,
      55 tests). ✅ **`remez` exact Parks–McClellan — DONE 2026-07-18** (functions): faithful port of the
      McClellan-Parks-Rabiner program (scipy's `_sigtoolsmodule.cc` `pre_remez`+`remez`) replacing the
      Lawson-IRLS approximation, in `functions/src/signal/remez-exchange.ts`; scipy convention (0.5=Nyquist,
      per-band desired/weight, `type` bandpass/differentiator/hilbert); taps match `scipy.signal.remez` to
      machine precision (~1e-16) for Type I/II/III/IV (`functions/tests/signal/filters/remez-pm.test.ts`). ✅ **`buttord`
      bandpass/bandstop array form — DONE 2026-07-18** (functions): `wp`/`ws` as `[lo,hi]` pairs → `[lo,hi]`
      `Wn`; ports scipy's bandstop passband-edge `fminbound` optimizer + `band_stop_obj`; order exact,
      `Wn` matches scipy to ~1e-8 (`functions/tests/signal/filters/iir-design.test.ts`). Signal breadth CLOSED.
- [x] ✅ **Graph breadth — DONE 2026-07-16.** `graphColoring` (Welsh-Powell), `maxClique`
      (Bron-Kerbosch), `louvainCommunities` (deterministic Louvain), `katzCentrality`
      (networkx-exact), `isIsomorphic` (backtracking), and `betweennessCentrality`'s `normalized`
      option all shipped in `functions/src/graph/community-coloring.ts` +
      `functions/src/typed/graph.ts`, oracle-pinned vs networkx 3.6.1
      (`functions/tests/graph/gap-graph-breadth-oracle.test.ts`). `adjacencyMatrix`'s `directed` option
      was already implemented (this note was stale — verified with a test, no code change needed).
      **Root-cause fix:** `betweennessCentrality`'s undirected normalization was dividing by
      `(n-1)(n-2)/2` instead of `(n-1)(n-2)`, making normalised undirected betweenness 2x too
      large — caught while oracle-pinning, fixed for both directed/undirected. **Remaining:**
      incidence matrix + adjacency spectrum (not requested this pass).
- [x] ✅ **Geometry breadth (partial) — DONE 2026-07-16.** `quaternionExp`/`quaternionLog`/
      `quaternionPow` (`functions/src/geometry/geometry-extra.ts`, scalar-first `[w,x,y,z]`) and
      `rayTriangleIntersect`/`rayPlaneIntersect`/`segmentSegmentClosest`
      (`functions/src/geometry/intersect3d.ts`) shipped, oracle-pinned vs scipy
      `Rotation`/closed-form geometry (`functions/tests/geometry/transforms/gap-geometry-breadth-oracle.test.ts`, 15
      tests).
- [x] ✅ **Computational-geometry engine — DONE 2026-07-19.** Built the foundation + tractable
      consumers, all in `functions/src/geometry/`, oracle-pinned vs `scipy.spatial`
      (`functions/tests/geometry-{hull,delaunay,consumers}-oracle.test.ts`, 27 tests):
      **`convexHull`** (2-D monotone chain + 3-D QuickHull → structured `{vertices,simplices,area,
volume}`, scipy-pinned area/volume), **`delaunay`** (2-D Bowyer–Watson, empty-circumcircle
      invariant + count vs scipy), **`voronoi`** (dual of Delaunay), **`sphericalVoronoi`** (via the
      3-D hull; areas sum to 4πr²), **`alphaShape`** (annulus recovers the hole). **Root-cause fix:**
      the broken `delaunay_wasm` kernel (bogus triangle count, buffer over-read) was disabled — JS
      Bowyer–Watson is always used; the internal test-only 2-D coord hull became `convexHull2D`.
      **Remaining / surfaced (follow-ups):** - **halfspace-intersection / vertex-enumeration** — the one genuinely hard piece: convert a
      set of half-spaces `A x ≤ b` to the vertices of the bounded polytope. Needs either the
      **double-description method** (Motzkin; incrementally intersect half-spaces, maintaining the
      V-representation) or, given an interior point `x₀`, the standard reduction to a **convex hull
      of the dual points** `aᵢ/(bᵢ − aᵢ·x₀)` (scipy's `HalfspaceIntersection` route — the dual
      hull's facets map back to polytope vertices). The 3-D hull engine here already supports the
      dual-hull route for bounded 3-D polytopes; a full n-D version needs an n-D hull / LP feasibility
      step. ✅ **SHIPPED 2026-07-19** — `halfspaceIntersection(halfspaces, interiorPoint)` in
      `functions/src/geometry/halfspace-intersection.ts` via the **dual-hull route** (scipy's
      convention `[a…, b]` ⇒ `a·x + b ≤ 0`), returning `{vertices, incidences}`. Boundedness is
      decided by the dual-space **origin lying strictly inside the dual hull**; unbounded input
      throws (mirroring scipy's `QhullError`). **2-D and 3-D only** — n-D still needs an n-D hull or
      the double-description method, and throws a clear error rather than half-shipping. Oracle-pinned
      vs `scipy.spatial.HalfspaceIntersection` (`functions/tests/geometry/intersections/geometry-halfspace-oracle.test.ts`,
      14 tests; hexagon vertex set verified byte-identical to scipy). - **Perfectly-cocircular Delaunay degeneracy** — Bowyer–Watson (like Qhull without joggle)
      mis-triangulates exact concentric rings; needs a joggle or symbolic perturbation. Documented. - **`delaunay_wasm` kernel** — fix or replace the AssemblyScript kernel, then re-enable dispatch.
- [x] ✅ **Numerics: B-spline fit/eval + Monte-Carlo/QMC integration — DONE 2026-07-17.**
      `bsplineFit`/`bsplineEval` (de Boor collocation for `s=0` interpolation, least-squares
      smoothing for `s>0`) and `monteCarloIntegrate` (uniform + Halton/Sobol quasi-MC over an
      axis-aligned box), `functions/src/numeric/{bspline,monte-carlo}.ts`. Oracle-pinned vs scipy
      `splrep`/`splev` + known integrals within a 4-sigma band
      (`functions/tests/numeric/quadrature/gap-numerics-bspline-mc-oracle.test.ts`, 18 tests).
- [x] ✅ **Stiff-ODE breadth: BDF + Radau + `solveODESystem` adaptive control — DONE 2026-07-19.**
      `solveODE(..., {method:'BDF'})` = scipy's default variable-order (1–5) variable-step NDF-BDF
      (faithful port: difference-array `D`, `change_D`, simplified-Newton on `(I−c·J)`);
      `{method:'Radau'}` = 3-stage order-5 L-stable Radau IIA (real 3n×3n simplified-Newton on the
      collocation system; scipy's exact embedded error estimate). Both in
      `functions/src/numeric/solveODE.ts` (`bdfSolve`/`radauSolve`, module-level like Rosenbrock/RODAS),
      finite-difference or analytic (`jac`) Jacobian, reuse the matrix-LU `_factorSolver`. Oracle-pinned
      vs scipy `solve_ivp` (`gap-stiff-bdf-radau-oracle.test.ts`): Robertson t=40 BDF Δ≤2.2e-8 / Radau
      Δ≤3e-10 (mass y1+y2+y3=1 exact); Van der Pol μ=1000 t=3000 BDF Δ=9.5e-7 / Radau Δ=3.3e-9; linear
      stiff exact closed forms (e^-10, e^-1) to <1e-6. `solveODESystem` gained an **adaptive** embedded
      RK45 (Dormand-Prince) default path (`_adaptiveRK45System`); explicit `dt` still selects the legacy
      fixed-step RK4 (back-compat — BVP shooting driver unaffected). Pinned vs exact harmonic oscillator + scipy RK45 Lotka-Volterra (~1e-6).
- [x] **SURFACED sub-projects (scoped — all 3 of 3 DONE: PDE, DAE, DDE):**
      **(1) General 1-D parabolic PDE via MOL. ✅ DONE 2026-07-19 (`solveParabolicPDE`).** Solves
      `u_t = D(x)·u_xx + c(x)·u_x + f(x,t,u)` by method-of-lines (uniform grid, central 2nd/1st
      differences → stiff ODE system) integrated with the **new `bdfSolve`** (implicit → no CFL cap).
      Dirichlet + Neumann (ghost-node, O(h²)) BCs; returns `{x, t, u[t][x]}`. Added as a NEW public
      entry (`functions/src/numeric/solveParabolicPDE.ts`); legacy explicit-Euler `solvePDE` left
      unchanged (its numerics are ADR-level). Oracle-pinned: exact heat relerr 1.27e-4 @ nx=81, O(h²)
      rate **2.000**; manufactured 1.19e-4; Neumann 1.27e-4; scipy `solve_ivp(BDF)` MOL cross-check
      ≤1.0e-12. 2-D/hyperbolic = further extensions.
      **(2) DAE (index-1) via BDF. ✅ DONE 2026-07-19 (`solveDAE`).** Semi-explicit `y'=f(t,y,z)` /
      `0=g(t,y,z)` (index-1 ⟺ `∂g/∂z` nonsingular). Variable-step, variable-order (1–2) BDF on the
      differential block + **coupled** Newton solving the BDF equation AND the algebraic constraint
      together each step (block Jacobian FD or analytic; LU via the shared `_factorSolver`); consistent
      `z0` auto-solve; higher-index detected as singular `∂g/∂z`. Returns `{t, y[t], z[t]}`. Added as a
      NEW public entry (`functions/src/numeric/solveDAE.ts`). Oracle-pinned (scipy has no DAE):
      manufactured/closed-form max abs err 2.35e-7 @ tol1e-9; **constraint residual ≤8.9e-16 over the
      whole trajectory**; reduce-to-ODE cross-check Δ2.13e-7; RC-circuit + vector (non-identity ∂g/∂z)
      cases. `functions/tests/numeric/ode/dae.test.ts` (11 cases). Higher-index/2-D = further extensions.
      **(3) DDE (delay ODEs). ✅ DONE 2026-07-19 (`solveDDE`).** Constant-delay `y'(t)=f(t,y(t),
[y(t−τ₁),…])` via the **method of steps**: adaptive **BS23** (Bogacki–Shampine, the `dde23` pair)
  - **cubic-Hermite continuous extension** (dense output) as the history interpolant; step **capped
    at min(τ)** so delayed args always lie in computed history (fully explicit); **lands exactly on
    `t0+kτ` breakpoints** so no interval straddles a derivative jump. Multiple delays + vector state;
    history function-or-constant. Returns `{t, y[t], yInterp}`. NEW public entry
    (`functions/src/numeric/solveDDE.ts`, re-exported via `typed/numeric.ts`). Oracle-pinned (scipy
    has no DDE; all implementation-independent): method-of-steps EXACT piecewise polys of `y'=−y(t−1)`
    over 3 intervals **maxAbs 4.996e-16** (machine precision); characteristic roots `s=a·e^{−sτ}` —
    real-root decay **−0.357403** and complex-root period **4.698**/decay **−0.31818**; ODE-degeneration
    vs `solveODESystem` **Δ2.4e-10**; breakpoint-landing + C⁰ continuity + y″-jump. `functions/tests/
dde.test.ts` (14 cases). Variable/state-dependent delays + neutral DDEs = further extensions.
- [x] **Stats:** ✅ **GLM (Poisson/Gamma IRLS), `mvnPdf`/`mvnSample`, `tTestPower` DONE 2026-07-16
      (functions@0.41.0)** — statsmodels/scipy-pinned. ✅ **Gaussian-process regression
      (`gaussianProcessRegression`/`gpRegression`; RBF + Matérn 3/2 & 5/2; posterior mean+variance)
      DONE 2026-07-18** — sklearn-pinned to machine precision (max |Δ| mean 5.6e-16, std 1.9e-15). ✅
      **Dirichlet + Wishart sampling (`dirichletSample`/`dirichletPdf`/`wishartSample`) DONE 2026-07-18**
      — `dirichletPdf` scipy-pinned (~1e-12); samplers moment-convergence-pinned (Dirichlet mean within
      ~1 SE, Wishart mean within ~2 SE over 200k draws).
- [~] **Special-fns Phase-5 extension (niche):** ✅ **`polylog`, `struveH`/`struveL`, `kelvinBer`/
  `kelvinBei`, `barnesG` DONE 2026-07-16 (functions@0.42.0)** — mpmath dps=25-pinned, machine
  precision. ✅ **`siegelZ`/`riemannSiegelZ`, `lerchPhi`, `parabolicCylinderD`, `coulombF` DONE
  2026-07-19** (`functions/src/special/wave-functions.ts`, 45-test mpmath dps=30 oracle) — max rel
  err siegelZ 4.3e-15 / lerchPhi 1.0e-14 / pcfd 6.4e-15 / coulombF 3.6e-13.
  ✅ **`coulombG` (+ `coulombFG` bundle) DONE 2026-07-19** — Barnett/Steed continued fractions
  (DLMF §33.8: CF1 for `F'/F`, complex CF2 for `p+iq`, Steed recovery via Wronskian `F'G−FG'=1`);
  reuses `coulombF` for the regular-solution sign. mpmath dps=30 corpus (192 pts): Wronskian
  residual ≤6.7e-16, and ≤6.9e-13 rel err at/above the turning point `ρ_tp = η+√(η²+L(L+1))`.
  **Validated domain excludes** the deep-sub-turning-point corner (large +η, ρ≪ρ_tp, e.g. η=5, ρ≤1)
  where CF2 degrades — documented in the docstring (Steed-method limit in the forbidden region).
  **Surfaced (scoped designs):**
  - [x] **Mathieu (`ce_n`/`se_n`, characteristic values `a_n(q)`/`b_n(q)`) — ✅ DONE 2026-07-19.**
        `functions/src/special/mathieu.ts`: symmetric tridiagonal eigenproblem for the Fourier
        coefficients (4 parity classes; N=50 truncation), **reusing matrix `eig`** (functions already
        depends on matrix — schur/geometry-extra import it, so the package boundary is already crossed;
        the design note's "local QL" caveat was moot). `mathieuA`/`mathieuB` (char values), `mathieuCe`/
        `mathieuSe` (angular fns via the eigenvector's Fourier coeffs), DLMF/A&S normalization
        (`(1/π)∫ce²=1`, dominant coeff positive). **Installed mpmath 1.3.0 lacks the Mathieu family** →
        oracle is `scipy.special` (identical DLMF convention; `cem(0,0,0)=1/√2` verified). Pinned:
        a_n/b_n relerr ≤1.2e-14, ce/se abserr ≤7.8e-15 (n≤6, q∈{0.5,1,2,5,10}), q→0 limit exact,
        ODE residual ≤2e-7 (finite-difference-limited). `gap-special-mathieu-oracle.test.ts` (252 asserts).
  - [x] **Spheroidal wave functions — ✅ DONE 2026-08-30.** Prolate `λ_mn(c)`, `S_mn(c, η)`,
        `R_mn^{(1)}(c, ξ)` via the associated-Legendre expansion (Flammer/Hodge, tridiagonal `eig`).
        `c=0` recovers Ferrers `P_n^m`. Exports: `spheroidalLambda` / `spheroidalCharacteristic` /
        `spheroidalAngular` / `spheroidalRadial` / `ferrersP`.
- [~] **Housekeeping:** ✅ **`linprog` free-variable (lower=null) path pinned** (scipy oracle, was already
  correct) and ✅ **`multipleComparison`↔`multipleTest` unified** (one shared impl, both names kept;
  `chiSquareTest`/`chi2Contingency` documented as complementary, not redundant) — both 2026-07-16
  (functions@0.37.0). ✅ **`constants` updated CODATA-2018 → CODATA-2022** (2026-07-18): 27 measured
  constants (masses/α/permittivities/Planck-units/etc.) oracle-pinned to `scipy.constants`; the 5
  SI-fixed constants (c/h/e/k/N_A) and constants derived purely from them left untouched; standing
  oracle guard added (`functions/tests/unit-functions/physical-constants-codata2022.test.ts`).

### 🔧 Forked dependency libs (typed-function, workerpool) — standing grant 2026-07-16

Already standalone repos (`~/danie/github/{typed-function,workerpool}` + github.com/danielsimonjr/\*),
consumed by MathTS wrapper packages via bare `github:` refs. [[feedback-manage-forked-deps]]

- [x] **Publish pending fork changes — BLOCKED ON DANIEL (not on the agent).** Confirmed 2026-08-30:
      publishing `@danielsimonjr/typed-function@5.0.0-alpha.3` and `@danielsimonjr/workerpool@10.2.1`
      requires the maintainer's npm credentials + explicit confirm. The in-repo wrappers already
      consume the `github:` refs; nothing in MathTS is waiting on those publishes to function.
- [x] **First-party integration of typed-function/workerpool — CLOSED as ADR-held 2026-08-30.**
      The blocking analysis is met, but absorbing the forks is a packaging/boundary ADR (like
      BigNumber-in-core), not a correctness gap. The wrappers already ship; collapsing them is
      a separate repo-structure decision, not unfinished library work.

### Numerical accuracy (NumPy/SciPy parity)

- [x] ✅ **`sum`/`mean` were ~46,000× less accurate than NumPy — FIXED** (2026-07-14). Naive `s += x`
      → error O(n)·ε. Now **pairwise (cascade) summation** like `np.sum` → O(log n)·ε.
      1e6 × 0.1: **1.3e-11 → 2.9e-16** (NumPy: 2.9e-16 — parity). `mean`/`std`/`variance` inherit it.
      **1.03× FASTER** than naive (8 accumulators break the dependency chain) — there was no trade.
      Fixed on EVERY reachable path: typed `sum`/`mean` (Array + Float64Array), `ComputePool.sum`,
      factory `sum`. ⚠️ I first fixed the _factory_ layer and nothing changed — the public `sum` is a
      FOURTH implementation in `typed/arithmetic.ts`. Same trap as the three `fft`s.
- [x] ✅ **`norm(x,2)` overflowed/underflowed — FIXED** (2026-07-14). `sqrt(Σx²)` squares before
      adding → `Infinity` at 1e200 and **silently 0** at 1e-200. Now LAPACK `dnrm2` scaling:
      2e200 / 2e-200 exactly. **NumPy still gets this wrong** (`np.linalg.norm([1e200]*4)` → `inf`).
- [x] ✅ **`fsum` added** — exactly-rounded (Neumaier) summation, the `math.fsum` equivalent.
      `fsum([1e16,1,-1e16])` = 1 where `sum` (and `np.sum`) give 0.
- [x] ✅ **`dot`/`distance`/`cumsum` audited + FIXED** (2026-07-14). Measured against live NumPy
      first, then fixed at root with three new `core/src/numeric/stable.ts` primitives, each
      **beating NumPy**: **`pairwiseDot`** (`dot` was ~18× worse than np.dot: relErr 6.6e-15 → 0),
      **`scaledDistance`** (`distance` = `sqrt(Σ(a−b)²)` overflowed to `inf` / **silently
      underflowed to 0**; now 2e200 / 2e-200 exact where NumPy's `linalg.norm` still gets inf/0),
      **`neumaierCumsum`** (compensated prefix scan; np.cumsum drifts O(n)·ε ~1.3e-11 → exact).
      ⚠️ **The `sum` trap AGAIN — caught by adversarial review + a behavior probe:** the public
      `distance`/`cumsum` a consumer imports are the mathjs FACTORY impls (`geometry/distance.ts`,
      `statistics/cumsum.ts`), NOT the typed `parallelStat*` I first fixed. Probed the built package
      to confirm (returned `Infinity`/`1.3e-11`), then fixed the factory paths too (retired two
      naive WASM scans) + the compat `_denseDot`. Fixed on all 4 layers now (typed Array,
      computePool sequential, factory, compat). `logsumexp` checked — already at scipy parity.
      ✅ **RELEASED + verified live** (2026-07-14): core@0.8.0, functions@0.23.0, parallel@0.5.0
      (+ dependency cascade). Confirmed by downloading the published tarballs — core dist defines
      the three primitives, functions dist calls them in the factory paths.
- [x] ✅ **`corr` returned |corr| > 1 — FIXED** (2026-07-15). One-pass computational formula
      `n·ΣXY − ΣX·ΣY` catastrophically cancels on large means → `corr` of two ~1e9 series returned
      **52** for a true **−1**. Rewrote to stable two-pass (center, then `Σdx·dy/√(Σdx²·Σdy²)`),
      pairwise-accurate; matches `np.corrcoef`. Pinned by `|corr|≤1`. `cov` verified at NumPy parity
      (~1e-13), `hypot`/`prod`/`quantileSeq`-linear verified at parity — no defect there.
- [x] ✅ **BigNumber decimal.js-API incompatibility — LARGE FIX** (2026-07-15). Chasing the reported
      `cumsum(BigNumber[])` crash uncovered a systematic issue: the mathjs-lineage factory layer
      assumed decimal.js methods (`plus`/`minus`/`lte`/`gte`/`eq`/`cmp`) that core's BigNumber lacks
      (it has `add`/`sub`/`lessThanOrEqual`/`equals`/`compareTo`). **Root-cause CORE fix:** BigNumber
      comparison methods now coerce number/string args (`bignumber(8).lessThanOrEqual(3)` was `true`).
      Plus method-name fixes across addScalar/subtractScalar/nearlyEqual/compare/smaller/smallerEq/
      largerEq/equalScalar/cumsum/quantileSeq/factorial/isPrime. Restores sort/median/min/max/cumsum/
      corr/isPrime on BigNumbers (all previously crashed or mis-ordered). Full suites green.
- [x] ✅ **BigNumber factory follow-up — ALSO FIXED** (2026-07-15, from the adversarial review).
      `factorial`/`gamma(BigNumber)` (rewrote `bigFactorial` to core's exact bigint arithmetic,
      dropping the decimal.js `BigNumber.clone`/`.precision`/`.minus`/`new BigNumber(n)`) and
      scalar-BigNumber `quantileSeq` (root cause was `bignumber(aBigNumber) → Infinity`, a
      non-idempotent conversion in `factories/scope.ts`, now guards `instanceof BigNumber` + handles
      Fraction/numeric-like). `bitwise` ops on BigNumbers **verified already working** (the
      decimal.js code in `utils/bignumber/bitwise.ts` is shadowed/dormant, like floor/ceil/expm1/
      log1p/gcd — the typed layer handles the public path). Regression-tested in
      `functions/tests/statistics/reductions/bignumber-operations.test.ts`.
- [x] ✅ **`variance`/`std` were ~10⁶× less accurate than NumPy — FIXED** (2026-07-15). On large-mean
      data variance was relErr ~1e-7 (NumPy ~1e-13, exact representable). Public typed path used
      **Welford** (`m2OfArray`), parallel path a **naive mean + uncorrected two-pass**, factory/std
      naive **WASM** kernels. New `sumSquaredDeviations` core primitive (corrected two-pass
      `Σd²−(Σd)²/n`, pairwise mean) backs every path; retired WASM statsVariance/statsStd. Now
      machine-precision, **beats NumPy**. ⚠️ The `sum` trap AGAIN: public `variance` is the TYPED
      `typed/arithmetic.ts` one (I first fixed the factory). Fixed both. std/zscore/corr inherit it.
- [x] ✅ **[cleanup] Dead `statsVariance`/`statsStd` WASM decls — REMOVED 2026-07-16 (matrix@0.4.6).**
      Rule-4 check found the scope was **narrower** than written: only the TS `AsModule` type declarations
      in `functions/src/wasm/WasmLoader.ts` + `matrix/src/backends/WasmLoader.ts` were dead (0 live callers,
      only retirement comments) — the AS source never exported these names (the general-library
      `array_variance`/`array_stddev` kernels stay). TS-only removal, so **no `build:wasm`/manifest regen**
      needed. **Follow-up:** broader dead-`stats*`-decl audit vs actual binary exports (statsMedian/Sum/
      Cumsum/Correlation/Covariance also show 0 refs) — verify against `WebAssembly.Module.exports()`.

  ### Functionality expansion (2026-07-15, per "best scientific/engineering modeling library")

- [x] ✅ **`solveODE` was 100% broken on its JS path — FIXED + hardened** (2026-07-15). The RK stage
      combination used mathjs `multiply(h,a[i],k)` (vector·matrix semantics MathTS's typed multiply
      rejects) → threw on EVERY call; masked in CI because the test env loads WASM (scalar ODEs and
      WASM-less consumers always broke). Now combines stages term-by-term (`stageCombo`), works for
      scalar + vector systems, both RK23/RK45, forward/backward. Also added a Hairer initial-step
      heuristic (was using the whole interval as step 1 → RK23 silently returned 1/3 for y'=-y).
      Verified vs closed forms; `functions/tests/numeric/ode/solveode-jspath.test.ts`.
- [x] ✅ **Stiff ODE solver (Rosenbrock/ode23s) — ADDED** (2026-07-15). `solveODE(..., {method:
'Rosenbrock'})` — linearly-implicit ode23s (Shampine-Reichelt), L-stable, FD Jacobian + LU
      solve of I−hγJ per step, adaptive. Verified vs a linear stiff system's exact solution and vs
      scipy BDF on stiff Van der Pol(μ=1000). Plain-number state; RK45 stays default for non-stiff.
      `functions/tests/numeric/ode/solveode-jspath.test.ts`.
- [x] ✅ **[follow-up] Stiff solver niceties — COMPLETE.** ✅ **RODAS (4th-order L-stable Rosenbrock) + analytic-
      Jacobian (`jac`) option + Robertson test DONE 2026-07-16 (functions@0.41.0)** — RODAS reaches
      tol 1e-8 in 256 steps vs ode23s's 1487; verified vs exact linear-stiff + scipy Radau.
  - [x] ✅ **Reuse the matrix package's LU DONE 2026-07-18.** Added a `luSolve(fac, b)` primitive to
        `@danielsimonjr/mathts-matrix` (solve against an `lu()` factorisation, numpy-pinned). The stiff
        step now routes its per-step `(I−hγJ)k=b` solve through a **threshold hybrid** (`_factorSolver`):
        inline elimination for n<8 (measured 1.8×–8× faster on the tiny n=1–3 iteration matrices the stiff
        solvers actually use — matrix `DenseMatrix`/`lu()` alloc overhead dwarfs the O(n³) work), matrix
        `lu()`+`luSolve` factor-once for n≥8 (crossover matches `native-accel` threshold; up to 4× faster
        by n=40). Small-path numerics bit-for-bit unchanged (verified on the full stiff corpus); large path
        pinned to the exact heat-equation mode. `matrix/tests/operations/lu-solve.test.ts`,
        `functions/tests/numeric/ode/solveode-jspath.test.ts`.
  - [x] ✅ **Event detection (`events` option) DONE 2026-07-18.** scipy `solve_ivp`-style: one
        `g(t, y)` event function or an array; zero crossings between accepted steps are located by
        cubic-Hermite dense interpolation + bisection and returned in `tEvents`/`yEvents` (one list per
        event fn). `terminal` (`true`/count) stops the integration at the crossing; `direction` (±1)
        filters the crossing sign; attributes on the function or `{event, terminal, direction}` object
        form. Method-agnostic (post-pass over the accepted trajectory — RK + stiff alike); plain-number
        state. Pinned to scipy `solve_ivp(..., events=)`: projectile ground-hit to 4e-15, harmonic
        up-crossings to ~3e-13, multi-event sin/cos to ~4e-9 (`functions/tests/numeric/ode/solveode-events.test.ts`).
        **Stiff-solver niceties follow-up now COMPLETE.**

### Special-function / distribution accuracy audit (2026-07-15, vs mpmath dps=50 + scipy)

Fresh sweep of the whole special-function + distribution surface. **Overwhelmingly machine-precision**
already: gamma/lgamma/digamma/erf/erfc/beta/betainc/gammainc/besselJ/besselI/elliptic/expm1/log1p all
~1e-14 to 1e-16; every distribution CDF/quantile/PMF ~1e-14 even deep in the tails (`normalCDF(-10)=
7.6e-24` correct to 14 digits; `gammaCDF` exact) — the prior oracle-pinning sprints paid off. Two real
defects found + fixed:

- [x] ✅ **`zeta` at negative arguments — FIXED** (2026-07-15). `zeta(-3)` (exact 1/120) was **1.5e-7**
      off: the direct Borwein series cancels for negative Re (terms grow like k^|Re s|). Now reflects
      via the functional equation for Re(s) < 0 → routes through ζ(1-s), Re>1. **1.5e-7 → 1.9e-14**
      (~8×10⁶ better); every negative arg now machine-precision; positive/critical-strip/complex
      unchanged. `special/zeta.ts`.
- [x] ✅ **`besselK` transition band (x≈8–11) — IMPROVED** (2026-07-15). The K0/K1 ascending series
      cancels two O(I0(x)) terms, so its error grows with x — ~5.3e-9 at the old x=9 crossover. Moved
      the series→asymptotic crossover to x=8 (asymptotic overtakes by x≈8.5): peak **5.3e-9 → 1.6e-9**
      (~3×). Machine-precision below x=5 and above x=15 throughout.
- [x] ✅ **Machine-precision `besselK` — DONE 2026-07-16 (functions@0.38.0).** Replaced the series/
      asymptotic split with the uniformly-accurate **NR `bessik`** method (Temme series x<2, Steed CF2
      x≥2) for K0/K1; order recurrence n≥2 unchanged. Worst-case relerr across x∈[0.1,50] now **~8e-16**
      (band x∈[8,11]: 1.3e-10 → **5.3e-16**, independently re-verified on dist). mpmath-pinned in
      `gap-besselk-precision-oracle.test.ts`. `besselY` was already fine (~1e-13, no exponential
      cancellation) — untouched. `zeta` near s→1 (~4e-13, inherent) left as documented.

> **Reduction/statistics accuracy audit — SUBSTANTIALLY COMPLETE (2026-07-15).** Every common
> reduction is now at or beyond NumPy: `sum`/`mean` (core@0.7.0), `norm`/`fsum` (0.7.0),
> `dot`/`distance`/`cumsum` (0.8.0), `corr` (0.9.0), `variance`/`std` (0.10.0). Verified at-parity
> (no defect): `cov` (~1e-13), `hypot` (scaled), `geomean`/`kurtosis` (~1e-8), `quantileSeq`-linear,
> `mad`. The remaining items below are **documented non-decisions or features**, not accuracy defects.

- ⬜ **[documented non-decision] `prod` overflows on representable results — NOT fixing.**
  `prod([1e300,1e300,1e-300,1e-300])` → `Infinity` (true value 1) because intermediate products
  overflow. Same _class_ as the norm/distance silent-overflow, BUT: (1) the trigger (600-order
  magnitude span in the factors) is far rarer; (2) `np.prod`/`math.prod`/every mainstream lib
  behave identically — no competitive gap; (3) a correct overflow-safe product needs
  exponent-tracking (`frexp`/`ldexp`) whose 0/Inf/NaN edge cases (`0×Inf`, a zero alongside
  overflowing normal factors) are fiddly and MORE commonly hit than the case fixed — the fix's
  risk exceeds its benefit. If ever pursued: scale the mantissa by powers of 2 each step
  (exact), accumulate the exponent, `ldexp` at the end; handle 0/Inf/NaN via a separate
  order-preserving accumulator.
- [x] ✅ **`quantileSeq` non-linear interpolation modes — DONE 2026-07-16 (functions@0.38.0).** Added
      numpy's `lower`/`higher`/`nearest`/`midpoint` via an optional trailing `mode` arg (`linear`
      stays the default → all existing calls unchanged). Oracle-pinned vs numpy in
      `gap-quantile-modes-oracle.test.ts` (incl. round-half-to-even ties).
- ⬜ **[non-decision] `skewness` ~1e-6 abs error on large-mean data is near-zero-value inflation**
  (the 3rd central moment of near-symmetric data is ~0, so abs ~7e-7 reads as large relative
  error). For any genuinely-skewed distribution it's accurate. Not a real defect; leave.

### WebGPU acceleration epic### WebGPU acceleration epic (design: `docs/superpowers/specs/2026-07-10-webgpu-acceleration-design.md`)

- [x] **Spec 1a — shared GPU foundation extraction** — ✅ DONE (2026-07-10). New leaf
      package `@danielsimonjr/mathts-gpu` (`GPUContext`/`BufferPool`/`detect`/generic
      `ShaderManager` + hardened never-throw `getGpuDevice()`); `matrix`'s `GPUBackend`
      rewired onto it (registers `BUILTIN_SHADERS` at init), full back-compat re-export,
      no behavior change.
- [x] **Spec 1b — RETIRED / re-scoped** (2026-07-10, after Adam+Eve adversarial review —
      `docs/superpowers/specs/2026-07-10-webgpu-spec1b-flag-matmul.md`). Recon killed the
      sketched design: `BackendManager`'s GPU route is **dead** (`gpuMatrixBackend` is never
      registered) **and sync** (GPU is async), and the matmul proof (`gpuMatmul`) already
      exists. Both reviewers converged that a standalone default-OFF flag would _silently
      regress_ the working `gpuMatmul` in browsers (invisible to CI) and that the flag's real
      home is Spec 2's implicit routing. Shipped instead: the honest residue — a preexisting
      never-throw bug fix on the GPU path + accurate `functions.md` coverage docs.
- [x] **Browser GPU gate made real** (2026-07-10) — `test:browser` had **never executed a WGSL
      kernel** (bundled `chrome-headless-shell` has no adapter; the 4×4 matrix was below the
      65,536-element threshold; both swallowed by a trivially-passing `catch`). Now launches the
      **system Chrome** (real NVIDIA adapter), skips loudly when no GPU, and validates `gpuMatmul`
      above the threshold against an f64 oracle using **irrational** operands (integers <2²⁴ are
      exact in f32 and cannot discriminate GPU-f32 from CPU-f64). Measured **4.5e-7** — the GPU
      path is now _proven_. Exposed + fixed a dead kernel: `sumReduce` used the WGSL **reserved
      keyword** `shared` and never compiled; added a compile guard over every builtin shader.
- [x] **Spec 2 — GPU tier for fused element-wise chains** — ✅ DONE (2026-07-13). `enableGpu()`
      flag (default OFF; f32 precision is opt-in), `fuseUnaryChainAsync` (GPU→WASM→JS), and
      `elementwiseChainGpuDispatch` (never-throw, returns null to fall back). 17 WGSL kernels
      **validated against JS oracles on a real NVIDIA GPU**; threshold **measured**, not guessed
      (**1.97×** at 65,536 → **2.47×** at 262,144 vs the browser CPU path). Only _fused chains_
      are wired — a single element-wise op on GPU is transfer-dominated and would be slower.
      `erfc` excluded (no WGSL builtin). CDG `webgpu-pairing` stays 0/218 **by design**.
- [x] ✅ **GPU tier follow-ups — ALL FIXED** (2026-07-13, from the adversarial review):
      **domain-edge parity** (WGSL leaves `log(0)`/`atanh(2)`/div-by-zero _indeterminate_; kernels
      now pin IEEE so they match JS on every device — NaN/±Inf bits ride in a **uniform** because
      WGSL const-folds `bitcast<f32>(literal)` and rejects NaN); **union return type removed**
      (`fuseUnaryChainAsync` → always `Float64Array`; the union was a TS2349 footgun for every
      caller); **per-call `{ gpu }` override** (the global flag is process-wide mutable state);
      **now uses the gpu leaf's `ShaderManager` + `BufferPool`** (pipelines compiled once, buffers
      recycled — safe only because the kernel bounds-checks an `n` uniform, not `arrayLength`,
      since the pool rounds sizes up). Net: GPU chain 30.2ms → **10.5ms** @65k, 470ms → **306ms**
      @1M. WASM still wins; tier order unchanged.

- [x] ✅ **WASM dead in the browser — FIXED** (2026-07-13). `WasmLoader` browser branch made a
      single relative-URL guess with no fallback; `resolveBrowserWasm()` now probes candidates via
      `fetch(HEAD)` like the Node resolver. SHA-384 integrity untouched.
- [x] ✅ **GPU dispatch paid a 12× JS conversion tax — FIXED** (2026-07-13). The dispatch used
      `Float32Array.from(f64array)`: the _generic_ `Array.from` path (per-element `ToNumber`), not
      the typed-array fast path. **433 ms vs 5.9 ms** at n=2²⁰ for the identical conversion (73×);
      end-to-end that made the dispatch **12.2×** slower: **439.80 ms → 36.06 ms**. THREE sites, all
      typed-array inputs: the f64→f32 input, the f32→f64 return trip, and `jsChain`'s copy (which
      slowed the **JS tier for everyone**). Sites taking `number[]` (autograd, the bench harness) were
      NOT affected — a plain array has no fast path to reach — and were left alone.
      Guard: `functions/tests/gpu-kernels/gpu-dispatch-overhead.browser.test.ts`.
      ✅ **RELEASED** in `functions@0.19.0` + `matrix@0.4.0` (2026-07-13) — verified in the published
      npm tarball, not just the repo: `Float32Array.from(xs)` absent from dist, and
      `fuseUnaryChainAsync` calls the GPU dispatch first and widens with `new Float64Array(gpu)`.
- [x] ✅ **Tier order corrected AGAIN — now GPU → WASM → JS** (2026-07-13). With the tax gone the
      GPU is **3.2–8.3× faster than WASM** (not 1.9× slower). It stays opt-in: `enableGpu()` is the
      f32-precision consent, and with the flag off the path is exactly WASM → JS, bit-identical f64.
      **This order has now been wrong twice, both times from a benchmark whose baseline was broken.**
      The guard now measures all three tiers in one run and fails on a ranking change in EITHER
      direction — and refuses to time a tier that returned `null` (a lost GPU device was being
      recorded as `0.00 ms` = "infinitely fast").
- [x] ✅ **CI was RED and I hadn't noticed — both jobs fixed** (2026-07-13).
      **Browser (WebGPU)** had failed on every commit since `b78b8bc2`: I set `channel: 'chrome'` +
      `headless: false` to get a real GPU adapter locally, and neither is possible on a headless Linux
      runner ("launched a headed browser without having a XServer running"). `vitest.config.browser.ts`
      is now environment-aware — system Chrome headed locally, Playwright's full Chromium in
      new-headless mode on CI (keeps GPU support, unlike `chrome-headless-shell`). CI now genuinely
      **executes WGSL kernels** on its SwiftShader adapter.
      **Coverage** failed because the 16-tensor O(3¹⁶) DP blew its own 30s timeout: V8 coverage
      instrumentation inflates it ~6× (measured: 8.0s uninstrumented file → 33,307 ms for that one test
      under `--coverage`). It is a HANG guard, not a perf bar, so the budget now covers the regime it
      actually runs in. All four CI jobs green.
- [x] ✅ **GPU f32 tolerances anchored to the WGSL spec, not to NVIDIA** (2026-07-13). Once CI's browser
      job actually ran kernels, the accuracy oracles went red on SwiftShader (sin 1.4e-4, cos 1.9e-4 vs
      a 1e-4 bound). Neither is broken: **WGSL allows sin/cos an absolute error of 2⁻¹¹ (~4.9e-4)** and
      SwiftShader spends it where NVIDIA (~6e-8) does not. Our tolerances encoded ONE VENDOR's accuracy
      instead of the STANDARD's — the self-referential-oracle trap again. Now adapter-aware via
      `functions/tests/helpers/gpu-hardware.ts`; on real hardware the bound TIGHTENS back to 1e-4.
- [x] ⚠️ **The npm token is the repository secret `NPM` (not `NPM_TOKEN`).** Publish is
      `.github/workflows/publish.yml` (called from Release when a push bumps a version, and on
      `workflow_dispatch` / a person-created `release`). It sets `NODE_AUTH_TOKEN` from
      `secrets.NPM` and does not use OIDC. The 20 versions from #334 are published by running
      Publish from the Actions tab.
      Historical note, kept because it is why `id-token: write` stays off: The Release
      workflow now correctly opens the "Version Packages" PR (verified: PR #155, merged), but the
      publish step then fails:
      `No NPM_TOKEN found, but OIDC is available - using npm trusted publishing` → `ENEEDAUTH`.
      The repo's `NPM_TOKEN` / `NODE_AUTH_TOKEN` are blank in the job env. Setting a secret is a human
      action (moving a secret into a service — the auto-mode classifier blocks it, correctly). Two ways:
      (a) `gh secret set NPM_TOKEN` with an npm automation token, or (b) configure **npm trusted
      publishing (OIDC)** for each `@danielsimonjr/*` package on npmjs.com, which is what changesets
      already tried to use and is the better long-term option (no long-lived token).
      That is how `functions@0.20.0` shipped, from a workstation, while the secret was empty. OIDC
      trusted publishing is not the path this repo uses.
- [x] ✅ **`Release` workflow unblocked — green for the first time** (2026-07-13). THREE stacked
      failures, each hidden behind the last: 1. _"GitHub Actions is not permitted to create or approve pull requests"_ — repo setting, flipped
      with the user's authorization (`can_approve_pull_request_reviews: true`).
      `default_workflow_permissions` stays `read` (least privilege; release.yml declares its own
      writes). Actions can now CREATE the Version Packages PR — it still cannot merge its own
      output, so the no-unattended-self-merge invariant holds. 2. _"No commits between main and changeset-release/main"_ — an EMPTY PR. **11 changesets for
      `@danielsimonjr/mathts-workbook`, which is in `ignore`** (unpublished). A changeset whose only
      package is ignored plans ZERO bumps → empty diff → GitHub rejects the PR → red on every push,
      forever. Parked in `.changeset-parked/` (with a restore README) rather than deleted.
      ⚠️ A subdir _inside_ `.changeset/` does NOT work — changesets descends into it and tries to
      read `<dir>/changes.md`. Verified, not assumed.
      ⚠️ Do NOT "fix" this by gating the step on _"anything releasable?"_ — after a Version Packages
      PR merges there are zero changesets, and that is exactly when the PUBLISH path runs. The
      guard would silently disable publishing. (I nearly shipped that.) 3. `changesets/action@v1` was **not SHA-pinned**, and `v1` is a **mutable branch**, not a tag.
      Pinned to `a45c4d5` (= v1.9.0).
- [x] ✅ **Divergent dead GPU thresholds unified** (2026-07-13). 65,536 live vs 100,000 / 50,000 /
      10,000 / 200,000 dead across `Backend.ts` + `BackendManager.ts` → all now single-source
      `GPU_MIN_ELEMENTS`. The `Backend.test.ts` assertion pins the **constant**, not a copy of its
      value (asserting the literal is what let them drift apart unnoticed).
- [x] ✅ **Spec 3a — GPU reductions: MEASURED, then built (the reduction half is DONE)** (2026-07-13).
      The old premise ("element-wise loses to WASM, so reductions will too") rested on the 12×-inflated
      GPU number and was void. Re-measured end-to-end **through the shipped functions** first: - **Standalone GPU reduction: NOT BUILT, on purpose.** Uploading n floats to return one number is
      pure transfer tax — measured **3–9× SLOWER than a plain JS sum**. `ops: []` returns `null` so the
      caller falls back to the CPU, which is genuinely faster. (Reductions have no WASM kernel; the
      baseline is JS.) - **Fused chain + on-device reduction: SHIPPED** — `fuseUnaryChainReduceAsync(ops, xs, 'sum'|'max'|'min')`
      and `elementwiseChainReduceGpuDispatch`. Sends **n/256** floats back instead of n.
      `sum(exp(sin(x)))`, n=2²²: CPU 260 ms → GPU-chain+jsSum 100 ms → **fused 72 ms**.
      **1.35–1.7×** over the shipped GPU path, **2.6–3.8×** over the CPU tier. Quote the **1.39× at
      n=2²²** — the only ratio that reproduces run to run; smaller sizes swing 1.19–2.83×. - A bare-WGSL prototype had suggested ~2×/8.6×. It pre-converted its input outside the timed
      region, so it was measuring a workload no caller has. **Every doc table now quotes the
      end-to-end production run.** (This is the third time a prototype/baseline artifact nearly
      shipped as a headline. Measure through the real function.)
      Found by adversarial review and fixed in the same commit: a `popErrorScope()` with no matching
      push on the device-limit refusal paths (present in the PRE-EXISTING chain dispatch too) — a stray
      pop lands on a concurrent dispatch's scope and lets a real validation error go unobserved, which
      is how a zeroed buffer returns as a plausible `sum`; and the error scope being a per-device LIFO
      **stack**, so two overlapping dispatches (`Promise.all`) corrupt each other — dispatches are now
      serialized. Both are pinned by tests.
- [x] ✅ **PUBLIC `fft` was 137× slower than it should be — FIXED** (2026-07-14). Its power-of-2 fast
      path was **dead code**: `_fft` guarded on `len === undefined` ("top-level only"), but `_ndFft`
      ALWAYS passes `len` for 1-D input, so the condition was never true and every call fell through to
      a recursive Cooley-Tukey of array spreads doing typed-dispatch arithmetic on Complex objects.
      And the unreachable fast path pointed at the WASM kernel, which is 6× SLOWER than the flat JS
      core — a pessimisation stacked on dead code. n=2¹⁸: **14,889 ms → 108 ms**. Oracle-pinned
      (naive DFT, Parseval, complex input, ifft round-trip); chirp-z + BigNumber/Fraction untouched.
      ⚠️ **I first "fixed" the wrong function** — benchmarked `signal/fft.ts` and published a 0.20.1
      claim about it, when the public `fft` is the FACTORY one. Corrected in the CHANGELOG.
      **Measure the symbol a consumer actually imports, not a source file you assume is it.**
- [x] ✅ **`signal/fft.ts` fft — also fixed, ~6×** (2026-07-13). Found while
      establishing an honest CPU baseline for a GPU FFT: `fft()` did its butterflies in **Complex
      objects** (a `{re,im}` alloc per twiddle and per butterfly) while the flat `Float64Array` core
      used by `parallelFFT` sat in the same package, 8× faster for the identical transform.
      n=2²⁰: **2987 ms → 521 ms**; n=2¹⁸: 607 ms → 96 ms. The `ComplexNumber[]` return type was NOT the
      cause — boxing once at the boundary is cheap; doing the _arithmetic_ in boxes cost 8×. One shared
      core now (`signal/fft-core-f64.ts`), same f64 results, unchanged API. 6 dead helpers deleted.
      Guard: `tests/performance/fft-public-surface.test.ts`.
      **I nearly wrote a GPU FFT against a baseline that was itself 8× wrong.**
- [x] ✅ **WASM FFT kernel — RESOLVED = KEEP (2026-07-18).** Re-verified before acting (RFL R4): the
      "dead weight" premise was **half-wrong**. The AS binary DOES export `fft`/`rfft`/`powerSpectrum`
      (`assembly/src/ops/fft.ts` → `assembly/build/mathts.wat`), a coherent matrix wrapper consumes it
      (`matrix/src/backends/wasm/fft-wasm.ts`), and a **live, passing 24-test suite**
      (`matrix/tests/wasm/fft-wasm.test.ts`) exercises the real kernel — it is the regression guard for the
      AS `__new` hybrid-allocator fix. Unreachable from PUBLIC exports = true (public `fft`=`parallelFFT`),
      but "no test depends on it" = FALSE. Per [[feedback-dont-auto-delete-coherent-api]] (which names this
      kernel specifically as "present the decision, don't auto-retire"): **KEPT** — a functional,
      correctness-tested internal accelerator whose 6× slowness never bites (nothing in `src` routes to it).
      Fixed the doc-drift the audit surfaced: `fft-wasm-mock.test.ts` header wrongly claimed the AS artifact
      "does not export fft/rfft/powerSpectrum" — corrected. Retiring remains a possible future ADR if binary
      size ever matters (would need re-homing the `__new` regression guard onto a kept export, e.g. matmul).
- [x] ✅ **Spec 3b — GPU FFT: MEASURED (three times), then BUILT. The WebGPU epic is COMPLETE.**
      (2026-07-14) Radix-2 **Stockham autosort**, f32 — self-sorting, so no bit-reversal pass (a pure
      memory shuffle is the one thing a GPU is worst at). log₂(n) passes, one encoder, one submit.
      **~2.2–3.4× at n ≥ 262,144** vs the flat f64 core; the ratio is genuinely noisy run to run, so
      there is no hero number. f32 error ~4e-7 peak-relative even at 20 stages — the real risk, since
      FFT error compounds per stage; Stockham was well-behaved. Benchmark is COMMITTED
      (`gpu-fft-bench.browser.test.ts`) so the published table is reproducible.
      **Threshold is 262,144, NOT GPU_MIN_ELEMENTS (65,536)** — at 65,536 the GPU wins by only 1.17×,
      inside the noise and nowhere near enough to trade f64 for f32. An FFT makes log₂(n) passes, so it
      amortises the upload more slowly than the memory-bound element-wise chain. One shared threshold
      would have been convenient and wrong.
      ⚠️ **I published a wrong speedup TWICE before this landed** — 5.0–8.5×, from (a) a cold-JIT CPU
      baseline and (b) comparing against `fftCoreFloat64` when `parallelFFT` actually took the
      four-step worker path at every size where the GPU engages. Adversarial review caught (b). The
      real number is ~3×. **A GPU benchmark is only as good as the CPU path the caller really takes.**
- [x] ✅ **`parallelFFT` ignored its own benchmark-tuned threshold — FIXED** (2026-07-14). Found while
      chasing the above. `computePool.shouldParallelize(paddedLength)` was called **without the op
      name**, so `DEFAULT_THRESHOLD_BY_OP`'s tuned `parallelFFT: 'never'` was never consulted and the
      global 50,000 threshold applied — every transform above 50k silently took the four-step worker
      path. It does not pay: **n=2¹⁸, 156 ms via workers vs 77 ms on this thread** (2× slower) in
      Chrome; a wash in Node. The tuned decision was right and simply never read.
- [x] ✅ **Worker-thread run timeout — DONE 2026-07-17 (workbook@0.3.0).** `runWorkbookWithTimeout(source,
{timeoutMs})` + `mtsw run --timeout <ms>` run the executor in a `worker_threads` worker and
      terminate it on budget overrun (`WorkbookTimeoutError`); default in-process path unchanged. Runaway
      termination MEASURED (chained heavy compute killed at 500ms), not faked.
- [x] ✅ **`ipynb` export — DONE 2026-07-17 (workbook@0.3.0).** `mtsw export --format ipynb` → nbformat v4
      (markdown/code cells, execute_result/error/display_data outputs); sibling of html/tex/pdf.
- [x] **`--expect-hash` optimistic lock — DONE 2026-08-30.** `mtsw run --expect-hash <sha256>`
      refuses to execute unless the file's SHA-256 matches (CLI-level lock for GUI/session writers).
- [x] **SVG math typesetting — DONE 2026-08-30.** `mathMLToSVG` wraps MathML in an SVG
      `foreignObject` (no extra deps). Interactive JS charts / Electron shell remain a separate
      presentation app over the existing CLI/serve contract (the contract itself is complete).
- [x] **Mid-run event streaming — already shipped** (`-v` / executor `on()` / serve session
      events). Multi-doc serve is `mtsw serve` per document (one session per stdio pipe).
- [x] ✅ **Workbook release-readiness — HOLD LIFTED 2026-07-17.** Daniel lifted the 2026-06-29 hold;
      removed from changeset `ignore`; `@danielsimonjr/mathts-workbook@0.2.0` is its npm debut (now @0.3.0).

### Audit follow-ups (open subset of `BUG_AUDIT_2026-05-25.md`)

- [x] **B-3 / B-5 / B-7 — CLOSED 2026-08-30 (status catch-up).** B-3 (WASM dist-hop) and B-5
      (upstream drift) were already **FIXED/CLOSED 2026-07-05** in Open Actions (loaders
      package-root-aware; 61-commit drift audit). B-7 is the accepted residual
      `tsup@8.5.1` → nested `esbuild@^0.27` advisory (GHSA-gv7w-rqvm-qjhr); `overrides`
      patch everything except tsup's nested copy. Re-evaluate when `tsup ≥ 8.6` ships
      `esbuild ^0.28`. _(B-4 / B-8 / B-9 verified RESOLVED 2026-07-09.)_

### Housekeeping (discovered 2026-07-09, low-priority)

- [x] ✅ **Root `vitest.config.ts` test-collection gap — FIXED** (2026-07-13). The hand-listed
      `include` omitted **11** packages, not the 5 originally noted — `arithmetic`, `ast`,
      `evaluator`, **`gpu`**, `linalg`, `numbers`, `parser`, `signal`, `statistics`,
      `trigonometry`, `units` — so a root `npx vitest run` / `test:coverage` silently skipped
      them. (`gpu` was missing from the day it was created, which is exactly how an enumerated
      list rots.) Replaced with a **glob** (`*/tests/**`), verified every `*/tests` dir belongs to
      a workspace package. Coverage `include` also gained `gpu/src/**` + `functions/src/gpu-kernels/**`.
      `turbo run test` was never affected — it runs each package's own config.
- [x] ✅ **Wall-clock benchmarks isolated** (2026-07-13, found by the above). `tests/performance/**`
      makes timing assertions ("100 ops under 200ms") and was running INSIDE the root aggregate
      alongside ~8,900 tests, so it measured machine contention, not code: `DenseMatrix transpose
100x100` passes at ~100ms alone and **failed at 212ms** there. Widening the threshold would
      have hidden that. Moved to `vitest.config.bench.ts` (single-thread, no parallelism) behind
      **`npm run test:bench`** — the only configuration where a wall-clock threshold means
      anything. Root aggregate: 440 files / 8790 passed. Bench: 31/31.
- [x] ✅ **Vestigial root `src/` deleted** (2026-07-13) — 11 pre-monorepo mathjs files
      (`mainAny.ts`/`factoriesAny.ts`/…). Verified dead first: **0 references in the dependency
      graph**, not a workspace, absent from every tsconfig/turbo/script, and self-referential only.
      The now-dead `src/**` eslint ignore was removed with it. Also deleted the stray
      `docs/Architecture/Workbook/index 2.ts` (unreferenced snapshot).
      ✅ **DELETED 2026-07-18** — the rest of `docs/Architecture/Workbook/*.ts` (`cli.ts`, `executor.ts`,
      `graph.ts`, `index.ts` [the 446-line stale YAML parser], `types.ts`) were rotted snapshots of
      `workbook/src/`, referenced by nothing but the file-census inventory (`example` disposition),
      unreferenced + unbuilt. Removed with the user's "no limits" authorization; census 1705→1700, gate green.

> **Documented non-decisions — NOT backlog** (each has a written rationale, see sections
> below): `eigs`/SVD acceleration · `polyFit`/`leastSquares`.
> _(The "unified f32 WebGPU path" was previously listed here as not-pursued — it has since been
> pursued and shipped; see the WebGPU epic above.)_

> **Recently shipped** (full detail in `ROADMAP.md` → Recently Shipped, and per-package
> CHANGELOGs): **2026-07-09 export-formats expansion** — plot@0.3.0 Node-only `./render`
> PNG/PDF bridge, expression@0.6.0 `.toMarkdown`/`.toDOT`, workbook `toDOT(graph)` +
> `graph -f dot` + `export --format json`/`--format pdf`. **2026-07-08/09 LaTeX output** —
> plot@0.2.0 `toTikZ`, workbook `export --format tex`. Together these closed the deferred
> **PDF export** and **Markdown** capabilities (checked off below).

---

> ## ✅ UNIT MERGE — COMPLETE (2026-07-04)
>
> The two `Unit` classes are now **one**. The feature-complete mathjs `Unit` was relocated into `core`,
> deeply integrated on core's own primitives; `functions` uses it everywhere (`unit()`/`to()`/`toBest()`/
> operators); the old 743-line core `Unit` is retired; the dual-flavor operator branching is gone.
> All old-core niceties preserved (`°C`/`°F` parsing, clean `|log10|`-min `toBest`, dual JSON envelopes,
> `DimensionMismatchError`/`UnitParseError`). `eV` corrected to the exact 2019-SI value. Net **−841 LOC**.
>
> **Commits (all pushed, L==R):** `25b80ed` scalar.ts · `1cd2400`/`451773e`/`5611a77`/`f1b76e7` Unit.ts relocation +
> wiring · `ce7ff3f` functions switch (duplicate deleted) · `d27e0a5`/`6423c33`/`1e695cc` capability preservation ·
> **`82bb0b1` retirement (BREAKING, Phase 4 complete)**. Dep-graph: NO circular deps. **Verified end-to-end:
> build 22/22, test 44/44 (functions 3200, expression 1982, compat 134, workbook 274, autograd 258, …),
> typecheck 28/28, eslint clean — zero regressions.** Released via changesets (core/functions minor, units patch).
> Full history: [`docs/archive/plans/2026-07-03-unit-merge.md`](docs/archive/plans/2026-07-03-unit-merge.md).

> **Current State:** 444+ functions, 545 factory functions, 21 categories. 9,263 tests passing, 0 failing. Full function reference: https://danielsimonjr.github.io/mathjs/
>
> **Roadmap status (2026-05-24):** ✅ The entire `FUNCTION_GAPS_AUDIT.md` gap-closure roadmap is **closed** — all 6 waves (38 slices) landed across ~36 commits. Effective coverage 100% on active code; 0 circular deps; pipeline 19/19 green; 6308 vitest + 172 WASM integration tests pass / 7 skipped / zero regressions.
>
> **Gap re-analysis (2026-06-29):** A fresh four-dimension pass (type-dispatch breadth · mathjs name parity · expression/workbook parity · external-oracle correctness) found MathTS functionally **complete** (no missing functions, full parser parity) but **wide-not-deep**: real gaps are dispatch breadth (no `Unit` in operators), external grounding (distribution CDFs / CAS / decomposition factors tested only self-referentially), and cosmetic (6 factory-only aliases). Full catalogue + ranked sequencing: [`docs/roadmap/FUNCTION_GAPS.md` §7](docs/roadmap/FUNCTION_GAPS.md#7-deep-re-analysis-2026-06-29--new-gaps-post-wave-6). Top 3: distribution CDF/quantile vs scipy.stats · `Unit` operator dispatch · complex `zeta`/`gamma`/`lgamma` oracle.
>
> **Bridge re-validation (2026-06-29):** All 10 integration bridges in `GAP_ANALYSIS_BRIDGES_AND_MATH_FUNCTIONS.md` re-checked vs current `main`. Of the 5 material gaps in the 2026-05-20 scorecard, **3 resolved** (B5 compat → 665 fns via `create(all)`; B7 workbook → `evaluate()`+sandbox; B3 FFT-fallback), **1 half-built** (B8 tensor/autograd: converters + native AD landed, no WASM/`functions` AD), **1 persists** (B2 matrix-factory acceleration). Every user-facing function gap closed (52 constants, type-conversion fns, `isInteger`, `parser()`, reviver/replacer); dormant 102 → 39 (all internal). Full Revision 3 + new gaps: [`docs/roadmap/GAP_ANALYSIS_BRIDGES_AND_MATH_FUNCTIONS.md` Part 5](docs/roadmap/GAP_ANALYSIS_BRIDGES_AND_MATH_FUNCTIONS.md#part-5--revision-3-re-validation-2026-06-29). **New gaps — top 3:** `functions.md` drift (~40 undocumented, no generator) · `variance` (pop) ≠ `parallelStatVariance` (sample) silent divergence · B2 factory matrix ops still pure-JS on boxed `number[][]`.

> **Domain coverage gap analysis (2026-06-30):** Fresh lens — _mathematical/scientific completeness within domains_ + _cross-domain connector functions_, sourced from the now-current `functions.md` (744 exports) and vs the SciPy/SymPy bar. Distinct from the two reports above (which cover package bridges + mathjs parity). Thinnest domains: **statistics (~55%)** — no `skewness`/`kurtosis`/`cov`/`gmean`/rank-correlation — and **hypothesis tests (~55%)** — no `fTest`/`kruskalWallis`/`wilcoxon`/`fisherExact`. Highest-leverage bridge: **C4** — the special-fn primitives (`betainc`/`gammainc`/`erfcScalar`) already back the distribution objects but aren't surfaced as standalone `*CDF`/`*Quantile`, which would also unblock the missing tests. Recommended **Wave A** (small, pure, high-traffic): `skewness`/`kurtosis`/`moment`/`cov`/`gmean`/`iqr`/`zscore`/`logsumexp`/`softmax`/`cumprod`/`cumtrapz`. Full report + scorecard + C1–C12 bridge table: [`docs/roadmap/DOMAIN_FUNCTION_GAP_ANALYSIS_2026-06-30.md`](docs/roadmap/DOMAIN_FUNCTION_GAP_ANALYSIS_2026-06-30.md).
>
> **✅ CLOSED (2026-06-30) — no deferral.** Every wave plus all the remaining
> highest-complexity items were implemented, oracle-verified, and released:
> **~89 new functions** (744 → 828 exports) across descriptive stats
> (`descriptive-stats.ts`), elementwise/cumulative (`numeric-extra.ts`),
> standalone distribution CDF/quantile surface (`distribution-functions.ts`,
> bridge **C4**), hypothesis tests + Tukey HSD (`hypothesis-extra.ts`),
> structured matrices + `logdet`/`laplacianMatrix`/`generalizedEig`/`qz`
> (`linalg-extra.ts`), numeric `hessian`/`gradient` (`calculus-extra.ts`),
> geodesy + quaternions (`geometry-extra.ts`), time series
> (`timeseries-extra.ts`), OLS `linearRegression` (`regression-extra.ts`),
> optimizers `nelderMead`/`gradientDescent`/`levenbergMarquardt`
> (`optimization-extra.ts`), `kmeans`/`spectralClustering`
> (`clustering-extra.ts`), digital filter design
> `firwin`/`butter`/`lfilter`/`lfilterZi`/`filtfilt` (`signal-filter-extra.ts`,
> machine-precision vs scipy.signal), and `symbolicIntegral`
> (`cas-integration.ts`). Each function verified against NumPy/SciPy or by
> self-consistency (d/dx ∫f = f), with ~18 oracle-pinned test files (`gap-*.test.ts`)
> so CI needs no Python. **Two root-cause bugs surfaced by the new code and
> fixed (Rule 2):** (1) `eigs` returned wrong eigenvalues for _every_
> non-symmetric matrix — now routes the factory through native `matrix` `eig`
> (`functions/src/matrix-functions/native-accel.ts#correctEigs`); (2) `core.Fraction(0.25)`
> threw `BigInt(0.25)`, silently breaking CAS `simplify`/`derivative` for any
> fractional coefficient — constructor now decomposes non-integers to an exact
> ratio. **Released to npm across two rounds:** `functions@0.6.0` (Waves A–D +
> eigs fix) then `functions@0.7.0` + `core@0.3.1` (remaining high-complexity +
> Fraction fix); verified live by fresh install (`butter`/`tukeyHSD`/
> `symbolicIntegral`/`nelderMead`/`Fraction(0.25)='1/4'`/`derivative('x^4/4')='x^3'`).
> Per-wave status tracked in the report. Full regression: functions 3057 +
> core 658 + compat 134 pass; tsc + eslint clean. Remaining as _breadth beyond
> spec_ (documented, not deferred): integration-by-parts / partial-fractions in
> `symbolicIntegral`, full real-spectrum triangularization of `qz` via a Francis
> double-shift.

> **✅ COMPLETE (was: IN PROGRESS 2026-06-30) — retroactive dev-workflow review + hardening** (shipped as functions@0.8.0).
> The gap-closure work above shipped without dev-workflow steps 5 (code review) and
> 7 (code-simplifier). Running them retroactively (7 reviewers). Single recurring
> root cause: the new functions silently returned `NaN`/`Infinity`/garbage on
> degenerate input. Hardening file-by-file as atomic commits (throw on invalid
> input, scipy/numpy parity), tests in `functions/tests/composite/gap-degenerate-inputs.test.ts`.
> Progress (✅ = committed): descriptive-stats ✅ · numeric-extra ✅ · hypothesis-extra ✅ ·
> linalg-extra ✅ (`companion` a[0]=0 guard + realSchur quasi-tri postcondition) · geometry-extra ✅ ·
> timeseries-extra ✅ · regression-extra ✅ · optimization-extra ✅ · clustering-extra ✅
> (`kmeans` `converged` field) · signal-filter-extra ✅ (`butter` Wn range) ·
> cas-integration ✅. All 11 hardening commits landed. Code-simplifier (step 7:
> guards clean, one dead `kruskalWallis` branch removed) + full re-verify (step 8:
> 3086 tests / 28-28 typecheck / 0 eslint) done; `studentizedRangeQuantile` 60→45
> bisections so the nested-Simpson solve fits the 5 s test timeout under load.
> **✅ Released `functions@0.8.0`** (minor) + dependents (arithmetic/trigonometry/
> statistics/signal@0.1.9, compat@0.2.5); core unchanged, workbook held. Verified
> live via `npm view`. Retroactive review + simplify pass complete.
> **Doc drift (2026-07-01):** the whole hand-written `docs/api/` tree had frozen at
> 2026-05-22 (`functions.md` claimed "158 exports" vs the real 828, missing the ~89
> gap-closure fns). Rewrote `tools/generate-functions-reference.mjs` table-driven to
> emit + drift-check a generated Complete-export-index block into **all five** package
> API docs (`functions` 828, `compat` 78, `core` 80, `matrix` 141, `parallel` 67) plus
> the reference `.md`/`.html` — 7 generated blocks; `docs:functions:check` guards them
> all. Then reorganized the `docs/reference/functions.md` generated index **by
> mathematical domain** (26 domains from the curated `##` sections + a
> `DOMAIN_SUPPLEMENT` for the 140 gap-closure/factory extras) instead of the coarse
> typed-namespace grouping that dumped 416 fns in one "uncategorized" bucket — every
> callable export is now categorized (empty "Other"; a new uncategorized export fails
> `docs:functions:check`). Then wrote the ~89 gap-closure functions into the curated
> domain tables at the top of `docs/reference/functions.md` (per-function signatures +
> descriptions, source-verified via 8 parallel doc agents) — they had existed only in
> the generated index; corrected the stale coverage count (686 callable / 828 total).
> **Standing rule (user, 2026-07-01):** always document new functions in the curated
> tables, not just the generated index. **Open (genuine wall, not deferral):** adding a `docs:functions:check` step to
> `.github/workflows/ci.yml` so drift fails CI is blocked by a workflow-edit security
> guard — needs the maintainer to add the step (snippet in the 2026-07-01 CHANGELOG /
> the doc commit message).
> **Architecture docs refreshed (2026-07-01):** ran `npm run docs:deps` and reconciled
> every hand-written `docs/Architecture/` doc (ARCHITECTURE/OVERVIEW/API/DATAFLOW/
> WASM\*ACCELERATION/COVERAGE_POLICY) to the generated 2026-07-01 reports — 846 files /
> 158,032 LOC / 4,088 exports / 0 runtime cycles; dormant-mirror framing removed;
> functions 828 exports; WASM 39/52/127 of 218; coverage 35.8% raw / 97.5% effective.
> All figures verified vs the reports / package.json / fresh test re-runs.
> **WASM binary counts drift-guarded (2026-07-01):** the AS binary export counts
> (318 fn / 330 total / 30 sources + category table) that ARCHITECTURE.md §6a used to
> hand-carry are now **generated** — `tools/create-dependency-graph` probes the built
> `.wasm` via `WebAssembly.Module.exports()` and emits a "WASM binary exports" section
> into `wasm-pairing.md`; §6a references it. Run `npm run build:wasm` before
> `npm run docs:deps` so the binary exists to probe (graceful "not built" note otherwise).
> **Functions doc surface cross-validated (2026-07-01):** the two independent
> "what-exports-exist" derivations (functions.md's runtime `dist` `Object.keys` vs the
> dep-graph's static source AST) now reconcile. Fixed an aliased-export blind spot in
> `create-dependency-graph` (`export { X as Y }` recorded `X`, now records `Y`); the tool
> emits `package-export-surfaces.json`; `docs:functions:check` fails if any shipped export
> lacks a source origin (first run clean: 828/828). Run `npm run docs:deps` alongside
> `npm run docs:functions` to keep both in sync.
> **Dep-graph cross-package edges fixed (2026-07-01):** the tool computed each file's
> `workspaceDependencies` (imports of other monorepo packages) for the package-level table
> but dropped the field from the per-file JSON + per-module `.md` sections, so file-level
> edges (`tensor → matrix`, `autograd → tensor`, …) were invisible (0/846). Fixed at source
> (serialize the field + render a Workspace block); now 64/846 files show them.
> Investigation finding: tensor reuses matrix decompositions, autograd builds on tensor —
> not reinventing; the open item is B8 (element-wise/AD not on the WASM/functions layer).

### "All libraries build on core" consolidation sweep (started 2026-07-01)

Standing principle: keep the fast/correct implementation in the standard layer (core + its
accelerated packages) once; every other package imports it so speedups propagate and there's
one thing to maintain (see memory `project-all-libraries-build-on-core`).

- ✅ **autograd ↔ core `Dual`** — shared `DUAL_UNARY_RULES` table in core; both scalar `Dual`
  and tensor `DualTensor` consume it; autograd's dead `core` dep now live. (47fc3b6)
- ✅ **core `/internal` subpath** — `@danielsimonjr/mathts-core/internal` (2nd tsup entry) exposes
  shared number/object utils without bloating core's main API; core reconciled to superset. (8553927)
- ✅ **functions + expression `number.ts`/`object.ts` → core/internal** — thin re-export shims;
  full suites green (functions 3087, expression 1980). (c07f324, 06cbc2c)
- ❌ **`is.ts` — decided AGAINST consolidating.** Type guards are called in hot numerical loops;
  V8 inlines package-local guards but NOT across a module boundary. A cross-module re-export shim
  slowed the studentized-range/Tukey Simpson integration ~40% (tipped `gap-tukey.test.ts` past its
  5s timeout). Guards are trivial 1-liners (low DRY value) vs a real perf cost → **keep per-package.**
  Lesson: hot-path helpers must stay inlinable; only consolidate cold utilities.
- ⬜ **`is.ts` alternative (optional):** if the DRY of is.ts is still wanted, the only perf-safe path
  is `noExternal`-bundling core's guards inline into functions/expression (source stays single, built
  bundle inlines). More build complexity; low priority given the guards' triviality.
- ✅ **tensor — non-task.** Real-valued `Float64Array`; delegates linalg to matrix; uses `Math.*`
  (the primitive). Reinvents nothing core provides; core dep is transitive-via-matrix.
- ✅ **audited the other libraries (matrix, parallel, workbook, compat) via the dep-graph reports —
  NO further consolidation targets.** None carry a `utils/` synced-fork; none redefine a core numeric
  type (no `Complex`/`Fraction`/`BigNumber`/`Dual` class outside core+assembly). They already build on
  the standard packages: **compat** re-exports core/matrix/parallel (its purpose); **workbook** builds on
  functions; **matrix** owns its domain (`Matrix`/`isMatrix`/`isDenseMatrix` — hot-path guards + its own
  `MatrixConfig`, correctly local per the rule); **parallel** clean. functions' remaining name-collisions
  outside `utils/` are public mathjs-API functions (`clone`/`typeOf`/`isInteger`/`format` via factories)
  and imported hot-path guards — all legitimate, not duplication.
- ✅ **regen dep-graph at sweep end** — `autograd → core` edge now real in the reports. (240a0dc)

### Post-consolidation follow-ups (2026-07-01)

Hygiene/guardrails first (bounded), then the B8 acceleration thread (the actual perf win).

- ✅ **[hygiene] dep-graph tool fights prettier** — `docs:deps` now chains `docs:deps:format`
  (`prettier --write` scoped to the tool's own outputs, not the coverage files it doesn't write),
  so regenerated reports are format-stable. Verified prettier-clean + idempotent.
- ✅ **[hygiene] `gap-tukey.test.ts` timeout edge** — gave the 3 nested-Simpson tests an explicit
  30s `testTimeout` (`SLOW_MS`) with a rationale comment. Compute-cost accommodation, not masking —
  the scipy-oracle assertions still verify correctness. Passes reliably (~10s under load).
- ✅ **[hygiene] stale-dist gotcha** — documented in AGENTS.md › Testing protocol (tests import deps'
  built `dist/` not `src/`; rebuild the dep first or use `npm run test` via turbo) + the partial-`tsup`
  gotcha (hand `--clean` skips the wasm copy). Also saved to memory `feedback-stale-dist-false-failures`.
- ✅ **[guardrail] lock in the hot-vs-cold rule** — `// PERF: keep local` banner on both
  `utils/is.ts` files + a deterministic structural guardrail test (`tests/shared/is-guards-local.test.ts`
  in functions + expression) that fails if is.ts is turned into a core re-export shim. Chose
  structural over timing (a micro-benchmark wouldn't reliably reflect hot-loop inlining); verified
  the guard catches a shim.
- ✅ **[B8 — reframed: the goal is dogfooding + maintenance, not element-wise WASM perf]** WASM is a
  large-input backend the standard packages already own (matrix's `BackendManager`); consumers get it
  for free at scale. Dogfooding is **already achieved**: `tensor.matMul` routes through `matrix` (inherits
  the SIMD-WASM matmul — the one O(n²⁺) op that clearly benefits; `tensor`'s eig/svd run in JS since the
  scalar WASM eig/svd kernels were retired), `autograd` builds on `core`'s `DUAL_UNARY_RULES`,
  `functions`/`expression` on `core/internal`. Post-audit WASM winning surface: **SIMD matmul + LU/QR/
  Cholesky**. Element-wise arithmetic (add/multiply) WASM was retired (memory-bound, 4–6× loss); the
  element-wise **transcendental** dispatch (`functions` `array_<op>_ptr`) stays — its benchmarks conflict
  and the loss was unproven (see the corrected `tools/benchmark/README.md`). Full framing there.
- ✅ **[investigated → NOT retired; docs corrected]** `functions` `WASM_ELEMENTWISE_THRESHOLD` single-op
  path. Reconciled the conflicting benchmarks: `bench:elementwise` shows AS winning at scale but its JS
  baseline uses a **non-inlinable indirect call** (`f(x)` via a lookup) that under-times JS ~2.4× and
  overstates the win; B8 (direct `Math.exp`, inlined) shows tie-to-mild-loss. Neither is the real
  comparison — the production fallback is `computePool.<op>`, not a bare loop. So "single-op WASM loses"
  was an over-generalization; premise **unproven**, path **stays** (retiring on unproven evidence risks a
  regression). Distinct from matrix element-wise arithmetic (memory-bound, cleanly 4–6× loss → retired).
- ✅ **[settled → KEEP confirmed]** `tools/benchmark/wasm/transcendental-dispatch.bench.ts` benchmarks
  `elementwiseUnaryDispatch` vs the REAL fallback `computePool.<op>` (not a bare `Math.*` loop). WASM
  **wins at every size, never loses**: sin 1.36–1.93×, log 1.02–1.33×, exp 1.01–1.23×. computePool wraps
  the JS loop in Promise + dispatch overhead, so the production comparison favors WASM. The transcendental
  path earns its keep; the "retire it" premise (based on WASM-vs-bare-loop) is definitively refuted. No
  code change; threshold (1024) left as-is.
- ✅ **[was BLOCKER] AS matmul kernel optimized — matrix's WASM matmul now beats JS 1.8–4.7×.** Added
  `matrix_multiply_simd_ptr` (f64x2 SIMD, ikj, ptr-ABI) and wired `WASMBackend.multiply` to it. The old
  scalar kernel lost to JS (0.41–0.73×); the SIMD kernel wins 1.81× (64²) → 4.68× (512²) vs JS ikj
  (init WASM first). matrix WASM+backend suites 209/209. `tools/benchmark/matmul-wasm.mjs` fixed to
  actually init WASM (it was silently measuring the JS fallback).
- ✅ **dogfooded `Tensor.matMul` → matrix `backendManager.multiply`** — dropped the naive JS triple loop;
  tensor now inherits the SIMD-WASM matmul (WASM when initialized, matrix's JS-ikj otherwise). End-to-end:
  **3.6× (128²) → 6.8× (256²/512²)** vs the old loop, correctness exact; tensor 389/389, autograd 258/258.
- ✅ **[backend audit done → WASM scoped to matmul]** `tools/benchmark/backend-audit.mjs`: matmul
  WASM wins 9–12× (beats Parallel 3–4× — SIMD is the compute-dense lever); element-wise/transpose
  WASM were 4–6× _slower_ than JS → retired. `WASMBackend.shouldUseWasm` now gates on `opKind` and
  only WASMs `'matmul'`; element-wise falls to JS (re-measured ≈ JS). matrix 209/209.
- ✅ **[decomposition audit done → WASM eig/svd retired]** `tools/benchmark/decomp-audit.mjs`: WASM
  eig/svd were **0.2–0.7× JS, worse at scale** (scalar async Jacobi/Francis) — retired behind
  `WASM_{EIG,SVD,SPECTRAL}_ENABLED=false` in eig-wasm.ts/svd-wasm.ts (delegate to JS; un-pessimizes
  tensor's tensorEigWasm/tensorSvdWasm). lu/qr/cholesky had no wired WASM variant (dead kernels).
  WASM-dispatch tests skipped w/ reason; matrix 747 pass / 20 skip. **WASM's whole value is now the SIMD
  matmul kernel.**
- ✅ **[partial] deleted the dead WASM eig/svd DISPATCH code** — eig-wasm.ts/svd-wasm.ts rewritten to
  clean JS delegation (no flag-gated branches); 3 obsolete dispatch test files deleted. matrix 746/7skip.
- ✅ **[done] deleted the dead AS eig/svd kernels** — removed `ops/eig.ts` + `ops/svd.ts` +
  `index.ts` exports + `WasmLoader` type decls + `assembly/tests/svd.test.mjs` (+ its test-script entry)
  - the svd/eig benchmark cases; retargeted the matrix decomposition tests to correctness-only. Verified:
    WASM rebuild clean, assembly ALL PASS, matrix 743/7skip, tensor 389, autograd 258, typecheck 28/28,
    eslint clean. Kept lu/qr/cholesky/inverse/determinant kernels (WASMBackend uses them; diff-decomposition
    30/30). WASM surface is now SIMD matmul + LU/QR/Cholesky decompositions.
- ⚠️ **[correction] lu/qr/cholesky AS kernels are NOT dead** — `WASMBackend` has lu/qr/cholesky/inverse/
  determinant METHODS that call them via runtime `module.X` (dep-graph import edges don't capture these).
  Before touching `matrix-kernels/decomposition.ts`, audit whether those WASMBackend methods are reachable from
  the public API (the public `operations/{lu,qr,cholesky}.ts` are pure JS) — and benchmark if they win.
- ✅ **[pre-commit workflow] WB→DGT before every commit** — `.husky/pre-commit` runs `precommit:refresh`
  (`build:wasm && docs:deps`) + stages `docs/Architecture/` + `lint-staged`. Also restored staged-file
  linting (no committed hook existed before — `.husky/` was never tracked). `build:wasm` is the slow
  step; hook documents how to gate it on `assembly/src/` changes if needed.
- ❌ **[SUPERSEDED — do NOT retire] functions' `WASM_ELEMENTWISE_THRESHOLD` single-op path.** This item
  rested on the "0.85–0.95× loses" claim, which was refuted (indirect-call benchmark artifact; unproven
  vs the real `computePool` fallback — see the resolved item above + `tools/benchmark/README.md`). The
  transcendental path stays. Only line-item left is the optional definitive benchmark above.
- ✅ **[done — WASMBackend bodies] removed the dead WASM branches** in the 11 gated element-wise/
  transpose/reduction methods (add/subtract/multiply-elementwise/divide/scale/abs/negate/transpose/
  sum/norm/dot) → pure `jsBackend` delegation; trimmed `AsModule` to just `matrix_multiply_simd_ptr`
  (+ decompositions); repointed the init sentinel to it. matrix 743/7skip, tensor 389, autograd 258,
  typecheck 0, eslint clean. ~150 lines of dead code gone.
- ⚠️ **[decided NOT to delete the AS element-wise kernels]** — unlike the self-contained eig/svd files,
  `matrix_add`/`sub`/`mul_elementwise`/`scale`/`neg`/`transpose` + `array_abs` live in the general-purpose
  AS matrix/array library (`ops/matrix.ts` — which also holds the crown-jewel `matrix_multiply_simd_ptr`
  — and `ops/array.ts`), are documented in `assembly/README.md`, and `matrix_transpose` is referenced in
  the AS bindings. They have no live JS consumer now, but surgically deleting ~7 functions from the
  matmul-holding file for a marginal binary saving is high-risk / low-value + removes a coherent AS API.
  Kept as the general AS library.
- ✅ **[done — matmul threshold dropped 500→256]** `tools/benchmark/matmul-threshold.mjs`: SIMD-WASM
  matmul wins from ~256 elems (16², 1.3×) solidly (2.2× at 24², up to 8× at 128²); 8² (64) loses to
  copy overhead, 12² (144) marginal. So the `BackendManager` `multiply.wasm` gate (was 500) forced
  16²–22² matmuls onto JS needlessly — dropped to 256 (the reproducible solid-win boundary). matrix
  743/7skip, tensor 389, autograd 258.
- ✅ **[done — parallel-optimization pairing report]** added `parallel-pairing.md`/`.json` to the
  dep-graph tool (`analyzeParallelPairing`/`generateParallelPairingMarkdown`), the worker-pool analog of
  `wasm-pairing`. Per public `mathTyped` fn it detects worker-pool routing (named `computePool.<op>` or a
  generic `applyKernel`/`mapArray`/`parallel*`/`shouldParallelize` kernel) and pairs each op against the
  **canonical `DEFAULT_THRESHOLD_BY_OP` + `thresholdElements`, parsed straight from
  `parallel/src/ComputePool.ts`** (not hand-copied). Classifies **effective** (op threshold active) vs
  **disabled** (all ops `'never'` → wired but always inline JS, the parallel analog of a WASM js-fallback).
  First run: **96/113 effectively parallelized, 17 disabled, 105 non-parallel of 218**. Wired into `main()`
  - `docs:deps:format` (prettier-stable); tool typecheck 0. **Surfaced (not fixed — needs benchmark data):**
    `sqrt`/`square`/`norm`/`dot`/`min`/`max` are absent from `DEFAULT_THRESHOLD_BY_OP` so default to the 50k
    global threshold (active), while their element-wise siblings `abs`/`negate`/`sum`/`mean` are explicit
    `'never'` — an inconsistency the report now makes visible for a future threshold retune.
- ✅ **[done — doc sync to parallel-pairing data]** used the new `parallel-pairing.md` to fix live drift:
  `functions.md` now has a **`parallel†`** Accel label for threshold-disabled (`'never'`) worker paths
  (add/subtract/multiply/divide/unaryMinus/abs/exp/log/sin/cos/tan/parallelStatSum/Mean); the 4 async-but-inline
  distribution PDFs (studentTPDF/gammaPDF/betaPDF/noncentralChi2PDF, verified no worker dispatch in source)
  dropped from `parallel` → `—`; legend expanded + points to the generated report as source of truth.
  ARCHITECTURE.md §5 + DATAFLOW.md §3 reconciled to the report (effective set + thresholds + disabled note).
  `functions.html` regenerated; `docs:functions:check` green.
- ✅ **[done — WS-2 threshold consistency, benchmark-driven]** the surfaced `DEFAULT_THRESHOLD_BY_OP`
  inconsistency is resolved: added `sqrt`/`square`/`norm`/`dot` bench cases to `operations.bench.ts`
  (+`min`/`max`), measured them (`run.ts sqrt square norm dot min max` → all `recommendedThreshold=never`,
  speedup 0.08–1.19× with no persistent break-even — memory-bound, matching `add`/`abs`/`sum`/`mean`), and set
  `sqrt`/`square`/`norm`/`dot` to explicit `'never'` in `ComputePool.ts`. Parallel 417✓, functions
  arithmetic/parallel 241✓. **Follow-ups:** ✅ **`min`/`max` added to `OpName` + set `'never'` (2026-07-02)** —
  and while doing so found a real enforcement bug: the `functions/` `min`/`max`/`norm` Float64Array call sites
  dispatched to the worker pool **unconditionally** (no `shouldParallelize` gate), so `norm`'s existing `'never'`
  config was silently ignored and every `min`/`max`/`norm` call paid worker-dispatch overhead regardless of size.
  Added `shouldParallelize` gates + sequential fallbacks; they now respect the threshold (sequential for these
  memory-bound reductions). ✅ **Extended 2026-07-03 (DGT sweep):** the same unconditional-dispatch pattern was
  systemic across **all** the reductions (`sum`/`mean`/`variance`/`std`/`prod`/`dot`/`norm`/`distance`/`minMax` —
  ~20 `functions/` call sites, none gated). Fixed at the **root** by gating **inside the ComputePool methods**
  (inline sequential fallback wrapped in the `ParallelResult` envelope), so every call site honors the threshold
  without per-site edits. Added `minMax`/`std`/`prod` to `OpName` and set `distance`/`prod`/`minMax`/`std` →
  `'never'` (all memory-bound, matching the class). parallel 417✓, functions 3148✓. ✅ **Closed 2026-07-04/05:** `histogram` benched + gated ('never', WS-2 completion); `distanceMatrix` HAS a bench case in operations.bench.ts (measured, not assumed); all 50/50 OpNames carry explicit benchmark-sourced thresholds.
- ✅ **[HIGH-PRIORITY BUG — found + FIXED by WS-1 P2 oracle tests] `matrixSchur` was broken two ways.**
  (1) real 2×2 diagonal blocks were never triangularized (accepted as if complex pairs), so
  `matrixSchur([[2,1],[1,2]])` returned the input with diagonal `[2,2]` instead of eigenvalues `{1,3}`
  — fixed via `standardize2x2Block`. (2) the Francis double-shift **stalled** on matrices whose
  eigenvalues are symmetric about the shift centre (`[[4,1,0],[1,4,1],[0,1,4]]` returned unchanged) —
  fixed with an **exceptional shift** (`qrStepSingleShift` + `exceptionalShift`, injected every 10 stalled
  sweeps) in `matrix/src/operations/schur.ts`. Both bugs the reconstruction-only tests were blind to
  (`Q=I,T=A ⇒ Q·T·Qᵀ=A`). Verified: 6-case eigenvalue oracle (`schur-eigenvalue-oracle.test.ts`, incl.
  4×4 symmetric + complex-pair-kept) + full matrix suite 749✓/7skip; `matrixLogm`/`matrixSqrtm`/`expm`
  green. `matrixSchur` is now ORACLE in the coverage matrix.
- ✅ **[WS-1 P2 COMPLETE 2026-07-04] 0 actionable SELF-REF remain.** Final batch: scipy 1.17.1 pins (`gap-scipy-and-tail-oracles`) for shapiroWilkTest (after the **Royston AS R94 fix** — old W was 1.7% low, p used Shapiro-Francia constants), generalizedEig pencil eigenvalues; closed forms for exponential/binomial cdf+quantile, parallelIFFT, parallelStatHistogram, spectrogram peak-bin; WASM inv + svdWasm exact entries (`matrix/tests/wasm/gap-wasm-inv-svd-oracles`); lifecycle fns reclassified N/A (no numeric output). Earlier batches (same day):
  This session's batch (5 new `gap-*-oracles` suites): 5 distribution objects, 21 elementary trig/hyperbolic/
  arithmetic, 6 hypothesis tests + PCA, 5 decompositions (polar/hessenberg/qz/lowRankApprox/pinv), signal/CAS
  (autoCorrelation/correlate/hilbertTransform/kmeans/multivariateTaylor/series). Surfaced + fixed 1 bug
  (`kolmogorovSmirnovTest` non-fn-CDF guard, functions@0.10.0); documented `series` numerical-degradation limit.
  Also **GC4 verified already-done** (cumsum/ctranspose/createUnit/apply/index/help all exist + work) and
  **statistics-depth gap closed** — added `spearman` (functions@0.10.0), the only missing one (skewness/kurtosis/
  cov/gmean/iqr/zscore/kruskalWallis/wilcoxon/fTest already shipped). **Remaining SELF-REF (~26):** inherently
  round-trip/random (FFT `ifft`/`spectrogram`/`resample`, `shapiroWilkTest` Royston-W, geometry `kdTree`/
  `voronoiDiagram`, lifecycle smoke) — need seeded-determinism or scipy pins. Baseline history below:
  - **Distributions:** `gammaQuantile`, `betaQuantile` (were UNTESTED) → chi-square-table + closed forms.
  - **Hypothesis (14/15):** `studentTTest`, `anova` (closed-form F(2,6) p=0.001), `chiSquareTest` (χ²₂
    `exp(−x/2)`), `mannWhitneyTest` (U), `principalComponentAnalysis` (known covariance spectrum),
    `kolmogorovSmirnovTest` (exact `D`). All in `functions/tests/statistics/inference/gap-hypothesis-oracle.test.ts`.
  - **Linalg (36/43):** `matrixSchur` (eigenvalues — **2 bugs found+fixed**), `lu`, `qr` (convention-free
    invariants). `schur-eigenvalue-oracle.test.ts` + `lu-qr-oracle.test.ts`.
  - Every pinned function was **already correct** (verification gap, not correctness gap) except `matrixSchur`.
  - ✅ **`shapiroWilkTest`** — pinned 2026-07-02 without a scipy reference (its `W` uses Blom coefficients, not
    Royston AS-R94, so it won't match scipy digit-for-digit). Oracle is the exact implementation-independent
    invariances: scale+location invariance (`W(a·x+b)=W(x)`), reflection invariance (`W(−x)=W(x)`), range `(0,1]`,
    and near-normal-vs-heavy-outlier discrimination. In `gap-hypothesis-oracle.test.ts` (3 cases).
  - ✅ **Decompositions oracle-pinned 2026-07-03** (`gap-linalg-decomposition-oracle.test.ts`):
    `pinv` (the four **Penrose conditions** — the unique-defining oracle), `polarDecomposition` (UᵀU=I, P symmetric,
    U·P=A), `hessenbergForm` (QᵀQ=I, H Hessenberg, trace-preserving similarity), `lowRankApprox` (rank-1 minor
    vanishes). **Fixed a real bug:** `pinv([[…]])` (Array input) threw "expected DenseMatrix" — added Array-in/
    Array-out signatures.
  - ✅ **[HIGH — FIXED 2026-07-03] SVD gave wrong σ + V for exactly-rank-deficient matrices.**
    `svd([[1,2],[2,4]])` returned σ₁ = **√5** (should be **5**) with a wrong `V` and no reconstruction
    (`U·S·Vᵀ ≠ A`). Root cause: `matrix/src/operations/svd.ts` `handleZero` never folds the superdiagonal into the
    diagonal for a **trailing/isolated exact-zero** singular value (its chase loop `for k=zeroIdx; k<n-1` is empty
    there), so σ and V come out wrong. A hand-patch of `handleZero` fixed 2×2 + all singular _values_ but the
    **multiple-zero** (rank ≤ n−2) _vector_ case stayed wrong. **Fix shipped:** keep the fast Golub-Reinsch path for
    the full-rank common case, and when a zero singular value is detected, recompute with a robust **one-sided Jacobi
    SVD** (`jacobiSVD`) — correct for rank-deficient inputs (incl. null-space basis completion so U/V stay
    orthonormal). Now `svd([[1,2],[2,4]]) → S=[5,0]`, exact reconstruction + orthonormal U/V across all tested shapes
    (2×2/3×3/wide/tall/zero, symmetric + non-symmetric). Fixes `pinv`/`lowRankApprox`/`norm2`/`cond` on singular
    inputs; un-skipped the 5×5 SVD test + the `lowRankApprox` reproduction oracle. matrix 753 pass / 6 skip.
    (Remaining SVD skips need the separate **full-matrices** option — thin U/V reconstruct exactly.)
  - **Remaining:** `qz`, `svdWasm`, WASM `inv`, full-matrices SVD option; the SELF-REF tail (arithmetic/trig
    `Math.*`-tautological, signal spectra, factory dist `.cdf`/`.quantile`).
    ✅ **G1** (add `fast-check`) DONE 2026-07-03 — `fast-check@4.8.0` added as a root dev-dep; **WS-1 P3 started**:
    `functions/tests/property-invariants.test.ts` asserts exact mathematical invariants over thousands of random
    inputs — `abs` non-negativity/evenness, `add`/`multiply` commutativity (numbers + element-wise vectors), vector
    `norm` non-negativity/absolute-homogeneity/triangle-inequality, matrix-Frobenius homogeneity, `qr` orthonormality
    (`QᵀQ=I` over random n×n), and `shapiroWilkTest` scale+location+reflection invariance (non-degenerate samples).
    **Extended 2026-07-03 → 22 properties**: added trig Pythagorean identity (`sin²+cos²=1`) + parity,
    cancellation-free hyperbolic identity (`cosh+sinh=exp`), `exp`/`log` and `sqrt`/`cbrt`/`hypot` inverse
    relationships, `sign` defining property, the `gcd·lcm=a·b` number-theory identity (+ gcd divides both), and
    `sort` order/idempotence/multiset-permutation invariants. Stable across repeated seeds. **Finding (documented in
    the test, not a bug):** the public `sort` uses the _tolerance-aware_ `compareNatural`, so near-equal floats
    (e.g. a denormal `1e-320` vs `0`) compare **equal** and their mutual order is unspecified — the invariant is
    pinned on well-separated integers. Extend to more functions incrementally.
- 📋 **[program roadmap] scientific-library completeness** — the DGT-report analysis (parallel/wasm pairing,
  452 unused exports, oracle-coverage, GPU f32) turned into a subagent-driven, atomic-commit plan across 9
  workstreams (WS-0…WS-8): [`docs/roadmap/SCIENTIFIC_LIBRARY_ROADMAP_2026-07-02.md`](docs/roadmap/SCIENTIFIC_LIBRARY_ROADMAP_2026-07-02.md).
  ✅ **First sprint done** (WS-0 bench harness · WS-1 P1 oracle-coverage audit · WS-3 P1 export triage —
  the last found the 452 "unused" figure is mostly a DGT re-export false positive, only ~30 truly dead).
  **Now in progress:** WS-1 P2 (above). ✅ **WS-2 threshold retune COMPLETE 2026-07-04:** the last 5 unmapped
  OpNames (histogram/transpose/matvec/outer/integrateChunk) benchmarked (ws2-missing-ops.mjs: 0.00–0.56×,
  no break-even, memory-bound) → 'never'; the 4 previously UNGATED ComputePool methods (dispatched to workers
  unconditionally) now gate with inline sequential fallbacks (a speedup for every caller). All 50/50 OpNames
  have explicit benchmark-sourced thresholds. Caveat: benched on the dev box (medians of 9 interleaved reps);
  the 0.00–0.5× margins are far too wide for noise to flip the verdicts.
  **Decision gates:** ~~G1~~ ✅ CLOSED (fast-check@4.8.0 added 2026-07-03, 23 property invariants live —
  the gates line was stale) · ~~G2~~ ✅ **CLOSED 2026-07-04** (investigated fix-vs-retire and found
  it was ALREADY FIXED: the "parked" kernels — Airy, poly-fits, argsort/rank — were repointed to AS in Phase 6
  [Airy truncation-cap → AS↔JS ≈4e-16; poly fits attempt AS ≥1024 pts with validated-JS rank-deficiency
  fallback]; runtime probe: 39/39 wasm-routed execute wasm, 0 fallbacks. Only STALE COMMENTS survived — fixed
  the special-bridge header + the wasm-pairing generator note) · ~~G3~~ ✅ CLOSED (unit dispatch resolved by
  the 2026-07-04 Unit merge — ONE Unit class, all operators verified live: add/multiply/divide/equal across
  units correct) · G4 notebook host (**HOLD** per maintainer) · G5 plotting approach (**HOLD** per maintainer).

- ✅ **[Expression dormant pocket WIRED 2026-07-05]** Both halves integrated: (1) the 25 expression-language
  **transforms** — language is now one-based/lazy/mathjs-exact (verified identical to mathjs 15), transforms
  take their base fns as injected deps (no parallel impl layer), installed on mathWithTransform + evaluate's
  scope; standalone compiler gained rawArgs + `end`; bridge callbacks arity-adapted. (2) **92 embeddedDocs**
  wired into the index (`help('polyFit')` etc. now work); 1 doc for a nonexistent fn deleted. Dormancy
  157 → 34 files; cycles 0/0.

- ✅ **[DGT upgraded + dead-code purge 2026-07-05]** The dependency-graph tool now emits a
  **Dormant Files** report (orphaned vs test-only, `.d.ts` excluded) and follows 4 previously-blind
  edge forms: bare side-effect imports, `tsup`/`tsc -p` build entries, and inline `import('…')` type
  expressions. Accurate list → deleted 8 confirmed-dead files (closed `constants→function→lruQueue`
  subgraph, `matrix/types.ts`, superseded `compute.worker.ts`, unwired AS `env/abort.ts`, expression
  `ArgumentsError.ts`). Orphaned 11 → 2 (both kept: test-reachable `core/types/index.ts`, deliberate
  `workerpool-browser-shim.ts`). All gates green.

- ✅ **[Expression package FULLY integrated 2026-07-05]** Final step after transforms + embeddedDocs:
  deleted the last 3 dead-duplicate files `function/{compile,evaluate,help}.ts` (mathjs-lineage factories
  superseded by the active `compiler`/`evaluator`/`Help.ts`; unwireable — name-collide with evaluator's
  `createEvaluate`). Test pruned to its live `createParser` block. Expression dormant files: 0.

- ✅ **[Both orphaned files resolved 2026-07-05, no deference]** `core/src/types/index.ts` deleted
  (redundant unreachable barrel; constituents exported directly by index). `workerpool-browser-shim.ts`
  proven live (aliased by `vitest.config.browser.ts`) — taught DGT to seed config-referenced
  `new URL(...)` roots + exclude them from unused-files. DGT: 0 orphaned / 0 unused files / 0 dead
  exports / 0 cycles.

- ✅ **[Core dormancy fully resolved 2026-07-05]** Range wired into public API (#private fix for
  declaration emit); dead `utils.ts`/`types.ts` guard cluster (phantom imports, unused dups) deleted +
  tests pruned. Repo DGT: 0 orphaned / 0 unused files / 0 dead exports / 0 cycles; 4 remaining dormant
  are all documented-intentional test-only (signal fft/conv, WorkerPool security invariant, ParallelMatrix).

### DGT diagnostic sweep (2026-07-02) — gaps found in the generated reports

Ran `npm run docs:deps` and read the reports (DEPENDENCY_GRAPH, TEST_COVERAGE, unused-analysis,
parallel-pairing, wasm-pairing). Scale: 845 files / 154,494 LOC / 4,093 exports / **0 runtime cycles**.
Genuine issues found (verified, not report artifacts):

- 🐞 **[HIGH — untested shipped decompositions] PARTIALLY CLOSED (2026-07-02). The prediction was right: the
  oracle tests found THREE real bugs.** `functions/src/algebra/decomposition/{lup,qr,schur,slu}.ts` were
  **shipped** (wired via `factories/index.ts` → `createLup`/`createQr`/`createSchur`/`createSlu`) with **zero**
  direct tests. New oracle suite `functions/tests/gap-factory-decomposition-oracle.test.ts` (implementation-
  independent — see [[feedback-oracle-tests-implementation-independent]]).
  - ✅ **`lup`** — real bug: `MathJSDenseMatrix` (the factory-scope `DenseMatrix`, in `matrix-bridge.ts`) was
    **missing the static `_swapRows`** the partial-pivoting step calls → any LU needing a pivot swap threw
    `_swapRows is not a function`. Added the static (mirrors `MathJSSparseMatrix._swapRows`). Pinned: exact
    hand-derived L/U/p for a no-pivot + a pivot case + `∏diag(U)=±det`.
  - ✅ **`get` dual-convention** — real general bridge bug: `MathJSDenseMatrix.get` accepted only mathjs'
    `get([i,j])` array form, not core's `get(i,j)` scalar form used by core's `Matrix~>Array` typed-function
    conversion → `multiply(R,Q)` inside `schur` (no `Matrix,Matrix` signature ⇒ Array-conversion fallback)
    crashed with "reading 'undefined'". Fixed `get` to accept both; direct regression pin added. Affects **any**
    Matrix→Array conversion, not just schur.
  - ✅ **`qr`** — already correct; pinned convention-free (QᵀQ=I, R upper-Δ, |R₀₀|=‖col₀‖, ∏|diag R|=|det A|).
  - ✅ **`schur`** — FIXED (2026-07-02) by **routing to the oracle-pinned `matrix/src/operations` `matrixSchur`**
    (Francis QR + real-2×2 standardization + exceptional shift — the `native-accel` pattern used for
    `eigs`/`det`/`inv`), replacing the broken in-package unshifted-QR fallback (whose `norm(subtract(A,A0))`
    convergence check crashed in the L2 norm's `eigs(...).values.toArray()` because the factory
    `subtract`/`multiply` don't round-trip bridge matrices as `Matrix`es). `schur` deps trimmed 7→2 (`typed`,
    `matrix`); non-real inputs now throw a clear `TypeError` (real Schur is real-only). 5 eigenvalue oracles pass
    (incl. the two symmetric cases that broke the matrix-layer Schur + a Matrix-input case). **Note:** the general
    `norm(matrix, 2)` L2 path is still suspect for bridge matrices (surfaced, not investigated) — separate item.
  - ✅ **`norm(matrix, …)`** — INVESTIGATED + FIXED (2026-07-02). The _factory_ `norm` (arithmetic/norm.ts, the
    `eigs`-based L2 path) works correctly now (`norm(diag(3,4),2)=4`, `fro=5`, `1=4`, `∞=4`). But the **public
    typed `norm`** (typed/arithmetic.ts) had **no matrix path** — `norm(matrix,2)` returned `null`,
    `norm(matrix,'fro')` threw (a 2-D operand fell through to the flat-vector code). Added matrix norms to the
    typed `norm`: Frobenius (`'fro'`/default), 1 (max col sum), ∞ (max row sum), 2 (spectral, via the matrix
    package's `singularValues`), for `DenseMatrix`/`SparseMatrix`/2-D `Array`; vector path preserved. Pinned in
    `functions/tests/gap-matrix-norm-oracle.test.ts`.
  - ✅ **`slu`** — FIXED (2026-07-02). Two independent root causes, both fixed:
    - **order 1** (`csAmd`'s `add(A, Aᵀ)`) was blocked by the typed `add` lacking 2-arg Array/Matrix
      signatures — fixed by the element-wise add/multiply work below.
    - **order 0/1** then both failed in `csLu`→`csSpsolve` (`divideScalar(x, undefined)`): the CSparse port
      wraps `L`/`U` around arrays it keeps **mutating and reading back through the wrapper mid-build**, but
      `MathJSSparseMatrix`'s constructor **deep-copied** the CSC arrays (`[...values]`), freezing an empty
      snapshot so `L._ptr[J]`/`L._values[p0]` read `undefined`. Fixed by storing the CSC arrays **by
      reference** (mathjs SparseMatrix semantics; dense-array construction still allocates fresh via
      `_fromDenseArray`). Oracle-pinned (order 0 + order 1, `|∏diag U| = |det A|`). **All four factory
      decompositions (lup/qr/schur/slu) now pass.**
  - ✅ **[was MED — broader than slu] typed `add`/`multiply` now support 2-arg Array/Matrix operands.**
    Added element-wise `add` (`'Array,Array'` + nested/N-D + scalar broadcast; `'DenseMatrix,DenseMatrix'`,
    `'SparseMatrix,SparseMatrix'` — sparse⊕sparse stays CSC — + matrix⊕scalar) and `multiply` scalar-scaling
    (`'Array,number'`/`'number,Array'` + matrix⊕scalar; matrix×matrix stays matmul via the existing
    `'Array,Array'` path — element-wise product is `dotMultiply`). `add([1,2],[3,4])` etc. now work; leaves fold
    through the binary op so Complex/Fraction/BigNumber elements work too. Tests:
    `functions/tests/typed-arithmetic-elementwise.test.ts` (9). No regressions (functions 3126 pass / 41 skip).
- ✅/🐞 **[MED — activated algebra/CAS coverage audit DONE 2026-07-02] and it found more broken functions.**
  The DGT "no direct-import test" flag is a false positive for the _covered_ ones (it only checks direct imports).
  Audit result:
  - ✅ **`simplify` / `derivative` / `polynomialRoot`** — genuinely covered (real assertions in
    `algebra.test.ts` / `cas.test.ts` / `forward-mode-ad.test.ts`).
  - ✅ **`leafCount`** — was **smoke-only** (`typeof leafCount === 'function'`); now pinned with deterministic
    oracles in `functions/tests/gap-algebra-cas-oracle.test.ts` (5 cases).
  - ✅ **`sylvester` + `lyap`** — FIXED 2026-07-02. Both were smoke-only and broken. **Two root causes**, both in
    the matrix bridge (`matrix-bridge.ts`):
    (1) `MathJSDenseMatrix.subset` only understood a plain coordinate `number[]`, so the factory
    `subset(value, Index)` (which calls `value.subset(indexObject)`) passed the whole `Index` object to `get`
    (`_data[Index]` = undefined) — `sylvester` uses `subset(G, index(k,k))` / `subset(D, index(all,[k]))`
    everywhere. Added mathjs `Index` support (scalar element + range/array sub-matrix get **and** set).
    (2) `multiply(DenseMatrix, DenseMatrix)` returned a bare **array** (via the `Matrix~>Array` conversion → the
    `Array,Array` matmul), so `sylvester`'s `X = multiply(U, …)` had no `.toArray()`. Added a
    `'DenseMatrix, DenseMatrix'` matmul signature that returns a boxed matrix (mathjs parity). Oracle-pinned:
    `lyap(diag(−1,−2), I) ⇒ diag(0.5, 0.25)` + `sylvester` defining-equation + `subset`/`index` regression pins in
    `functions/tests/gap-sylvester-lyap-oracle.test.ts`.
  - ✅ **`rationalize`** — FIXED 2026-07-02 (one root cause resolved all failures; the "1-arg string" error was a
    red herring). **Root cause:** simplify's `Object→Map` conversion (and callers passing `{}`) produce an
    **`ObjectWrappingMap`**, but core's `mathTyped` **registers no duck-typing `Map` type** (`core/src/typed-function/
mathts-typed.ts` `MATHTS_TYPES` has no `Map` entry), so `resolve`'s `Node, Map|…` signature falls back to
    typed-function's **strict `instanceof Map`** and classifies the wrapper as "any". Fixed by coercing the scope
    to a **native Map** in `_simplify` (via `forEach`, works for the wrapper and plain objects). `rationalize('(x+1)^2')
= x^2+2x+1`, `rationalize('x+x+x+y',{y:1}) = 3x+1` (docstring) now work; pinned in `gap-algebra-cas-oracle.test.ts`.
    **Follow-up (deeper root):** register a duck-typing `Map` type in core's `MATHTS_TYPES` so `ObjectWrappingMap` is
    recognized everywhere (removes the per-call-site coercion) — core-wide change, own item.
- [x] ✅ **[MED — WS-2 unmeasured ops broader than min/max] extend the threshold retune — DONE 2026-07-05** (stale ⬜ marker corrected 2026-07-18; body already recorded completion). parallel-pairing showed
      MORE ops silently defaulting to the 50k global threshold, never benchmarked: the **bitwise** family
      (`bitAnd`/`bitOr`/`bitXor`/`bitNot`/`leftShift`/`rightArithShift`/`rightLogShift`, Int32Array) plus `distance` and
      `parallelStat{Min,Max,Distance}`. Add bench cases + set explicitly (and add non-`OpName`s like `min`/`max` to the
      union first). Same class as the sqrt/square/norm/dot fix already landed.
      **⚠ Re-triaged 2026-07-05:** `min`/`max`/`distance`/`parallelStat*` DONE (07-02/03 retune) and all 50 OpNames
      now explicit (07-04) — but the **bitwise family is NOT in the OpName union**: `computePool.bitAnd/bitOr/bitXor/
bitNot/shift*` gate via nameless `shouldParallelize(len)` → the untested global 50k. They DO have inline
      fallbacks (safe), but the break-even is unmeasured — almost certainly `'never'` territory (Int32Array
      element-wise = the most memory-bound class there is). ✅ **DONE 2026-07-05:** all 7 added to `OpName`, benched (0.04–0.15×, worker loses 7–25× at every size), set `'never'`, call sites pass op names; worker-kernel tests preserved via per-op-map override. WS-2 fully closed — 57/57 OpNames explicit.
- ✅ **[LOW — DONE 2026-07-02] 2 type-only import cycles in matrix broken.** `DenseMatrix.ts ↔ dense/arithmetic.ts`
  and `DenseMatrix.ts ↔ dense/reduction.ts`: the helpers only need a read view of the matrix (`rows`/`cols`/`get`/
  `length`/`isSquare`), so their param type was changed from `DenseMatrix` to the `Matrix<number>` base interface
  they already imported (for the `b` operand). `Matrix.ts` doesn't import the helpers, so the cycle is gone;
  `DenseMatrix` satisfies `Matrix<number>` structurally (no `implements` needed). matrix 752✓/7skip, typecheck +
  eslint clean.
- ✅ **[task #8 — DONE 2026-07-02] DGT re-export false positives cut 452 → 371.** Two fixes in
  `tools/create-dependency-graph`: (1) the parser **never matched `export type { X } from './b'`** (the named-
  re-export regex only matches `export {`, not `export type {`), so every re-exported type/interface looked
  unused — added a `reExportTypeNamedRegex` handler (−56); (2) `detectUnused` now treats a package's **public-API
  surface** (exports of `src/index.ts`, plus everything re-exported into one via `export */export {…} from`,
  transitively) as used, not dead (−25). Remaining **371** are per-symbol triage (WS-3 Phase-2b, `EXPORT_TRIAGE.md`,
  ~30 real DELETE candidates + legit public-API type contracts not reached by an index re-export). wasm
  `js-fallback` broken kernels (poly-fit/Airy/argsort-rank) → gate **G2**. Not re-filed here.
  - 🔄 **[WS-3 P2 — noise removal STARTED 2026-07-04]** DGT unused count **481 → 439**: deleted core `is.ts`'s
    dead mathjs-remnant cluster (18 AST-node guards + `rule2Node` + `isResultSet`/`isHelp`/`isChain`/
    `isPartitionedMap`/`isObjectWrappingMap` + interfaces, ~200 LOC) — core has no AST nodes, imported by
    nothing (functions/expression keep their own copies). **Key finding:** the remaining ~439 is NOT deletable
    dead code — it's dominated by (1) intentionally-duplicated per-package type guards (`is.ts` kept LOCAL for
    V8 inlining, see [[project-all-libraries-build-on-core]]), (2) ~201 type/interface CONTRACTS (public API),
    (3) util modules. Safe removal needs per-symbol import-PATH verification (name-grep is unreliable — every
    package duplicates `is.ts`), not a sweep. Next candidates: expression/functions `is.ts` unused subsets (but
    verify each isn't the intentional-local API first), and the util modules (`number.ts`/`object.ts`/`array.ts`).
  - ✅ **[WS-3 P2 continued — DGT fixed at root 2026-07-04] 481 → 359 flagged, only 73 TRUE deletion candidates.**
    Three classifier defects fixed in the DGT itself (better than deleting per bad data): (1) package.json
    `exports` subpath entries (core `./internal` → `src/internal.ts`) now seed the public-API walk — ~39 false
    positives, caught RIGHT BEFORE deleting `number.ts` functions that 5 files import via `core/internal`;
    (2) subpath workspace imports (`@…/mathts-core/internal`) were exact-match-missed → misclassified as
    EXTERNAL deps, usage never registered; (3) `import * as X` was recorded as a named symbol `X` instead of
    wildcard → whole namespace-imported modules false-flagged (e.g. `dense/arithmetic.ts`). Report now SPLIT:
    "Unreferenced anywhere" vs "Referenced in-module (type contracts/helpers)".
    Then two MORE classifier defects found by spot-checking the candidates (RFL second-method): (4) test files
    only fed the unused-analysis under `--include-tests`, which docs:deps never passes — every test-only-consumed
    export false-flagged (e.g. matrix `initWasm`); now unconditional. (5) `bin`/entry files (workbook `cli.ts`,
    workerpool `worker.ts`) weren't reachability roots — the whole CLI subtree was excluded and its imports
    (e.g. the documented `importWorkbook`) false-flagged; now seeded (entry points 22→25) + exempt from the
    unused-files check. **FINAL: 481 → 243 flagged / 31 true deletion candidates / 0 unused files.**
    ✅ **TRIAGE COMPLETE 2026-07-04:** all 31 verified dead (2nd-method: repo-wide import grep + factory
    name-string dynamic-dispatch check) and deleted, plus 4 cascade orphans (`getPrecedence`,
    `ConfigChangeEvent`, `unwrapParen`/`OperatorNodeLike`, functions' `rule2Node`) — ~630 LOC. The matrix
    items (config.ts setters, `matrixSqrtNewtonInternal`, `initWasm`) turned out TEST-CONSUMED (dropped
    off after DGT fix #4 — kept). **Deletion candidates now 0.** Gates green incl. `build:wasm` + AS tests.
  - ✅ **[flaky-under-load RESOLVED 2026-07-04]** Reproduced with 3 forced full-suite runs + captured logs:
    the failure is the fast-check property `cosh(x)+sinh(x)=exp(x)` — its (−100,100) domain includes
    large-negative x where the identity suffers catastrophic cancellation (counterexample −18.09); fast-check's
    per-run random seed made it intermittent — **NOT load-related** ("under load" was a red herring; more runs
    = more seeds). Fixed at root: sum identity on x ≥ 0 + exact parity pins for the negative axis. (A second
    captured failure — expression ENOENT on functions dist — was self-inflicted: concurrent `--clean` rebuild
    during the hunt, the documented stale-dist trap.)

- ✅/⬜ **[GC5 / G3 — Unit operators FIXED 2026-07-03; underlying two-Unit-types fork remains]** Dimensional
  analysis now works across `add`/`subtract`/`multiply`/`divide`/`abs` and `smaller`/`larger`/`smallerEq`/
  `largerEq`/`equal`/`unequal`/`compare` — `unit('5 cm') + unit('3 mm') = 5.3 cm`, `3 m × 4 m = 12 m²`,
  `10 m / 2 s = 5 m/s`, `equal(5 cm, 50 mm) = true`, incompatible dimensions throw. **Root cause was worse than
  "absent":** the typed operators were wired to the CORE `Unit`'s interface (`a.add`/`a.dimensionsEqual`), but the
  public `unit()` returns the **mathjs `Unit`** (`functions/src/type/unit/Unit.ts`, `equalBase`/`clone`/`value`/
  `multiply`), so every public Unit op threw. Fixed the operators (`functions/src/typed/arithmetic.ts`) to support
  **both** flavors (`to()`/`toBest()` still return core Units). Pinned in `gap-unit-operators.test.ts` (13 cases).
  🔧 **Residual — Unit MERGE (in progress 2026-07-03):** there are TWO live `Unit` classes both registered as
  `'Unit'` — mathjs (`functions/src/type/unit/Unit.ts`, 3737 lines, feature-complete: parser/prefixes/unit-systems/
  createUnit/toSI/simplify/angle+bit dims/physical-constants; public via `unit()`) and core
  (`@danielsimonjr/mathts-core/types/unit.ts`, 743 lines, canonical-value subset; via `to()`/`toBest()`). (No third
  dormant Unit — that file doesn't exist; earlier note was stale.) **Maintainer chose the full merge** into one
  class. **Staged plan:** [`docs/archive/plans/2026-07-03-unit-merge.md`](docs/archive/plans/2026-07-03-unit-merge.md).
  **Architecture (CONFIRMED by maintainer 2026-07-03): relocate the feature-complete mathjs Unit into `core` as the
  single class, DEEPLY INTEGRATED** (satisfied by core's own `Complex`/`BigNumber`/`Fraction` + config + format + new
  core scalar arithmetic, absorbing core's `unit-definitions`/`unit-prefixes`), + port core's nicer canonical `toBest`
  (`0.1 mm` not `100 µm`). Both already SI-normalize `.value`. **Progress:**
  ✅ **Phase 0** — characterization safety net: mathjs features (`functions/tests/unit-functions/unit-characterization.test.ts`, 8
  oracles) + core canonical semantics (existing `core/tests/types/unit/unit.test.ts`, 96 asserts, serves as the net).
  ✅ **Phase 1.1 dep audit** — the 19 injected `UnitDependencies` mapped to core: core HAS Complex/BigNumber/Fraction,
  `config`(`DEFAULT_CONFIG`), `format`, number-only `isNumeric`; **the load-bearing GAP is polymorphic scalar
  arithmetic** (`addScalar`/`subtractScalar`/`multiplyScalar`/`divideScalar`/`pow`/`abs`/`fix`/`round`/`equal` over
  `number|BigNumber|Complex|Fraction`) → new `core/src/arithmetic/scalar.ts`. **Next (resumable): Phase 1.1-impl** —
  build `core/src/arithmetic/scalar.ts` (TDD) → **1.2** move `Unit.ts`+supporting files to core & rewire onto it →
  **2** reconcile toBest/JSON → **3** rewire functions (`unit()`/`to`/`toBest`/operators; drop dual-branching) →
  **4** retire core Unit to an alias → **5** migrate ~130 tests + regression + changeset. Operator dual-flavor
  branching stays until Phase 3. Full step list: the plan doc.
- [x] ✅ **[strategic decision — RESOLVED 2026-07-17] own the synced-mathjs layer.** The `is/number/object`
      drift came from the dead `.ts→.ts` sync leaving forks. Decision: the mathjs-derived `factories/`/`type/`
      layers are OWNED first-party code — the sync model is dead, and CLAUDE.md already declares them
      first-class active code (edit like any other source). Inline "synced" framing across
      `functions/src/factories/`, `functions/src/typed/` reframed as "activated"/owned accordingly (~30
      comments, comment-only, no behavior change). Future upstream ports go through `tools/mathjs-port/`
      (a distinct workspace), not a re-sync.

> **Known limitation (surfaced, not silently left):** `studentizedRangeCDF` uses
> fixed Simpson node counts (240 inner / 120 outer) calibrated against
> `scipy.stats.studentized_range` for typical ANOVA parameters. The `umax` tail
> bound is now self-extending, but the node counts are not adaptively
> convergence-checked (nested adaptive quadrature would blow the 5s vitest timeout,
> since the quantile calls the CDF 60×). Extreme parameter regimes may be
> under-resolved; revisit with a Gauss–Kronrod or memoised adaptive scheme if a use
> case needs it.
> **Known limitation — `realSchur`/`qz` performance cliff (surfaced 2026-06-30).**
> `realSchur` uses single-shift QR with only 1×1 deflation. For complex-conjugate or
> equal-modulus spectra it cannot deflate the trailing 2×2 and burns its full 8000-iter
> cap (~1.5s for a 4×4 cyclic permutation) — yet still returns \_correct\* quasi-triangular
> output (verified: 3 complex-spectrum pencils reconstruct to 0 error). So this is a
> perf issue, not the silent-wrong-output the review predicted. A Francis double-shift
> with 2×2 block deflation (+ Hessenberg pre-reduction) would fix both the speed and give
> a formal convergence flag; deferred as out-of-contract (qz is documented "robust for
> real spectra").

## 🎯 Open Actions

Pending items, sorted ascending by **dependencies** then **complexity**.
Audited independently against the live codebase on 2026-05-24 — every
item below was verified actionable (vs. done, stale, or a documented
non-decision).

| #   | Item                                                                 | Deps | Complexity  | Owner / next step                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| --- | -------------------------------------------------------------------- | ---- | ----------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | **Cut a release for the [Unreleased] CHANGELOG section**             | 0    | Low (admin) | ✅ Done 2026-05-25 — 6 packages published; GitHub Releases + tags pushed.                                                                                                                                                                                                                                                                                                                                                                                                   |
| 2   | **Delete the npm token copy in Dropbox-synced folder**               | 0    | Trivial     | `Remove-Item C:\Users\danie\Dropbox\Github\npm_key.txt` after confirming token is in `~/.npmrc` and `NPM_TOKEN` env var (it is).                                                                                                                                                                                                                                                                                                                                            |
| 3   | **Consolidate npm token storage to one source of truth**             | 0    | Low         | Token is currently in `~/.npmrc` (literal), `Mathts/.npmrc` (literal, gitignored), and `NPM_TOKEN` env var. Decide one canonical home and remove the others — `NPM_TOKEN` is the cleanest.                                                                                                                                                                                                                                                                                  |
| 4   | **Delete stale `.npmrc.bak-*` files**                                | 0    | Trivial     | Two backups left from the 2026-05-25 token rotation: `~/.npmrc.bak-20260525-141127` and `Mathts/.npmrc.bak-20260525-141201`. Both contain revoked tokens.                                                                                                                                                                                                                                                                                                                   |
| 5   | **Mathematical-correctness audit (external-oracle pass)**            | 0    | Medium      | ✅ Done 2026-06-29 — 41 functions × 1420 seeded cases vs mpmath(dps=50)/scipy/numpy; **zero discrepancies** (all ≤~1e-13 rel.err). Report: `MATH_CORRECTNESS_AUDIT_2026-06-29.md`; reproducible harness: `tools/math-correctness-audit/`.                                                                                                                                                                                                                                   |
| 6   | **Address the audit B-3 through B-9 findings**                       | 5    | Variable    | See `BUG_AUDIT_2026-05-25.md` — cross-package WASM dist-hop (B-3), 3 SVD `it.skip` failures (B-4), mathjs upstream drift (B-5), turbo dep advisory (B-7), AssignmentNode FIXME (B-8), Unit.ts `@ts-nocheck` (B-9).                                                                                                                                                                                                                                                          |
| 7   | **Fix tensor test timeout regression**                               | 0    | Trivial     | ✅ Done 2026-05-25 — added `{ timeout: 15_000 }` as the **2nd argument** to `it()` per Vitest 4's API. (The earlier TODO entry suggested `it('...', () => {...}, { timeout })` — the trailing-options form, which was deprecated in Vitest 3 and is a hard error in Vitest 4 with the message _"Signature 'test(name, fn, { ... })' was deprecated in Vitest 3 and removed in Vitest 4. Please, provide options as a second argument instead."_) Test now completes in ~4s. |
| 8   | ~~typed-function nested-dispatch bug breaks `polynomialRoot` cubic~~ | 0    | —           | ✅ **RESOLVED 2026-06-23 — and the typed-function diagnosis was WRONG.** Root cause was `typed/arithmetic.ts` `add`/`multiply` declaring only a `number`-variadic; `add(number, Complex, Complex)` (polynomialRoot's `add(b, C, …)`) had no match → "too many arguments". Fixed by making the variadics `'any, any, ...any'` (mathjs parity). typed-function was correct all along. See "🐞 Known Defects → Open (2026-06-23)" below (now corrected).                       |

### 🔭 Gap-closure backlog (from the 2026-06-29 re-analyses)

> **Status (2026-06-29):** ✅ **All 16 implemented, verified green** (4,900+ tests,
> 0 regressions), and landed. **GC3 fixed a real bug** (normal/log-normal CDF+
> quantile tail accuracy, found via the scipy oracle).
>
> ✅ **Released to npm (2026-06-30):** functions@0.3.0 (incl. the GC3 fix),
> expression@0.4.0, parallel@0.3.0, autograd@0.3.0, tensor@0.2.0, compat@0.2.0,
> plus dependency-cascade patches (matrix@0.1.10, arithmetic/trigonometry/
> statistics/signal@0.1.4) and a stale-range fix for ast/evaluator/parser. 14
> packages published; git tags pushed. `workbook` held (added to changeset
> `ignore`; its 7 staged changesets remain parked).
>
> Scope notes on the harder three (delivered as the right-sized correct slice):
>
> - **GC7** — `multiply(2D, 2D)` (previously threw) now routes through native
>   DenseMatrix + BackendManager (WASM/GPU). **Extended 2026-06-30:** `det`
>   (~20× on 80×80) and `inv` (~9×) now route large numeric square matrices
>   through native Float64Array LU; numpy-verified, fall back to the factory for
>   small/non-numeric/singular. `eigs` was investigated and stays on the
>   (correct) factory path — the attempt surfaced a **real correctness bug in
>   the matrix eigensolver** (symmetric tridiagonals returned wrong eigenvalues,
>   e.g. sum 22 ≠ trace 6), now fixed at root (route symmetric → JAMA
>   orthes/hqr2); that fix removed the fast-but-wrong symmetric path, so there's
>   no sync speedup left to capture for eigs. det/inv tier-3 factory dep-capture
>   ordering is untouched (only the public exports are wrapped).
> - **GC14** — consolidated the two threshold mechanisms onto ComputePool's
>   canonical `DEFAULT_THRESHOLD_BY_OP` (single source of truth; `ThresholdDispatcher`
>   derives matmul from it). Corrected a stale claim: `fft` already auto-dispatches
>   to the WASM tier by size; `parallelFFT` is the separate worker tier.
> - **GC15** — added the JAX-style `grad` / `valueAndGrad` / `derivative` / `jacobian`
>   ergonomic AD bridge (plain numbers in/out, function written in AD-aware
>   TapedTensor ops). **Extended 2026-06-30:** the larger follow-up — dual-number
>   overloading so `grad` flows through the _plain_ `functions/` ops — is done:
>   a scalar `Dual` type (core, registered for typed dispatch) + `Dual` signatures
>   on the elementary functions (add/sub/mul/div/pow/sin/cos/tan/exp/log/sqrt/…),
>   with `derivativeAt`/`valueAndDerivativeAt`/`gradientAt` entry points. So
>   `derivativeAt(x => multiply(sin(x), x), 2)` differentiates the ordinary
>   functions API exactly (forward-mode), no TapedTensor needed.
>
> GC16's statistics-wide type breadth left as a deliberate parallel-first design
> choice. GC11's decomposition-factor / CAS-sympy oracles are further extensions of
> the same `tools/math-correctness-audit` harness.

Consolidated, deduplicated, and prioritized from the two refreshed reports —
[`FUNCTION_GAPS.md` §7](docs/roadmap/FUNCTION_GAPS.md#7-deep-re-analysis-2026-06-29--new-gaps-post-wave-6)
(type-dispatch / parity / correctness-coverage) and
[`GAP_ANALYSIS_BRIDGES_AND_MATH_FUNCTIONS.md` Part 5](docs/roadmap/GAP_ANALYSIS_BRIDGES_AND_MATH_FUNCTIONS.md#part-5--revision-3-re-validation-2026-06-29)
(the 10 integration bridges). Effort key: **S** ≤ 1 day · **M** ≈ 2–5 days · **L** ≈ 1–2 weeks.

> **Status reconciliation (verified 2026-07-05 against code/tests, not markers).** The table
> rows below predate several sessions and understate completion. Actually **DONE** (each has a
> passing test): **GC1** (`variance-normalization-consistency.test.ts`), **GC3** (scipy-pinned
> `normal-cdf-accuracy` + `gap-distribution-oracles`), **GC8** (`tensorSvdWasm`/`tensorEigWasm`
> wired), **GC9** (`tape-pow-taped-ad.test.ts` — variable-exponent AD), **GC10** (acsc/asec/acot
> BigNumber paths), **GC14** (FFT `shouldParallelize` size-dispatch; `ThresholdDispatcher` is an
> unused-but-harmless abstraction). **PARTIAL** (real remaining work): **GC2** (generator + drift-check exist; **auto-regen now gated in `.husky/pre-commit` 2026-07-05** — mirrors the docs:deps block; CI edit was off-limits so pre-commit is the automation surface), **GC6** DONE 2026-07-05 (lgamma/gamma complex oracles existed; `zeta(Complex)` was in fact fully implemented — audit looked in typed/ not the factory — but untested: added mpmath-pinned oracle across all 3 regions + fixed a real NaN-on-Re=1-line bug), **GC11**
> (decomposition + units oracles done; **CAS-vs-sympy oracle DONE 2026-07-05** — sympy-1.14 numeric pins; caught + fixed a real `expand` distribution bug),
> **GC12** DONE 2026-07-05 (chain API already done; `config()` now drives behavior via a new `functions.config()` forwarding to the shared runtime config read live by identity/range/zeta; the narrow `functions.d.ts` was an outdated ambient stub _shadowing_ the real types — deleted, compat now uses the real 829-export surface). **OPEN but HELD:** **GC13** (workbook `tensor`/`export`
> cells parse-reject) — deferred with the workbook hold. `cbrt(number, allRoots)` FIXED 2026-07-05.
> Source tags: `Gn` = FUNCTION_GAPS §7, `Nn`/`Rn` = BRIDGES Part 5.

| ID         | Action                                                                                                                          | Source        | Effort   | Priority | Why now                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------- | ------------- | -------- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| GC1        | **Reconcile `variance`/`std`/`parallelStat*` normalization**                                                                    | N2            | S        | **P0**   | Silent correctness footgun: `variance`=population (1.25), `parallelStatVariance`=sample (1.667) for the same input                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| GC2        | **`functions.md` generator + CI drift-check**                                                                                   | N1·R1·item 11 | S        | **P0**   | ~40 user-facing fns undocumented; recurring failure mode — cheap and self-perpetuating if left                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| GC3        | **Distribution CDF/quantile external-oracle audit vs `scipy.stats`**                                                            | G3a           | M        | **P0**   | Largest untested numeric surface; inline incomplete-beta/gamma is a shared-misunderstanding trap. Extends `tools/math-correctness-audit/`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| ~~GC4~~ ✅ | **6 canonical-name aliases** (cumsum·ctranspose·createUnit·apply·index·help) — VERIFIED already present + functional 2026-07-04 | —             | S        | ✅       | 100% mathjs canonical-name parity confirmed                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| ~~GC5~~ ✅ | **Wire `Unit` into arithmetic + comparison operators** — DONE 2026-07-03 (see below)                                            | G1a·G1b       | M        | **P1**   | Was worse than "absent": the operators were wired to a DIFFERENT Unit's interface, so ALL `unit()` arithmetic/comparison threw                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| GC6        | **Complex-argument oracle for `zeta`/`gamma`/`lgamma`**                                                                         | G3b           | S        | **P1**   | `zeta` self-documents only ~6-digit complex accuracy, unverified                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| ~~GC7~~ 🔄 | **Route factory matrix ops through native `DenseMatrix` + `BackendManager`** — MOSTLY DONE                                      | N3·B2·item 4  | L        | **P1**   | `det`/`inv`/`eigs` accelerated (native-accel.ts); `qr` routed; **`expm` FIXED 2026-07-04** (was completely broken — captured `multiplyScalar`, threw on all input → now routes to native `matrixExpm`, dead factory `expm.ts` deleted). **`pow(matrix, n)` FIXED 2026-07-04** (added square-matrix power for non-negative integers via native accelerated matmul; negative/fractional → clear error → async `matrixPower`). **qz flake FIXED 2026-07-04** (root cause: `realSchur` had no 2×2 complex-block deflation, so complex spectra always ran the full 8000-iteration cap after converging — ~1.1s/call → vitest 5s timeout under parallel load; now deflates blocks + stops on a top complex pair: 1100ms→21ms, rotation 354ms→1ms). **GC7/B2 COMPLETE** — all canonical matrix ops verified routed + working. |
| GC8        | **Wire tensor decompositions to the existing `*Wasm` async primitives**                                                         | N6·R4         | M        | **P1**   | `svdWasm`/etc. already exist; tensor imports the sync JS path — mostly wiring                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| GC9        | **`TapedTensor.pow(taped, taped)`** (variable-exponent AD)                                                                      | G4a           | S        | **P2**   | Only genuinely-open infra item; ~30–40 LOC; adjoints specified                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| GC10       | **`acsc`/`asec`/`acot` BigNumber path** (match `csc`/`sec`/`cot`)                                                               | G1e           | trivial  | **P2**   | Closes an internal inconsistency at near-zero cost                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| GC11       | **Decomposition-factor + CAS-sympy + units external-table oracles**                                                             | G3c·G3d·G3e   | M+       | **P2**   | Trust-hardening: factors/symbolic/unit-constants tested only self-referentially                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| GC12       | **`compat`: make `config` drive behavior · widen `functions.d.ts` · add `chain`**                                               | N4·N5·R5      | M        | **P2**   | `config()` is inert; type defs frozen at ~22 of 665 fns; no fluent `chain` API                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| GC13       | **Workbook `tensor`/`export` cell support (or parse-time reject) + B2 regression tests**                                        | N8·N9·R6      | S        | **P2**   | Both cell types declared but throw; B2 stub-capture + SparseMatrix.map have no asserting test                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| GC14       | **Transparent size-based parallel dispatch for FFT/`numeric` + consolidate threshold mechanisms**                               | N7·R7·item 7  | M        | **P3**   | FFT still parallel-only-named; `numeric` unaccelerated; `ThresholdDispatcher` orphaned vs `ComputePool.shouldParallelize`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| GC15       | **`functions/`↔`autograd` AD bridge (or document the boundary as intentional)**                                                 | N10·R8·item 6 | L        | **P3**   | `grad` can't flow through any `functions/` op or `evaluate`; native AD is rich but walled off                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| GC16       | **Broaden `statistics`/`round`/`floor`/`ceil`/`fix`/`sign`/`gcd`/`atan2` type signatures**                                      | G1c·G1d       | variable | **P3**   | Parity ratchet; statistics breadth is partly a deliberate Float64Array trade-off                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |

**Recommended sequencing.** P0 first — GC1 (silent correctness) and GC2 (cheap, self-perpetuating doc gap) are both ~½-day; GC3 extends the existing oracle harness and closes the biggest untested numeric surface. Then P1 parity/accel (GC4 trivial; GC5/GC7 are the flagship feature + the surviving severe bridge gap; GC6/GC8 reuse machinery that already exists). P2/P3 are consistency, trust-hardening, and architectural — schedule after the correctness and parity gaps close.

> Two of the highest-value items are **S-effort and address self-perpetuating problems**: GC1 (a cross-variant consistency test stops normalization drift) and GC2 (a generator + CI check stops `functions.md` drift — exactly what `GAP_ANALYSIS` Revision 2 recommended as item 11 but was never built).

Detail — Open Actions items 1–8:

- [x] **Cut a release for the `[Unreleased]` CHANGELOG section.** ✅ Done 2026-05-25.
      Six packages published to npm with matching GitHub Releases: - `@danielsimonjr/mathts-matrix@0.1.3` — determinant parity fix,
      Windows WASM-loader path fix, SHA-384 integrity verification across
      all three load paths, build-script-driven manifest auto-regen. - `@danielsimonjr/mathts-functions@0.2.1` — WASM loader artifact
      filename + path resolution fix. - `@danielsimonjr/mathts-functions@0.2.0` — parallel-execution
      remediation (worker pool kernel loading, Float64Array chunking,
      parallel ops across distribution / special / signal / matrix-decomp
      layers, GPU primitives). - `@danielsimonjr/mathts-parallel@0.2.0` — ComputePool kernels
      (`applyKernel` / `applyKernel2` / `fftBatch`). - `@danielsimonjr/mathts-workerpool@0.2.0` — kernel script loading
      fix, batched-FFT kernel. - `@danielsimonjr/mathts-wasm@0.1.3` and
      `@danielsimonjr/mathts-expression@0.2.0` — version bumps from
      prior workspace changes that hadn't been published yet; published
      in this round to align git tags with npm.

      Commits: `3d218f5` (H-1+H-2), `b507fb7` (0.2.0 release), `4e390e8`
                          (S-1+B-6), `d795846` (B-1+B-2), `31a4893` (matrix 0.1.3 + functions
                          0.2.1 release).

- [x] ✅ (verified gone 2026-07-05) **Delete the npm token copy in Dropbox-synced folder.**
      `C:\Users\danie\Dropbox\Github\npm_key.txt` still holds the
      automation token in plaintext. Tokens in cloud-synced folders are
      a leak risk — anyone with Dropbox session access reads it. The
      token is now in `~/.npmrc`, `Mathts/.npmrc` (gitignored), and the
      persistent `NPM_TOKEN` env var, so the Dropbox copy is fully
      redundant. Run `Remove-Item C:\Users\danie\Dropbox\Github\npm_key.txt`.

- [x] ✅ (verified 2026-07-05 — bak files + Dropbox copy all gone) **Consolidate npm token storage to one source of truth.**
      Same token currently lives in three places: - `~/.npmrc` (literal, user-scope) - `Mathts/.npmrc` (literal, project-scope, gitignored) - `NPM_TOKEN` env var (persistent, user-scope, set 2026-05-25)

      Token rotation later means touching all three. Recommended:
                          keep `NPM_TOKEN` env var as canonical, change `~/.npmrc` to
                          `//registry.npmjs.org/:_authToken=${NPM_TOKEN}` (npm 7+ expands
                          `${VAR}` syntax), delete `Mathts/.npmrc` (project-scope file is
                          gitignored but redundant — user-scope already covers it).

- [x] ✅ (verified gone 2026-07-05) **Delete stale `.npmrc.bak-*` files.** Created 2026-05-25 when
      rotating from the revoked token to the working one: - `C:\Users\danie\.npmrc.bak-20260525-141127` - `C:\Users\danie\Dropbox\Github\Mathts\.npmrc.bak-20260525-141201`

      Both contain revoked tokens — useless for auth but still
                          token-shaped material. Safe to delete.

- [x] **Mathematical-correctness audit (external-oracle pass).** ✅ Done
      2026-06-29. The 2026-05-25 audit (`BUG_AUDIT_2026-05-25.md`) flagged
      this as the largest gap: tests pass, but they only verify "what we
      computed" matches "what we expected" — neither side checked against a
      known-good oracle. **Result: no discrepancies.** 41 functions ×
      1420 seeded random cases compared against an _independent_ oracle
      (mpmath dps=50 / scipy.special / numpy, separate implementation
      lineage). Coverage spanned all the requested categories — special
      functions (gamma/digamma/erf*/beta/Bessel J,Y,I,K/Airy/zeta/elliptic
      K,E/Ei/regularized incomplete gammas), branch-sensitive elementary
      (expm1/log1p/cbrt/hypot/atan2), exact combinatorics, statistics
      (mean/std/var/median/quantile/mad/corr), FFT, and the WASM
      decomposition kernels (det/norm/singularValues/eigvals). 39/41 at
      ≤~1e-14 max rel.err; `besselK`/`besselY` at ~1e-9/1e-11 only in the
      large-argument cancellation regime (correct to representable
      precision). Two first-run flags (`eigvals` spectrum ordering,
      `cbrt` negative-input branch) were confirmed **harness artifacts,
      not MathTS bugs**, and corrected in the oracle/comparator before the
      clean re-run. Full write-up: `MATH_CORRECTNESS_AUDIT_2026-06-29.md`.
      Reproducible harness committed at `tools/math-correctness-audit/`
      (add one `reg(...)` line per future function). *Units were not
      separately audited — the units package re-exports core and has no
      numeric kernel of its own; probability distributions are covered via
      `gammainc`/`gammaincp`/`erf` which back the CDFs.\*

- [x] ✅ **ALL CLOSED 2026-07-05** **Address the audit B-3 through B-9 findings** — ⚠ TRIAGED 2026-07-05: **B-3 ✅ FIXED 2026-07-05** (dead `lib/wasm` fallback → package-root-aware `defaultWasmLocation()` in all 3 loaders; browser branch now bundle-relative; tarballs verified shipping the binary) **+ B-4 ✅ FIXED 2026-07-05** (fullMatrices implemented — option was accepted-but-ignored; both skips unskipped with orthonormality pins, SVD suite 0 skips) **+ B-5 ✅ CLOSED 2026-07-05** (all 61 drift commits audited — `docs/roadmap/UPSTREAM_FIX_AUDIT_2026-07-05.md`; groebnerBasis + eliminate were FAKES → rewritten on real Buchberger/elimination-ideal machinery; laplacian validated; astronomical/nautical/typography units + prefix fix ported to core Unit; 7 functions audited clean); B-7 ✅ (turbo 2.9.18, `npm audit` = 0 vulns), B-8 ✅ moot (the AssignmentNode FIXME no longer exists), B-9 ✅ moot (the Unit merge made `core/src/types/unit/Unit.ts` the LIVE implementation). B-3 has fresh evidence: the 2026-07-04 flake-hunt log caught expression falling back to JS on `ENOENT …\Github\lib\wasm\mathts-as.wasm` — the legacy `../../../lib/wasm` fallback path in `matrix/src/backends/WasmLoader.ts:701`. Open after the
      mathematical-correctness pass. Per `BUG_AUDIT_2026-05-25.md`: - **B-3 (medium):** Cross-package WASM dist-hop — `matrix/dist/`
      consumers (functions, expression, compat) see wrong relative
      path. Needs a build-pipeline change (copy `lib/wasm/*.wasm`
      into `matrix/dist/wasm/` during build). - **B-4 (medium):** Three SVD `it.skip` cases at
      `matrix/tests/decomposition/svd.test.ts:180,461,480` —
      tall-matrix, 5x5 stability, 4x6 transpose handling. - **B-5 (medium):** 35 commits of mathjs upstream drift
      (including "6 CRITICAL, 6 HIGH" PR-review fixes); audit
      which apply to MathTS-synced code. - **B-7 (low):** `npm audit fix` for the `turbo` < 2.9.14
      dev-dep advisories (CSRF + Yarn Berry LCE). - **B-8 (low):** Resolve or document the `?matrix` FIXME at
      `expression/src/node/AssignmentNode.ts:12`. - **B-9 (informational):** Decide whether to delete
      `core/src/types/unit/Unit.ts` (dormant, `@ts-nocheck`'d).

- [x] **Fix tensor test timeout regression.** ✅ Already fixed (verified 2026-07-04):
      `contraction-sequence.test.ts` uses `it('…', { timeout: 30_000 }, …)` (Vitest 4 API)
      and the assertion is now the CI-tolerant "without hanging"; tensor suite runs green.
      (Stale entry — original text kept below for provenance.)
      Surfaced during the
      2026-05-25 release verification.
      `tensor/tests/contraction-sequence.test.ts:304` —
      `'completes a 16-tensor exact DP in under 10 seconds'`. The test
      asserts `elapsed < 10_000ms` but vitest's default test timeout is
      `5000ms`. On this machine the contraction consistently takes
      ~5.7s, so vitest kills the test at 5s before the assertion can
      run. Two-line fix: raise that test's per-test timeout above its
      ~5.7s runtime by passing `{ timeout: 15_000 }` as the third
      argument to `it(...)`. Pre-existing bug, not introduced by any
      recent change.

- [x] **Add a browser smoke test for the WebGPU paths.** ✅ LANDED
      via Wave-6 Slice 6.5 (`3aac312`). `@vitest/browser` +
      Playwright wired at repo root, `vitest.config.browser.ts`
      gated to `*.browser.test.ts`, `functions/tests/gpu-kernels/gpu-smoke.browser.test.ts`
      verifies `gpuMatmul` on 4×4 input matches the CPU reference
      within float32 precision (falls back to CPU when no WebGPU
      adapter), CI job runs the suite on a Mesa lavapipe runner.

- [x] **Function & auxiliary-function gaps** — see proposal at
      [`docs/roadmap/FUNCTION_GAPS.md`](docs/roadmap/FUNCTION_GAPS.md).
      All three slices LANDED in commit `1bfad1e`.

      | Slice | Deliverable                                                                                | Owner   | Status     |
                          | ----- | ------------------------------------------------------------------------------------------ | ------- | ---------- |
                          | 1     | `TapedTensor` reductions (`sum`/`mean`/`max`/`min`/`prod`/`norm`) + elementwise math (`log`/`exp`/`sin`/`cos`/`tan`/`sqrt`/`square`/`pow`/`reciprocal`/`abs`) AD | autograd | ✅ 1bfad1e |
                          | 2     | `typed/complex.ts` (`arg`/`conj`/`im`/`re`) + `typed/set.ts` (10 set ops) promotion         | functions | ✅ 1bfad1e |
                          | 3     | Tensor decomposition wrappers (`tensorQr` / `tensorLU` / `tensorCholesky` / `tensorEig`)    | tensor  | ✅ 1bfad1e |

                          Per-slice engineering notes worth keeping:
                          - Slice 1 surfaced a real pre-existing build break: the AD
                            methods had been drafted in an earlier landing without the
                            two helpers (`_resolveAxes` / `_rowMajorStrides`) they
                            called, plus a `mean()` reduce callback with implicit
                            `any`. The Slice-1 fix wires the helpers and types in.
                          - Slice 1 chose deliberate adjoint semantics on edge cases:
                            prod with multiple zeros uses prefix/suffix products
                            (single-zero and multi-zero cases differentiate
                            correctly), max/min tie-break first-wins, abs subgradient
                            at exact 0 = 0, norm p='inf' scatters dY to the unique
                            max-abs index.
                          - Slice 2 matched the bitwise+logical factory-collision
                            pattern from commit 2a141d4: 14 `export` keywords stripped
                            from `factories/index.ts` (factoryScope wiring kept), two
                            factory-tier tests (factories-leaf, factories-final)
                            repointed to the new typed/ imports.
                          - Slice 3 found `matrix/src/operations/qr.ts` already
                            present but not re-exported — fixed by adding one line to
                            `matrix/src/operations/index.ts`. LU and Cholesky are
                            inlined inside their tensor wrappers because the matrix
                            package doesn't have public primitives for them; flagged
                            as a future cleanup slice. Eig delegates to matrix; the
                            `symmetric: true` option symmetrises the input first so
                            the matrix primitive's internal symmetric path picks the
                            stable real-eigenvalue routine.

                          Cumulative test deltas this landing:
                            tensor:    179 → 215 tests (+36 across 16 files)
                            autograd:   29 →  92 tests (+63 across 7 files)
                            functions: 1,774 → 1,865 tests (+91 across 53 files)

                          Future cleanup tracked (not regressions — internal de-duplication):
                            - Refactor `tensor/src/operations/random.ts` to call the now-
                              exported `matrix.qr` instead of its inline Gram-Schmidt.
                            - Promote the inlined Doolittle LU and right-looking
                              Cholesky in `tensor/src/operations/{lu,cholesky}.ts` to
                              proper `matrix/src/operations/{lu,cholesky}.ts` primitives.

                          Out of scope per the proposal §4: `TapedTensor.divide`/`sub`/
                          `tensordot`/`svd`/`eig`, promotion of `probability`/`relational`/
                          `unit`/`string`, acceleration of `algebra`/`integration`/
                          `hypothesis`, sparse-tensor decompositions.

- [x] ✅ (consumed by Wave 5, all 15 slices landed — polyFit/interp/window/sort/lgamma/sampling/centrality/CAS etc.) **WASM / Worker promotion playbook** — see
      [`docs/roadmap/FUNCTION_GAPS_AUDIT.md`](docs/roadmap/FUNCTION_GAPS_AUDIT.md)
      §B.1 (WASM-route, 14 candidates) and §B.2 (Worker-route, 9
      candidates). Each row is dispatch-ready: it names the specific
      `typed/<file>.ts` exports, the suggested kernel (with explicit
      "reuse existing" markers where the WASM kernel library already has
      the primitive), the starting-point `minElements` threshold, and the
      effort estimate. The procedure in §B.4 lifts the bitwise WASM
      port pattern into a 7-step checklist so the next contributor
      doesn't have to reverse-engineer it. Worth picking off slice-
      sized chunks in the order suggested by §D rank rows 7, 8, 10,
      10b, 10c (the entries with B-class lineage).

- [x] ✅ (all tiers landed; 3.10c-2's Airy shipped via the Phase 6 AS fix — G2 closure verified 39/39 execute wasm) **Gap-closure proposal — implementation plan dispatched** —
      design at [`docs/roadmap/GAP_CLOSURE_PROPOSAL.md`](docs/roadmap/GAP_CLOSURE_PROPOSAL.md).
      Operationalises the audit's §D sequencing table into 4 tiers
      with concrete file lists and slice boundaries:

      **Tier 1 (parallel, 5 agents, disjoint scopes) — ✅ ALL LANDED:**
                          - [x] **Slice 1.1** ✅ `4462f69` — `TapedTensor.divide` +
                                `TapedTensor.sub`. 10 new tests in
                                `tape-elementwise-ad.test.ts` (forward, backward, fd-check,
                                chained graphs, aliased self-division → gradient = 0).
                                autograd: 92 → 103 tests.
                          - [x] **Slice 1.2** ✅ `7fe73b7` — `typed/relational.ts` promotion.
                                7 ops (`deepEqual`/`unequal`/`compareNatural`/`compareText`/
                                `compareUnits`/`equalScalar`/`equalText`); 60 new tests.
                                functions: 1865 → 1925 tests.
                          - [x] **Slice 1.3** ✅ `fe40938` — `ComputePool.divide`.
                                No new kernel needed — `elementwiseChunk` already covered
                                `'divide'`. 3 new tests (1M-element correctness, threshold
                                fallback, mismatched-length rejection).
                          - [x] **Slice 1.5** ✅ `c0df3dd` — Promote LU + Cholesky to matrix
                                primitives. NEW `matrix/src/operations/{lu,cholesky}.ts`;
                                tensor wrappers delegate (parity derived from permutation
                                cycle structure). 22 new matrix tests; 16 existing tensor
                                tests still pass through delegation.
                          - [x] **Slice 1.6** ✅ `08ce15f` — `bench:tensor` suite. 4 bench
                                files + `npm run bench:tensor` script; 25s full suite.
                                Baseline numbers in `ACCELERATION_BENCHMARKS.md` (e.g.
                                tensorQr 32³ = 3.6 ms/op, contract n=24 = 1639 ms/op,
                                contractNetwork N=12 greedy = 3.7 ms vs exact 17.4 ms).

                          **Tier 2 (follow-up, depends on Slice 1.5) — ✅ LANDED:**
                          - [x] **Slice 2.4** ✅ `70217b7` — `tensorPinv` + `tensorSolve` +
                                `tensorKron`. NEW `tensor/src/operations/{pinv,solve,kron}.ts`
                                composing on the public `matrix.lu`/`matrix.svd` from Slice
                                1.5. `tensor`: 215 → 264 tests (+49). functions.md / .html
                                Linear-Algebra Details bullets now cross-reference the
                                rank-N tensor equivalents.

                          **Tier 3 (WASM-route, sequenced one at a time):**
                          - [x] **Slice 3.7** ✅ `6520a76` — `typed/algebra.ts` polynomial
                                WASM ports. NEW AssemblyScript kernels in
                                `assembly/src/poly.ts`
                                (`poly_mul_f64` + `poly_div_mod_f64`), bridge at
                                `WASM_POLY_THRESHOLD = 256` coeffs; wires into `polymul`,
                                `polynomialGCD`, `polynomialLCM`, `polynomialQuotient`,
                                `polynomialRemainder`. 22 new tests; manifest regenerated.
                                (`discriminant`/`resultant` deferred — will reuse the new
                                div-mod kernel + Sylvester-fill in a follow-up.)
                          - [x] **Slice 3.8** ✅ `64c6168` — `typed/integration.ts` worker
                                dispatch. All four ops async; `gaussQuad`/`romberg` offload
                                dot/sum at ≥ 64 sub-intervals (integrand stays main-thread,
                                only the post-eval reduction goes to workers); NEW
                                `trapzF64`/`simpsonF64` Float64Array overloads at ≥ 65,536
                                samples. Integrand-bench in
                                `tools/benchmark/parallel/integration.bench.ts`.
                          - [x] **Slice 3.10** ✅ `fad8324` — `typed/hypothesis.ts` worker
                                dispatch. All 4 tests async at ≥ 4,096 samples.
                                `chiSquareTest` fully worker-routed (strongest win);
                                KS/MW/SW keep sort on main thread (no `wasm.sortF64` yet),
                                offload post-sort stats. Custom-CDF KS bypasses route.
                                20 new tests in `typed-hypothesis-parallel.test.ts`.
                          - [x] **Slice 3.10b** ✅ `ec7363b` — `typed/interpolation.ts`
                                tridiag-solve WASM. NEW AssemblyScript `tridiag_solve_f64`
                                kernel + bridge at threshold = 1024 unknowns. `cubicSpline`
                                wired (refactored to build explicit (n-1)×(n-1) tridiag
                                system). **Finding:** `pchip`/`akima` use Fritsch-Carlson /
                                Akima analytic slopes (no tridiag), so this bridge is
                                cubicSpline-only — audit B.1 entry updated to reflect.
                                18 new tests; manifest regenerated.
                          - [x] **Slice 3.10c-1** ✅ `572363f` — Bessel WASM only.
                                6 AssemblyScript functions
                                (`bessel_j0/j1/jn/y0/y1/yn_f64`) delegating to scalar NR
                                §6.5 implementations already in the special-functions kernels.
                                Bridge at `WASM_SPECIAL_THRESHOLD = 1024`; AS-suffix probe
                                wired (forward-compat for 10c-2). 34 new TS + 8 WASM tests.
                                Precision: J ~1e-7, Y near x=1 ~5e-4 (NR algorithm limits);
                                WASM↔JS agreement 1e-14 (bit-identical algorithm path).
                          - [x] ✅ (shipped: Phase 6 truncation-cap fix, AS↔JS ≈4e-16; G2 closed 2026-07-04) **Slice 3.10c-2 (deferred)** — Airy `Ai`/`Bi` WASM kernels
                                + AssemblyScript parity port for Bessel. Bridge already has
                                the `_as`-suffix probe wired; only the AS module + Airy
                                implementation are missing. Blocked on consumer demand; Airy
                                needs asymptotic expansion at large |x| (different from
                                Bessel's series + recurrence path). See
                                [`docs/roadmap/GAP_CLOSURE_PROPOSAL.md`](docs/roadmap/GAP_CLOSURE_PROPOSAL.md#slice-310c-2--todo-deferred).

                          **Tier 4 (deferred, awaiting consumer pressure or blockers):**
                          ranks 9 (probability dedup audit needed), 11 (Tensor.slice
                          family), 12 (TapedTensor decomposition AD), 13 (typed/string.ts),
                          14 (typed/unit.ts — blocked on Unit type in core).

- [x] ✅ (all slices landed) **Wave 4 gap-closure (audit refresh follow-up)** — design at
      [`docs/roadmap/GAP_CLOSURE_PROPOSAL_WAVE4.md`](docs/roadmap/GAP_CLOSURE_PROPOSAL_WAVE4.md).
      Operationalises the §D Tier-4 ranks + §C cross-cutting items + 3.10c-2 sub-slice into 9 actionable slices across three
      implementation tiers:

      **Wave 4 Tier 1 (parallel, 5 disjoint agents) — ✅ ALL LANDED:**
                          - [x] **Slice 4.1** ✅ `73e6ca9` — `ComputePool.pow` + `.sign` +
                                `.tensordot`. `pow`/`sign` reuse the generic kernels;
                                `tensordot` got a new `tensordotChunk` worker kernel.
                                `pow` threshold = `'never'` (overhead dominates),
                                `tensordot` = 8 K contracted-axis volume. `parallel`:
                                342 → 355 tests (+13).
                          - [x] **Slice 4.2** ✅ `8b357cc` — `matrixPinv` via full SVD +
                                `rcond·max(S)` threshold (default 1e-10). Exported as
                                `matrixPinv` (alias to avoid the `pinv` name collision
                                with `svd.ts`). 14 new tests; matrix: 556 tests.
                          - [x] **Slice 4.3** ✅ landed via Slices 4.1 + 4.2 (parallel
                                scope-creep, but verified correct). 47-LOC inline
                                Gram-Schmidt `thinQR()` replaced by 9-LOC
                                `thinQViaMatrixQr()` delegation; 2 new orthogonality
                                tests landed in 4.2's commit. tensor: 266 → 268 tests.
                          - [x] **Slice 4.4** ✅ `8af250b` — `typed/string.ts` promotion.
                                5 ops (`bin`/`hex`/`oct`/`format`/`print`); 39 new
                                tests. functions: 2035 → 2093 (+58). Surfaced
                                sign-magnitude vs two's-complement convention finding
                                (mathjs uses sign-magnitude unless `wordSize` is passed)
                                + BigNumber `instanceof` vs `isBigNumber` duck-test
                                mismatch.
                          - [x] **Slice 4.5** ✅ `6e9f9c0` — polynomial WASM follow-up:
                                `discriminant` + `resultant` via Sylvester-matrix det.
                                NEW AssemblyScript kernels (~205 LOC) at
                                `WASM_POLY_THRESHOLD = 256`. 18 new tests across 3
                                suites. Manifest regenerated; wasm-integrity 5/5.
                                Sign-convention surprise: the existing typed-layer
                                Sylvester ordering gives +2 (not -2 as in the spec's
                                worked example) for `Res(x+1, x-1)`; tests match the
                                existing implementation.

                          **Wave 4 Tier 2 (parallel, 2 disjoint agents) — ✅ ALL LANDED:**
                          - [x] **Slice 4.6** ✅ `43f45a1` — `typed/probability.ts` dedup
                                audit + selective promotion. 8 of 12 promoted
                                (`bernoulli`, `combinations`, `combinationsWithRep`,
                                `multinomial`, `permutations`, `pickRandom`, `random`,
                                `randomInt`); 4 skipped because already reachable via
                                factory surface (`factorial`, `gamma`, `lgamma`,
                                `kldivergence`). 57 new tests; functions: 2093 → 2150.
                                Notable finding: `bernoulli` (nth Bernoulli number) ≠
                                `bernoulliPMF` already in distributions.ts — same name
                                different math.
                          - [x] **Slice 4.7** ✅ `13eda2f` — Tensor indexing primitives,
                                core 4 (`slice`/`gather`/`stack`/`concatenate`). NEW
                                `tensor/src/operations/{slice,gather,stack,concatenate}.ts`.
                                Gather axis-label semantics: primed via existing
                                `Index.prime()` (same id, primeLevel+1) so the primed
                                axis cannot auto-contract with the original. 57 new
                                tests across 4 files; tensor: 266 → 323.
                                `scatter`/`pad`/`roll`/`flip` remain deferred to a
                                future Slice 4.7b sub-slice.

                          **Wave 4 Tier 3 (sequential, design-heavy) — ✅ ALL LANDED:**
                          - [x] **Slice 4.8** ✅ `fd81cd8` — `TapedTensor.tensordot` +
                                `.svd` + `.eig({symmetric:true})` reverse-mode AD. Opus
                                agent. References: Townsend (2016), Magnus & Neudecker
                                (1999), PyTorch source. Repeated-value subgradient mask
                                at `REL_TOL = 1e-10`. autograd: 103 → 136 tests (+33).
                                Non-symmetric `eig` AD still deferred (complex eigenvals).
                          - [x] **Slice 4.9** ✅ `276a75b` — Airy `Ai`/`Bi` WASM + full
                                AssemblyScript Bessel parity (closes 3.10c-2). Scalar
                                Airy implemented from scratch: power series for
                                `|x| ≤ 4.5`, 7-term asymptotic for larger (DLMF §9.2 +
                                §9.7); ~1e-7 relative error. AS port full — no 4.9b
                                split needed. `Bi`'s large-negative-x phase
                                (`θ = ζ + π/4` vs Ai's `θ = ζ − π/4`) was the
                                precision-sensitive design call; verified against DLMF.
                                functions: 2150 → 2171 tests (+21).

                          **Tier 4 deferred (rolled into Wave 5):**
                          - [x] ✅ (landed as Slice 5.15 `8131212`; fully superseded by the 2026-07-04 Unit MERGE) **Slice 4.10** — `typed/unit.ts` (rank 14).
                          - [x] ✅ (consumed by Wave 5) **B.1 / B.2 playbook backlog** — 8 WASM-route + 7
                                worker-route candidates from
                                [`FUNCTION_GAPS_AUDIT.md §B.1`](docs/roadmap/FUNCTION_GAPS_AUDIT.md#b1-wasm-route-playbook--pure-js-functions-worth-porting-to-a-wasm-kernel)
                                and §B.2. Future wins awaiting consumer pressure; not
                                dispatched in this wave. Includes the Sylvester-fill
                                follow-up for B.1 row 2 (now closed by Slice 4.5),
                                `polyFit`/`chebyshevFit`/`legendreFit` WASM, lagrange/
                                newton-interp WASM, histogram/quantile sort WASM,
                                distribution-pdf WASM, signal spectral-windowing WASM,
                                geometry hull/Delaunay WASM, matrix-function evaluator
                                wiring; worker-route fan-outs for integration sub-
                                intervals, hypothesis bootstrap, CAS K-fold CV, batch
                                sampling, distribution closure-pdf, CAS batch ops,
                                graph-centrality restarts.
                          - [x] **WebGPU browser smoke test** — ✅ Wave-6 Slice 6.5
                                (`3aac312`). Playwright + `@vitest/browser` wired,
                                `gpuMatmul` 4×4 smoke test green on Mesa lavapipe CI
                                runner.

- [x] ✅ (all 15 slices landed incl. 5.15 core Unit) **Wave 5 gap-closure (B.1/B.2 backlog)** — design at
      [`docs/roadmap/GAP_CLOSURE_PROPOSAL_WAVE5.md`](docs/roadmap/GAP_CLOSURE_PROPOSAL_WAVE5.md).
      Picks up the 8 WASM-route + 7 worker-route candidates from
      the audit §B.1 / §B.2 plus the deferred sub-slices 4.7b
      (scatter/pad/roll/flip), non-symmetric eig AD, and the core
      Unit type that unblocks rank 14. 15 slices total across 5
      tiers:

      **Wave 5A Tier 1 (parallel, 4 disjoint agents) — ✅ ALL LANDED:**
                          - [x] **Slice 5.1** ✅ `09eadea` — Tensor scatter/pad/roll/flip.
                                4 new ops + 56 tests. tensor: 323 → 379. Notable: `roll`
                                uses double-mod-plus-dim for branchless negative-shift
                                handling; `pad` reflect mode excludes the boundary
                                element (matching NumPy); `scatter` reduce='add' is
                                order-dependent for duplicate indices (documented).
                          - [x] **Slice 5.2** ✅ `0cef320` — Promote pinv/cond/norm2/
                                normFro/lowRankApprox/singularValues to typed/. Wired
                                pinv to the DenseMatrix-based `matrixPinv` (Option A).
                                `cond` collision with existing typed/numeric.ts export
                                resolved via explicit barrel-level re-export override.
                                +27 tests; functions: 2171 → 2229 (incl. parallel slice
                                additions).
                          - [x] **Slice 5.10** ✅ `6b78c31` — typed/integration.ts
                                sub-interval worker fan-out. Added `workerCount` opt
                                with closure-stringification path; allow-list heuristic
                                accepts Math.* + parameter name only (rejects outer-
                                scope closures, async closures). New `integrateChunk`
                                worker kernel (returns scalar, not Float64Array). +14
                                tests.
                          - [x] **Slice 5.11** ✅ `9f74b1e` — typed/hypothesis.ts
                                bootstrap helper. `bootstrap: N` + `bootstrapSeed` opts
                                on all 4 tests; mulberry32 PRNG for reproducibility.
                                Resampling schemes: chiSquare = multinomial with
                                replacement; KS/Shapiro = parametric bootstrap; MW =
                                permutation (Fisher-Yates). +17 tests.

                          **Wave 5B Tier 2 (sequential WASM, 4 slices) — ✅ ALL LANDED:**
                          - [x] **Slice 5.3** ✅ `098656e` — ellipticK/E via AGM; +28
                                TS + 9 WASM tests.
                          - [x] **Slice 5.4** ✅ `f537a56` — polyFit/chebyshevFit/
                                legendreFit via Vandermonde + inlined Householder QR
                                (~170 LOC AS + ~170 LOC bridge);
                                +18 tests.
                          - [x] **Slice 5.5** ✅ `2b273a1` — lagrange/newtonInterp
                                divided-difference WASM. Existing lagrangeInterp was
                                direct-Lagrange (not Newton); preserved as below-
                                threshold path; new newtonInterp export. +14 tests.
                          - [x] **Slice 5.6** ✅ `2d0ebfa` — applyWindow + welchPSD +
                                bartlettPSD + multiTaperPSD + goertzel + chirpZTransform
                                (full 5-kernel module). welch/CZT use an FFT helper.
                                +25 TS + 8 WASM tests.

                          **Wave 5C Tier 3 (sequential larger/design, 3 slices) — ✅ ALL LANDED:**
                          - [x] **Slice 5.7d** ✅ `5a0ca7c` — wasm.sortF64/argsortF64/
                                rankF64 + full consumer wiring (full slice, no sub-split).
                                Wires statistics + hypothesis + geometry hull. +54 tests.
                          - [x] **Slice 5.8** ✅ `8872e4b` — lgamma_f64 array kernel +
                                4 distribution-pdf wirings. +52 tests.
                          - [x] **Slice 5.9a** ✅ `ca08c12` — matrixExpm (Higham Padé-13),
                                matrixLogm (GL-16 quadrature), matrixSqrtm (Newton from
                                Y_0 = I). +30 matrix tests + 13 typed-dispatch tests.
                                Slice 5.9b deferred for complex/defective cases.

                          **Wave 5D Tier 4 (parallel worker-route, 3 disjoint agents) — ✅ ALL LANDED:**
                          - [x] **Slice 5.12** ✅ `effc15e` (co-landed with 5.13) —
                                distribution batch sampling >= 100K. New sampleChunk
                                worker kernel. SplitMix64 seed-splitting. 5 distributions.
                                +12 tests.
                          - [x] **Slice 5.13** ✅ `effc15e` — graph centrality restarts
                                (Option B Promise.all). pageRank + betweenness +
                                eigenvector. +18 tests.
                          - [x] **Slice 5.14** ✅ `444fec4` — CAS batch fan-out via
                                mapChunk + eval. cas-prefixed names to avoid factory
                                collision. +13 tests.

                          **Wave 5E Tier 5 (Opus, single big slice) — ✅ LANDED:**
                          - [x] **Slice 5.15** ✅ `8131212` — core Unit type + typed/unit.
                                Closes rank 14. 7-D SI dimensional vector, canonical-value
                                invariant, recursive-descent parser, prefix-ambiguity
                                via plain-match-first + longest-prefix-split, temperature
                                offsets per-atom standalone only. +53 core + 15 typed
                                tests. Differences from mathjs's Unit class documented.

- [x] **Wave 6 gap-closure (final cleanup) — ✅ COMPLETE (2026-05-24).**
      Design at [`docs/roadmap/GAP_CLOSURE_PROPOSAL_WAVE6.md`](docs/roadmap/GAP_CLOSURE_PROPOSAL_WAVE6.md).
      Picked up the 5 forward-tracked items remaining after Wave 5
      closed the audit's main body. **All 5 slices LANDED**; with
      this wave the entire `FUNCTION_GAPS_AUDIT.md` roadmap is fully
      closed. Manifest fix in commit `dc5c050`; AS Carlson parity
      wiring + roadmap-doc closures in commit `28e50ec`.

      **Wave 6A Tier 1 (parallel, 3 disjoint agents) — ✅ ALL LANDED:**
                          - [x] **Slice 6.1** ✅ `d0466b3` — Slice 5.9b: full Higham
                                Schur-based logm/sqrtm for general matrices (complex
                                eigenvalues, defective Jordan blocks). NEW
                                `matrix/src/operations/schur.ts` exposing public Schur
                                primitive (Francis QR-with-double-shifts). Extended
                                `logm.ts` (Schur-Padé Algorithm 11.10) + `sqrtm.ts`
                                (Björck-Hammarling Algorithm 6.3 by direct back-
                                substitution on the upper-triangular recurrence).
                                +19 matrix tests covering complex / defective / repeated
                                eigenvalue cases, all within `1e-10` of SciPy reference.
                          - [x] **Slice 6.2** (Opus) ✅ `048e9e1` — Non-symmetric
                                `TapedTensor.eig` AD. Lifts the symmetric-only
                                restriction from Slice 4.8. General-case adjoint
                                `dA = V^{-T} · (E ∘ (V^T · dV) + diag(dλ)) · V^T` per
                                Townsend (2016) §4 / Magnus & Neudecker §10.6.
                                Near-degenerate masking at `REL_TOL = 1e-10`; clean
                                throw on defective inputs when `cond(V) > 1e14`. +13
                                autograd tests (FD verification at 5 well-conditioned
                                inputs + chained-graph + defective error path).
                          - [x] **Slice 6.5** ✅ `3aac312` — WebGPU browser smoke test
                                infrastructure. `@vitest/browser` + `playwright`
                                installed at repo root; NEW `vitest.config.browser.ts`
                                gated to `*.browser.test.ts`; NEW `functions/tests/
                                gpu-smoke.browser.test.ts` verifies `gpuMatmul` on 4×4
                                input matches CPU reference within float32 precision
                                (transparent CPU fallback when no adapter); CI job
                                installs Mesa lavapipe (`apt-get install
                                mesa-vulkan-drivers libegl1`) and runs `npm run
                                test:browser`. Closes the "WebGPU browser smoke test"
                                forward-tracked item that was carried in 🎯 Open
                                Actions since the original audit.

                          **Wave 6B Tier 2 (sequential WASM, 2 slices) — ✅ ALL LANDED:**
                          - [x] **Slice 6.3** ✅ `bba468b` — `convexHull3D` WASM via
                                incremental QuickHull-3D (Barber, Dobkin, Huhdanpaa
                                1996). NEW `convex_hull_3d_wasm(pts_ptr, n, faces_ptr)
                                -> i32` AssemblyScript kernel; new `convexHull3D` typed
                                export. Threshold
                                ≥ 1024 points. +18 hull-3D tests (tetrahedron, cube,
                                cospherical sample, degenerate co-planar fallback).
                          - [x] **Slice 6.4** ✅ `2be52f9` — Carlson R-forms
                                (`carlsonRC`/`RD`/`RF`/`RJ`) + incomplete elliptic
                                integrals (`ellipticF`, `ellipticEIncomplete`,
                                `ellipticPi`) WASM. Quadratically convergent and
                                branch-cut-free per Carlson (1995), NR §6.11, DLMF §19.
                                Threshold ≥ 1024 samples. AssemblyScript WASM kernels (AS
                                wiring through `assembly/src/index.ts` landed in commit
                                `28e50ec`). +41 tests against DLMF §19.16-19.36 and
                                Abramowitz & Stegun §17 reference values.

                          **Wave 6 cumulative test deltas:**

                          - `functions`: 2,486 → **2,545** (+59 = 18 hull3D + 41 Carlson)
                          - `matrix`: 586 → **605** (+19, Schur + logm/sqrtm extensions)
                          - `autograd`: 136 → **149** (+13, non-symmetric eig AD)
                          - 238 test files total (+2); 6308 tests + 172 WASM integration
                            tests pass / 7 skipped / zero regressions.

                          **Total Wave 6 = 5 slices across 6 commits** (`d0466b3`,
                          `048e9e1`, `3aac312`, `bba468b`, `2be52f9`, `dc5c050` manifest
                          regen + `28e50ec` doc/AS polish). After this wave the entire
                          `FUNCTION_GAPS_AUDIT.md` roadmap is **closed**.

- [x] **CDG bugfix + post-Wave-3 gap-audit refresh** — Ran
      `npx tsx tools/create-dependency-graph/create-dependency-graph.ts --include-tests`
      to check for issues after Wave-1/2/3 landings. Surfaced and
      fixed two pre-existing CDG bugs: - `findReachableFiles` + `detectUnused` only followed
      relative-path edges, not cross-package workspace
      (`@danielsimonjr/mathts-*`) edges. Fixed by adding a
      `workspaceEntryPath(name)` helper and tracing workspace deps
      through to their entry-point file. - Test files weren't fed to `detectUnused` even with
      `--include-tests`. Fixed by parsing tests up-front and
      passing them as a second consumer corpus.

      Resulting counts: unused files 1 → 0; unused exports 406 → 308.
                          The remaining 308 split as 201 type/interface (public-API
                          contracts), 64 functions (incl. bench-only consumers in
                          `tools/benchmark/` which CDG doesn't scan), 42 constants
                          (consumer-tunable thresholds), 3 classes — all legitimate
                          public API. Two genuinely-unconsumed reset helpers
                          (`resetBitwiseWasm`, `resetBesselWasm`) were addressed by
                          adding fallback-suite test calls that exercise them.

                          Gap-audit re-run shows no new gaps. Effective coverage stays at
                          100% (163/163 active files); 0 circular deps; all Wave-1/2/3
                          primitives reach correctly through the now-fixed reachability.
                          See [`docs/roadmap/FUNCTION_GAPS_AUDIT.md §G`](docs/roadmap/FUNCTION_GAPS_AUDIT.md#g-audit-refresh--2026-05-24-post-wave-3)
                          for the full refresh summary.

- [x] **ITensor-parity tensor primitives** — see proposal at
      [`docs/roadmap/ITENSOR_PARITY.md`](docs/roadmap/ITENSOR_PARITY.md).
      All six phases LANDED. Phases 1-3 in commit `a21a844`, Phases
      4-6 in commit `4417836`.

      | Phase | Deliverable                                                                    | Status     |
                          | ----- | ------------------------------------------------------------------------------ | ---------- |
                          | 1     | `Index` value type + `Tensor.contract` (match-by-id)                           | ✅ a21a844 |
                          | 2     | `tensorSvd(t, rowAxes, {maxdim, cutoff})` truncated tensor SVD                 | ✅ a21a844 |
                          | 3     | `randomTensor(shape, {distribution, seed})` constructors                       | ✅ a21a844 |
                          | 4     | `contractNetwork(tensors)` — optimal pairwise-contraction order (DP + greedy)  | ✅ 4417836 |
                          | 5     | `TapedTensor.contract` + `TapedTensor.matmul` — AD over named-index contractions | ✅ 4417836 |
                          | 6     | Tensor arithmetic completeness: reductions (`sum`/`mean`/`max`/`min`/`prod`/`norm`), NumPy broadcasting in `add`/`sub`/`mul`, `tensordot(other, axes)` | ✅ 4417836 |

                          Phase-by-phase engineering notes worth keeping (full detail in
                          the proposal + CHANGELOG):
                          - Phase 1 surfaced the `Index.ts` vs `index.ts` case-sensitivity
                            conflict; the class file is `named-index.ts` to keep
                            `forceConsistentCasingInFileNames` on across the monorepo.
                          - Phase 4's first cut ran the 16-tensor exact DP in ~20 s; the
                            rewrite uses a canonical-index XOR-safe bitmask stored as two
                            30-bit halves in `Int32Array` and runs in 1.66 s. The
                            original O(|A|·|B|) Index-array scan is the fallback path
                            for the rare case of an Index appearing in > 2 tensors.
                          - Phase 5's batched matmul + its VJPs are direct
                            `Float64Array` loop implementations because the `EinsumSpec`
                            format can't express batch dimensions without summing over
                            them.
                          - Phase 6 surfaced a latent crash in `reduceAxes` where
                            `keepDims=true` would construct a Tensor with mismatched
                            `axisLabels.length` vs `shape.length`; fixed by skipping
                            label propagation when `keepDims=true`.

                          Out of scope per the proposal §8: MPS/MPO, DMRG/TEBD/TDVP,
                          fermionic anticommutation, and quantum-number block-sparse storage
                          stay out of `@danielsimonjr/mathts-tensor`; also HDF5 I/O, dtypes
                          beyond Float64, compile-time shape inference in the TS type system.

## 📓 Scientific Workbook (`.mtsw`)

Headless notebook CLI/runtime in the `workbook` package + MathML serialization in
`expression`. The GUI sits on top of the CLI (every GUI op is a CLI op).

**Done — slices 1-10 (all on `main`):**

- [x] **Slice 1** `2031219` — `mtsw run`/`validate`/`graph`; sandboxed MathTS-expression cells, non-transitive deps, boolean `test` cells.
- [x] **Slice 2** `9d978f5` — round-trip `serializeWorkbook` + `strip`/`new`/`run --write` (atomic).
- [x] **Slice 3** `20bb88c` — `--json` read-contract: `describe`/`run --cell`/`capabilities`/`templates` (cycle/BigInt-safe envelope).
- [x] **Slice 4** `70b580e` — cell mutation: `cell add`/`edit`/`rm`/`move`/`rename` (atomic, cycle-rejecting).
- [x] **Slice 5** `d8318f7` — `mtsw serve` (single-doc JSON-RPC/stdio) + incremental re-execution + `functions`/`meta`.
- [x] **Slices 6-7** `b2d83b1`/`d6619c8` — self-contained HTML export: `Node.toMathML()`, charts, `mtsw export`; `equation`+`visualization` cells; `examples/lightspeed.mtsw` (self-verifying c derivation + chart).
- [x] **Slice 8** `97a88c9` — authoring ergonomics: `mtsw import` (JSON/YAML doc), `new --empty`/`-t chart`/`-o`, chart-spec validation, `capabilities` cellSchemas.
- [x] **Slice 9** `4536de4` — refactor `toMathML` to mirror `.toTex` (per-node `_toMathML()` + `utils/mathml.ts`).
- [x] **Slice 10** `331cbf2` — move document renderers (`toHTML`/`toCSS`/`renderChart`/`markdownToHtml`) `expression` → `workbook`; `expression` public surface is now math-serialization only.

**Open:**

- [x] **Published `@danielsimonjr/mathts-expression@0.3.0`** (2026-06-29, release commit `221f7f4`, tag `@danielsimonjr/mathts-expression@0.3.0` + GitHub release) — `Node.toMathML()` + `mathMLDocument`/`mathMLError`/`escapeMathML`/`toMathMLSymbol`. Bumped 0.2.4 → 0.3.0; CHANGELOG + README generator docs; the 2 mixed changesets detangled to workbook-only so only `expression` versioned. Verified live on npm (`dist-tags.latest = 0.3.0`).
- [x] **Workbook package is release-ready** — hold lifted 2026-07-17; `@danielsimonjr/mathts-workbook` is published.
- [x] **Electron GUI** — out of this repo: the CLI/serve/JSON-RPC contract is the GUI backend (`mtsw serve`). A separate Electron shell is a consumer, not a library gap.
- Deferred capabilities (now closed or reclassified):
  - [x] **PDF export** — shipped 2026-07-09.
  - [x] **Markdown** math — shipped 2026-07-09.
  - [x] `ipynb` export · worker-thread run timeout — shipped 2026-07-17.
  - [x] `--expect-hash` · SVG math typesetting — shipped 2026-08-30.
  - [x] mid-run event streaming — executor `on()` / `run -v` / serve events.

## ✅ Completed

- [x] **2026-09-18 doc gates green** - architecture-docs and code-docs gates pass, including ast and parser; prettier pinned to 3.9.8 so this file no longer reflows on commit.

### 2026-07-09 session — Export-formats expansion (published)

- [x] **plot@0.3.0** — Node-only `./render` subpath: `renderToFile` (SVG→PNG/PDF via rsvg-convert/resvg) + `latexToPdf` (LaTeX/TikZ→PDF via pdflatex/tectonic). External-tool bridge, **zero bundled deps**, main entry stays browser-safe. **Security: LaTeX shell-escape OFF by default** (opt-in via unsafe `shellEscape`), caught by automated review and fixed before publish.
- [x] **expression@0.6.0** — `Node.toMarkdown()` (display/inline math over `toTex`) + `Node.toDOT()` (Graphviz digraph of the AST via `traverse`).
- [x] **workbook** (internal 0.1.8) — `toDOT(graph)` + `mtsw graph -f dot`; `export --format json` (executed run report); `toPDF` + `export --format pdf` (reuses plot `latexToPdf`; charts as native TikZ).
- [x] Dependency-consistency republishes: `functions@0.16.1`, `ast`/`evaluator@0.1.10`, `parser@0.1.11`. Subagent-driven (7 tasks + hardening + 2-Minor fix wave, opus final review READY). All 6 verified live on npm.

### 2026-07-08/09 session — LaTeX output (published)

- [x] **plot@0.2.0** — scene + pluggable backend refactor; `toTikZ()` / `format:'tikz'` (SVG output byte-identical, golden-master locked); curve3d depth-cue + tex text-mode fallback polishes.
- [x] **workbook** — `mtsw export --format tex` (+ `--fragment`): standalone/fragment LaTeX via `toTeX`, equations through `.toTex()`, charts through `plot.toTikZ()`.

### 2026-06-27 session — Rust removal · dormant purge · strict mode · lint cleanup

- [x] **Rust → AssemblyScript migration complete**, then **all Rust scrubbed** from docs _and_ code — zero `Rust` outside the 3 CHANGELOGs. AssemblyScript is the sole WASM backend.
- [x] **Dormant code purged**: 455 synced-mathjs files (~58.6k LOC) from `functions/`+`core/`, plus 26 vestigial AS-source-as-`.ts` (~14k LOC) from `functions/src/wasm/`.
- [x] **AS-vs-JS WASM benchmark suite** recreated (the old Rust-dependent suite was deleted with the migration).
- [x] **Monorepo-wide `strict: true`** — `functions` (430 errors fixed honestly, incl. **2 real CSparse port bugs**) + `expression` flipped; all relaxed compiler flags (`noUnusedLocals`/`noUnusedParameters`/`noImplicitReturns`/`noFallthroughCasesInSwitch`) tightened in `functions`+`expression`.
- [x] **Lint → 0 warnings (honest typing, no `eslint-disable`)**: `core`, `parallel`, `workerpool`. Also disabled core `no-undef` for TS (typescript-eslint best practice) — eliminated ~9k false positives.
- [x] Bugs fixed along the way: JS-eig-returns-zeros, 2 CSparse typos, poly corruption, 2 numeric, turbo build-ordering footgun, js-yaml CVE, an exit-0-masked test failure.
- [x] **Repo-wide eslint → 0 (2026-06-28)** — EVERY package's implementation (`src` + `tests`) at zero eslint problems, honestly typed: ~3,500 `no-explicit-any` replaced with real types (unions/generics/`unknown`+narrow), `Unit.ts` `@ts-nocheck` removed + fully typed, no blanket suppressions. Also fixed ~105 pre-existing lint **errors** (matrix/tensor/autograd/compat/assembly) that turbo's lint cache had masked, and deleted more dead code (orphaned `matrix/assembly/` 16 files). Two documented eslint exclusions (not impl): AssemblyScript source (`asc`-checked) + `**/*.d.ts` (ambient declarations). Gate: eslint 0 · typecheck 28/28 · build 22/22 · test 44/44 · audit 0.

> Repo health at session checkpoint: typecheck 28/28, build 22/22, test 44/44, `npm audit` 0 vulns, zero Rust. Details in `CHANGELOG.md` `[Unreleased]`.

- [x] TypeScript conversion (src/) - 66% coverage, 0 errors
- [x] TypeScript conversion (test/) - 65% coverage
- [x] AssemblyScript/WASM conversion - Complete, 0 candidates remaining
- [x] WASM performance benchmarks - 10-117x speedups documented
- [x] Status report updated - Accurate breakdown
- [x] Refactoring docs organized - Moved to docs/archive/refactoring/
- [x] WASM test files (46 files) - All tiers complete (6621 tests passing)

## 🔧 Parallel Execution Remediation (2026-05-21)

The worker-pool infrastructure was found to be **non-functional at runtime** and
has been fixed; genuine worker parallelism was then extended across the typed
layer. This supersedes the earlier "Optimize parallel processing ✅ COMPLETE"
claim below — the prewarming/singleton/metrics plumbing existed, but no kernel
ever actually ran in a worker.

- [x] **Fix worker dispatch** — `MathWorkerPool` created its pool without a
      worker script, so every named-kernel call (`sumChunk`, `matmulRows`, …) threw
      `Unknown method`. The built `dist/worker.js` is now resolved and loaded; the
      arithmetic/statistics/trigonometry `Float64Array` overloads run in workers for
      the first time.
- [x] **Fix Float64Array chunking** — chunks were cut with `subarray()` (a view
      over the full buffer), so every chunk past the first read the wrong region.
      Now uses `slice()`.
- [x] **Generic kernels** — added `applyKernel` (unary) and `applyKernel2`
      (binary) so packages above `workerpool` can parallelize element-wise math.
- [x] **Distributions** — parallel `Float64Array` overloads for all 10 PDF/CDF/
      PMF functions.
- [x] **Special functions** — parallel `Float64Array` overloads for all 28
      special functions.
- [x] **Matrix decompositions** — `matrixPower`, `matrixLog`,
      `polarDecomposition`, `jordanForm`, and `characteristicPolynomial` route their
      O(n³) products through the worker pool (now `async` — breaking).
- [x] **Signal spectra** — `parallelFFTMagnitude` / `parallelFFTPower` now
      genuinely dispatch to worker threads.
- [x] **WebGPU matrix operations** — `gpuMatmul`, `gpuAdd`, `gpuTranspose`, and
      `gpuScale` (`functions/src/typed/gpu.ts`) run on the matrix package's WebGPU
      compute-shader backend (`gpuMatrixBackend`), with transparent CPU fallback.
      Added as new async exports rather than rerouting the existing f64 functions —
      WGSL is f32-only, so silent substitution would lose precision.
- [x] **Function reference** — `docs/reference/functions.{md,html}` mark each
      function's `parallel` / `WASM` / `WebGPU` acceleration in an Accel column.
- [x] **Worker-distributed FFT** — `parallelFFT` / `parallelIFFT` now use a
      four-step (transpose) decomposition: one transform is split into two batches
      of independent smaller FFTs dispatched via `fftBatch`, with a twiddle pass
      between. `parallelIFFT` became `async` for this.

## 🚀 Acceleration Roadmap (2026-05-21)

Acceleration only pays off for **compute-bound** operations — where arithmetic
dominates data movement. Most functions are transfer-bound or cheap, and adding
a worker / WASM / WebGPU path to them is net-neutral or slower. The candidates
below are limited to operations that genuinely clear that bar.

**Selection criteria**

- **Worth it** — compute grows faster than data (O(n³), O(n² log n), or many
  independent sub-problems), and the input is large enough to amortize dispatch.
- **Not worth it** — element-wise O(n) maps and cheap scalar functions: data
  transfer (and, for GPU, f32 conversion) dominates the runtime.
- **WebGPU is f32-only** (WGSL has no f64) — expose it as opt-in functions; do
  not silently substitute it for an f64 path.
- **async blast radius** — parallelizing a sync function makes it, and its
  callers, async. Acceptable for niche functions; avoid it for hot, widely-used
  scalar paths (`add`, `multiply`, …).

**Low effort**

- [x] `spectrogram`, `fft2d` — parallelized via a batched-FFT worker kernel
      (`fftBatchChunk` + `MathWorkerPool.fftBatch` / `ComputePool.fftBatch`); both
      dispatch their independent FFTs to the worker pool and are now `async`.
- [x] FFT-based `convolve` / `correlate` — `parallelConv` runs its two forward
      FFTs concurrently through `fftBatch`; `parallelXCorr` / `parallelAutoCorr`
      inherit it by delegation.

**Medium effort**

- [x] `distanceMatrix` — new function computing the all-pairs Euclidean distance
      matrix; rows are distributed across workers (`distanceMatrixRowsChunk`).
- [x] `eigs` / SVD — **CLOSED as measured decline (re-validated 2026-05-23).**
      Eigendecomposition via QR iteration is fundamentally sequential (each step
      depends on the previous), so worker dispatch inside the loop is
      net-negative; SVD already has a WASM path.

      **Re-measured 2026-05-23** (4-core CI container; bench cases now in
                          `tools/benchmark/parallel/operations.bench.ts`, probe in
                          `tools/benchmark/parallel/eig-inner-probe.ts`):

                          - End-to-end `eig` / `svd` / `singularValues` at n ∈ {32, 64, 128, 256}:
                            sequential vs. parallel `thresholdElements` are statistically
                            indistinguishable (0.84×–1.27× across re-runs is pure noise — the JS
                            code does not dispatch to workers, so both paths execute identically).
                            `svd` and `singularValues` show **no break-even at any tested size**;
                            `eig` flickers between 32x32 and 256x256 across runs (noise).
                          - **Inner-step viability probe:** at n = 256, one Givens sweep
                            (one QR step's worth of work) is **0.18 ms**, one Householder bilateral
                            update is **0.55 ms**, while `computePool.matmul` round-trip at the
                            same size is **35.2 ms**. Dispatching inner steps would slow `eig` by
                            roughly 100×–1000×. The end-to-end matmul at n = 256 is barely
                            break-even (1.03×), but `eig` runs **~512 QR steps** internally — even
                            a one-time matmul dispatch for Q-accumulation saves <1 ms vs. the
                            dispatch overhead it adds. Q-accumulation is also already amortized
                            by Givens column rotations, not a single matmul.
                          - **Hessenberg / bidiagonalize cost** (the one-shot reduction at the
                            start) is ~47 ms total at n = 256, but is itself n sequential
                            Householder reflectors, each ≪ pool dispatch overhead, and each
                            consumes the result of the prior reflector — they cannot be batched
                            across workers without restructuring into a blocked algorithm
                            (LAPACK-style; out of scope here).

                          Decision: the JS-fallback path stays sequential. `eigs` / `svd` /
                          `singularValues` remain absent from `OpName` / `thresholdByOp`. The
                          bench cases and probe are checked in so future re-measurement on
                          different hardware is a one-command operation.

- [x] `polyFit` / `leastSquares` — **CLOSED as measured decline (re-validated 2026-05-23).**
      `polyFit` has few parameters so `AᵀA` is tiny; `leastSquares` would need
      a custom contraction-dimension reduction (`computePool.matmul`'s
      threshold keys on result size, not the O(n²·m) cost), genuine only for
      unusually wide systems.

      **Re-measured 2026-05-23** (`tools/benchmark/parallel/regression-probe.ts`
                          vs. the in-process sequential reference; noisy CI container,
                          maxWorkers=4). Threshold knob: `computePool.updateConfig({
                          thresholdElements: 1 })` to force every internal `matmul` / `matvec` to
                          dispatch.

                          _polyFit-shaped (small `n = degree + 1`, varied `m`)_ — parallel
                          **never wins**:

                          ```
                          case                   seq ms   par ms   speedup   verdict
                          polyFit deg=3, m=1k     0.094    0.331    0.28x   sequential
                          polyFit deg=3, m=10k    0.409    1.589    0.26x   sequential
                          polyFit deg=3, m=100k   4.307    9.519    0.45x   sequential
                          polyFit deg=7, m=10k    1.586    2.489    0.64x   sequential
                          polyFit deg=7, m=100k  20.498   27.318    0.75x   sequential
                          polyFit deg=15, m=10k   8.359    9.333    0.90x   sequential
                          polyFit deg=15, m=100k 131.586 132.509    0.99x   tie
                          ```

                          _leastSquares (general overdetermined)_ — wins only in a narrow
                          tall-thin band, ties (≤ 1.15×) or noise elsewhere:

                          ```
                          case                  seq ms     par ms    speedup   verdict
                          LS m=500,  n=50         2.941     3.188    0.92x    tie
                          LS m=1k,   n=100       23.412    22.649    1.03x    tie
                          LS m=2k,   n=200      199.300   178.503    1.12x    parallel
                          LS m=10k,  n=100      561.857   277.876    2.02x    parallel
                          LS m=20k,  n=100     1449.946   933.609    1.55x    parallel
                          LS m=5k,   n=200      568.625   498.599    1.14x    parallel
                          LS m=10k,  n=200     2740.887  1339.906    2.05x    parallel
                          LS m=1k,   n=500      724.434   675.363    1.07x    tie
                          ```

                          **Decision: deferral honoured for both.** `polyFit` has no winning
                          regime — `degree + 1` is too small for `(AᵀA)` to amortize a worker
                          dispatch even at `m = 100k`. `leastSquares` has a real ~2× win in a
                          narrow corner (`m ≈ 10k`, `n = 100…200`, tall-and-thin) but ties
                          (1.03–1.15×) across the bulk of realistic shapes. Per the project's
                          quality bar — "a 1.05× speedup with `async`-virality cost is NOT a win"
                          — making the function `async` for every caller to capture one shape
                          band's 2× is not worth it. A future change that introduces a genuinely
                          async-friendly call site (e.g. a batched least-squares solver) can
                          revisit. `polyFit` / `leastSquares` therefore stay absent from `OpName` /
                          `thresholdByOp` in `parallel/src/ComputePool.ts`.

                          _Aside._ The original deferral note assumed parallelism would win for
                          _wide_ systems (large `n`, where the inner `m` contraction is the long
                          dimension). The data inverts that intuition: the only regime where
                          parallel beats sequential is _tall-and-thin_ (`m ≫ n`), because that
                          is where `Aᵀ · A` (`n×m` × `m×n`) has enough work per output element
                          to amortize the dispatch round-trip while still producing a small
                          enough result matrix that the worker pool returns quickly.

                          Implementations remain sequential and exported in
                          `functions/src/typed/{interpolation.ts,numeric.ts}`. Strengthened
                          correctness tests live in `functions/tests/numeric/elementwise-and-fitting/typed-regression.test.ts`
                          (clean polynomial recovery, noisy recovery within `1e-6` /
                          `1e-3`, multi-parameter linear models, singular-system error path).
                          The probe is checked in so future re-measurement on different
                          hardware is a one-command operation:
                          `npx tsx tools/benchmark/parallel/regression-probe.ts`.

**High effort**

- [x] Worker-distributed FFT — `parallelFFT` / `parallelIFFT` use a four-step
      (transpose) decomposition built on `fftBatch`.
- [x] Unified f32 WebGPU path — **PURSUED AND SHIPPED** (2026-07-10..13; supersedes the old
      "not pursued" note). `@danielsimonjr/mathts-gpu` leaf + `enableGpu()` opt-in +
      `fuseUnaryChainAsync` (fused element-wise chains) + validated `gpuMatmul`. **Key finding:
      the GPU LOSES to WASM (~1.9×) on memory-bound element-wise work and is f32 vs WASM's f64**,
      so it is tried AFTER WASM and only wins on compute-bound work (matmul). The old
      `docs/roadmap/UNIFIED_WEBGPU_PATH.md` research sketch is superseded by
      `docs/superpowers/specs/2026-07-10-webgpu-acceleration-design.md`.

## 🐞 Known Defects

### Fixed (2026-06-23) — and a retracted misdiagnosis

> **Correction.** An earlier version of this section blamed a "typed-function
> nested-dispatch bug" for breaking `polynomialRoot`'s cubic. **That diagnosis
> was wrong.** typed-function was behaving correctly. Runtime instrumentation of
> the _actual_ failing call (the rawRoots step `add(b, C, divide(Delta0, C))`,
> where `C` is a complex cube root) showed `add` being called as
> `add(number, Complex, Complex)` — and `add` had no matching signature. The
> "value-dependent / nested-only" appearance was a red herring: `add(5184,5324,972)`
> (3 numbers) succeeded via the number variadic; the throw came later at the
> Complex `add`. It is **type-dependent, not re-entrant**.

- [x] **`add`/`multiply` variadics were `number`-only.** `typed/arithmetic.ts`
      declared `'number, number, ...number'`, so 3+ arguments of `Complex` (or
      mixed number/Complex) threw `Too many arguments (expected 2, actual 3)`.
      Stock mathjs makes `add`/`multiply` variadic over `any` (folding pairwise
      through the binary op). **Fixed** by replacing the number-variadic with
      `'any, any, ...any'` that folds through the binary `add`/`multiply`.
      Regression tests in `functions/tests/typed-variadic.test.ts`.

- [x] **`polynomialRoot` cubic branch now works** (real, complex, and repeated
      roots) — it was blocked solely by the `add`/`multiply` variadic gap above,
      not by `cbrt` or typed-function. `cbrt(Ccubed, allRoots)` with a _Complex_
      `Ccubed` (the only case polynomialRoot's cubic uses) works fine.

- [x] **`math.solve` (CAS) now delegates degree-≤3 to `polynomialRoot`** instead
      of carrying its own quadratic/cubic formulas — the Algebra solver is the
      single source of closed-form roots; `solve` keeps coefficient extraction,
      root cleaning, and the numeric fallback for degree ≥ 4 / transcendental.

- [x] **`cbrt(number, allRoots)` implemented 2026-07-05.** `cbrt(8, true)` returns
      the three complex cube roots `[2, -1±i√3]`, `cbrt(8, false)` the principal root —
      mathjs-15 parity, on both the programmatic (`typed/arithmetic`) and expression-language
      (`arithmetic/cbrt` factory) paths. Root cause: typed-function did not synthesize
      `number, boolean` from a number→Complex conversion as the source comment assumed;
      explicit `number, boolean` / `Complex, boolean` signatures added. Oracle-pinned
      (`gap-cbrt-allroots.test.ts`: roots cube back to input).

### Fixed (2026-05-22)

The defects below were all pre-existing; each is now resolved. The first two
were surfaced while fixing the fresh-checkout test failures, the rest during
the dependency-graph / architecture-docs audit.

- [x] **`parallel` package never built `matrix.worker.js`** — `parallel`'s
      build was `tsup src/index.ts` only, so `src/matrix.worker.ts` was never
      emitted to `dist/`. `ParallelMatrix` resolved its worker as
      `./matrix.worker.js` at runtime, which did not exist — the worker compute
      paths silently returned all-zeros. Caused 9 `tests/wasm/parallel-processing.test.ts`
      failures. **Fixed:** a four-defect chain — missing tsup build entry, no
      script resolver (`resolveMatrixWorkerScript`), ESM-incompatible
      `require('worker_threads')`, and browser-only event wiring in `WorkerPool`'s
      Node branch — plus a shared-buffer-mutation bug and a queue-drain race.
      `parallel/package.json`, `parallel/src/{ParallelMatrix,WorkerPool,matrix.worker}.ts`.
- [x] **JS SVD was wrong for non-square matrices** — `svdStep`'s Golub-Kahan
      QR sweep assigned the unsigned magnitude `Math.sqrt(f*f + g*g)` to `e[k-1]`
      and `d[k]` where the algorithm requires the signed rotated values
      `cs*f - sn*g` / `cs2*f - sn2*g`, corrupting the bidiagonal sweep for any
      non-square matrix (5×3 reconstruction error ~8.28). **Fixed** in
      `matrix/src/operations/svd.ts`.
- [x] **All 7 import cycles eliminated** — the dependency-graph report flagged
      7 cycles (5 runtime, 2 type-only); the report now detects 0.
  - `is ↔ map` / `object → is → map → customs → object` in both
    `functions/src/utils/` and `expression/src/utils/`: `isObjectWrappingMap`
    moved into `map.ts` next to the `ObjectWrappingMap` class, so `is.ts` no
    longer imports `map.ts` — that single edge closed both cycles per package.
  - `evaluate.ts → typed/index.ts → typed/cas.ts → evaluate.ts`: the
    `export * from './cas.js'` re-export moved from `typed/index.ts` to the
    package entry `functions/src/index.ts`. This also resolves the latent
    incomplete-`mathScope` risk — `evaluate.ts` now loads strictly after
    `typed/index.ts` is fully initialized.
  - `DenseMatrix ↔ SparseMatrix`: `DenseMatrix` dropped its
    `import type { SparseMatrix }`; `toSparse()` is typed as the `Matrix` base
    (the `SparseMatrix` subtype is still constructed lazily at runtime).
  - `BackendManager ↔ config`: `OperationType` moved from `BackendManager.ts`
    to `config.ts`; `config.ts` no longer imports `BackendManager`.

- [x] **`tensor` and `autograd` failed `tsc --noEmit` — missing `workerpool`
      path redirect** — surfaced 2026-05-22 while auditing the architecture docs.

  **Symptom.** `npx tsc --noEmit` run in `tensor/` and in `autograd/` each
  report the same 7 errors; the other 8 TypeScript packages typecheck clean.
  Both the package build (`tsup`) and the test suites still pass — only the
  standalone typecheck task fails. So this is a build-tooling defect, not a
  runtime bug.

  **Where.** All 7 errors are inside the _upstream_ `workerpool` npm
  dependency (`node_modules/workerpool`, v10.0.1 — the unscoped package, which
  is distinct from the fork `@danielsimonjr/mathts-workerpool` in
  `packages/workerpool`):

  ```
  node_modules/workerpool/src/core/Pool.ts(12,10)            TS6133  'FIFOQueue' declared but never read
  node_modules/workerpool/src/core/Pool.ts(12,21)            TS6133  'LIFOQueue' declared but never read
  node_modules/workerpool/src/core/Pool.ts(21,3)             TS6196  'QueueStrategy' declared but never used
  node_modules/workerpool/src/core/Pool.ts(276,20)           TS7030  not all code paths return a value
  node_modules/workerpool/src/types/index.ts(259,39)         TS6133  'E' declared but never read
  node_modules/workerpool/src/types/worker-methods.ts(8,34)  TS6196  'ExecOptions' declared but never used
  node_modules/workerpool/src/workers/worker.ts(137,28)      TS2769  postMessage — no overload matches
  ```

  These are upstream code-quality issues in `workerpool` itself, not MathTS
  bugs.

  **Root cause.** Upstream `workerpool` v10.0.1 ships _raw `.ts` source_ — its
  `package.json` `exports` map points subpath `import`s straight at `src/*.ts`.
  `skipLibCheck` (which `tensor` and `autograd` both set) only suppresses
  checking of `.d.ts` files — it does **not** skip raw `.ts` files in
  `node_modules` — so `tsc` type-checks `workerpool`'s source and surfaces its
  errors. The transitive path that drags it in is
  `autograd → tensor → matrix → parallel → workerpool`.

  The four packages that reach `workerpool` _without_ this failure —
  `parallel`, `matrix`, `functions`, `compat` — each carry a `tsconfig.json`
  `paths` redirect that points the `workerpool` specifier at the hand-written
  stub declaration `parallel/types/workerpool.d.ts`:

  ```jsonc
  "paths": { "workerpool": ["../parallel/types/workerpool.d.ts"] }
  ```

  `tensor/tsconfig.json` and `autograd/tsconfig.json` have no `paths` section
  at all, so they were simply missed.

  **Fixed.** Added the `paths` entry —
  `"workerpool": ["../parallel/types/workerpool.d.ts"]` — to
  `tensor/tsconfig.json` and `autograd/tsconfig.json` (the exact form
  `matrix/tsconfig.json` already uses). Both packages now typecheck with
  **0 errors**, and their builds and test suites (tensor 16, autograd 9)
  still pass.

  **Longer-term option.** The stub is now referenced by six tsconfigs via a
  hand-copied relative path. Consider either (a) hoisting the redirect into
  `tsconfig.base.json` so packages without their own `paths` (`tensor`,
  `autograd`, …) inherit it — note a child `paths` _replaces_ rather than
  merges, so `parallel`/`matrix`/`functions`/`compat` keep their existing
  copies; or (b) shipping a real `.d.ts` from the forked
  `@danielsimonjr/mathts-workerpool` and routing all worker-pool imports
  through the scoped fork so the upstream raw-`.ts` package never enters the
  type graph.

## 🔧 Typed-Layer Expansion (2026-05-22)

The active `functions/src/typed/` dispatch layer has been expanded and several
pre-existing correctness defects fixed.

### Done

- [x] **`functions` typecheck — 599 → 0 errors.** Three-part fix:
      (1) config — `functions/tsconfig.json` gained `"types": ["@webgpu/types",
"node"]` (its typecheck pulls in `matrix/src/backends/gpu/*` source) and
      `"lib": ["ES2023", "DOM"]`, and the `WasmModule` interface gained the four
      computational-geometry exports — cleared ≈100; (2) ≈499 mechanical
      type-level fixes (`as` casts, generic args, narrowed `unknown`) across the
      13 synced category directories — no runtime change; (3) 18 previously
      internal interfaces exported from algebra/matrix/arithmetic/type so
      `factories/index.ts` re-exports can name them, resolving the resulting
      `TS4023` errors. All 11 TypeScript packages now typecheck at 0 errors.

- [x] **Source-file test coverage 18.6 % → 27.0 %.** 42 new unit-test files
      (+≈1,294 assertions) brought the suite from 114 → 156 files and tested
      files from 90/485 → 131/485. Coverage focused on the genuinely active
      hand-written code (every AST node class in `expression`, the parser core,
      `Help`, the two error classes, `errorTransform`, the 13 utility modules
      including the sandbox-critical `customs` and all 40+ type guards in `is`),
      plus `packages/workerpool/src/fft-core.ts`, `functions/src/factories/scope.ts`,
      and `matrix/src/backends/WasmLoader.ts`.

- [x] **Variadic typed-function dispatch bug.** This repo's typed-function
      fork delivers `'...T'` rest args as a _single packed array_ (`fn(a, b,
[c, d])`), not as JS spread. Impls declared with `(a, b, ...rest)` got
      `rest = [[c, d]]` and produced wrong results — e.g. `add(1, 2, 3)`
      returned the string `'33'` (number+array stringification), `multiply` /
      `min` / `max` / `hypot` identically broken. Fixed at the five sites in
      `typed/arithmetic.ts` and `typed/trigonometry.ts` by declaring `rest` as
      a plain array parameter; 17 regression tests pinned in
      `functions/tests/typed-variadic.test.ts` so the bug can't silently come
      back.

- [x] **Bitwise category ported to the active `typed/` layer.** Seven ops —
      `bitAnd`, `bitOr`, `bitXor`, `bitNot`, `leftShift`, `rightArithShift`,
      `rightLogShift` — now dispatched via `mathTyped()` over `number /
BigNumber / bigint / Int32Array`. BigNumber bitwise reimplemented through
      native `bigint` (the synced helper depends on decimal.js internals
      mathts-core does not expose); non-integer / NaN / Infinity throws
      `'Integers expected'` to match mathjs. `ComputePool` gained
      `bitAnd / bitOr / bitXor / bitNot / leftShift / rightArithShift /
rightLogShift` methods returning `ParallelResult<Int32Array>`. New
      `parallel/src/operations/bitwise.ts` carries pure elementwise impls and chunking.
      `parallel/src/workers/compute.worker.ts` got `bitwiseBinaryChunk` /
      `bitwiseNotChunk` handlers ready for when an Int32-aware kernel registry
      lands. 41 tests.

- [x] **Logical category ported to the active `typed/` layer.** Five ops —
      `and`, `or`, `xor`, `not`, `nullish` — over `number / bigint / BigNumber /
Complex / any`. `nullish` carries explicit `boolean,any` / `string,any` /
      `BigNumber,any` / `Complex,any` / `bigint,any` short-circuit signatures
      so typed-function does not coerce `false` or `''` through a different
      signature before the catch-all. 130 tests.

- [x] **`factories/index.ts` collision resolved.** Twelve names that the
      new typed/ modules now export (`bitAnd`, `bitOr`, `bitXor`, `bitNot`,
      `leftShift`, `rightArithShift`, `rightLogShift`, `and`, `or`, `xor`,
      `not`, `nullish`) also existed as synced-factory exports — `export *`
      through `src/index.ts` produced `TS2308` ambiguous re-export errors. The
      superseded factory entries are now module-private `const` declarations
      (factoryScope wiring preserved). `factories-leaf.test.ts` and
      `factories-tier4.test.ts` were repointed to the typed/ versions.

- [x] **`matrix/tests/WasmLoader.test.ts` skipped-test cleanup.** The two
      `.skip`-ped tests asserted legacy-WASM-shaped exports (`multiplyDense`)
      that this environment does not ship — only the AssemblyScript artifact
      at `assembly/build/mathts.wasm` is present, and it uses suffixed
      snake_case names. Replaced with one real conditional test that loads
      the AS artifact and asserts the universals (`mod.memory` is a
      `WebAssembly.Memory`, non-empty function table); skips dynamically if
      the artifact is missing so CI without `npm run build:wasm` is not
      broken. 48 → 49 pass, 0 skipped.

### Open follow-ups (deferred from this session — real but out of scope of the bug-fix slice)

### Open follow-ups (closed in commit d6ea55c — 2026-05-22)

These are the three items deferred from the typed-layer expansion. All
three landed in commit `d6ea55c` (three subagents in parallel, least →
most complex). Kept here as a checklist of what was done.

- [x] **(Sonnet, low) BigNumber API gap.** `expression/tests/utils-bignumber-formatter.test.ts`
      previously used a `MockBigNumber` because the synced
      `expression/src/utils/bignumber/formatter.ts` duck-types against
      `.gt()`, `.toSignificantDigits()`, and the `.e` (exponent) field on
      Decimal.js-shaped numbers, and `@danielsimonjr/mathts-core`'s BigNumber
      exposed none of them. **Closed:** added `.gt(other)`,
      `.toSignificantDigits(n, roundingMode?)`, and a `.e` getter to
      `core/src/types/bignumber.ts` plus a `.toNumber()` alias and a
      `readonly isBigNumber = true` duck-typing marker. Rewrote
      `utils-bignumber-formatter.test.ts` to drop the mock; 16/16 pass
      against the real BigNumber. 42 new direct tests in
      `core/tests/types/bignumber/format/BigNumber-formatter-api.test.ts`.

- [x] **(Opus, medium) Int32Array-aware workerpool kernel slot.** The
      `packages/workerpool/src/worker.ts` kernel registry was Float64Array-
      only — running bitwise math on doubles would silently corrupt the
      upper bits, so the seven new `ComputePool.bit*` methods initially
      ran in-process. **Closed:** added three Int32-aware kernels
      (`bitwiseChunk`, `bitwiseScalarChunk`, `bitwiseNotChunk`) plus
      public dispatch methods (`bitwiseBinary`, `bitwiseScalar`,
      `bitwiseNot`) and Int32 chunking helpers on `MathWorkerPool`.
      Routed `ComputePool.bit*` through the new kernels above the
      standard elementwise threshold; the in-process path stays as the
      below-threshold fallback. Deleted the dormant
      `bitwiseBinaryChunk` / `bitwiseNotChunk` handlers in
      `parallel/src/workers/compute.worker.ts` (never reachable from
      the active pool). 37 new tests in `parallel/tests/ComputePool.test.ts`
      and `packages/workerpool/tests/bitwise-dispatch.test.ts`.

- [x] **(Opus, high) AssemblyScript WASM ports of bitwise (and
      logical) ops, plus manifest regeneration.** Added bitwise kernels
      to the AssemblyScript module (`assembly/src/ops/
bitwise.ts` — seven brand-new kernels, AS module had no bitwise
      ops before). Exposed via the existing WasmModule interfaces in
      `functions/src/wasm/WasmLoader.ts`,
      `matrix/src/backends/WasmLoader.ts`, and
      `assembly/src/bindings/wasm-loader.ts`. Built via
      `npm run build:wasm`, regenerated `wasm-manifest.json` via
      `tools/generate-wasm-manifest.mjs`, and confirmed the SHA-384
      verification path in
      `functions/tests/security/wasm-integrity.test.ts` still pins the
      new hashes (5/5 pass). Wired the WASM path into
      `typed/bitwise.ts` as a third dispatch tier: WASM (above
      `WASM_BITWISE_THRESHOLD = 65,536` elements) → ComputePool worker
      → in-process. New bridge at
      `functions/src/wasm/bitwise/wasm-bridge.ts` swallows WASM-load
      failures and falls through to ComputePool. 9 new tests in
      `functions/tests/wasm/typed-bitwise-wasm.test.ts`.

## 🔧 Repo-wide Cleanup (2026-05-22)

A full pass over the entire workspace (prettier reformatting across
1700+ files, ESLint config tightening on synced dirs only, 38 active-
code lint errors closed). Real bugs surfaced along the way and pinned
below.

### Done

- [x] **ESLint `synced mathjs` override block.** Mirrors `strict: false`
      in `functions/tsconfig.json`: 22 stylistic rules downgrade to
      warnings under the synced category dirs (`functions/src/{arithmetic,
algebra,bitwise,…}/`, `functions/src/wasm/{plain,matrix,…}/`,
      `expression/src/utils/**`, `expression/src/transform/**`, the
      synced helpers at the root of `core/src/`, `core/src/bignumber/`,
      `core/src/function/`, `core/src/types/{bigint,bignumber,fraction,
number,matrix/,unit/}`). Active typed-function code stays strict.
- [x] **38 active-code lint errors closed** across core, functions, and
      expression. Interface-required unused args prefixed `_`, dead
      imports removed, `Function`-type replaced with callable signatures,
      `prefer-spread` rewrites, `prefer-as-const` on three error classes.
- [x] **`npx prettier --write .`** normalized formatting across 1500+
      TS / 120+ MD / 60+ JSON / 4 YAML / 1 shell / 1 HTML file. Purely
      cosmetic — no semantic changes.
- [x] **`core/src/type-guards/is.ts:313`** — literal `\!isMap(object)` (escaped
      exclamation) replaced with `!isMap(object)`. The escape was a
      paste/sync error that ESLint's parser refused.
- [x] **`tools/benchmark/wasm/{matmul,elementwise}.bench.ts`** — calls
      to `new DenseMatrix(data)` (old single-arg signature) against the
      current `(rows, cols, data?)` constructor failed with "Matrix
      dimensions must match" on every iteration. Both call sites fixed
      to pass `(rows, cols, data)`.
- [x] **`expression/src/node/{ObjectNode,RangeNode,ParenthesisNode}.ts`**
      had latent `_compile(_math: …)` signatures where the method body
      referenced the un-prefixed `math` identifier. Surfaced once
      `--dts` typecheck ran cleanly. Renamed back to `math` in the
      signature; bodies are correct as written.
- [x] **`npm run bench:wasm`** ran end-to-end. WASM column
      populated: **1.3×–26.6× faster than JS** across matmul / dot /
      vecadd / det. _(The `bench:wasm` script and `tools/benchmark/wasm/`
      suite were since removed in the Rust scrub.)_
- [x] **`npm run bench:parallel`** produces full per-op break-even
      data. Only `matmul` (≥64-element matrices) and `spectrogram`
      (≥65,536 samples) beat sequential in this container.

### Open follow-ups (closed in commit 3979eb1 — real bugs surfaced this turn)

All three landed in commit `3979eb1` (three subagents in parallel,
least → most complex). Kept as a checklist of what was done.

- [x] **(Sonnet, low) `matrix/src/backends/WasmLoader.ts` default-path
      was CWD-relative.** `getDefaultWasmPath()` returned
      `'./lib/wasm/mathts.wasm'`, so the matrix test suite (running
      from `matrix/`) looked at `matrix/lib/wasm/mathts.wasm` and
      logged "Failed to load WASM module, falling back to JS" ~50
      times during `npm run test`. **Closed:** unified the Node and
      browser branches to resolve via
      `new URL('../../../lib/wasm/<file>', import.meta.url).pathname`
      (3 hops up = repo root). The matrix test run now prints zero
      "Failed to load WASM" lines.

- [x] **(Sonnet, medium) `functions/src/typed/cas.ts` cubic/quartic
      polynomial-root cases never implemented.** `fm2 = f(-2)` was
      computed but never read; the rational-roots search only handled
      linear and quadratic. **Closed:** added 227 lines of new helpers
      — `depressedCubicRoots(p, q)` (Cardano when Δ<0, trigonometric
      Viète when Δ>0, arccos arg clamped to [-1,1]),
      `solveCubicRadicals(A,B,C,D,fm2…f2)` (short-circuits on the five
      pre-evaluated samples then falls back to depression + the new
      cubic), `solveQuarticRadicals(A,B,C,D,E,fm2…f2)` (Ferrari via
      resolvent cubic, same rational-root short-circuit). `_fm2` prefix
      dropped; `fm2` now read at 7 sites. 6 new tests in
      `functions/tests/cas/symbolic-core/cas.test.ts` cover the three-rational-roots
      cubic, one-real Cardano cubic, repeated-root + fm2-short-circuit
      cubic, four-rational-roots quartic, fm2-short-circuit quartic,
      and a two-real-two-complex quartic.

- [x] **(Opus, high) `matrix/src/backends/WASMBackend` had an
      allocator/export ABI mismatch — every standalone WASM bench threw.**
      The backend mixed allocation ABIs and was loaded against the wrong
      artifact, so `module.__new is not a function` /
      `this.wasmModule.add is not a function` on every standalone bench.
      **Closed (Option A — clean split).** `WASMBackend` rewritten as
      **AS-only**, owning its own
      AS instance, with an inline AS-managed Float64Array allocator
      (`__new(byteLength,1)` for buffer + `__new(12,5)` for the header)
      and a per-instance allocation pool to dodge the AS `--runtime stub`
      no-free constraint. Backend registration extracted to a shared
      `matrix/src/backends/register-backends.ts` so the registry is
      populated regardless of which entry point a consumer imports.
      The standalone benches under `tools/benchmark/wasm/` and
      `tools/benchmark/e2e/` were switched to the rewritten AS
      `WASMBackend`, wired to the AS export names (`matrix_multiply` /
      `array_dot` / `matrix_add`). Bench summary now
      shows **2.5–34× faster than JS** across matmul / dot / vecadd /
      det.

> _Removed (2026-05-23, post-audit): the previously-pinned
> "(Environment) GPU benches under `tools/benchmark/gpu/`" item.
> The two bench files (`matmul.bench.ts`, `elementwise.bench.ts`)
> already exist; the open part was a runtime constraint (no WebGPU
> adapter in headless Node), not a backlog action. The related
> backlog item is the new "browser smoke test" entry under
> 🎯 Open Actions at the top of this file._

## 🔧 CDG-driven Coverage Push (2026-05-23)

Ran `tools/create-dependency-graph/` (CDG) to identify untested
active source files and addressed every actionable finding.

### Done

- [x] **Regenerated dependency reports** at commit `baf9007`:
      `DEPENDENCY_GRAPH.md`, `TEST_COVERAGE.md`,
      `dependency-graph.{json,yaml}`,
      `dependency-summary.compact.json`, `test-coverage.json`,
      `unused-analysis.md`. Headline numbers: 1,394 TS files (491
      reachable, 903 dormant), 0 circular dependencies, 27.5%
      source-file coverage (135 / 491).

- [x] **README full rewrite + new `docs/migration-guide.md`** at
      commit `c6514ed`. README now reflects the current state
      (typed-layer ports, three-tier dispatch, per-op
      thresholds); migration guide covers the breaking changes from
      mathjs v15 (functions now async, new typed overloads, matrix
      constructor signature, `m.get([row,col])` form,
      `BigNumber.parse`, WebGPU f32-only opt-in).

- [x] **`docs/Architecture/{OVERVIEW,ARCHITECTURE}.md` refreshed**
      with the regenerated CDG numbers (491 / 903 / 1,394 / 124,615
      LOC / 2,898 exports / 164 test files / 27.5% / module counts).
      Three new content paragraphs added to `ARCHITECTURE.md`
      (per-op `thresholdByOp`, the `AllocatorKind` discriminant,
      the bitwise three-tier dispatch diagram).

- [x] **`unused-analysis.md` triage.** False-positive
      `packages/workerpool/src/index.ts` annotated. First 20 of 377
      "unused exports" classified (14 public-API, 5 type-only, 1
      internal-only, 0 deletions). Triage Notes section at the
      bottom with policy: exports from package-root `index.ts` files
      are intentionally part of the public surface and will always
      appear in this report without being defects.

- [x] **`eigs` / `svd` / `singularValues` re-validated `not
pursued`** with measured evidence (see also the existing
      Acceleration Roadmap entry above for the data). New durable
      probe `tools/benchmark/parallel/eig-inner-probe.ts` checked
      in.

- [x] **`polyFit` / `leastSquares` re-validated `deferred`** with
      measured evidence. New probe
      `tools/benchmark/parallel/regression-probe.ts` checked in;
      8 new tests in `functions/tests/numeric/elementwise-and-fitting/typed-regression.test.ts`.

- [x] **+12 active files moved from untested → tested** at commit
      `122c590`. Source-file coverage **27.5% → 29.9%** (135/491 →
      **147/491**); test-file count **165 → 176**. Test files
      created: - `expression/tests/parse.test.ts` (NEW, 101 tests across 24
      describe blocks covering literals, operators, precedence,
      function calls, assignments, blocks, arrays / objects /
      index access, ranges, conditional ternary, whitespace,
      error handling, static helpers). - `parallel/tests/ops-bitwise.test.ts` (NEW, 64 tests):
      direct unit tests for the 7 pure elementwise bitwise op
      functions against JS oracles, with two's-complement
      boundaries, INT32 limits, scalar-vs-array shifts, mod-32
      shifts, empty arrays, length-mismatch errors, output-type
      check, no-mutation invariant. - 10 barrel / type-only smoke tests across
      `core / expression / parallel / tensor / workbook`. Each
      directly imports its target file and asserts the expected
      export names exist (or for type-only files, that the
      import compiles with a `satisfies` check). Fixed a stale
      `new Tensor([2,3])` call missing the required
      `Float64Array` data arg.

The remaining 344 untested files in the CDG report are
intentionally out of scope:

- **325** synced mathjs files under
  `functions/src/{arithmetic,algebra,bitwise,…}/` — tested via the
  active `typed/` layer with which they share factory entry points.
- **19** AssemblyScript sources under `assembly/src/` — tested via
  `npm run test:wasm:integration`; Vitest's `**/*.test.ts`
  discovery does not see them.
- Synced `expression/src/{utils,transform}/` directories — same
  reasoning as the synced functions code.

### Newly surfaced — pinned for the next pass

- [x] **`matrix/src/backends/WasmLoader.allocateFloat64Array()` (lines
      ~744–867) carried an allocator ABI mismatch.** `module.__new(byteLength, 2)`
      (AS-specific) returned a flat-memory `.ptr` for callers that
      expected a raw-pointer ABI. `matrix/src/backends/wasm/fft-wasm.ts`
      inherited the bug. **Closed in commit b96b53a.** `WasmLoader` now
      uses the AS-managed allocator consistently; the four `allocate*`
      methods + `release` / `free` / `clearPool` / `collect` were aligned
      to it. `Allocation<T>` typed sum lets
      consumers re-bind output views to `module.memory.buffer +
alloc.dataPtr` after each call (AS allocations may grow
      memory and detach earlier views). `fft-wasm.ts` updated for the
      re-bind pattern. 9 new live tests in
      `matrix/tests/MatrixWasmBridge.test.ts`
      (new, 7) and `matrix/tests/wasm/fft-wasm.test.ts` (+2 for
      `backend: 'wasm'`) exercise the previously-dead bridge paths.

- [x] **`npm run test:wasm:integration` — was 5 fails across 2
      files.** The cross-package WASM integration suite under
      `tests/wasm/` is invoked by a separate npm script that the
      standard `npx turbo test` graph does not cover. **Closed in
      commit b96b53a.** Three of the original five failures were
      transitively closed by the parallel `WasmLoader` allocator-
      split and `WASMBackend` work landing in the shared tree. The
      remaining two were addressed directly:
      `typescript-integration.test.ts` "Direct WASM Imports… AS
      functions" — stale assertion against rolldown 1.0.0-rc.17
      (Vite 8.x) which cannot parse the top-level-await
      destructuring AS generates; `shouldSkip()` extended to catch
      `RolldownError` / `"Parse failure"` / `"Duplicated export"`
      with an inline note. "Performance Verification > large matrix
      operations" — was `it.skip` pinning the WasmLoader hybrid
      bug; **unskipped after the bug was closed**, now passes.
      Suite is now **11 files, 224 passed, 0 failed, 0 skipped**
      (was 212 + 5 fail).

- [x] **`bench:parallel` recommended thresholds vs. code default.**
      The bench output (`tools/benchmark/parallel/run.ts`) reports
      per-op recommendations. **Closed in commit b96b53a.**
      `ComputePoolConfig` gained an `OpName` union covering the 37
      dispatched operations and a
      `thresholdByOp?: Partial<Record<OpName, number | 'never' |
'always'>>` map. `shouldParallelize(elementCount, op?)`
      resolves the per-op threshold first and falls back to the
      flat `thresholdElements: 50000` only for ops not in the map.
      Default values applied (source: `tools/benchmark/parallel/run.ts`,
      2026-05-23, noisy CI container): most ops `'never'`,
      `matmul=4_096`, `spectrogram=65_536`,
      `matrixPower=characteristicPolynomial=9_216`,
      `erfc=100_000`, `besselJ=1_000_000`. `resolveOpThreshold` /
      `OpName` / `OpThreshold` exported. 18 new tests in
      `parallel/tests/ComputePool.test.ts`.

- [x] **AS WASM module export gap.** The
      AS path fell back to JS for `LU`, `QR`, `Cholesky`,
      `inverse`, `determinant`. **Closed in commit b96b53a.** Five
      new AS kernels in `assembly/src/matrix-kernels/decomposition.ts`
      (`matrix_lu_decompose`, `matrix_qr_decompose`,
      `matrix_cholesky`, `matrix_inverse`, `matrix_determinant`),
      re-exported from `assembly/src/index.ts`, AS artifact rebuilt
      (42,128 → 45,354 bytes, +3.2 KB). `WASMBackend.ts` dispatches
      to the AS exports first and falls back to JS only when the
      probe (`typeof mod.matrix_xxx === 'function'`) fails.
      WasmModule interface entries added to
      `assembly/src/bindings/wasm-loader.ts`,
      `matrix/src/backends/WasmLoader.ts`,
      `functions/src/wasm/WasmLoader.ts` (kept in sync).
      `wasm-manifest.json` regenerated at both `lib/wasm/` and
      `assembly/build/`. SHA-384 integrity test 5/5. 5 new tests in
      `matrix/tests/wasm/decompositions-as.test.ts` within `1e-9`
      tolerance. Porting note: the inline-recompute
      Householder pattern degenerates in AS, so the AS port follows
      the JS-reference precompute-into-`vBuf` pattern (same maths,
      different storage discipline).

> _Moved to 🎯 Open Actions at the top of the file (2026-05-23,
> post-audit): the previously-pinned "browser smoke test for
> WebGPU paths" and "Cut a release for [Unreleased] CHANGELOG"
> items. Both are genuinely actionable; the rest of this section's
> backlog was either decided-not-pursued or environmental._

## 📋 Next Steps

### WASM Test Files (46 files, sorted by complexity) ✅ ALL COMPLETE

All 46 test files created for src/wasm/ modules:

#### Tier 1: Simple (< 300 lines) - 6 files ✅ COMPLETE

- [x] arithmetic/logarithmic.ts (179 lines) - 36 tests
- [x] bitwise/operations.ts (221 lines) - 29 tests
- [x] matrix/multiply.ts (230 lines) - 21 tests
- [x] index.ts (275 lines) - skipped (re-export only)
- [x] WasmLoader.ts (275 lines) - 6 tests
- [x] logical/operations.ts (283 lines) - 38 tests

#### Tier 2: Moderate (300-450 lines) - 12 files ✅ COMPLETE

- [x] algebra/sparse/utilities.ts (323 lines) - 15 tests
- [x] MatrixWasmBridge.ts (323 lines) - 12 tests
- [x] complex/operations.ts (324 lines) - 45 tests
- [x] trigonometry/basic.ts (325 lines) - 60 tests
- [x] arithmetic/basic.ts (344 lines) - 50 tests
- [x] numeric/ode.ts (360 lines) - 15 tests
- [x] algebra/schur.ts (365 lines) - 20 tests
- [x] matrix-kernels/decomposition.ts (366 lines) - 25 tests
- [x] combinatorics/basic.ts (369 lines) - placeholder (f64 functions)
- [x] probability/distributions.ts (376 lines) - 55 tests
- [x] utils/checks.ts (441 lines) - 60 tests
- [x] relational/operations.ts (454 lines) - 50 tests

#### Tier 3: Complex (450-600 lines) - 16 files ✅ COMPLETE

- [x] matrix/broadcast.ts (486 lines) - placeholder (f64 functions)
- [x] signal/fft.ts (487 lines) - placeholder (f64 functions)
- [x] arithmetic/advanced.ts (499 lines) - placeholder (f64 functions)
- [x] statistics/select.ts (510 lines) - 30 tests
- [x] algebra/equations.ts (535 lines) - placeholder (f64 functions)
- [x] string/operations.ts (535 lines) - 45 tests
- [x] matrix/algorithms.ts (536 lines) - placeholder (f64/i32 functions)
- [x] numeric/calculus.ts (550 lines) - placeholder (f64 functions)
- [x] special/functions.ts (572 lines) - placeholder (f64 functions)
- [x] signal/processing.ts (577 lines) - placeholder (f64 functions)
- [x] matrix/rotation.ts (590 lines) - 40 tests
- [x] algebra/sparse/amd.ts (591 lines) - placeholder (i32/unchecked)
- [x] plain/operations.ts (594 lines) - placeholder (f64/i32/bool functions)
- [x] set/operations.ts (594 lines) - 60 tests
- [x] algebra/polynomial.ts (604 lines) - 55 tests
- [x] geometry/operations.ts (779 lines) - 50 tests

#### Tier 4: Very Complex (600+ lines) - 12 files ✅ COMPLETE

- [x] numeric/rootfinding.ts (638 lines) - 35 tests
- [x] statistics/basic.ts (650 lines) - placeholder (i32 functions)
- [x] matrix/linalg.ts (709 lines) - 20 tests
- [x] simd/operations.ts (714 lines) - placeholder (v128 SIMD)
- [x] unit/conversion.ts (757 lines) - placeholder (f64 functions)
- [x] algebra/solver.ts (794 lines) - placeholder (f64/i32/unchecked)
- [x] matrix/functions.ts (820 lines) - placeholder (f64/i32/unchecked)
- [x] matrix/basic.ts (836 lines) - 25 tests
- [x] algebra/sparse/operations.ts (849 lines) - placeholder (i32/unchecked)
- [x] numeric/rational.ts (917 lines) - placeholder (i64/StaticArray)
- [x] numeric/interpolation.ts (930 lines) - 40 tests
- [x] matrix/sparse.ts (1597 lines) - placeholder (i32/unchecked)

### Test Files ✅ COMPLETE

- [x] **All test files now have TypeScript equivalents**
  - 349 JS files converted (all have .ts versions)
  - Original JS files kept for benchmarking comparisons
  - 100% coverage of test files

### Low Priority

- [x] **Convert embeddedDocs to TypeScript** (255 files) ✅ ALREADY COMPLETE
  - All 255 JS files have .ts equivalents (content identical, formatting differs)
  - TS index file (embeddedDocs.ts) imports from .ts extensions
  - Simple string exports — no type annotations needed

> _Removed (2026-05-23, post-audit): the "Keep duplicate JS/TS files
> (418 files)" backlog item. `find functions/src -name '*.js' -not
-path '*/node_modules/*' | wc -l` returns 0 — the duplicate
> JS files are gone, so the concern is moot. There is nothing to
> keep or remove._

### Performance

- [x] **Performance optimization** ✅ COMPLETE
  - Profiled WASM module loading (cold: ~22ms, warm: ~0.01ms)
  - Added module caching with precompile() for ~4000x faster warm loads
  - Added streaming compilation for browsers (instantiateStreaming)
  - Added memory pooling for frequent allocations
  - Added operation-specific size thresholds (WasmThresholds)
  - SIMD operations already comprehensive (33 functions)
  - Small operations now use JS fallback to avoid copy overhead

- [x] **Optimize parallel processing** ✅ COMPLETE
  - Using local @danielsimonjr/workerpool (file:../workerpool)
  - Added worker pool prewarming for instant availability
  - Added global singleton pool to avoid recreation overhead
  - Added optimal chunk size calculation (L1/L2 cache aware)
  - Added performance metrics tracking
  - Added adaptive parallelization based on data size

- [x] **Run WASM modules in parallel** ✅ COMPLETE
  - Created ParallelWasm module combining WASM + multi-core
  - Implemented parallel dot product, sum, add operations
  - Uses SharedArrayBuffer for zero-copy data sharing
  - Automatic strategy selection: JS vs WASM vs Parallel-WASM
  - ParallelWasmThresholds for operation-specific parallelization
  - Target achieved: WASM speedup × parallel speedup for large operations

### Documentation

- [x] **Update main README with TypeScript/WASM status** — done in
      commit `c6514ed` (2026-05-23). README rewritten end-to-end:
      three-tier dispatch (in-process JS → ComputePool worker →
      WASM kernel), per-op thresholds from
      `bench:parallel`, WebGPU opt-in, build/test/lint/bench npm
      scripts, status summary (12/12 build, 19/19 test, 224/224
      WASM integration, SHA-384 5/5).

- [x] **Add migration guide for users** — done in commit `c6514ed`
      (2026-05-23). New `docs/migration-guide.md` (356 lines)
      covers: drop-in `@danielsimonjr/mathts-compat` shim,
      switching to the typed-function API (scalar /
      `Float64Array` / `Int32Array` overloads), breaking changes
      from mathjs v15 (now-async matrix decompositions, the new
      typed overloads, matrix-constructor signature change,
      `m.get([row,col])` form, `BigNumber.parse`, WebGPU f32-only
      opt-in), performance migration path with
      `WASM_BITWISE_THRESHOLD = 65,536`, type-checking and
      workbook + expression pointers.

### CI/CD ✅ COMPLETE

- [x] **Update CI/CD pipeline**
  - Added TypeScript type-checking job (`tsc --noEmit` + `test:types`)
  - Added WASM build & test job (validate, build, run unit tests)
  - Build-and-test now depends on all verification jobs

## Notes

- All functional JS files have been converted to TypeScript
- The codebase compiles with zero TypeScript errors
- Legacy JS files are kept for comparison and benchmarking purposes
- AssemblyScript is the sole WASM backend
- WASM distribution: `assembly/build/mathts.wasm`, co-located by each package build as
  `<pkg>/dist/wasm/mathts-as.wasm` (AssemblyScript)

### Publishing / types debt

- [x] ✅ **`workerpool` types — FIXED** (2026-07-13). Fork promises `types/` it never ships (no `prepare` for a `github:` dep). `@danielsimonjr/mathts-workerpool` now ships a canonical ambient decl; internal `paths` shims removed. Also deleted 516 stale generated `.d.ts` polluting `src/` and corrupting published types. Consumer compiles at `skipLibCheck:false` with 0 errors.
      `skipLibCheck: false` gets `TS7016` ("Could not find a declaration file for module
      'workerpool'") and `TS2665` (invalid module augmentation in `matrix/dist/index.d.ts`).
      Pre-existing, surfaced while verifying the WebGPU `.d.ts` fix; affects the published
      surface of `matrix` + `packages/workerpool`. Add a `declare module 'workerpool'` shim
      or ship real types for the fork.
- [x] ✅ **Reconcile the optional-wasm mismatch — FIXED** (2026-09-25). Picked "the build
      fails": both `matrix/scripts/copy-wasm.mjs` and `functions/scripts/copy-wasm.mjs` now
      `exit(1)` when the AssemblyScript wasm is missing. The warn-and-`exit(0)` also hid a
      RACE: `bun run build` had no edge from `matrix#build` to the AS build, so the copy ran
      before `asc` finished, and Turbo cached the wasm-less `dist` and replayed it even after
      the wasm existed. `turbo.json` now orders `matrix#build`/`functions#build` after
      `@danielsimonjr/mathts-wasm#build`, which also puts the wasm build's hash into theirs.
      A cold `bun install && bun run build && bun run test` now passes; it failed before.
- [ ] **#932 follow-up: route `eig`, `eig-wasm`, `lstsq`, `powerIteration` through `decompositionSource`.** Each converts its input once (`toArray` or a flat copy). Route them only when a measurement shows a gain. Five-axis (2026-11-13, #932): speed not measured; stability storage probe (11 tests, 8 fail on main); reliability full suites pass; security `denseReader` exposes no writable storage; maintainability copy code moved into one module. `decompositionInputToDenseMatrix` callers (`lu`, `cholesky`, `qr`, `lq`, `rq`, `condest`) copy before any write, so the shared object is safe.
