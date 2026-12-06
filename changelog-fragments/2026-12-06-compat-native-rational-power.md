### Changed

- `@danielsimonjr/mathts-compat`: the native BigNumber power path for exponent ±0.5 now covers every terminating-decimal exponent M/D in lowest terms with root degree D ≤ 25 (degree 100 measured slower than Decimal.js) (for example 0.25, 1.5, -0.75, 0.2, 3.125). It rounds the exact integer D-th root, at default exponent bounds and precision up to 991, whenever the five rounding digits are at least ten units from a rounding boundary. Exact roots, near-boundary cases and inputs past the size limits keep the Decimal.js path (#2416).
