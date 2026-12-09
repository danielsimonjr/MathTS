### Added

- **Named-export key walk and signature-key classification (Refs #1855):** compat tests now walk every public named export against the default instance and mathjs 15.3.0, and split the 215 unwitnessed signature keys into mocha-covered, uncovered, and non-deterministic `random*` forms. The 32 uncovered forms, including `mapSlices`/`apply` with a BigNumber dimension and unary `nthRoot` of a complex value, have witnesses. Challenge tests pin mocha file-checks for mis-bucketed shapes, a reverse WP9 inclusion plus a mutation check, and a seeded `random*` draw against mathjs 15.3.0.
