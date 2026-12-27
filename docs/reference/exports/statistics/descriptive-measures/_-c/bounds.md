# bounds

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/descriptive-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/descriptive-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
bounds(x: NumericSequence, opts?: NanFlagDimOptions): BoundsResult<number>
bounds(x: NumericMatrix2D, opts?: NanFlagDimOptions): BoundsResult<number[]>
```

**See Also:** [`AugmentedSymmetricPolynomial`](AugmentedSymmetricPolynomial.md) · [`BiweightLocation`](BiweightLocation.md) · [`BiweightMidvariance`](BiweightMidvariance.md) · [`Counts`](Counts.md) · [`Cumulant`](Cumulant.md) · [`MinMax`](../m-o/MinMax.md) · [`RootMeanSquare`](../p-r/RootMeanSquare.md) · [`bayes_mvs`](bayes_mvs.md)
<!-- END GENERATED -->

Smallest and largest elements of a sample (`bounds` parity), as `{ min, max }`.

## Details

- The NaN flag defaults to `'omitnan'` (MATLAB behavior); `'includenan'` makes any NaN the result.
- A 2D array reduces along `dim` or `axis` (`0` column-wise, `1` row-wise), returning arrays of minima and maxima.
- An empty vector throws.

## Examples

### Basic Examples

```ts
bounds([1, 5, 3]); // => {min: 1, max: 5}
bounds([1, NaN, 3]); // => {min: 1, max: 3}
```

### Scope

```ts
bounds(
  [
    [1, 5],
    [2, 9],
  ],
  { axis: 1 }
); // => {min: [1, 2], max: [5, 9]}
```

## See Also

[`MinMax`](../m-o/MinMax.md), [`maxWithIndex`](../m-o/maxWithIndex.md), and [`minWithIndex`](../m-o/minWithIndex.md).
