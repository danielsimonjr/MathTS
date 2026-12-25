### Changed

- Merged `origin/main` (`d8acc34fa`, the wave-7 matrix pages) into
  `docs/function-pages-wave7-tensor`, union-resolving the conflicts in `TODO.md`,
  `docs/api/API.md`, the generator, its test and the doctest runner: main's
  `pagePairIndex` gate, matrix generator rules (the four package-root pairs and the
  `CATEGORIES` matrix entries) and prose-carry in `writePage` land beside this branch's
  `indexListings` exclusion and the tensor pairs. Regenerated both documents; all main
  detail links preserved plus the tensor links (6538 → 6585). Follow-up `3aacbf48e`
  corrects a comment-only count mismatch the union introduced (the assertion lists 14
  package-root pairs; the comment said eleven).
