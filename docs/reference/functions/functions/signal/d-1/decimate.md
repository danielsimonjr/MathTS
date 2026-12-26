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
- `q` must be a positive integer. At input sample rate `fs`, the output rate is `fs / q`. Filtering suppresses frequencies above the new Nyquist limit to reduce aliasing.
- `ftype: 'iir'` selects a Chebyshev type I filter of order 8. `ftype: 'fir'` selects a Hamming-windowed filter of order `20 * q`. Set `n` to override the order.
- `zeroPhase` defaults to true. The IIR paths filter in both directions and need enough samples for the selected padding.

## Examples

### Basic Examples

Reduce the rate by a factor of three while preserving a constant level.

```ts
const samples = Array(18).fill(1);
decimate(samples, 3); // => [1, 1, 1, 1, 1, 1]
```

## See Also

[`interpolateSignal`](../i-3/interpolateSignal.md) raises the rate, and [`fillgaps`](../f-1/fillgaps.md) closes gaps.
