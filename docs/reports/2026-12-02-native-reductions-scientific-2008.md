# Dimension reduction reference observations

On the `[[0, 1], [2, 3]]` input, NumPy 2.3.5 returns a one-dimensional ndarray for `mean`, `median`, `var`, and `std` along axis 0. Native MathTS direct calls return one-dimensional Arrays for Array inputs and for boxed and matrix-package dense and sparse matrices. This is a container mapping of the NumPy result.

NumPy defaults `var` and `std` to `ddof=0`. MathTS defaults to unbiased sample variance and standard deviation, equivalent to `ddof=1` for this case. MathTS's `uncorrected` normalization produces the NumPy default values. Existing callers can select either normalization explicitly.

SciPy 1.17.0 `csr_matrix.mean(axis=0)` returns a `numpy.matrix` row with shape `[1, 2]`. MathTS direct reductions return a one-dimensional Array for sparse operands. The expression entry point uses one-based dimensions, while direct JavaScript calls use zero-based dimensions. Native matrix-package instances now receive the same dimension conversion as boxed matrices and Arrays. Expression result shape and storage still differ across matrix representations and need a separately specified native contract before changing them. MathJS 15.3.0 returns a sparse column for the same reduction and rejects a `median` dimension; those behaviors are not used to select the native contract.
