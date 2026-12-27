# polyfitc

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/regression-fits/polynomial-regression.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/regression-fits/polynomial-regression.ts)

**Surfaces:** functions export

**Usage**

```ts
polyfitc(X: PredictorInput, Y: SplineVectorInput, terms: PolynomialTerms, conf = 0.95): PolynomialTermStatistics[]
```

**See Also:** [`polycoeff`](polycoeff.md) · [`polyfitstat`](polyfitstat.md)
<!-- END GENERATED -->

Polynomial regression coefficient table.

## Details

- `polyfitc(vx, vy, degree)` fits the polynomial of the given degree and returns one row per term — powers of the single variable `A` — carrying `term`, `coefficient`, `stdError`, the confidence limits `ciLow`/`ciHigh`, the variance-inflation factor `vif`, the t statistic and its `p` value.

## Examples

### Basic Examples

The parabola through `y = x^2` data recovers its AA coefficient:

```ts
polyfitc([0, 1, 2, 3], [0, 1, 4, 9], 2)[2].coefficient; // => 1.0000000000000009
```

## See Also

[`polyfitstat`](polyfitstat.md) adds the ANOVA and diagnostics, and [`linfit`](../l-1/linfit.md) is the free-basis form.
