# invFourier

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/signal-processing/spectral.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/signal-processing/spectral.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
invFourier(F: (omega: f64) => { re: f64; im: f64; }, frequencies: ScientificVector, t: f64): f64
```

**See Also:** [`fft2d`](../f-1/fft2d.md) · [`fft2dAsync`](../f-1/fft2dAsync.md) · [`fourier`](../f-1/fourier.md) · [`hilbertTransform`](../h-3/hilbertTransform.md) · [`periodogram`](../p-1/periodogram.md) · [`spectrogram`](../s-2/spectrogram.md)
<!-- END GENERATED -->

Numerical inverse Fourier transform `f(t) = (1/2pi) integral F(w) exp(j w t) dw`.

## Details

- `F` — Spectrum callable returning `{ re, im }`.
- `frequencies` — Frequency samples.
- `t` — Time point.

## Examples

### Basic Examples

```ts
// invFourier((w) => ({ re: 1, im: 0 }), [0, 1], 0) evaluates the inverse transform at t=0.
```

## See Also

[[`fourier`](../f-1/fourier.md)](../f-1/fourier.md).
