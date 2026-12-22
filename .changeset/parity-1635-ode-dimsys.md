---
'@danielsimonjr/mathts-functions': minor
---

Implement parity issue #1635 (FN-NUM-2-p2) across all 13 symbols:

- Add Bader–Deuflhard stiff Bulirsch–Stoer (`Stiffb` / `solveODE(..., { method: 'Stiffb' })`) and Mathcad stiff Rosenbrock (`Stiffr` / `solveODE(..., { method: 'Stiffr' })`) solvers.
- Add Mathcad two-point BVP shooting (`sbval`) with `load`/`score` interface and linear state-space solver (`statespace`) backed by `matrixExpm`.
- Add Mathematica `StepMonitor` and `WorkingPrecision` options to `solveODE` alongside exported option descriptors.
- Add Mathematica `SystemModelSimulate`, `Wronskian` (symbolic and numeric), and solid-mechanics operators (`SolidDisplacementCondition`, `SolidFixedCondition`, `SolidMechanicsStrain`, `SolidMechanicsStress`, `VonMisesStress`).
