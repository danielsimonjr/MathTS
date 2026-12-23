### Fixed

- **parallel:** worker pools, chunk helpers, and ComputePool matrix/FFT/fan-out entries now reject non-finite sizes, prototype method names, and mismatched buffer lengths instead of hanging, allocating from a wrapped size, or returning a silent wrong result.
