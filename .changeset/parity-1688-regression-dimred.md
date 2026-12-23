---
'@danielsimonjr/mathts-statistics': minor
'@danielsimonjr/mathts-functions': minor
---

Implement STAT-7 regression models and dimensionality reduction parity across all 67 symbols (#1688):

- Fix `glm` unknown-family validation and add `binomial` (`logit`/`probit`/`cloglog`), `normal`/`gaussian`, and `inversegaussian` families alongside `glmfit` and `fitglm`.
- Upgrade `principalComponentAnalysis` (`pca`) with SVD-backed `latent`, `tsquared`, `mu`, `Centered`, `Weights`, and `VariableWeights`, and add `regress` with confidence and residual-outlier intervals.
- Add multivariate and dimensionality-reduction methods (`cmdscale`, `mdscale`, `pcacov`, `pcares`, `ppca`, `rotatefactors`, `factoran`, `nnmf`, `plsregress`).
- Add regression design and inference helpers (`x2fx`, `designMatrix`, `coefCI`, `coefTest`, `devianceTest`, `testDeviance`, `glmval`, `invpred`, `polyconf`, `regstats`).
- Add regression fitting, regularization, and mixed-effects models (`fitmnr`, `fitrgp`, `lassoglm`, `mvregress`, `mvregresslike`, `robustfit`, `stepwisefit`, `stepwiselm`, `stepwiseglm`, `fitlmcens`, `fitrqlinear`, `fitlme`, `fitlmematrix`, `fitglme`, `fixedEffects`, `randomEffects`, `covarianceParameters`, plus `ridge` standardization and `lasso` path/CV options).
- Add model objects (`LinearModel`, `GeneralizedLinearModel`, `LinearMixedModel`, `GeneralizedLinearMixedModel`, `MultinomialRegression`, `CensoredLinearModel`, and Mathematica-style model specs `ModelFit`, `FittedModel`, `ModelFitReport`, `PolynomialModel`, `ExponentialModel`, `LogModel`, `PowerModel`, `PeriodicModel`, `FormulaModel`, `ProbitModelFit`, `KernelModelFit`, `LocalModelFit`, `TimeSeriesModelFit`, `DecisionTreeModel`, `NearestModel`, `PerceptronModel`, `VariogramModel`, `EstimatedVariogramModel`, `SystemModel`).
