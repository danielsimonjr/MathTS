### Changed

- compat: `cube` and `cbrt` of a BigNumber now declare compat's `BigNumber`, and `cube` of a Fraction or Unit and `cbrt` of a Unit keep that type instead of `unknown`, as mathjs 15.3.0 returns, so chains such as `chain(fraction(1, 2)).cube()` stay typed (Refs #2484, Refs #1855).
