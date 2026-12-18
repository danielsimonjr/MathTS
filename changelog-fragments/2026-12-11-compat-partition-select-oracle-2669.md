### Changed

- compat: pin `partitionSelect` against mathjs 15.3.0 (result, in-place partition and RNG draws); the mathjs port stays because the native selector does not partition the caller's array (#2669 part 1).
