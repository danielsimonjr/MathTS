### Changed

- Merged `origin/main` (`849be35fd`, the wave-7 plot pages) into
  `docs/function-pages-wave7-tensor`, union-resolving the conflicts in `TODO.md`,
  `docs/api/API.md`, the generator, its test and the doctest runner. Main's plot wave
  (`plot/charts`, `plot/three`, `plot/render`, the `createMesh`/`createSpace` numeric
  pages, `PLOT_PACKAGE_ROOT_PAGED_CATEGORIES`, the plot layout allowlist entries, the
  prose-carry `writePage` and the per-page `packageSurfaces` plot override) and the
  autograd wave both land beside this branch's tensor pairs and `indexListings`
  exclusion. Regenerated both documents; all origin/main detail links preserved (0
  missing) plus 46 of the branch's 47 new tensor links (6,538 → 7,251 unique link lines).
  The one exception is `scatter`: both waves page the name, so the two-pass gate keeps
  the plot page (plot/charts/b-u) and the tensor record pages nothing — the tensor
  `scatter` row falls back to the package docs page and the two prose links into the
  deleted tensor page (`gather.md`, `randomTensor.md`) become plain code spans. The
  page-count pin moves `tensor/operations` 47 → 46 and the outside-count pin 5974 → 5973.
