# bayesianMaximization

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/optimize/bayesian-and-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/optimize/bayesian-and-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
bayesianMaximization(f: (x: number[]) => number, boundsInput: BoxBoundsInput, opts: BayesianOptOptions = {}): BayesianMaximizationObject
```

**See Also:** [`BayesianMaximization`](BayesianMaximization.md) · [`BayesianMinimization`](BayesianMinimization.md) · [`GuidedFilter`](../g-h/GuidedFilter.md) · [`SpherePoints`](../s-1/SpherePoints.md) · [`bayesianMinimization`](bayesianMinimization-2.md) · [`guidedFilter`](../g-h/guidedFilter-2.md) · [`spherePoints`](../s-2/spherePoints-2.md)
<!-- END GENERATED -->

Bayesian optimization for the maximum of an expensive objective (Mathematica-style).

## Details

- `bayesianMaximization(f, bounds)` negates `f`, runs the [`bayesianMinimization`](bayesianMinimization-2.md) loop, and flips the sign back, returning a `BayesianMaximizationObject` with `maximumPoint`, `maximumValue`, `configurations`, `evaluationValues`, `iterations` and the surrogate `predictor`.
- The predictor call `predictor(x)` returns `{ mean, std }` of the posterior for the original (non-negated) objective, so a point of high mean and low standard deviation is a confident near-maximum.
- Every option of `bayesianMinimization` applies unchanged: `initialPoints`, `maxIterations`, `acquisition` (`'ei'` or `'ucb'`), `exploration`, `candidates`, `lengthScale`, `noise` and `seed`.

## Examples

### Basic Examples

Maximize `4 - x0^2 - x1^2` over the box `[-2, 2]^2`:

```ts
const r = bayesianMaximization(
  (x) => 4 - (x[0] * x[0] + x[1] * x[1]),
  [
    [-2, 2],
    [-2, 2],
  ],
  { initialPoints: 5, maxIterations: 2, seed: 1 }
);
r.maximumPoint; // => [0.03800183717766714, 0.014922654166625637]
r.maximumValue; // => 3.9983331747637454
```

### Options

Budget five objective evaluations by combining three initial samples with two search iterations.

```ts
const fit = bayesianMaximization((x) => x[0] ** 2, [[-1, 1]], {
  initialPoints: 3,
  maxIterations: 2,
  seed: 1,
});
fit.evaluationValues.length; // => 5
```

## See Also

[`bayesianMinimization`](bayesianMinimization-2.md) is the minimization mirror; [`NMaxValue`](../n/NMaxValue.md) and [`NArgMax`](../n/NArgMax.md) maximize by evaluation instead of by surrogate.
