### Fixed

- **`Fraction.toContinuedFraction` keeps negative fractions (#3062)**: the first term is the floor and every later term
  is positive, so `-7/3` is `[-3; 1, 2]`. It was `[-2, 3]`, which `fromContinuedFraction` read as `-5/3`.
  `toContinued` still expands the absolute value, as fraction.js does.
- **Chunk plans have no empty chunk and no fractional index (#3063)**: `calculateOptimalChunks` returns at most one
  chunk for each element, and a fractional `minChunkSize` is rounded up. A size below 1 gave empty chunks, and
  `minChunkSize: 2.5` gave an `endIndex` of 2.5. A single-element array now comes back as the only chunk itself.
