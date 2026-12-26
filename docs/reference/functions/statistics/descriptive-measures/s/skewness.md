# skewness

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/moments.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/moments.ts)

**Surfaces:** functions export

**Usage**

```ts
skewness(x: Vec | VectorMatrix, opts?: SkewnessOptions): number
```

**See Also:** [`centralMoment`](../_-c/centralMoment.md) · [`kurtosis`](../i-l/kurtosis.md) · [`moment`](../m-o/moment.md) · [`rankdata`](../p-r/rankdata.md)
<!-- END GENERATED -->

Skewness of a sample: the third standardized central moment.

## Details

- The population estimator is the default (SciPy `bias = true`); `{ bias: false }` returns the sample-corrected G₁.
- `nanPolicy` / `{ skipNaN }` / `skipna` follow the SciPy policies; a constant input throws.

## Examples

### Basic Examples

```ts
skewness([1, 2, 3, 4, 5]); // => 0
skewness([1, 2, 3, 4, 5], { bias: false }); // => 0
```

## See Also

[`kurtosis`](../i-l/kurtosis.md) and [`lmoment`](../i-l/lmoment.md).
