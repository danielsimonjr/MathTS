### Changed

- `@danielsimonjr/mathts-statistics-kernels` now owns the native statistics kernel sources in `packages/statistics-kernels/src` instead of building them from `statistics/src`. The statistics package keeps its facade, its internal entry and the partition-select core.

### Added

- Branch tests for the statistics kernels, run together with the functions statistics suite so coverage measures the kernel source. `statistics-kernels` gets a line-coverage floor of 99 in `tools/test/coverage-floors.json`.
- The statistics kernels import `unaryVectorTransform` from `@danielsimonjr/mathts-geometry/internal`, which owns the vector transforms after #2845. The copy that the statistics branch had added at `matrix/src/vector-transform.ts` is removed, so there is one definition.
- The `statistics-kernels` coverage run leaves out `functions/tests/statistics/inference/statistical-models-1873.test.ts`. That file tests inference code, not the kernels, and under coverage on CI it ran past the 30 s test timeout. Kernel line coverage stays at 99.47% without it.
