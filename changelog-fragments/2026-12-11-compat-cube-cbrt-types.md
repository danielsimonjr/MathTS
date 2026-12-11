### Changed

- compat: `cube` and `cbrt` of a BigNumber now declare compat's `BigNumber`, and `cube` of a Fraction or Unit and `cbrt` of a Unit keep that type instead of `unknown`, as mathjs 15.3.0 returns, so chains such as `chain(fraction(1, 2)).cube()` stay typed (Refs #2484, Refs #1855).
- compat: `cbrt` of a Fraction or a collection, `cube` of a collection, `cbrt(unit, true)` and a chained `cbrt` of a Fraction are now type errors, as in mathjs 15.3.0 (both runtimes throw) (Refs #2484, Refs #1855).
