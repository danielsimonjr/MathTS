# VariogramFunction

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/wolfram-and-mathcad-1685.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/wolfram-and-mathcad-1685.ts)

**Surfaces:** functions export

**Usage**

```ts
VariogramFunction(model?: VariogramModelFamily | ((h: number) => number), params?: VariogramParameters): VariogramFunctionModel
```

**See Also:** [`TakeLargestBy`](TakeLargestBy.md) · [`TakeSmallest`](TakeSmallest.md) · [`TakeSmallestBy`](TakeSmallestBy.md) · [`TimeObject`](TimeObject.md) · [`VSmooth`](VSmooth.md) · [`VarianceEstimatorFunction`](VarianceEstimatorFunction.md) · [`WatershedComponents`](../w-z/WatershedComponents.md) · [`Weights`](../w-z/Weights.md)
<!-- END GENERATED -->

An isotropic theoretical semivariogram model (`VariogramFunction` parity).

## Details

- The model family is `'Spherical'` (default), `'Exponential'`, `'Gaussian'`, `'Cubic'`, `'Linear'`, `'Power'`, `'Matern'`, `'HoleEffect'`, `'Nugget'`, or a custom `(h) => number` function.
- `{ sill, range, nugget, exponent, nu }` parameterize the family; `range` must be positive, `sill`/`nugget` non-negative, `nu` in `{0.5, 1.5, 2.5}`, and the `Power` exponent in `(0, 2)`.
- The descriptor gives `evaluate(h)` for `h ≥ 0`, `covariance(h)` (`sill + nugget − γ(h)`, NaN for unbounded families), and `evaluatePoints(p1, p2)` at the Euclidean lag.

## Examples

### Basic Examples

```ts
VariogramFunction('Spherical', { sill: 2, range: 4 }).evaluate(2); // => 1.375
VariogramFunction('Exponential').evaluate(1); // => 0.6321205588285577
```

### Scope

```ts
VariogramFunction('Linear').evaluate(3.5); // => 3.5
```

## See Also

[`BinnedVariogramList`](../../statistical-models/a-c/BinnedVariogramList.md) summarizes observed semivariances by lag. [`EstimatedVariogramModel`](../../statistical-models/d-e/EstimatedVariogramModel.md) fits a model to data.
