# linfit

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/regression-fits/named-curve-fits.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/regression-fits/named-curve-fits.ts)

**Surfaces:** functions export

**Usage**

```ts
linfit(vx: SplineVectorInput, vy: SplineVectorInput, F: LinearBasis): number[]
```

**See Also:** [`Fit`](../f-1/Fit.md) · [`LeastSquaresFit`](LeastSquaresFit.md) · [`confidence`](../c-1/confidence.md) · [`genfit`](../g-h/genfit.md) · [`lgsfit`](lgsfit.md) · [`lnfit`](lnfit.md) · [`medfit`](../m/medfit.md) · [`multidfit`](../m/multidfit.md)
<!-- END GENERATED -->

Linear least-squares fit over arbitrary basis functions (Mathcad `linfit`).

## Details

- `linfit(vx, vy, F)` fits the model `sum u_k F_k(x)` — the returned basis functions of the callable `F` — to the data by linear least squares, returning the parameter vector.
- The bases may carry units; the parameters keep the ratio of value to basis units.
- Nonlinear models belong to `genfit`; the confidence of these parameters comes from `confidence` or [`LeastSquaresFit`](LeastSquaresFit.md).

## Examples

### Basic Examples

Fit `u0 + u1 x` and read the parameters:

```ts
linfit([0, 1, 2, 3], [0, 1, 4, 9], (x) => [1, x]); // => [-1, 3]
```

## See Also

[`LeastSquaresFit`](LeastSquaresFit.md) adds the confidence table, and [`confidence`](../c-1/confidence.md) bounds the parameters of any fit.
