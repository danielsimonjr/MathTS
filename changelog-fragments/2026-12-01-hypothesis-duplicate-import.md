### Fixed

- **Build of `functions`:** `functions/src/typed/hypothesis.ts` imported `mathTyped` twice,
  from two pull requests that each added the import, so the bundler stopped with
  `Identifier mathTyped has already been declared`. One import remains.
