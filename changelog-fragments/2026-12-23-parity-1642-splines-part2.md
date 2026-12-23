### Added

- **Interpolation and splines, part 2/2 (#1642):** FITPACK-style smoothing and least-squares splines in one and two variables and on the sphere, spline calculus (`splder`, `splantider`, `splint`, `sproot`, `spalde`, `splinsert`), `NdBSpline`, `NdPPoly`, `NearestNDInterpolator`, `KroghInterpolator`, `FloaterHormannInterpolator`, `Thiele`, `rationalint`, `Spline2` and the Wolfram spline descriptors.

### Fixed

- **`splrep` and `UnivariateSpline` with `s > 0` (#1642):** they use the FITPACK algorithm, so knots and coefficients equal those of SciPy. Before, evenly spread knots and a penalty on coefficient differences gave another spline. `splrep` honours `per` for every degree, for smoothing and with given knots, `UnivariateSpline` has the knot limits of SciPy, and `task: -1` without knots and `task: 1` throw instead of being ignored.
- **`bisplrep` and `RectBivariateSpline` with `s > 0` (#1642):** they use the FITPACK algorithms `surfit` and `regrid`. `bisplrep` also has the options `eps`, `nxest` and `nyest`, and throws when only one of `tx` and `ty` is given. `RectBivariateSpline` honours `bbox` for `s = 0` and has the option `maxit`. With `s = 0`, `bisplrep` on a grid chooses the knots of SciPy `bisplrep` instead of those of `RectBivariateSpline`.
- **`spaps` (#1642):** it returns the natural spline with the smallest integral of `(D^m f)^2` and the matching `rho`; before, both came from another smoothing method. The default weights are those of the trapezoidal rule, `tol = 0` gives the natural interpolant, and a negative `tol` gives `rho` directly, as in MATLAB.
- **`spap2` (#1642):** the weights multiply the squared residuals, as in MATLAB; before, they were squared too. A weight vector of the wrong length throws.
