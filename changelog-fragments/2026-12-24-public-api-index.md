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
- The landing site (`site/index.html` and `site/functions/*.html`) is now
  generated from the public API index data itself — one card and page per
  indexed surface, entries grouped by package and category, counts from the
  index totals — instead of from the domain tables and export index of
  `docs/reference/functions.md`, which listed internal names and `create*` DI
  factories. The curated reference tables still supply descriptions, types and
  acceleration when they carry a name.
- The site publishes only the per-function pages the API index links
  (1,308 of 1,396) plus the ancestor category indexes those pages'
  breadcrumbs need (31). Maintainer internals — the `create*` DI factory
  pages, unrooted helpers and the like — stay committed under
  `docs/reference/functions/` but are no longer deployed.

### Fixed

- The Site workflow's artifact checks in `tools/test/site-workflow.test.mjs`
  now include the `API.html` the workflow copies to gh-pages, and the
  real-generators test runs the API-index HTML step too; three deploy-step
  tests had failed since the copy step began carrying `API.html`.
- The subpath headings of the index (`@danielsimonjr/mathts-parallel/worker`,
  `@danielsimonjr/mathts-statistics/kernels`) no longer carry a doubled slash:
  the exports key keeps its own slash, so the dot strip must not add one.
- The subpath import specifier is built with the exports-key slash, so the
  `statistics/kernels` surface lists the kernels entry's own exports (51
  entries, 19 `create*` bridge factories excluded) instead of silently falling
  back to its base package's documented overlap. The doc-page fallback keeps
  the documented names and warns when a documented name has no runtime value.
- `docs/reference/index.md` carried the Functions row twice; the duplicate is
  gone and the remaining row is labelled as the maintainer inventory.
