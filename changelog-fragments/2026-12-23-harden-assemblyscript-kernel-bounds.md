### Fixed

- **AssemblyScript kernel bounds and termination guards:** add checked dimension products and buffer bounds checks across `matrix`, `complex-array`, `decomposition`, `poly`, `tensor`, `distance`, `spmv`, `interpn`, `elementwise`, and `special-tails` kernels; bound `_nextPow2`, `overlap`, `resample`, `medfilt`, and `windowFunction` in the signal kernels; and add O(1) Euler-Maclaurin evaluation for large `harmonicNumber`, overflow bounds for `partitions`, and checked `i64` multiplication in `chineseRemainder`.
