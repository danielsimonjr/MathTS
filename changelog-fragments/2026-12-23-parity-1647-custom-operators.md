### Added

- **User-defined operators in symbolic regression (#1647, 5 rows):** `defineScalarOperator` registers a function with an optional gradient, for one argument or more. `defineScalarOperatorFromFormula('inv(x) = 1/x')` reads the operator and its derivative from a formula. `SymbolicRegressor` takes names, handles and formulas in `binaryOperators` and `unaryOperators`, and `operators: { 1: [...], 2: [...], 3: [...] }` (`scalarOperatorSet`).
