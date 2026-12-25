# maxWithIndex

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/descriptive-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/descriptive-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
maxWithIndex(x: NumericSequence, opts?: NanFlagDimOptions): ExtremumWithIndexResult
```

**See Also:** [`AugmentedSymmetricPolynomial`](../_-c/AugmentedSymmetricPolynomial.md) · [`BiweightLocation`](../_-c/BiweightLocation.md) · [`BiweightMidvariance`](../_-c/BiweightMidvariance.md) · [`Counts`](../_-c/Counts.md) · [`Cumulant`](../_-c/Cumulant.md) · [`MinMax`](MinMax.md) · [`RootMeanSquare`](../p-r/RootMeanSquare.md) · [`bayes_mvs`](../_-c/bayes_mvs.md)
<!-- END GENERATED -->

Maximum value of a sample and its 0-based index (`[M, I] = max(x)` parity).

## Details

- Returns `{ value, index }` for the first occurrence of the extreme value.
- `nanFlag` defaults to `'omitnan'`; `'includenan'` returns the NaN and its index.
- An empty input throws; all-NaN input with `'omitnan'` returns `{ value: NaN, index: -1 }`.

## Examples

### Basic Examples

```ts
maxWithIndex([5, 9, 7]); // => {value: 9, index: 1}
```

## See Also

[`minWithIndex`](minWithIndex.md), [`maxk`](maxk.md), and [`bounds`](../a-c/bounds.md).
