# confidence

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/regression-fits/named-curve-fits.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/regression-fits/named-curve-fits.ts)

**Surfaces:** functions export

**Usage**

```ts
confidence(vx: SplineVectorInput, vy: SplineVectorInput, F: (x: number, b: number[]) => number, b: SplineVectorInput, conf = 0.95): [number, number][]
```

**See Also:** [`Fit`](../f-1/Fit.md) · [`LeastSquaresFit`](../l-1/LeastSquaresFit.md) · [`genfit`](../g-h/genfit.md) · [`lgsfit`](../l-1/lgsfit.md) · [`linfit`](../l-1/linfit.md) · [`lnfit`](../l-1/lnfit.md) · [`medfit`](../m/medfit.md) · [`multidfit`](../m/multidfit.md)
<!-- END GENERATED -->

Confidence limits for the parameters of a fitted model (Mathcad `confidence`).

## Details

- `confidence(vx, vy, F, b, conf)` builds the Jacobian of the model `F(x, b)` at the fitted parameters `b`, infers the parameter covariance from the residuals, and returns one `[lower, upper]` row per parameter at the level `conf` (default `0.95`).
- The row is centered on the parameters `b` the caller passes, so `b` should be the output of a fit ([`linfit`](../l-1/linfit.md), [`genfit`](../g-h/genfit.md), ...), not a guess.
- `conf` must lie in `(0, 1)`; the degrees of freedom is `n - length(b)`.

## Examples

### Basic Examples

Limits for the least-squares line through `y = x^2` data:

```ts
const b = linfit([0, 1, 2, 3], [0, 1, 4, 9], (x) => [1, x]);
confidence([0, 1, 2, 3], [0, 1, 4, 9], (x, u) => u[0] + u[1] * x, b); // => [[-6.090967365629831, 4.090967365629828], [0.2787634786526252, 5.721236521347375]]
```

## See Also

[`confint`](confint.md) is the MATLAB form over a fit object, and [`predint`](../p/predint.md) bounds new observations.
