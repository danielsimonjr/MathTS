### Added

- Wave 7 of the Mathematica-style function reference (#3020): reference pages for the 287
  package-root function names of `@danielsimonjr/mathts-wasm` that the public API index left
  unlinked — the AssemblyScript ops, array-kernel, matrix-kernel, types and runtime helpers —
  each with a generated facts block plus hand-written Details, Examples and See Also prose, and
  the generator plus doc-test extended to page the package-root surface. The branch also
  carries the merge with the wave-7 matrix lane: the generator keeps both the committed
  package-root name-list gate (`PACKAGE_ROOT_PAGED_NAMES_FILE`) and the still-unlinked
  `pagePairIndex` gate, and `docs/api/API.md` keeps every detail link both sides added.
