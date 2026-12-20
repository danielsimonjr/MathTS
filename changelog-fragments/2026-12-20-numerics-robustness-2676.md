### Fixed

- **`nelderMead` and `minimize` no longer stop early on 1-D problems (#2672, #2676):** the convergence test compared function values only, so a 1-D simplex whose two vertices straddle the minimum with equal values stopped and reported `converged: true` (`nelderMead(x => (x[0] - 3) ** 2, [0])` returned `x = [2.95]`). Convergence now also requires the vertex positions to settle, as SciPy's Nelder-Mead does, under both the relative and the absolute tolerance rules.
- **`loess` no longer returns `NaN` when every selected neighbour is at the maximum distance (#2673, #2676):** the neighbourhood radius is widened slightly past the `k`-th distance, the singularity test is scale-free, two selected neighbours give the straight line through them instead of the nearest value, `k` is clamped to the number of samples so `bandwidth > 1` no longer throws, and an empty `xs` throws `RangeError`.

### Added

- **`filtfilt(b, a, x, { padlen })` and `decimate(x, q, { padlen })` (#2676):** an optional padding length, an integer `0 ≤ padlen < x.length` (`0` means no padding), as in `scipy.signal.filtfilt`. The default padding is unchanged, so `decimate` still needs at least 16 samples by default; a shorter signal can now be decimated with an explicit `padlen`. The JSDoc and `docs/reference/functions.md` state the minimum length and that `decimate` uses a Butterworth order-4 filter where SciPy's default IIR `decimate` uses a Chebyshev type I filter of order 8.

### Changed

- **`welchPSD` dispatch is uniform (#2676):** every option combination goes through `welchPSDDispatch`, and `multiTaperPSD` uses the same dispatch for every taper. The dispatch takes the window coefficients and detrending and keeps the SciPy-convention calls on JS, because the AS `welch_psd_f64` kernel implements only the legacy convention; results are unchanged.
