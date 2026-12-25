# findchangepts

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/measurements/change-detection.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/measurements/change-detection.ts)

**Surfaces:** functions export

**Usage**

```ts
findchangepts(x: unknown, opts?: FindchangeptsOptions): FindchangeptsResult
```

**See Also:** [`cusum`](../c-3/cusum.md) · [`seqperiod`](../s-1/seqperiod.md) · [`zerocrossrate`](../z/zerocrossrate.md)
<!-- END GENERATED -->

Change points of a signal.

## Details

- `findchangepts(x, opts?)` returns the points that minimize the total segment cost exactly, by dynamic programming at O(n²) per change point (MATLAB `findchangepts`).
- The cost of a segment is the squared deviation from its mean (`'mean'`, default) or from its least-squares line (`'linear'`), `m log(mean square)` (`'rms'`) or `m log(variance)` (`'std'`).
- `maxNumChanges` caps the number of points; the result is `{ points, resid? }`.

## Examples

### Basic Examples

```ts
findchangepts([1, 1, 1, 5, 5, 5]).points; // => [3]
```

## See Also

[`cusum`](../c-3/cusum.md) detects smaller drifts with a running chart.
