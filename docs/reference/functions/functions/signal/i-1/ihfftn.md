# ihfftn

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/fft-helpers.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/fft-helpers.ts)

**Surfaces:** functions export

**Usage**

```ts
ihfftn(x: number[], sOrOpts?: readonly number[] | FftNDOptions, axesOrOpts?: readonly number[] | FftNDOptions, norm?: FftNorm): { re: number[]; im: number[] }
ihfftn(x: number[][], sOrOpts?: readonly number[] | FftNDOptions, axesOrOpts?: readonly number[] | FftNDOptions, norm?: FftNorm): { re: number[][]; im: number[][] }
ihfftn(x: unknown, sOrOpts?: readonly number[] | FftNDOptions, axesOrOpts?: readonly number[] | FftNDOptions, norm?: FftNorm): { re: unknown; im: unknown }
ihfftn(x: unknown, sOrOpts?: readonly number[] | FftNDOptions, axesOrOpts?: readonly number[] | FftNDOptions, norm?: FftNorm): { re: unknown; im: unknown }
```

**See Also:** [`fft2`](../f-1/fft2.md) · [`fftfreq`](../f-1/fftfreq.md) · [`fftn`](../f-1/fftn.md) · [`fftshift`](../f-1/fftshift.md) · [`hfft`](../g-h/hfft.md) · [`hfft2`](../g-h/hfft2.md) · [`hfftn`](../g-h/hfftn.md) · [`ifft2`](ifft2.md)
<!-- END GENERATED -->

N-D inverse Hermitian FFT.

## Details

- `ihfftn(x, s?, axes?, norm?)` transforms the real N-D array into the non-redundant Hermitian half-spectrum, matching `scipy.fft.ihfftn`.

## Examples

### Basic Examples

```ts
ihfftn([
  [
    [1, 2],
    [3, 4],
  ],
]).re; // => [[[2.5, -0.5], [-1, 0]]]
```

## See Also

[`hfftn`](../g-h/hfftn.md) is its inverse.
