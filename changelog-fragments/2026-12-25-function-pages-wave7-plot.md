### Reference pages

- Wave 7 of #3020: Mathematica-style reference pages for the package-root surface of `@danielsimonjr/mathts-plot` — 24 pages under `docs/reference/functions/plot/` (charts 20, three 3, render 1) plus the two `create*` builders the plot root re-exports (`createMesh` / `createSpace` in `docs/reference/functions/functions/numeric/`). The three plot pairs join `CATEGORIES` and `PACKAGE_ROOT_PAGED_CATEGORIES`; a `create*` name the public API index lists for some package root no longer pages nothing. `docs/api/API.md` links all 23 listed names.
- Wave 7 plot merge5 with origin/main (`fcf714d29`, the autograd wave): union merge —
  `CATEGORIES` and `PACKAGE_ROOT_PAGED_CATEGORIES` hold the autograd pair beside the three
  plot pairs, and `pageHref` unites the plot package-root guard and the multi-page
  `PageIndexMap` rule with main's canonical functions-export fallback. `docs/api/API.md`
  keeps every detail link of both parents (6,542 unique links on main; 0 lost; two page
  paths moved `c-1` → `c-2` on this branch with their prose kept; 23 plot links gained).
