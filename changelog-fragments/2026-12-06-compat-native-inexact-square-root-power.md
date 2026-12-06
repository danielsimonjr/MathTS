### Changed

- `@danielsimonjr/mathts-compat`: inexact BigNumber powers with exponent 0.5 or -0.5 (default exponent bounds, precision up to 991) now round the exact native integer root instead of calling Decimal.js `exp(y·ln x)`, whenever the five rounding digits are at least ten units from a rounding boundary. Exact roots and near-boundary cases keep the previous path (#2416).
