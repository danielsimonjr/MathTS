### Removed

- `functions`: the ten matrix decompositions (`svd`, `qrPivoted`, `lq`, `rq`, `ql`, `condest`, `eigvals`, `powerIteration`, `matrixPinv`, `lstsq`) and their option/result types are no longer re-exported from `@danielsimonjr/mathts-functions`; import them from `@danielsimonjr/mathts-matrix` or `@danielsimonjr/mathts-linalg` (#2682). `orth` still uses `svd` internally. The compat surface is unchanged.
