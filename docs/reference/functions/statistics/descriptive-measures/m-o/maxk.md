# maxk

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/descriptive-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/descriptive-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
maxk(x: NumericSequence, k: number, opts?: TopKOptions): TopKResult
```

**See Also:** [`AugmentedSymmetricPolynomial`](../a-c/AugmentedSymmetricPolynomial.md) · [`BiweightLocation`](../a-c/BiweightLocation.md) · [`BiweightMidvariance`](../a-c/BiweightMidvariance.md) · [`Counts`](../a-c/Counts.md) · [`Cumulant`](../a-c/Cumulant.md) · [`MinMax`](MinMax.md) · [`RootMeanSquare`](../p-r/RootMeanSquare.md) · [`bayes_mvs`](../a-c/bayes_mvs.md)
<!-- END GENERATED -->

The k largest elements of a sample and their 0-based indices (`maxk(A, k)` parity).

## Details

- Returns `{ values, indices }` in descending order; NaN entries rank below the finite ones.
- `comparisonMethod: 'abs'` ranks by magnitude (ties prefer the larger signed value).
- `k` must be a non-negative integer; an empty result is `{ values: [], indices: [] }`.

## Examples

### Basic Examples

```ts
const m = maxk([5, 1, 9, 7], 2);
m.values; // => [9, 7]
m.indices; // => [2, 3]
```

### Scope

```ts
maxk([-5, 1, -9, 7], 2, { comparisonMethod: 'abs' }).values; // => [-9, 7]
```

## See Also

[`mink`](mink.md) finds the smallest, and [`maxWithIndex`](maxWithIndex.md) the single largest.
