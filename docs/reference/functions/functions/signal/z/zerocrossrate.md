# zerocrossrate

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/measurements/change-detection.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/measurements/change-detection.ts)

**Surfaces:** functions export

**Usage**

```ts
zerocrossrate(x: SignalInput, opts?: ZerocrossrateOptions): ZerocrossrateResult
```

**See Also:** [`cusum`](../c-3/cusum.md) · [`findchangepts`](../f-1/findchangepts.md) · [`seqperiod`](../s-1/seqperiod.md)
<!-- END GENERATED -->

Zero-crossing rate.

## Details

- `zerocrossrate(x, opts?)` returns `{ rate, count }` for the crossings of 0 (or of `level`) within windows, matching MATLAB `zerocrossrate`.
- A crossing belongs to the window that holds its later sample; `windowLength` and `overlapLength` set the windows (`rate` is a number for one window, an array for several), and `threshold` or `transitionEdge` gates small crossings.
- `method` is `'difference'` (default) or `'comparison'`.

## Examples

### Basic Examples

```ts
zerocrossrate([1, -1, 1, -1]); // => { rate: [0.75], count: [3] }
```

## See Also

[`findchangepts`](../f-1/findchangepts.md) finds shifts of a mean or a trend.
