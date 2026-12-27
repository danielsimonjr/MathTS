# rationalfit

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/regression-fits/rational-regression.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/regression-fits/rational-regression.ts)

**Surfaces:** functions export

**Usage**

```ts
rationalfit(vx: SplineVectorInput, vy: SplineVectorInput, conf = 0.95, m?: number, n?: number, options: RationalFitOptions = {}): CoefficientRow[]
```

**See Also:** [`rationalfitnp`](rationalfitnp.md)
<!-- END GENERATED -->

Rational-model fit with confidence limits (Mathcad `rationalfit`).

## Details

- `rationalfit(vx, vy, conf, m, n, options?)` fits the rational model `p(x) / q(x)` — numerator of order `m`, denominator of order `n` — and returns one `[value, lower, upper]` row per parameter at the confidence level `conf` (default `0.95`); without explicit orders the total order rises until the reduced chi-square settles at most `1`.
- `options.Stdy` weights, `LBUB` bounds and `Acc` the tolerance complete the call; the data needs more points than parameters.

## Examples

### Basic Examples

A first-over-first rational through four points:

```ts
rationalfit([0, 1, 2, 3], [1, 1.5, 1.8, 2], 0.95, 1, 1).map((row) => row[0]); // => [1, 1, 0.33333333333333337]
```

## See Also

[`rationalfitnp`](rationalfitnp.md) adds the numerical polish, [`rationalint`](rationalint.md) integrates the fitted model, and [`linfit`](../l-1/linfit.md) fits plain bases.
