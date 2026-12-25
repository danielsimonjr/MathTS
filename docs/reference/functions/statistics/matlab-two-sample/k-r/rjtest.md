# rjtest

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/matlab-two-sample/ryan-joiner-test.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/matlab-two-sample/ryan-joiner-test.ts)

**Surfaces:** functions export

**Usage**

```ts
rjtest(x: ArrayLike<number> | VectorMatrix, options?: RjtestOptions): RjtestResult
```

<!-- END GENERATED -->

Ryan-Joiner test of normality: the correlation of the ordered sample with normal scores.

## Details

- The statistic is the Pearson correlation of the ordered sample with the normal scores of `(i - 3/8)/(n + 1/4)`; it is near 1 for a normal sample.
- The p-value comes from a table of simulated critical values for sizes 3 to 2,000 and levels 0.001 to 0.99; a p-value outside that range is returned as that end. `mctol` runs a simulation of the p-value to the tolerance instead.
- `alpha` (default 0.05) reads the table at that level; NaN values are left out; at least 3 values are needed.

## Examples

### Basic Examples

```ts
rjtest([1, 2, 3, 4, 5, 6, 7, 8, 9, 30]).h; // => true
rjtest([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]).statistic; // => 0.9932657496412688
rjtest([1, 2, 3, 4, 5, 6, 7, 8, 9, 30]).pValue; // => 0.0010000000000000002
```

## See Also

[`shapiroWilkTest`](../../tests-of-significance/s-t/shapiroWilkTest.md) weighs the scores differently; [`chi2gof`](../../matlab-procedures/a-t/chi2gof.md) bins instead of correlating; [`probplot`](../../correlation-measures/p-x/probplot.md) plots the same comparison.
