---
'@danielsimonjr/mathts-functions': minor
---

Add full PySR 2.7.3 / LossFunctions.jl symbolic regression losses and objectives (#1648):

- Add all 11 regression distance losses (`l2`, `l1`, `huber`, `lp`, `epsilon-ins`, `l1-epsilon-ins`, `l2-epsilon-ins`, `log-cosh`, `logit-dist`, `periodic`, `quantile`) and all 12 binary-classification margin losses (`hinge`, `l1-hinge`, `l2-hinge`, `smoothed-l1-hinge`, `modified-huber`, `perceptron`, `exp`, `sigmoid`, `dwd-margin`, `l2-margin`, `logit-margin`, `zero-one`) with analytical derivatives, parameterized specs, and exported descriptor constructors (`l2DistLoss`, `l1DistLoss`, `huberLoss`, `lpDistLoss`, `epsilonInsLoss`, `l1EpsilonInsLoss`, `l2EpsilonInsLoss`, `logCoshLoss`, `logitDistLoss`, `periodicLoss`, `quantileLoss`, `hingeLoss`, `l1HingeLoss`, `l2HingeLoss`, `smoothedL1HingeLoss`, `modifiedHuberLoss`, `perceptronLoss`, `expLoss`, `sigmoidLoss`, `dwdMarginLoss`, `l2MarginLoss`, `logitMarginLoss`, `zeroOneLoss`), upfront `{-1, +1}` target validation for margin losses, and automatic derivative-free Nelder-Mead routing for `ZeroOneLoss`. Note: `HuberLoss(delta)` uses the standard LossFunctions.jl formula (`0.5 * r^2` for `|r| <= delta`, `delta * (|r| - 0.5 * delta)` outside, default `delta = 1`).
- Accept custom elementwise loss functions `(pred, obs, weight) => number`, full-objective `lossFunction(node, dataset)`, and expression-level `lossFunctionExpression(expr, dataset)` in `searchScalars` / `runScalarSearch` (rejecting `parallel` when JS closures are supplied).
- Add `lossReduction: 'sum' | 'mean'` (default `'sum'`) across `fitScalarParameters`, `searchScalars`, and `runScalarSearch`.
- Add soft dimensional constraint penalty `dimensions.penalty` (`loss + penalty` instead of hard `+Infinity` rejection when set).
- Expose `lossScale: 'log' | 'linear'` on `searchScalars` / `runScalarSearch`, and update `scoreFront(front, { lossScale: 'linear' })` to compute PySR's `-dLoss / dComplexity` (with first row `0`, supporting zero and negative losses) instead of `null`.
