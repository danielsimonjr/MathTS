### Added

- **Mathematica-style per-function reference pages (#3020, wave 7, matrix):** extended
  `tools/function-pages/generate-function-pages.mjs` to the wave-7 package-root surface — the
  five pairs `matrix/(root)` (42 new), `matrix/backends` (14), `matrix/operations` (27 new of
  the pair's 313) and `matrix/types` (2 new) plus the `gpu/(root)` residue (18) — 103 pages,
  under `docs/reference/functions/`. The new `PACKAGE_ROOT_PAGED_CATEGORIES` rule pages a
  record only when `docs/api/API.md` lists its name for the record's package and the name has
  no detail page yet (`detailLinkedNames`), so the 44 matrix names whose package-root rows
  already link another package's page page nothing and no second page duplicates them, and no
  committed detail link is removed. The five `create*` backend constructors page because the
  API index keeps them (`CREATE_FACTORY_KEEP`) — they are public builders, not injected
  factories. The doc-test scope gained the `gpu` exports. The 110 pages whose first-letter
  buckets moved with the new names moved with their prose, and the prose's stale sibling links
  were rewritten to the new buckets; the layout allowlist gained the new bucket keys, dropped
  six stale paths and one stale key (`i-t`), and documents the `backends` page/source folder
  pair. Every page's Details is grounded in the real implementation, and every `// =>` value
  was computed against the built packages and checked by the doc-test at 1e-12 tolerance.
