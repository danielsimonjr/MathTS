# decimate

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`signal/src/signal/signal-filter-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/signal/src/signal/signal-filter-extra.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
decimate(samples: readonly number[], q: number, options?: DecimateOptions | undefined): number[]
decimate(samples: VectorMatrix, q: number, options?: DecimateOptions | undefined): OutputMatrix
```

**See Also:** [`filtfilt`](../f-1/filtfilt.md) · [`hilbert`](../g-h/hilbert.md) · [`lfilterZi`](../l/lfilterZi.md) · [`sosfiltfilt`](../s-2/sosfiltfilt.md)
<!-- END GENERATED -->

Downsample by an integer factor.

## Details

- `decimate(x, q, opts?)` applies an anti-alias lowpass (Butterworth of order 4 at `min(0.8 / q, 0.99)` of Nyquist by default) and keeps every `q`-th sample (`scipy.signal.decimate`).
- `{ ftype: 'fir' }` designs an FIR anti-alias instead, and `{ n }` sets its order.

## Examples

### Basic Examples

```ts
decimate([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24], 2)
  .length; // => 12
```

## See Also

[`interpolateSignal`](../i-3/interpolateSignal.md) raises the rate, and [`fillgaps`](../f-1/fillgaps.md) closes gaps.
