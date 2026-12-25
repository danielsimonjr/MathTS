# firwin

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/filters/filter-design.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/filters/filter-design.ts)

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
- The cutoff is one value or a strictly increasing array of edges in `(0, fs/2)`; a single value designs a lowpass, two edges a bandpass, and more edges give the multiband design.
- Options: `window` (name, `[name, param]`, or numeric array; default Hamming), `pass_zero` (boolean or band-type string; the 2-argument call keeps the DC gain at 1 for a lowpass), `width` (Kaiser transition width, which chooses the `beta` of `kaiserBeta`), `scale` (default `true`) and `fs`.
- The result is the coefficient array.

## Examples

### Basic Examples

```ts
firwin(7, 0.4).length; // => 7
```

## See Also

[`kaiserBeta`](../k/kaiserBeta.md) shapes the Kaiser window when `width` is given, and [`lfilter`](../l/lfilter.md) applies the filter to data.
