# fft2

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/fft-helpers.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/fft-helpers.ts)

**Surfaces:** functions export

**Usage**

```ts
fft2(x: number[][] | ComplexSplit<number[][]>, sOrOpts?: readonly number[] | FftNDOptions, axesOrOpts?: readonly number[] | FftNDOptions, norm?: FftNorm): { re: number[][]; im: number[][] }
fft2(x: unknown, sOrOpts?: readonly number[] | FftNDOptions, axesOrOpts?: readonly number[] | FftNDOptions, norm?: FftNorm): { re: unknown; im: unknown }
fft2(x: unknown, sOrOpts?: readonly number[] | FftNDOptions, axesOrOpts?: readonly number[] | FftNDOptions, norm?: FftNorm): { re: unknown; im: unknown }
```

**See Also:** [`fftfreq`](fftfreq.md) · [`fftn`](fftn.md) · [`fftshift`](fftshift.md) · [`hfft`](../g-h/hfft.md) · [`hfft2`](../g-h/hfft2.md) · [`hfftn`](../g-h/hfftn.md) · [`ifft2`](../i-1/ifft2.md) · [`ifftn`](../i-1/ifftn.md)
<!-- END GENERATED -->

2-D FFT.

## Details

- `fft2(x, s?, axes?, norm?)` transforms along the last two axes by default, matching `numpy.fft.fft2`.
- The result is `{ re, im }` with one matrix per part.

## Examples

### Basic Examples

```ts
fft2([
  [1, 2],
  [3, 4],
]).re; // => [[10, -2], [-4, 0]]
```

## See Also

[`ifft2`](../i-1/ifft2.md) inverts it, and [`fftn`](fftn.md) generalizes it.
