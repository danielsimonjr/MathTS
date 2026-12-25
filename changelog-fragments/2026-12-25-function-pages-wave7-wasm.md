### Added

- Wave 7 of the Mathematica-style function reference (#3020): reference pages for the 287
  package-root function names of `@danielsimonjr/mathts-wasm` that the public API index left
  unlinked — the AssemblyScript ops, array-kernel, matrix-kernel, types and runtime helpers —
  each with a generated facts block plus hand-written Details, Examples and See Also prose, and
  the generator plus doc-test extended to page the package-root surface. The branch also
  carries the merge with the wave-7 matrix lane: the generator keeps both the committed
  package-root name-list gate (`PACKAGE_ROOT_PAGED_NAMES_FILE`) and the still-unlinked
  `pagePairIndex` gate, and `docs/api/API.md` keeps every detail link both sides added. The
  merge with the autograd wave (`fcf714d29`) is the same union: the generator keeps the
  assembly pairs, the committed name-list gate and the unresolved-record resolver, and adds
  main's `autograd/(root)` pair to `CATEGORIES` and `PACKAGE_ROOT_PAGED_CATEGORIES`; the
  doc-test scope spreads the wasm namespace first and keeps the autograd namespace plus the
  `Tensor` type; `docs/api/API.md` keeps every detail link of both parents (0 of main's
  10,394 detail rows lost) and keeps the 287 assembly detail rows this branch added; the
  layout allowlist is the union of both sides' entries with the `(root)` reason naming all
  five `(root)` directories.
