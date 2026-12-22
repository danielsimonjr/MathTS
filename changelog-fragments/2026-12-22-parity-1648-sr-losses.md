### Added

- **Symbolic regression losses, objectives, and linear Pareto scoring (#1648):** added the full LossFunctions.jl / PySR 2.7.3 suite of 11 distance losses (`l2`, `l1`, `huber`, `lp`, `epsilon-ins`, `l1-epsilon-ins`, `l2-epsilon-ins`, `log-cosh`, `logit-dist`, `periodic`, `quantile`) and 12 binary-classification margin losses (`hinge`, `l1-hinge`, `l2-hinge`, `smoothed-l1-hinge`, `modified-huber`, `perceptron`, `exp`, `sigmoid`, `dwd-margin`, `l2-margin`, `logit-margin`, `zero-one`) with analytical derivatives, parameterized specs, exported descriptor constructors, upfront `{-1, +1}` target validation, and derivative-free Nelder-Mead routing for `ZeroOneLoss`; added custom elementwise `loss`, full-objective `lossFunction`, expression-level `lossFunctionExpression`, `lossReduction: 'sum' | 'mean'`, soft `dimensions.penalty`, and `lossScale: 'log' | 'linear'` on `searchScalars` / `runScalarSearch`.

### Changed

- **`scoreFront` linear scale (#1648):** `scoreFront(front, { lossScale: 'linear' })` now computes PySR's `-dLoss / dComplexity` (`0` for the first row, `(prev.loss - row.loss) / (row.complexity - prev.complexity)` thereafter, supporting zero and negative losses) instead of returning `null`.
- **`HuberLoss(delta)` standardization (#1600 / #1648):** `huberLoss(delta)` and `{ name: 'huber', delta }` follow LossFunctions.jl (`0.5 * r^2` for `|r| <= delta`, `delta * (|r| - 0.5 * delta)` outside, default `delta = 1`).
