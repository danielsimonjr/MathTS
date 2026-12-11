---
'@danielsimonjr/mathts-functions': minor
---

BREAKING (0.x minor): `@danielsimonjr/mathts-functions` no longer re-exports the matrix decompositions `svd`, `qrPivoted`, `lq`, `rq`, `ql`, `condest`, `eigvals`, `powerIteration`, `matrixPinv` and `lstsq`, nor the types `SVDResult`, `SVDOptions`, `QRPivotedResult`, `QRPivotedOptions`, `LQResult`, `RQResult`, `QLResult`, `PinvOptions` and `EigOptions`. Import them from `@danielsimonjr/mathts-matrix` (or `@danielsimonjr/mathts-linalg`), which owns them.
