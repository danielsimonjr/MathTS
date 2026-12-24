### Added

- **Mathematica-style per-function reference pages (#3020, wave 3):** extended the generator's
  `CATEGORIES` from 2 to 11 `package/category` pairs, adding the nine remaining geometry
  categories — `(root)` (25), `hulls-tessellation` (9), `intersections` (8),
  `polygons-predicates` (19), `polyshape` (38), `shapes` (38), `spatial` (8), `transforms` (36)
  and `triangulation` (20 — 201 pages total). The case-only pair (`geometry`'s `isInterior` and `isinterior`) keeps both
  pages: `fileStems` stores the second spelling as `isinterior-2.md`, so both pages exist on
  Windows and macOS file systems; `fileStems` is pinned by unit tests. The layout allowlist gains the nine reference-page
  directory names (and the `transforms` entry grows the docs path). `laplacianMatrix` is exported from
  `geometry/internal` only, so the doc-test loads geometry's internal entry instead of
  widening the public `geometry` export. Each page carries the generated facts block with
  hand-written Details, Options and Examples outside it, every example verified by the doc-test
  at 1e-12 tolerance.

- **Function pages show a Promise-returning Usage line as a declaration (#3020):** the generator writes`n  `function name(...): Promise<T>;` so the Usage fence does not read as an unawaited call to an async`n export, which `tests/docs/async-samples.test.ts` rejects. A unit test pins the rule.

- **Merge of main (#3020):** the branch carries main's core, finance, support, matrix and expression reference pages beside this branch's geometry pages. The generator keeps main's case-collision `fileStems` and this branch's Promise-declaration `usageLines`; the unit and doc-tests hold both sides' tests and scopes; the layout allowlist gains the three cross-wave directory-name collisions the union creates (`(root)`, `a-n`, `p-t`).

- **Merge of main again (#3020):** this branch now also carries main's arithmetic/ufuncs, arithmetic/arith-dispatch, arithmetic/arith-factories and trigonometry/trig-factories reference pages from #3060. The generator's `CATEGORIES` holds both sides (main's categories first, then the nine geometry categories), and the doc-test scope holds both sides' namespaces.
