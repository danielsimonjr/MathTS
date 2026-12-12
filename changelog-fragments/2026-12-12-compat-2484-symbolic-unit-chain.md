### Fixed

- compat: `fraction(numerator: string, denominator: number)`, `rationalize` (a node, or the detailed record when `detailed` is `true`) and `splitUnit` (an array of units) are typed with the results that mathjs 15.3.0 declares and both runtimes return, so the matching chain methods hold a typed value instead of `unknown` (Refs #2484, Refs #1855).
