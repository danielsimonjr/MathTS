# @danielsimonjr/mathts-geometry

## 0.2.1

### Patch Changes

- 525734a: Expose numerical kernels at `@danielsimonjr/mathts-core/special`. Statistics now owns distributions, probability, inference and regression. Functions re-exports the same APIs. Statistics no longer requires functions as a peer.
- 50d2ca4: Units fed to numeric routines (linearInterp, cubicSpline, romberg, quad, nintegrate, findRoot, curvefit, norm) now work with Unit inputs and return quantities with the right units, and log of a dimensioned Unit throws a clear DimensionError (#1603).
- Updated dependencies [168eddb]
- Updated dependencies [c1d3ed6]
- Updated dependencies [525734a]
- Updated dependencies [be27f48]
- Updated dependencies [c67bc98]
- Updated dependencies [c833fdf]
- Updated dependencies [50d2ca4]
  - @danielsimonjr/mathts-matrix@0.15.0
  - @danielsimonjr/mathts-core@0.32.0
  - @danielsimonjr/mathts-parallel@0.13.0
  - @danielsimonjr/mathts-trigonometry@0.2.6

## 0.2.0

### Minor Changes

- cdd3eaa: Extract native geometry into a standalone package. Keep the functions exports and mathjs geometry behavior.

### Patch Changes

- 0101773: ComputePool: parallelConv, distanceMatrix, parallelStatProd, mean, std, min and max read their own DEFAULT_THRESHOLD_BY_OP entries; DispatchOptions accepts a per-call taskTimeout that reaches every worker task; a timed-out worker is killed after 1,000 ms instead of after the idle timeout. Correct stale source comments in the Bessel kernels and DualTensor.mul (Closes #2678, Closes #2679).
- Updated dependencies [1db8f5a]
- Updated dependencies [1620594]
- Updated dependencies [b5c3a08]
- Updated dependencies [98ee4a0]
- Updated dependencies [81a0d18]
- Updated dependencies [f712d08]
- Updated dependencies [0c31994]
- Updated dependencies [37dd8a8]
- Updated dependencies [2355d55]
- Updated dependencies [06c0267]
- Updated dependencies [8e10287]
- Updated dependencies [74b1ee6]
- Updated dependencies [41819c8]
- Updated dependencies [80b5234]
- Updated dependencies [c6d0432]
- Updated dependencies [7f076f4]
- Updated dependencies [06d6041]
- Updated dependencies [8720bd9]
- Updated dependencies [432a0b0]
- Updated dependencies [0101773]
- Updated dependencies [b03622e]
- Updated dependencies [c77aae6]
- Updated dependencies [faf8abb]
- Updated dependencies [01620eb]
- Updated dependencies [70fab7b]
- Updated dependencies [bfa8c78]
- Updated dependencies [c102550]
- Updated dependencies [2d841de]
- Updated dependencies [e6f5401]
- Updated dependencies [3f14de9]
- Updated dependencies [6aaf0dc]
- Updated dependencies [b425364]
- Updated dependencies [ff586ee]
- Updated dependencies [b03622e]
- Updated dependencies [59a9656]
- Updated dependencies [e01bb6f]
- Updated dependencies [81a0d18]
- Updated dependencies [957933f]
- Updated dependencies [2d841de]
- Updated dependencies [84a82cb]
- Updated dependencies [6321c2e]
  - @danielsimonjr/mathts-core@0.31.0
  - @danielsimonjr/mathts-matrix@0.14.0
  - @danielsimonjr/mathts-parallel@0.12.3
  - @danielsimonjr/mathts-trigonometry@0.2.5
