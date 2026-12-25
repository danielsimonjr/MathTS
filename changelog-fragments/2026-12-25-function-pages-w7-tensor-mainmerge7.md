### Changed

- Merged `origin/main` (`c7b1a97d0`, the wave-7 wasm pages, #3092) into
  `docs/function-pages-wave7-tensor`, union-resolving six conflicts (TODO rows,
  `docs/api/API.md`, the generator, its test, the doctest scope, and the layout
  allowlist, which the union de-duplicated to one entry per key and re-unified across
  `forbiddenPaths` values). Main's wasm wave lands beside the tensor pairs and
  `indexListings`: the `assembly/*` pairs in `CATEGORIES` and
  `PACKAGE_ROOT_PAGED_CATEGORIES`, the committed
  `tools/function-pages/package-root-paged-names.json` with the
  `PACKAGE_ROOT_PAGED_NAMES_FILE` gate, `resolveUnresolvedRecord` and its tests, the
  docs-only runner pin, and both gates in `selectedFunctions` (the committed name list
  first, then the branch's `indexListings` exclusion). Regenerated both documents;
  all of `origin/main`'s 6,837 `reference/functions/` detail links are kept (0 missing)
  plus 45 of the branch's 47 tensor links (6,607 → 6,882 unique). The one extra
  casualty is `tensorTranspose`: both parents page the name, and the two-pass gate keeps
  main's assembly page (assembly/ops/n-v) — the tensor `tensorTranspose` row falls back
  to `tensor.md`, the deleted tensor page's two prose in-page links
  (`evaluateTensorExpr.md`, `tensorContract.md`) become code spans, and the count pins
  move `tensor/operations` 46 → 45 and the outside-count pin 6,259 → 6,258.
  Gates: generator `--check`, generator suite 38/38, doc-test 5/5, API index `--check`
  (12,435 entries), layout 0 errors + pin 32/32, runner pin 18/18, `docs:code-check`
  0 MUST, prettier clean on every changed tools file, `bun.lock` at blob `57f50cd9`.
