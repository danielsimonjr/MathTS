# Matrix inputs to functions that take callbacks (#1873)

The 191-fixture numeric matrix audit excludes function-valued arguments. A separate probe used the public bundled functions and the callback examples from `functions/tests/fixtures/public-api-calls.ts`. For each example it ran an Array reference, replaced top-level numeric Arrays with dense matrices, and supplied the same callback through the expression scope. The probe used the integrated matrix build with the evaluator adapter removed.

| Functions                           | Direct result with a matrix                                            | Expression result  |
| ----------------------------------- | ---------------------------------------------------------------------- | ------------------ |
| bfgs, nelderMead                    | Threw on the starting point                                            | Undefined function |
| gradientDescent, levenbergMarquardt | Returned an empty solution and a non-finite objective or residual norm | Undefined function |
| fsolve, root                        | Rejected the starting point                                            | Undefined function |
| numericJacobian, hessian            | Returned a zero Jacobian or an empty Hessian                           | Undefined function |
| monteCarloIntegrate                 | Rejected the matrix of bounds                                          | Undefined function |
| astar                               | Matched the reference path and cost                                    | Undefined function |

Two other fixtures need better references. The public `gradient` is a sample-based gradient, and the callback example threw even with the Array input. For `funm`, the reference contained non-finite entries. Neither fixture establishes a matrix-input verdict.

The optimizer regressions in `functions/tests/callback-optimizers-1873.test.ts` check the complete result record, including the solution and the convergence flag. They use boxed vectors, native dense rows and native sparse columns. The optimizer passes coordinate Arrays to objective and residual callbacks, as it does for Array starting points.
