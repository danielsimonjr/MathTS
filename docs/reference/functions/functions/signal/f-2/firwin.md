# firwin

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`signal/src/signal/filters/filter-design.ts`](https://github.com/danielsimonjr/MathTS/blob/main/signal/src/signal/filters/filter-design.ts)

**Surfaces:** functions export

**Usage**

```ts
firwin(numtaps: number, cutoff: number | readonly number[], opts?: FirwinOptions): number[]
```

**See Also:** [`buttap`](../b-2/buttap.md) · [`butter`](../b-2/butter.md) · [`filtic`](../f-1/filtic.md) · [`kaiserAtten`](../k/kaiserAtten.md) · [`kaiserBeta`](../k/kaiserBeta.md) · [`lfilter`](../l/lfilter.md) · [`lfiltic`](../l/lfiltic.md) · [`sinc`](../s-1/sinc.md)
<!-- END GENERATED -->

FIR filter design by the window method.

## Details

- `firwin(numtaps, cutoff, opts?)` designs the FIR filter of `numtaps` taps (`1` or more) at the cutoff frequency or band edges, matching `scipy.signal.firwin`.
- Use one cutoff or a strictly increasing array of edges in `(0, fs/2)`. The default `fs` is 2, so frequencies are fractions of Nyquist.
- By default `pass_zero` is true. One edge gives a lowpass and two edges give a bandstop. Set `pass_zero: false` for a highpass or bandpass, respectively. A passband containing Nyquist requires an odd number of taps.
- `window` accepts a name, a `[name, parameter]` pair or an array of window samples. The default is Hamming. Specifying a transition `width` selects a Kaiser window.
- By default `scale` normalizes the gain at DC for a lowpass, at Nyquist for a highpass or at the center of the first interior passband. The result is the array of filter coefficients.

## Examples

### Basic Examples

Check that a scaled lowpass passes a constant signal with unit gain. The DC gain is the sum of the taps.

```ts
const taps = firwin(7, 0.4);
taps.length; // => 7
taps.reduce((sum, tap) => sum + tap, 0); // => 1
```

### Options

Pass frequencies from 1 to 2 kHz at a sample rate of 8 kHz. Check that the DC gain is below 0.01.

```ts
const band = firwin(31, [1000, 2000], { fs: 8000, pass_zero: 'bandpass' });
Math.abs(band.reduce((sum, tap) => sum + tap, 0)) < 0.01; // => true
```

## See Also

[`kaiserBeta`](../k/kaiserBeta.md) shapes the Kaiser window when `width` is given, and [`lfilter`](../l/lfilter.md) applies the filter to data.
