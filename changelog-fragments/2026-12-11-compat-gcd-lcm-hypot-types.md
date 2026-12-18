### Changed

- compat: `gcd` and `hypot` of one list, `lcm`, and the variadic and Fraction forms of `gcd`/`lcm` now declare the results that mathjs 15.3.0 returns, so chains such as `chain([3, 4]).hypot()` and `chain(4).lcm(6)` keep their value type (Refs #2484, Refs #1855).
