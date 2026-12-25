# hfft

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/fft-helpers.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/fft-helpers.ts)

**Surfaces:** functions export

**Usage**

```ts
hfft(x: number[] | ComplexSplit<number[]>, nOrOpts?: number | Fft1DOptions, axisOrOpts?: number | Fft1DOptions, norm?: FftNorm): number[]
hfft(x: unknown, nOrOpts?: number | Fft1DOptions, axisOrOpts?: number | Fft1DOptions, norm?: FftNorm): unknown
hfft(x: unknown, nOrOpts?: number | Fft1DOptions, axisOrOpts?: number | Fft1DOptions, norm?: FftNorm): unknown
```

**See Also:** [`fft2`](../f-1/fft2.md) · [`fftfreq`](../f-1/fftfreq.md) · [`fftn`](../f-1/fftn.md) · [`fftshift`](../f-1/fftshift.md) · [`hfft2`](hfft2.md) · [`hfftn`](hfftn.md) · [`ifft2`](../i-1/ifft2.md) · [`ifftn`](../i-1/ifftn.md)
<!-- END GENERATED -->

Hermitian FFT.

## Details

- `hfft(x, n?, axis?, norm?)` transforms the Hermitian-symmetric half-spectrum into the real signal, matching `numpy.fft.hfft`.

## Examples

### Basic Examples

```ts
hfft([1, 2, 1]); // => [6, 0, -2, 0]
```

## See Also

[`ihfft`](../i-1/ihfft.md) is its inverse.
