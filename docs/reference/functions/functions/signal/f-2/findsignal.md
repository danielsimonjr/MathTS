# findsignal

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/correlation/edit-distance.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/correlation/edit-distance.ts)

**Surfaces:** functions export

**Usage**

```ts
findsignal(data: unknown, signal: unknown, opts?: FindsignalOptions): FindsignalResult
```

**See Also:** [`edr`](../e/edr.md)
<!-- END GENERATED -->

Segments of `data` that are most like `signal`.

## Details

- `findsignal(data, signal, opts?)` returns the candidates of the local minima of the distance as the signal moves along the data, ordered by distance, as `{ start, stop, distance }`.
- The metric is `'squared'` (default), `'absolute'`, `'euclidean'` or `'symmkl'`.
- `normalization` rescales the signal and the data segment before the comparison: `'none'` (default), `'center'` subtracts the local mean, `'power'` divides by the local power (mean of the absolute values), `'zscore'` subtracts the mean and divides by the standard deviation. `normalizationLength` sets the moving window (default: the length of the signal).
- `timeAlignment` is `'fixed'` (default), `'dtw'` or `'edr'`; `'edr'` needs `edrTolerance`.
- `maxNumSegments` caps the number of segments (default 1, or none with `maxDistance`); `maxDistance` caps the distance of a segment.

## Examples

### Basic Examples

```ts
findsignal([0, 0, 1, 2, 1, 0], [1, 2, 1]); // => { start: [2], stop: [4], distance: [0] }
```

## See Also

[`dtw`](../d-2/dtw.md) warps the whole time axis, and [`edr`](../e/edr.md) counts edits under a tolerance.
