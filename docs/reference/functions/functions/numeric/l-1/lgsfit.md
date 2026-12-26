# lgsfit

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/regression-fits/named-curve-fits.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/regression-fits/named-curve-fits.ts)

**Surfaces:** functions export

**Usage**

```ts
lgsfit(vx: SplineVectorInput, vy: SplineVectorInput, vg?: SplineVectorInput): number[]
```

**See Also:** [`Fit`](../f-1/Fit.md) · [`LeastSquaresFit`](LeastSquaresFit.md) · [`confidence`](../c-1/confidence.md) · [`genfit`](../g-h/genfit.md) · [`linfit`](linfit.md) · [`lnfit`](lnfit.md) · [`medfit`](../m/medfit.md) · [`multidfit`](../m/multidfit.md)
<!-- END GENERATED -->

Logistic growth-curve fit (Mathcad `lgsfit`).

## Details

- `lgsfit(vx, vy, vg, E?)` fits the logistic model `a / (1 + b * exp(-c x))` to the data from the three-entry guess `vg`; the optional `E` wraps the model in a custom weighting of the same shape the other Mathcad fits use.
- The result is the parameter vector `[a, b, c]` in the model's order.

## Examples

### Basic Examples

A growth curve fit from the unit guess:

```ts
lgsfit([0, 1, 2, 3], [0, 1, 4, 9], [1, 1, 1]); // => [11.989071872946758, 70.9999394567407, 1.7880109323791231]
```

## See Also

[`lnfit`](lnfit.md) fits the log-normal-like curve, and [`confint`](../c-1/confint.md)-style tools read the parameter limits.
