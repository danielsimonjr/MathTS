# invFourier

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`signal/src/typed/signal-processing/spectral.ts`](https://github.com/danielsimonjr/MathTS/blob/main/signal/src/typed/signal-processing/spectral.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
invFourier(F: (omega: f64) => { re: f64; im: f64; }, frequencies: ScientificVector, t: f64): f64
```

**See Also:** [`fft2d`](../f-1/fft2d.md) · [`fft2dAsync`](../f-1/fft2dAsync.md) · [`fourier`](../f-1/fourier.md) · [`hilbertTransform`](../h-3/hilbertTransform.md) · [`periodogram`](../p-1/periodogram.md) · [`spectrogram`](../s-2/spectrogram.md)
<!-- END GENERATED -->

Approximate the real part of an inverse Fourier transform at time `t`.

## Details

- `F(omega)` returns the real and imaginary parts of the spectrum as `{ re, im }`. Supply angular frequencies in radians per unit time.
- Each pair of adjacent frequencies defines a quadrature interval. The midpoint rule integrates the real part of `F(omega) exp(i omega t)` and divides the sum by `2π`.

## Examples

### Basic Examples

At time zero, a flat unit spectrum over a band of width `2π` gives unit amplitude.

```ts
invFourier(() => ({ re: 1, im: 0 }), [-Math.PI, 0, Math.PI], 0); // => 1
```

## See Also

[`fourier`](../f-1/fourier.md).
