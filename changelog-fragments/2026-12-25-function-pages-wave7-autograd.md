### Added

- **Autograd branch merges the matrix wave (`#3020`, wave 7, merge 4):** union merge of
  origin/main `d8acc34fa` (the matrix function pages) onto `docs/function-pages-wave7-autograd`.
  The shared generator keeps both sides: `CATEGORIES` holds `matrix/backends` beside
  `autograd/(root)`, and `PACKAGE_ROOT_PAGED_CATEGORIES` holds the four `matrix` pairs, the
  gpu root, the seven `core` pairs and the autograd root. Main's `pagePairIndex` gate and the
  prose-carry `writePage` are kept; the per-category counts pins reconcile (`matrix/operations`
  313, `autograd/(root)` 5, the outside-count assertion 5,863). `docs/api/API.md` keeps every
  detail link of both parents; the regeneration is byte-equal after the union resolution.
- **Function pages cover the autograd package root (#3020, wave 7):** 5 reference pages for the autograd packageRoot-only entry points (`forwardDiagonalGrad`, `forwardGrad`, `grad`, `reverseGrad`, `valueAndGrad`) under `docs/reference/functions/autograd/(root)/f-v/`. The `autograd/(root)` pair joins `CATEGORIES` and `PACKAGE_ROOT_PAGED_CATEGORIES`: the inventory records of the package carry the `packageRoot` surface only, so the pair pages a name only when `docs/api/API.md` lists it under the `## @danielsimonjr/mathts-autograd` section, and the generator's listed-name gate binds it as it binds the wave-6 statistics pairs. The wave-7 list of unlinked names (all 5 above) now links from the autograd section; `derivative` and `jacobian` keep their functions-package pages, because the package-root selection is two-pass and the pages root stays name-unique — the autograd records of both names page nothing, and their autograd section rows link the functions pages through the index's canonical-record fallback. The doc-test scope gains the autograd namespace and the `Tensor` type (the two same-named `derivative`/`jacobian` exports keep resolving to the functions package, and the autograd pages disambiguate through the namespace object). The layout allowlist's `(root)` entry gains the autograd path (`f-v` is a unique bucket name and needs no entry). Every page's `// =>` value was computed against the built packages and is checked by the doc-test at 1e-12 tolerance.

### Fixed

- **The public API index keeps a detail link when a name is paged under two packages (#3020):** wave 7 paged `derivative` under both `functions` and `autograd`, so the index's plain-name lookup (uniqueness-based) missed, and the compat section's `derivative` alias row dropped its `reference/functions/` link to `compat.md`. `pageHref` now falls back to the page of the name's canonical functions-export record when the plain-name lookup misses on an ambiguous name. The compat `derivative` row links `../reference/functions/functions/factories/d-h/derivative.md` again. Pinned by a unit test in `tools/test/generate-public-api-index.test.mjs`.
