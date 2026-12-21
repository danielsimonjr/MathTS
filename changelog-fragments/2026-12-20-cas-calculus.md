### Fixed

- **CAS calculus (#1598)**. `series` preserves poles, fractional powers and rational coefficients. `limit` checks jumps and common forms at infinity. The numerical fallback reuses sample magnitudes to keep the browser bundle within budget. `solve` includes complex roots above degree three.
- **Integration (#1598)**. `integrate` uses the symbolic integrator and adaptive quadrature. `quad` and `nintegrate` accept infinite bounds. Both functions raise a `RangeError` for non-finite estimates on infinite intervals. Divergent definite integrals such as `1/x` on [0, 1] raise a `RangeError`.
