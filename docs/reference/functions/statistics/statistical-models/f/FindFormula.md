# FindFormula

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/timeseries-and-wolfram.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/timeseries-and-wolfram.ts)

**Surfaces:** functions export

**Usage**

```ts
FindFormula(xOrPairs: readonly (readonly [number, number])[] | NumericSequence, yOrOpts?: NumericSequence | FindFormulaOptions, opts?: FindFormulaOptions): FormulaCandidate | FormulaCandidate[]
```

**See Also:** [`Association`](../a-c/Association.md) · [`EditDistance`](../d-e/EditDistance.md) · [`EventSeries`](../d-e/EventSeries.md) · [`Interpolation`](../g-k/Interpolation.md) · [`SequenceCount`](../s/SequenceCount.md) · [`TimeSeries`](../t-x/TimeSeries.md) · [`TimeSeriesForecast`](../t-x/TimeSeriesForecast.md)
<!-- END GENERATED -->

Best symbolic model for data over simple closed-form candidates.

## Details

- `FindFormula(xOrPairs, yOrOpts?, opts?)` takes `x` and `y` vectors (or `[[x, y], ...]` pairs) and searches candidate forms (constant, linear, polynomial, and power laws) for the best fit.
- The result is a `FormulaCandidate` with `expression` (a readable string), `evaluate(x)` to evaluate it, and fit quality entries; `opts.topK` above `1` returns the ranked list of the best candidates instead.
- The exact least-squares solve of the candidates reuses the stable pairwise sums of the core.

## Examples

### Basic Examples

```ts
const f = FindFormula([1, 2, 3, 4], [2, 4, 6, 8]);
f.expression; // => '2*x'
f.evaluate(10); // => 20
```

## See Also

[`Interpolation`](../g-k/Interpolation.md) fits pointwise instead of a closed form.
