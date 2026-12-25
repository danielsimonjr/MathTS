### Added

- Wave 7 of #3020 for `@danielsimonjr/mathts-units`: 40 reference pages under
  `docs/reference/functions/core/` — the 32 unit-system names the `mathts-core` and
  `mathts-units` root entries export, plus 8 public functions and type-guards of the same
  categories (`bignumber`, `find`, `isBigNumber`, `isComplex`, `isDual`, `isFraction`,
  `rationalPow`, `unitReadingSearchSteps`) that the category selection reaches. The generator
  gained `PACKAGE_ROOT_PAGED_CATEGORIES` (wave-7 package-root categories) alongside the
  re-bucketing of `core/types` (57 → 96 pages) and `core/type-guards` (32 → 33), and each
  moved page kept its hand-written prose; 21 `functions/typed` pages now link `value` at
  the re-bucketed path. Pages only for names `docs/api/API.md` lists; alias-classified
  records page only as type-guards, and `create*` factories never page in these pairs;
  every `// =>` value computed against the built packages; layout allowlist updated for the
  new bucket names.

- Wave 7 units lane merge 4 (`d8acc34fa`, the matrix wave): the four matrix pairs join
  `PACKAGE_ROOT_PAGED_CATEGORIES` beside the units pairs, the two-pass selection keeps the
  `pagePairIndex` still-unlinked gate and the units alias-type-guard filter, `writePage`
  keeps the prose-carry path, `docs/api/API.md` keeps all 6,627 of origin/main's
  `reference/functions/` detail links beside the units links, and the outside-pages count
  becomes 5,859 (main's 5,858 + `isUnitValue`).

- Wave 7 units lane merge 5 (`fcf714d29`, the autograd wave): the autograd pages and the
  autograd package-root pair join the units branch; TODO.md resolution, the two-pass
  selection and the prose-carry `writePage` stay, `docs/api/API.md` keeps every detail link
  of both parents (0 lost from 6,542 of origin/main and 6,542 of the branch), and the
  outside-pages count becomes 5,864 (5,859 + the 5 autograd pages). The two plain-name
  fallbacks of `pageHref` compose: the branch's `recordSurfaces` surface filter (the units
  link fix) and main's canonical-package resolution (the autograd merge's alias fallback),
  so both parents' ambiguous rows keep their page links.

- Wave 7 units lane merge 6 (`849be35fd`, the plot wave): the plot `charts`/`three`/`render`
  pages, the `functions/numeric` `createMesh`/`createSpace` pages and the three plot pairs of
  `PLOT_PACKAGE_ROOT_PAGED_CATEGORIES` join the units branch (which brings the matrix,
  autograd, functions, core and gpu pages with them); `CATEGORIES` and
  `PACKAGE_ROOT_PAGED_CATEGORIES` hold all seventeen wave-7 pairs, the two-pass selection,
  the listed-name gate and the prose-carry `writePage` stay, and `pageHref` composes all
  three guards (the `recordSurfaces` plain-name ambiguity filter, the plot package-root
  guard of `isPlotPackageRootPage` and the canonical-package fallback, pinned by the
  API-index suite at 18/18). `docs/api/API.md` keeps every detail link of origin/main
  (6,561 of 6,561, 0 lost) and keeps the units links, gaining
  `core/type-guards/i-2/isUnitValue.md`; the outside-pages count becomes 5,887 (main's 5,886
  - the units `isUnitValue` page). No page lost its hand-written prose across the merge's
    letter-bucket moves (`cubature`/`cumulativeSimpson` moved `c-1` → `c-2` with prose
    verified).

- Wave 7 units lane merge 7 (`c7b1a97d0`, PR #3092, the wasm wave): the 286 assembly pages
  of `docs/reference/functions/assembly`, the five assembly pairs of `CATEGORIES` and
  `PACKAGE_ROOT_PAGED_CATEGORIES`, the committed `package-root-paged-names.json` and its
  `PACKAGE_ROOT_PAGED_NAMES_FILE` gate, `resolveUnresolvedRecord` and the docs-only runner
  pin join the units branch; the pass-2 selection now walks the `resolveUnresolvedRecord`
  output (main's composition) while keeping the units `wanted` gate and the
  alias-type-guard clause (`isUnitValue` still pages through its own gate). The outside-pages
  count becomes 6,173 (6,172 + the units `isUnitValue` page). `docs/api/API.md` keeps every
  detail link of both parents (0 of main's 6,837 `reference/functions/` links lost, 0 of the
  branch's 6,562 lost) and keeps the units links. No allowlist edit: check-layout 0 errors
  and the layout pin 32/32 (no duplicate allowlist key). bun.lock stays at blob
  `57f50cd93847030113214cf4a04418e160e25894`.
