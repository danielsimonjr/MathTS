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
