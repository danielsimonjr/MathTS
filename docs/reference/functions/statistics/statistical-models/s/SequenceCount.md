# SequenceCount

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/timeseries-and-wolfram.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/timeseries-and-wolfram.ts)

**Surfaces:** functions export

**Usage**

```ts
SequenceCount<T>(list: string | readonly T[], subseq: string | readonly T[], opts?: SequenceCountOptions): number
```

**See Also:** [`Association`](../a-c/Association.md) · [`EditDistance`](../d-e/EditDistance.md) · [`EventSeries`](../d-e/EventSeries.md) · [`FindFormula`](../f/FindFormula.md) · [`Interpolation`](../g-k/Interpolation.md) · [`TimeSeries`](../t-x/TimeSeries.md) · [`TimeSeriesForecast`](../t-x/TimeSeriesForecast.md)
<!-- END GENERATED -->

Counts the occurrences of a subsequence in a list or string.

## Details

- `SequenceCount(list, subseq, opts?)` counts non-overlapping matches by default and, with `{ overlaps: true }`, the overlapping ones; the inputs may be two strings (compared by code point) or two arrays (compared by element).
- An empty `subseq` throws `RangeError`.

## Examples

### Basic Examples

```ts
SequenceCount('abcabc', 'bc'); // => 2
SequenceCount('aaa', 'aa', { overlaps: true }); // => 2
```

## See Also

[`EditDistance`](../d-e/EditDistance.md) measures a distance instead of a count.
