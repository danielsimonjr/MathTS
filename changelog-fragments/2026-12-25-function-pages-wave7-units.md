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
