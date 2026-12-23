---
'@danielsimonjr/mathts-matrix': minor
'@danielsimonjr/mathts-arithmetic': minor
'@danielsimonjr/mathts-statistics': minor
'@danielsimonjr/mathts-functions': minor
---

Units in the fitting, interpolation, rounding and matrix routines (#1639): `polyFit`, `polyfit`, `linregress`, `leastSquares`, `lstsq`, `linsolve`, `curvefit`, `levenbergMarquardt`, the interpolation and spline functions, `round`/`floor`/`ceil`/`fix` with one argument, and `mod` convert the units of their arguments and return Units. A wrong dimension throws a `DimensionError`.
