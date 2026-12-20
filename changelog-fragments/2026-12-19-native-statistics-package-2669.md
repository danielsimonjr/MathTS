### Changed

- The statistics and functions packages share native reductions and descriptive measures through `@danielsimonjr/mathts-statistics-kernels`. This split avoids a dependency cycle and preserves the existing distribution exports.
- The compatibility package delegates MathJS 15.3.0 reductions and partition selection to the statistics package. Products preserve signed zero. Variance and standard deviation retain MathJS behavior at extreme magnitudes.
- Add vitest config and kernel unit tests for @danielsimonjr/mathts-statistics-kernels so Node CI test runners execute it cleanly.
- Import built dist/native.js in packages/statistics-kernels/tests/kernels.test.ts to satisfy the turbo typecheck/test dependency graph.
- Keep packages/statistics-kernels/package.json within its 1,792-byte package budget.
