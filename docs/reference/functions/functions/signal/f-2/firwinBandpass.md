# firwinBandpass

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/filters/fir-smoothing.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/filters/fir-smoothing.ts)

**Surfaces:** functions export

**Usage**

```ts
firwinBandpass(numtaps: number, cutoffs: readonly [number, number]): number[]
```

**See Also:** [`deconvolve`](../d-1/deconvolve.md) · [`firls`](firls.md) · [`remez`](../r-1/remez.md) · [`savgol`](../s-1/savgol.md) · [`wiener`](../w-y/wiener.md)
<!-- END GENERATED -->

Windowed-sinc bandpass FIR coefficients.

## Details

- `firwinBandpass(numtaps, cutoffs)` subtracts the two windowed sincs of the Hamming window at the band edges (normalized to Nyquist) and scales the result to a passband-center gain of 1.

## Examples

### Basic Examples

```ts
firwinBandpass(9, [0.2, 0.4]).length; // => 9
```

## See Also

[`firwin`](firwin.md) designs the scalar-cutoff filters with the full option table.
