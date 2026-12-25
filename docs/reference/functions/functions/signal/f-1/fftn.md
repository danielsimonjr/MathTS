# fftn

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/fft-helpers.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/fft-helpers.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
fftn(x: number[], sOrOpts?: readonly number[] | FftNDOptions, axesOrOpts?: readonly number[] | FftNDOptions, norm?: FftNorm): { re: number[]; im: number[] }
fftn(x: number[][], sOrOpts?: readonly number[] | FftNDOptions, axesOrOpts?: readonly number[] | FftNDOptions, norm?: FftNorm): { re: number[][]; im: number[][] }
fftn(x: unknown, sOrOpts?: readonly number[] | FftNDOptions, axesOrOpts?: readonly number[] | FftNDOptions, norm?: FftNorm): { re: unknown; im: unknown }
fftn(x: unknown, sOrOpts?: readonly number[] | FftNDOptions, axesOrOpts?: readonly number[] | FftNDOptions, norm?: FftNorm): { re: unknown; im: unknown }
```

**See Also:** [`fft2`](fft2.md) · [`fftfreq`](fftfreq.md) · [`fftshift`](fftshift.md) · [`hfft`](../g-h/hfft.md) · [`hfft2`](../g-h/hfft2.md) · [`hfftn`](../g-h/hfftn.md) · [`ifft2`](../i-1/ifft2.md) · [`ifftn`](../i-1/ifftn.md)
<!-- END GENERATED -->

N-dimensional FFT.

## Details

- `fftn(x, s?, axes?, norm?)` transforms over all the given axes (default: all), with optional target shape `s` and `norm`, matching `numpy.fft.fftn`.
- Real or complex inputs (`{ re, im }`, Complex entries, Matrix, typed arrays) work; the result is `{ re, im }`.

## Examples

### Basic Examples

```ts
fftn([
  [1, 2],
  [3, 4],
]).re; // => [[10, -2], [-4, 0]]
```

## See Also

[`fft2`](fft2.md) is the 2-D form, and [`ifftn`](../i-1/ifftn.md) the inverse.
