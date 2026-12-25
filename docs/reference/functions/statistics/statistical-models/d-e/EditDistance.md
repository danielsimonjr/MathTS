# EditDistance

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/timeseries-and-wolfram.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/timeseries-and-wolfram.ts)

**Surfaces:** functions export

**Usage**

```ts
EditDistance<T>(a: string | readonly T[], b: string | readonly T[], opts?: EditDistanceOptions): number
```

**See Also:** [`Association`](../a-c/Association.md) · [`EventSeries`](EventSeries.md) · [`FindFormula`](../f/FindFormula.md) · [`Interpolation`](../g-k/Interpolation.md) · [`SequenceCount`](../s/SequenceCount.md) · [`TimeSeries`](../t-x/TimeSeries.md) · [`TimeSeriesForecast`](../t-x/TimeSeriesForecast.md)
<!-- END GENERATED -->

Levenshtein (or Damerau-Levenshtein) edit distance of two sequences.

## Details

- `EditDistance(a, b, opts?)` counts the insertions, deletions and substitutions that turn `a` into `b`; the inputs may be two strings (compared by code point) or two arrays (compared by element).
- `opts` carries `ignoreCase` (default `false`), `damerau` (adds the transposition edit, default `false`) and `weights: { insert, delete, substitute }` (each default `1`, so unit weights give an integer).

## Examples

### Basic Examples

```ts
EditDistance('kitten', 'sitting'); // => 3
EditDistance([1, 2, 3], [1, 3]); // => 1
EditDistance('ab', 'ba', { damerau: true }); // => 1
```

## See Also

[`SequenceCount`](../s/SequenceCount.md) counts exact occurrences instead of edits.
