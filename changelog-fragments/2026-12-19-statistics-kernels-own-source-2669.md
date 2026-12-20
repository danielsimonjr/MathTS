### Changed

- `@danielsimonjr/mathts-statistics-kernels` now owns the native statistics kernel sources in `packages/statistics-kernels/src` instead of building them from `statistics/src`. The statistics package keeps its facade, its internal entry and the partition-select core.

### Added

- Branch tests for the statistics kernels, run together with the functions statistics suite so coverage measures the kernel source. `statistics-kernels` gets a line-coverage floor of 99 in `tools/test/coverage-floors.json`.
