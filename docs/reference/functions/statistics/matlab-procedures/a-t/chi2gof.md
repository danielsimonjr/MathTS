# chi2gof

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/matlab-procedures/goodness-of-fit.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/matlab-procedures/goodness-of-fit.ts)

**Surfaces:** functions export

**Usage**

```ts
chi2gof(x: Sample, options?: Chi2GofOptions): Chi2GofResult
```

**See Also:** [`jbtest`](jbtest.md)
<!-- END GENERATED -->

Chi-square goodness-of-fit test with automatic binning.

## Details

- `chi2gof(x, options)` counts the values in bins (`nbins`, `ctrs` or `edges`) and compares them with expected counts from `expected` or a `cdf` (default a normal law fitted to the data); outer bins with an expected count below `emin` (default 5) are pooled, and `nparams` discounts the degrees of freedom for fitted parameters.
- `frequency` weights the values and `alpha` (default 0.05) sets the level; NaN values are left out.

## Examples

### Basic Examples

```ts
const r = chi2gof([1, 2, 2, 3, 3, 3, 4, 4, 5], {
  edges: [0.5, 2.5, 3.5, 5.5],
  expected: [3, 3, 3],
  emin: 1,
});
r.statistic; // => 0
r.pValue; // => 1
```

## See Also

[`chiSquareTest`](../../tests-of-significance/a-p/chiSquareTest.md) tests counts that are already there; [`lillietest`](../../matlab-inference/k-z/lillietest.md) is the continuous form; [`chi2inv`](../../named-distributions/b-h/chi2inv.md) reads the critical value.
