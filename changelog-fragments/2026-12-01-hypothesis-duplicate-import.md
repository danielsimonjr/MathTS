### Fixed

- **Build of `functions`:** `functions/src/typed/hypothesis.ts` imported `mathTyped` twice,
  from two pull requests that each added the import, so the bundler stopped with
  `Identifier mathTyped has already been declared`. One import remains.
- **Bundle budget of `functions/dist/subpath-evaluate.js`:** the ceiling moves one step, from
  1835008 to 1867776 bytes. The merged pull requests each fit the old ceiling alone, and
  together they measure 1836060 bytes.
- **Build of `functions`, second collision:** `functions/src/typed/numeric.ts` imported
  `matrixVector`, `vectorResult`, `OutputMatrix` and `VectorMatrix` twice, from two more
  merged pull requests. One import of each remains.
