# TransformMissing

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/stochastic-processes/missing-anomalies.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/stochastic-processes/missing-anomalies.ts)

**Surfaces:** functions export

**Usage**

```ts
TransformMissing<T>(data: readonly T[] | Float64Array, method: TransformMissingMethod, options?: TransformSeedOptions): T[]
TransformMissing<T>(data: SeriesRecord<T>, method: TransformMissingMethod, options?: TransformSeedOptions): TimedSeriesData<T>
```

**See Also:** [`TransformAnomalies`](TransformAnomalies.md)
<!-- END GENERATED -->

Fills or deletes the missing elements of a list or series by a Wolfram method.

## Details

- `TransformMissing(data, method, options?)` treats `NaN`, `null`, `undefined` and `''` as missing (as `ismissing`).
- `method` is `'Mean'`, `'Median'`, `'Mode'`, `'RandomElement'`, `'NearestElement'`, `'NextElement'`, `'PreviousElement'`, `'Interpolation'` or `['Interpolation', order]` (`0` previous, `1` linear default, `3` cubic spline), `['Constant', value]`, `['RandomVariate', dist]`, or `'Delete'`.
- `options.seed` drives the random methods; a method that has no present element to read from throws `RangeError`, and the result keeps the input form (flat list or series of the same kind).

## Examples

### Basic Examples

```ts
TransformMissing([1, NaN, 3], ['Constant', 0]); // => [1, 0, 3]
TransformMissing([1, NaN, 3, NaN], 'Mean'); // => [1, 2, 3, 2]
TransformMissing([1, NaN, 3], 'Delete'); // => [1, 3]
TransformMissing([1, NaN, 7], 'Interpolation'); // => [1, 4, 7]
```

## See Also

[`TransformAnomalies`](TransformAnomalies.md) rewrites the anomalous elements instead.
