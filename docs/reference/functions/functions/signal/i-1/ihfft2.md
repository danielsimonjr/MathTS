# ihfft2

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/fft-helpers.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/fft-helpers.ts)

**Surfaces:** functions export

**Usage**

```ts
ihfft2(x: number[][], sOrOpts?: readonly number[] | FftNDOptions, axesOrOpts?: readonly number[] | FftNDOptions, norm?: FftNorm): { re: number[][]; im: number[][] }
ihfft2(x: unknown, sOrOpts?: readonly number[] | FftNDOptions, axesOrOpts?: readonly number[] | FftNDOptions, norm?: FftNorm): { re: unknown; im: unknown }
ihfft2(x: unknown, sOrOpts?: readonly number[] | FftNDOptions, axesOrOpts?: readonly number[] | FftNDOptions, norm?: FftNorm): { re: unknown; im: unknown }
```

**See Also:** [`fft2`](../f-1/fft2.md) · [`fftfreq`](../f-1/fftfreq.md) · [`fftn`](../f-1/fftn.md) · [`fftshift`](../f-1/fftshift.md) · [`hfft`](../g-h/hfft.md) · [`hfft2`](../g-h/hfft2.md) · [`hfftn`](../g-h/hfftn.md) · [`ifft2`](ifft2.md)
<!-- END GENERATED -->

2-D inverse Hermitian FFT.

## Details

- `ihfft2(x, s?, axes?, norm?)` transforms the real matrix into the non-redundant Hermitian half-spectrum, matching `scipy.fft.ihfft2`.

## Examples

### Basic Examples

```ts
ihfft2([
  [1, 2],
  [3, 4],
]).re; // => [[2.5, -0.5], [-1, 0]]
```

## See Also

[`hfft2`](../g-h/hfft2.md) is its inverse.
