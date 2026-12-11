### Fixed

- `@danielsimonjr/mathts-compat`: `count`, `isBounded` and `isFinite` of a `create(all)` instance declare their mathjs 15.3.0 results instead of `unknown` (`count` a number, `isBounded` one boolean, `isFinite` a boolean for a scalar and a boolean array or matrix for a collection), so `chain([1, 2]).count()` and `chain(7).isBounded()` carry the result type (Refs #2484, Refs #1855).
