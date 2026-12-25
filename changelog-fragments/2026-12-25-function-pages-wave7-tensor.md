### Documented

- **Wave 7 of #3020 — tensor function pages (#3020):** Mathematica-style reference pages for
  the 88 public functions of `@danielsimonjr/mathts-tensor` that had no detail page (41 under
  `tensor/(root)`, 47 under `tensor/operations`), under `docs/reference/functions/tensor/`.
  The generator pages the two package-root categories through `PACKAGE_ROOT_PAGED_CATEGORIES`
  with the public-API-only rule, and a package-root record whose name a unique other-package
  index already lists keeps that existing link instead of a second page under the same public
  name (pinned by unit tests). Every page's Details is grounded in the real implementation and
  every `// =>` example value is checked against the built packages by the doc-test.
