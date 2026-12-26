# genfit

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/regression-fits/named-curve-fits.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/regression-fits/named-curve-fits.ts)

**Surfaces:** functions export

**Usage**

```ts
genfit(vx: SplineVectorInput, vy: SplineVectorInput, vg: SplineVectorInput, F: GeneralModel, options: GenfitOptions & { fullOutput: true }): GeneralFitResult
genfit(vx: SplineVectorInput, vy: SplineVectorInput, vg: SplineVectorInput, F: GeneralModel, options?: GenfitOptions & { fullOutput?: false }): number[]
genfit(vx: UnitVectorInput, vy: UnitVectorInput, vg: UnitVectorInput, F: GeneralModel<never>, options: GenfitOptions & { fullOutput: true }): GeneralFitResult<NumericOrUnit>
genfit(vx: UnitVectorInput, vy: UnitVectorInput, vg: UnitVectorInput, F: GeneralModel<never>, options?: GenfitOptions & { fullOutput?: false }): NumericOrUnit[]
genfit(vx: UnitVectorInput, vy: UnitVectorInput, vg: UnitVectorInput, F: GeneralModel | GeneralModel<never>, options: GenfitOptions = {}): NumericOrUnit[] | GeneralFitResult<NumericOrUnit>
```

**See Also:** [`Fit`](../f-1/Fit.md) · [`LeastSquaresFit`](../l-1/LeastSquaresFit.md) · [`confidence`](../c-1/confidence.md) · [`lgsfit`](../l-1/lgsfit.md) · [`linfit`](../l-1/linfit.md) · [`lnfit`](../l-1/lnfit.md) · [`medfit`](../m/medfit.md) · [`multidfit`](../m/multidfit.md)
<!-- END GENERATED -->

General nonlinear least-squares fit (Mathcad `genfit`).

## Details

- `genfit(vx, vy, vg, F, options?)` fits the model `F(x, u)` to the data by Gauss-Newton from the guess `vg`; `F` may return the value alone or `[value, du0, du1, ...]` with analytic derivatives.
- The data, the guesses and the model may carry units end to end; the parameters and predictions keep them.
- `fullOutput: true` returns a `{ params, sigma, jacobian, ... }` style result instead of the bare parameter vector; `maxIter` bounds the loop.

## Examples

### Basic Examples

The exponential decay `u0 * exp(-u1 * x)` from the guess `(1, 1)`:

```ts
genfit([0, 1, 2, 3], [3, 1.8, 1.1, 0.7], [1, 1], (x, u) => u[0] * Math.exp(-u[1] * x)); // => [2.9909774472254624, 0.49677545577069326]
```

Analytic derivatives land on the same values:

```ts
genfit([0, 1, 2, 3], [3, 1.8, 1.1, 0.7], [1, 1], (x, u) => [
  u[0] * Math.exp(-u[1] * x),
  Math.exp(-u[1] * x),
  -x * u[0] * Math.exp(-u[1] * x),
]);
// => [2.9909774472254673, 0.49677545577069604]
```

## See Also

[`linfit`](../l-1/linfit.md) fits linear bases, [`confidence`](../c-1/confidence.md) bounds the parameters, and [`multidfit`](../m/multidfit.md) handles several independent variables.
