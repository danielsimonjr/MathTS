### Changed

- **Large binomial coefficients:** `combinations`, `combinationsWithRep`, and `multinomial` compute the exact coefficient with a split product. The value is unchanged, and a coefficient near the existing loop cap returns in seconds instead of minutes.
- **Compatibility BigNumber combinations:** the decimal loop keeps the mathjs order and per-step rounding, and builds the compatibility result once at the end.
