### Documented

- **Wave 7 of #3020 — tensor function pages (#3020):** Mathematica-style reference pages for
  the 88 public functions of `@danielsimonjr/mathts-tensor` that had no detail page (41 under
  `tensor/(root)`, 47 under `tensor/operations`), under `docs/reference/functions/tensor/`.
  The generator pages the two package-root categories through `PACKAGE_ROOT_PAGED_CATEGORIES`
  with the public-API-only rule, and a package-root record whose name a unique other-package
  index already lists keeps that existing link instead of a second page under the same public
  name (pinned by unit tests). Every page's Details is grounded in the real implementation and
  every `// =>` example value is checked against the built packages by the doc-test.
- **Wave 7 tensor branch merges the autograd wave (merge 5):** union merge of origin/main
  `fcf714d29` (the autograd function pages) onto `docs/function-pages-wave7-tensor`. The
  shared generator keeps both sides: `PACKAGE_ROOT_PAGED_CATEGORIES` holds the 15 wave-7 pairs
  (7 core + gpu + 4 matrix + 2 tensor + autograd), the two-pass `selectedFunctions`, the
  listed-name functions-export gate, the listed-name fallback that also accepts a statistics
  record whose listing sits under `@danielsimonjr/mathts-functions`, the prose-carry
  `writePage` and `pagePairIndex` keep both parents' behavior, and the layout allowlist's
  `(root)` entry now documents all five paged root buckets (geometry, matrix, gpu, tensor,
  autograd). The generator-test outside-count pin reconciles at 5,951 (5,946 + the 5 autograd
  pages). `docs/api/API.md` keeps every one of main's 6,538 `reference/functions/` detail
  links and adds the 47 tensor links; both --check gates pass on the regenerated tree.
