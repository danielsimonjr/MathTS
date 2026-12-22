---
'@danielsimonjr/mathts-functions': minor
'@danielsimonjr/mathts-matrix': patch
'@danielsimonjr/mathts-statistics': patch
'@danielsimonjr/mathts-core': patch
---

Carry physical Units through scalar numeric calculus, root-finding, optimization, and PDE solvers via shared strip/re-attach Unit adapters (`cumtrapz`, `trapz`, `simpson`/`simpsons`, `tanhSinh`, definite `integrate`, `derivativeAt`/`valueAndDerivativeAt`, `newton`, `secant`, `halley`, `fsolve`/`root`, `minimizeScalar`, `minimize`/`maximize`, `minimizeConstrained`, `solvePDE`, and `solveParabolicPDE`), converting compatible inputs to a common scale, attaching derived output units (or returning plain numbers when dimensions cancel), and throwing clear `DimensionError`/`TypeError`/`RangeError` on mismatched dimensions, mixed Unit/number inputs, or non-finite/valueless Units (#1638).
