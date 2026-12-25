### Added

- Wave 7 function reference pages for the `expression/node` package-root category (#3020): Mathematica-style pages for `getAssociativity`, `getOperator`, `getPrecedence`, `isAssociativeWith` — the four operator-metadata helpers `@danielsimonjr/mathts-parser` re-exports — plus the eight other listed public node-module functions (`escapeMathML`, `getStringSubset`, `setStringSubset`, `isWorksheetNode`, `mathMLDocument`, `mathMLError`, `toMathMLSymbol`, `worksheetNodeFor`) that the pair pages with them. The generator pages the pair through `PACKAGE_ROOT_PAGED_CATEGORIES`, and `docs/api/API.md` links every page from the `@danielsimonjr/mathts-parser` and `@danielsimonjr/mathts-expression` sections.

### Changed

- Merge reconciliation: the lane merged `origin/main` (`d8acc34fa`, the wave 7 matrix pages) with a full union — the `expression/node` pair and its 12 pages stand beside main's core, gpu, functions and matrix package-root pages; main's two-pass selection, listed-name gate and prose-carry `writePage` stand, and every `docs/api/API.md` detail link main carried is kept.
