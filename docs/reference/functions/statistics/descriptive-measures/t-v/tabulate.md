# tabulate

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/descriptive-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/descriptive-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
tabulate<T extends number | string>(x: readonly T[] | Float64Array, opts?: TabulateOptions): TabulateRow<T>[]
```

**See Also:** [`AugmentedSymmetricPolynomial`](../_-c/AugmentedSymmetricPolynomial.md) · [`BiweightLocation`](../_-c/BiweightLocation.md) · [`BiweightMidvariance`](../_-c/BiweightMidvariance.md) · [`Counts`](../_-c/Counts.md) · [`Cumulant`](../_-c/Cumulant.md) · [`MinMax`](../m-o/MinMax.md) · [`RootMeanSquare`](../p-r/RootMeanSquare.md) · [`bayes_mvs`](../_-c/bayes_mvs.md)
<!-- END GENERATED -->

Frequency table of a sample (`tabulate` parity): sorted `{ value, count, percent }` rows.

## Details

- Rows sort ascending by value (numbers numerically, strings lexicographically); `percent` is `100·count/total`.
- NaN entries are dropped from the counts.
- `{ includeZeroCounts: true }` on all-positive-integer data extends the rows to every integer from 1 to the maximum, including count 0.

## Examples

### Basic Examples

```ts
const t = tabulate(['b', 'a', 'b']);
t[0].value; // => 'a'
t[0].count; // => 1
t[0].percent; // => 33.333333333333336
```

## See Also

[`Counts`](../a-c/Counts.md) returns a first-seen-order Map instead.
