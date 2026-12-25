### Added

- **Wave 7 function reference pages for the compat package root (#3020):** the per-function page generator now covers the four compat categories — `compat/(root)` (`create`), `compat/factories` (12 pages: the fraction bridges, the `_` type guards, `compile`, `evaluateWithOptions`, `parserWithOptions` and the `factory` re-export alias), `compat/fraction` (`isCompatFractionValue`) and `compat/linear-algebra` (`expm`) — 15 hand-written pages in all. The selection pages the package-root surface only (`PACKAGE_ROOT_PAGED_CATEGORIES`), gated on the names `docs/api/API.md` lists as callable (new `loadPublicApiEntries` kind reader) and on the names no earlier wave already paged, with unit tests pinning the 15 records, the alias-record rule (compat's `factory`), the alias kind exclusion (`BigNumber`, `apply`, `log`, `typed`, `isMathjsFraction`) and the no-second-page rule. The wave-7 matrix merge added the four matrix pairs and main's `pagePairIndex` still-unlinked gate to `selectedFunctions`; the compat pages keep their cross-package duplicates (`create`, `factory` beside core's pages of the same names) through the wave-7 sibling exception: a same-named page of another `PACKAGE_ROOT_PAGED_CATEGORIES` pair does not make the name detailed elsewhere. The doc-test scope gains the compat namespace, so the compat pages' examples run against the compat exports; the two deprecated fraction bridges document their alias relation to the current names.

### Changed

- **Merge 7 — wave 7 assembly pages (`c7b1a97d0`, PR #3092) union-merged into the compat lane:**
  `CATEGORIES` and `PACKAGE_ROOT_PAGED_CATEGORIES` hold the compat pairs beside matrix, gpu, core,
  autograd, the three plot pairs and now the five assembly pairs; `selectedFunctions` keeps the
  branch's kind-gated `loadPublicApiEntries` and pass-3 alias rule (`apiEntries` fourth parameter)
  beside main's committed `packageRootPagedNames` gate (fifth parameter): pass 2 walks the
  `resolveUnresolvedRecord` output and applies both the names-file gate and the wave-7 sibling
  owner gate, so compat's cross-package `create`/`factory` pages beside core's hold. The committed
  `tools/function-pages/package-root-paged-names.json`, `resolveUnresolvedRecord` and the
  docs-only runner pin compose with the branch's two-pass selection. The layout allowlist is the
  order-insensitive per-key union of both sides (248 keys, one entry per key: the six-pair
  `(root)` entry, `c` and `e` hand-merged, main's assembly buckets added, the branch's compat
  entries kept). `docs/api/API.md` keeps every detail link main serves (per-path occurrence audit
  vs `origin/main`: 6,941 unique paths, 0 dropped — the two count shifts are compat's
  `create`/`factory` rows moving to their own compat pages through the documented sibling
  exception) and gains the 15 compat links (6,941 → 6,956). Gates: generator `--check`, generator
  suite 40/40, doc-test 5/5, API index `--check` (12,435 entries), layout 0 errors,
  `docs:code-check` 0 MUST, prettier clean on every changed tools file. `bun.lock` stays at blob
  `57f50cd93847030113214cf4a04418e160e25894`.

- **Merge 6 — wave 7 plot pages (`849be35fd`) union-merged into the compat lane:** `CATEGORIES`
  and `PACKAGE_ROOT_PAGED_CATEGORIES` hold the compat pairs beside matrix, gpu, core, autograd
  and now the three plot pairs (`plot/charts`, `plot/three`, `plot/render`, with the exported
  `PLOT_PACKAGE_ROOT_PAGED_CATEGORIES` guard limited to the plot pairs); `selectedFunctions`
  unites the branch's four compat pairs, kind-gated `loadPublicApiEntries` and pass-3 alias rule
  with main's two-pass gate (`pagePairIndex`, prose-carry `writePage`) and the main-plot
  `create*` exception (`listedAnywhere`: a package that re-exports `createMesh`/`createSpace`
  pages them); the compat pairs keep their cross-package `create`/`factory` pages beside core's.
  `pageHref` in the API index unites the branch's `<pkg>|<name>` package-unique key and
  lexicographically-last plain-name fallback with main's plot package-root guard, the
  multi-page `PageIndexMap.pages` rule and the canonical-record fallback. `docs/api/API.md`
  keeps every detail link main serves (per-path occurrence audit vs `origin/main`: 6565 paths,
  0 net dropped — the two count shifts are compat's `create`/`factory` rows moving to their own
  committed compat pages through the documented cross-package sibling exception, the two-pass
  autograd `derivative`/`jacobian` skips and every core/gpu/functions/matrix/plot link intact)
  and gains the compat links (6,565 → 6,580 unique paths). Gates: generator `--check`, generator
  suite 38/38, doc-test 5/5, API index `--check` (12,435 entries) with main's 17 unit tests
  17/17, layout 0 errors (allowlist needed no change), `docs:code-check` 0 MUST, prettier clean
  on every changed tools file. `bun.lock` stays at blob
  `57f50cd93847030113214cf4a04418e160e25894`.
- **Merge 5 — wave 7 autograd pages (`fcf714d29`) union-merged into the compat lane:** `CATEGORIES` and `PACKAGE_ROOT_PAGED_CATEGORIES` hold the compat pairs beside matrix, gpu, core and now `autograd/(root)`; the two-pass `selectedFunctions` (pages-tree `pagePairIndex` gate, kind-gated `loadPublicApiEntries`, pass-3 alias rule, prose-carry `writePage`) and main's `pageHref` canonical-record fallback compose unchanged. `docs/api/API.md` keeps every detail link of both parents — the 5 autograd links (`forwardDiagonalGrad`, `forwardGrad`, `grad`, `reverseGrad`, `valueAndGrad`), the matrix, functions, core and gpu links, plus the 15 new compat links (compat's `create`/`factory` keep their cross-package pages beside core's through the wave-7 sibling exception). Gates: generator `--check`, generator suite 36/36, doc-test 5/5, API index `--check` (12,435 entries), layout 0 errors (allowlist needed no change), `docs:code-check` 0 MUST, prettier clean on the changed tools files. `bun.lock` stays at blob `57f50cd93847030113214cf4a04418e160e25894`.
