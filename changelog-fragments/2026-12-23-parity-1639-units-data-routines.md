### Added

- **Units in data and matrix routines (#1639):** `polyFit`, `polyfit`, `linregress`, `leastSquares`, `lstsq`, `linsolve`, `curvefit`, `levenbergMarquardt`, `interp`, `interp1`, `interp1d`, `linterp`, `interpolate`, `cspline`, `lspline`, `pspline`, `pchip`, `pchipInterp`, `lagrangeInterp`, `newtonInterp` and `hermiteInterp` accept Units, convert mixed units of one dimension, and return coefficients, slopes, covariances and values with their units. `round`, `floor`, `ceil` and `fix` accept a Unit without a second argument (in the unit as written), and `mod` accepts two Units. The names of mathjs keep the behaviour of mathjs in `compat`.

### Fixed

- **`interpolate` with the methods `'pchip'`, `'akima'` and `'makima'` (#1639):** the documented methods no longer throw "unsupported kind".
