# Interpolation

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/timeseries-and-wolfram.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/timeseries-and-wolfram.ts)

**Surfaces:** functions export

**Usage**

```ts
Interpolation(pointsOrXs: readonly (readonly [number, number])[] | NumericSequence, ysOrOpts?: NumericSequence | InterpolationOptions, opts?: InterpolationOptions): InterpolatingFunction
```

**See Also:** [`Association`](../a-c/Association.md) · [`EditDistance`](../d-e/EditDistance.md) · [`EventSeries`](../d-e/EventSeries.md) · [`FindFormula`](../f/FindFormula.md) · [`SequenceCount`](../s/SequenceCount.md) · [`TimeSeries`](../t-x/TimeSeries.md) · [`TimeSeriesForecast`](../t-x/TimeSeriesForecast.md)
<!-- END GENERATED -->

Builds an interpolating function over a point set.

## Details

- `Interpolation(pointsOrXs, ysOrOpts?, opts?)` takes `[[x, y], ...]` points or separate `x`, `y` vectors and returns an `InterpolatingFunction`: callable on points inside `domain`, with `evaluate`, `derivative`, `domain`, `order` and `method` entries.
- `opts` carries `order` (`1` linear default, `3` cubic spline) and `method`.

## Examples

### Basic Examples

```ts
const f = Interpolation([0, 1, 2], [0, 1, 4]);
f(0.5); // => 0.3125
```

## See Also

[`TimeSeries`](../t-x/TimeSeries.md) exposes the same knot set as a resampled data container.
