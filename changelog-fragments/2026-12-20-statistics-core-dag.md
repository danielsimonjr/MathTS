### Changed

- Move probability, distributions, inference and regression into `@danielsimonjr/mathts-statistics` and remove its functions peer dependency. The functions package keeps the same exports. Both packages share numeric kernels from `@danielsimonjr/mathts-core/special` (#2898).
- Preserve readable imports in the matrix, geometry and functions builds. The matrix internal entry imports both matrix classes from the public entry (#2898).
- Preserve the empty vector when `concat` joins native 0 × 0 matrices (#1337).
