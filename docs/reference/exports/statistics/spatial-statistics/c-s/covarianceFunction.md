# covarianceFunction

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/spatial-statistics/covariance-function.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/spatial-statistics/covariance-function.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
covarianceFunction(name: CovarianceKernelName, params?: CovarianceFunctionParams): CovarianceKernel
```

<!-- END GENERATED -->

Creates a stationary covariance kernel function of a named family.

## Details

- Families: 'squaredExponential' (alias 'rbf'), 'exponential' (alias 'ornsteinUhlenbeck'), 'matern' (exact for nu 0.5, 1.5, 2.5), 'rationalQuadratic', 'periodic', 'whiteNoise', 'linear', 'brownian', 'fractionalBrownian'.
- Parameters: `variance` (default 1), `lengthScale` (default 1), plus `nu`, `alpha`, `period`, `hurst`, `offset` for the families that need them; locations may be numbers or vectors of any dimension.
- The kernel object carries `name`, `params`, `evaluate(x, y)` and `matrix(xs, ys?)`, which builds the Gram matrix.

## Examples

### Basic Examples

```ts
const k = covarianceFunction('squaredExponential', { variance: 1, lengthScale: 2 });
k.evaluate(0, 1); // => 0.8824969025845955
k.matrix([[0], [1]]); // => [[1, 0.8824969025845955], [0.8824969025845955, 1]]
covarianceFunction('whiteNoise').evaluate(0, 0); // => 1
covarianceFunction('brownian').evaluate(2, 3); // => 2
```

## See Also

[`covarianceFunction`](covarianceFunction.md) builds the kernel that [`matrix`](../../../functions/factories/m-r/matrix.md) evaluates; [`pointDensity`](pointDensity.md) estimates the intensity of the observations instead.
