# kaiserAtten

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/filters/filter-design.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/filters/filter-design.ts)

**Surfaces:** functions export

**Usage**

```ts
kaiserAtten(numtaps: number, width: number): number
```

**See Also:** [`buttap`](../b-2/buttap.md) · [`butter`](../b-2/butter.md) · [`filtic`](../f-1/filtic.md) · [`firwin`](../f-2/firwin.md) · [`kaiserBeta`](kaiserBeta.md) · [`lfilter`](../l/lfilter.md) · [`lfiltic`](../l/lfiltic.md) · [`sinc`](../s-1/sinc.md)
<!-- END GENERATED -->

Attenuation of a Kaiser-window FIR filter.

## Details

- `kaiseratten(numtaps, width)` computes Kaiser's formula `2.285 · (numtaps - 1) · π · width + 7.95` for the stopband attenuation of a Kaiser-window FIR with `numtaps` taps and transition width `width` as a fraction of the Nyquist frequency, matching `scipy.signal.kaiser_atten`.
- A `NaN` in either argument returns `NaN`.

## Examples

### Basic Examples

```ts
kaiserAtten(211, 0.0375); // => 64.48099630593983
```

## See Also

[`kaiserBeta`](kaiserBeta.md) gives the window shape for a desired attenuation.
