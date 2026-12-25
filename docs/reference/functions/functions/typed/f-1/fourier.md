# fourier

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/signal-processing/spectral.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/signal-processing/spectral.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
fourier(f: (t: f64) => f64, time: ScientificVector, omega: f64): { re: f64; im: f64; }
```

**See Also:** [`fft2d`](fft2d.md) · [`fft2dAsync`](fft2dAsync.md) · [`hilbertTransform`](../h-3/hilbertTransform.md) · [`invFourier`](../i-1/invFourier.md) · [`periodogram`](../p-1/periodogram.md) · [`spectrogram`](../s-2/spectrogram.md)
<!-- END GENERATED -->

Numerical continuous Fourier transform `F(omega) = integral f(t) exp(-j omega t) dt`.

## Details

- `f` — Integrand callable.
- `time` — Sample abscissae.
- `omega` — Frequency point.
- Returns `{ re, im }`.

## Examples

### Basic Examples

```ts
fourier((t) => Math.exp(-t), [0, 1], 0).re; // => 0.6065306597126334
```

## See Also

[`invFourier`](../i-1/invFourier.md) inverts it.
