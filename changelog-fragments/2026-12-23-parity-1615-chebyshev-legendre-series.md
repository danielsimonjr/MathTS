### Added

- **Chebyshev and Legendre series (#1615):** all 55 `cheb*` and `leg*` functions of `numpy.polynomial`: arithmetic, evaluation in one to N dimensions and on grids, `der`, `int`, `fit` (weights, `rcond`, a list of degrees, a domain and `full` diagnostics), companion matrices, roots, Vandermonde matrices, weights, conversions to and from power series, `chebpts1`, `chebpts2` and `chebinterpolate`. One kernel with the recurrence of the family as its parameter serves every family. The coefficients can be complex. The results agree with NumPy 2.5.5.
