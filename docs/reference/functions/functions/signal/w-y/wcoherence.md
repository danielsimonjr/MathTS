# wcoherence

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/time-scale/coherence-synchrosqueezing.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/time-scale/coherence-synchrosqueezing.ts)

**Surfaces:** functions export

**Usage**

```ts
wcoherence(x: SignalInput, y: SignalInput, opts?: WcoherenceOptions): WcoherenceResult
```

**See Also:** [`wsst`](wsst.md)
<!-- END GENERATED -->

Wavelet coherence of two signals.

## Details

- `wcoherence(x, y, opts?)` returns `{ coherence, phase, frequencies, coi }`: where in time and frequency the two signals hold a constant phase relation (MATLAB `wcoherence`).
- The transforms use the analytic Morlet wavelet; the products of the coefficients, divided by the scale, are smoothed in time and over the scales (Torrence and Webster 1999), which keeps the coherence below 1 everywhere.

## Examples

### Basic Examples

```ts
const w = wcoherence([1, 2, 1, 2], [2, 1, 2, 1], { samplingFrequency: 8 });
w.coherence.length; // => 1
```

## See Also

[`wsst`](wsst.md) sharpens one signal instead of relating two.
