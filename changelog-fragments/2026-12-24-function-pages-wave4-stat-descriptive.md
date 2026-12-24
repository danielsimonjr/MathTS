### Added

- Statistics function reference pages: 268 hand-written Mathematica-style per-function pages
  under `docs/reference/functions/statistics/` for the `statistics/descriptive-measures` and
  `statistics/distribution-functions` categories with generated fact blocks and category indexes.
- The function-page generator disambiguates names that differ only by case with a `-2`-style
  file-stem suffix (`fileStems`), so a colliding pair cannot overwrite one another on a
  case-insensitive file system; the doc-test now also covers every documented name in its
  scope, validates every relative page link, and injects the `*Dist` distribution objects.
- This branch was merged with the waves 3 and `statistics/families` pages from `main`, so
  `docs/reference/functions/` now holds the whole #3020 surface (waves 1 to 4).
