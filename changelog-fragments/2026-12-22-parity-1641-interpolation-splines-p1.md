### Added

- **Interpolation and splines parity part 1 (`#1641` / `FN-NUM-6-p1`):** added NumPy, SciPy, MATLAB, and Mathcad interpolation and spline primitives to `@danielsimonjr/mathts-functions`:
  - **Piecewise polynomials & Bernstein forms:** `PPoly`, `mkpp`, `ppmak`, `unmkpp`, `ppval`, `BernsteinBasis`, `BPoly`
  - **1-D cubic, shape-preserving, and gridded interpolators:** `CubicSpline`, `spline`, `csapi`, `csape`, `lspline`, `pspline`, `PchipInterpolator`, `Akima1DInterpolator`, `makima`, `interp`, `linterp`, `interp1`, `interp1d`, `interpft`
  - **Knot utilities & B-spline fitting:** `sorted`, `brk2knt`, `knt2brk`, `knt2mlt`, `augknt`, `aveknt`, `aptknt`, `chbpnt`, `optknt`, `newknt`, `BSpline`, `make_interp_spline`, `splrep`, `splev`, `UnivariateSpline`, `spmak`, `spapi`, `spap2`, `spaps`, `spcrv`, `Binterp`
  - **MATLAB spline forms & `fn*` toolkit:** `csaps`, `cscvn`, `rpmak`, `rsmak`, `rscvn`, `stmak`, `tpaps`, `fnval`, `fn2fm`, `fnbrk`, `fnchg`, `fncmb`, `fnder`, `fndir`, `fnint`, `fnjmp`, `fnmin`, `fnrfn`, `fntlr`, `fnxtr`, `fnzeros`
  - **2-D / N-D gridded, bivariate, and scattered interpolation:** `RegularGridInterpolator`, `griddedInterpolant`, `interp2`, `interp3`, `BivariateSpline`, `RectBivariateSpline`, `bisplrep`, `bisplev`, `Bicubic2D`, `LinearNDInterpolator`, `CloughTocher2DInterpolator`, `scatteredInterpolant`, `griddatan`
  - **Rational, barycentric, surfaces, and smoothing:** `BarycentricInterpolator`, `barycentric_interpolate`, `AAA`, `padecoef`, `BezierSurface`, `BSplineSurface`, `franke`, `smooth`, `datastats`, `EstimatedBackground`
  - **Backward-compatible upgrades on existing exports:** added optional `bcType` to `cubicSpline` and `cspline`, extended `interpolate` methods/options, added optional `method` to `griddata` (default `'idw'`), optional `options` (`degree`, `smoothing`, `epsilon`) to `rbfInterpolate`, and optional `options`/method to `interpn` (default multilinear with `boundsError: true`).

### Fixed

- **Unified PCHIP endpoint slopes (`#1641`):** consolidated the Fritsch-Carlson 3-point one-sided endpoint derivative helper across `pchip`, `pchipInterp`, and `PchipInterpolator`, and pinned the SciPy reference value for `pchip([0, 1, 2, 4, 7], [0, 2, 3, 3.5, 9], 0.5)`.
