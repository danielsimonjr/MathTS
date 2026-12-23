---
'@danielsimonjr/mathts-expression': minor
'@danielsimonjr/mathts-functions': minor
---

Implement parity issue #1647: user-defined operators for symbolic regression. `defineScalarOperator` registers functions of any number of arguments, `defineScalarOperatorFromFormula('inv(x) = 1/x')` reads a formula, and `scalarOperatorSet` takes operators keyed by arity, as the `operators` option of `SymbolicRegressor` does.
