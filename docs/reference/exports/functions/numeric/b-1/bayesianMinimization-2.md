# bayesianMinimization

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/optimize/bayesian-and-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/optimize/bayesian-and-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
bayesianMinimization(f: (x: number[]) => number, boundsInput: BoxBoundsInput, opts: BayesianOptOptions = {}): BayesianMinimizationObject
```

**See Also:** [`BayesianMaximization`](BayesianMaximization.md) · [`BayesianMinimization`](BayesianMinimization.md) · [`GuidedFilter`](../g-h/GuidedFilter.md) · [`SpherePoints`](../s-1/SpherePoints.md) · [`bayesianMaximization`](bayesianMaximization-2.md) · [`guidedFilter`](../g-h/guidedFilter-2.md) · [`spherePoints`](../s-2/spherePoints-2.md)
<!-- END GENERATED -->

Bayesian optimization of an expensive objective over a box (Mathematica-style).

## Details

- `bayesianMinimization(f, bounds)` evaluates the black-box `f` on a space-filling design, then samples the candidates that maximize the Gaussian-process acquisition for `options.maxIterations` rounds (default `25`), and returns a `BayesianMinimizationObject` with `minimumPoint`, `minimumValue`, `configurations`, `evaluationValues`, `iterations` and the surrogate `predictor`.
- The predictor is callable at any point as `predictor(x) => { mean, std }`, the posterior of the RBF-kernel Gaussian process.
- `options.initialPoints` (default `max(5, 2 dim)`) sets the design size, `options.acquisition` selects `'ei'` (Expected Improvement, default) or `'ucb'` (Upper Confidence Bound), `options.exploration` weighs exploration (default `0.01` for EI, `2.0` for UCB), `options.candidates` (default `256`) bounds the acquisition search, and `options.lengthScale`, `options.noise` (default `1e-6`) and `options.seed` tune the surrogate.
- Every bound pair needs finite `lo < hi`; the result object holds the raw arrays the run evaluated, so its length reports the real evaluation count.

## Examples

### Basic Examples

Minimize the parabola `x0^2 + x1^2` over the box `[-2, 2]^2`:

```ts
const r = bayesianMinimization(
  (x) => x[0] * x[0] + x[1] * x[1],
  [
    [-2, 2],
    [-2, 2],
  ],
  { initialPoints: 5, maxIterations: 2, seed: 1 }
);
r.minimumPoint; // => [0.03800183717766714, 0.014922654166625637]
r.minimumValue; // => 0.001666825236254634
```

The surrogate predicts mean and uncertainty at any query point:

```ts
const r = bayesianMinimization(
  (x) => x[0] * x[0] + x[1] * x[1],
  [
    [-2, 2],
    [-2, 2],
  ],
  { initialPoints: 5, maxIterations: 2, seed: 1 }
);
r.predictor([0, 0]).mean; // => 0.010144259048146864
```

### Options

Budget five objective evaluations by combining three initial samples with two search iterations.

```ts
const fit = bayesianMinimization((x) => x[0] ** 2, [[-1, 1]], {
  initialPoints: 3,
  maxIterations: 2,
  seed: 1,
});
fit.evaluationValues.length; // => 5
```

## See Also

[`bayesianMaximization`](bayesianMaximization-2.md) is the maximization mirror; [`basinhopping`](basinhopping.md) and [`dualAnnealing`](../d/dualAnnealing.md) search without surrogate models.
