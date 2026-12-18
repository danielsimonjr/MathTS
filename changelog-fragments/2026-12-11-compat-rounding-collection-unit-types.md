### Fixed

- `@danielsimonjr/mathts-compat`: `ceil`, `fix`, `floor` and `round` declare the mathjs 15.3.0 overloads for a numeric array or matrix of number, BigNumber, Fraction or Complex (result keeps the storage and element type) and for a Unit rounded in a valueless unit (`round(unit('5.2cm'), 2, unit('cm'))`); a one-argument Unit call is rejected (both runtimes throw), so chains such as `chain([1]).ceil()` and `chain(unit('5.2cm')).floor(unit('cm'))` carry the result type (Refs #2484, Refs #1855).
