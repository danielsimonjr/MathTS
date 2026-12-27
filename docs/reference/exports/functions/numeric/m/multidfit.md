# multidfit

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/regression-fits/named-curve-fits.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/regression-fits/named-curve-fits.ts)

**Surfaces:** functions export

**Usage**

```ts
multidfit(X: readonly (readonly number[])[], Y: PredictorInput, G: SplineVectorInput, F: (x: number[], u: number[]) => number): number[]
```

**See Also:** [`Fit`](../f-1/Fit.md) · [`LeastSquaresFit`](../l-1/LeastSquaresFit.md) · [`confidence`](../c-1/confidence.md) · [`genfit`](../g-h/genfit.md) · [`lgsfit`](../l-1/lgsfit.md) · [`linfit`](../l-1/linfit.md) · [`lnfit`](../l-1/lnfit.md) · [`medfit`](medfit.md)
<!-- END GENERATED -->

Nonlinear fit of several independent variables (Mathcad `multidfit`).

## Details

- `multidfit(X, Y, G, F)` fits the model of one design row `(x, u) => y` to the results `Y` — a vector, or a matrix whose columns hold replicates padded with `NaN` — from the guess `G`.
- The result is the parameter vector; units run through as in the other Mathcad fits.
- One column per variable; the model reads a row via destructuring.

## Examples

### Basic Examples

A bilinear model on four design rows:

```ts
const X = [
  [1, 2],
  [2, 1],
  [3, 5],
  [4, 4],
];
multidfit(X, [5, 4, 13, 12], [1, 1], (x, u) => u[0] * x[0] + u[1] * x[1]); // => [1, 2]
```

## See Also

[`genfit`](../g-h/genfit.md) handles one variable, and [`nlmefit`](../n/nlmefit.md) adds the mixed-effects layer.
