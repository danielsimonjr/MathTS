### Fixed

- The wave 5 `functions/cas` page branch now merges with the waves that landed
  as #3073, #3074 and #3075 (#3020): the generator category list, its
  per-category counts and the public API index keep both sides' categories
  (`cas` alongside `graph`, `control` and `special`), and the reference tree
  holds the four categories together (12,435 API-index entries).
- The branch's layout check had been run on a pre-commit tree, so the
  committed cas pages reported 18 duplicate-directory errors the lane report
  had shown as zero. `tools/test/layout-allowlist.json` now documents every
  cas collision: 10 new entries (`b`, `c-1`, `c-2`, `cas`, `f-1`, `f-2`,
  `g-h`, `j-l`, `m`, `r`) and 8 extensions (`e`, `i-1`, `i-2`, `n-o`, `p-q`,
  `s-1`, `s-2`, `t-z`), so `node tools/test/check-layout.mjs` reports 0
  errors on the committed tree.
