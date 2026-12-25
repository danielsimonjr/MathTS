# rfft

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/fft-helpers.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/fft-helpers.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
rfft(x: number[], nOrOpts?: number | Fft1DOptions, axisOrOpts?: number | Fft1DOptions, norm?: FftNorm): { re: number[]; im: number[] }
rfft(x: number[][], nOrOpts?: number | Fft1DOptions, axisOrOpts?: number | Fft1DOptions, norm?: FftNorm): { re: number[][]; im: number[][] }
rfft(x: unknown, nOrOpts?: number | Fft1DOptions, axisOrOpts?: number | Fft1DOptions, norm?: FftNorm): { re: unknown; im: unknown }
rfft(x: unknown, nOrOpts?: number | Fft1DOptions, axisOrOpts?: number | Fft1DOptions, norm?: FftNorm): { re: unknown; im: unknown }
```

**See Also:** [`fft2`](../f-1/fft2.md) · [`fftfreq`](../f-1/fftfreq.md) · [`fftn`](../f-1/fftn.md) · [`fftshift`](../f-1/fftshift.md) · [`hfft`](../g-h/hfft.md) · [`hfft2`](../g-h/hfft2.md) · [`hfftn`](../g-h/hfftn.md) · [`ifft2`](../i-1/ifft2.md)
<!-- END GENERATED -->

Real FFT.

## Details

- `rfft(x, n?, axis?, norm?)` transforms the real signal along the axis (default the last) and keeps the non-redundant `floor(n / 2) + 1` bins, matching `numpy.fft.rfft`.
- The result is `{ re, im }` for arrays, and plain arrays for a Matrix input; positional and options-object calls both work.

## Examples

### Basic Examples

```ts
rfft([1, 2, 2, 1]); // => { re: [6, -1, 0], im: [0, -1, 0] }
```

### Properties & Relations

```ts
irfft(rfft([1, 2, 2, 1])); // => [1, 2, 2, 1]
```

## See Also

[`irfft`](../i-3/irfft.md) inverts it, and [`rfftfreq`](rfftfreq.md) gives its bin frequencies.
