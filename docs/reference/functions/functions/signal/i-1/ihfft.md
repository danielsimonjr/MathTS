# ihfft

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/fft-helpers.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/fft-helpers.ts)

**Surfaces:** functions export

**Usage**

```ts
ihfft(x: number[], nOrOpts?: number | Fft1DOptions, axisOrOpts?: number | Fft1DOptions, norm?: FftNorm): { re: number[]; im: number[] }
ihfft(x: unknown, nOrOpts?: number | Fft1DOptions, axisOrOpts?: number | Fft1DOptions, norm?: FftNorm): { re: unknown; im: unknown }
ihfft(x: unknown, nOrOpts?: number | Fft1DOptions, axisOrOpts?: number | Fft1DOptions, norm?: FftNorm): { re: unknown; im: unknown }
```

**See Also:** [`fft2`](../f-1/fft2.md) · [`fftfreq`](../f-1/fftfreq.md) · [`fftn`](../f-1/fftn.md) · [`fftshift`](../f-1/fftshift.md) · [`hfft`](../g-h/hfft.md) · [`hfft2`](../g-h/hfft2.md) · [`hfftn`](../g-h/hfftn.md) · [`ifft2`](ifft2.md)
<!-- END GENERATED -->

Inverse Hermitian FFT.

## Details

- `ihfft(x, n?, axis?, norm?)` transforms the real signal into the non-redundant Hermitian half-spectrum, matching `numpy.fft.ihfft`.
- The result is `{ re, im }`.

## Examples

### Basic Examples

```ts
ihfft(hfft([1, 2, 1])); // => { re: [1, 2, 1], im: [0, 0, 0] }
```

## See Also

[`hfft`](../g-h/hfft.md) is its inverse.
