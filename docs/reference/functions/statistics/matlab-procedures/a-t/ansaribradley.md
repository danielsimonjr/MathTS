# ansaribradley

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/matlab-procedures/location-scale-tests.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/matlab-procedures/location-scale-tests.ts)

**Surfaces:** functions export

**Usage**

```ts
ansaribradley(x: Sample, y: Sample, options?: AnsariBradleyOptions): AnsariBradleyResult
```

**See Also:** [`barttest`](barttest.md) · [`ttest`](ttest.md) · [`ttest2`](ttest2.md)
<!-- END GENERATED -->

Ansari-Bradley test of equal dispersion of two samples.

## Details

- `ansaribradley(x, y, options)` scores the pooled order from both ends (`rank r` scores `min(r, n+1-r)`) and sums the scores of `x`; tied values share the mean rank. `tail: 'right'` is the alternative that `x` is more dispersed.
- `method` is 'exact' (default up to 25 values; conditional on the scores, so exact with ties too) or 'approximate'; `alpha` (default 0.05) sets the level.

## Examples

### Basic Examples

```ts
ansaribradley([1, 2, 3, 4], [2.4, 2.5, 2.6]).statistic; // => 6
ansaribradley([1, 2, 3, 4], [2.4, 2.5, 2.6]).pValue; // => 0.05714285714285714
```

## See Also

[`vartest`](../../matlab-inference/k-z/vartest.md) tests variances parametrically; [`ranksum`](../../matlab-inference/k-z/ranksum.md) tests location instead of dispersion.
