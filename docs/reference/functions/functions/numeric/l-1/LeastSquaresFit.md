# LeastSquaresFit

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/regression-fits/named-curve-fits.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/regression-fits/named-curve-fits.ts)

**Surfaces:** functions export

**Usage**

```ts
LeastSquaresFit(vx: SplineVectorInput, vy: SplineVectorInput, F: (x: number, b: number[]) => number, guess: SplineVectorInput, conf?: number, options?: LeastSquaresFitOptions): [number, number, number][]
LeastSquaresFit(vx: UnitVectorInput, vy: UnitVectorInput, F: (x: never, b: never[]) => NumericOrUnit, guess: UnitVectorInput, conf?: number, options?: LeastSquaresFitOptions): NumericOrUnit[][]
LeastSquaresFit(vx: UnitVectorInput, vy: UnitVectorInput, F: ((x: number, b: number[]) => number) | ((x: never, b: never[]) => NumericOrUnit), guess: UnitVectorInput, conf = 0.95, options: LeastSquaresFitOptions = {}): NumericOrUnit[][]
```

**See Also:** [`Fit`](../f-1/Fit.md) · [`confidence`](../c-1/confidence.md) · [`genfit`](../g-h/genfit.md) · [`lgsfit`](lgsfit.md) · [`linfit`](linfit.md) · [`lnfit`](lnfit.md) · [`medfit`](../m/medfit.md) · [`multidfit`](../m/multidfit.md)
<!-- END GENERATED -->

Parameter confidence table of a weighted least-squares fit (Mathcad `LeastSquaresFit`).

## Details

- `LeastSquaresFit(vx, vy, E, guess, conf?, options?)` fits the model `E(x, b)` by least squares from the guess and returns one row `[value, lower, upper]` per parameter — the fitted value with its confidence limits at the level `conf` (default `0.95`).
- `options.Stdy` carries per-point standard deviations, `options.LBUB` box bounds, and `options.Acc` the tolerance.
- Units run end to end like the other Mathcad fits.

## Examples

### Basic Examples

A line fit's parameter table:

```ts
LeastSquaresFit([0, 1, 2, 3], [0, 1, 4, 9], (x, b) => b[0] + b[1] * x, [1, 1]);
// => [[-1, -6.0909673656375265, 4.090967365636212], [3, 0.2787634786470874, 5.721236521353541]]
```

## See Also

[`genfit`](../g-h/genfit.md) returns the bare parameters, [`confidence`](../c-1/confidence.md) is the two-column variant over raw fits.
