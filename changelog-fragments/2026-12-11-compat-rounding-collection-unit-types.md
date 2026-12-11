### Fixed

- `@danielsimonjr/mathts-compat`: `ceil`, `fix`, `floor` and `round` declare the mathjs 15.3.0 overloads for a numeric array or matrix (result keeps the storage) and for a Unit rounded in a valueless unit (`round(unit('5.2cm'), 2, unit('cm'))`), so chains such as `chain([1]).ceil()` and `chain(unit('5.2cm')).floor(unit('cm'))` carry the result type (Refs #2484, Refs #1855).
