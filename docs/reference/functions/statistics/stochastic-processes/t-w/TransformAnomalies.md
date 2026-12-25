# TransformAnomalies

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/stochastic-processes/missing-anomalies.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/stochastic-processes/missing-anomalies.ts)

**Surfaces:** functions export

**Usage**

```ts
TransformAnomalies(data: readonly number[] | Float64Array, transform: AnomalyTransform, detector?: AnomalyDetector, options?: TransformSeedOptions): number[]
TransformAnomalies(data: SeriesRecord<number>, transform: AnomalyTransform, detector?: AnomalyDetector, options?: TransformSeedOptions): TimedSeriesData<number>
```

**See Also:** [`TransformMissing`](TransformMissing.md)
<!-- END GENERATED -->

Replaces, clips, trims, flags or transforms the anomalies of a list or series.

## Details

- `TransformAnomalies(data, transform, detector?, options?)` reads a flat numeric list or series. The default detector is `'ModifiedZScore'`; named detectors are `'IQR'` (threshold `1.5`), `'ZScore'` (`3`) and `'ModifiedZScore'` (`3.5`), a two-element array `[name, threshold]` overrides the threshold, `{ scaled: p }` flags the top proportion `p` by the robust score, and a function `(value) => boolean` decides per element.
- `transform` is `'Clip'` (bound the value to the detector interval), `'Trim'` (raise low anomalies to the low bound; high ones are deleted positions by default), `'Flag'` (write `NaN`), `'Replace'`, `['Replace', method]` (fill with a [`TransformMissing`](TransformMissing.md) method) or a function `(value) => number`.
- The options carry a `seed` for random replaces; `NaN` or infinite elements count as anomalies.

## Examples

### Basic Examples

```ts
TransformAnomalies([1, 2, 3, 40], 'Clip'); // => [1, 2, 3, 3]
TransformAnomalies([1, 2, 3, 40], 'Flag'); // => [1, 2, 3, NaN]
```

## See Also

[`TransformMissing`](TransformMissing.md) fills the missing rather than the anomalous elements.
