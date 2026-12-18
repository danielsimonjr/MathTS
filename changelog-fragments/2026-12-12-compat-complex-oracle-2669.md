### Fixed

- compat: `sqrt`, `exp`, `log`, `abs` and `sign` of a Complex (instance functions and `Complex.prototype` methods) now follow complex.js 2.4.2 like mathjs 15.3.0 (signed zeros, `hypot` underflow); the native core kernels differ by design. Pinned by `compat/tests/complex-oracle-2669.test.ts`.
- compat: the trig, hyperbolic and inverse prototype methods of a Complex, plus `inverse`, `isInfinite`, `expm1` and `cbrt` (also `cbrt(z, true)`), now match complex.js 2.4.2 / mathjs 15.3.0 (0 diffs over 225 edge pairs). Pinned by `compat/tests/complex-oracle-2669-challenge.test.ts`.
