### Added

- The public API index: `docs/api/API.md` lists every export reachable from the
  `.` entry point of each public package (24 packages plus the two documented
  public subpath rows of `statistics/kernels` and the parallel worker pool),
  grouped by package and category, with each name linked to its per-function
  reference page when one exists. `--check` enforcement runs in the docs-only CI
  manifest (`docs:api-index:check`), and the Site workflow publishes the same
  data as `API.html` at the site root. The landing site, the `/api/` page and the
  docs navigation now link `API.html` / `API.md` instead of the maintainer
  function inventory, which stays generated and reachable as
  `docs/reference/functions.md`.

### Fixed

- The subpath headings of the index (`@danielsimonjr/mathts-parallel/worker`,
  `@danielsimonjr/mathts-statistics/kernels`) no longer carry a doubled slash:
  the exports key keeps its own slash, so the dot strip must not add one.
- The subpath import specifier is built with the exports-key slash, so the
  `statistics/kernels` surface lists the kernels entry's own exports (51
  entries, 19 `create*` bridge factories excluded) instead of silently falling
  back to its base package's documented overlap. The doc-page fallback keeps
  the documented names and warns when a documented name has no runtime value.
