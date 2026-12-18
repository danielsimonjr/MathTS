### Fixed

- `@danielsimonjr/mathts-compat`: Matched mathjs 15.3.0 behavior across BigNumber methods (`toNumber`, `toFixed`, `toExponential`, `toPrecision`, `abs`, `neg`, `mod`, `toDP`, `toSD`, `toNearest`, `dividedToIntegerBy`, `sqrt`, `cmp`/`eq`/`lt`/`lte`/`gt`/`gte`, `isZero`, `exp`, `ln`, `log`, `pow`, `toFraction`, and their aliases) when the leading coefficient word is deleted (`delete x.d[0]`), while keeping valid arithmetic on native kernels (Refs #2410, Refs #1855).
