### Added

- **Named-export key walk and signature-key classification (Refs #1855):** compat tests walk every public named export against the default instance and mathjs 15.3.0, and split the 215 unwitnessed signature keys into mocha-covered (111), uncovered (66), and seeded `random*` (38). Each uncovered form has a mathjs 15.3.0 value witness, and each `random*` key is witnessed under a shared `randomSeed`. The walk fails if mathjs has an enumerable export the compat surface omitted. Keys with a value witness: 1,937 / 2,048.
