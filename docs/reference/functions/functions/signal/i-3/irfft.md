# irfft

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/fft-helpers.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/fft-helpers.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
irfft(spec: { re: number[]; im: number[] }, nOrOpts?: number | Fft1DOptions, axisOrOpts?: number | Fft1DOptions, norm?: FftNorm): number[]
irfft(spec: { re: number[][]; im: number[][] }, nOrOpts?: number | Fft1DOptions, axisOrOpts?: number | Fft1DOptions, norm?: FftNorm): number[][]
irfft(spec: { re: unknown; im: unknown } | unknown, nOrOpts?: number | Fft1DOptions, axisOrOpts?: number | Fft1DOptions, norm?: FftNorm): number[]
irfft(spec: unknown, nOrOpts?: number | Fft1DOptions, axisOrOpts?: number | Fft1DOptions, norm?: FftNorm): unknown
```

**See Also:** [`fft2`](../f-1/fft2.md) · [`fftfreq`](../f-1/fftfreq.md) · [`fftn`](../f-1/fftn.md) · [`fftshift`](../f-1/fftshift.md) · [`hfft`](../g-h/hfft.md) · [`hfft2`](../g-h/hfft2.md) · [`hfftn`](../g-h/hfftn.md) · [`ifft2`](../i-1/ifft2.md)
<!-- END GENERATED -->

Inverse real FFT.

## Details

- `irfft(spec, n?, axis?, norm?)` rebuilds the real signal from the `rfft` half-spectrum along the axis (default the last), matching `numpy.fft.irfft`; the positional and options-object calls both work.

## Examples

### Basic Examples

```ts
irfft(rfft([1, 2, 2, 1])); // => [1, 2, 2, 1]
```

## See Also

[`rfft`](../r-1/rfft.md) is the forward transform.
